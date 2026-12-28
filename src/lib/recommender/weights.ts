// Pesos del recomendador (aprobados como punto de partida el 2026-10-11). Se ajustan aquí sin tocar la lógica.
import type { LevelKey } from "./questions";
import type { ScoreKey } from "./score";

/**
 * Puntuación = 100 · (lo que ha dicho · 0,7 + calidad-precio · 0,3) (Edgar, 28-12-2026). La talla no puntúa: sin talla
 * no sale, y si es estimada o está entre dos, se avisa.
 */
export const WEIGHTS = { valor: 0.3, prioridades: 0.7 } as const;

/**
 * Cómo se reparten esos 70 según «¿Qué pesa más para ti?»: terreno y uso · lo que elige (o lo de su nivel) · presupuesto.
 * Sin respuesta, por igual.
 */
export const REPARTO = {
  igual: { terreno: 30, gustos: 30, presupuesto: 10 },
  terreno: { terreno: 45, gustos: 20, presupuesto: 5 },
  gustos: { terreno: 20, gustos: 45, presupuesto: 5 },
  bolsillo: { terreno: 25, gustos: 25, presupuesto: 20 },
} as const;

/**
 * Prioridades según el tipo de Roodador. `base`: las que cuentan si no elige ninguna (novato y curioso
 * nunca eligen). `implicitas`: se suman siempre, elija lo que elija.
 */
export const LEVEL_PRIORITIES: Record<LevelKey, { base: ScoreKey[]; implicitas: ScoreKey[] }> = {
  // Sin «ahorro» implícito (30-11-2026): el presupuesto ya dice cuánto quiere gastar; el ahorro lo da su papel
  novato: { base: ["comodidad"], implicitas: [] },
  curioso: { base: ["comodidad", "componentes"], implicitas: [] },
  avanzado: { base: ["componentes", "ligereza"], implicitas: [] },
  // El experto compite: postura deportiva, ligereza y potenciómetro. Sin componentes, para no repetir al avanzado (28-12-2026)
  experto: { base: ["rendimiento", "ligereza"], implicitas: ["potencia"] },
};

/** Multiplicador si la bici supera el presupuesto (solo «Si estiras un poco») */
export const OVER_BUDGET_FACTOR = 0.85;

/** Variantes del mismo modelo que pueden aparecer en los resultados: con 3–5 resultados, una */
export const MAX_PER_MODEL = 1;

/** Resultados de la guía: entre 3 y 5. Pasada la 3.ª, solo las que no se alejan más de maxGap puntos de la 1.ª */
export const RESULTS = { min: 3, max: 5, maxGap: 10 } as const;

/** Con menos de 3 que encajen: hasta 4 en total, de ellas 2 como mucho de «Te encajaría si…» */
export const CASI = { total: 4, max: 2 } as const;

/**
 * Papeles de los resultados (decisión de Edgar, 28-11-2026): «La que más encaja», «Si estiras un poco»,
 * «La más cómoda» (o «La más deportiva» si pidió comodidad) y «La que te ahorra dinero».
 * - gap: puntos que puede quedar por debajo de la n.º 1 una bici con papel
 * - posture: diferencia mínima de percentil de postura con la n.º 1 para ser «la más cómoda / deportiva»
 * - cheaper: «La que te ahorra dinero» cuesta como mucho este tanto por uno de la n.º 1
 * - lighterG / batteryWh: lo que cuenta como mejora clara para «Si estiras un poco»
 */
export const ROLES = { gap: 15, posture: 0.2, cheaper: 0.8, lighterG: 500, batteryWh: 100 } as const;

/** «A favor»: hasta 5 puntos. «En contra»: al menos 1 y hasta 3 */
export const PROS = { max: 5 } as const;
export const CONS = { min: 1, max: 3 } as const;

/** Valor de un dato ausente: no penaliza ni premia */
export const NEUTRAL = 0.5;
