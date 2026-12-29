import type { Metadata } from "next";
import { Suspense } from "react";

import { Comparativa, TiposComparar } from "@/components/Comparativa";
import { ComparisonSkeleton, ContentEnter } from "@/components/Skeletons";
import { seleccionDe } from "@/lib/productos/comparar";
import { getProductos } from "@/lib/productos/load";
import { RUTA_RODILLOS } from "@/lib/productos/posiciones";

export const metadata: Metadata = { title: "Comparar rodillos", robots: { index: false } };

export default function CompararRodillosPage({ searchParams }: PageProps<"/comparativa/rodillos">) {
  return (
    <Suspense fallback={<ComparisonSkeleton />}>
      {searchParams.then((sp) => (
        <ContentEnter>
          <Comparacion slugs={String(sp.rodillos ?? "").split(",").filter(Boolean)} />
        </ContentEnter>
      ))}
    </Suspense>
  );
}

async function Comparacion({ slugs }: { slugs: string[] }) {
  const todos = (await getProductos()).filter((p) => p.familia === "rodillo");
  return (
    <div className="wrap pt-4 pb-4 grid grid-cols-[minmax(0,1fr)] gap-2">
      <h1 className="text-h1 uppercase">Comparar rodillos</h1>
      <TiposComparar actual="rodillos" />
      <Comparativa ruta={RUTA_RODILLOS} productos={seleccionDe("rodillo", slugs, todos)} todos={todos} nombre={{ uno: "rodillo", varios: "rodillos" }} />
    </div>
  );
}
