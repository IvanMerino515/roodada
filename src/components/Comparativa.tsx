import Link from "next/link";

import { FALTA_IDIOMA } from "@/lib/accesorios/ficha";
import { HuecosComparar } from "./HuecosComparar";
import { InfoTip } from "./InfoTip";
import { fotoProducto } from "./TarjetaProducto";
import { MISSING } from "@/lib/format";
import { comparar, etiquetaDe, tipoDe, type Celda } from "@/lib/productos/comparar";
import { cualElegir } from "@/lib/productos/elegir";
import type { Grupo, Familia } from "@/lib/productos/familias";
import { getProductos } from "@/lib/productos/load";
import { aLaVentaProducto, precioTexto, textoSalida } from "@/lib/productos/precio";
import { sistemasPropios } from "@/lib/productos/reloj";
import { avisos, tablaModos, vistazo } from "@/lib/productos/specs";
import type { Producto } from "@/lib/productos/tipos";

const CELDA = "px-2 py-1 border-r border-border last:border-r-0 align-top";
const FALTA = "italic bg-[var(--ds-roodada-principal-50)] text-[var(--ds-roodada-principal-700)]";

const COMPARADORES: { ruta: string; nombre: string; de: Grupo | Familia }[] = [
  { ruta: "luces", nombre: "Luces", de: "luces" },
  { ruta: "ciclocomputadores", nombre: "Ciclocomputadores", de: "ciclocomputador" },
  { ruta: "relojes", nombre: "Smartwatches", de: "reloj" },
  { ruta: "rodillos", nombre: "Rodillos", de: "rodillo" },
];

/** Para pasar de un comparador de accesorios a otro. Sin productos publicados, el suyo no sale */
export async function TiposComparar({ actual }: { actual?: string }) {
  const todos = await getProductos();
  return (
    <nav aria-label="Qué accesorios comparas" className="flex flex-wrap gap-1">
      {COMPARADORES.filter((c) => todos.some((p) => (c.de === "luces" ? p.familia.startsWith("luz-") : p.familia === c.de))).map((c) => (
        <Link key={c.ruta} href={`/comparativa/${c.ruta}`} aria-current={c.ruta === actual ? "page" : undefined} className={`btn ${c.ruta === actual ? "btn-solid" : ""}`}>{c.nombre}</Link>
      ))}
    </nav>
  );
}

/** Selector y tabla del comparador de accesorios. `todos`: entre los que se puede elegir; `ruta`: la dirección sin la lista */
export function Comparativa({ ruta, productos, todos, nombre }: { ruta: string; productos: Producto[]; todos: Producto[]; nombre: { uno: string; varios: string } }) {
  const elegibles = [...todos]
    .sort((a, b) => Number(aLaVentaProducto(b)) - Number(aLaVentaProducto(a)) || (a.precio ?? Infinity) - (b.precio ?? Infinity))
    .map((p) => ({ id: p.id, slug: p.slug, marca: p.marca, nombre: p.nombre, foto: fotoProducto(p.foto), precio: precioTexto(p), datos: vistazo(p).slice(0, 3).join(" · ") }));
  return (
    <>
      <HuecosComparar ruta={ruta} elegidos={productos.map((p) => p.slug)} productos={elegibles} nombre={nombre} />
      {productos.length < 2 ? <p>Elige al menos dos {nombre.varios} para comparar.</p> : <Tabla productos={productos} />}
    </>
  );
}

function Tabla({ productos }: { productos: Producto[] }) {
  const grupos = comparar(productos);
  const modos = productos.map(tablaModos);
  const antes = productos.flatMap((p) => avisos(p).map((a) => ({ p, a })));
  const mezcla = new Set(productos.map(tipoDe)).size > 1;
  const familia = productos[0].familia;
  const propios = productos.map((p) => (familia === "reloj" ? sistemasPropios(p.specs) : []));
  const eleccion = cualElegir(productos);
  const titulo = (t: string) => (
    <tr className="border-t border-border">
      <th scope="colgroup" colSpan={productos.length + 1} className="text-left font-display text-h4 uppercase px-2 pt-3 pb-1">{t}</th>
    </tr>
  );
  return (
    <>
      <p className="text-small max-w-[75ch] mt-2">
        En amarillo y con ●, lo mejor de cada dato que se puede medir. Las filas que cambian, en blanco y con una raya a la izquierda.
        «{MISSING}» significa que la marca no lo da.
      </p>
      {(antes.length > 0 || mezcla) && (
        <ul className="m-0 px-2 py-1 list-none border border-border bg-white grid gap-0.5 text-small">
          {antes.map(({ p, a }) => <li key={`${p.id}-${a}`}><strong>{p.marca} {p.nombre}:</strong> {a}</li>)}
          {mezcla && <li>{familia === "reloj" ? "No todos llevan GPS: solo se marca lo mejor entre los del mismo tipo." : familia === "ciclocomputador" ? "No son del mismo tipo (con GPS, magnético o de sensor inalámbrico): solo se marca lo mejor entre los del mismo tipo." : familia === "rodillo" ? "No son del mismo tipo (transmisión directa, de rueda o de rulos): solo se marca lo mejor entre los del mismo tipo." : "No se alimentan igual: solo se marca lo mejor entre las que se alimentan de la misma forma."}</li>}
        </ul>
      )}
      <div className="overflow-x-auto border border-border" tabIndex={0} role="region" aria-label="Comparativa (desliza para verlos todos)">
        <table className="w-full min-w-100 border-collapse text-small table-fixed num">
          <caption className="sr-only">Comparativa de {productos.length} productos</caption>
          <thead>
            <tr>
              <td className="w-20 border-r border-border" />
              {productos.map((p) => (
                <th key={p.id} scope="col" className={`text-left font-normal ${CELDA}`}>
                  <span className="eyebrow block">{p.marca}</span>
                  <span className="font-display text-body leading-tight">{p.nombre}</span>
                  {etiquetaDe(p) && <span className="text-small block w-fit border border-border px-1 mt-0.5">{etiquetaDe(p)}</span>}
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
                  {f.celdas.map((c, i) => <Valor key={productos[i].id} c={c} label={f.label} />)}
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
                  <td key={productos[i].id} className={`${CELDA} ${m.length ? "" : FALTA}`}>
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
          {propios.some((x) => x.length > 0) && (
            <tbody>
              {titulo("Además este dispositivo tiene…")}
              <tr className="border-t border-border">
                <th scope="row" className={`eyebrow text-left font-normal ${CELDA}`}>Sistemas de la marca</th>
                {propios.map((xs, i) => (
                  <td key={productos[i].id} className={CELDA}>
                    {xs.length ? (
                      <ul className="list-none m-0 p-0 grid gap-0.5">
                        {xs.map((x) => <li key={x.nombre}><InfoTip text={x.info} label={`Qué es ${x.nombre}`}>{x.nombre}</InfoTip></li>)}
                      </ul>
                    ) : "—"}
                  </td>
                ))}
              </tr>
            </tbody>
          )}
          {eleccion && (
            <tbody>
              {titulo("Cuál elegir")}
              <tr className="border-t border-border bg-white">
                <th scope="row" className={`eyebrow text-left font-normal ${CELDA}`}>Para quién es</th>
                {eleccion.map((e, i) => (
                  <td key={productos[i].id} className={`${CELDA} py-2 ${e.gana ? "bg-surface" : ""}`}>
                    <strong className="font-display text-body leading-tight block mb-0.5">{e.lema}{e.gana && <span aria-hidden="true"> ●</span>}</strong>
                    {e.texto}
                  </td>
                ))}
              </tr>
              <tr>
                <td colSpan={productos.length + 1} className="px-2 py-1 border-t border-border">
                  Solo entre los que has elegido, con su precio y lo que publica cada marca. No los hemos probado.
                </td>
              </tr>
            </tbody>
          )}
          <tfoot>
            <tr className="border-t border-border">
              <td className="border-r border-border" />
              {productos.map((p) => (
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
  const v = <>{c.valor}{c.gana && <> <span aria-hidden="true">●</span><span className="sr-only">(lo mejor)</span></>}</>;
  return (
    <td className={`${CELDA} ${c.gana ? "bg-surface font-bold" : c.valor === FALTA_IDIOMA ? FALTA : ""}`}>
      {c.info ? <InfoTip text={c.info} label={`Sobre «${label}»`}>{v}</InfoTip> : v}
    </td>
  );
}
