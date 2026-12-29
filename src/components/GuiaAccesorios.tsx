"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { FotoBici } from "./FotoBici";
import { fotoProducto } from "./TarjetaProducto";
import { vistazo } from "@/lib/accesorios/ficha";
import { eurExacto } from "@/lib/format";
import type { Accesorio, TipoAcc } from "@/lib/accesorios/tipos";
import {
  CAMBIOS, CASETES, DONDES, EJES, ENERGIAS, LLEVAS, PANTALLAS, PIDE, RATOS, ROODADORES, SALIDAS, TIPOS, USOS, alternar, pasos, quedan, recomendar, tramos,
  type Opcion, type Papel, type Paso, type RespuestasAcc,
} from "@/lib/accesorios/recomendar";
import { RUTA_GPS, RUTA_RODILLOS, rutaLuces } from "@/lib/productos/posiciones";
import { precioTexto } from "@/lib/productos/precio";
import { vistazoRodillo } from "@/lib/productos/rodillo";

const TITULOS: Record<Paso, string> = {
  tipos: "¿Qué necesitas?",
  roodador: "¿Qué tipo de Roodador eres?",
  pide: "¿Qué le pides al ciclocomputador?",
  pantalla: "¿Cómo quieres la pantalla?",
  donde: "¿Por dónde vas a rodar?",
  rato: "¿Cuánto rato la llevas encendida?",
  energia: "¿De dónde saca la luz la energía?",
  llevas: "¿Qué llevas ya en el manillar?",
  salidas: "¿Cuánto duran tus salidas?",
  uso: "¿Para qué quieres el rodillo?",
  cambio: "¿Qué cambio lleva tu bici?",
  eje: "¿Cómo se sujeta tu rueda trasera?",
  casete: "¿Tienes un casete de sobra?",
  presupuesto: "¿Cuánto quieres gastar?",
};
/** Preguntas de una sola respuesta: sus opciones y el aviso de encima */
const OPCIONES: Partial<Record<Paso, { opciones: Record<string, { label: string; hint?: string }>; nota?: string }>> = {
  roodador: { opciones: ROODADORES, nota: "Roodador: bicicletero. Según lo que sepas, te preguntamos y te recomendamos cosas distintas." },
  pide: { opciones: PIDE },
  pantalla: { opciones: PANTALLAS },
  donde: { opciones: DONDES },
  rato: { opciones: RATOS },
  energia: { opciones: ENERGIAS, nota: "Si no lo tienes claro, elige la primera." },
  llevas: { opciones: Object.fromEntries(Object.entries(LLEVAS).map(([k, label]) => [k, { label }])), nota: "El radar avisa en esa pantalla: si puede ser, te lo buscamos de la misma marca." },
  salidas: { opciones: SALIDAS, nota: "El radar va encendido toda la salida: la batería tiene que aguantar." },
  uso: { opciones: USOS },
  cambio: { opciones: CAMBIOS, nota: "Suele estar escrito en el desviador trasero. Si no, cuenta los piñones de la rueda de atrás." },
  eje: { opciones: EJES, nota: "Para no recomendarte uno en el que no puedas montar la bici." },
  casete: { opciones: CASETES, nota: "El casete son los piñones de la rueda trasera. En muchos rodillos hace falta uno aparte." },
};
const PAPELES: Record<Papel, { titulo: string; texto: string }> = {
  completo: { titulo: "El más completo", texto: "Cumple lo que necesitas y tira a lo mejor de tu presupuesto." },
  equilibrado: { titulo: "El equilibrado", texto: "Cumple casi lo mismo y cuesta menos." },
  listo: { titulo: "El listo", texto: "Cumple al menos el 80 % de lo que cumple el primero y cuesta bastante menos. No siempre lo más caro es lo mejor." },
  otra: { titulo: "Otra opción", texto: "También encaja con lo que has pedido." },
};
const COMPARAR: Record<TipoAcc, string> = { gps: RUTA_GPS, delantera: rutaLuces("delantera"), trasera: rutaLuces("trasera"), radar: rutaLuces("trasera"), rodillo: RUTA_RODILLOS };
const pad = (i: number) => String(i).padStart(2, "0");

/**
 * Recomendador de accesorios (reglas de Edgar, 22-12-2026): el Roodador decide qué se pregunta y qué pesa. Resultado: hasta tres
 * opciones (completo, equilibrado y listo). Las reglas están en recomendar.ts; los datos llegan del servidor (getAccesorios).
 */
export function GuiaAccesorios({ productos }: { productos: Accesorio[] }) {
  const [bruto, setR] = useState<RespuestasAcc>({ tipos: [] });
  const [i, setI] = useState(0);
  const [fin, setFin] = useState(false);
  const lista = pasos(bruto);
  // Si al volver atrás una pregunta deja de salir, su respuesta no cuenta
  const r = useMemo(() => Object.fromEntries(Object.entries(bruto).filter(([k]) => pasos(bruto).includes(k as Paso))) as RespuestasAcc, [bruto]);
  const paso = lista[Math.min(i, lista.length - 1)];
  const ultimo = i >= lista.length - 1;
  // Cambiar algo de antes puede dejar el presupuesto sin productos: se vuelve a preguntar
  const set = (p: Partial<RespuestasAcc>) => setR((x) => ({ ...x, presupuesto: undefined, ...p }));
  const listo = paso === "tipos" ? r.tipos.length > 0 : r[paso] !== undefined;
  const resultado = useMemo(() => (fin ? recomendar(productos, r) : null), [fin, productos, r]);
  const n = quedan(productos, r);
  const una = OPCIONES[paso];

  if (fin && resultado) {
    const uno = r.tipos.length === 1;
    return (
      <section aria-labelledby="pregunta" className="grid gap-3">
        <div className="grid gap-1">
          <span className="eyebrow">Recomendador de accesorios · Resultado</span>
          <h1 id="pregunta" tabIndex={-1} className="text-h1 uppercase">Lo que te recomendamos</h1>
          <p className="text-small">
            {resumen(r)}. Puntuamos solo con datos de la ficha oficial de cada marca; lo que una marca no publica no suma ni resta.
          </p>
        </div>
        {resultado.length ? (
          <ol className="grid gap-2 list-none m-0 p-0">
            {resultado.map((o, k) => <Propuesta key={o.papel + k} o={o} n={k + 1} />)}
          </ol>
        ) : (
          <p className="border border-border bg-white p-2">Con estas respuestas no encaja ninguno. Prueba a subir el presupuesto o cambiar alguna respuesta.</p>
        )}
        {resultado.length > 0 && resultado.length < 3 && (
          <p className="text-small">No tenemos más productos que encajen con estas respuestas{r.presupuesto ? ". Si subes el presupuesto, puede que veas más" : ""}.</p>
        )}
        <p className="flex flex-wrap gap-1.5">
          <button type="button" className="btn" onClick={() => setFin(false)}>
            <span aria-hidden="true">←</span> Cambiar respuestas
          </button>
          {uno && resultado.length > 1 && (
            <Link href={COMPARAR[r.tipos[0]] + resultado.map((o) => o.items[0].a.slug).join(",")} className="btn">
              Compararlos <span aria-hidden="true">→</span>
            </Link>
          )}
        </p>
      </section>
    );
  }

  return (
    <div className="grid lg:grid-cols-12 gap-3">
      <ol className="lg:col-span-3 list-none m-0 p-0 border-t border-border content-start" aria-label="Preguntas">
        {lista.map((p, k) => (
          <li key={p} className="border-b border-border">
            <button type="button" disabled={k > i} onClick={() => setI(k)} className="w-full text-left grid grid-cols-[auto_1fr] gap-x-2 px-1 py-1 cursor-pointer disabled:cursor-default disabled:opacity-60 enabled:hover:underline">
              <span className="eyebrow num">{pad(k + 1)}</span>
              <span className="eyebrow">{TITULOS[p]}</span>
            </button>
          </li>
        ))}
        {r.tipos.length > 0 && (
          <li className="pt-2 hidden lg:block" aria-live="polite">
            <span className="block font-display text-display num leading-none">{n}</span>
            <span className="eyebrow">productos encajan con lo que llevas</span>
          </li>
        )}
      </ol>

      <fieldset className="lg:col-span-9 grid gap-3 border-0 p-0 m-0 min-w-0">
        <legend className="p-0 mb-3">
          <h1 id="pregunta" tabIndex={-1} className="text-h1 uppercase">{TITULOS[paso]}</h1>
        </legend>

        {paso === "tipos" && (
          <Filas nota="Puedes marcar varias: te enseñamos conjuntos con una de cada, dentro de tu presupuesto. La trasera, con radar o sin él.">
            {(Object.keys(TIPOS) as TipoAcc[]).map((t, k) => {
              // Sin productos publicados (hoy, los rodillos en producción): «Pronto»
              const hay = productos.some((p) => p.tipo === t);
              return <Fila key={t} n={k + 1} sel={r.tipos.includes(t)} titulo={TIPOS[t].label} hint={hay ? TIPOS[t].hint : "Pronto"} disabled={!hay} onClick={() => set({ tipos: alternar(r.tipos, t) })} />;
            })}
          </Filas>
        )}
        {una && (
          <Filas nota={una.nota}>
            {Object.entries(una.opciones).map(([k, o], j) => (
              <Fila key={k} n={j + 1} sel={r[paso] === k} titulo={o.label} hint={o.hint} onClick={() => set({ [paso]: k })} />
            ))}
          </Filas>
        )}
        {paso === "presupuesto" && (
          <Filas nota={r.tipos.length > 1 ? "Para todo junto." : undefined}>
            {tramos(productos, r).map((t, j) => (
              <Fila key={String(t)} n={j + 1} sel={r.presupuesto === t} titulo={t ? `Hasta ${t.toLocaleString("es-ES", { useGrouping: "always" })} €` : "Sin límite"}
                onClick={() => set({ presupuesto: t })} />
            ))}
          </Filas>
        )}

        <div className="flex flex-wrap gap-1.5">
          {i > 0 && (
            <button type="button" className="btn" onClick={() => setI(i - 1)}>
              <span aria-hidden="true">←</span> Atrás
            </button>
          )}
          {ultimo ? (
            <button type="button" className="btn btn-solid btn-lg" disabled={!listo} onClick={() => setFin(true)}>
              Ver mis accesorios <span aria-hidden="true">→</span>
            </button>
          ) : (
            <button type="button" className="btn btn-solid" disabled={!listo} onClick={() => setI(i + 1)}>
              Siguiente <span aria-hidden="true">→</span>
            </button>
          )}
        </div>
      </fieldset>
    </div>
  );
}

function resumen(r: RespuestasAcc) {
  const p = r.presupuesto ? `hasta ${r.presupuesto.toLocaleString("es-ES", { useGrouping: "always" })} €` : "sin límite de precio";
  return [
    r.tipos.map((x) => TIPOS[x].label.toLowerCase()).join(" + "), r.roodador && ROODADORES[r.roodador].label, r.pide && PIDE[r.pide].label.toLowerCase(), r.donde && DONDES[r.donde].label.toLowerCase(),
    r.uso && USOS[r.uso].label.replace(/^./, (x) => x.toLowerCase()), r.cambio && r.cambio !== "nose" && CAMBIOS[r.cambio].label, r.eje && r.eje !== "nose" && EJES[r.eje].label.toLowerCase(),
    r.energia === "dinamo" ? "con dinamo" : r.energia === "e-bike" ? "para e-bike" : null, r.llevas && r.llevas !== "nada" ? `llevas ${LLEVAS[r.llevas].replace(/^(Solo|Otra)/, (x) => x.toLowerCase())}` : null, p,
  ].filter(Boolean).join(" · ");
}

/** Una propuesta, con la misma ficha que las bicis (resultados de la guía): foto, datos y a favor / en contra. La primera, en color */
function Propuesta({ o, n }: { o: Opcion; n: number }) {
  const varios = o.items.length > 1;
  const top = n === 1;
  const texto = o.extra ? `Cumple lo que necesitas y te deja sitio para algo más: ${TIPOS[o.items[1].a.tipo].label.toLowerCase()} en el mismo total.` : PAPELES[o.papel].texto;
  return (
    <li>
      <article aria-labelledby={`propuesta-${n}`} className={`casilla grid lg:grid-cols-12 border border-border ${top ? "bg-choice text-on-choice" : "bg-white"}`}>
        <div className="lg:col-span-4 grid grid-cols-[auto_minmax(0,1fr)] border-b lg:border-b-0 lg:border-r border-border">
          <p className="font-display text-h1 num leading-none p-2 border-r border-border" aria-hidden="true">{pad(n)}</p>
          <div className="bg-white grid grid-flow-col auto-cols-fr items-center gap-1 p-2">
            {o.items.map(({ a }) => (
              <Link key={a.id} href={`/accesorio/${a.slug}`} tabIndex={-1} aria-hidden="true">
                <FotoBici src={fotoProducto(a.foto)} alt="" width={600} height={400} sizes="(min-width: 1024px) 25vw, 80vw" className="product w-full aspect-[3/2] object-contain" />
              </Link>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 p-2 md:p-3 grid gap-2 content-start border-b lg:border-b-0 lg:border-r border-border">
          <h2 id={`propuesta-${n}`} className={`eyebrow w-fit px-1 py-0.5 ${top ? "bg-white text-on-choice" : "bg-accent text-on-accent"}`}>{PAPELES[o.papel].titulo}</h2>
          {o.motivo ? (
            <div className="grid gap-0.5 text-small">
              <p className="font-display text-body">Por qué es tu mejor opción</p>
              <p>{o.motivo}</p>
            </div>
          ) : <p className="text-small">{texto}</p>}
          {o.items.map(({ a }) => (
            <div key={a.id} className="grid gap-0.5">
              <h3 className={`font-display uppercase leading-tight ${varios ? "text-h4" : "text-h3"}`}>
                <span className="block eyebrow normal-case">{a.marca}</span>
                <Link href={`/accesorio/${a.slug}`} className="no-underline hover:underline">{a.nombre}</Link>
              </h3>
              <p className="text-small">{(a.tipo === "rodillo" ? vistazoRodillo(a.specs) : vistazo(a, a.peso)).join(" · ")}</p>
              {varios && <p className="font-display text-h4 num">{precioTexto(a)}</p>}
            </div>
          ))}
          <p className="flex items-baseline justify-between gap-2 border-t border-border pt-1">
            <span className="font-display text-h3 num">{varios ? eurExacto(o.total) : precioTexto(o.items[0].a)}</span>
            <span className="text-small">{varios ? "Todo junto" : o.items[0].a.origen === "tienda" ? "En stock" : "Se vende en tiendas"}</span>
          </p>
          <div className="grid gap-1">
            {o.items.map(({ a }, i) => (
              <Link key={a.id} href={`/accesorio/${a.slug}`} className={`btn w-full ${i ? "" : "btn-solid"}`}>
                Ver {varios ? a.nombre : "la ficha"} <span aria-hidden="true">→</span>
              </Link>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 p-2 md:p-3 grid gap-3 content-start text-small">
          {o.items.filter((x) => x.porque.length > 0).map((x) => <Puntos key={x.a.id} titulo={varios ? `A favor · ${x.a.nombre}` : "A favor"} signo="+" xs={x.porque} />)}
          {o.pierde.length > 0 && <Puntos titulo="En contra, frente al primero" signo="−" xs={o.pierde} />}
          {o.aviso && <p className="border-t border-border pt-1">{o.aviso}</p>}
        </div>
      </article>
    </li>
  );
}

function Puntos({ titulo, signo, xs }: { titulo: string; signo: string; xs: string[] }) {
  return (
    <section>
      <h3 className="eyebrow mb-1">{titulo}</h3>
      <ul className="grid gap-1 list-none m-0 p-0">
        {xs.map((t) => <li key={t} className="grid grid-cols-[auto_1fr] gap-1"><span aria-hidden="true">{signo}</span>{mayus(t)}</li>)}
      </ul>
    </section>
  );
}

// «iGPSport no publica…» se queda como lo escribe la marca
const mayus = (t: string) => t.startsWith("iGPSport") ? t : t.charAt(0).toUpperCase() + t.slice(1);

function Filas({ children, nota }: { children: React.ReactNode; nota?: string }) {
  return (
    <div className="grid gap-1">
      {nota && <p className="text-small">{nota}</p>}
      <div className="grid border-b border-border">{children}</div>
    </div>
  );
}

function Fila({ n, titulo, hint, sel, disabled, onClick }: { n: number; titulo: string; hint?: string; sel: boolean; disabled?: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={sel} disabled={disabled} onClick={onClick}
      className="w-full opcion grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-2 gap-y-0.5 text-left border-t border-border px-1 py-2 cursor-pointer hover:bg-white aria-pressed:bg-choice aria-pressed:text-on-choice disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent focus-inset">
      <span className="eyebrow num">{pad(n)}</span>
      <span className="grid gap-0.5">
        <span className="font-display text-h4">{titulo}</span>
        {hint && <span className="text-small">{hint}</span>}
      </span>
    </button>
  );
}
