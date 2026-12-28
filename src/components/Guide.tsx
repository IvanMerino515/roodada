"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useSyncExternalStore, useTransition } from "react";

import {
  answersToSearch, availablePriorities, BUDGET, CUESTAS, ELECTRIC, grupoFor, GRUPOS, gruposFor, GUARDAR, HEIGHT, IMPRESCINDIBLES, INSEAM, isDetailed, KM_DIA,
  LEVELS, MANDA, mandaFor, MAX_PRIORITIES, MI_PESO, platoFor, PLATOS, platosFor, PRIORITIES, REACH, SALIDA_KM, STACK, superior, TERRENOS, terrenoApplies, terrenosCompatibles, terrenosDe, terrenosFor, terrenoTitle,
  pulsarTerreno, pulsarUso, USES, usesFor, usoCiudad, usoLabel, usoMarcado,
  type Answers, type CuestasKey, type ElectricKey, type GrupoKey, type GuardarKey, type ImprescindibleKey, type KmDiaKey, type LevelKey,
  type PlatosKey, type PriorityKey, type TerrenoKey, type UseKey,
} from "@/lib/recommender/questions";
import { track } from "@/lib/actividad/cliente";
import { alturaTramo, presupuestoTramo, type Datos } from "@/lib/actividad/eventos";
import { GROUPSETS } from "@/lib/recommender/tiers";
import { Icon } from "../../design-system/react";
import { AnimatedCount, CheckMark, SearchFunnel } from "./GuideMotion";
import { startNavProgress } from "./NavProgress";

type Counts = {
  funnel: Record<string, number>;
  porUso: Record<UseKey, number>;
  porElectrica: Record<ElectricKey, number> | null;
  desde: number | null;
};

// Orden pedido: primero quién eres, luego eléctrica y presupuesto, y después para qué y tu talla.
// Después, para todos menos infantil, el terreno o tipo de uso (con km, cuestas y dónde la guarda en ciudad y paseo, y
// los km por salida si es eléctrica) y qué pesa más; avanzado y experto, además, su bici actual, prioridades e imprescindibles.
const STEPS = ["nivel", "electrica", "presupuesto", "uso", "altura", "terreno", "tubici", "prioridades", "manda", "filtros"] as const;
type Step = (typeof STEPS)[number];

const eur = (n: number) => new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 0, useGrouping: "always" }).format(n);

export function Guide() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("nivel");
  const [a, setA] = useState<Partial<Answers>>({ presupuesto: 2500, prioridades: [] });
  const [counts, setCounts] = useState<Counts | null>(null);
  // Nombre de su bici actual, para enseñarlo (en las respuestas solo va el slug)
  const [biciLabel, setBiciLabel] = useState<string | null>(null);
  // Qué texto de cada terreno se enseña: rota en cada vuelta a la guía (el número se guarda en este navegador)
  // Se lee solo en el navegador: en el servidor (la página se genera por adelantado) vale 0
  const vuelta = useSyncExternalStore(sinCambios, leerVuelta, () => 0);
  useEffect(() => {
    if (step !== "terreno") return;
    try {
      localStorage.setItem(VUELTA_KEY, String(vuelta + 1));
    } catch {
      // sin almacenamiento: se queda con el número al azar
    }
  }, [step, vuelta]);
  // Qué hay para lo que busca: marcas, y cuántas bicis caben en el presupuesto con cada imprescindible
  const marcado = Boolean(a.imprescindibles?.length || grupoFor(a).length || platoFor(a) || a.descartar?.length);
  const opciones = useOpciones(step === "filtros", a.uso, a.electrica, a.presupuesto, a.altura, a.grupo, a.imprescindibles, a.platos, a.descartar);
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
      : paso === "terreno"
        ? { terreno: v.terreno ?? null, terreno2: v.terreno2 ?? null, km: v.km ?? null, cuestas: v.cuestas ?? null, guardar: v.guardar ?? null, salida: v.salida ?? null }
      // De su bici solo si la ha dicho, nunca cuál
      : paso === "tubici" ? { bici: Boolean(v.bici), geometria: Boolean(v.stack && v.reach) }
      : paso === "filtros" ? { imprescindibles: v.imprescindibles ?? [], grupo: v.grupo ?? [], platos: v.platos ?? null, descartadas: v.descartar?.length ?? 0 }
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
    const grupo = grupoFor({ uso: a.uso, grupo: a.grupo });
    if (grupo.length) p.set("grupo", grupo.join(","));
    const platos = platoFor({ uso: a.uso, platos: a.platos });
    if (platos) p.set("platos", platos);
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
  }, [a.uso, a.electrica, a.presupuesto, a.altura, a.imprescindibles, a.grupo, a.platos, a.descartar, index]);

  const go = (next: Step) => {
    setDir(STEPS.indexOf(next) < index ? "atras" : "adelante");
    setStep(next);
    history.pushState(null, "", `?paso=${next}`);
  };
  // Su bici, las prioridades y los filtros solo se preguntan al avanzado y al experto, y nunca para una bici infantil.
  // El terreno, a todos menos en infantil; con km, cuestas y dónde la guarda en ciudad y paseo, y km por salida si es eléctrica.
  const detailed = a.nivel ? isDetailed(a.nivel) : false;
  const expert = a.nivel === "experto";
  const infantil = a.uso === "infantil";
  const askCiudad = usoCiudad(a.uso);
  const askSalida = a.electrica === "si" && !infantil;
  const skipped = (st: Step) =>
    ((st === "tubici" || st === "prioridades" || st === "filtros") && (!detailed || infantil)) ||
    (st === "terreno" && !terrenoApplies(a.uso)) ||
    (st === "manda" && infantil);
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
    if (!askCiudad) Object.assign(final, { km: undefined, cuestas: undefined, guardar: undefined });
    if (!askSalida) final.salida = undefined;
    if (skipped("tubici"))
      Object.assign(final, { bici: undefined, stack: undefined, reach: undefined, mibici: undefined, mipeso: undefined, migrupo: undefined, mielec: undefined });
    if (!expert && !final.mibici) Object.assign(final, { stack: undefined, reach: undefined });
    [final.terreno, final.terreno2] = terrenosDe(final);
    if (skipped("manda") || (final.manda && !mandaFor(final.nivel ?? "novato").includes(final.manda))) final.manda = undefined;
    final.grupo = grupoFor(final);
    final.platos = platoFor(final);
    if (skipped("filtros")) Object.assign(final, { imprescindibles: [], grupo: [], platos: undefined, descartar: [] });
    trackAnswer(step, final);
    track("guia_fin", {
      nivel: final.nivel ?? null,
      electrica: final.electrica ?? null,
      uso: final.uso ?? null,
      presupuesto: presupuestoTramo(final.presupuesto),
      altura: alturaTramo(final.altura),
      prioridades: final.prioridades ?? [],
      manda: final.manda ?? null,
    });
    startNavProgress();
    startFinding(() => router.push(`/guia/resultados?${answersToSearch(final as Answers)}`));
  };

  // Con un terreno marcado, con cuáles se puede juntar
  const [t1, t2] = terrenosDe(a);
  const conT1 = t1 && !t2 ? (Object.keys(terrenosFor(a.uso)) as TerrenoKey[]).filter((k) => terrenosCompatibles(t1, k)) : [];
  const pareja = conT1.length ? { t: t1, con: new Intl.ListFormat("es", { type: "disjunction" }).format(conT1.map((k) => `«${TERRENOS[k].label}»`)) } : null;

  const remaining = counts ? lastCount(counts.funnel) : null;
  const visible = STEPS.filter((st) => !skipped(st));
  const position = visible.indexOf(step);
  const answerOf = (st: Step): string | null => {
    if (st === "uso") return index > STEPS.indexOf("uso") && a.uso ? usoLabel(a.uso, a.nivel) : null;
    if (st === "electrica") return a.electrica ? ELECTRIC[a.electrica] : null;
    if (st === "presupuesto") return index > STEPS.indexOf("presupuesto") && a.presupuesto ? eur(a.presupuesto) : null;
    if (st === "altura")
      return index > STEPS.indexOf("altura") && a.altura ? `${a.altura} cm${a.entrepierna ? ` · entrepierna ${a.entrepierna} cm` : ""}` : null;
    if (st === "nivel") return a.nivel ? LEVELS[a.nivel].label : null;
    if (st === "terreno") {
      const bits = [
        terrenosDe(a).map((t) => TERRENOS[t].label).join(" + "),
        a.km ? KM_DIA[a.km].label : null,
        a.cuestas ? CUESTAS[a.cuestas] : null,
        a.guardar ? GUARDAR[a.guardar].label : null,
        a.salida ? `${a.salida} km por salida` : null,
      ].filter(Boolean);
      return index > STEPS.indexOf("terreno") && bits.length ? bits.join(" · ") : null;
    }
    if (st === "tubici")
      return index > STEPS.indexOf("tubici") ? (biciLabel ?? a.mibici ?? (a.stack && a.reach ? `Stack ${a.stack} / reach ${a.reach}` : "Sin indicar")) : null;
    if (st === "filtros") {
      const bits: string[] = [...(a.imprescindibles ?? []).map((k) => IMPRESCINDIBLES[k]), ...grupoFor(a).map((k) => GRUPOS[k].label)];
      if (platoFor(a)) bits.push(`Platos: ${PLATOS[platoFor(a)!].label}`);
      if (a.descartar?.length) bits.push(`${a.descartar.length} marcas fuera`);
      return bits.length ? bits.join(", ") : null;
    }
    if (st === "manda") return a.manda ? MANDA[a.manda].label : null;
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
                        ? { nivel: k, uso: a.uso && usesFor(k).some((u) => usoMarcado(a.uso, u)) ? a.uso : undefined }
                        : { nivel: k, uso: a.uso && usesFor(k).some((u) => usoMarcado(a.uso, u)) ? a.uso : undefined, prioridades: [], entrepierna: undefined },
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
              puede pasarse hasta un 10 % (500 € como mucho) y va marcada; si solo encajan una o dos, hasta un 15 %.
            </p>
          </Question>
        )}

        {step === "uso" && (
          <Question title="¿Para qué la quieres?">
            <p className="text-small">
              Elige una, o dos si van juntas: {a.nivel && isDetailed(a.nivel) ? "las dos de carretera, las dos de montaña, o ciudad y paseos" : "ciudad y paseos"}.
            </p>
            <Options>
              {usesFor(a.nivel ?? "novato").map((k, i) => (
                <Option
                  key={k}
                  n={i + 1}
                  selected={usoMarcado(a.uso, k)}
                  title={USES[k].label}
                  hint={USES[k].hint}
                  count={counts?.porUso[k]}
                  onClick={() => setA((p) => ({ ...p, uso: pulsarUso(p.uso, k) }))}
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

        {step === "manda" && (
          <Question title="¿Qué pesa más para ti?">
            <p className="text-small">Con esto ordenamos las bicis que encajan. Si no lo tienes claro, sigue: contará todo por igual.</p>
            <Options>
              {mandaFor(a.nivel ?? "novato").map((k, i) => (
                <Option
                  key={k}
                  n={i + 1}
                  selected={a.manda === k}
                  title={MANDA[k].label}
                  hint={MANDA[k].hint}
                  onClick={() => setA((p) => ({ ...p, manda: p.manda === k ? undefined : k }))}
                />
              ))}
            </Options>
          </Question>
        )}

        {step === "tubici" && (
          <Question title="¿Qué bici tienes ahora?">
            <p className="eyebrow w-fit bg-accent text-on-accent px-1 py-0.5">Opcional · puedes saltar este paso</p>
            <p className="text-small">
              Si nos la dices, te contamos qué ganas y qué pierdes frente a ella (peso, grupo, cambio) y buscamos una geometría
              parecida. Si no está en nuestro catálogo, escríbela tú.
            </p>
            <CurrentBike
              uso={a.uso}
              label={biciLabel}
              manual={{ nombre: a.mibici, peso: a.mipeso, grupo: a.migrupo, electronico: a.mielec === "si" }}
              onPick={(slug, label) => {
                setA((p) => ({ ...p, bici: slug ?? undefined, mibici: undefined, mipeso: undefined, migrupo: undefined, mielec: undefined }));
                setBiciLabel(label);
              }}
              onManual={(m) =>
                setA((p) => ({
                  ...p,
                  bici: undefined,
                  mibici: m.nombre || undefined,
                  mipeso: m.peso,
                  migrupo: m.grupo || undefined,
                  mielec: m.electronico ? "si" : undefined,
                }))
              }
            />
            {(expert || a.mibici) && (
              <GeometryInputs
                stack={a.stack}
                reach={a.reach}
                onChange={(stack, reach) => setA((p) => ({ ...p, stack, reach }))}
              />
            )}
          </Question>
        )}

        {step === "terreno" && (
          <Question title={terrenoTitle(a.uso)}>
            <p className="text-small">Elige una, o dos si van juntas.{pareja && ` Con «${TERRENOS[pareja.t].label}» puedes sumar ${pareja.con}.`}</p>
            <Options>
              {(Object.entries(terrenosFor(a.uso)) as [TerrenoKey, (typeof TERRENOS)[TerrenoKey]][]).map(([k, t], i) => (
                <TerrainOption
                  key={k}
                  n={i + 1}
                  selected={terrenosDe(a).includes(k)}
                  title={t.label}
                  hint={t.hint}
                  info={t.info[(vuelta + i) % t.info.length]}
                  onClick={() => setA((p) => ({ ...p, ...pulsarTerreno(terrenosDe(p), k) }))}
                />
              ))}
            </Options>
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

        {step === "filtros" && (
          <Question title="¿Algo imprescindible o que descartes?">
            <p className="text-small">Opcional. Lo que marques como imprescindible es obligatorio: las bicis que no lo tengan no salen.</p>
            <div className="border-b border-border">
            <Desplegable title="Equipamiento" elegido={(a.imprescindibles ?? []).map((k) => IMPRESCINDIBLES[k])}>
              {(Object.keys(IMPRESCINDIBLES) as ImprescindibleKey[]).map((k, i) => {
                const on = a.imprescindibles?.includes(k) ?? false;
                const d = opciones?.imprescindibles[k];
                return (
                  <Option
                    key={k}
                    n={i + 1}
                    selected={on}
                    title={IMPRESCINDIBLES[k]}
                    count={on && d?.n === 0 ? undefined : d?.n}
                    hint={d && d.n === 0 ? sinDisponibles(IMPRESCINDIBLES[k].toLowerCase(), a.presupuesto, d.desde, marcado) : undefined}
                    onClick={() => setA((p) => ({ ...p, imprescindibles: toggle(p.imprescindibles, k) }))}
                  />
                );
              })}
            </Desplegable>
            <Desplegable
              title={gruposFor(a.uso).includes("shimano") ? "Marca del grupo" : "Grupo"}
              hint={gruposFor(a.uso).includes("shimano") ? undefined : "Te enseñamos ese o uno superior de su marca, si entra en tu presupuesto."}
              elegido={grupoFor(a).map((k) => `${GRUPOS[k].label}${superior(k) ? " o superior" : ""}`)}
            >
              {gruposFor(a.uso).map((k, i) => {
                const d = opciones?.grupos[k];
                const on = a.grupo?.includes(k) ?? false;
                return (
                  <Option
                    key={k}
                    n={i + 1}
                    selected={on}
                    title={GRUPOS[k].label}
                    count={on && d?.n === 0 ? undefined : d?.n}
                    hint={d && d.n === 0 ? sinDisponibles(`grupo ${GRUPOS[k].label}`, a.presupuesto, d.desde, marcado) : undefined}
                    onClick={() => setA((p) => ({ ...p, grupo: toggle(p.grupo, k) }))}
                  />
                );
              })}
            </Desplegable>
            {platosFor(a.uso).length > 0 && (
              <Desplegable title="Platos" hint="Elige una medida. Las marcas que no la publican no salen." elegido={platoFor(a) ? [PLATOS[platoFor(a)!].label] : []}>
                {platosFor(a.uso).map((k, i) => {
                  const d = opciones?.platos[k];
                  const on = a.platos === k;
                  return (
                    <Option
                      key={k}
                      n={i + 1}
                      selected={on}
                      title={PLATOS[k].label}
                      count={on && d?.n === 0 ? undefined : d?.n}
                      hint={d && d.n === 0 ? sinDisponibles(`platos ${PLATOS[k].label.toLowerCase()}`, a.presupuesto, d.desde, marcado) : PLATOS[k].hint}
                      onClick={() => setA((p) => ({ ...p, platos: p.platos === k ? undefined : k }))}
                    />
                  );
                })}
              </Desplegable>
            )}
            {opciones?.marcas.length ? (
              <Desplegable title="Marcas que no quieres ver" vacio="Ninguna" elegido={opciones.marcas.filter((m) => a.descartar?.includes(m.slug)).map((m) => m.name)}>
                <BrandsOut brands={opciones.marcas} value={a.descartar ?? []} onChange={(descartar) => setA((p) => ({ ...p, descartar }))} />
              </Desplegable>
            ) : null}
            </div>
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
            {step === "uso" && (
              <button
                type="button"
                className="btn btn-solid"
                disabled={!a.uso}
                onClick={() => {
                  trackAnswer("uso", a);
                  go("altura");
                }}
              >
                Siguiente <span aria-hidden="true">→</span>
              </button>
            )}
            {(["altura", "tubici", "terreno", "prioridades", "manda", "filtros"] as Step[]).includes(step) &&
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
                  {(step === "terreno" && !a.terreno && !a.km && !a.cuestas && !a.guardar && !a.salida) || (step === "manda" && !a.manda) || (step === "tubici" && !a.bici && !a.mibici && !(a.stack && a.reach)) ? "Saltar" : "Siguiente"}{" "}
                  <span aria-hidden="true">→</span>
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
  nivel: "Roodador", electrica: "Eléctrica", presupuesto: "Presupuesto", uso: "Uso", altura: "Altura", terreno: "Terreno",
  tubici: "Tu bici", prioridades: "Prioridades", manda: "Qué pesa más", filtros: "Imprescindibles",
};

/** Añade o quita un valor de una lista */
function toggle<T>(list: T[] | undefined, v: T): T[] {
  const l = list ?? [];
  return l.includes(v) ? l.filter((x) => x !== v) : [...l, v];
}

const pad = (n: number) => String(n).padStart(2, "0");

const VUELTA_KEY = "roodada_guia_vuelta";
/** El número de vuelta no cambia mientras la guía está abierta: no hay nada a lo que suscribirse */
const sinCambios = () => () => {};
// Se calcula una vez por visita: useSyncExternalStore necesita el mismo valor en cada lectura
let vueltaLeida: number | null = null;
/** Número de vuelta a la guía en este navegador; la primera vez, al azar. Solo en el navegador */
function leerVuelta(): number {
  if (vueltaLeida !== null) return vueltaLeida;
  try {
    const v = Number(localStorage.getItem(VUELTA_KEY));
    if (Number.isInteger(v) && v > 0) return (vueltaLeida = v);
  } catch {
    // sin almacenamiento (ventana privada): al azar
  }
  return (vueltaLeida = Math.floor(Math.random() * 3));
}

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
      className={`w-full opcion group grid grid-cols-[auto_minmax(0,1fr)_auto] items-baseline gap-x-2 gap-y-0.5 text-left border-t border-border px-1 py-2 cursor-pointer hover:bg-white aria-pressed:text-on-choice disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent focus-inset`}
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

/** Una pregunta dentro de otra (terreno y filtros): título pequeño y sus opciones */
function SubQuestion({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1">
      <p className="eyebrow">{title}</p>
      {hint && <p className="text-small">{hint}</p>}
      <Options>{children}</Options>
    </div>
  );
}

/** Sección plegada del paso de imprescindibles: título grande y, sin abrirla, lo que llevas elegido */
function Desplegable({ title, hint, elegido, vacio = "Cualquiera", children }: { title: string; hint?: string; elegido: string[]; vacio?: string; children: React.ReactNode }) {
  return (
    <details className="group/sec border-t border-border">
      <summary className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-0.5 list-none [&::-webkit-details-marker]:hidden px-1 py-2 min-h-8 cursor-pointer hover:bg-white focus-inset">
        <h2 className="text-h3 uppercase">{title}</h2>
        <Icon name="chevron-down" size={24} className="transition-transform duration-200 ease-ds group-open/sec:rotate-180 motion-reduce:transition-none" />
        <span className="col-span-2 text-small">
          {elegido.length ? <span className="bg-choice text-on-choice font-semibold px-1 py-0.5 box-decoration-clone">{elegido.join(", ")}</span> : vacio}
        </span>
      </summary>
      {hint && <p className="text-small px-1 pb-1">{hint}</p>}
      <div className="grid pb-2">{children}</div>
    </details>
  );
}

type Manual = { nombre?: string; peso?: number; grupo?: string; electronico: boolean };

/** Su bici actual: buscador en el catálogo y, si no está, la escribe él (nombre, peso, grupo y cambio) */
function CurrentBike({
  uso, label, manual, onPick, onManual,
}: {
  uso?: UseKey;
  label: string | null;
  manual: Manual;
  onPick: (slug: string | null, label: string | null) => void;
  onManual: (m: Manual) => void;
}) {
  const id = useId();
  const [q, setQ] = useState("");
  const [found, setFound] = useState<{ slug: string; label: string }[] | null>(null);
  const [writing, setWriting] = useState(Boolean(manual.nombre));
  // Pasa a escribirla a mano, con lo que ya había buscado como nombre
  const startWriting = (nombre: string) => {
    if (nombre && !manual.nombre) onManual({ ...manual, nombre });
    setWriting(true);
  };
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

  if (writing) {
    const cancel = () => {
      setWriting(false);
      onManual({ electronico: false });
    };
    return <ManualBike value={manual} onChange={onManual} onCancel={cancel} />;
  }

  return (
    <div className="grid gap-1">
      <label htmlFor={id} className="eyebrow">Opción 1 · Búscala en nuestro catálogo (marca y modelo)</label>
      <input
        id={id}
        type="search"
        value={q}
        placeholder="Por ejemplo: Tarmac SL7"
        autoComplete="off"
        onChange={(e) => setQ(e.target.value)}
        className="input font-display text-h3"
      />
      {searching && found !== null && found.length > 0 && (
        <Options>
          {found.map((b, i) => (
            <Option key={b.slug} n={i + 1} selected={false} title={b.label} onClick={() => onPick(b.slug, b.label)} />
          ))}
        </Options>
      )}
      {searching && found !== null && !found.length && (
        <div role="status" className="border border-border bg-surface p-2 grid gap-1">
          <p className="m-0 font-display text-h4 uppercase">«{q.trim()}» no está en nuestro catálogo</p>
          <p className="m-0 text-small">Para compararla con las que te recomendemos, introdúcela a mano en la opción 2.</p>
          <button type="button" className="btn btn-solid w-fit" onClick={() => startWriting(q.trim())}>
            Introducir mi bici a mano <span aria-hidden="true">→</span>
          </button>
        </div>
      )}
      <div className="grid gap-1 border-t border-border pt-2 mt-1">
        <p className="eyebrow m-0">Opción 2 · ¿No está en el catálogo?</p>
        <button type="button" className="btn w-fit" onClick={() => startWriting(q.trim())}>
          Escribir mi bici a mano
        </button>
      </div>
    </div>
  );
}

/** Su bici escrita a mano: nombre, peso y grupo (de la lista que reconocemos), y si el cambio es electrónico */
function ManualBike({ value, onChange, onCancel }: { value: Manual; onChange: (m: Manual) => void; onCancel: () => void }) {
  const id = useId();
  const [peso, setPeso] = useState(value.peso ? String(value.peso).replace(".", ",") : "");
  return (
    <div className="grid gap-2 border border-border p-2">
      <p className="eyebrow m-0">Opción 2 · Tu bici, escrita por ti (no está en nuestro catálogo)</p>
      <div className="grid gap-0.5">
        <label htmlFor={`${id}-n`} className="eyebrow">Marca y modelo</label>
        <input
          id={`${id}-n`}
          type="text"
          maxLength={60}
          value={value.nombre ?? ""}
          placeholder="Por ejemplo: Orbea Orca 2015"
          onChange={(e) => onChange({ ...value, nombre: e.target.value })}
          className="input font-display text-h3"
        />
      </div>
      <div className="flex flex-wrap gap-3">
        <div className="grid gap-0.5">
          <label htmlFor={`${id}-p`} className="eyebrow">Peso (kg) · opcional</label>
          <input
            id={`${id}-p`}
            type="text"
            inputMode="decimal"
            value={peso}
            placeholder="8,5"
            onChange={(e) => {
              setPeso(e.target.value);
              const n = Number(e.target.value.replace(",", "."));
              onChange({ ...value, peso: n >= MI_PESO.min && n <= MI_PESO.max ? n : undefined });
            }}
            className="input font-display text-h3 num max-w-30 placeholder:opacity-40"
          />
        </div>
        <div className="grid gap-0.5">
          <label htmlFor={`${id}-g`} className="eyebrow">Grupo · opcional</label>
          <select
            id={`${id}-g`}
            value={value.grupo ?? ""}
            onChange={(e) => onChange({ ...value, grupo: e.target.value || undefined })}
            className="input min-h-6"
          >
            <option value="">No lo sé</option>
            {GROUPSETS.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
        </div>
      </div>
      <label className="flex items-center gap-1 text-small cursor-pointer">
        <input type="checkbox" checked={value.electronico} onChange={(e) => onChange({ ...value, electronico: e.target.checked })} />
        Lleva cambio electrónico (Di2, AXS, EPS…)
      </label>
      <button type="button" className="link text-small w-fit cursor-pointer" onClick={onCancel}>
        Volver a buscar en el catálogo
      </button>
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

type Disp = { n: number; desde: number | null };
type Opciones = {
  marcas: { slug: string; name: string; n: number }[];
  imprescindibles: Record<ImprescindibleKey, Disp>;
  grupos: Partial<Record<GrupoKey, Disp>>;
  platos: Partial<Record<PlatosKey, Disp>>;
};

/** Marcas y disponibilidad de cada imprescindible para lo que busca (solo se pide en el paso de filtros) */
function useOpciones(active: boolean, uso?: UseKey, electrica?: ElectricKey, presupuesto?: number, altura?: number, grupo?: GrupoKey[], imprescindibles?: ImprescindibleKey[], platos?: PlatosKey, descartar?: string[]): Opciones | null {
  const [data, setData] = useState<Opciones | null>(null);
  useEffect(() => {
    if (!active) return;
    const ctrl = new AbortController();
    const p = new URLSearchParams({ marcas: "1" });
    if (uso) p.set("uso", uso);
    if (electrica) p.set("electrica", electrica);
    if (presupuesto) p.set("presupuesto", String(presupuesto));
    if (altura) p.set("altura", String(altura));
    const grupos = grupoFor({ uso, grupo });
    if (grupos.length) p.set("grupo", grupos.join(","));
    if (imprescindibles?.length) p.set("imprescindibles", imprescindibles.join(","));
    const plato = platoFor({ uso, platos });
    if (plato) p.set("platos", plato);
    if (descartar?.length) p.set("descartar", descartar.join(","));
    fetch(`/api/bicis?${p}`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: Opciones | null) => d && setData(d))
      .catch(() => {});
    return () => ctrl.abort();
  }, [active, uso, electrica, presupuesto, altura, grupo, imprescindibles, platos, descartar]);
  return data;
}

/** «Con 2.500 € el potenciómetro se queda fuera: la primera que lo lleva cuesta 3.000 €» */
function sinDisponibles(que: string, presupuesto: number | undefined, desde: number | null, marcado: boolean) {
  const busca = marcado ? "y lo demás que has marcado" : "para lo que buscas";
  if (desde === null) return `No tenemos ninguna con ${que} ${busca}.`;
  return `Con ${presupuesto ? eur(presupuesto) : "tu presupuesto"} se queda fuera: la primera con ${que} ${busca} cuesta ${eur(desde)}.`;
}

/** Marcas que no quiere ver: solo las que tienen bicis para lo que busca */
function BrandsOut({ brands, value, onChange }: { brands: Opciones["marcas"]; value: string[]; onChange: (v: string[]) => void }) {
  return (
      <div className="flex flex-wrap gap-1 border-t border-border py-2">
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
  );
}

/**
 * Opción de terreno: la misma fila que las demás, con un ⓘ pegado al título que despliega qué bicis le recomendaremos.
 * El ⓘ no puede ir dentro del botón (no se anidan botones), así que va en una capa encima con la misma rejilla: el
 * texto de esa capa es invisible y solo ocupa sitio, para que el ⓘ caiga justo detrás del título. La capa deja pasar
 * los clics al botón salvo en el ⓘ.
 */
function TerrainOption({
  n, title, hint, info, selected, onClick,
}: { n: number; title: string; hint: string; info: string; selected: boolean; onClick: () => void }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="relative">
      <Option n={n} selected={selected} title={title} hint={hint} onClick={onClick} />
      <div className="pointer-events-none absolute inset-0 grid grid-cols-[auto_minmax(0,1fr)_auto] items-baseline gap-x-2 gap-y-0.5 border-t border-transparent px-1 py-2">
        <span className="eyebrow num invisible" aria-hidden="true">{pad(n)}</span>
        <span className="font-display text-h4 uppercase">
          <span className="invisible" aria-hidden="true">{title}</span>{" "}
          <button
            type="button"
            aria-expanded={open}
            aria-controls={id}
            aria-label={`Qué bicis te recomendaremos con «${title}»`}
            onClick={() => setOpen((o) => !o)}
            className="pointer-events-auto inline-flex items-center justify-center size-3 align-middle rounded-full border border-border bg-white text-small font-semibold normal-case leading-none cursor-pointer hover:bg-surface aria-expanded:bg-accent aria-expanded:text-on-accent"
          >
            i
          </button>
        </span>
        <span className="eyebrow num invisible" aria-hidden="true">
          <CheckMark />
        </span>
      </div>
      {open && (
        <p id={id} className="text-small m-0 mx-1 mb-2 border-l-2 border-border pl-1">
          {info}
        </p>
      )}
    </div>
  );
}
