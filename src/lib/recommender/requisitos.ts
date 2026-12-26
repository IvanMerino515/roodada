// Lo que define una respuesta y no se puede compensar con otras cosas (auditoría del 30-11-2026 con el catálogo real:
// con «tren o metro» salían híbridas y eléctricas de 20 kg porque ser plegable era solo un punto más de la nota).
// Si alguna bici del presupuesto lo cumple, solo entran esas; si ninguna, entran todas y se avisa de por qué.
import type { Bike } from "../catalog/types";
import { terrenosDe, usoCiudad, type Answers, type TerrenoKey } from "./questions";

/** Peso de la bici: el oficial o, si la marca no lo publica, el estimado */
export const weightOf = (b: Bike) => b.weightG ?? b.weightEstimate?.grams ?? null;
/** El peso que enseñamos es estimado (la marca no publica el oficial) */
export const weightIsEstimated = (b: Bike) => b.weightG === null && b.weightEstimate !== null;

/** Recorrido de la bici: el trasero si es doble suspensión; si no (rígida o 0 detrás), el delantero */
export const travelOf = (s: { travelRearMm: number | null; travelFrontMm: number | null }) =>
  s.travelRearMm && s.travelRearMm > 0 ? s.travelRearMm : s.travelFrontMm;

const travelIn = (lo: number, hi: number) => (b: Bike) => {
  const t = travelOf(b.specs);
  return t !== null && t >= lo && t <= hi;
};

/** Para subirla en brazos (tren, metro, escaleras): bici normal de 13 kg o menos */
export const CARRY_MAX_G = 13000;

export type Requisito = {
  key: string;
  /** Qué pedimos, para el aviso: «plegable», «de carga»… */
  label: string;
  /**
   * De más a menos estricto. Se usa el primero con al menos 3 bicis en el presupuesto; si ninguno llega a 3,
   * el último con alguna. Ej.: tren → solo plegables; si no hay 3, plegables y bicis muy ligeras.
   */
  niveles: { label: string; test: (b: Bike) => boolean }[];
};

const plegable = (b: Bike) => b.specs.discipline === "plegable";
const ligeraParaCargar = (b: Bike) => {
  const g = weightOf(b);
  return g !== null && g <= CARRY_MAX_G;
};

export function requisitoFor(a: Answers): Requisito | null {
  const reqs = terrenosDe(a).map((t) => requisitoDe(a, t)).filter((x) => x !== null);
  if (reqs.length < 2 || reqs[0].key === reqs[1].key) return reqs[0] ?? requisitoDe(a);
  // Dos terrenos con requisito (montaña): vale la que cumpla cualquiera de los dos
  const [x, y] = reqs;
  const label = `${x.label} o ${y.label}`;
  return { key: `${x.key}-${y.key}`, label, niveles: [{ label, test: (b) => [x, y].some((q) => q.niveles.at(-1)!.test(b)) }] };
}

function requisitoDe(a: Answers, t?: TerrenoKey): Requisito | null {
  if (t === "tren" || (usoCiudad(a.uso) && a.guardar === "escaleras")) {
    return {
      key: "cargar",
      label: "plegable o muy ligera (13 kg o menos)",
      niveles: [
        { label: "plegable", test: plegable },
        { label: "plegable o de 13 kg o menos", test: (b) => plegable(b) || ligeraParaCargar(b) },
      ],
    };
  }
  if (t === "carga") return { key: "cargo", label: "de carga", niveles: [{ label: "de carga", test: (b) => b.specs.discipline === "cargo" }] };
  if (t === "alforjas") return { key: "alforjas", label: "con portabultos", niveles: [{ label: "con portabultos de serie", test: (b) => b.specs.rack }] };
  if (t === "xc") return { key: "xc", label: "de XC (70–130 mm de suspensión)", niveles: [{ label: "de 70–130 mm", test: travelIn(70, 130) }] };
  if (t === "trail") return { key: "trail", label: "de trail (110–160 mm de suspensión)", niveles: [{ label: "de 110–160 mm", test: travelIn(110, 160) }] };
  if (t === "enduro") return { key: "enduro", label: "de enduro (140–190 mm de suspensión)", niveles: [{ label: "de 140–190 mm", test: travelIn(140, 190) }] };
  if (t === "descenso") return { key: "descenso", label: "de descenso (170 mm o más de suspensión)", niveles: [{ label: "de 170 mm o más", test: travelIn(170, 400) }] };
  return null;
}

/** El nivel del requisito que se aplica a estas bicis del presupuesto (null = ninguna lo cumple) */
export function nivelFor(req: Requisito, inBudget: Bike[]) {
  const counts = req.niveles.map((n) => inBudget.filter(n.test).length);
  const i = counts.findIndex((c) => c >= 3);
  if (i >= 0) return req.niveles[i];
  const last = counts.findLastIndex((c) => c > 0);
  return last >= 0 ? req.niveles[last] : null;
}
