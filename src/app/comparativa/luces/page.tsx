import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Comparativa, TiposComparar } from "@/components/Comparativa";
import { ComparisonSkeleton, ContentEnter } from "@/components/Skeletons";
import { posicionDe, seleccion } from "@/lib/productos/comparar";
import { getProductos } from "@/lib/productos/load";
import { POSICIONES, rutaLuces, type Posicion } from "@/lib/productos/posiciones";

export const metadata: Metadata = { title: "Comparar luces", robots: { index: false } };

export default function CompararLucesPage({ searchParams }: PageProps<"/comparativa/luces">) {
  return (
    <Suspense fallback={<ComparisonSkeleton />}>
      {searchParams.then((sp) => (
        <ContentEnter>
          <Comparacion tipo={typeof sp.tipo === "string" ? sp.tipo : undefined} slugs={String(sp.luces ?? "").split(",").filter(Boolean)} />
        </ContentEnter>
      ))}
    </Suspense>
  );
}

async function Comparacion({ tipo, slugs }: { tipo?: string; slugs: string[] }) {
  const todos = await getProductos();
  const { pos, luces } = seleccion(tipo, slugs, todos);

  return (
    <div className="wrap pt-4 pb-4 grid grid-cols-[minmax(0,1fr)] gap-2">
      <h1 className="text-display uppercase">Comparar luces</h1>
      <TiposComparar actual="luces" />
      <nav aria-label="Qué luces comparas" className="flex flex-wrap gap-1">
        {(Object.keys(POSICIONES) as Posicion[]).filter((k) => todos.some((p) => posicionDe(p) === k)).map((k) => (
          <Link key={k} href={rutaLuces(k)} scroll={false} aria-current={k === pos ? "page" : undefined} className={`btn ${k === pos ? "btn-solid" : ""}`}>{POSICIONES[k].plural}</Link>
        ))}
      </nav>
      <Comparativa key={pos} ruta={rutaLuces(pos)} productos={luces} todos={todos.filter((p) => posicionDe(p) === pos)} nombre={{ uno: "luz", varios: "luces" }} />
    </div>
  );
}
