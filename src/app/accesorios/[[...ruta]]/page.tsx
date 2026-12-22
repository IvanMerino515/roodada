import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { JsonLd } from "@/components/JsonLd";
import { TarjetaProducto } from "@/components/TarjetaProducto";
import { int } from "@/lib/format";
import { FAMILIAS, FAMILIAS_ORDEN, GRUPOS, listadoDe, migas, rutaFamilia, rutaGrupo, RUTAS_LISTADO, type Familia, type Listado } from "@/lib/productos/familias";
import { getProductos } from "@/lib/productos/load";
import { RUTA_GPS, RUTA_RELOJES, rutaLuces } from "@/lib/productos/posiciones";
import { aLaVentaProducto } from "@/lib/productos/precio";
import type { Producto } from "@/lib/productos/tipos";
import { abs, breadcrumbJsonLd } from "@/lib/seo";

// Todas las páginas se generan con sus slugs (generateStaticParams) y salen de caché: esperar a `params` fuera de
// <Suspense> no retrasa nada, así que la ruta puede bloquear (como el Cuaderno)
export const instant = false;

export function generateStaticParams() {
  return RUTAS_LISTADO.map((ruta) => ({ ruta }));
}

const titulo = (l: Listado) =>
  l.clase === "indice" ? "Accesorios de ciclismo" : l.clase === "grupo" ? `${GRUPOS[l.grupo].nombre} para bici` : `${FAMILIAS[l.familia].plural} para bici`;
const intro = (l: Listado) =>
  l.clase === "indice"
    ? "Luces, ciclocomputadores y relojes GPS con los datos oficiales de cada marca y el precio comprobado."
    : l.clase === "grupo" ? GRUPOS[l.grupo].intro : FAMILIAS[l.familia].intro;
const familiasDe = (l: Listado): Familia[] =>
  l.clase === "familia" ? [l.familia] : l.clase === "grupo" ? FAMILIAS_ORDEN.filter((f) => FAMILIAS[f].grupo === l.grupo) : FAMILIAS_ORDEN;
const ruta = (l: Listado) => (l.clase === "indice" ? "/accesorios" : l.clase === "grupo" ? rutaGrupo(l.grupo) : rutaFamilia(l.familia));

/** A la venta primero; luego por precio, de menor a mayor */
const orden = (a: Producto, b: Producto) =>
  Number(aLaVentaProducto(b)) - Number(aLaVentaProducto(a)) || (a.precio ?? Infinity) - (b.precio ?? Infinity);

export async function generateMetadata({ params }: PageProps<"/accesorios/[[...ruta]]">): Promise<Metadata> {
  const l = listadoDe((await params).ruta ?? []);
  if (!l) return {};
  const fams = familiasDe(l);
  const n = (await getProductos()).filter((p) => fams.includes(p.familia)).length;
  return {
    title: `${titulo(l)}: precios y características`,
    description: intro(l),
    alternates: { canonical: ruta(l) },
    // Sin productos publicados (aún en pruebas) la página existe pero no se indexa
    ...(n === 0 ? { robots: { index: false, follow: true } } : {}),
  };
}

/**
 * Listados de productos que no son bicis (8-12-2026): /accesorios, /accesorios/<grupo> y /accesorios/<familia>. Son el
 * destino de las migas de la ficha y la base de las páginas de entrada de accesorios (pendiente: preguntas con cifras y
 * filtros, como las de bicis). Familias y rutas: src/lib/productos/familias.ts.
 */
export default async function AccesoriosPage({ params }: PageProps<"/accesorios/[[...ruta]]">) {
  const l = listadoDe((await params).ruta ?? []);
  if (!l) notFound();
  const fams = familiasDe(l);
  const todos = await getProductos();
  const xs = todos.filter((p) => fams.includes(p.familia)).sort(orden);
  const comparador = fams.every((f) => f.startsWith("luz-"))
    ? rutaLuces(l.clase === "familia" && l.familia !== "luz-delantera" ? "trasera" : "delantera")
    : l.clase === "familia" && l.familia === "ciclocomputador" ? RUTA_GPS
    : l.clase === "familia" && l.familia === "reloj" ? RUTA_RELOJES : null;
  const marcas = new Set(xs.map((p) => p.marcaSlug)).size;
  const camino = l.clase === "familia" ? migas(l.familia).slice(0, -1) : l.clase === "grupo" ? [{ nombre: "Accesorios", ruta: "/accesorios" }] : [];

  return (
    <div className="wrap pt-2 pb-4 grid grid-cols-[minmax(0,1fr)] gap-4">
      <JsonLd
        data={[
          breadcrumbJsonLd([...camino.map((c) => ({ name: c.nombre, path: c.ruta })), { name: titulo(l), path: ruta(l) }]),
          ...(l.clase === "familia" && xs.length
            ? [{
                "@context": "https://schema.org",
                "@type": "ItemList",
                name: titulo(l),
                itemListElement: xs.slice(0, 30).map((p, i) => ({ "@type": "ListItem", position: i + 1, url: abs(`/accesorio/${p.slug}`), name: `${p.marca} ${p.nombre}` })),
              }]
            : []),
        ]}
      />
      {camino.length > 0 && (
        <nav aria-label="Estás en" className="eyebrow">
          <ol className="flex flex-wrap gap-1 list-none m-0 p-0">
            {camino.map((c, i) => (
              <li key={c.ruta}>
                <Link href={c.ruta} className="link inline-flex items-center min-h-3">{c.nombre}</Link>
                {i < camino.length - 1 && " /"}
              </li>
            ))}
          </ol>
        </nav>
      )}

      <header className="grid gap-1 max-w-[70ch]">
        <h1 className="text-h1 uppercase">{titulo(l)}</h1>
        <p>{intro(l)}</p>
        {xs.length > 0 && (
          <p className="eyebrow num">
            {int(xs.length)} productos · {int(marcas)} marcas
          </p>
        )}
        {xs.length > 1 && comparador && (
          <p>
            <Link href={comparador} className="btn">Comparar {fams[0] === "ciclocomputador" ? "ciclocomputadores" : fams[0] === "reloj" ? "relojes" : "luces"} <span aria-hidden="true">→</span></Link>
          </p>
        )}
      </header>

      {xs.length === 0 ? (
        <p className="border border-border bg-surface px-2 py-2 max-w-[70ch]">
          Estamos cargando estos productos. Muy pronto los tendrás aquí, con sus datos y su precio.
        </p>
      ) : l.clase === "familia" ? (
        <ul className="grid grid-cols-2 lg:grid-cols-4 gap-1 md:gap-2 list-none m-0 p-0">
          {xs.map((p) => <li key={p.id}><TarjetaProducto p={p} /></li>)}
        </ul>
      ) : (
        fams.map((f) => {
          const deF = xs.filter((p) => p.familia === f);
          if (!deF.length) return null;
          return (
            <section key={f} aria-labelledby={`f-${f}`} className="grid gap-2">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-t border-border pt-2">
                <h2 id={`f-${f}`} className="font-display text-h3 uppercase">{FAMILIAS[f].plural}</h2>
                <Link href={rutaFamilia(f)} className="link">Ver los {int(deF.length)} →</Link>
              </div>
              <ul className="grid grid-cols-2 lg:grid-cols-4 gap-1 md:gap-2 list-none m-0 p-0">
                {deF.slice(0, 4).map((p) => <li key={p.id}><TarjetaProducto p={p} /></li>)}
              </ul>
            </section>
          );
        })
      )}

      <p className="border-t border-border pt-2">
        ¿No sabes qué necesitas? <Link href="/guia" className="link">Te hacemos unas preguntas y te lo recomendamos</Link>.
      </p>
    </div>
  );
}
