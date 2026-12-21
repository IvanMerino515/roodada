"use client";

import Link from "next/link";
import { useRef, useState } from "react";

import { FotoBici } from "./FotoBici";
import { MAX_COMPARAR } from "@/lib/productos/posiciones";

export type Elegible = { id: number; slug: string; marca: string; nombre: string; foto: string; precio: string; datos: string };

const A_LA_VEZ = 24;
const plano = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");

/**
 * Elegir lo que se compara (20-12-2026): luces y ciclocomputadores: cuatro huecos con foto. En uno vacío se añade y en uno lleno se cambia o se
 * quita; se buscan en un panel con fotos, buscador y marca. La selección vive en la dirección: se puede compartir.
 */
export function HuecosComparar({ ruta, elegidos, productos, nombre }: { /** Dirección sin la lista: rutaLuces(pos) o RUTA_GPS */ ruta: string; elegidos: string[]; productos: Elegible[]; nombre: { uno: string; varios: string } }) {
  const panel = useRef<HTMLDialogElement>(null);
  const [hueco, setHueco] = useState(0);
  const [busca, setBusca] = useState("");
  const [marca, setMarca] = useState("");

  const abrir = (i: number) => {
    setHueco(i);
    setBusca("");
    setMarca("");
    panel.current?.showModal();
  };
  const palabras = plano(busca).split(/\s+/).filter(Boolean);
  const hay = productos.filter((l) => !elegidos.includes(l.slug) && (!marca || l.marca === marca) && palabras.every((w) => plano(`${l.marca} ${l.nombre}`).includes(w)));
  const con = (slug: string) => ruta + Object.assign([...elegidos], { [hueco]: slug }).join(",");

  return (
    <>
      <ul className="grid grid-cols-2 lg:grid-cols-4 gap-1 md:gap-2 list-none m-0 p-0">
        {Array.from({ length: MAX_COMPARAR }, (_, i) => {
          const l = productos.find((x) => x.slug === elegidos[i]);
          if (!l) {
            // Solo se rellena el primer hueco libre; los demás enseñan cuántas caben
            const toca = i === elegidos.length;
            return (
              <li key={`hueco-${i}`}>
                <button type="button" disabled={!toca} onClick={() => abrir(i)} className={`focus-inset grid place-items-center w-full h-full min-h-20 border border-dashed border-border p-2 ${toca ? "cursor-pointer hover:bg-white" : "opacity-50"}`}>
                  <span className="grid justify-items-center gap-1">
                    <span aria-hidden="true" className="font-display text-h2 leading-none">+</span>
                    <span className="eyebrow">{toca ? `Añadir ${nombre.uno}` : "Hueco libre"}</span>
                  </span>
                </button>
              </li>
            );
          }
          const completo = `${l.marca} ${l.nombre}`;
          return (
            <li key={l.slug} className="grid grid-rows-[1fr_auto] bg-white border border-border">
              <Link href={`/accesorio/${l.slug}`} className="group focus-inset grid content-start gap-1 p-2 no-underline">
                <FotoBici src={l.foto} bici={l.id} alt="" width={300} height={200} sizes="(min-width: 1024px) 25vw, 50vw" className="product w-full h-auto aspect-[3/2] object-contain" />
                <span className="eyebrow">{l.marca}</span>
                <span className="font-display text-body leading-tight group-hover:underline">{l.nombre}</span>
                <span className="text-small num">{l.precio}</span>
              </Link>
              <div className="grid grid-cols-2 border-t border-border">
                <button type="button" onClick={() => abrir(i)} className="focus-inset eyebrow min-h-6 cursor-pointer hover:underline" aria-label={`Cambiar ${completo}`}>Cambiar</button>
                <Link href={ruta + elegidos.filter((s) => s !== l.slug).join(",")} scroll={false} prefetch={false} className="focus-inset eyebrow min-h-6 grid place-items-center border-l border-border no-underline hover:underline" aria-label={`Quitar ${completo}`}>Quitar</Link>
              </div>
            </li>
          );
        })}
      </ul>

      <dialog
        ref={panel}
        aria-labelledby="elegir"
        // Un clic en el fondo (fuera del contenido) lo cierra; con Escape ya lo hace el navegador
        onClick={(e) => e.target === e.currentTarget && panel.current?.close()}
        className="m-auto p-0 w-[min(1080px,calc(100vw-16px))] h-[min(800px,calc(100dvh-16px))] max-w-none max-h-none bg-bg text-text border border-border backdrop:bg-black/50"
      >
        <div className="grid grid-rows-[auto_1fr] h-full">
          <div className="grid gap-1 p-2 border-b border-border bg-white">
            <div className="flex items-center justify-between gap-2">
              <h2 id="elegir" className="font-display text-h3 uppercase">{elegidos[hueco] ? `Cambiar ${nombre.uno}` : `Añadir ${nombre.uno}`}</h2>
              <button type="button" className="btn" onClick={() => panel.current?.close()}>Cerrar</button>
            </div>
            <div className="grid sm:grid-cols-[1fr_auto] gap-2">
              <label className="grid">
                <span className="eyebrow">Buscar</span>
                <input type="search" className="input" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Marca o modelo" autoComplete="off" />
              </label>
              <label className="grid">
                <span className="eyebrow">Marca</span>
                <select className="select" value={marca} onChange={(e) => setMarca(e.target.value)}>
                  <option value="">Todas</option>
                  {[...new Set(productos.map((l) => l.marca))].sort((a, b) => a.localeCompare(b, "es")).map((m) => <option key={m}>{m}</option>)}
                </select>
              </label>
            </div>
            <p role="status" className="text-small num">
              {hay.length === 0 ? "No hay nada con esa búsqueda." : hay.length > A_LA_VEZ ? `${hay.length} ${nombre.varios}. Aquí salen ${A_LA_VEZ}: busca o elige marca para acotar.` : `${hay.length} ${hay.length === 1 ? nombre.uno : nombre.varios}`}
            </p>
          </div>
          <ul className="overflow-y-auto overscroll-contain grid grid-cols-2 md:grid-cols-4 content-start gap-1 p-1 list-none m-0">
            {hay.slice(0, A_LA_VEZ).map((l) => (
              <li key={l.slug}>
                <Link href={con(l.slug)} scroll={false} prefetch={false} onClick={() => panel.current?.close()} className="group focus-inset grid content-start gap-0.5 h-full bg-white p-1 no-underline">
                  <FotoBici src={l.foto} bici={l.id} alt="" width={300} height={200} sizes="(min-width: 768px) 25vw, 50vw" className="product w-full h-auto aspect-[3/2] object-contain" />
                  <span className="eyebrow">{l.marca}</span>
                  <span className="font-display text-body leading-tight group-hover:underline">{l.nombre}</span>
                  <span className="text-small num">{l.datos}</span>
                  <span className="text-small num">{l.precio}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </dialog>
    </>
  );
}
