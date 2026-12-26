// Filtros duros: uso, eléctrica, presupuesto (hasta el margen de «Si estiras un poco»), stock, que exista talla
// y, para avanzado y experto, los imprescindibles, el grupo (o superior), los platos, las marcas descartadas y su propia bici.
import type { Bike } from "../catalog/types";
import { BUDGET, GRUPOS, grupoFor, platoFor, USES, type Answers, type GrupoKey, type ImprescindibleKey, type PlatosKey } from "./questions";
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

/** Si la bici lleva ese grupo o uno superior de su marca (o, si solo se pide la marca, cualquiera de ella) */
export function hasGrupo(b: Bike, k: GrupoKey) {
  const g = GRUPOS[k];
  return "incluye" in g ? (g.incluye as readonly (string | null)[]).includes(b.specs.groupset) : b.specs.groupsetBrand === g.marca;
}

/** Si lleva esos platos. Sin dato publicado, no: no podemos decir que cumple */
export function hasPlatos(b: Bike, k: PlatosKey) {
  const { chainrings, drivetrain } = b.specs;
  if (k !== "uno" && k !== "dos") return chainrings === k;
  // La medida manda sobre «1x/2x»: hay fichas con un solo plato de 40 marcadas como 2x
  const n = chainrings ? chainrings.split("/").length : Number(/^([123])x$/.exec(drivetrain ?? "")?.[1] ?? 0);
  return k === "uno" ? n === 1 : n > 1;
}

/** Lo que pidió como imprescindible y esta bici no tiene, dicho con lo que lleva («cambio mecánico», «platos 50/34») */
export function faltaDe(b: Bike, a: Pick<Answers, "uso" | "imprescindibles" | "grupo" | "platos">): string[] {
  const s = b.specs;
  const no: Record<ImprescindibleKey, string> = {
    electronico: s.shifting === "mecanico" ? "cambio mecánico" : "un cambio que la marca no detalla",
    carbono: b.frameMaterial ? `cuadro de ${b.frameMaterial === "mixto" ? "varios materiales" : b.frameMaterial}` : "un cuadro de material sin publicar",
    potenciometro: "que no lleve potenciómetro",
    hidraulico: s.brakes === "disco_mecanico" ? "frenos de disco mecánicos" : s.brakes === "llanta" ? "frenos de llanta" : "frenos que la marca no publica como hidráulicos",
    tubeless: "ruedas que la marca no publica como tubeless",
  };
  const out = (a.imprescindibles ?? []).filter((k) => !HAS[k](b)).map((k) => no[k]);
  const grupos = grupoFor(a);
  if (grupos.length && !grupos.some((g) => hasGrupo(b, g))) out.push(s.groupset ? `grupo ${s.groupset}` : "un grupo que la marca no publica");
  const platos = platoFor(a);
  if (platos && !hasPlatos(b, platos))
    out.push(s.chainrings ? `${s.chainrings.includes("/") ? "platos" : "un solo plato de"} ${s.chainrings}` : platos === "dos" && s.drivetrain === "1x" ? "monoplato" : platos === "uno" && s.drivetrain ? "más de un plato" : "platos que la marca no publica");
  return out;
}

/** Imprescindibles, grupo, platos y marcas descartadas. `currentModelId`: su bici no se le recomienda */
export function matchesPreferences(bike: Bike, a: Answers, currentModelId?: number) {
  if (currentModelId !== undefined && bike.modelId === currentModelId) return false;
  if ((a.descartar ?? []).includes(bike.brandSlug)) return false;
  return !faltaDe(bike, a).length;
}

export function filterCandidates(bikes: Bike[], a: Answers, currentModelId?: number, limitEur = budgetLimit(a.presupuesto)): Candidate[] {
  const limitCents = limitEur * 100;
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
  if (a.imprescindibles?.length || a.grupo?.length || a.platos || a.descartar?.length) {
    list = list.filter((b) => matchesPreferences(b, a as Answers));
    counts.preferencias = list.length;
  }
  return counts;
}
