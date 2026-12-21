"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { TarjetaAccesorio } from "./TarjetaAccesorio";
import { eurExacto } from "@/lib/format";
import type { Accesorio, TipoAcc } from "@/lib/accesorios/tipos";
import {
  ENERGIAS, LLEVAS, PRIORIDADES, TIPOS, alternar, pasos, prioridadesPara, quedan, recomendar, textosPara, tramos,
  type Energia, type Llevas, type Nivel, type Paso, type Puntuado, type RespuestasAcc, type Uso,
} from "@/lib/accesorios/recomendar";
import { MAX_COMPARAR, RUTA_GPS, rutaLuces } from "@/lib/productos/posiciones";

const TITULOS_LUZ: Partial<Record<Paso, string>> = { nivel: "¿Qué esperas de tu luz?", uso: "¿Por dónde vas a rodar?" };
const TITULOS: Record<Paso, string> = {
  tipos: "¿Qué necesitas?",
  nivel: "¿Cómo te llevas con estos cacharros?",
  energia: "¿De dónde saca la luz la energía?",
  presupuesto: "¿Cuánto quieres gastar?",
  uso: "¿Para qué lo vas a usar?",
  llevas: "¿Qué llevas ya en el manillar?",
  prioridades: "¿Qué es lo que más te importa?",
};
const PLURAL: Record<TipoAcc, string> = { gps: "ciclocomputadores", delantera: "luces delanteras", trasera: "luces traseras", radar: "luces con radar" };
const COMPARAR: Record<TipoAcc, string> = { gps: RUTA_GPS, delantera: rutaLuces("delantera"), trasera: rutaLuces("trasera"), radar: rutaLuces("trasera") };
const pad = (i: number) => String(i).padStart(2, "0");

/**
 * Recomendador de accesorios (3-12-2026, propuesta aprobada por Edgar): qué necesita (varios), nivel (sobre estos
 * aparatos), presupuesto, uso, qué lleva ya y prioridades; el nivel decide cuántas preguntas. Resultado: hasta 5, o conjuntos
 * (uno de cada) si busca varias cosas. Luces sin radar desde el 21-12-2026: sin nivel, y con «¿De dónde saca la energía?». Los datos llegan del servidor (getAccesorios).
 */
export function GuiaAccesorios({ productos }: { productos: Accesorio[] }) {
  const [r, setR] = useState<RespuestasAcc>({ tipos: [], prioridades: [] });
  const [i, setI] = useState(0);
  const [fin, setFin] = useState(false);
  const lista = pasos(r);
  const { niveles: NIVELES, usos: USOS } = textosPara(r.tipos);
  const paso = lista[Math.min(i, lista.length - 1)];
  const ultimo = i >= lista.length - 1;
  const set = (p: Partial<RespuestasAcc>) => setR((x) => ({ ...x, ...p }));
  const listo =
    (paso === "tipos" && r.tipos.length > 0) || (paso === "nivel" && r.nivel) || (paso === "presupuesto" && r.presupuesto !== undefined) ||
    (paso === "energia" && r.energia) || (paso === "uso" && r.uso) || (paso === "llevas" && r.llevas) || paso === "prioridades";
  const resultado = useMemo(() => (fin ? recomendar(productos, r) : null), [fin, productos, r]);
  const n = quedan(productos, r);

  if (fin && resultado) {
    return (
      <section aria-labelledby="pregunta" className="grid gap-3">
        <div className="grid gap-1">
          <span className="eyebrow">Recomendador de accesorios · Resultado</span>
          <h1 id="pregunta" tabIndex={-1} className="text-h1 uppercase">
            {resultado.modo === "conjunto" ? "Tus conjuntos" : `Tus ${PLURAL[resultado.tipo]}`}
          </h1>
          <p className="text-small">
            {resumen(r)}. Puntuamos solo con datos de la ficha oficial de cada marca; lo que una marca no publica no suma ni resta.
          </p>
        </div>
        {resultado.modo === "conjunto" ? (
          resultado.conjuntos.length ? (
            <ol className="grid gap-2 list-none m-0 p-0">
              {resultado.conjuntos.map((c, k) => (
                <li key={c.items.map((x) => x.a.id).join("-")} className="grid gap-1.5 border border-border bg-white p-2">
                  <span className="eyebrow num">{pad(k + 1)} · Total {eurExacto(c.total)}</span>
                  <div className={`grid gap-2 ${c.items.length > 2 ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
                    {c.items.map((x) => <Ficha key={x.a.id} x={x} />)}
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <Vacio />
          )
        ) : resultado.lista.length ? (
          <ol className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2 list-none m-0 p-0">
            {resultado.lista.map((x, k) => (
              <li key={x.a.id} className="grid gap-1.5 border border-border bg-white content-start">
                <span className="eyebrow num px-2 pt-2">{pad(k + 1)}</span>
                <Ficha x={x} />
              </li>
            ))}
          </ol>
        ) : (
          <Vacio />
        )}
        <p className="flex flex-wrap gap-1.5">
          <button type="button" className="btn" onClick={() => setFin(false)}>
            <span aria-hidden="true">←</span> Cambiar respuestas
          </button>
          {resultado.modo === "uno" && resultado.lista.length > 1 && (
            <Link href={COMPARAR[resultado.tipo] + resultado.lista.slice(0, MAX_COMPARAR).map((x) => x.a.slug).join(",")} className="btn">
              Comparar los {Math.min(MAX_COMPARAR, resultado.lista.length)} primeros <span aria-hidden="true">→</span>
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
              <span className="eyebrow">{(!r.tipos.includes("gps") && TITULOS_LUZ[p]) || TITULOS[p]}</span>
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
          <h1 id="pregunta" tabIndex={-1} className="text-h1 uppercase">{(!r.tipos.includes("gps") && TITULOS_LUZ[paso]) || TITULOS[paso]}</h1>
        </legend>

        {paso === "tipos" && (
          <Filas nota="Puedes marcar varias: te enseñamos conjuntos con una de cada, dentro de tu presupuesto. La trasera, con radar o sin él.">
            {(Object.keys(TIPOS) as TipoAcc[]).map((t, k) => (
              <Fila key={t} n={k + 1} sel={r.tipos.includes(t)} titulo={TIPOS[t].label} hint={TIPOS[t].hint}
                onClick={() => set({ tipos: alternar(r.tipos, t), presupuesto: undefined, prioridades: [] })} />
            ))}
            <Fila n={5} sel={false} titulo="Rodillo" hint="Pronto" disabled onClick={() => {}} />
          </Filas>
        )}
        {paso === "nivel" && (
          <Filas>
            {(Object.keys(NIVELES) as Nivel[]).map((k, j) => (
              <Fila key={k} n={j + 1} sel={r.nivel === k} titulo={NIVELES[k].label} hint={NIVELES[k].hint}
                onClick={() => set({ nivel: k, prioridades: k === "tope" ? r.prioridades : [] })} />
            ))}
          </Filas>
        )}
        {paso === "energia" && (
          <Filas nota="Si no lo tienes claro, elige la primera.">
            {(Object.keys(ENERGIAS) as Energia[]).map((k, j) => (
              <Fila key={k} n={j + 1} sel={r.energia === k} titulo={ENERGIAS[k].label} hint={ENERGIAS[k].hint} onClick={() => set({ energia: k })} />
            ))}
          </Filas>
        )}
        {paso === "presupuesto" && (
          <Filas nota={r.tipos.length > 1 ? "Para todo junto." : undefined}>
            {tramos(r.tipos).map((t, j) => (
              <Fila key={String(t)} n={j + 1} sel={r.presupuesto === t} titulo={t ? `Hasta ${t.toLocaleString("es-ES", { useGrouping: "always" })} €` : "Sin límite"}
                onClick={() => set({ presupuesto: t })} />
            ))}
          </Filas>
        )}
        {paso === "uso" && (
          <Filas>
            {(Object.keys(USOS) as Uso[]).map((k, j) => (
              <Fila key={k} n={j + 1} sel={r.uso === k} titulo={USOS[k].label} hint={USOS[k].hint} onClick={() => set({ uso: k })} />
            ))}
          </Filas>
        )}
        {paso === "llevas" && (
          <Filas nota={r.tipos.includes("radar") ? "Así te decimos si el radar avisa en tu pantalla." : "Si ya tienes sensores o reloj de una marca, seguir con ella suma."}>
            {(Object.keys(LLEVAS) as Llevas[]).map((k, j) => (
              <Fila key={k} n={j + 1} sel={r.llevas === k} titulo={LLEVAS[k]} onClick={() => set({ llevas: k })} />
            ))}
          </Filas>
        )}
        {paso === "prioridades" && (
          <Filas nota="Elige hasta 2 (o ninguna).">
            {prioridadesPara(r.tipos)
              .map((k, j) => {
                const sel = r.prioridades.includes(k);
                return (
                  <Fila key={k} n={j + 1} sel={sel} titulo={PRIORIDADES[k]} disabled={!sel && r.prioridades.length >= 2}
                    onClick={() => set({ prioridades: sel ? r.prioridades.filter((x) => x !== k) : [...r.prioridades, k] })} />
                );
              })}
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
  const t = r.tipos.map((x) => TIPOS[x].label.toLowerCase()).join(" + ");
  const p = r.presupuesto ? `hasta ${r.presupuesto.toLocaleString("es-ES", { useGrouping: "always" })} €` : "sin límite de precio";
  return [t, r.energia && r.energia !== "bateria" && pasos(r).includes("energia") ? (r.energia === "dinamo" ? "con dinamo" : "para e-bike") : null, r.uso ? textosPara(r.tipos).usos[r.uso].label.toLowerCase() : null, p, r.llevas && r.llevas !== "nada" ? `llevas ${LLEVAS[r.llevas]}` : null].filter(Boolean).join(" · ");
}

function Ficha({ x }: { x: Puntuado }) {
  return (
    <TarjetaAccesorio a={x.a}>
      {x.porque.length > 0 && (
        <ul className="m-0 pl-2 text-small grid gap-0.5">
          {x.porque.map((t) => <li key={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</li>)}
        </ul>
      )}
    </TarjetaAccesorio>
  );
}

function Vacio() {
  return <p className="border border-border bg-white p-2">Con estas respuestas no encaja ninguno. Prueba a subir el presupuesto o cambiar alguna respuesta.</p>;
}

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
