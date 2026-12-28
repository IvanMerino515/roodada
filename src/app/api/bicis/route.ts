// Ayudas de la guía para el Roodador avanzado y experto:
// - ?q=tarmac&uso=carretera → buscar su bici actual en el catálogo (máx. 8, con o sin stock)
// - ?marcas=1&uso=…&electrica=…&presupuesto=…&altura=… → marcas que tienen bicis para lo que busca (para descartar) y, para
//   cada imprescindible, grupo (o superior) y platos, cuántas quedarían al marcarlo con lo demás ya marcado: cuántas caben en el presupuesto y desde cuánto empiezan (para avisar
//   «con este presupuesto el potenciómetro se queda fuera: la primera empieza en 3.000 €»)
// Solo devuelve nombres y slugs, nunca el catálogo entero.
import { z } from "zod";

import { getCatalog } from "@/lib/catalog/load";
import { fitSize } from "@/lib/recommender/sizing";
import { HAS, hasGrupo, hasPlatos, matchesElectric, matchesPreferences, matchesUse } from "@/lib/recommender/filters";
import { answersSchema, ELECTRIC, gruposFor, IMPRESCINDIBLES, platosFor, USES, type Answers, type GrupoKey, type ImprescindibleKey, type PlatosKey } from "@/lib/recommender/questions";

const keys = <T extends object>(o: T) => Object.keys(o) as [keyof T & string, ...(keyof T & string)[]];

/** Las listas llegan separadas por comas */
const lista = <T extends z.ZodType>(s: T) => z.preprocess((v) => (typeof v === "string" ? v.split(",") : v), s);
const schema = z.object({
  q: z.string().trim().min(2).max(60).optional(),
  marcas: z.literal("1").optional(),
  uso: z.enum(keys(USES)).optional(),
  electrica: z.enum(keys(ELECTRIC)).optional(),
  presupuesto: z.coerce.number().int().min(100).max(20000).optional(),
  altura: answersSchema.shape.altura.optional(),
  grupo: lista(answersSchema.shape.grupo),
  imprescindibles: lista(answersSchema.shape.imprescindibles),
  platos: answersSchema.shape.platos,
  descartar: lista(answersSchema.shape.descartar),
});

/** Sin tildes ni mayúsculas: «Cervélo» = «cervelo» */
const norm = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export async function GET(request: Request) {
  const params = Object.fromEntries([...new URL(request.url).searchParams].filter(([, v]) => v !== ""));
  const parsed = schema.safeParse(params);
  if (!parsed.success) return Response.json({ error: "Datos no válidos" }, { status: 400 });
  const { q, marcas, uso, electrica, presupuesto, altura, grupo, imprescindibles: pedidos, platos: platoPedido, descartar } = parsed.data;
  // Con la altura hacen falta las tallas: así cada opción cuenta lo mismo que el contador de la guía
  const bikes = await getCatalog({ sizes: Boolean(marcas && altura) });
  const cache = { headers: { "Cache-Control": "public, max-age=300, s-maxage=3600" } };

  if (marcas) {
    const counts = new Map<string, { slug: string; name: string; n: number }>();
    type Disp = { n: number; desde: number | null };
    const imprescindibles = Object.fromEntries((Object.keys(IMPRESCINDIBLES) as ImprescindibleKey[]).map((k) => [k, { n: 0, desde: null } as Disp]));
    const grupos = Object.fromEntries(gruposFor(uso).map((k) => [k, { n: 0, desde: null } as Disp]));
    const platos = Object.fromEntries(platosFor(uso).map((k) => [k, { n: 0, desde: null } as Disp]));
    const tally = (d: Disp, b: (typeof bikes)[number]) => {
      if (!presupuesto || b.priceCents <= presupuesto * 100) d.n++;
      const eur = b.priceCents / 100;
      if (d.desde === null || eur < d.desde) d.desde = eur;
    };
    for (const b of bikes) {
      if (!b.inStock || b.priceCents <= 0) continue;
      if (uso && !matchesUse(b, uso)) continue;
      if (electrica && uso !== "infantil" && !matchesElectric(b, electrica)) continue;
      if (altura && !fitSize(b.sizes, altura, undefined, { unica: true })) continue;
      // Cada opción, con lo demás ya marcado. De grupo y de platos vale uno: se cuenta sin los otros de su lista
      const cumple = (sin: Partial<Answers>) => matchesPreferences(b, { uso, grupo, imprescindibles: pedidos, platos: platoPedido, descartar, ...sin } as Answers);
      if (cumple({})) for (const k of Object.keys(imprescindibles) as ImprescindibleKey[]) if (HAS[k](b)) tally(imprescindibles[k], b);
      if (cumple({ grupo: [] })) for (const k of Object.keys(grupos) as GrupoKey[]) if (hasGrupo(b, k)) tally(grupos[k], b);
      if (cumple({ platos: undefined })) for (const k of Object.keys(platos) as PlatosKey[]) if (hasPlatos(b, k)) tally(platos[k], b);
      if (presupuesto && b.priceCents > presupuesto * 110) continue;
      const m = counts.get(b.brandSlug) ?? { slug: b.brandSlug, name: b.brand, n: 0 };
      m.n++;
      counts.set(b.brandSlug, m);
    }
    return Response.json(
      { marcas: [...counts.values()].sort((x, y) => y.n - x.n || x.name.localeCompare(y.name, "es")), imprescindibles, grupos, platos },
      cache,
    );
  }

  if (!q) return Response.json({ bicis: [] }, cache);
  const tokens = norm(q).split(/\s+/).filter(Boolean);
  const category = uso ? USES[uso].category : null;
  // Una por modelo y año: la búsqueda es para reconocer su bici, no para elegir versión
  const seen = new Set<string>();
  const bicis: { slug: string; label: string }[] = [];
  for (const b of bikes) {
    if (category && b.category !== category) continue;
    const text = norm(`${b.brand} ${b.name}`);
    if (!tokens.every((t) => text.includes(t))) continue;
    const key = `${b.modelId}-${b.modelYear ?? ""}-${b.name}`;
    if (seen.has(key)) continue;
    seen.add(key);
    bicis.push({ slug: b.slug, label: `${b.brand} ${b.name}${b.modelYear ? ` (${b.modelYear})` : ""}` });
    if (bicis.length >= 8) break;
  }
  return Response.json({ bicis }, cache);
}
