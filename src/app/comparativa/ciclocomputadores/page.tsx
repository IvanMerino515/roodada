import type { Metadata } from "next";
import { Suspense } from "react";

import { Comparativa, TiposComparar } from "@/components/Comparativa";
import { ComparisonSkeleton, ContentEnter } from "@/components/Skeletons";
import { seleccionDe } from "@/lib/productos/comparar";
import { getProductos } from "@/lib/productos/load";
import { RUTA_GPS } from "@/lib/productos/posiciones";

export const metadata: Metadata = { title: "Comparar ciclocomputadores", robots: { index: false } };

export default function CompararGpsPage({ searchParams }: PageProps<"/comparativa/ciclocomputadores">) {
  return (
    <Suspense fallback={<ComparisonSkeleton />}>
      {searchParams.then((sp) => (
        <ContentEnter>
          <Comparacion slugs={String(sp.gps ?? "").split(",").filter(Boolean)} />
        </ContentEnter>
      ))}
    </Suspense>
  );
}

async function Comparacion({ slugs }: { slugs: string[] }) {
  const todos = (await getProductos()).filter((p) => p.familia === "ciclocomputador");
  return (
    <div className="wrap pt-4 pb-4 grid grid-cols-[minmax(0,1fr)] gap-2">
      {/* La palabra no cabe en un móvil con text-display */}
      <h1 className="text-h1 uppercase wrap-anywhere">Comparar ciclocomputadores</h1>
      <TiposComparar actual="ciclocomputadores" />
      <Comparativa ruta={RUTA_GPS} productos={seleccionDe("ciclocomputador", slugs, todos)} todos={todos} nombre={{ uno: "ciclocomputador", varios: "ciclocomputadores" }} />
    </div>
  );
}
