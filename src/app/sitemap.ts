import type { MetadataRoute } from "next";

import { getCatalog, getFechasFichas, getSlugs } from "@/lib/catalog/load";
import { POSTS } from "@/lib/cuaderno";
import { aLaVenta, allLandings, marcaTipoLandings, MIN_BICIS } from "@/lib/landings";
import { FAMILIAS, FAMILIAS_ORDEN, GRUPOS, rutaFamilia, rutaGrupo } from "@/lib/productos/familias";
import { getProductos } from "@/lib/productos/load";

const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [slugs, bikes, fechas, productos] = await Promise.all([getSlugs(), getCatalog({ sizes: false }), getFechasFichas(), getProductos().catch(() => [])]);
  // Productos que no son bicis: solo los publicados (en local salen también los de prueba, que no se indexan) y sus listados con algo
  const publicados = productos.filter((p) => p.publicado);
  const conFamilia = new Set(publicados.map((p) => p.familia));
  const listados = publicados.length
    ? [
        "/accesorios",
        ...(Object.keys(GRUPOS) as (keyof typeof GRUPOS)[]).filter((g) => FAMILIAS_ORDEN.some((f) => FAMILIAS[f].grupo === g && conFamilia.has(f))).map(rutaGrupo),
        ...FAMILIAS_ORDEN.filter((f) => conFamilia.has(f)).map(rutaFamilia),
      ]
    : [];
  // Marcas con página indexable (las de menos de MIN_BICIS bicis no se indexan)
  const porMarca = new Map<string, number>();
  for (const b of aLaVenta(bikes)) porMarca.set(b.brandSlug, (porMarca.get(b.brandSlug) ?? 0) + 1);
  const marcas = [...porMarca.entries()].filter(([, n]) => n >= MIN_BICIS).map(([s]) => s);
  return [
    { url: `${site}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${site}/guia`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${site}/comparador`, changeFrequency: "daily", priority: 0.8 },
    { url: `${site}/talla-bicicleta`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${site}/cuaderno`, changeFrequency: "weekly", priority: 0.8 },
    ...POSTS.map((p) => ({ url: `${site}/cuaderno/${p.slug}`, lastModified: p.actualizada, changeFrequency: "monthly" as const, priority: 0.8 })),
    { url: `${site}/bicis`, changeFrequency: "weekly", priority: 0.8 },
    ...allLandings(bikes).map((l) => ({ url: `${site}/bicis/${l.ruta.join("/")}`, changeFrequency: "weekly" as const, priority: 0.8 })),
    ...listados.map((r) => ({ url: `${site}${r}`, changeFrequency: "weekly" as const, priority: 0.7 })),
    ...publicados.map((p) => ({ url: `${site}/accesorio/${p.slug}`, changeFrequency: "weekly" as const, priority: 0.6 })),
    { url: `${site}/marcas`, changeFrequency: "weekly", priority: 0.7 },
    ...marcas.map((m) => ({ url: `${site}/marcas/${m}`, changeFrequency: "weekly" as const, priority: 0.7 })),
    ...marcaTipoLandings(bikes).map((l) => ({ url: `${site}/marcas/${l.slug}/${l.tipo}`, changeFrequency: "weekly" as const, priority: 0.6 })),
    // lastmod solo en las fichas, que es donde hay una fecha real de cambio (bici o precio): Google ignora
    // lastmod si no es fiable, así que no se pone en las páginas de listado
    ...slugs.map((slug) => {
      const fecha = fechas.get(slug);
      return { url: `${site}/bici/${slug}`, ...(fecha ? { lastModified: fecha } : {}), changeFrequency: "weekly" as const, priority: 0.6 };
    }),
  ];
}
