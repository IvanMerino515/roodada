import type { Metadata } from "next";
import { Suspense } from "react";

import { Comparativa, TiposComparar } from "@/components/Comparativa";
import { ComparisonSkeleton, ContentEnter } from "@/components/Skeletons";
import { seleccionDe } from "@/lib/productos/comparar";
import { getProductos } from "@/lib/productos/load";
import { RUTA_RELOJES } from "@/lib/productos/posiciones";

export const metadata: Metadata = { title: "Comparar smartwatches", robots: { index: false } };

export default function CompararRelojesPage({ searchParams }: PageProps<"/comparativa/relojes">) {
  return (
    <Suspense fallback={<ComparisonSkeleton />}>
      {searchParams.then((sp) => (
        <ContentEnter>
          <Comparacion slugs={String(sp.relojes ?? "").split(",").filter(Boolean)} />
        </ContentEnter>
      ))}
    </Suspense>
  );
}

async function Comparacion({ slugs }: { slugs: string[] }) {
  const todos = (await getProductos()).filter((p) => p.familia === "reloj");
  return (
    <div className="wrap pt-4 pb-4 grid grid-cols-[minmax(0,1fr)] gap-2">
      <h1 className="text-h1 uppercase">Comparar smartwatches</h1>
      <TiposComparar actual="relojes" />
      <Comparativa ruta={RUTA_RELOJES} productos={seleccionDe("reloj", slugs, todos)} todos={todos} nombre={{ uno: "smartwatch", varios: "smartwatches" }} />
    </div>
  );
}
