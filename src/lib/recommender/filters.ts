// Filtros duros: uso, eléctrica, presupuesto (hasta el margen de «Si estiras un poco»), stock, que exista talla
// y, para avanzado y experto, los imprescindibles, la marca del grupo, las marcas descartadas y su propia bici.
import type { Bike } from "../catalog/types";
import { BUDGET, GRUPOS, USES, type Answers, type ImprescindibleKey } from "./questions";
import { fitSize, type SizeFit } from "./sizing";

export type Candidate = { bike: Bike; sizeFit: SizeFit; overBudget: boolean };

export function matchesUse(bike: Bike, uso: Answers["uso"]) {
  const use = USES[uso];
  return bike.category === use.category && (use.disciplines as readonly string[]).includes(bike.specs.discipline);
}

export function matchesElectric(bike: Bike, electrica: Answers["electrica"]) {
  return electrica === "igual" || bike.electric === (electrica === "si");
}

/** Lo máximo que puede costar «Si estiras un poco» (€): +10 % o +500 €, lo que sea menor */
export const budgetLimit = (presupuesto: number) =>
  presupuesto + Math.min(presupuesto * BUDGET.stretchPct, BUDGET.stretchMaxEur);

/** Si una bici cumple cada imprescindible */
export const HAS: Record<ImprescindibleKey, (b: Bike) => boolean> = {
  electronico: (b) => b.specs.shifting === "electronico",
  carbono: (b) => b.frameMaterial === "carbono",
  potenciometro: (b) => b.specs.powerMeter,
  hidraulico: (b) => b.specs.brakes === "disco_hidraulico",
  tubeless: (b) => b.specs.tubeless === true,
};

/** Imprescindibles, marca del grupo y marcas descartadas. `currentModelId`: su bici no se le recomienda */
export function matchesPreferences(bike: Bike, a: Answers, currentModelId?: number) {
  if (currentModelId !== undefined && bike.modelId === currentModelId) return false;
  if ((a.imprescindibles ?? []).some((k) => !HAS[k](bike))) return false;
  const grupos = (a.grupo ?? []).map((g) => GRUPOS[g]);
  if (grupos.length && !grupos.includes(bike.specs.groupsetBrand as (typeof grupos)[number])) return false;
  if ((a.descartar ?? []).includes(bike.brandSlug)) return false;
  return true;
}

export function filterCandidates(bikes: Bike[], a: Answers, currentModelId?: number): Candidate[] {
  const limitCents = budgetLimit(a.presupuesto) * 100;
  const out: Candidate[] = [];
  for (const bike of bikes) {
    // En infantil no se pregunta por motor: no hay eléctricas infantiles
    if (!bike.inStock || !matchesUse(bike, a.uso) || (a.uso !== "infantil" && !matchesElectric(bike, a.electrica))) continue;
    if (bike.priceCents > limitCents || !matchesPreferences(bike, a, currentModelId)) continue;
    const sizeFit = fitSize(bike.sizes, a.altura, a.entrepierna, { unica: true });
    if (!sizeFit) continue;
    out.push({ bike, sizeFit, overBudget: bike.priceCents > a.presupuesto * 100 });
  }
  return out;
}

/** Cuántas bicis quedan tras cada paso de la guía, en el orden en que se pregunta:
 * para el contador en vivo y para no llevar a una lista vacía */
export function funnelCounts(bikes: Bike[], a: Partial<Answers>) {
  let list = bikes.filter((b) => b.inStock);
  const counts: Record<string, number> = { total: list.length };
  if (a.electrica && a.uso !== "infantil") {
    list = list.filter((b) => matchesElectric(b, a.electrica!));
    counts.electrica = list.length;
  }
  if (a.presupuesto) {
    // El contador cuenta lo que cabe en el presupuesto (100 %); lo de «Si estiras un poco» es aparte
    list = list.filter((b) => b.priceCents <= a.presupuesto! * 100);
    counts.presupuesto = list.length;
  }
  if (a.uso) {
    list = list.filter((b) => matchesUse(b, a.uso!));
    counts.uso = list.length;
  }
  if (a.altura) {
    list = list.filter((b) => fitSize(b.sizes, a.altura!, undefined, { unica: true }) !== null);
    counts.altura = list.length;
  }
  if (a.imprescindibles?.length || a.grupo?.length || a.descartar?.length) {
    list = list.filter((b) => matchesPreferences(b, a as Answers));
    counts.preferencias = list.length;
  }
  return counts;
}
