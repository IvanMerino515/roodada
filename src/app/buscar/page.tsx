import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Icon } from "../../../design-system/react";
import { buscar, type Grupo } from "@/lib/buscar";
import { getIndiceBusqueda } from "@/lib/buscarDatos";

// Resultados de búsqueda: nunca en Google (contenido repetido e infinito), pero sí se siguen sus enlaces
export const metadata: Metadata = {
  title: "Buscar",
  description: "Busca bicis, accesorios, marcas y artículos del Cuaderno de ruta.",
  robots: { index: false, follow: true },
};

const int = (v: number) => v.toLocaleString("es-ES", { useGrouping: "always" });

/** Página de resultados del buscador de la cabecera (23-12-2026). Funciona sin JavaScript: es un formulario GET. */
export default function BuscarPage({ searchParams }: PageProps<"/buscar">) {
  return (
    <div className="wrap pt-2 pb-4 grid grid-cols-[minmax(0,1fr)] gap-4">
      <Suspense fallback={<Formulario q="" />}>
        <Resultados searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function Formulario({ q }: { q: string }) {
  return (
    <form action="/buscar" role="search" className="grid gap-1 max-w-[70ch]">
      <label htmlFor="q-pagina" className="eyebrow">Buscar en Roodada</label>
      <div className="flex">
        <input id="q-pagina" name="q" type="search" defaultValue={q} minLength={2} maxLength={60} autoComplete="off" autoFocus={!q} placeholder="Bicis, accesorios o marcas" className="min-h-6 flex-1 min-w-0 border border-border bg-white px-1.5 text-body" />
        <button type="submit" className="btn btn-solid min-h-6">
          Buscar <Icon name="search" size={18} />
        </button>
      </div>
    </form>
  );
}

async function Resultados({ searchParams }: { searchParams: PageProps<"/buscar">["searchParams"] }) {
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw ?? "").trim().slice(0, 60);
  const grupos: Grupo[] = q.length >= 2 ? buscar(await getIndiceBusqueda(), q, { marca: 20, seccion: 20, bici: 60, accesorio: 60, post: 20 }) : [];
  const total = grupos.reduce((a, g) => a + g.total, 0);

  return (
    <>
      <header className="grid gap-2">
        <h1 className="text-h1 uppercase">{q ? `«${q}»` : "Buscar"}</h1>
        <Formulario q={q} />
        {q.length >= 2 && <p className="eyebrow num" role="status">{total ? `${int(total)} resultados` : "Sin resultados"}</p>}
      </header>

      {q.length >= 2 && !total && (
        <div className="border border-border bg-surface px-2 py-2 grid gap-1 max-w-[70ch]">
          <p>No encontramos nada con «{q}». Prueba con menos palabras o con el nombre de la marca.</p>
          <p>
            <Link href="/guia" className="link">¿No sabes qué buscas? Te lo recomendamos</Link>
          </p>
        </div>
      )}

      {grupos.map((g) => (
        <section key={g.tipo} aria-labelledby={`g-${g.tipo}`} className="grid gap-1">
          <h2 id={`g-${g.tipo}`} className="font-display text-h3 uppercase border-t border-border pt-2">
            {g.nombre} <span className="eyebrow num opacity-70">{int(g.total)}</span>
          </h2>
          <ul className={`list-none m-0 p-0 grid ${g.tipo === "bici" || g.tipo === "accesorio" ? "md:grid-cols-2" : "md:grid-cols-3"} gap-x-3`}>
            {g.items.map((r) => (
              <li key={r.href}>
                <Link href={r.href} className="grid gap-0.5 py-1 border-b border-border no-underline hover:underline min-h-6">
                  <span className="font-semibold">{r.titulo}</span>
                  {r.sub && <span className="text-small num">{r.sub}</span>}
                </Link>
              </li>
            ))}
          </ul>
          {g.total > g.items.length && <p className="text-small">Y {int(g.total - g.items.length)} más: afina la búsqueda para verlos.</p>}
        </section>
      ))}
    </>
  );
}
