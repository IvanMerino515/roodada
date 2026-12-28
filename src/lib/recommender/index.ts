// recommend(): filtros duros → puntuación → una versión por modelo → papeles (de 3 a 5 bicis) → a favor y en contra.
import type { Bike } from "../catalog/types";
import { explainAll, type Explanation } from "./explain";
import { faltaDe, filterCandidates, funnelCounts } from "./filters";
import { effectivePriorities, scoreCandidates, type Scored } from "./score";
import { mineFrom } from "./mine";
import { BUDGET, type Answers } from "./questions";
import { nivelFor, requisitoFor, weightIsEstimated, weightOf } from "./requisitos";
import { CASI, MAX_PER_MODEL, RESULTS, ROLES } from "./weights";

/** El papel de cada bici en los resultados: por qué está en la lista */
export type RoleKey = "encaja" | "estira" | "comoda" | "deportiva" | "ahorro" | "otra" | "casi";

export const ROLE_LABELS: Record<RoleKey, string> = {
  encaja: "La que más encaja",
  estira: "Si estiras un poco",
  comoda: "La más cómoda",
  deportiva: "La más deportiva",
  ahorro: "La que te ahorra dinero",
  otra: "También encaja",
  casi: "Te encajaría si…",
};

export type Recommendation = Scored & Explanation & { role: RoleKey };

/**
 * Lo que define su respuesta (plegable, de carga, el recorrido de su tipo de montaña…). `nivel` = lo que se ha
 * exigido al final (null = ninguna lo cumple). Si ninguna lo cumple, `aviso` dice desde cuánto hay y, si la quería
 * eléctrica, cuántas sin motor sí lo cumplen en su presupuesto.
 */
export type RequisitoInfo = {
  label: string;
  nivel: string | null;
  /** Se ha aflojado (p. ej., no había 3 plegables y entran también bicis de 13 kg o menos) */
  relajado: boolean;
  cumplen: number;
  aviso: {
    desde: { name: string; priceCents: number; peso: string | null } | null;
    sinMotor: { n: number; name: string; priceCents: number } | null;
  } | null;
};

export type RecommendResult = {
  results: Recommendation[];
  requisito: RequisitoInfo | null;
  /** Bicis que encajan y caben en el presupuesto, antes de limitar por modelo */
  matched: number;
  /** Las demás que encajan y caben en el presupuesto, de más a menos encaje: «Ver las otras N» al final de los resultados */
  resto: Scored[];
  funnel: Record<string, number>;
};

const byScore = (x: Scored, y: Scored) => y.score - x.score || x.bike.priceCents - y.bike.priceCents;

/** Orden de «Las otras N que te encajan» */
export const ORDEN_RESTO = {
  encaje: "Más encaje contigo",
  calidad: "Mejor calidad-precio",
  "precio-asc": "Precio: de menor a mayor",
  "precio-desc": "Precio: de mayor a menor",
} as const;
export type OrdenResto = keyof typeof ORDEN_RESTO;

/** Filtra por marca y ordena; `resto` ya llega por encaje, que desempata */
export function ordenarResto(resto: Scored[], orden: OrdenResto, marca?: string): Scored[] {
  const list = marca ? resto.filter((r) => r.bike.brand === marca) : [...resto];
  if (orden === "calidad") return list.sort((x, y) => y.bike.quality.total - x.bike.quality.total);
  if (orden === "encaje") return list;
  return list.sort((x, y) => (x.bike.priceCents - y.bike.priceCents) * (orden === "precio-asc" ? 1 : -1));
}

/** Lo que gana una bici de «Si estiras un poco» frente a la n.º 1. Vacío = no merece la pena estirar. */
export function stretchGains(r: Scored, top: Scored, a: Answers): string[] {
  const gains: string[] = [];
  const b = r.bike;
  const t = top.bike;
  if (b.tier !== null && t.tier !== null && b.tier > t.tier) gains.push("gama");
  if (b.specs.shifting === "electronico" && t.specs.shifting === "mecanico") gains.push("electronico");
  if (b.specs.powerMeter && !t.specs.powerMeter && b.category !== "bici-urbana" && b.category !== "bici-infantil") gains.push("potencia");
  const asked = effectivePriorities(a);
  const bw = weightOf(b);
  const tw = weightOf(t);
  if (asked.has("ligereza") && bw !== null && tw !== null && tw - bw >= ROLES.lighterG) gains.push("peso");
  if (asked.has("autonomia") && b.specs.batteryWh !== null && t.specs.batteryWh !== null && b.specs.batteryWh - t.specs.batteryWh >= ROLES.batteryWh) gains.push("bateria");
  return gains;
}

/**
 * Elige las bicis y su papel. Todas caben en el presupuesto menos «Si estiras un poco».
 * `limit` por encima de RESULTS.max desactiva los papeles y el recorte: devuelve todas por puntuación (pruebas).
 */
export function recommend(bikes: Bike[], answers: Answers, limit: number = RESULTS.max): RecommendResult {
  const mine = mineFrom(bikes, answers);
  const scored = scoreCandidates(filterCandidates(bikes, answers, mine.modelId ?? undefined), answers, mine.ref).sort(byScore);
  const funnel = funnelCounts(bikes, answers);

  // Lo que define su respuesta: si alguna del presupuesto lo cumple, solo entran esas
  const req = requisitoFor(answers);
  const nivel = req ? nivelFor(req, scored.filter((r) => !r.overBudget).map((r) => r.bike)) : null;
  const meets = (r: Scored) => !req || !nivel || nivel.test(r.bike);
  const inBudget = scored.filter((r) => !r.overBudget && meets(r));
  let requisito: RequisitoInfo | null = null;
  if (req) {
    requisito = {
      label: req.label,
      nivel: nivel?.label ?? null,
      relajado: nivel ? req.niveles.indexOf(nivel) > 0 : false,
      cumplen: nivel ? inBudget.length : 0,
      aviso: null,
    };
    if (!nivel) {
      // Ninguna lo cumple: desde cuánto hay (de su talla) y, si la quería eléctrica, cuántas sin motor sí
      const test = req.niveles.at(-1)!.test;
      const any = filterCandidates(bikes, { ...answers, presupuesto: BUDGET.max }, mine.modelId ?? undefined)
        .filter((c) => test(c.bike))
        .sort((x, y) => x.bike.priceCents - y.bike.priceCents)[0];
      const sinMotor =
        answers.electrica === "si"
          ? filterCandidates(bikes, { ...answers, electrica: "no" }, mine.modelId ?? undefined)
              .filter((c) => !c.overBudget && test(c.bike))
              .sort((x, y) => x.bike.priceCents - y.bike.priceCents)
          : [];
      const peso = (b: Bike) => {
        const g = weightOf(b);
        return g === null ? null : `${(g / 1000).toLocaleString("es-ES", { maximumFractionDigits: 1 })} kg${weightIsEstimated(b) ? " (estimado)" : ""}`;
      };
      requisito.aviso = {
        desde: any ? { name: `${any.bike.brand} ${any.bike.name}`, priceCents: any.bike.priceCents, peso: peso(any.bike) } : null,
        sinMotor: sinMotor.length ? { n: sinMotor.length, name: `${sinMotor[0].bike.brand} ${sinMotor[0].bike.name}`, priceCents: sinMotor[0].bike.priceCents } : null,
      };
    }
  }

  // Una versión por modelo: la mejor puntuada
  const perModel = new Map<number, number>();
  const firstOfModel = (list: Scored[]) =>
    list.filter((r) => {
      const n = perModel.get(r.bike.modelId) ?? 0;
      if (n >= MAX_PER_MODEL) return false;
      perModel.set(r.bike.modelId, n + 1);
      return true;
    });

  if (limit > RESULTS.max) {
    const all = firstOfModel(scored.filter(meets)).slice(0, limit);
    const roles = all.map((_, i): RoleKey => (i === 0 ? "encaja" : "otra"));
    return { results: explainAll(all, roles, answers, mine), requisito, matched: inBudget.length, resto: [], funnel };
  }

  const pool = firstOfModel(inBudget);
  const overPool = scored.filter((r) => r.overBudget && meets(r) && !pool.some((p) => p.bike.modelId === r.bike.modelId));
  const picks: { r: Scored; role: RoleKey }[] = [];
  const taken = (r: Scored) => picks.some((p) => p.r.bike.modelId === r.bike.modelId);
  const top = pool[0];

  /**
   * Con una o dos bicis (o ninguna) se completa la lista (Edgar, 26-12-2026): la más barata de las que cumplen todo pero
   * se pasan hasta un 15 %, y las del presupuesto que incumplen lo mínimo de sus imprescindibles («Te encajaría si…»).
   */
  const completar = () => {
    if (!picks.some((p) => p.role === "estira")) {
      const limite = answers.presupuesto * (1 + BUDGET.pocasPct);
      const over = scoreCandidates(filterCandidates(bikes, answers, mine.modelId ?? undefined, limite), answers, mine.ref)
        .filter((r) => r.overBudget && meets(r) && !taken(r))
        .sort((x, y) => x.bike.priceCents - y.bike.priceCents)[0];
      if (over) picks.push({ r: over, role: "estira" });
    }
    const sinPedir = { ...answers, imprescindibles: [], grupo: [], platos: undefined };
    const casi = scoreCandidates(filterCandidates(bikes, sinPedir, mine.modelId ?? undefined), answers, mine.ref)
      .map((r) => ({ ...r, falta: faltaDe(r.bike, answers) }))
      .filter((r) => !r.overBudget && r.falta.length > 0 && meets(r))
      .sort((x, y) => x.falta.length - y.falta.length || byScore(x, y));
    let n = 0;
    for (const r of casi) {
      if (picks.length >= CASI.total || n >= CASI.max) break;
      if (taken(r)) continue;
      picks.push({ r, role: "casi" });
      n++;
    }
  };
  const resultado = (): RecommendResult => ({
    results: explainAll(picks.map((p) => p.r), picks.map((p) => p.role), answers, mine),
    requisito,
    matched: inBudget.length,
    resto: inBudget.filter((r) => !picks.some((p) => p.r.bike.id === r.bike.id)),
    funnel,
  });

  if (!top) {
    // Nada cabe en el presupuesto: lo que se pasa un poco, si lo hay, y lo que casi cumple
    for (const r of firstOfModel(overPool).slice(0, RESULTS.min)) picks.push({ r, role: "estira" });
    completar();
    return resultado();
  }
  picks.push({ r: top, role: "encaja" });
  const close = (r: Scored) => r.score >= top.score - ROLES.gap;

  // Si estiras un poco: la mejor de las que se pasan, solo si gana algo claro
  const stretch = overPool.find((r) => close(r) && stretchGains(r, top, answers).length > 0);
  if (stretch) picks.push({ r: stretch, role: "estira" });

  // La más cómoda (o la más deportiva si pidió comodidad): postura claramente distinta de la n.º 1
  // Si la comodidad le viene dada por su nivel (novato y curioso) y no la ha pedido, no se le ofrece la más deportiva
  const comfortImplicit = effectivePriorities(answers).has("comodidad") && !answers.prioridades.includes("comodidad");
  const wantsComfort = answers.prioridades.includes("comodidad");
  const postureRole: RoleKey = wantsComfort ? "deportiva" : "comoda";
  if (top.uprightPct !== null && !comfortImplicit) {
    const t = top.uprightPct;
    const posture = pool.find(
      (r) => !taken(r) && close(r) && r.uprightPct !== null && (wantsComfort ? t - r.uprightPct : r.uprightPct - t) >= ROLES.posture,
    );
    if (posture) picks.push({ r: posture, role: postureRole });
  }

  // La que te ahorra dinero: bastante más barata que la n.º 1 y aún cerca en puntuación
  const cheap = pool
    .filter((r) => !taken(r) && close(r) && r.bike.priceCents <= top.bike.priceCents * ROLES.cheaper)
    .sort(byScore)[0];
  if (cheap) picks.push({ r: cheap, role: "ahorro" });

  // Hasta 3 como mínimo; más allá, solo las que de verdad compiten con la primera
  for (const r of pool) {
    if (picks.length >= RESULTS.max) break;
    if (taken(r)) continue;
    if (picks.length >= RESULTS.min && r.score < top.score - RESULTS.maxGap) break;
    picks.push({ r, role: "otra" });
  }

  if (pool.length < RESULTS.min) completar();
  return resultado();
}

export { answersToSearch, parseAnswers } from "./questions";
export { mineFrom, NO_MINE, type Mine } from "./mine";
