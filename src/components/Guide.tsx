"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";

import {
  answersToSearch, availablePriorities, BUDGET, CUESTAS, ELECTRIC, GRUPOS, GUARDAR, HEIGHT, IMPRESCINDIBLES, INSEAM, isDetailed, KM_DIA,
  LEVELS, MAX_PRIORITIES, PRIORITIES, REACH, SALIDA_KM, STACK, TERRENOS, terrenoApplies, USES, usesFor, usoCiudad,
  type Answers, type CuestasKey, type ElectricKey, type GrupoKey, type GuardarKey, type ImprescindibleKey, type KmDiaKey, type LevelKey,
  type PriorityKey, type TerrenoKey, type UseKey,
} from "@/lib/recommender/questions";
import { track } from "@/lib/actividad/cliente";
import { alturaTramo, presupuestoTramo, type Datos } from "@/lib/actividad/eventos";
import { AnimatedCount, CheckMark, SearchFunnel } from "./GuideMotion";
import { startNavProgress } from "./NavProgress";

type Counts = {
  funnel: Record<string, number>;
  porUso: Record<UseKey, number>;
  porElectrica: Record<ElectricKey, number> | null;
  desde: number | null;
};

// Orden pedido: primero quién eres, luego eléctrica y presupuesto, y después para qué y tu talla.
// Después, según el caso: detalles del uso (ciudad o eléctrica) y, para avanzado y experto, su bici actual,
// el terreno (carretera y gravel), las prioridades y los imprescindibles y descartes.
const STEPS = ["nivel", "electrica", "presupuesto", "uso", "altura", "detalles", "tubici", "terreno", "prioridades", "filtros"] as const;
type Step = (typeof STEPS)[number];

const eur = (n: number) => new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 0, useGrouping: "always" }).format(n);

export function Guide() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("nivel");
  const [a, setA] = useState<Partial<Answers>>({ presupuesto: 2500, prioridades: [] });
  const [counts, setCounts] = useState<Counts | null>(null);
  // Nombre de su bici actual, para enseñarlo (en las respuestas solo va el slug)
  const [biciLabel, setBiciLabel] = useState<string | null>(null);
  const [finding, startFinding] = useTransition();
  const index = STEPS.indexOf(step);
  // Hacia dónde entra la pregunta nueva: desde la derecha al avanzar, desde la izquierda al volver.
  // null = la primera pregunta, que no se anima
  const [dir, setDir] = useState<"adelante" | "atras" | null>(null);
  const stepRef = useRef<Step>(step);
  useEffect(() => {
    stepRef.current = step;
  }, [step]);
  // Pausa breve tras elegir, para que se vea la opción marcada antes de pasar de pregunta
  const choosing = useRef(false);
  // Registro anónimo: la primera respuesta marca el inicio; presupuesto y altura van en tramos
  const started = useRef(false);
  const trackAnswer = (paso: Step, v: Partial<Answers>) => {
    if (!started.current) {
      started.current = true;
      track("guia_inicio");
    }
    const valor: Datos[string] =
      paso === "presupuesto" ? presupuestoTramo(v.presupuesto)
      : paso === "altura" ? alturaTramo(v.altura)
      : paso === "prioridades" ? (v.prioridades ?? [])
      : paso === "detalles" ? { km: v.km ?? null, cuestas: v.cuestas ?? null, guardar: v.guardar ?? null, salida: v.salida ?? null }
      // De su bici solo si la ha dicho, nunca cuál
      : paso === "tubici" ? { bici: Boolean(v.bici), geometria: Boolean(v.stack && v.reach) }
      : paso === "filtros" ? { imprescindibles: v.imprescindibles ?? [], grupo: v.grupo ?? [], descartadas: v.descartar?.length ?? 0 }
      : (v[paso] ?? null);
    track("guia_respuesta", { paso, valor, ...(paso === "altura" ? { entrepierna: v.entrepierna !== undefined } : {}) });
  };

  // Cada paso es una entrada del historial (?paso=uso): el "atrás" del navegador o del móvil vuelve a la
  // pregunta anterior en lugar de sacarte de la guía. Next integra pushState en su router.
  useEffect(() => {
    // Al recargar a mitad, las respuestas no se conservan: se empieza por la primera pregunta
    if (location.search.includes("paso=")) history.replaceState(null, "", location.pathname);
    const onPop = () => {
      const p = new URLSearchParams(location.search).get("paso") as Step | null;
      const next = p && STEPS.includes(p) ? p : "nivel";
      setDir(STEPS.indexOf(next) < STEPS.indexOf(stepRef.current) ? "atras" : "adelante");
      setStep(next);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // Al cambiar de pregunta, el foco va a su título: si no, se pierde (el botón pulsado desaparece) y el
  // lector de pantalla no anuncia nada. En la altura, el foco ya va al campo.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (step !== "altura") document.getElementById("pregunta")?.focus();
  }, [step]);

  // Contador en vivo: cuántas bicis quedan con lo respondido (con pausa para no pedir en cada movimiento del deslizador)
  useEffect(() => {
    const ctrl = new AbortController();
    const p = new URLSearchParams();
    if (a.uso) p.set("uso", a.uso);
    if (a.electrica) p.set("electrica", a.electrica);
    if (a.presupuesto && index >= STEPS.indexOf("presupuesto")) p.set("presupuesto", String(a.presupuesto));
    if (a.altura) p.set("altura", String(a.altura));
    if (a.imprescindibles?.length) p.set("imprescindibles", a.imprescindibles.join(","));
    if (a.grupo?.length) p.set("grupo", a.grupo.join(","));
    if (a.descartar?.length) p.set("descartar", a.descartar.join(","));
    const timer = setTimeout(() => {
      fetch(`/api/contador?${p}`, { signal: ctrl.signal })
        .then((r) => (r.ok ? r.json() : null))
        .then((d: Counts | null) => d && setCounts(d))
        .catch(() => {});
    }, 250);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [a.uso, a.electrica, a.presupuesto, a.altura, a.imprescindibles, a.grupo, a.descartar, index]);

  const go = (next: Step) => {
    setDir(STEPS.indexOf(next) < index ? "atras" : "adelante");
    setStep(next);
    history.pushState(null, "", `?paso=${next}`);
  };
  // Su bici, el terreno, las prioridades y los filtros solo se preguntan al avanzado y al experto, y nunca para
  // una bici infantil. Los detalles, solo en ciudad y paseo o si la quiere eléctrica.
  const detailed = a.nivel ? isDetailed(a.nivel) : false;
  const expert = a.nivel === "experto";
  const infantil = a.uso === "infantil";
  const askCiudad = usoCiudad(a.uso);
  const askSalida = a.electrica === "si" && !infantil;
  const skipped = (st: Step) =>
    (st === "detalles" && !askCiudad && !askSalida) ||
    ((st === "tubici" || st === "prioridades" || st === "filtros") && (!detailed || infantil)) ||
    (st === "terreno" && (!detailed || !terrenoApplies(a.uso)));
  /** La siguiente pregunta que toca, o null si esta es la última */
  const nextOf = (st: Step): Step | null => STEPS.slice(STEPS.indexOf(st) + 1).find((x) => !skipped(x)) ?? null;
  // Atrás = la entrada anterior del historial, que es siempre la pregunta anterior que viste
  const back = () => history.back();
  const choose = (patch: Partial<Answers>, next: Step) => {
    if (choosing.current) return;
    trackAnswer(step, { ...a, ...patch });
    setA((prev) => ({ ...prev, ...patch }));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return go(next);
    choosing.current = true;
    setTimeout(() => {
      choosing.current = false;
      go(next);
    }, 260);
  };
  const finish = (answered: Partial<Answers>) => {
    // Fuera lo de las preguntas que al final no tocaban (p. ej., cambió de ciudad a carretera)
    const final: Partial<Answers> = { ...answered };
    if (skipped("detalles") || !askCiudad) Object.assign(final, { km: undefined, cuestas: undefined, guardar: undefined });
    if (!askSalida) final.salida = undefined;
    if (skipped("tubici")) Object.assign(final, { bici: undefined, stack: undefined, reach: undefined });
    if (!expert) Object.assign(final, { stack: undefined, reach: undefined });
    if (skipped("terreno")) final.terreno = undefined;
    if (skipped("filtros")) Object.assign(final, { imprescindibles: [], grupo: [], descartar: [] });
    trackAnswer(step, final);
    track("guia_fin", {
      nivel: final.nivel ?? null,
      electrica: final.electrica ?? null,
      uso: final.uso ?? null,
      presupuesto: presupuestoTramo(final.presupuesto),
      altura: alturaTramo(final.altura),
      prioridades: final.prioridades ?? [],
    });
    startNavProgress();
    startFinding(() => router.push(`/guia/resultados?${answersToSearch(final as Answers)}`));
  };

  const remaining = counts ? lastCount(counts.funnel) : null;
  const visible = STEPS.filter((st) => !skipped(st));
  const position = visible.indexOf(step);
  const answerOf = (st: Step): string | null => {
    if (st === "uso") return index > STEPS.indexOf("uso") && a.uso ? USES[a.uso].label : null;
    if (st === "electrica") return a.electrica ? ELECTRIC[a.electrica] : null;
    if (st === "presupuesto") return index > STEPS.indexOf("presupuesto") && a.presupuesto ? eur(a.presupuesto) : null;
    if (st === "altura")
      return index > STEPS.indexOf("altura") && a.altura ? `${a.altura} cm${a.entrepierna ? ` · entrepierna ${a.entrepierna} cm` : ""}` : null;
    if (st === "nivel") return a.nivel ? LEVELS[a.nivel].label : null;
    if (st === "detalles") {
      const bits = [
        a.km ? KM_DIA[a.km].label : null,
        a.cuestas ? CUESTAS[a.cuestas] : null,
        a.guardar ? GUARDAR[a.guardar].label : null,
        a.salida ? `${a.salida} km por salida` : null,
      ].filter(Boolean);
      return index > STEPS.indexOf("detalles") && bits.length ? bits.join(" · ") : null;
    }
    if (st === "tubici") return index > STEPS.indexOf("tubici") ? (biciLabel ?? (a.stack && a.reach ? `Stack ${a.stack} / reach ${a.reach}` : "Sin indicar")) : null;
    if (st === "terreno") return a.terreno ? TERRENOS[a.terreno].label : null;
    if (st === "filtros") {
      const bits: string[] = [...(a.imprescindibles ?? []).map((k) => IMPRESCINDIBLES[k]), ...(a.grupo ?? []).map((k) => GRUPOS[k])];
      if (a.descartar?.length) bits.push(`${a.descartar.length} marcas fuera`);
      return bits.length ? bits.join(", ") : null;
    }
    return a.prioridades?.length ? a.prioridades.map((k) => PRIORITIES[k].label).join(", ") : null;
  };

  return (
    <div className="grid-swiss gap-y-4">
      {/* Índice de pasos: en escritorio, columna fija a la izquierda; en móvil, una línea de progreso */}
      <aside className="col-span-4 md:col-span-8 lg:col-span-4 lg:border-r border-border lg:pr-3">
        <div className="flex items-baseline justify-between gap-2 lg:hidden border-b border-border pb-1">
          <p className="eyebrow num">Paso {position + 1} de {visible.length}</p>
          {remaining !== null && (
            <p className="eyebrow num" aria-live="polite"><AnimatedCount value={remaining} /> bicis encajan</p>
          )}
        </div>
        <div className="h-0.5 bg-white lg:hidden" aria-hidden="true">
          <div className="h-full bg-choice transition-[width] duration-300 ease-ds motion-reduce:transition-none" style={{ width: `${((position + 1) / visible.length) * 100}%` }} />
        </div>
        <ol className="hidden lg:grid list-none m-0 p-0" aria-label="Pasos de la guía">
          {visible.map((st, i) => {
            const answer = answerOf(st);
            const done = i < position;
            return (
              <li key={st} aria-current={st === step ? "step" : undefined} className="border-t border-border aria-[current=step]:bg-accent aria-[current=step]:text-on-accent">
                {done ? (
                  <button type="button" onClick={() => go(st)} className="w-full text-left grid grid-cols-[auto_1fr] gap-x-2 px-1 py-1 cursor-pointer hover:underline">
                    <StepLabel n={i + 1} title={STEP_TITLES[st]} answer={answer} />
                    <span className="sr-only">(cambiar)</span>
                  </button>
                ) : (
                  <div className="grid grid-cols-[auto_1fr] gap-x-2 px-1 py-1">
                    <StepLabel n={i + 1} title={STEP_TITLES[st]} answer={st === step ? null : answer} />
                  </div>
                )}
              </li>
            );
          })}
        </ol>
        {remaining !== null && (
          <p className="hidden lg:block border-t border-border pt-2 mt-4" aria-live="polite">
            <AnimatedCount value={remaining} className="block font-display text-display num leading-none" />
            <span className="eyebrow">bicis encajan con lo que llevas</span>
          </p>
        )}
      </aside>

      <div className="col-span-4 md:col-span-8 lg:col-span-8 grid gap-3 content-start">
        {finding ? (
          <SearchFunnel funnel={counts?.funnel ?? null} answers={a} />
        ) : (
        <>
        <div key={step} className={`grid gap-3 ${dir === "atras" ? "pregunta-atras" : dir ? "pregunta-adelante" : ""}`}>
        {step === "nivel" && (
          <Question title="¿Qué tipo de Roodador eres?">
            <p className="text-small">Roodador: bicicletero. Según lo que sepas, te preguntamos más o menos detalle.</p>
            <Options>
              {(Object.keys(LEVELS) as LevelKey[]).map((k, i) => (
                <Option
                  key={k}
                  n={i + 1}
                  selected={a.nivel === k}
                  title={LEVELS[k].label}
                  hint={LEVELS[k].hint}
                  onClick={() =>
                    choose(
                      isDetailed(k)
                        ? { nivel: k, uso: a.uso && usesFor(k).includes(a.uso) ? a.uso : undefined }
                        : { nivel: k, uso: a.uso && usesFor(k).includes(a.uso) ? a.uso : undefined, prioridades: [], entrepierna: undefined },
                      "electrica",
                    )
                  }
                />
              ))}
            </Options>
          </Question>
        )}

        {step === "electrica" && (
          <Question title="¿La quieres eléctrica?">
            <Options>
              {(Object.keys(ELECTRIC) as ElectricKey[]).map((k, i) => (
                <Option
                  key={k}
                  n={i + 1}
                  selected={a.electrica === k}
                  title={ELECTRIC[k]}
                  count={counts?.porElectrica?.[k]}
                  onClick={() => choose({ electrica: k }, "presupuesto")}
                />
              ))}
            </Options>
          </Question>
        )}

        {step === "presupuesto" && (
          <Question title="¿Qué presupuesto tienes?">
            <BudgetInput
              value={a.presupuesto ?? 2500}
              desde={counts?.desde ?? null}
              onChange={(presupuesto) => setA((prev) => ({ ...prev, presupuesto }))}
            />
            <p className="text-small">
              Solo para la bici: casco, luces y demás van aparte. Todas caben en tu presupuesto salvo «Si estiras un poco», que
              puede pasarse hasta un 10 % (500 € como mucho) y va marcada.
            </p>
          </Question>
        )}

        {step === "uso" && (
          <Question title="¿Para qué la quieres?">
            <Options>
              {usesFor(a.nivel ?? "novato").map((k, i) => (
                <Option
                  key={k}
                  n={i + 1}
                  selected={a.uso === k}
                  title={USES[k].label}
                  hint={USES[k].hint}
                  count={counts?.porUso[k]}
                  onClick={() => choose({ uso: k }, "altura")}
                />
              ))}
            </Options>
          </Question>
        )}

        {step === "altura" && (
          <Question title={a.uso === "infantil" ? "¿Cuánto mide el niño o la niña?" : "¿Cuánto mides?"}>
            <HeightInput value={a.altura} onChange={(altura) => setA((prev) => ({ ...prev, altura }))} />
            {detailed && a.uso !== "infantil" && (
              <InseamInput value={a.entrepierna} onChange={(entrepierna) => setA((prev) => ({ ...prev, entrepierna }))} />
            )}
          </Question>
        )}

        {step === "prioridades" && a.uso && a.electrica && (
          <Question title="¿Qué es lo más importante para ti?">
            <p className="text-small">Elige hasta {MAX_PRIORITIES}, o ninguna si no lo tienes claro.</p>
            <Options>
              {availablePriorities(a.uso, a.electrica).map((k, i) => {
                const selected = a.prioridades?.includes(k) ?? false;
                const full = (a.prioridades?.length ?? 0) >= MAX_PRIORITIES;
                return (
                  <Option
                    key={k}
                    n={i + 1}
                    selected={selected}
                    disabled={!selected && full}
                    title={PRIORITIES[k].label}
                    hint={PRIORITIES[k].hint}
                    onClick={() =>
                      setA((prev) => ({
                        ...prev,
                        prioridades: selected ? prev.prioridades!.filter((p) => p !== k) : [...(prev.prioridades ?? []), k as PriorityKey],
                      }))
                    }
                  />
                );
              })}
            </Options>
          </Question>
        )}

        {step === "detalles" && (
          <Question title={askCiudad ? "¿Cómo es tu día a día?" : "¿Cuánto quieres rodar?"}>
            {askCiudad && (
              <>
                <SubQuestion title="¿Cuántos km haces al día (ida y vuelta)?">
                  {(Object.keys(KM_DIA) as KmDiaKey[]).map((k, i) => (
                    <Option key={k} n={i + 1} selected={a.km === k} title={KM_DIA[k].label} onClick={() => setA((p) => ({ ...p, km: p.km === k ? undefined : k }))} />
                  ))}
                </SubQuestion>
                <SubQuestion title="¿Hay cuestas en tu camino?">
                  {(Object.keys(CUESTAS) as CuestasKey[]).map((k, i) => (
                    <Option key={k} n={i + 1} selected={a.cuestas === k} title={CUESTAS[k]} onClick={() => setA((p) => ({ ...p, cuestas: p.cuestas === k ? undefined : k }))} />
                  ))}
                </SubQuestion>
                <SubQuestion title="¿Dónde la vas a guardar?">
                  {(Object.keys(GUARDAR) as GuardarKey[]).map((k, i) => (
                    <Option
                      key={k}
                      n={i + 1}
                      selected={a.guardar === k}
                      title={GUARDAR[k].label}
                      hint={GUARDAR[k].hint || undefined}
                      onClick={() => setA((p) => ({ ...p, guardar: p.guardar === k ? undefined : k }))}
                    />
                  ))}
                </SubQuestion>
              </>
            )}
            {askSalida && (
              <SubQuestion title="¿Cuántos km quieres hacer por salida?" hint="Lo cruzamos con la autonomía que publica cada marca.">
                {SALIDA_KM.map((km, i) => (
                  <Option
                    key={km}
                    n={i + 1}
                    selected={a.salida === km}
                    title={km === 150 ? "150 km o más" : `Unos ${km} km`}
                    onClick={() => setA((p) => ({ ...p, salida: p.salida === km ? undefined : km }))}
                  />
                ))}
              </SubQuestion>
            )}
            <p className="text-small">Todo es opcional: si no lo tienes claro, sigue.</p>
          </Question>
        )}

        {step === "tubici" && (
          <Question title="¿Qué bici tienes ahora?">
            <p className="text-small">
              Opcional. Si está en nuestro catálogo, te diremos qué ganas y qué pierdes frente a ella, y buscaremos una geometría
              parecida.
            </p>
            <CurrentBike
              uso={a.uso}
              label={biciLabel}
              onPick={(slug, label) => {
                setA((p) => ({ ...p, bici: slug ?? undefined }));
                setBiciLabel(label);
              }}
            />
            {expert && (
              <GeometryInputs
                stack={a.stack}
                reach={a.reach}
                onChange={(stack, reach) => setA((p) => ({ ...p, stack, reach }))}
              />
            )}
          </Question>
        )}

        {step === "terreno" && (
          <Question title="¿Por dónde ruedas sobre todo?">
            <Options>
              {(Object.keys(TERRENOS) as TerrenoKey[]).map((k, i) => (
                <Option
                  key={k}
                  n={i + 1}
                  selected={a.terreno === k}
                  title={TERRENOS[k].label}
                  hint={TERRENOS[k].hint}
                  onClick={() => choose({ terreno: k }, nextOf("terreno") ?? "prioridades")}
                />
              ))}
            </Options>
          </Question>
        )}

        {step === "filtros" && (
          <Question title="¿Algo imprescindible o que descartes?">
            <p className="text-small">Opcional. Lo que marques como imprescindible es obligatorio: las bicis que no lo tengan no salen.</p>
            <SubQuestion title="Imprescindible">
              {(Object.keys(IMPRESCINDIBLES) as ImprescindibleKey[]).map((k, i) => {
                const on = a.imprescindibles?.includes(k) ?? false;
                return (
                  <Option
                    key={k}
                    n={i + 1}
                    selected={on}
                    title={IMPRESCINDIBLES[k]}
                    onClick={() => setA((p) => ({ ...p, imprescindibles: toggle(p.imprescindibles, k) }))}
                  />
                );
              })}
            </SubQuestion>
            <SubQuestion title="Marca del grupo" hint="Ninguna marcada = cualquiera.">
              {(Object.keys(GRUPOS) as GrupoKey[]).map((k, i) => (
                <Option
                  key={k}
                  n={i + 1}
                  selected={a.grupo?.includes(k) ?? false}
                  title={GRUPOS[k]}
                  onClick={() => setA((p) => ({ ...p, grupo: toggle(p.grupo, k) }))}
                />
              ))}
            </SubQuestion>
            <BrandsOut
              uso={a.uso}
              electrica={a.electrica}
              presupuesto={a.presupuesto}
              value={a.descartar ?? []}
              onChange={(descartar) => setA((p) => ({ ...p, descartar }))}
            />
          </Question>
        )}
        </div>

        {remaining === 0 && index >= STEPS.indexOf("presupuesto") && (
          <div role="alert" className="border border-border p-2">
            <p className="font-display text-h4 uppercase">No queda ninguna bici</p>
            <p className="text-small">
              Prueba a subir el presupuesto{counts?.desde ? ` (la más barata para este uso cuesta ${eur(counts.desde)})` : ""} o
              vuelve un paso atrás.
            </p>
          </div>
        )}

        {/* Sin filete propio: la lista de opciones ya cierra con uno. En la primera pregunta no hay botones */}
        {index > 0 && (
          <div className="flex items-center justify-between gap-2">
            {index > 0 ? (
              <button type="button" className="btn" onClick={back}>
                <span aria-hidden="true">←</span> Atrás
              </button>
            ) : (
              <span />
            )}
            {step === "presupuesto" && (
              <button
                type="button"
                className="btn btn-solid"
                onClick={() => {
                  trackAnswer("presupuesto", a);
                  go("uso");
                }}
              >
                Siguiente <span aria-hidden="true">→</span>
              </button>
            )}
            {(["altura", "detalles", "tubici", "terreno", "prioridades", "filtros"] as Step[]).includes(step) &&
              (nextOf(step) === null ? (
                <FinishButton pending={finding} disabled={step === "altura" && !a.altura} onClick={() => finish(a)} />
              ) : (
                <button
                  type="button"
                  className="btn btn-solid"
                  disabled={step === "altura" && !a.altura}
                  onClick={() => {
                    trackAnswer(step, a);
                    go(nextOf(step)!);
                  }}
                >
                  {step === "terreno" && !a.terreno ? "Saltar" : "Siguiente"} <span aria-hidden="true">→</span>
                </button>
              ))}
          </div>
        )}
        </>
        )}
      </div>
    </div>
  );
}

const STEP_TITLES: Record<Step, string> = {
  nivel: "Roodador", electrica: "Eléctrica", presupuesto: "Presupuesto", uso: "Uso", altura: "Altura", detalles: "Detalles",
  tubici: "Tu bici", terreno: "Terreno", prioridades: "Prioridades", filtros: "Imprescindibles",
};

/** Añade o quita un valor de una lista */
function toggle<T>(list: T[] | undefined, v: T): T[] {
  const l = list ?? [];
  return l.includes(v) ? l.filter((x) => x !== v) : [...l, v];
}

const pad = (n: number) => String(n).padStart(2, "0");

function StepLabel({ n, title, answer }: { n: number; title: string; answer: string | null }) {
  return (
    <>
      <span className="eyebrow num">{pad(n)}</span>
      <span>
        <span className="eyebrow block">{title}</span>
        {answer && <span className="block text-small">{answer}</span>}
      </span>
    </>
  );
}

function lastCount(funnel: Record<string, number>) {
  for (const k of ["preferencias", "altura", "uso", "presupuesto", "electrica", "total"]) if (k in funnel) return funnel[k];
  return null;
}

/** "Ver mis bicis": mientras se calculan los resultados dice que está buscando y no se puede pulsar dos veces. */
function FinishButton({ pending, disabled, onClick }: { pending: boolean; disabled?: boolean; onClick: () => void }) {
  return (
    <button type="button" className="btn btn-solid btn-lg" disabled={disabled || pending} aria-busy={pending} onClick={onClick}>
      {pending ? "Buscando tus bicis…" : <>Ver mis bicis <span aria-hidden="true">→</span></>}
    </button>
  );
}

function Question({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="grid gap-3 border-0 p-0 m-0 min-w-0">
      <legend className="p-0 mb-3">
        <h1 id="pregunta" tabIndex={-1} className="text-h1 uppercase">{title}</h1>
      </legend>
      {children}
    </fieldset>
  );
}

function Options({ children }: { children: React.ReactNode }) {
  return <div className="grid border-b border-border">{children}</div>;
}

/** Opción como fila de índice: número, título, explicación y cuántas bicis quedan. */
function Option({
  n, title, hint, count, selected, disabled, onClick,
}: { n: number; title: string; hint?: string; count?: number; selected: boolean; disabled?: boolean; onClick: () => void }) {
  const empty = count === 0;
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={empty || disabled}
      onClick={onClick}
      className="opcion group grid grid-cols-[auto_minmax(0,1fr)_auto] items-baseline gap-x-2 gap-y-0.5 text-left border-t border-border px-1 py-2 cursor-pointer hover:bg-white aria-pressed:text-on-choice disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent focus-inset"
    >
      <span className="eyebrow num">{pad(n)}</span>
      <span className="font-display text-h4 uppercase">{title}</span>
      <span className="eyebrow num text-right">
        {/* La marca de elegida no depende solo del color: el check se dibuja al elegir */}
        <CheckMark />{" "}
        {count === undefined ? "" : empty ? "Sin bicis" : `${count.toLocaleString("es-ES", { useGrouping: "always" })} bicis`}
      </span>
      {hint && <span className="col-start-2 col-span-2 text-small">{hint}</span>}
    </button>
  );
}

function BudgetInput({ value, desde, onChange }: { value: number; desde: number | null; onChange: (v: number) => void }) {
  const id = useId();
  return (
    <div className="grid gap-2">
      <div className="grid gap-1">
        <label htmlFor={id} className="eyebrow">Presupuesto máximo (€)</label>
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={BUDGET.min}
          max={BUDGET.max}
          step={BUDGET.step}
          value={value}
          aria-describedby={desde ? `${id}-hint` : undefined}
          onChange={(e) => onChange(Math.min(BUDGET.max, Math.max(BUDGET.min, Number(e.target.value) || BUDGET.min)))}
          className="input font-display text-display num max-w-50"
        />
        {desde && <p id={`${id}-hint`} className="text-small">Para lo que buscas, la más barata cuesta {eur(desde)}.</p>}
      </div>
      <input
        type="range"
        min={BUDGET.min}
        max={BUDGET.max}
        step={BUDGET.step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label="Presupuesto"
        aria-valuetext={eur(value)}
        className="w-full h-6 cursor-pointer accent-[var(--ds-accent)]"
      />
      <div className="flex justify-between eyebrow num" aria-hidden="true">
        <span>{eur(BUDGET.min)}</span>
        <span>{eur(BUDGET.max)}</span>
      </div>
    </div>
  );
}

function HeightInput({ value, onChange }: { value?: number; onChange: (v: number | undefined) => void }) {
  const id = useId();
  const [raw, setRaw] = useState(value ? String(value) : "");
  const [touched, setTouched] = useState(false);
  const n = Number(raw);
  // El error se enseña al salir del campo o con tres cifras ya escritas, no mientras escribes "1", "17"…
  const invalid = raw !== "" && (!Number.isInteger(n) || n < HEIGHT.min || n > HEIGHT.max) && (touched || raw.length >= 3);
  return (
    <div className="grid gap-1">
      <label htmlFor={id} className="eyebrow">Altura (cm)</label>
      <div className="flex items-baseline gap-2">
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={HEIGHT.min}
          max={HEIGHT.max}
          value={raw}
          placeholder="175"
          aria-invalid={invalid}
          aria-describedby={`${id}-hint`}
          onBlur={() => setTouched(true)}
          autoFocus
          onChange={(e) => {
            setRaw(e.target.value);
            const v = Number(e.target.value);
            onChange(Number.isInteger(v) && v >= HEIGHT.min && v <= HEIGHT.max ? v : undefined);
          }}
          className="input font-display text-display num max-w-30 placeholder:opacity-40"
        />
        <span className="eyebrow" aria-hidden="true">cm</span>
      </div>
      <p id={`${id}-hint`} className={`text-small ${invalid ? "font-bold" : ""}`} role={invalid ? "alert" : undefined}>
        {invalid ? `Escribe una altura entre ${HEIGHT.min} y ${HEIGHT.max} cm.` : "Con ella elegimos la talla de cada bici."}
      </p>
    </div>
  );
}

function InseamInput({ value, onChange }: { value?: number; onChange: (v: number | undefined) => void }) {
  const id = useId();
  const [raw, setRaw] = useState(value ? String(value) : "");
  const [touched, setTouched] = useState(false);
  const n = Number(raw);
  const invalid = raw !== "" && (!Number.isInteger(n) || n < INSEAM.min || n > INSEAM.max) && (touched || raw.length >= 3);
  return (
    <div className="grid gap-1 border-t border-border pt-2">
      <label htmlFor={id} className="eyebrow">Entrepierna (cm) · opcional</label>
      <div className="flex items-baseline gap-2">
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={INSEAM.min}
          max={INSEAM.max}
          value={raw}
          placeholder="80"
          aria-invalid={invalid}
          aria-describedby={`${id}-hint`}
          onBlur={() => setTouched(true)}
          onChange={(e) => {
            setRaw(e.target.value);
            const v = Number(e.target.value);
            onChange(Number.isInteger(v) && v >= INSEAM.min && v <= INSEAM.max ? v : undefined);
          }}
          className="input font-display text-h2 num max-w-20 placeholder:opacity-40"
        />
        <span className="eyebrow" aria-hidden="true">cm</span>
      </div>
      <p id={`${id}-hint`} className={`text-small ${invalid ? "font-bold" : ""}`} role={invalid ? "alert" : undefined}>
        {invalid
          ? `Escribe una entrepierna entre ${INSEAM.min} y ${INSEAM.max} cm, o déjala vacía.`
          : "Descalzo y de pie contra la pared, del suelo a la entrepierna. Con ella comprobamos que pasas por encima del tubo y afinamos si estás entre dos tallas."}
      </p>
    </div>
  );
}

/** Una pregunta dentro de otra (detalles y filtros): título pequeño y sus opciones */
function SubQuestion({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1">
      <p className="eyebrow">{title}</p>
      {hint && <p className="text-small">{hint}</p>}
      <Options>{children}</Options>
    </div>
  );
}

/** Buscador de su bici actual en el catálogo */
function CurrentBike({ uso, label, onPick }: { uso?: UseKey; label: string | null; onPick: (slug: string | null, label: string | null) => void }) {
  const id = useId();
  const [q, setQ] = useState("");
  const [found, setFound] = useState<{ slug: string; label: string }[] | null>(null);
  // Con menos de 2 letras no se busca ni se enseña nada
  const searching = q.trim().length >= 2;
  useEffect(() => {
    if (q.trim().length < 2) return;
    const ctrl = new AbortController();
    const p = new URLSearchParams({ q: q.trim() });
    if (uso) p.set("uso", uso);
    const timer = setTimeout(() => {
      fetch(`/api/bicis?${p}`, { signal: ctrl.signal })
        .then((r) => (r.ok ? r.json() : null))
        .then((d: { bicis: { slug: string; label: string }[] } | null) => setFound(d?.bicis ?? []))
        .catch(() => {});
    }, 250);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [q, uso]);

  if (label) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 border border-border bg-choice text-on-choice px-2 py-1">
        <p className="m-0">
          <span className="eyebrow block">Tu bici</span>
          <span className="font-display text-h4 uppercase">{label}</span>
        </p>
        <button type="button" className="btn" onClick={() => onPick(null, null)}>Quitar</button>
      </div>
    );
  }
  return (
    <div className="grid gap-1">
      <label htmlFor={id} className="eyebrow">Marca y modelo</label>
      <input
        id={id}
        type="search"
        value={q}
        placeholder="Por ejemplo: Tarmac SL7"
        autoComplete="off"
        onChange={(e) => setQ(e.target.value)}
        className="input font-display text-h3"
      />
      {searching && found !== null &&
        (found.length ? (
          <Options>
            {found.map((b, i) => (
              <Option key={b.slug} n={i + 1} selected={false} title={b.label} onClick={() => onPick(b.slug, b.label)} />
            ))}
          </Options>
        ) : (
          <p className="text-small">No la tenemos en el catálogo. Puedes seguir sin ella.</p>
        ))}
    </div>
  );
}

/** Experto: stack y reach de su bici actual (mm), para buscar una geometría parecida */
function GeometryInputs({ stack, reach, onChange }: { stack?: number; reach?: number; onChange: (stack?: number, reach?: number) => void }) {
  const id = useId();
  const [rs, setRs] = useState(stack ? String(stack) : "");
  const [rr, setRr] = useState(reach ? String(reach) : "");
  const valid = (v: string, r: { min: number; max: number }) => {
    const n = Number(v);
    return Number.isInteger(n) && n >= r.min && n <= r.max ? n : undefined;
  };
  const update = (s: string, r: string) => {
    const vs = valid(s, STACK);
    const vr = valid(r, REACH);
    // Solo cuenta si están los dos
    onChange(vs && vr ? vs : undefined, vs && vr ? vr : undefined);
  };
  return (
    <div className="grid gap-1 border-t border-border pt-2">
      <p className="eyebrow">Stack y reach de tu bici (mm) · opcional</p>
      <div className="flex flex-wrap gap-3">
        <label className="grid gap-0.5" htmlFor={`${id}-s`}>
          <span className="eyebrow">Stack</span>
          <input
            id={`${id}-s`}
            type="number"
            inputMode="numeric"
            min={STACK.min}
            max={STACK.max}
            value={rs}
            placeholder="560"
            onChange={(e) => {
              setRs(e.target.value);
              update(e.target.value, rr);
            }}
            className="input font-display text-h2 num max-w-30 placeholder:opacity-40"
          />
        </label>
        <label className="grid gap-0.5" htmlFor={`${id}-r`}>
          <span className="eyebrow">Reach</span>
          <input
            id={`${id}-r`}
            type="number"
            inputMode="numeric"
            min={REACH.min}
            max={REACH.max}
            value={rr}
            placeholder="390"
            onChange={(e) => {
              setRr(e.target.value);
              update(rs, e.target.value);
            }}
            className="input font-display text-h2 num max-w-30 placeholder:opacity-40"
          />
        </label>
      </div>
      <p className="text-small">
        Los publica la marca en la tabla de geometría de tu talla. Si los das, mandan sobre los de la bici que hayas elegido arriba
        (stack {STACK.min}–{STACK.max}, reach {REACH.min}–{REACH.max}).
      </p>
    </div>
  );
}

/** Marcas que no quiere ver: solo las que tienen bicis para lo que busca */
function BrandsOut({
  uso, electrica, presupuesto, value, onChange,
}: { uso?: UseKey; electrica?: ElectricKey; presupuesto?: number; value: string[]; onChange: (v: string[]) => void }) {
  const [brands, setBrands] = useState<{ slug: string; name: string; n: number }[] | null>(null);
  useEffect(() => {
    const ctrl = new AbortController();
    const p = new URLSearchParams({ marcas: "1" });
    if (uso) p.set("uso", uso);
    if (electrica) p.set("electrica", electrica);
    if (presupuesto) p.set("presupuesto", String(presupuesto));
    fetch(`/api/bicis?${p}`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { marcas: { slug: string; name: string; n: number }[] } | null) => setBrands(d?.marcas ?? []))
      .catch(() => {});
    return () => ctrl.abort();
  }, [uso, electrica, presupuesto]);
  if (!brands?.length) return null;
  return (
    <div className="grid gap-1">
      <p className="eyebrow">Marcas que no quieres ver</p>
      <div className="flex flex-wrap gap-1">
        {brands.map((b) => {
          const on = value.includes(b.slug);
          return (
            <button
              key={b.slug}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(toggle(value, b.slug))}
              className="btn min-h-6 px-2 aria-pressed:bg-accent aria-pressed:text-on-accent aria-pressed:line-through"
            >
              {b.name} <span className="num">{b.n}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
