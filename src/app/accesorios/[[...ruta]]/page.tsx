import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { EXTRA, FilterRow, FilterSelect } from "@/components/FilterBar";
import { FilterForm, MoreFiltersToggle } from "@/components/FilterForm";
import { JsonLd } from "@/components/JsonLd";
import { PriceFilter } from "@/components/PriceFilter";
import { TarjetaProducto } from "@/components/TarjetaProducto";
import { TypeableSelect } from "@/components/TypeableSelect";
import { PAGE_SIZE } from "@/lib/catalogFilters";
import { int } from "@/lib/format";
import { enListado, FAMILIAS, GRUPOS, listadoDe, menuAccesorios, migas, rutaElegida, rutaListado, RUTAS_LISTADO, tieneBloques, type Listado } from "@/lib/productos/familias";
import { aDireccion, filtrar, filtrosDe, leerFiltros, opcionesDe, ORDENES, SIN_FILTROS, type FiltrosProducto } from "@/lib/productos/filtros";
import { getProductos } from "@/lib/productos/load";
import { RUTA_GPS, RUTA_RELOJES, RUTA_RODILLOS, rutaLuces } from "@/lib/productos/posiciones";
import type { Producto } from "@/lib/productos/tipos";
import { abs, breadcrumbJsonLd } from "@/lib/seo";

// Todas las páginas se generan con sus slugs (generateStaticParams) y salen de caché: esperar a `params` fuera de
// <Suspense> no retrasa nada, así que la ruta puede bloquear (como el Cuaderno)
export const instant = false;

export function generateStaticParams() {
  return RUTAS_LISTADO.map((ruta) => ({ ruta }));
}

const titulo = (l: Listado) =>
  l.clase === "indice" ? "Accesorios de ciclismo" : l.clase === "grupo" ? `${GRUPOS[l.grupo].nombre} para bici` : l.seccion?.plural ?? `${FAMILIAS[l.familia].plural}${l.familia === "reloj" ? "" : " para bici"}`;
const deRuta = (path: string) => listadoDe(path.split("/").slice(2))!;
const intro = (l: Listado) =>
  l.clase === "indice"
    ? "Luces, ciclocomputadores, smartwatches deportivos y rodillos con los datos oficiales de cada marca y el precio comprobado."
    : l.clase === "grupo" ? GRUPOS[l.grupo].intro : (l.seccion ?? FAMILIAS[l.familia]).intro;
export async function generateMetadata({ params }: PageProps<"/accesorios/[[...ruta]]">): Promise<Metadata> {
  const l = listadoDe((await params).ruta ?? []);
  if (!l) return {};
  const n = (await getProductos()).filter((p) => enListado(p, l)).length;
  return {
    title: `${titulo(l)}: precios y características`,
    description: intro(l),
    alternates: { canonical: rutaListado(l) },
    // Sin productos publicados (aún en pruebas) la página existe pero no se indexa
    ...(n === 0 ? { robots: { index: false, follow: true } } : {}),
  };
}

/**
 * Listados de productos que no son bicis (8-12-2026): /accesorios, /accesorios/<grupo> y /accesorios/<familia>. Son el
 * destino de las migas de la ficha y la base de las páginas de entrada de accesorios (pendiente: preguntas con cifras,
 * como las de bicis). La cabecera es fija; la barra de filtros y la lista dependen de la dirección (src/lib/productos/filtros.ts). Familias y rutas: src/lib/productos/familias.ts.
 */
export default async function AccesoriosPage({ params, searchParams }: PageProps<"/accesorios/[[...ruta]]">) {
  const l = listadoDe((await params).ruta ?? []);
  if (!l) notFound();
  const todos = await getProductos();
  const xs = filtrar(todos.filter((p) => enListado(p, l)), SIN_FILTROS, l).lista;
  const comparador = l.clase === "grupo" || (l.clase === "familia" && l.familia.startsWith("luz-"))
    ? rutaLuces(l.clase === "familia" && l.familia !== "luz-delantera" ? "trasera" : "delantera")
    : l.clase === "familia" && l.familia === "ciclocomputador" ? RUTA_GPS
    : l.clase === "familia" && l.familia === "reloj" ? RUTA_RELOJES
    : l.clase === "familia" && l.familia === "rodillo" ? RUTA_RODILLOS : null;
  const marcas = new Set(xs.map((p) => p.marcaSlug)).size;
  const camino = l.clase === "familia" ? migas(l.familia).slice(0, l.seccion ? undefined : -1) : l.clase === "grupo" ? [{ nombre: "Accesorios", ruta: "/accesorios" }] : [];

  return (
    <>
    <div className="wrap pt-2 pb-3 grid grid-cols-[minmax(0,1fr)] gap-4">
      <JsonLd
        data={[
          breadcrumbJsonLd([...camino.map((c) => ({ name: c.nombre, path: c.ruta })), { name: titulo(l), path: rutaListado(l) }]),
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
            <Link href={comparador} className="btn">Comparar {comparador === RUTA_GPS ? "ciclocomputadores" : comparador === RUTA_RELOJES ? "smartwatches" : comparador === RUTA_RODILLOS ? "rodillos" : "luces"} <span aria-hidden="true">→</span></Link>
          </p>
        )}
      </header>

    </div>

      {xs.length === 0 ? (
        <p className="wrap"><span className="block border border-border bg-surface px-2 py-2 max-w-[70ch]">
          Estamos cargando estos productos. Muy pronto los tendrás aquí, con sus datos y su precio.
        </span></p>
      ) : (
        // Mientras se lee la dirección sale la lista sin filtrar: va en la página guardada, también para buscadores
        <Suspense fallback={<Lista l={l} xs={xs} todos={todos} f={SIN_FILTROS} />}>
          {searchParams.then((sp) => <ConFiltros l={l} xs={xs} todos={todos} sp={sp} />)}
        </Suspense>
      )}

      <div className="wrap pb-4">
        <p className="border-t border-border pt-2">
          ¿No sabes qué necesitas? <Link href="/guia" className="link">Te hacemos unas preguntas y te lo recomendamos</Link>.
        </p>
      </div>
    </>
  );
}

type Sp = Record<string, string | string[] | undefined>;
function ConFiltros({ l, xs, todos, sp }: { l: Listado; xs: Producto[]; todos: Producto[]; sp: Sp }) {
  const f = leerFiltros(sp, l, xs);
  // Sin JavaScript, el desplegable Tipo llega como parámetro: se lleva a su página
  const otro = typeof sp.tipo === "string" ? listadoDe(rutaElegida(sp.tipo, typeof sp.subtipo === "string" ? sp.subtipo : null).split("/").slice(2)) : null;
  if (otro && rutaListado(otro) !== rutaListado(l)) redirect(rutaListado(otro) + aDireccion({ ...f, pagina: 1, propios: {} }));
  return <Lista l={l} xs={xs} todos={todos} f={f} />;
}

const PRECIOS = [25, 50, 100, 150, 200, 300, 500, 1000];

/** Barra de filtros, como la del comparador de bicis (Edgar, 28-12-2026), y la lista */
function Lista({ l, xs, todos, f }: { l: Listado; xs: Producto[]; todos: Producto[]; f: FiltrosProducto }) {
  const aqui = rutaListado(l);
  const { lista, sinDato } = filtrar(xs, f, l);
  const propios = Object.entries(filtrosDe(l)).map(([k, d]) => ({ k, d, ops: opcionesDe(d, xs) })).filter((x) => x.ops.length > 0);
  const puesto = aDireccion({ ...f, orden: "precio-asc", pagina: 1 }) !== "";
  const arbol = menuAccesorios(todos);
  /** Luces, Ciclocomputadores o Smartwatches; en el índice, ninguno */
  const tipo = arbol.find((g) => aqui === g.path || g.familias.some((x) => x.path === aqui));
  const marcas = [...new Map(xs.map((p) => [p.marcaSlug, p.marca]))].map(([value, text]) => ({ value, text, label: `${text} (${int(xs.filter((p) => p.marcaSlug === value).length)})` })).sort((a, b) => a.text.localeCompare(b.text, "es"));
  const paginas = Math.max(1, Math.ceil(lista.length / PAGE_SIZE));
  const pagina = Math.min(f.pagina, paginas);

  return (
    <>
      <FilterForm key={aqui + aDireccion(f)} action={aqui} porTipo>
        <FilterRow label="Filtros principales">
          <FilterSelect id="tipo" name="tipo" label="Tipo" defaultValue={tipo?.path ?? "/accesorios"}>
            <option value="/accesorios">Todos ({int(todos.length)})</option>
            {arbol.map((g) => <option key={g.path} value={g.path}>{g.nombre} ({int(g.n)})</option>)}
          </FilterSelect>
          {tipo && tipo.familias.length > 0 && (
            <FilterSelect id="subtipo" name="subtipo" label="Subtipo" defaultValue={aqui === tipo.path ? "" : aqui}>
              <option value="">{tipo.path === "/accesorios/luces" ? "Todas" : "Todos"}</option>
              {tipo.familias.map((x) => <option key={x.path} value={x.path}>{x.titulo} ({int(x.n)})</option>)}
            </FilterSelect>
          )}
          <TypeableSelect
            id="marca" name="marca" label="Marca" defaultValue={f.marca ?? ""} allLabel="Todas" typeLabel="Escribe una marca…"
            placeholder="Escribe la marca" autocomplete extra options={marcas}
          />
          <PriceFilter steps={PRECIOS} min={f.precioMin} max={f.precioMax} />
          <FilterSelect id="orden" name="orden" label="Orden" defaultValue={f.orden}>
            {Object.entries(ORDENES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </FilterSelect>
        </FilterRow>
        <FilterRow label="Más filtros">
          <MoreFiltersToggle active={[f.marca, f.q, ...Object.values(f.propios)].filter(Boolean).length} />
          <div className={`${EXTRA} items-center border-b border-border md:border-r lg:border-b-0`}>
            <label htmlFor="q" className="eyebrow pl-2 whitespace-nowrap">Buscar:</label>
            <input id="q" name="q" type="search" defaultValue={f.q} placeholder="Marca o modelo" className="select normal-case tracking-normal placeholder:text-text placeholder:opacity-60" />
          </div>
          {propios.map(({ k, d, ops }) => (
            <FilterSelect key={k} id={k} name={k} label={d.label} defaultValue={f.propios[k] ?? ""} className="lg:border-b-0" extra>
              <option value="">Igual</option>
              {ops.map((o) => <option key={o.k} value={o.k}>{o.label} ({int(o.n)})</option>)}
            </FilterSelect>
          ))}
          <div className={`grid ${puesto ? "grid-cols-2" : "grid-cols-1"}`}>
            {puesto && <Link href={aqui} scroll={false} className="eyebrow flex items-center justify-center text-center min-h-6 border-r border-border hover:underline">Quitar filtros</Link>}
            <button type="submit" className="eyebrow min-h-6 bg-accent text-on-accent cursor-pointer hover:underline">Aplicar</button>
          </div>
        </FilterRow>
      </FilterForm>

      <div className="wrap py-2 grid grid-cols-[minmax(0,1fr)] gap-2">
        {puesto && (
          <p className="eyebrow num" role="status">
            {int(lista.length)} {lista.length === 1 ? "producto" : "productos"}
            {sinDato > 0 && <span className="normal-case tracking-normal"> · {int(sinDato)} más no {sinDato === 1 ? "publica" : "publican"} ese dato y no {sinDato === 1 ? "sale" : "salen"}</span>}
          </p>
        )}
        {tieneBloques(l) && lista.length > 0 ? (
          arbol.filter((g) => !tipo || g === tipo).map((g) => {
            if (!g.familias.length) return <Seccion key={g.path} titulo={g.nombre} path={g.path} ps={lista.filter((p) => enListado(p, deRuta(g.path)))} f={f} />;
            const suyas = g.familias.map((x) => ({ ...x, ps: lista.filter((p) => enListado(p, deRuta(x.path))) }));
            // En la página de Luces o de Smartwatches el título ya lo dice: sus bloques van directos
            if (tipo) return suyas.map((x) => <Seccion key={x.path} titulo={x.titulo} path={x.path} ps={x.ps} f={f} />);
            return suyas.some((x) => x.ps.length) && (
              <section key={g.path} aria-label={g.nombre} className="grid gap-1">
                <h2 className="font-display text-h2 uppercase"><Link href={g.path + aDireccion({ ...f, pagina: 1 })} className="hover:underline">{g.nombre}</Link></h2>
                {suyas.map((x) => <Seccion key={x.path} titulo={x.titulo} path={x.path} ps={x.ps} f={f} dentro />)}
              </section>
            );
          })
        ) : (
          <>
            {lista.length ? <Rejilla ps={lista.slice((pagina - 1) * PAGE_SIZE, pagina * PAGE_SIZE)} /> : (
              <div className="py-6">
                <p className="font-display text-h2">Ningún producto cumple todos los filtros.</p>
                <p className="mt-2"><Link href={aqui} scroll={false} className="link">Quitar filtros</Link></p>
              </div>
            )}
            {paginas > 1 && (
              <nav aria-label="Páginas" className="grid grid-cols-3 items-center border-y border-border eyebrow num">
                {pagina > 1 ? <Link className="min-h-6 flex items-center hover:underline" href={aqui + aDireccion({ ...f, pagina: pagina - 1 })}><span aria-hidden="true">←&nbsp;</span>Anteriores</Link> : <span />}
                <p className="text-center">Página {pagina} de {paginas}</p>
                {pagina < paginas ? <Link className="min-h-6 flex items-center justify-end hover:underline" href={aqui + aDireccion({ ...f, pagina: pagina + 1 })}>Siguientes<span aria-hidden="true">&nbsp;→</span></Link> : <span />}
              </nav>
            )}
          </>
        )}
      </div>
    </>
  );
}

/** Una familia en el índice o en Luces: cuatro productos y el enlace a todos, con los mismos filtros. Nunca se mezclan familias */
function Seccion({ titulo, path, ps, f, dentro = false }: { titulo: string; path: string; ps: Producto[]; f: FiltrosProducto; dentro?: boolean }) {
  if (!ps.length) return null;
  const H = dentro ? "h3" : "h2";
  return (
    <section aria-label={titulo} className="grid gap-2 pb-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2 pt-1">
        <H className={`font-display uppercase ${dentro ? "text-h4" : "text-h2"}`}>{titulo}</H>
        <Link href={path + aDireccion({ ...f, pagina: 1 })} className="link">Ver {ps.length === 1 ? "1 producto" : `los ${int(ps.length)}`} →</Link>
      </div>
      <Rejilla ps={ps.slice(0, 4)} />
    </section>
  );
}

const Rejilla = ({ ps }: { ps: Producto[] }) => (
  <ul className="grid grid-cols-2 lg:grid-cols-4 gap-1 md:gap-2 list-none m-0 p-0">
    {ps.map((p) => <li key={p.id}><TarjetaProducto p={p} /></li>)}
  </ul>
);
