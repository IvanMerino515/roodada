import Link from "next/link";
import type { ReactNode } from "react";

import { FotoBici } from "./FotoBici";
import { vistazo } from "@/lib/accesorios/ficha";
import type { Accesorio } from "@/lib/accesorios/tipos";
import { eur } from "@/lib/format";
import { fotoPermitida } from "@/lib/fotosPermitidas";
import { SIN_FOTO } from "@/lib/imagen";

/** Precio tal como se enseña en tarjeta y ficha de accesorio */
export function precioAcc(a: Accesorio) {
  if (a.precio === null) return "Precio no publicado";
  if (a.convertido) return `Desde ${eur(a.precio)}`;
  return a.origen === "pvp" ? `PVP ${eur(a.precio)}` : eur(a.precio);
}
export const fotoAcc = (url: string | null) => (url && fotoPermitida(url) ? url : SIN_FOTO);

/**
 * Tarjeta de accesorio (mockup «Listado · Ciclocomputadores», 3-12-2026): foto, marca, nombre, de un vistazo, precio y stock.
 * Toda la tarjeta lleva a la ficha (/accesorio/[slug]); de la ficha se va a la web de compra.
 */
export function TarjetaAccesorio({ a, children }: { a: Accesorio; children?: ReactNode }) {
  const v = vistazo(a, a.peso);
  return (
    <div className="grid content-start bg-white">
      <Link href={`/accesorio/${a.slug}`} className="group grid content-start no-underline focus-inset">
        <div className="relative aspect-[4/3] border-b border-border">
          <FotoBici src={fotoAcc(a.foto)} alt="" width={600} height={450} sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 100vw"
            className="product absolute inset-0 size-full object-contain p-2 transition-transform duration-200 ease-ds group-hover:scale-[1.03] motion-reduce:transition-none" />
        </div>
        <div className="grid gap-1 px-2 pt-2">
          <p className="eyebrow">{a.marca}</p>
          <h3 className="font-display text-h4 uppercase leading-tight group-hover:underline">{a.nombre}</h3>
          {v.length > 0 && <p className="text-small">{v.join(" · ")}</p>}
          <p className="font-display text-h3 num">{precioAcc(a)}</p>
        </div>
      </Link>
      <div className="grid gap-1 px-2 pb-2 pt-1">
        <p className="text-small">
          {a.origen === "tienda" ? (
            <><span aria-hidden="true">🟢</span> En stock</>
          ) : a.origen === "pvp" ? (
            "Se vende en tiendas"
          ) : (
            "Sin precio en la web de la marca"
          )}
        </p>
        {children}
      </div>
    </div>
  );
}
