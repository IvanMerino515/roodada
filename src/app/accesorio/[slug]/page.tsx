import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Gallery } from "@/components/Gallery";
import { InfoTip } from "@/components/InfoTip";
import { PriceChecked } from "@/components/PriceChecked";
import { SpecRow } from "@/components/SpecTable";
import { fotoAcc, precioAcc, TarjetaAccesorio } from "@/components/TarjetaAccesorio";
import { apartados, cuenta, valor, vistazo } from "@/lib/accesorios/ficha";
import { getAccesorioFicha, getAccesorios } from "@/lib/accesorios/load";
import { convertedHelp } from "@/lib/priceOrigin";

const TIPO = { gps: "Ciclocomputador GPS", radar: "Luz con radar" } as const;

// Con cacheComponents la ruta necesita sus slugs al compilar; sin accesorios publicados, uno de relleno (sale «no encontrado»)
export async function generateStaticParams() {
  const xs = await getAccesorios().catch(() => []);
  return xs.length ? xs.map((x) => ({ slug: x.slug })) : [{ slug: "sin-accesorios" }];
}

export async function generateMetadata({ params }: PageProps<"/accesorio/[slug]">): Promise<Metadata> {
  const f = await getAccesorioFicha((await params).slug);
  if (!f) return {};
  // Aún en pruebas (testing_roodada): que no lo indexe nadie
  return { title: `${f.a.marca} ${f.a.nombre}: precio y especificaciones`, robots: { index: false, follow: false } };
}

/**
 * Ficha de accesorio (mockup «Ficha · Wahoo ELEMNT ACE», 3-12-2026): foto y galería, precio con su ⓘ, origen, disponible,
 * actualizado, de un vistazo y «Ver en la web oficial» (de aquí se va a comprar); debajo, todas las especificaciones.
 */
export default async function AccesorioPage({ params }: PageProps<"/accesorio/[slug]">) {
  const f = await getAccesorioFicha((await params).slug);
  if (!f) notFound();
  const { a } = f;
  const fotos = f.fotos.map((p) => ({ ...p, url: fotoAcc(p.url) })).filter((p, i, xs) => xs.findIndex((x) => x.url === p.url) === i);
  const grupos = apartados(a, a.peso);
  const n = cuenta(grupos);
  const chips = vistazo(a, a.peso);
  const ayuda = [
    a.convertido && convertedHelp({ currency: a.convertido.moneda, originalMinor: a.convertido.original }, "este producto"),
    a.origen === "pvp" && !a.convertido && `Es el precio oficial que publica ${a.marca}; se vende en tiendas y cada una puede variarlo.`,
    a.origen === "tienda" && "No incluye gastos de envío ni otros costes asociados.",
  ].filter(Boolean).join(" ");

  return (
    <div className="wrap pt-3 pb-8 grid gap-3">
      <nav aria-label="Estás en" className="eyebrow">
        <ol className="flex flex-wrap gap-1 list-none m-0 p-0">
          <li><Link href="/guia" className="link inline-flex items-center min-h-3">Recomendador</Link> /</li>
          <li>{TIPO[a.tipo]} /</li>
          <li>{a.marca}</li>
        </ol>
      </nav>

      <article className="border border-border bg-white" aria-labelledby="nombre">
        <header className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-2 py-2 border-b border-border">
          <p className="font-display text-h4 uppercase leading-none">{a.marca}</p>
          <p className="eyebrow">{TIPO[a.tipo]}</p>
        </header>
        <div className="lg:grid lg:grid-cols-12">
          <div className="lg:col-span-7 lg:border-r border-border">
            <Gallery photos={fotos.length ? fotos : [{ url: fotoAcc(null), alt: null }]} name={`${a.marca} ${a.nombre}`} />
            <p className="text-small px-2 py-1.5 border-t border-border">Fotos: web oficial de {a.marca}.</p>
          </div>
          <dl className="lg:col-span-5 m-0 border-t border-border lg:border-t-0 [&>div:first-child]:border-t-0">
            <SpecRow label="Modelo">
              <h1 id="nombre" className="font-display text-h2 leading-tight"><span className="sr-only">{a.marca} </span>{a.nombre}</h1>
            </SpecRow>
            <SpecRow label="Precio">
              {ayuda ? (
                <InfoTip label="Cómo leemos este precio" text={ayuda}>
                  <span className="font-display text-h3 num">{precioAcc(a)}</span>
                </InfoTip>
              ) : (
                <span className="font-display text-h3 num">{precioAcc(a)}</span>
              )}
            </SpecRow>
            <SpecRow label="Origen">
              {a.origen === "tienda" ? (f.tienda ?? "Tienda oficial") : a.origen === "pvp" ? `PVP de ${a.marca} (se vende en tiendas)` : `${a.marca} no publica precio`}
            </SpecRow>
            <SpecRow label="Disponible" className={f.enStock === false ? "bg-surface" : ""}>
              {f.enStock === null ? (
                <>Consulta en tiendas.</>
              ) : f.enStock ? (
                <><span aria-hidden="true">🟢</span> En stock</>
              ) : (
                <><span aria-hidden="true">🔴</span> <strong>Sin stock ahora</strong></>
              )}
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
            {a.url && (
              <div className="border-t border-border px-2 py-2 grid gap-1">
                <a href={a.url} target="_blank" rel="noopener noreferrer" className="btn btn-solid btn-lg justify-between">
                  Ver en la web oficial <span aria-hidden="true">↗</span>
                </a>
                <span className="text-small">Link a la web oficial de {a.marca} (se abre en otra pestaña).</span>
              </div>
            )}
          </dl>
        </div>
      </article>

      <section className="border border-border bg-white" aria-labelledby="especificaciones">
        <header className="flex flex-wrap items-baseline justify-between gap-2 px-2 py-2 border-b border-border">
          <h2 id="especificaciones" className="font-display text-h3 uppercase">Especificaciones</h2>
          <span className="eyebrow num">{n.campos} campos · {n.publicados} publicados</span>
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
        {f.notas && (
          <div>
            <p className="eyebrow bg-surface px-2 py-1 border-t border-border">Notas de la ficha</p>
            <p className="px-2 py-1.5 border-t border-border text-small">{f.notas}</p>
          </div>
        )}
      </section>

      {f.otros.length > 0 && (
        <section aria-labelledby="otros" className="grid gap-2">
          <h2 id="otros" className="font-display text-h3 uppercase">Otros {a.tipo === "gps" ? "ciclocomputadores" : "radares"} de {a.marca}</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {f.otros.map((o) => <TarjetaAccesorio key={o.id} a={o} />)}
          </div>
        </section>
      )}
    </div>
  );
}
