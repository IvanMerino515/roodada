import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { HuecosLuces } from "@/components/HuecosLuces";
import { InfoTip } from "@/components/InfoTip";
import { ComparisonSkeleton, ContentEnter } from "@/components/Skeletons";
import { fotoProducto } from "@/components/TarjetaProducto";
import { MISSING } from "@/lib/format";
import { alimentacion, compararLuces, posicionDe, seleccion, type Celda } from "@/lib/productos/comparar";
import { getProductos } from "@/lib/productos/load";
import { POSICIONES, rutaComparar, type Posicion } from "@/lib/productos/posiciones";
import { aLaVentaProducto, precioTexto, textoSalida } from "@/lib/productos/precio";
import { avisos, tablaModos, vistazo } from "@/lib/productos/specs";
import type { Producto } from "@/lib/productos/tipos";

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

const CELDA = "px-2 py-1 border-r border-border last:border-r-0 align-top";
const FALTA = "italic bg-[var(--ds-roodada-principal-50)] text-[var(--ds-roodada-principal-700)]";

async function Comparacion({ tipo, slugs }: { tipo?: string; slugs: string[] }) {
  const todos = await getProductos();
  const { pos, luces } = seleccion(tipo, slugs, todos);
  const elegibles = todos
    .filter((p) => posicionDe(p) === pos)
    .sort((a, b) => Number(aLaVentaProducto(b)) - Number(aLaVentaProducto(a)) || (a.precio ?? Infinity) - (b.precio ?? Infinity))
    .map((p) => ({ id: p.id, slug: p.slug, marca: p.marca, nombre: p.nombre, foto: fotoProducto(p.foto), precio: precioTexto(p), datos: vistazo(p).slice(0, 3).join(" · ") }));

  return (
    <div className="wrap pt-4 pb-4 grid grid-cols-[minmax(0,1fr)] gap-2">
      <h1 className="text-display uppercase">Comparar luces</h1>
      <nav aria-label="Qué luces comparas" className="flex flex-wrap gap-1">
        {(Object.keys(POSICIONES) as Posicion[]).filter((k) => todos.some((p) => posicionDe(p) === k)).map((k) => (
          <Link key={k} href={rutaComparar(k, [])} scroll={false} aria-current={k === pos ? "page" : undefined} className={`btn ${k === pos ? "btn-solid" : ""}`}>{POSICIONES[k].plural}</Link>
        ))}
      </nav>
      <HuecosLuces key={pos} pos={pos} elegidas={luces.map((p) => p.slug)} luces={elegibles} />
      {luces.length < 2 ? <p>Elige al menos dos luces para compararlas.</p> : <Tabla luces={luces} />}
    </div>
  );
}

function Tabla({ luces }: { luces: Producto[] }) {
  const grupos = compararLuces(luces);
  const modos = luces.map(tablaModos);
  const antes = luces.flatMap((p) => avisos(p).map((a) => ({ p, a })));
  const mezcla = new Set(luces.map(alimentacion)).size > 1;
  const titulo = (t: string) => (
    <tr className="border-t border-border">
      <th scope="colgroup" colSpan={luces.length + 1} className="text-left font-display text-h4 uppercase px-2 pt-3 pb-1">{t}</th>
    </tr>
  );
  return (
    <>
      <p className="text-small max-w-[75ch] mt-2">
        En amarillo y con ●, la mejor en cada dato que se puede medir. Las filas que cambian entre luces, en blanco y con una raya a la izquierda.
        «{MISSING}» significa que la marca no lo da.
      </p>
      {(antes.length > 0 || mezcla) && (
        <ul className="m-0 px-2 py-1 list-none border border-border bg-white grid gap-0.5 text-small">
          {antes.map(({ p, a }) => <li key={`${p.id}-${a}`}><strong>{p.marca} {p.nombre}:</strong> {a}</li>)}
          {mezcla && <li>No se alimentan igual: solo se marca la mejor entre las que se alimentan de la misma forma.</li>}
        </ul>
      )}
      <div className="overflow-x-auto border border-border" tabIndex={0} role="region" aria-label="Comparativa (desliza para ver todas las luces)">
        <table className="w-full min-w-100 border-collapse text-small table-fixed num">
          <caption className="sr-only">Comparativa de {luces.length} luces</caption>
          <thead>
            <tr>
              <td className="w-20 border-r border-border" />
              {luces.map((p) => (
                <th key={p.id} scope="col" className={`text-left font-normal ${CELDA}`}>
                  <span className="eyebrow block">{p.marca}</span>
                  <span className="font-display text-body leading-tight">{p.nombre}</span>
                </th>
              ))}
            </tr>
          </thead>
          {grupos.map((g) => (
            <tbody key={g.titulo}>
              {titulo(g.titulo)}
              {g.filas.map((f) => (
                <tr key={f.label} className={`border-t border-border ${f.cambia ? "bg-white" : ""}`}>
                  <th scope="row" className={`eyebrow text-left font-normal ${CELDA} ${f.cambia ? "shadow-[inset_4px_0_0_var(--ds-accent)]" : ""}`}>{f.label}</th>
                  {f.celdas.map((c, i) => <Valor key={luces[i].id} c={c} label={f.label} />)}
                </tr>
              ))}
            </tbody>
          ))}
          {modos.some((m) => m.length > 0) && (
            <tbody>
              {titulo("Modos de luz")}
              <tr className="border-t border-border bg-white">
                <th scope="row" className={`eyebrow text-left font-normal ${CELDA}`}>Potencia y duración</th>
                {modos.map((m, i) => (
                  <td key={luces[i].id} className={`${CELDA} ${m.length ? "" : FALTA}`}>
                    {m.length ? (
                      <ul className="list-none m-0 p-0 grid gap-0.5">
                        {m.map((x, j) => <li key={`${x.modo}-${j}`}>{[x.modo, x.lm, x.horas].filter((t) => t && t !== "—").join(" · ")}</li>)}
                      </ul>
                    ) : MISSING}
                  </td>
                ))}
              </tr>
            </tbody>
          )}
          <tfoot>
            <tr className="border-t border-border">
              <td className="border-r border-border" />
              {luces.map((p) => (
                <td key={p.id} className={`${CELDA} py-2`}>
                  {p.salida && (
                    <a href={`/ir/${p.slug}`} rel="sponsored nofollow noopener" target="_blank" className="btn w-full">
                      Tienda <span aria-hidden="true">↗</span>
                      <span className="sr-only">: {p.marca} {p.nombre}. {textoSalida(p)} (se abre en otra pestaña)</span>
                    </a>
                  )}
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>
    </>
  );
}

function Valor({ c, label }: { c: Celda; label: string }) {
  if (c.valor === null) return <td className={`${CELDA} ${c.noAplica ? "italic" : FALTA}`}>{c.noAplica ?? MISSING}</td>;
  const v = <>{c.valor}{c.gana && <> <span aria-hidden="true">●</span><span className="sr-only">(la mejor)</span></>}</>;
  return (
    <td className={`${CELDA} ${c.gana ? "bg-surface font-bold" : ""}`}>
      {c.info ? <InfoTip text={c.info} label={`Sobre «${label}»`}>{v}</InfoTip> : v}
    </td>
  );
}
