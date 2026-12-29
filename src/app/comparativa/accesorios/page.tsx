import type { Metadata } from "next";

import { TiposComparar } from "@/components/Comparativa";

export const metadata: Metadata = { title: "Comparar accesorios", robots: { index: false } };

/** Entrada del menú «Compara accesorios dato a dato» (Edgar, 29-12-2026): primero se elige qué */
export default function CompararAccesoriosPage() {
  return (
    <div className="wrap pt-4 pb-4 grid grid-cols-[minmax(0,1fr)] gap-2">
      <h1 className="text-h1 uppercase">Comparar accesorios</h1>
      <p>¿Qué quieres comparar? Pon hasta cuatro, uno al lado del otro.</p>
      <TiposComparar />
    </div>
  );
}
