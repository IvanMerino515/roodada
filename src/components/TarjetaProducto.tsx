import Link from "next/link";

import { FotoBici } from "./FotoBici";
import { fotoPermitida } from "@/lib/fotosPermitidas";
import { SIN_FOTO } from "@/lib/imagen";
import { disponible, precioTexto } from "@/lib/productos/precio";
import { vistazo } from "@/lib/productos/specs";
import type { Producto } from "@/lib/productos/tipos";

export const fotoProducto = (url: string | null) => (url && fotoPermitida(url) ? url : SIN_FOTO);

/**
 * Tarjeta de producto que no es bici (8-12-2026), con el diseño de la de Edgar (TarjetaAccesorio): foto, marca, nombre,
 * de un vistazo, precio y disponibilidad. Toda la tarjeta lleva a la ficha. Sirve para cualquier familia.
 */
export function TarjetaProducto({ p }: { p: Producto }) {
  const v = vistazo(p).slice(0, 5); // la ficha enseña todos; en la tarjeta, lo primero
  return (
    <Link href={`/accesorio/${p.slug}`} className="group grid content-start h-full bg-white no-underline focus-inset">
      <div className="relative aspect-[4/3] border-b border-border">
        <FotoBici
          src={fotoProducto(p.foto)}
          alt=""
          width={600}
          height={450}
          sizes="(min-width: 1024px) 25vw, 50vw"
          className="product absolute inset-0 size-full object-contain p-2 transition-transform duration-200 ease-ds group-hover:scale-[1.03] motion-reduce:transition-none"
        />
      </div>
      <div className="grid content-start gap-1 p-2">
        <p className="eyebrow">{p.marca}</p>
        <h3 className="font-display text-h4 uppercase leading-tight group-hover:underline">{p.nombre}</h3>
        {v.length > 0 && <p className="text-small">{v.join(" · ")}</p>}
        <p className="font-display text-h4 num">{precioTexto(p)}</p>
        <p className="text-small">
          {disponible(p)}
        </p>
      </div>
    </Link>
  );
}
