import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ComponentType, ReactNode } from "react";

import { Compartir } from "@/components/Compartir";
import { JsonLd } from "@/components/JsonLd";
import { PortadaPost } from "@/components/PortadaPost";
import BlackFridayBicis2026 from "@/content/cuaderno/black-friday-bicis-2026";
import OlanoMundialRuedaPinchada from "@/content/cuaderno/olano-mundial-rueda-pinchada";
import Shimano105UltegraDuraAce from "@/content/cuaderno/shimano-105-ultegra-dura-ace";
import { CATEGORIAS, fechaLarga, post, POSTS, postsOrdenados, SECCION, type Post } from "@/lib/cuaderno";
import { abs, breadcrumbJsonLd, SITE_NAME, siteUrl } from "@/lib/seo";

/** El texto de cada post (src/content/cuaderno/<slug>.tsx). Al añadir uno: aquí y en POSTS (src/lib/cuaderno.ts) */
const TEXTOS: Record<string, ComponentType> = {
  "black-friday-bicis-2026": BlackFridayBicis2026,
  "olano-mundial-rueda-pinchada": OlanoMundialRuedaPinchada,
  "shimano-105-ultegra-dura-ace": Shimano105UltegraDuraAce,
};

// Todos los posts se generan en la compilación (generateStaticParams) y no piden datos: esperar a `params` no
// frena nada, así que la página puede bloquear en vez de enseñar un hueco con Suspense
export const instant = false;

/** La ficha de la columna izquierda: etiqueta y valor, como la ficha técnica de una exposición */
function ficha(g: Post, categoria: string): [string, ReactNode][] {
  return [
    ["Categoría", categoria],
    ["Tema", g.tema],
    ["Publicado", <time key="p" dateTime={g.publicada}>{fechaLarga(g.publicada)}</time>],
    ...(g.actualizada !== g.publicada
      ? [["Actualizado", <time key="a" dateTime={g.actualizada}>{fechaLarga(g.actualizada)}</time>] as [string, ReactNode]]
      : []),
    ["Lectura", `${g.minutos} minutos`],
    ["Datos del catálogo", <time key="d" dateTime={g.datosDe}>{fechaLarga(g.datosDe)}</time>],
    ["Por", "Equipo de Roodada"],
  ];
}

export function generateStaticParams() {
  return POSTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/cuaderno/[slug]">): Promise<Metadata> {
  const g = post((await params).slug);
  if (!g) return {};
  return {
    title: g.tituloSeo,
    description: g.descripcion,
    alternates: { canonical: `/cuaderno/${g.slug}` },
    openGraph: {
      type: "article",
      title: g.titulo,
      description: g.descripcion,
      publishedTime: g.publicada,
      modifiedTime: g.actualizada,
    },
  };
}

export default async function PostPage({ params }: PageProps<"/cuaderno/[slug]">) {
  const g = post((await params).slug);
  const Texto = g ? TEXTOS[g.slug] : undefined;
  if (!g || !Texto) notFound();
  const path = `/cuaderno/${g.slug}`;
  const categoria = CATEGORIAS[g.categoria].nombre;
  const otros = postsOrdenados().filter((o) => o.slug !== g.slug).slice(0, 6);
  const migas = [
    { name: SECCION, path: "/cuaderno" },
    { name: g.titulo, path },
  ];

  return (
    <article className="pb-8">
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": g.categoria === "guias" ? "Article" : "BlogPosting",
            articleSection: categoria,
            headline: g.titulo,
            description: g.descripcion,
            url: abs(path),
            mainEntityOfPage: abs(path),
            datePublished: g.publicada,
            dateModified: g.actualizada,
            inLanguage: "es-ES",
            // La imagen para compartir (opengraph-image.tsx): la foto si la hay, o la portada automática
            image: abs(`${path}/opengraph-image`),
            author: { "@type": "Organization", name: SITE_NAME, url: siteUrl() },
            publisher: { "@type": "Organization", name: SITE_NAME, url: siteUrl(), logo: { "@type": "ImageObject", url: abs("/logo.png") } },
          },
          breadcrumbJsonLd(migas),
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: g.preguntas.map((p) => ({ "@type": "Question", name: p.q, acceptedAnswer: { "@type": "Answer", text: p.a } })),
          },
        ]}
      />

      <nav aria-label="Estás en" className="wrap pt-2 eyebrow">
        <ol className="flex flex-wrap gap-1 list-none m-0 p-0">
          <li>
            <Link href="/cuaderno" className="link inline-flex items-center min-h-3">{SECCION}</Link> /
          </li>
          <li aria-current="page" className="inline-flex items-center min-h-3">{categoria}</li>
        </ol>
      </nav>

      {/* Arquitectura de ficha (referencia: páginas de actividad de Matadero Madrid, 30-11-2026). En escritorio,
          dos columnas: a la izquierda (4 de 12) la foto, la ficha y compartir, fija al bajar; a la derecha (6 de 12)
          el título, la entradilla y el texto; las 2 últimas, de aire. En el móvil, la columna de la ficha va primero */}
      <div className="wrap grid-swiss gap-y-3 pt-3 items-start">
        <aside
          aria-label="Ficha del post"
          className="col-span-4 md:col-span-8 lg:col-span-4 lg:sticky lg:top-10 grid gap-2 content-start"
        >
          {!g.imagen && <PortadaPost post={g} />}
          {g.imagen && (
            <figure className="m-0 grid gap-0.5">
              <Image
                src={g.imagen.src}
                alt={g.imagen.alt}
                width={1600}
                height={900}
                preload
                sizes="(min-width: 1024px) 33vw, 100vw"
                className="w-full h-auto border border-border"
              />
              {g.imagen.generada && <figcaption className="text-small text-text-muted">Imagen generada con IA.</figcaption>}
            </figure>
          )}

          <dl className="m-0 grid grid-cols-2 lg:grid-cols-1 gap-x-2 border-t border-border">
            {ficha(g, categoria).map(([etiqueta, valor]) => (
              <div key={etiqueta} className="grid gap-0.5 py-1 border-b border-border">
                <dt className="eyebrow font-semibold">{etiqueta}</dt>
                <dd className="m-0">{valor}</dd>
              </div>
            ))}
          </dl>

          <Compartir url={abs(path)} titulo={g.titulo} />
        </aside>

        <div className="col-span-4 md:col-span-8 lg:col-span-6 lg:col-start-6 grid gap-2">
          <header className="grid gap-2 pb-2">
            <h1 className="text-display uppercase text-balance">{g.titulo}</h1>
            <p className="font-display text-h3 uppercase text-balance">{g.descripcion}</p>
          </header>

          <div className="grid gap-2 [&>h2]:text-h3 [&>h2]:uppercase [&>h2]:mt-3 [&>ul]:grid [&>ul]:gap-1 [&>ul]:pl-3 [&>ul]:list-disc [&>p_a]:underline [&>p_a]:underline-offset-2 [&>ul_a]:underline [&>ul_a]:underline-offset-2">
            <Texto />
          </div>

          <section aria-labelledby="preguntas" className="grid gap-2 mt-3 border-t border-border pt-3">
            <h2 id="preguntas" className="text-h3 uppercase">Preguntas frecuentes</h2>
            <dl className="m-0 grid gap-2">
              {g.preguntas.map((p) => (
                <div key={p.q} className="grid gap-0.5">
                  <dt className="font-display font-semibold">{p.q}</dt>
                  <dd className="m-0">{p.a}</dd>
                </div>
              ))}
            </dl>
          </section>

          <p className="text-small border-t border-border pt-2">
            Datos del catálogo de Roodada a {fechaLarga(g.datosDe)}. Los precios cambian: cada bici tiene su precio del día
            en su ficha. <Link href="/transparencia" className="link">Cómo ordenamos y de dónde salen los precios</Link>.
          </p>
        </div>
      </div>

      {/* Al pie, a todo el ancho: el resto del cuaderno (como la rejilla de actividades del festival) */}
      {otros.length > 0 && (
        <section aria-labelledby="mas-cuaderno" className="wrap pt-8 grid gap-2">
          <h2 id="mas-cuaderno" className="font-display text-h3 uppercase border-t border-border pt-2">Más del {SECCION.toLowerCase()}</h2>
          <ul className="list-none m-0 p-0 grid md:grid-cols-2 lg:grid-cols-3">
            {otros.map((o) => (
              <li key={o.slug} className="-ml-px -mt-px">
                <Link
                  href={`/cuaderno/${o.slug}`}
                  className="group h-full grid gap-3 content-between p-2 md:p-3 border border-border bg-white no-underline hover:bg-surface focus-inset transition-colors duration-200 ease-ds motion-reduce:transition-none"
                >
                  <span className="grid gap-1">
                    <span className="eyebrow">{CATEGORIAS[o.categoria].nombre} · {o.tema}</span>
                    <span className="font-display text-h3 uppercase text-balance">{o.titulo}</span>
                  </span>
                  <span className="eyebrow flex items-center justify-between border-t border-border pt-1">
                    <time dateTime={o.publicada}>{fechaLarga(o.publicada)}</time>
                    <span aria-hidden="true" className="inline-block transition-transform group-hover:translate-x-1 motion-reduce:transition-none">→</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="wrap pt-6">
        <div className="bg-surface border border-border p-2 md:p-4 grid gap-2 md:grid-cols-[1fr_auto] items-center">
          <p className="font-display text-h3">¿No sabes cuál? Responde unas preguntas y te decimos qué bicis te encajan, en qué talla y por qué.</p>
          <div className="flex flex-wrap gap-1">
            <Link href="/guia" className="btn btn-solid btn-lg">
              Empezar la guía <span aria-hidden="true">→</span>
            </Link>
            <Link href="/comparador" className="btn btn-lg">Ir al comparador</Link>
          </div>
        </div>
      </section>
    </article>
  );
}
