import type { Metadata } from "next";
import Link from "next/link";

import { CATEGORIAS, fechaLarga, postsOrdenados, SECCION, type Categoria } from "@/lib/cuaderno";

export const metadata: Metadata = {
  title: "Cuaderno de ruta: guías para elegir bici, historias del ciclismo y datos de precios",
  description:
    "El cuaderno de Roodada: guías de compra con datos reales, historias del ciclismo y lo que dicen los precios de las bicis a la venta en España.",
  alternates: { canonical: "/cuaderno" },
};

export default function CuadernoPage() {
  const posts = postsOrdenados();
  // Solo las categorías que ya tienen algún post, en el orden de CATEGORIAS
  const categorias = (Object.keys(CATEGORIAS) as Categoria[]).filter((c) => posts.some((p) => p.categoria === c));

  return (
    <div className="pb-8">
      <header className="wrap grid-swiss gap-y-2 pt-4 pb-3 border-b border-border">
        <div className="col-span-4 md:col-span-8 lg:col-span-8 grid gap-1">
          <p className="eyebrow">Roodada</p>
          <h1 className="text-display uppercase">{SECCION}</h1>
          <p className="max-w-60">
            Lo que apuntamos antes de salir: qué cambia de verdad entre una bici y otra, historias del ciclismo y lo que dicen
            los precios, siempre con datos.
          </p>
        </div>
        {categorias.length > 1 && (
          <nav aria-label="Categorías" className="col-span-4 md:col-span-8 lg:col-span-4 lg:self-end">
            <ul className="list-none m-0 p-0 flex flex-wrap gap-x-3 gap-y-1 eyebrow lg:justify-end">
              {categorias.map((c) => (
                <li key={c}>
                  <a href={`#${c}`} className="link inline-flex items-center min-h-3">{CATEGORIAS[c].nombre}</a>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </header>

      {categorias.map((c) => (
        <section key={c} id={c} aria-labelledby={`${c}-titulo`} className="wrap pt-3 grid gap-2 scroll-mt-10">
          <div className="grid gap-0.5">
            <h2 id={`${c}-titulo`} className="font-display text-h3 uppercase">{CATEGORIAS[c].nombre}</h2>
            <p className="text-small">{CATEGORIAS[c].texto}</p>
          </div>
          <ul className="list-none m-0 p-0 grid md:grid-cols-2 lg:grid-cols-3">
            {posts
              .filter((p) => p.categoria === c)
              .map((p) => (
                <li key={p.slug} className="-ml-px -mt-px">
                  <Link
                    href={`/cuaderno/${p.slug}`}
                    className="group h-full grid gap-3 content-between p-2 md:p-3 border border-border bg-white no-underline hover:bg-surface focus-inset transition-colors duration-200 ease-ds motion-reduce:transition-none"
                  >
                    <span className="grid gap-1">
                      <span className="eyebrow">{p.tema}</span>
                      <span className="font-display text-h3 uppercase text-balance">{p.titulo}</span>
                      <span className="text-small">{p.descripcion}</span>
                    </span>
                    <span className="eyebrow flex items-center justify-between border-t border-border pt-1">
                      <time dateTime={p.publicada}>{fechaLarga(p.publicada)}</time>
                      <span>
                        {p.minutos} min{" "}
                        <span aria-hidden="true" className="inline-block transition-transform group-hover:translate-x-1 motion-reduce:transition-none">→</span>
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
