import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Gallery } from "@/components/Gallery";
import { InfoTip } from "@/components/InfoTip";
import { JsonLd } from "@/components/JsonLd";
import { PriceChecked } from "@/components/PriceChecked";
import { SpecRow } from "@/components/SpecTable";
import { fotoProducto, TarjetaProducto } from "@/components/TarjetaProducto";
import { valor } from "@/lib/accesorios/ficha";
import { FAMILIAS, migas } from "@/lib/productos/familias";
import { getFichaProducto, getProductos } from "@/lib/productos/load";
import { rutaCompararCon } from "@/lib/productos/comparar";
import { avisosPrecio, disponible, precioTexto, textoSalida } from "@/lib/productos/precio";
import { sistemasPropios } from "@/lib/productos/reloj";
import { descripcionProducto, faqJsonLd, nombreProducto, preguntasProducto, productoJsonLd, tituloProducto } from "@/lib/productos/seo";
import { apartados, avisos, tablaModos, versiones, vistazo } from "@/lib/productos/specs";
import { breadcrumbJsonLd } from "@/lib/seo";

// Las fichas salen de caché, así que la ruta puede bloquear esperando a `params` fuera de <Suspense> (como el Cuaderno)
export const instant = false;

/** ⓘ de la «Descripción» de las luces (Edgar, 11-12-2026): de dónde salen el texto y las viñetas */
const ORIGEN_DESCRIPCION = "Datos sacados del fabricante o de la información proporcionada por el fabricante.";

// Con cacheComponents la ruta necesita sus slugs al compilar; sin productos publicados, uno de relleno (sale «no encontrado»)
// Como en las fichas de bici: al compilar, solo unas pocas; el resto, en la primera visita. Con las 840 publicadas
// (22-12-2026) el build moría con «RangeError: Invalid string length».
const FICHAS_EN_BUILD = 100;

export async function generateStaticParams() {
  const xs = await getProductos();
  return xs.length ? xs.slice(0, FICHAS_EN_BUILD).map((x) => ({ slug: x.slug })) : [{ slug: "sin-productos" }];
}

export async function generateMetadata({ params }: PageProps<"/accesorio/[slug]">): Promise<Metadata> {
  const f = await getFichaProducto((await params).slug);
  if (!f) return {};
  const { p } = f;
  const foto = fotoProducto(p.foto);
  return {
    title: tituloProducto(p),
    description: descripcionProducto(p),
    alternates: { canonical: `/accesorio/${p.slug}` },
    // Lo no publicado solo se ve en local (ACCESORIOS_SIN_PUBLICAR=1): que no se indexe nunca
    ...(p.publicado ? {} : { robots: { index: false, follow: false } }),
    openGraph: { type: "website", ...(foto.startsWith("http") ? { images: [foto] } : {}) },
  };
}

/**
 * Ficha de producto que no es bici (8-12-2026): luces, ciclocomputadores, relojes y rodillos. Diseño de la de Edgar (mockup «Ficha ·
 * Wahoo ELEMNT ACE»: marco, galería y filas de dato) con las migas y el SEO de las fichas de bici: Product, migas y preguntas
 * en JSON-LD, otros de la marca y alternativas por precio. Reglas de precio y datos: docs/ACCESORIOS_FRONT.md.
 */
export default async function ProductoPage({ params }: PageProps<"/accesorio/[slug]">) {
  const f = await getFichaProducto((await params).slug);
  if (!f) notFound();
  const { p } = f;
  const fam = FAMILIAS[p.familia];
  const nombre = nombreProducto(p);
  const fotos = f.fotos.map((x) => ({ ...x, url: fotoProducto(x.url) })).filter((x, i, xs) => xs.findIndex((y) => y.url === x.url) === i);
  const grupos = apartados(p);
  const chips = vistazo(p);
  const ayuda = avisosPrecio(p);
  const antes = avisos(p);
  const otras = versiones(p);
  const modos = tablaModos(p);
  const propios = p.familia === "reloj" ? sistemasPropios(p.specs) : [];
  const notaModos = typeof p.specs.modes_nota === "string" ? p.specs.modes_nota : null;
  const esLuz = p.familia.startsWith("luz-");
  const compararCon = rutaCompararCon(p);
  const salida = textoSalida(p);
  const peculiaridad = typeof p.specs.peculiaridad_i === "string" ? p.specs.peculiaridad_i : null;
  const preguntas = preguntasProducto(p, { comprobado: f.comprobado, hermanos: f.hermanos });
  const camino = migas(p.familia, p.specs);
  const precio = <span className="font-display text-h3 num">{precioTexto(p)}</span>;

  return (
    <div className="wrap pt-2 pb-4 grid grid-cols-[minmax(0,1fr)] gap-4">
      {/* Para Google y los buscadores de IA: qué producto es, su precio, dónde está en la web y sus preguntas */}
      <JsonLd
        data={[
          productoJsonLd(p, fotos),
          breadcrumbJsonLd([...camino.map((c) => ({ name: c.nombre, path: c.ruta })), { name: nombre, path: `/accesorio/${p.slug}` }]),
          ...(preguntas.length ? [faqJsonLd(preguntas)] : []),
        ]}
      />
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

      <article className="border border-border bg-white" aria-labelledby="nombre">
        <header className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-2 py-2 border-b border-border">
          <p className="font-display text-h4 uppercase leading-none">{p.marca}</p>
          <p className="eyebrow">{fam.singular}</p>
        </header>
        <div className="lg:grid lg:grid-cols-12">
          <div className="lg:col-span-7 lg:border-r border-border">
            <Gallery photos={fotos.length ? fotos : [{ url: fotoProducto(null), alt: null }]} name={nombre} />
            <p className="text-small px-2 py-1.5 border-t border-border">Fotos: web oficial de {p.marca}.</p>
          </div>
          <dl className="lg:col-span-5 m-0 border-t border-border lg:border-t-0 [&>div:first-child]:border-t-0">
            <SpecRow label="Modelo">
              <h1 id="nombre" className="font-display text-h2 leading-tight">
                <span className="sr-only">{p.marca} </span>
                {peculiaridad ? <InfoTip label="Lo que tiene de especial" text={peculiaridad}>{p.nombre}</InfoTip> : p.nombre}
              </h1>
            </SpecRow>
            <SpecRow label="Precio">
              {ayuda.length ? (
                <InfoTip label="Cómo leemos este precio" text={<span className="grid gap-1">{ayuda.map((a) => <span key={a}>{a}</span>)}</span>}>
                  {precio}
                </InfoTip>
              ) : (
                precio
              )}
            </SpecRow>
            {f.hermanos.length > 1 && (
              <SpecRow label="Tamaño de esfera">
                <ul className="list-none m-0 p-0 grid gap-0.5">
                  {f.hermanos.map((h) => (
                    <li key={h.id}>
                      {h.id === p.id ? (
                        <span aria-current="true" className="inline-flex min-h-3 items-center gap-1 bg-choice text-on-choice px-1 font-semibold">
                          {h.talla ?? h.nombre} · {precioTexto(h)}
                        </span>
                      ) : (
                        <Link href={`/accesorio/${h.slug}`} className="link inline-flex min-h-3 items-center">
                          {h.talla ?? h.nombre} · {precioTexto(h)}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </SpecRow>
            )}
            <SpecRow label="Disponible" className={p.enStock === false ? "bg-surface" : ""}>
              {p.enStock === false ? <strong>{disponible(p)}</strong> : disponible(p)}
            </SpecRow>
            {f.comprobado && (
              <SpecRow label="Actualizado">
                <PriceChecked iso={f.comprobado} />
              </SpecRow>
            )}
            {chips.length > 0 && (
              <SpecRow label="De un vistazo">
                <ul className="list-none m-0 p-0 flex flex-wrap gap-1">
                  {chips.map((c) => <li key={c} className="border border-border px-1 py-0.5 text-small">{c.charAt(0).toUpperCase() + c.slice(1)}</li>)}
                </ul>
              </SpecRow>
            )}
            {(p.descripcion || p.destacados.length > 0) && (
              <SpecRow label="Descripción">
                {p.descripcion && (
                  <div className="mb-1">
                    {esLuz ? <InfoTip label="De dónde salen estos datos" text={ORIGEN_DESCRIPCION}>{p.descripcion}</InfoTip> : p.descripcion}
                  </div>
                )}
                {p.destacados.length > 0 && (
                  <ul className="m-0 pl-3 grid gap-0.5 text-small list-disc">
                    {p.destacados.map((d, i) => (
                      <li key={d}>{esLuz && !p.descripcion && i === 0 ? <InfoTip label="De dónde salen estos datos" text={ORIGEN_DESCRIPCION}>{d}</InfoTip> : d}</li>
                    ))}
                  </ul>
                )}
              </SpecRow>
            )}
            {p.colores.length > 0 && <SpecRow label="Colores">{p.colores.join(", ")}</SpecRow>}
            {salida && (
              <div className="border-t border-border px-2 py-2 grid gap-1">
                <a href={`/ir/${p.slug}`} rel="sponsored nofollow noopener" target="_blank" className="btn btn-solid btn-lg justify-between">
                  {salida} <span aria-hidden="true">↗</span>
                </a>
                <span className="text-small">Se abre en otra pestaña. Roodada no vende: te lleva a la tienda.</span>
              </div>
            )}
            {compararCon && (
              <div className="border-t border-border px-2 py-2">
                <Link href={compararCon} className="btn w-full">Comparar con {esLuz ? "otras luces" : p.familia === "reloj" ? "otros relojes" : p.familia === "rodillo" ? "otros rodillos" : "otros ciclocomputadores"} <span aria-hidden="true">→</span></Link>
              </div>
            )}
          </dl>
        </div>
      </article>

      {antes.length > 0 && (
        <section aria-labelledby="antes" className="border border-border bg-surface px-2 py-2 grid gap-1">
          <h2 id="antes" className="eyebrow">Antes de comprar</h2>
          <ul className="m-0 pl-2 grid gap-0.5">
            {antes.map((a) => <li key={a}>{a}</li>)}
          </ul>
        </section>
      )}

      <section className="border border-border bg-white" aria-labelledby="especificaciones">
        <header className="flex flex-wrap items-baseline justify-between gap-2 px-2 py-2 border-b border-border">
          <h2 id="especificaciones" className="font-display text-h3 uppercase">Especificaciones</h2>
        </header>
        {grupos.map((g) => (
          <div key={g.titulo}>
            <p className="eyebrow bg-surface px-2 py-1 border-t border-border">{g.titulo}</p>
            <dl className="m-0">
              {g.filas.map((r) => (
                <SpecRow key={r.label} label={r.label} muted={r.valor === null}>
                  {r.info ? <InfoTip label={`Sobre «${r.label}»`} text={r.info}>{valor(r.valor)}</InfoTip> : valor(r.valor)}
                </SpecRow>
              ))}
            </dl>
          </div>
        ))}
        {propios.length > 0 && (
          <div>
            <p className="eyebrow bg-surface px-2 py-1 border-t border-border">Además este dispositivo tiene…</p>
            <ul className="m-0 px-2 py-1.5 pl-4 border-t border-border grid gap-0.5 list-disc">
              {propios.map((x) => <li key={x.nombre}><InfoTip label={`Qué es ${x.nombre}`} text={x.info}>{x.nombre}</InfoTip></li>)}
            </ul>
            <p className="text-small px-2 pb-1.5">Son sistemas propios de {p.marca}: no se comparan entre marcas.</p>
          </div>
        )}
        {modos.length > 0 && (
          <div>
            <div className="eyebrow bg-surface px-2 py-1 border-t border-border">
              {notaModos ? <InfoTip label="Sobre los modos de luz" text={notaModos}>Modos de luz</InfoTip> : "Modos de luz"}
            </div>
            <div className="overflow-x-auto border-t border-border">
              <table className="w-full text-small num">
                <thead>
                  <tr className="text-left">
                    <th scope="col" className="eyebrow px-2 py-1">Modo</th>
                    <th scope="col" className="eyebrow px-2 py-1">Luz</th>
                    <th scope="col" className="eyebrow px-2 py-1">Autonomía</th>
                  </tr>
                </thead>
                <tbody>
                  {modos.map((m, i) => (
                    <tr key={`${m.modo}-${i}`} className="border-t border-border">
                      <th scope="row" className="font-normal text-left px-2 py-1">{m.modo}</th>
                      <td className="px-2 py-1">{m.lm}</td>
                      <td className="px-2 py-1">{m.horas}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
        {f.otrasVersiones.length > 0 && (
          <div>
            <p className="eyebrow bg-surface px-2 py-1 border-t border-border">Otras versiones de este {fam.singular.toLowerCase()}</p>
            <ul className="list-none m-0 px-2 py-1 border-t border-border grid gap-0.5">
              {f.otrasVersiones.map((x) => (
                <li key={x.id}>
                  <Link href={`/accesorio/${x.slug}`} className="link inline-flex min-h-3 items-center">{x.nombre} · {precioTexto(x)}</Link>
                </li>
              ))}
            </ul>
          </div>
        )}
        {otras.length > 1 && (
          <div>
            <p className="eyebrow bg-surface px-2 py-1 border-t border-border">{p.familia === "reloj" ? "Colores y acabados" : "Otras versiones"} en la web de {p.marca}</p>
            <ul className="m-0 px-2 py-1.5 pl-4 border-t border-border grid gap-0.5 text-small">
              {otras.map((o) => <li key={o}>{o}</li>)}
            </ul>
          </div>
        )}
      </section>

      {f.deLaMarca.length > 0 && (
        <section aria-labelledby="marca" className="grid gap-2">
          <h2 id="marca" className="font-display text-h3 uppercase border-t border-border pt-2">Otros {fam.plural.toLowerCase()} de {p.marca}</h2>
          <ul className="grid grid-cols-2 lg:grid-cols-4 gap-1 md:gap-2 list-none m-0 p-0">
            {f.deLaMarca.map((x) => <li key={x.id}><TarjetaProducto p={x} /></li>)}
          </ul>
        </section>
      )}

      {f.alternativas.length > 0 && (
        <section aria-labelledby="alternativas" className="grid gap-2">
          <h2 id="alternativas" className="font-display text-h3 uppercase border-t border-border pt-2">Alternativas por un precio parecido</h2>
          <ul className="grid grid-cols-2 lg:grid-cols-4 gap-1 md:gap-2 list-none m-0 p-0">
            {f.alternativas.map((x) => <li key={x.id}><TarjetaProducto p={x} /></li>)}
          </ul>
          <p className="text-small">
            <Link href={camino[camino.length - 1].ruta} className="link">Ver todos los {fam.plural.toLowerCase()}</Link>
            {p.familia !== "reloj" && p.familia !== "rodillo" && (
              <>
                {" · "}
                <Link href="/guia" className="link">¿No sabes cuál? Te lo recomendamos</Link>
              </>
            )}
          </p>
        </section>
      )}

      {preguntas.length > 0 && (
        <section aria-labelledby="preguntas" className="grid gap-2">
          <h2 id="preguntas" className="font-display text-h3 uppercase border-t border-border pt-2">Preguntas frecuentes</h2>
          <dl className="m-0 grid gap-2 max-w-[70ch]">
            {preguntas.map((q) => (
              <div key={q.q} className="grid gap-0.5">
                <dt className="font-display font-semibold">{q.q}</dt>
                <dd className="m-0">{q.a}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </div>
  );
}
