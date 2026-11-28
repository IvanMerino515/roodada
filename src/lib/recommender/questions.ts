// Las preguntas de la guía, en orden: tipo de Roodador, eléctrica, presupuesto, uso, altura, detalles del uso
// (ciudad: km, cuestas y dónde la guardas; eléctrica: km por salida), tu bici actual, terreno, prioridades y filtros.
// Avanzado y experto ven además los usos detallados, la entrepierna (opcional), su bici actual (y el experto, su
// stack y reach), el terreno, las prioridades y los imprescindibles y descartes. Única fuente para el formulario,
// la URL de resultados (?uso=…&electrica=…) y el algoritmo.
import { z } from "zod";

import type { Category, Discipline } from "../catalog/types";

// Quién ve cada uso: el Roodador novato o curioso elige entre pocas opciones amplias;
// el avanzado y el experto, entre las detalladas.
export const USES = {
  carretera: { label: "Carretera", hint: "Asfalto: salidas, puertos y kilómetros", category: "bici-carretera", disciplines: ["competicion", "aero", "triatlon", "endurance"], audience: "basico" },
  "carretera-rapida": { label: "Carretera rápida", hint: "Velocidad, competición, salidas en grupo", category: "bici-carretera", disciplines: ["competicion", "aero", "triatlon"], audience: "detallado" },
  "carretera-comoda": { label: "Carretera larga y cómoda", hint: "Muchos kilómetros sin castigar la espalda", category: "bici-carretera", disciplines: ["endurance"], audience: "detallado" },
  gravel: { label: "Caminos y gravel", hint: "Asfalto y tierra en la misma salida", category: "bici-gravel", disciplines: ["gravel", "ciclocross"], audience: "todos" },
  montana: { label: "Montaña", hint: "Pistas, senderos y monte", category: "bici-mtb", disciplines: ["xc", "trail", "enduro", "descenso"], audience: "basico" },
  "montana-suave": { label: "Montaña suave", hint: "Pistas y senderos fáciles, rodar rápido", category: "bici-mtb", disciplines: ["xc"], audience: "detallado" },
  "montana-tecnica": { label: "Montaña técnica", hint: "Bajadas, raíces y piedras", category: "bici-mtb", disciplines: ["trail", "enduro", "descenso"], audience: "detallado" },
  ciudad: { label: "Ciudad y desplazamientos", hint: "Ir al trabajo, recados, día a día", category: "bici-urbana", disciplines: ["urbana", "cargo", "plegable"], audience: "todos" },
  paseo: { label: "Viajes y paseos", hint: "Rutas tranquilas, cicloturismo", category: "bici-urbana", disciplines: ["trekking"], audience: "todos" },
  infantil: { label: "Para un niño o niña", hint: "Según su altura", category: "bici-infantil", disciplines: ["infantil"], audience: "todos" },
} as const satisfies Record<string, { label: string; hint: string; category: Category; disciplines: Discipline[]; audience: "basico" | "detallado" | "todos" }>;

export type UseKey = keyof typeof USES;

export const ELECTRIC = { si: "Sí, eléctrica", no: "No, sin motor", igual: "Me da igual" } as const;
export type ElectricKey = keyof typeof ELECTRIC;

/** Tipo de Roodador (bicicletero). Cuanto más experto, más detalle se le pregunta. */
export const LEVELS = {
  novato: { label: "Roodador novato", hint: "Todavía te cuesta quitarte los ruedines: sabes montar en bici, pero entras desde cero." },
  curioso: { label: "Roodador curioso", hint: "Te empieza a picar el gusanillo: ya has rodado alguna vez y tienes ganas de hacer más rutas." },
  avanzado: { label: "Roodador avanzado", hint: "Sales 2 o 3 veces por semana, sabes lo que es un KOM/QOM y quieres mejorar lo que tienes en casa." },
  experto: { label: "Roodador experto", hint: "En tu grupeta partes el bacalao, compites y en las marchas miras a los pros de tú a tú." },
} as const;
export type LevelKey = keyof typeof LEVELS;

/** Avanzado y experto: usos detallados, prioridades y entrepierna */
export const isDetailed = (nivel: LevelKey) => nivel === "avanzado" || nivel === "experto";

export function usesFor(nivel: LevelKey): UseKey[] {
  const want = isDetailed(nivel) ? "detallado" : "basico";
  return (Object.keys(USES) as UseKey[]).filter((k) => USES[k].audience === "todos" || USES[k].audience === want);
}

export const PRIORITIES = {
  comodidad: { label: "Comodidad", hint: "Postura más erguida" },
  ligereza: { label: "Ligereza", hint: "Menos kilos que mover" },
  componentes: { label: "Mejores componentes", hint: "Cambio y frenos de gama alta" },
  ahorro: { label: "Gastar lo menos posible", hint: "Dejar margen en el presupuesto" },
  versatilidad: { label: "Versatilidad", hint: "Cubiertas anchas, sirve para más terrenos" },
  autonomia: { label: "Autonomía", hint: "Batería grande", onlyElectric: true },
  ciudad: { label: "Lista para ciudad", hint: "Luces, guardabarros, portabultos, caballete", onlyUses: ["ciudad", "paseo"] },
} as const;
export type PriorityKey = keyof typeof PRIORITIES;

export const MAX_PRIORITIES = 2;
/**
 * Presupuesto solo para la bici (en el futuro, accesorios aparte: bundles). Las recomendaciones usan hasta el 100 %;
 * solo «Si estiras un poco» puede pasarse, como mucho un 10 % o 500 €, lo que sea menor.
 */
export const BUDGET = { min: 200, max: 15000, step: 100, stretchPct: 0.1, stretchMaxEur: 500 } as const;
export const HEIGHT = { min: 90, max: 215 } as const;
/** Entrepierna: opcional, solo para avanzado y experto */
export const INSEAM = { min: 40, max: 110 } as const;

// ─── Fase 2: avanzado y experto ───

/** Terreno: cambia lo que pesa en la nota (ligereza, aerodinámica, postura, potenciómetro) */
export const TERRENOS = {
  puertos: { label: "Puertos y subidas", hint: "Lo que más cuenta es el peso" },
  llano: { label: "Llano y rápido", hint: "Rodar a alta velocidad: cuenta la aerodinámica" },
  grupeta: { label: "Grupeta", hint: "Salidas en grupo a ritmo alto" },
  competicion: { label: "Competición", hint: "Carreras y marchas a tope" },
} as const;
export type TerrenoKey = keyof typeof TERRENOS;
/** Solo se pregunta el terreno en carretera y gravel */
export const terrenoApplies = (uso?: UseKey) =>
  uso === "carretera" || uso === "carretera-rapida" || uso === "carretera-comoda" || uso === "gravel";

/** Imprescindibles: filtros duros (si se marca, las que no lo tienen no salen) */
export const IMPRESCINDIBLES = {
  electronico: "Cambio electrónico",
  carbono: "Cuadro de carbono",
  potenciometro: "Potenciómetro de serie",
  hidraulico: "Frenos de disco hidráulicos",
  tubeless: "Ruedas tubeless",
} as const;
export type ImprescindibleKey = keyof typeof IMPRESCINDIBLES;

/** Marca del grupo de transmisión (vacío = cualquiera) */
export const GRUPOS = { shimano: "Shimano", sram: "SRAM", campagnolo: "Campagnolo" } as const;
export type GrupoKey = keyof typeof GRUPOS;

/** Geometría de tu bici actual (mm), para el experto */
export const STACK = { min: 450, max: 700 } as const;
export const REACH = { min: 330, max: 450 } as const;

// ─── Fase 3: según el uso ───

/** Ciudad y paseo: km al día (ida y vuelta) */
export const KM_DIA = {
  corto: { label: "Menos de 5 km", km: 3 },
  medio: { label: "De 5 a 15 km", km: 10 },
  largo: { label: "Más de 15 km", km: 20 },
} as const;
export type KmDiaKey = keyof typeof KM_DIA;

export const CUESTAS = { si: "Sí, hay cuestas", no: "No, es llano" } as const;
export type CuestasKey = keyof typeof CUESTAS;

export const GUARDAR = {
  garaje: { label: "Garaje o trastero", hint: "Sin subirla a mano" },
  ascensor: { label: "En casa, con ascensor", hint: "" },
  escaleras: { label: "Hay que subirla por escaleras", hint: "O llevarla en el tren o a la oficina" },
} as const;
export type GuardarKey = keyof typeof GUARDAR;
export const usoCiudad = (uso?: UseKey) => uso === "ciudad" || uso === "paseo";

/** Eléctrica: km por salida, para cruzarlo con la autonomía que publica la marca */
export const SALIDA_KM = [30, 60, 100, 150] as const;

const keys = <T extends object>(o: T) => Object.keys(o) as [keyof T & string, ...(keyof T & string)[]];

export const answersSchema = z.object({
  uso: z.enum(keys(USES)),
  electrica: z.enum(keys(ELECTRIC)),
  presupuesto: z.coerce.number().int().min(BUDGET.min).max(BUDGET.max),
  altura: z.coerce.number().int().min(HEIGHT.min).max(HEIGHT.max),
  nivel: z.enum(keys(LEVELS)),
  prioridades: z.array(z.enum(keys(PRIORITIES))).max(MAX_PRIORITIES),
  entrepierna: z.coerce.number().int().min(INSEAM.min).max(INSEAM.max).optional(),
  // Fase 2 (avanzado y experto)
  bici: z.string().regex(/^[a-z0-9-]{1,120}$/).optional(),
  stack: z.coerce.number().int().min(STACK.min).max(STACK.max).optional(),
  reach: z.coerce.number().int().min(REACH.min).max(REACH.max).optional(),
  terreno: z.enum(keys(TERRENOS)).optional(),
  imprescindibles: z.array(z.enum(keys(IMPRESCINDIBLES))).default([]),
  grupo: z.array(z.enum(keys(GRUPOS))).default([]),
  descartar: z.array(z.string().regex(/^[a-z0-9-]{1,60}$/)).max(30).default([]),
  // Fase 3 (según el uso)
  km: z.enum(keys(KM_DIA)).optional(),
  cuestas: z.enum(keys(CUESTAS)).optional(),
  guardar: z.enum(keys(GUARDAR)).optional(),
  salida: z.coerce.number().int().min(10).max(300).optional(),
});

type Parsed = z.infer<typeof answersSchema>;
/** Las listas de la fase 2 son opcionales al construir respuestas a mano (pruebas, guía): vacías = sin filtro */
export type Answers = Omit<Parsed, "imprescindibles" | "grupo" | "descartar"> &
  Partial<Pick<Parsed, "imprescindibles" | "grupo" | "descartar">>;

/** Lee las respuestas de la URL. Devuelve null si falta o sobra algo (se vuelve a la guía). */
export function parseAnswers(params: Record<string, string | string[] | undefined>): Answers | null {
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const prioridades = one(params.prioridades);
  const list = (v: string | string[] | undefined) => (one(v) ? one(v)!.split(",").filter(Boolean) : []);
  const parsed = answersSchema.safeParse({
    uso: one(params.uso),
    electrica: one(params.electrica),
    presupuesto: one(params.presupuesto),
    altura: one(params.altura),
    nivel: one(params.nivel),
    prioridades: prioridades ? prioridades.split(",").filter(Boolean) : [],
    entrepierna: one(params.entrepierna) || undefined,
    bici: one(params.bici) || undefined,
    stack: one(params.stack) || undefined,
    reach: one(params.reach) || undefined,
    terreno: one(params.terreno) || undefined,
    imprescindibles: list(params.imprescindibles),
    grupo: list(params.grupo),
    descartar: list(params.descartar),
    km: one(params.km) || undefined,
    cuestas: one(params.cuestas) || undefined,
    guardar: one(params.guardar) || undefined,
    salida: one(params.salida) || undefined,
  });
  if (!parsed.success) return null;
  // Listas vacías fuera: sin filtro es lo mismo que no decir nada
  const out: Answers = { ...parsed.data };
  for (const k of ["imprescindibles", "grupo", "descartar"] as const) if (!out[k]?.length) delete out[k];
  return out;
}

export function answersToSearch(a: Answers): string {
  const p = new URLSearchParams({
    uso: a.uso,
    electrica: a.electrica,
    presupuesto: String(a.presupuesto),
    altura: String(a.altura),
    nivel: a.nivel,
  });
  if (a.prioridades.length) p.set("prioridades", a.prioridades.join(","));
  if (a.entrepierna) p.set("entrepierna", String(a.entrepierna));
  for (const k of ["bici", "stack", "reach", "terreno", "km", "cuestas", "guardar", "salida"] as const) if (a[k]) p.set(k, String(a[k]));
  for (const k of ["imprescindibles", "grupo", "descartar"] as const) if (a[k]?.length) p.set(k, a[k]!.join(","));
  return p.toString();
}

/** Prioridades que tienen sentido para estas respuestas (autonomía solo con eléctricas, etc.) */
export function availablePriorities(uso: UseKey, electrica: ElectricKey): PriorityKey[] {
  return (Object.keys(PRIORITIES) as PriorityKey[]).filter((k) => {
    const p = PRIORITIES[k] as { onlyElectric?: boolean; onlyUses?: readonly string[] };
    if (p.onlyElectric && electrica === "no") return false;
    if (p.onlyUses && !p.onlyUses.includes(uso)) return false;
    return true;
  });
}
