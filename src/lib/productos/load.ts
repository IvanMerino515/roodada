import "server-only";
import { cacheLife, cacheTag } from "next/cache";

import { reintentar, supabase } from "../supabase/server";
import { CATEGORIAS_PRODUCTO, familiaDe } from "./familias";
import { precioDe, type OfertaBruta } from "./precio";
import { alternativas, deLaMarca, hermanos, otrasVersiones } from "./relacionados";
import type { Discrepancia, FichaProducto, Producto } from "./tipos";

// Productos que no son bicis (8-12-2026): luces, ciclocomputadores y relojes. Misma regla que getAccesorios (Edgar): en la
// web publicada solo los publicados (is_published); en local, con ACCESORIOS_SIN_PUBLICAR=1, también los no publicados.
const sinPublicar = () => process.env.ACCESORIOS_SIN_PUBLICAR === "1";
const COLS =
  "id,slug,name,msrp_cents,weight_g,colors,specs,discrepancias:specs_raw->ficha_v2->discrepancias,source_url,is_published,models!inner(id,name,description_es,brands!inner(name,slug),categories!inner(slug))";
const tandas = <T,>(xs: T[], n = 200): T[][] => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, i * n + n));

type V = {
  id: number; slug: string; name: string; msrp_cents: number | null; weight_g: number | null; colors: string[] | null;
  specs: Record<string, unknown> | null; discrepancias: unknown; source_url: string | null; is_published: boolean;
  models: { id: number; name: string; description_es: string | null; brands: { name: string; slug: string }; categories: { slug: string } };
};
type O = Omit<OfertaBruta, "tienda" | "envio"> & { variant_id: number; stores: { name: string; shipping_note: string | null } | { name: string; shipping_note: string | null }[] | null };

/** Todos los productos (no bicis), ya con su precio, su tienda de salida y su primera foto. Un día en caché, como el catálogo. */
export async function getProductos(): Promise<Producto[]> {
  "use cache";
  cacheLife("days");
  cacheTag("catalogo", "accesorios", "productos");
  const db = supabase();
  const vs: V[] = [];
  for (let desde = 0; ; desde += 1000) {
    const { data, error } = await reintentar(() => {
      let q = db.from("variants").select(COLS).in("models.categories.slug", [...CATEGORIAS_PRODUCTO]);
      if (!sinPublicar()) q = q.eq("is_published", true);
      return q.order("id").range(desde, desde + 999);
    });
    if (error) throw new Error(`productos: ${error.message}`);
    vs.push(...((data ?? []) as unknown as V[]));
    if (!data || data.length < 1000) break;
  }
  if (!vs.length) return [];
  const ids = vs.map((v) => v.id);
  const relojes = vs.filter((v) => v.models.categories.slug === "electronica-relojes").map((v) => v.id);
  const [ofs, fotos, tallas] = await Promise.all([
    Promise.all(tandas(ids).map((t) =>
      reintentar(() => db.from("offers")
        .select("id,variant_id,final_price_cents,in_stock,url,affiliate_url,original_currency,original_price_minor,last_checked_at,stores(name,shipping_note)")
        .eq("is_active", true).in("variant_id", t)))),
    Promise.all(tandas(ids).map((t) => reintentar(() => db.from("media").select("variant_id,source_url,sort_order").eq("kind", "foto").in("variant_id", t).order("sort_order")))),
    Promise.all(tandas(relojes).map((t) => reintentar(() => db.from("variant_sizes").select("variant_id,size_label").in("variant_id", t)))),
  ]);
  // Sin esto, un corte dejaría productos sin precio o sin foto durante un día y sin avisar
  const fallo = [...ofs, ...fotos, ...tallas].find((r) => r.error)?.error;
  if (fallo) throw new Error(`productos: ${fallo.message}`);
  const porVariante = new Map<number, OfertaBruta[]>();
  for (const r of ofs) for (const o of (r.data ?? []) as unknown as O[]) {
    const st = Array.isArray(o.stores) ? o.stores[0] : o.stores;
    const lista = porVariante.get(o.variant_id) ?? [];
    lista.push({ ...o, tienda: st?.name ?? null, envio: st?.shipping_note ?? null });
    porVariante.set(o.variant_id, lista);
  }
  const foto = new Map<number, string>();
  for (const r of fotos) for (const m of (r.data ?? []) as { variant_id: number; source_url: string }[]) if (!foto.has(m.variant_id)) foto.set(m.variant_id, m.source_url);
  const talla = new Map<number, string>();
  for (const r of tallas) for (const s of (r.data ?? []) as { variant_id: number; size_label: string }[]) if (!talla.has(s.variant_id)) talla.set(s.variant_id, s.size_label);

  const out: Producto[] = [];
  for (const v of vs) {
    const specs = v.specs ?? {};
    const familia = familiaDe(v.models.categories.slug, specs);
    if (!familia) continue;
    out.push({
      id: v.id,
      slug: v.slug,
      nombre: v.name,
      modelo: v.models.name,
      modeloId: v.models.id,
      marca: v.models.brands.name,
      marcaSlug: v.models.brands.slug,
      familia,
      tipo: familia === "ciclocomputador" ? "gps" : familia === "luz-radar" ? "radar" : null,
      ...precioDe(porVariante.get(v.id) ?? [], v.msrp_cents, specs, v.source_url),
      foto: foto.get(v.id) ?? null,
      peso: v.weight_g,
      colores: v.colors ?? [],
      talla: talla.get(v.id) ?? null,
      publicado: v.is_published,
      descripcion: v.models.description_es?.trim() || null,
      destacados: Array.isArray(specs.destacados) ? specs.destacados.filter((x): x is string => typeof x === "string" && !!x) : [],
      specs,
      discrepancias: (Array.isArray(v.discrepancias) ? (v.discrepancias as Discrepancia[]) : [])
        .filter((d) => d?.campo && d.web && d.tecnica)
        .map((d) => ({ campo: d.campo, web: String(d.web), tecnica: String(d.tecnica) })),
    });
  }
  return out;
}

/** Ficha de un producto por su slug: todas sus fotos, cuándo se comprobó el precio y los productos relacionados */
export async function getFichaProducto(slug: string): Promise<FichaProducto | null> {
  "use cache";
  cacheLife("days");
  cacheTag("catalogo", "accesorios", "productos", `producto-${slug}`);
  const todos = await getProductos();
  const p = todos.find((x) => x.slug === slug);
  if (!p) return null;
  const db = supabase();
  const [med, of] = await Promise.all([
    db.from("media").select("source_url,alt_es,sort_order").eq("variant_id", p.id).eq("kind", "foto").order("sort_order"),
    p.salida?.ofertaId
      ? db.from("offers").select("last_checked_at").eq("id", p.salida.ofertaId).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  return {
    p,
    fotos: ((med.data ?? []) as { source_url: string; alt_es: string | null }[]).map((m) => ({ url: m.source_url, alt: m.alt_es })),
    comprobado: (of.data as { last_checked_at: string | null } | null)?.last_checked_at ?? null,
    hermanos: hermanos(p, todos),
    otrasVersiones: otrasVersiones(p, todos),
    deLaMarca: deLaMarca(p, todos),
    alternativas: alternativas(p, todos),
  };
}
