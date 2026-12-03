import "server-only";
import { cacheLife, cacheTag } from "next/cache";

import { supabase } from "../supabase/server";
import type { Accesorio, FichaAcc, TipoAcc } from "./tipos";

const CATEGORIAS = ["electronica-ciclocomputadores", "accesorio-luces"];
const COLS = "id,slug,name,msrp_cents,weight_g,specs,source_url,data_notes,is_published,models!inner(id,name,brands!inner(name,slug),categories!inner(slug))";
const sinPublicar = () => process.env.ACCESORIOS_SIN_PUBLICAR === "1";

/**
 * GPS y luces con radar para el recomendador de accesorios. En la web publicada solo los publicados; en local con
 * ACCESORIOS_SIN_PUBLICAR=1 (en .env.local) también los no publicados, para probar sin tocar is_published (la base es la
 * misma que la de roodada.com; decisión de Edgar 3-12-2026: «publicar pero en local»).
 * Precio: la oferta en stock más barata; sin oferta, el PVP de la marca (msrp_cents); con oferta pero sin stock, no sale.
 * Luces sin radar: aún no (pronto).
 */
export async function getAccesorios(): Promise<Accesorio[]> {
  "use cache";
  cacheLife("days");
  cacheTag("catalogo", "accesorios");
  const db = supabase();
  let q = db
    .from("variants")
    .select(COLS)
    .in("models.categories.slug", CATEGORIAS);
  if (!sinPublicar()) q = q.eq("is_published", true);
  const { data: vs, error } = await q.order("id");
  if (error) throw new Error(error.message);
  type V = { id: number; slug: string; name: string; msrp_cents: number | null; weight_g: number | null; specs: Record<string, unknown> | null; source_url: string | null;
    models: { id: number; name: string; brands: { name: string; slug: string }; categories: { slug: string } } };
  const rows = (vs ?? []) as unknown as V[];
  const ids = rows.map((v) => v.id);
  if (!ids.length) return [];
  const [ofs, med] = await Promise.all([
    db.from("offers").select("variant_id,final_price_cents,in_stock,url,original_currency,original_price_minor").eq("is_active", true).in("variant_id", ids),
    db.from("media").select("variant_id,source_url,sort_order").eq("kind", "foto").in("variant_id", ids).order("sort_order"),
  ]);
  type O = { variant_id: number; final_price_cents: number | null; in_stock: boolean; url: string; original_currency: string | null; original_price_minor: number | null };
  const mejor = new Map<number, O>();
  const conOferta = new Set<number>();
  for (const o of (ofs.data ?? []) as O[]) {
    conOferta.add(o.variant_id);
    if (!o.in_stock || o.final_price_cents === null) continue;
    const cur = mejor.get(o.variant_id);
    if (!cur || o.final_price_cents < (cur.final_price_cents ?? Infinity)) mejor.set(o.variant_id, o);
  }
  const foto = new Map<number, string>();
  for (const m of (med.data ?? []) as { variant_id: number; source_url: string }[]) if (!foto.has(m.variant_id)) foto.set(m.variant_id, m.source_url);

  const out: Accesorio[] = [];
  for (const v of rows) {
    const specs = v.specs ?? {};
    const cat = v.models.categories.slug;
    const tipo: TipoAcc | null = cat === "electronica-ciclocomputadores" ? "gps" : specs.radar === true ? "radar" : null;
    if (!tipo) continue; // luces sin radar: pronto
    const o = mejor.get(v.id);
    // Con tienda pero sin stock (p. ej. Edge 1060): fuera, como las bicis agotadas (a la venta = en stock y con precio)
    if (!o && conOferta.has(v.id)) continue;
    const pc = specs.precio_convertido as { moneda: string; original_minor: number } | undefined;
    out.push({
      id: v.id,
      slug: v.slug,
      nombre: v.name,
      modelo: v.models.name,
      modeloId: v.models.id,
      marca: v.models.brands.name,
      marcaSlug: v.models.brands.slug,
      tipo,
      precio: o ? o.final_price_cents : v.msrp_cents,
      origen: o ? "tienda" : v.msrp_cents !== null ? "pvp" : "sin_precio",
      convertido: o?.original_currency
        ? { moneda: o.original_currency, original: o.original_price_minor ?? 0 }
        : !o && pc
          ? { moneda: pc.moneda, original: pc.original_minor }
          : null,
      foto: foto.get(v.id) ?? null,
      peso: v.weight_g,
      url: o?.url ?? v.source_url ?? "",
      specs,
    });
  }
  return out;
}

/**
 * Ficha de un accesorio por su slug (también sin stock: la ficha enseña lo que costaba y que no hay). Misma regla de publicadas
 * que getAccesorios. «Otros»: del mismo tipo y marca, a la venta (hasta 3).
 */
export async function getAccesorioFicha(slug: string): Promise<FichaAcc | null> {
  "use cache";
  cacheLife("days");
  cacheTag("catalogo", "accesorios", `accesorio-${slug}`);
  const db = supabase();
  let q = db.from("variants").select(COLS).eq("slug", slug).in("models.categories.slug", CATEGORIAS);
  if (!sinPublicar()) q = q.eq("is_published", true);
  const { data } = await q.maybeSingle();
  type V = { id: number; slug: string; name: string; msrp_cents: number | null; weight_g: number | null; specs: Record<string, unknown> | null;
    source_url: string | null; data_notes: string | null; models: { id: number; name: string; brands: { name: string; slug: string }; categories: { slug: string } } };
  const v = data as unknown as V | null;
  if (!v) return null;
  const specs = v.specs ?? {};
  const tipo: TipoAcc | null = v.models.categories.slug === "electronica-ciclocomputadores" ? "gps" : specs.radar === true ? "radar" : null;
  if (!tipo) return null;
  const [ofs, med, todos] = await Promise.all([
    db.from("offers").select("final_price_cents,in_stock,url,last_checked_at,original_currency,original_price_minor,stores(name)").eq("variant_id", v.id).eq("is_active", true),
    db.from("media").select("source_url,alt_es,sort_order").eq("variant_id", v.id).eq("kind", "foto").order("sort_order"),
    getAccesorios(),
  ]);
  type O = { final_price_cents: number | null; in_stock: boolean; url: string; last_checked_at: string | null; original_currency: string | null;
    original_price_minor: number | null; stores: { name: string } | { name: string }[] | null };
  const os = ((ofs.data ?? []) as O[]).sort((x, y) => Number(y.in_stock) - Number(x.in_stock) || (x.final_price_cents ?? Infinity) - (y.final_price_cents ?? Infinity));
  const o = os[0];
  const st = o ? (Array.isArray(o.stores) ? o.stores[0] : o.stores) : null;
  const pc = specs.precio_convertido as { moneda: string; original_minor: number } | undefined;
  const a: Accesorio = {
    id: v.id, slug: v.slug, nombre: v.name, modelo: v.models.name, modeloId: v.models.id, marca: v.models.brands.name, marcaSlug: v.models.brands.slug,
    tipo,
    precio: o ? o.final_price_cents : v.msrp_cents,
    origen: o ? "tienda" : v.msrp_cents !== null ? "pvp" : "sin_precio",
    convertido: o?.original_currency ? { moneda: o.original_currency, original: o.original_price_minor ?? 0 } : !o && pc ? { moneda: pc.moneda, original: pc.original_minor } : null,
    foto: (med.data ?? [])[0]?.source_url ?? null,
    peso: v.weight_g,
    url: o?.url ?? v.source_url ?? "",
    specs,
  };
  return {
    a,
    fotos: ((med.data ?? []) as { source_url: string; alt_es: string | null }[]).map((m) => ({ url: m.source_url, alt: m.alt_es })),
    tienda: st?.name ?? null,
    enStock: o ? o.in_stock : null,
    comprobado: o?.last_checked_at ?? null,
    notas: v.data_notes,
    otros: todos.filter((x) => x.tipo === tipo && x.marcaSlug === a.marcaSlug && x.id !== a.id).slice(0, 3),
  };
}
