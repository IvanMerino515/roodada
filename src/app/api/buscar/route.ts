// Sugerencias del buscador de la cabecera (23-12-2026): ?q=garmin → resultados agrupados por tipo, pocos de cada uno.
// Solo títulos, una línea y la dirección: nunca el catálogo entero (como /api/bicis). La lista completa está en /buscar.
import { z } from "zod";

import { buscar } from "@/lib/buscar";
import { getIndiceBusqueda } from "@/lib/buscarDatos";

const schema = z.object({ q: z.string().trim().min(2).max(60) });

export async function GET(request: Request) {
  const parsed = schema.safeParse({ q: new URL(request.url).searchParams.get("q") ?? "" });
  if (!parsed.success) return Response.json({ grupos: [] });
  const grupos = buscar(await getIndiceBusqueda(), parsed.data.q, { marca: 3, seccion: 3, bici: 5, accesorio: 5, post: 2 }, true);
  // La misma búsqueda da lo mismo durante el día: que la red la guarde una hora
  return Response.json({ grupos }, { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } });
}
