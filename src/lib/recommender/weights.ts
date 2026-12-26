// Pesos del recomendador (aprobados como punto de partida el 2026-10-11). Se ajustan aquí sin tocar la lógica.
import type { LevelKey } from "./questions";
import type { ScoreKey } from "./score";

/** Puntuación = 100 · (talla · T + calidad-precio · V + prioridades · P). Deben sumar 1. */
export const WEIGHTS = { talla: 0.25, valor: 0.2, prioridades: 0.55 } as const;

/** Valor de cada tipo de ajuste de talla */
export const SIZE_FIT_SCORE = { oficial: 1, estimada: 0.8, entre: 0.6, unica: 0.6 } as const;

/** Peso de una prioridad elegida por el usuario frente a una implícita por su nivel */
export const PRIORITY_WEIGHT = { elegida: 1, implicita: 0.5 } as const;

/**
 * Prioridades según el tipo de Roodador. `base`: las que cuentan si no elige ninguna (novato y curioso
 * nunca eligen). `implicitas`: se suman siempre con peso PRIORITY_WEIGHT.implicita.
 */
export const LEVEL_PRIORITIES: Record<LevelKey, { base: ScoreKey[]; implicitas: ScoreKey[] }> = {
  // Sin «ahorro» implícito (30-11-2026): el presupuesto ya dice cuánto quiere gastar; el ahorro lo da su papel
  novato: { base: ["comodidad"], implicitas: [] },
  curioso: { base: ["comodidad", "componentes"], implicitas: [] },
  avanzado: { base: ["componentes", "ligereza"], implicitas: [] },
  // El experto compite: además de lo que elija, cuentan la postura deportiva y el potenciómetro
  experto: { base: ["componentes", "ligereza"], implicitas: ["rendimiento", "potencia"] },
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
