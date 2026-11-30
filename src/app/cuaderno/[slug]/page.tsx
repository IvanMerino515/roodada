import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ComponentType } from "react";

import { Compartir } from "@/components/Compartir";
import { JsonLd } from "@/components/JsonLd";
import Shimano105UltegraDuraAce from "@/content/cuaderno/shimano-105-ultegra-dura-ace";
import { CATEGORIAS, fechaLarga, post, POSTS, SECCION } from "@/lib/cuaderno";
import { abs, breadcrumbJsonLd, SITE_NAME, siteUrl } from "@/lib/seo";

/** El texto de cada post (src/content/cuaderno/<slug>.tsx). Al añadir uno: aquí y en POSTS (src/lib/cuaderno.ts) */
const TEXTOS: Record<string, ComponentType> = {
  "shimano-105-ultegra-dura-ace": Shimano105UltegraDuraAce,
};

// Todos los posts se generan en la compilación (generateStaticParams) y no piden datos: esperar a `params` no
// frena nada, así que la página puede bloquear en vez de enseñar un hueco con Suspense
export const instant = false;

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
      ...(g.imagen ? { images: [{ url: g.imagen.src, width: 1600, height: 900, alt: g.imagen.alt }] } : {}),
    },
  };
}

export default async function PostPage({ params }: PageProps<"/cuaderno/[slug]">) {
  const g = post((await params).slug);
  const Texto = g ? TEXTOS[g.slug] : undefined;
  if (!g || !Texto) notFound();
  const path = `/cuaderno/${g.slug}`;
  const categoria = CATEGORIAS[g.categoria].nombre;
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
            image: abs(g.imagen?.src ?? "/og.jpg"),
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

      <header className="wrap grid-swiss gap-y-2 pt-2 pb-3 border-b border-border">
        <div className="col-span-4 md:col-span-8 lg:col-span-9 grid gap-1">
          <p className="eyebrow">{categoria} · {g.tema}</p>
          <h1 className="text-display uppercase text-balance">{g.titulo}</h1>
        </div>
        <dl className="col-span-4 md:col-span-8 lg:col-span-3 lg:self-end m-0 grid grid-cols-2 lg:grid-cols-1 gap-1 eyebrow">
          <div>
            <dt className="text-text-muted">Publicado</dt>
            <dd className="m-0"><time dateTime={g.publicada}>{fechaLarga(g.publicada)}</time></dd>
          </div>
          {g.actualizada !== g.publicada && (
            <div>
              <dt className="text-text-muted">Actualizado</dt>
              <dd className="m-0"><time dateTime={g.actualizada}>{fechaLarga(g.actualizada)}</time></dd>
            </div>
          )}
          <div>
            <dt className="text-text-muted">Lectura</dt>
            <dd className="m-0">{g.minutos} minutos</dd>
          </div>
          <div>
            <dt className="text-text-muted">Datos del catálogo</dt>
            <dd className="m-0"><time dateTime={g.datosDe}>{fechaLarga(g.datosDe)}</time></dd>
          </div>
        </dl>
      </header>

      {g.imagen && (
        <figure className="wrap m-0 pt-3 grid gap-0.5">
          <Image
            src={g.imagen.src}
            alt={g.imagen.alt}
            width={1600}
            height={900}
            preload
            sizes="(min-width: 1440px) 1376px, 100vw"
            className="w-full h-auto border border-border"
          />
          {g.imagen.generada && <figcaption className="text-small text-text-muted">Imagen generada con IA.</figcaption>}
        </figure>
      )}

      <div className="wrap grid-swiss gap-y-4 pt-3">
        <aside className="col-span-4 md:col-span-8 lg:col-span-3 lg:row-span-2 lg:sticky lg:top-10 lg:self-start">
          <Compartir url={abs(path)} titulo={g.titulo} />
        </aside>

        <div className="col-span-4 md:col-span-8 lg:col-span-7 lg:col-start-5 grid gap-2 max-w-[70ch] [&>h2]:text-h3 [&>h2]:uppercase [&>h2]:mt-3 [&>ul]:grid [&>ul]:gap-1 [&>ul]:pl-3 [&>ul]:list-disc [&>p_a]:underline [&>p_a]:underline-offset-2 [&>ul_a]:underline [&>ul_a]:underline-offset-2">
          <Texto />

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

          <div className="border-t border-border pt-2">
            <Compartir url={abs(path)} titulo={g.titulo} />
          </div>
        </div>
      </div>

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
