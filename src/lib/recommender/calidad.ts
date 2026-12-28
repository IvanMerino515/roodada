// Nota calidad-precio 0–10 (cerrada con Edgar el 28-12-2026; docs/RECOMENDADOR.md). El precio no puntúa: es la vara de
// medir. Nota = 6 + (lo que trae − lo que suelen traer las de su precio) / 10. Un 6 es lo normal.
// Las infantiles siguen con quality.ts (su nota no se enseña). Funciones puras.
import type { Bike, QualityScore } from "../catalog/types";
import type { Piezas } from "../catalog/piezas";
import { DISCIPLINE_LABEL, eur } from "../format";

/**
 * Puntos de cada parte (suman 100; en carretera y gravel, 105). En las eléctricas, 40 son del motor y la batería y el resto se reparte los otros 60.
 * El potenciómetro son 10 (Edgar, 28-12-2026; antes 5): traerlo sube la nota 1 punto, porque añadirlo luego es caro.
 */
const PESOS = {
  ruta: { grupo: 35, cuadro: 20, ruedas: 20, peso: 15, frenos: 5, potenciometro: 10 },
  montana: { suspension: 30, grupo: 25, cuadro: 15, ruedas: 10, peso: 10, frenos: 5, tija: 5 },
  ciudad: { grupo: 30, equipamiento: 25, cuadro: 15, peso: 15, frenos: 15 },
} as const;
const MOTOR = 40;
/** Subtipos con menos bicis que esto se comparan juntos («resto») */
const MIN_GRUPO = 60;
/** Con menos, no hay curva fiable: lo normal es la media */
const MIN_CURVA = 10;
const NEUTRO = 0.5;

const CUADRO: Record<string, number> = { carbono: 1, titanio: 1, aluminio: 0.5, acero: 0.4 };
const FRENOS: Record<string, number> = { disco_hidraulico: 1, hidromecanico: 0.7, disco_mecanico: 0.5, disco: 0.5, llanta: 0.4, contrapedal: 0.2 };

const PARTES = ["grupo", "cuadro", "ruedas", "peso", "frenos", "potenciometro", "suspension", "tija", "equipamiento", "motor"] as const;
export type Parte = (typeof PARTES)[number];
type Valores = Partial<Record<Parte, number | null>>;

export type BiciNota = Pick<Bike, "id" | "category" | "electric" | "specs" | "tier" | "frameMaterial" | "weightG" | "priceCents" | "inStock"> & {
  pct: Pick<Bike["pct"], "weightAny" | "battery">;
};

/** Una bici del grupo, en corto: id, precio en céntimos, cambio electrónico (0/1) y el valor de cada parte */
type Fila = [number, number, number, ...(number | null)[]];
/** Lo normal a cada precio: a + b·x + c·x², con x = ln(precio en miles de €) */
export type Curva = { coef: [number, number, number]; filas: Fila[] };
export type Curvas = Record<string, Curva>;

const acotar = (v: number) => Math.max(0, Math.min(1, v));

export function pesosDe(b: Pick<Bike, "category" | "electric">): Partial<Record<Parte, number>> {
  const base = PESOS[b.category === "bici-mtb" ? "montana" : b.category === "bici-urbana" ? "ciudad" : "ruta"];
  if (!b.electric) return base;
  return { ...Object.fromEntries(Object.entries(base).map(([k, w]) => [k, (w * (100 - MOTOR)) / 100])), motor: MOTOR };
}

/** Lo que trae en cada parte, de 0 a 1; null = la marca no lo publica */
export function partesDe(b: BiciNota, piezas: Piezas): Valores {
  const s = b.specs;
  const ligera = b.pct.weightAny === null ? null : 1 - b.pct.weightAny;
  const motor = [b.pct.battery, s.motorTorqueNm === null ? null : acotar((s.motorTorqueNm - 40) / 45)].filter((v) => v !== null);
  return {
    grupo: b.tier === null ? null : Math.min(1, (b.tier - 1) / 4 + (s.shifting === "electronico" ? 0.1 : 0)),
    cuadro: CUADRO[b.frameMaterial ?? ""] ?? null,
    ruedas: piezas.ruedas,
    // El peso estimado cuenta a media fuerza
    peso: ligera === null || b.weightG !== null ? ligera : NEUTRO + (ligera - NEUTRO) / 2,
    frenos: FRENOS[s.brakes ?? ""] ?? null,
    potenciometro: s.powerMeter ? 1 : 0,
    suspension: piezas.suspension,
    tija: s.dropperPost ? 1 : 0,
    equipamiento: [s.lights, s.fenders, s.rack].filter(Boolean).length / 3,
    motor: motor.length ? motor.reduce((x, y) => x + y, 0) / motor.length : null,
  };
}

function equipo(b: Pick<Bike, "category" | "electric">, v: Valores): number {
  return Object.entries(pesosDe(b)).reduce((t, [k, w]) => t + w * (v[k as Parte] ?? NEUTRO), 0);
}

/** Con quién se compara: categoría, eléctrica o no, subtipo y, en montaña, rígida o doble */
const claveFina = (b: BiciNota) =>
  `${b.category}|${b.electric ? "e" : "m"}|${b.specs.discipline}${b.category === "bici-mtb" ? ((b.specs.travelRearMm ?? 0) > 0 ? "|doble" : "|rigida") : ""}`;
const claveResto = (b: BiciNota) => `${b.category}|${b.electric ? "e" : "m"}|resto`;

/** Tienen nota las que se pueden comparar por precio; lo normal a cada precio sale de las que están a la venta */
const comparable = (b: BiciNota) => b.category !== "bici-infantil" && b.priceCents > 0;
const x = (cents: number) => Math.log(cents / 1e5);

/** Mínimos cuadrados de grado 2 (Gauss-Jordan sobre las ecuaciones normales) */
function ajustar(xs: number[], ys: number[]): [number, number, number] {
  const media = ys.reduce((s, y) => s + y, 0) / ys.length;
  if (new Set(xs).size < MIN_CURVA) return [media, 0, 0];
  const m = [0, 1, 2].map((i) => [
    ...[0, 1, 2].map((j) => xs.reduce((s, v) => s + v ** (i + j), 0)),
    xs.reduce((s, v, n) => s + v ** i * ys[n], 0),
  ]);
  for (let i = 0; i < 3; i++) {
    const p = m[i][i];
    if (Math.abs(p) < 1e-9) return [media, 0, 0];
    m[i] = m[i].map((v) => v / p);
    for (let j = 0; j < 3; j++) if (j !== i) m[j] = m[j].map((v, c) => v - m[j][i] * m[i][c]);
  }
  return [m[0][3], m[1][3], m[2][3]];
}

export function calcularCurvas(bicis: { bici: BiciNota; piezas: Piezas }[]): Curvas {
  const validas = bicis.filter(({ bici }) => comparable(bici) && bici.inStock);
  const cuantas = new Map<string, number>();
  for (const { bici } of validas) cuantas.set(claveFina(bici), (cuantas.get(claveFina(bici)) ?? 0) + 1);
  const grupos = new Map<string, typeof validas>();
  for (const b of validas) {
    const k = cuantas.get(claveFina(b.bici))! >= MIN_GRUPO ? claveFina(b.bici) : claveResto(b.bici);
    grupos.set(k, [...(grupos.get(k) ?? []), b]);
  }
  const out: Curvas = {};
  for (const [k, lista] of grupos) {
    const v = lista.map((b) => partesDe(b.bici, b.piezas));
    out[k] = {
      coef: ajustar(lista.map((b) => x(b.bici.priceCents)), lista.map((b, i) => equipo(b.bici, v[i]))),
      filas: lista.map(({ bici }, i) => [bici.id, bici.priceCents, bici.specs.shifting === "electronico" ? 1 : 0, ...PARTES.map((p) => { const n = v[i][p]; return n == null ? null : Math.round(n * 1000) / 1000; })]),
    };
  }
  return out;
}

const curvaDe = (b: BiciNota, curvas: Curvas) => {
  const k = [claveFina(b), claveResto(b)].find((c) => c in curvas);
  return k ? { curva: curvas[k], resto: k === claveResto(b) } : null;
};

/** Sin precio o sin con quién compararla no hay nota: cobertura 0 y no se enseña (tieneNota) */
export function notaCalidad(b: BiciNota, piezas: Piezas, curvas: Curvas): QualityScore {
  const partials = partesDe(b, piezas) as Record<string, number | null>;
  const pesos = Object.entries(pesosDe(b));
  const puntos = pesos.reduce((s, [, w]) => s + w, 0);
  const usadas = Object.fromEntries(pesos.map(([k]) => [k, partials[k]]));
  const g = curvaDe(b, curvas);
  if (!g || !comparable(b)) return { total: 5, partials: usadas, coverage: 0, formulaVersion: 2 };
  const [c0, c1, c2] = g.curva.coef;
  const p = x(b.priceCents);
  const total = 6 + (equipo(b, partials) - (c0 + c1 * p + c2 * p * p)) / 10;
  return {
    total: Math.round(10 * Math.max(0, Math.min(10, total))) / 10,
    partials: usadas,
    coverage: pesos.reduce((s, [k, w]) => s + (partials[k] === null ? 0 : k === "peso" && b.weightG === null ? w / 2 : w), 0) / puntos,
    formulaVersion: 2,
  };
}

/** En infantil la nota no se enseña (no refleja la calidad de una bici de niño); sin precio, no la hay */
export const tieneNota = (b: Pick<Bike, "category" | "quality">) => b.category !== "bici-infantil" && b.quality.coverage > 0;

export function etiquetaNota(total: number): string {
  return total >= 8 ? "Muy buena compra" : total >= 7 ? "Buena compra" : total >= 5.5 ? "Precio justo" : "Las hay mejor equipadas";
}

// ─── Por qué tiene esa nota (ficha) ───

/** El mejor ejemplo de por qué la nota es alta: lo que más suma, si lo superan pocas de las de su precio. Si no, null */
export function ejemploNota(b: Bike, curvas: Curvas): string | null {
  const cerca = tieneNota(b) ? parecidas(b, curvas) : [];
  const s = b.specs;
  let mejor: { puntos: number; texto: string } | null = null;
  for (const [k, w] of Object.entries(pesosDe(b)) as [Parte, number][]) {
    if (k === "potenciometro") continue; // ya tiene su propia línea en la tarjeta
    const mio = b.quality.partials[k];
    const suyos = valoresDe(cerca, k);
    if (mio == null || suyos.length < MIN_PARECIDAS) continue;
    const puntos = w * (mio - media(suyos));
    const n = suyos.filter((v) => v < mio - 0.005).length;
    if (puntos < MIN_PUNTOS || n * 2 < suyos.length || (mejor && mejor.puntos >= puntos)) continue;
    const de = `${n === suyos.length ? `las ${n}` : `${n} de ${suyos.length}`} bicis de precio parecido`;
    const texto: Record<Exclude<Parte, "potenciometro">, string> = {
      grupo: `lleva ${s.groupset}${s.shifting === "electronico" ? " electrónico" : ""}, mejor grupo que ${de}`,
      cuadro: `cuadro de ${b.frameMaterial}, mejor que el de ${de}`,
      ruedas: `ruedas de ${mio === 1 ? "carbono" : "aluminio"}, que no llevan ${de}`,
      peso: `pesa menos que ${de}`,
      frenos: `mejores frenos que ${de}`,
      suspension: `mejor suspensión que ${de}`,
      tija: `trae tija telescópica, y ${de} no`,
      equipamiento: `${nombre(b, k).replace(/^T/, "t")}; ${de} traen menos`,
      motor: `mejor motor y batería que ${de}`,
    };
    mejor = { puntos, texto: texto[k] };
  }
  return mejor?.texto ?? null;
}

export type Explicacion = { suma: string[]; resta: string[]; con: string };
/** Con menos parecidas no se dan cifras; con menos puntos de diferencia, no se cuenta */
const MIN_PARECIDAS = 5;
const MIN_PUNTOS = 1;

/** Las de su grupo que cuestan casi lo mismo (±10 %) */
const parecidas = (b: Bike, curvas: Curvas): Fila[] =>
  curvaDe(b, curvas)?.curva.filas.filter((f) => f[0] !== b.id && Math.abs(f[1] / b.priceCents - 1) <= 0.1) ?? [];
const valoresDe = (filas: Fila[], k: Parte) => filas.map((f) => f[3 + PARTES.indexOf(k)]).filter((v): v is number => v !== null);
const media = (xs: number[]) => xs.reduce((s, v) => s + v, 0) / xs.length;

const lista = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} y ${xs.at(-1)}` : xs[0]);

/** Cómo se nombra lo que lleva esta bici en una parte */
function nombre(b: Bike, k: Parte): string {
  const s = b.specs;
  const g = b.weightG ?? b.weightEstimate?.grams;
  const kit = ([[s.lights, "luces"], [s.fenders, "guardabarros"], [s.rack, "portabultos"]] as const).filter(([v]) => v).map(([, n]) => n);
  switch (k) {
    case "grupo": return `Grupo ${s.groupset}${s.shifting === "electronico" ? " electrónico" : ""}`;
    case "cuadro": return `Cuadro de ${b.frameMaterial}`;
    case "ruedas": return `Ruedas de ${b.quality.partials.ruedas === 1 ? "carbono" : "aluminio"}`;
    case "peso": return `Peso de ${((g ?? 0) / 1000).toLocaleString("es-ES", { maximumFractionDigits: 1 })} kg${b.weightG === null ? " (estimado)" : ""}`;
    case "frenos": return s.brakes === "disco_hidraulico" ? "Frenos de disco hidráulicos" : s.brakes === "llanta" ? "Frenos de llanta" : "Frenos";
    case "potenciometro": return s.powerMeter ? "Potenciómetro de serie" : "Sin potenciómetro";
    case "suspension": return "Suspensión";
    case "tija": return s.dropperPost ? "Tija telescópica" : "Sin tija telescópica";
    case "equipamiento": return kit.length ? `Trae ${lista(kit)}` : "Sin luces, guardabarros ni portabultos";
    case "motor": return ["Motor", s.motorTorqueNm && `de ${s.motorTorqueNm} Nm`, s.batteryWh && `con batería de ${s.batteryWh} Wh`].filter(Boolean).join(" ");
  }
}

/** Lo que suma y lo que resta frente a las de su grupo que cuestan casi lo mismo (±10 %). null si hay muy pocas */
export function explicarNota(b: Bike, curvas: Curvas): Explicacion | null {
  const g = tieneNota(b) ? curvaDe(b, curvas) : null;
  if (!g) return null;
  const cerca = parecidas(b, curvas);
  if (cerca.length < MIN_PARECIDAS) return null;
  const lineas: { puntos: number; texto: string }[] = [];
  for (const [k, w] of Object.entries(pesosDe(b)) as [Parte, number][]) {
    const mio = b.quality.partials[k];
    const suyos = valoresDe(cerca, k);
    if (mio == null || suyos.length < MIN_PARECIDAS) continue;
    const puntos = w * (mio - media(suyos));
    if (Math.abs(puntos) < MIN_PUNTOS) continue;
    const electronicas = cerca.filter((f) => f[2] === 1).length;
    if (k === "grupo" && puntos < 0 && b.specs.shifting === "mecanico" && electronicas >= cerca.length / 3) {
      lineas.push({ puntos, texto: `Cambio mecánico: ${electronicas} de ${cerca.length} parecidas lo llevan electrónico` });
      continue;
    }
    const n = suyos.filter((v) => (puntos > 0 ? v < mio - 0.005 : v > mio + 0.005)).length;
    if (!n) continue;
    const sin = puntos < 0 && mio === 0 && (k === "potenciometro" || k === "tija");
    const cuantas = `${n} de ${suyos.length} parecidas`;
    lineas.push({ puntos, texto: `${nombre(b, k)}: ${sin ? `${cuantas} ${n === 1 ? "lo trae" : "lo traen"}` : puntos > 0 ? `mejor que en ${cuantas}` : `${cuantas} ${n === 1 ? "va" : "van"} mejor en esto`}` });
  }
  lineas.sort((p, q) => Math.abs(q.puntos) - Math.abs(p.puntos));
  const de = (signo: 1 | -1) => lineas.filter((l) => l.puntos * signo > 0).slice(0, 3).map((l) => l.texto);
  const tipo = [
    !g.resto && DISCIPLINE_LABEL[b.specs.discipline],
    !g.resto && b.category === "bici-mtb" && ((b.specs.travelRearMm ?? 0) > 0 ? "doble suspensión" : "rígida"),
    b.electric && "eléctrica",
  ].filter(Boolean).join(", ");
  return {
    suma: de(1),
    resta: de(-1),
    con: `Comparada con ${cerca.length} bicis de su tipo${tipo ? ` (${tipo})` : ""}, de ${eur(Math.min(...cerca.map((f) => f[1])))} a ${eur(Math.max(...cerca.map((f) => f[1])))}.`,
  };
}
