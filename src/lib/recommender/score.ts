// Puntuación 0–100 de cada candidata (docs/data/ANALISIS.md §7).
import { TERRENOS, terrenosDe, usoCiudad, type Answers, type PriorityKey, type TerrenoKey } from "./questions";
import { componentsScore } from "./quality";
import { percentile, sortedValues } from "./percentile";
import type { Specs } from "../catalog/types";
import type { Candidate } from "./filters";
import { travelOf, weightOf } from "./requisitos";
import { standoverClearance, uprightRatio } from "./sizing";
import {
  LEVEL_PRIORITIES, NEUTRAL, OVER_BUDGET_FACTOR, REPARTO, WEIGHTS,
} from "./weights";

/**
 * Además de las prioridades que se eligen, cuentan otras que salen de las respuestas:
 * - rendimiento y potencia: quien compite (postura deportiva y potenciómetro de serie)
 * - aero: terreno llano (bicis aero y de triatlón); «un poco de todo» pide comodidad y versatilidad
 * - geometria: parecido con la geometría de su bici actual (o el stack y reach que dio)
 * - alcance: autonomía que publica la marca frente a los km que quiere hacer por salida
 * - par: motor con fuerza para las cuestas (eléctrica en ciudad)
 * - plegable: si hay que subirla por escaleras o llevarla en el tren
 * - recorrido y telescopica: montaña (suspensión que pide su terreno y tija telescópica para bajar)
 * - cargo y alforjas: ciudad con carga o niños (bici de carga) y viajes con alforjas (portabultos)
 * - cargable: peso de verdad (no comparado con las de su tipo) cuando hay que subirla en brazos: tren, escaleras
 * - presupuesto: que aproveche lo que piensa gastar (si no ha pedido gastar lo justo): el presupuesto dice qué gama busca
 * - ahorro: si lo que más le pesa es gastar lo justo, al revés: que sobre presupuesto
 * - desarrollo: en puertos, que el plato pequeño con el piñón más grande sea fácil de mover
 */
export type ScoreKey =
  | PriorityKey | "rendimiento" | "potencia" | "aero" | "geometria" | "alcance" | "par" | "plegable"
  | "recorrido" | "telescopica" | "cargo" | "alforjas" | "cargable" | "presupuesto" | "ahorro" | "desarrollo";

export { travelOf };

/** Recorrido de suspensión (mm) que pide cada terreno de montaña */
export const TRAVEL: Partial<Record<TerrenoKey, [number, number]>> = {
  xc: [80, 120],
  trail: [120, 150],
  enduro: [150, 180],
  descenso: [180, 220],
};

/** El recorrido que pide su terreno; con dos, el que va de uno a otro */
export function recorridoFor(a: Answers): { range: [number, number]; label: string } | null {
  const ts = terrenosDe(a).filter((t) => TRAVEL[t]);
  if (!ts.length) return null;
  const rs = ts.map((t) => TRAVEL[t]!);
  return { range: [Math.min(...rs.map((r) => r[0])), Math.max(...rs.map((r) => r[1]))], label: ts.map((t) => TERRENOS[t].label.toLowerCase()).join(" y ") };
}

/** La geometría de referencia (su bici actual en su talla, o la que nos dio) */
export type Reference = { stackMm: number | null; reachMm: number | null };

export type Scored = Candidate & {
  score: number;
  /** 0–1 por prioridad; null = sin dato (contó como neutro) */
  parts: Partial<Record<ScoreKey, number | null>>;
  /** Parte del peso de las prioridades con datos reales */
  coverage: number;
  confidence: "alta" | "media" | "baja";
  uprightPct: number | null;
  /** «Te encajaría si…»: lo que pidió y no tiene (faltaDe) */
  falta?: string[];
  /** Holgura sobre el tubo con la entrepierna dada (mm); null sin entrepierna o sin standover */
  clearanceMm: number | null;
};

/** Plato pequeño ÷ piñón más grande: 1 = 34 con 34 (fácil); 1,4 = duro para puertos. null si falta algún dato */
export function desarrolloMinimo(s: Pick<Specs, "chainrings" | "cassetteRange">): number | null {
  const platos = (s.chainrings ?? "").match(/\d+/g)?.map(Number);
  const pinones = (s.cassetteRange ?? "").match(/\d+/g)?.map(Number);
  if (!platos || !pinones || pinones.length < 2) return null;
  const d = Math.min(...platos) / Math.max(...pinones);
  return d > 0.4 && d < 2 ? d : null; // fuera de ahí, el dato está mal
}

/**
 * Lo que cuenta para esta persona y cuánto, sobre 70 puntos: lo que sale de su terreno y su uso, lo que elige (o lo de su
 * nivel) y el presupuesto. El reparto depende de «¿Qué pesa más para ti?» (REPARTO).
 */
export function effectivePriorities(a: Answers): Map<ScoreKey, number> {
  const level = LEVEL_PRIORITIES[a.nivel];
  const gustos = new Set<ScoreKey>(a.prioridades.length ? a.prioridades : level.base);
  const add = (k: ScoreKey) => {
    // quien pide comodidad no quiere postura de competición: se respeta lo que ha elegido
    if (k !== "rendimiento" || !gustos.has("comodidad")) gustos.add(k);
  };
  for (const k of level.implicitas) add(k);
  // Lo que sale de una respuesta concreta: terreno, cuestas, dónde la guarda…
  const dicho = new Map<ScoreKey, number>();
  const said = (k: ScoreKey, w = 1) => {
    if (k !== "rendimiento" || !gustos.has("comodidad")) dicho.set(k, w);
  };

  // Terreno: solo cuentan los de su uso; con dos, suma lo que pide cada uno
  for (const terreno of terrenosDe(a)) {
    // Quien dice que va en grupeta o compite quiere postura deportiva: la comodidad que le da su nivel (novato y
    // curioso) no la bloquea; si la ha elegido él, se respeta
    if ((terreno === "grupeta" || terreno === "competicion") && !a.prioridades.includes("comodidad")) gustos.delete("comodidad");
    // Carretera y gravel
    if (terreno === "puertos") {
      said("ligereza");
      said("desarrollo");
    }
    if (terreno === "llano") said("aero");
    if (terreno === "grupeta") {
      said("rendimiento");
      said("componentes");
    }
    if (terreno === "polivalente") {
      // Equilibrada: comodidad para muchas horas y cubiertas anchas; nada de postura de competición
      gustos.delete("rendimiento");
      said("comodidad");
      said("versatilidad");
    }
    if (terreno === "competicion") {
      said("rendimiento");
      said("ligereza");
      said("potencia");
    }

    // Montaña
    if (terreno === "xc") {
      said("ligereza");
      said("recorrido", 2);
    }
    if (terreno === "trail") {
      said("recorrido", 2);
      add("telescopica");
    }
    if (terreno === "enduro") {
      said("recorrido", 2);
      said("telescopica");
    }
    if (terreno === "descenso") said("recorrido", 2);
    // Ciudad
    if (terreno === "cortos") said("comodidad");
    if (terreno === "diario") said("ciudad");
    if (terreno === "carga") said("cargo");
    if (terreno === "tren") {
      said("plegable");
      said("cargable");
    }
    // Viajes y paseos
    if (terreno === "tranquilo") said("comodidad");
    if (terreno === "viasverdes") said("versatilidad");
    if (terreno === "alforjas") said("alforjas");
    if (terreno === "rutalarga") {
      said("comodidad");
      add("ligereza");
    }
  }

  // Ciudad y paseo: km, cuestas y dónde la guarda
  const ciudad = usoCiudad(a.uso);
  if (ciudad && a.cuestas === "si") said(a.electrica === "no" ? "ligereza" : "par");
  if (ciudad && a.guardar === "escaleras") {
    said("plegable");
    said("cargable");
  }
  if (ciudad && a.km === "largo") said(a.electrica === "no" ? "comodidad" : "autonomia");

  // Lo que nos ha dado con un dato concreto
  if (a.salida && a.electrica !== "no" && a.uso !== "infantil") said("alcance");
  if (a.bici || (a.stack && a.reach)) said("geometria");

  const puntos = REPARTO[a.manda ?? "igual"];
  const out = new Map<ScoreKey, number>();
  const bloque = (m: [ScoreKey, number][], total: number) => {
    const suma = m.reduce((t, [, w]) => t + w, 0);
    for (const [k, w] of m) out.set(k, (out.get(k) ?? 0) + (total * w) / suma);
  };
  bloque([...dicho], puntos.terreno);
  bloque([...gustos].map((k) => [k, 1]), puntos.gustos);
  if (a.uso !== "infantil") bloque([[a.manda === "bolsillo" ? "ahorro" : "presupuesto", 1]], puntos.presupuesto);
  return out;
}

const avg = (xs: (number | null)[]) => {
  const v = xs.filter((x): x is number => x !== null);
  return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null;
};

export function scoreCandidates(candidates: Candidate[], a: Answers, ref: Reference | null = null): Scored[] {
  const priorities = effectivePriorities(a);
  // Comodidad y paso de rueda se comparan con las bicis que compiten por esta respuesta
  const ratios = sortedValues(candidates.map((c) => uprightRatio(c.sizeFit.size)));
  const maxTyres = sortedValues(candidates.map((c) => c.bike.specs.maxTyreWidthMm));

  return candidates.map((c) => {
    const { bike } = c;
    const uprightPct = percentile(ratios, uprightRatio(c.sizeFit.size));
    const parts: Partial<Record<ScoreKey, number | null>> = {};
    for (const key of priorities.keys()) {
      parts[key] = partScore(key, c, a, uprightPct, maxTyres, ref);
    }

    let sum = 0;
    let total = 0;
    let withData = 0;
    for (const [key, w] of priorities) {
      const v = parts[key] ?? null;
      sum += w * (v ?? NEUTRAL);
      total += w;
      if (v !== null) withData += w;
    }
    const prioridades = total ? sum / total : NEUTRAL;
    const coverage = total ? withData / total : 1;

    const clearanceMm = standoverClearance(c.sizeFit.size, a.entrepierna);
    const raw = WEIGHTS.valor * (bike.quality.total / 10) + WEIGHTS.prioridades * prioridades;
    const score = Math.round(100 * raw * (c.overBudget ? OVER_BUDGET_FACTOR : 1));

    const confidence =
      coverage >= 0.8 && c.sizeFit.fit === "oficial" ? "alta" : coverage < 0.5 ? "baja" : "media";
    return { ...c, score, parts, coverage, confidence, uprightPct, clearanceMm };
  });
}

function partScore(
  key: ScoreKey,
  c: Candidate,
  a: Answers,
  uprightPct: number | null,
  maxTyres: number[],
  ref: Reference | null,
): number | null {
  const { bike } = c;
  const s = bike.specs;
  switch (key) {
    case "comodidad":
      return uprightPct;
    case "rendimiento":
      return uprightPct === null ? null : 1 - uprightPct;
    case "ligereza":
      // Con el peso estimado si la marca no publica el oficial
      return bike.pct.weightAny === null ? null : 1 - bike.pct.weightAny;
    case "cargable": {
      // Peso de verdad: 11 kg o menos = 1; 20 kg o más = 0 (una eléctrica de 21 kg no se sube al metro)
      const g = weightOf(bike);
      return g === null ? null : Math.max(0, Math.min(1, (20000 - g) / 9000));
    }
    case "presupuesto":
      // Del 80 % del presupuesto para arriba = 1; por debajo, en proporción
      return Math.min(1, bike.priceCents / (a.presupuesto * 100 * 0.8));
    case "componentes":
      return componentsScore(bike.tier, s.shifting, s.brakes);
    case "ahorro":
      // Con el 60 % del presupuesto o menos = 1; si lo gasta entero = 0. Sin premiar más lo más barato
      return Math.max(0, Math.min(1, (1 - bike.priceCents / (a.presupuesto * 100)) / 0.4));
    case "desarrollo": {
      const d = desarrolloMinimo(s);
      return d === null ? null : Math.max(0, Math.min(1, (1.4 - d) / 0.4));
    }
    case "versatilidad":
      return avg([bike.pct.tyre, s.tubeless ? 1 : null, percentile(maxTyres, s.maxTyreWidthMm)]);
    case "autonomia":
      return bike.electric ? bike.pct.battery : null;
    case "ciudad":
      return [s.lights, s.fenders, s.rack, s.kickstand].filter(Boolean).length / 4;
    case "potencia":
      // Solo tiene sentido en bicis de deporte
      return bike.category === "bici-urbana" || bike.category === "bici-infantil" ? null : s.powerMeter ? 1 : 0;
    case "aero":
      if (bike.category !== "bici-carretera" && bike.category !== "bici-gravel") return null;
      return s.discipline === "aero" || s.discipline === "triatlon" ? 1 : s.discipline === "competicion" ? 0.5 : 0;
    case "geometria":
      return geometryScore(c.sizeFit.size, ref);
    case "alcance": {
      if (!bike.electric || !a.salida || s.rangeKm === null) return null;
      return s.rangeKm >= a.salida * 1.25 ? 1 : s.rangeKm >= a.salida ? 0.6 : 0;
    }
    case "par":
      // 40 Nm o menos = 0; 85 Nm o más = 1
      return bike.electric && s.motorTorqueNm !== null ? Math.max(0, Math.min(1, (s.motorTorqueNm - 40) / 45)) : null;
    case "plegable":
      return bike.category === "bici-urbana" ? (s.discipline === "plegable" ? 1 : 0) : null;
    case "recorrido": {
      const range = recorridoFor(a)?.range;
      const travel = travelOf(s);
      if (bike.category !== "bici-mtb" || !range || travel === null) return null;
      const [lo, hi] = range;
      // Dentro del rango = 1; a 40 mm o más fuera = 0
      const off = travel < lo ? lo - travel : travel > hi ? travel - hi : 0;
      return Math.max(0, 1 - off / 40);
    }
    case "telescopica":
      return bike.category === "bici-mtb" ? (s.dropperPost ? 1 : 0) : null;
    case "cargo":
      return bike.category === "bici-urbana" ? (s.discipline === "cargo" ? 1 : 0) : null;
    case "alforjas":
      return bike.category === "bici-urbana" ? (s.rack ? 1 : 0) : null;
  }
}

/** Distancia (mm) entre la geometría de una talla y la de referencia; null sin datos */
export function geometryDistance(size: Candidate["sizeFit"]["size"], ref: Reference | null): number | null {
  if (!ref || ref.stackMm === null || ref.reachMm === null || size.stackMm === null || size.reachMm === null) return null;
  return Math.hypot(size.stackMm - ref.stackMm, size.reachMm - ref.reachMm);
}

/** A 0 mm = 1; a 40 mm o más = 0 */
function geometryScore(size: Candidate["sizeFit"]["size"], ref: Reference | null): number | null {
  const d = geometryDistance(size, ref);
  return d === null ? null : Math.max(0, 1 - d / 40);
}
