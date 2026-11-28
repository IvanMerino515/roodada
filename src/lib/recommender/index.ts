// recommend(): filtros duros → puntuación → una versión por modelo → papeles (de 3 a 5 bicis) → a favor y en contra.
import type { Bike } from "../catalog/types";
import { explainAll, type Explanation } from "./explain";
import { filterCandidates, funnelCounts } from "./filters";
import type { Answers } from "./questions";
import { effectivePriorities, scoreCandidates, type Reference, type Scored } from "./score";
import { fitSize } from "./sizing";
import { MAX_PER_MODEL, RESULTS, ROLES } from "./weights";

/** El papel de cada bici en los resultados: por qué está en la lista */
export type RoleKey = "encaja" | "estira" | "comoda" | "deportiva" | "ahorro" | "otra";

export const ROLE_LABELS: Record<RoleKey, string> = {
  encaja: "La que más encaja",
  estira: "Si estiras un poco",
  comoda: "La más cómoda",
  deportiva: "La más deportiva",
  ahorro: "La que te ahorra dinero",
  otra: "También encaja",
};

export type Recommendation = Scored & Explanation & { role: RoleKey };

/** Su bici actual (si la dijo y está en el catálogo) y su geometría de referencia */
export type Mine = { bike: Bike | null; ref: Reference | null };

export function mineFrom(bikes: Bike[], a: Answers): Mine {
  const bike = a.bici ? (bikes.find((b) => b.slug === a.bici) ?? null) : null;
  // El stack y reach que nos dé el experto mandan; si no, los de su bici en la talla que le toca
  if (a.stack && a.reach) return { bike, ref: { stackMm: a.stack, reachMm: a.reach } };
  const size = bike ? fitSize(bike.sizes, a.altura, a.entrepierna)?.size : null;
  return { bike, ref: size ? { stackMm: size.stackMm, reachMm: size.reachMm } : null };
}

export type RecommendResult = {
  results: Recommendation[];
  /** Bicis que encajan y caben en el presupuesto, antes de limitar por modelo */
  matched: number;
  funnel: Record<string, number>;
};

const byScore = (x: Scored, y: Scored) => y.score - x.score || x.bike.priceCents - y.bike.priceCents;

/** Lo que gana una bici de «Si estiras un poco» frente a la n.º 1. Vacío = no merece la pena estirar. */
export function stretchGains(r: Scored, top: Scored, a: Answers): string[] {
  const gains: string[] = [];
  const b = r.bike;
  const t = top.bike;
  if (b.tier !== null && t.tier !== null && b.tier > t.tier) gains.push("gama");
  if (b.specs.shifting === "electronico" && t.specs.shifting === "mecanico") gains.push("electronico");
  if (b.specs.powerMeter && !t.specs.powerMeter && b.category !== "bici-urbana" && b.category !== "bici-infantil") gains.push("potencia");
  const asked = effectivePriorities(a);
  if (asked.has("ligereza") && b.weightG !== null && t.weightG !== null && t.weightG - b.weightG >= ROLES.lighterG) gains.push("peso");
  if (asked.has("autonomia") && b.specs.batteryWh !== null && t.specs.batteryWh !== null && b.specs.batteryWh - t.specs.batteryWh >= ROLES.batteryWh) gains.push("bateria");
  return gains;
}

/**
 * Elige las bicis y su papel. Todas caben en el presupuesto menos «Si estiras un poco».
 * `limit` por encima de RESULTS.max desactiva los papeles y el recorte: devuelve todas por puntuación (pruebas).
 */
export function recommend(bikes: Bike[], answers: Answers, limit: number = RESULTS.max): RecommendResult {
  const mine = mineFrom(bikes, answers);
  const scored = scoreCandidates(filterCandidates(bikes, answers, mine.bike?.modelId), answers, mine.ref).sort(byScore);
  const inBudget = scored.filter((r) => !r.overBudget);
  const funnel = funnelCounts(bikes, answers);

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
    const all = firstOfModel(scored).slice(0, limit);
    const roles = all.map((_, i): RoleKey => (i === 0 ? "encaja" : "otra"));
    return { results: explainAll(all, roles, answers, mine), matched: inBudget.length, funnel };
  }

  const pool = firstOfModel(inBudget);
  const overPool = scored.filter((r) => r.overBudget && !pool.some((p) => p.bike.modelId === r.bike.modelId));
  const picks: { r: Scored; role: RoleKey }[] = [];
  const taken = (r: Scored) => picks.some((p) => p.r.bike.modelId === r.bike.modelId);
  const top = pool[0];

  if (!top) {
    // Nada cabe en el presupuesto: solo lo que se pasa un poco, si lo hay
    const over = firstOfModel(overPool).slice(0, RESULTS.min);
    return { results: explainAll(over, over.map(() => "estira" as const), answers, mine), matched: 0, funnel };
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

  return {
    results: explainAll(
      picks.map((p) => p.r),
      picks.map((p) => p.role),
      answers,
      mine,
    ),
    matched: inBudget.length,
    funnel,
  };
}

export { answersToSearch, parseAnswers } from "./questions";
