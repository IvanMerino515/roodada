import type { Metadata } from "next";
import Link from "next/link";

import { fechaLarga, guiasOrdenadas } from "@/lib/guias";

export const metadata: Metadata = {
  title: "Guías para elegir bici: componentes, tallas y precios con datos reales",
  description:
    "Guías de Roodada para elegir bici: qué cambia entre grupos de componentes, cómo acertar con la talla y cuánto cuestan las bicis, con datos del catálogo.",
  alternates: { canonical: "/guias" },
};

export default function GuiasPage() {
  const guias = guiasOrdenadas();
  return (
    <div className="pb-8">
      <header className="wrap grid-swiss gap-y-2 pt-4 pb-3 border-b border-border">
        <div className="col-span-4 md:col-span-8 lg:col-span-8 grid gap-1">
          <p className="eyebrow">Guías</p>
          <h1 className="text-display uppercase">Elegir bici, explicado con datos</h1>
          <p className="max-w-60">
            Lo que cambia de verdad entre una bici y otra, sin jerga y con las cifras de las bicis que hay a la venta.
          </p>
        </div>
      </header>

      <ul className="wrap list-none m-0 pt-3 grid md:grid-cols-2 lg:grid-cols-3">
        {guias.map((g) => (
          <li key={g.slug} className="-ml-px -mt-px">
            <Link
              href={`/guias/${g.slug}`}
              className="group h-full grid gap-3 content-between p-2 md:p-3 border border-border bg-white no-underline hover:bg-surface focus-inset transition-colors duration-200 ease-ds motion-reduce:transition-none"
            >
              <span className="grid gap-1">
                <span className="eyebrow">{g.tema}</span>
                <span className="font-display text-h3 uppercase text-balance">{g.titulo}</span>
                <span className="text-small">{g.descripcion}</span>
              </span>
              <span className="eyebrow flex items-center justify-between border-t border-border pt-1">
                <time dateTime={g.publicada}>{fechaLarga(g.publicada)}</time>
                <span>
                  {g.minutos} min{" "}
                  <span aria-hidden="true" className="inline-block transition-transform group-hover:translate-x-1 motion-reduce:transition-none">→</span>
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
