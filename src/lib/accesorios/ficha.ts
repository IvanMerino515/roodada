// Ficha de accesorio (3-12-2026, mockup «Ficha · Wahoo ELEMNT ACE»): apartados y filas, y el «de un vistazo».
// Solo lo que dice la ficha oficial; lo que no publica la marca sale como «No publicado».
import { MISSING } from "../format";
import type { Accesorio, TipoAcc } from "./tipos";

export type S = Record<string, unknown>;
export type Fila = { label: string; valor: (s: S, a: Accesorio) => string | null; info?: string };
export type Apartado = { titulo: string; filas: { label: string; valor: string | null; info?: string }[] };

export const humano = (k: string) => (k.charAt(0).toUpperCase() + k.slice(1)).replace(/_/g, " ");
export const sino = (v: unknown) => (v === true ? "Sí" : v === false ? "No" : null);
export const lista = (v: unknown) => (Array.isArray(v) && v.length ? v.map(String).join(", ") : typeof v === "string" ? v : null);
export const num = (v: unknown, u: string) => (typeof v === "number" ? `${String(v).replace(".", ",")}${u}` : null);
export const sub = (o: unknown, k: string) => (o && typeof o === "object" ? (o as S)[k] : undefined);
/** {fijo_max: 11, solo_radar: 19} → «Fijo max: 11 h · Solo radar: 19 h»; {max: 30} → «Hasta 30 h» */
export function horas(v: unknown): string | null {
  if (typeof v === "number") return `Hasta ${v} h`;
  if (!v || typeof v !== "object") return null;
  const e = Object.entries(v as S).filter(([, x]) => typeof x === "number") as [string, number][];
  if (!e.length) return null;
  if (e.length === 1 && e[0][0] === "max") return `Hasta ${e[0][1]} h`;
  if (e.length === 2 && e.some(([k]) => k === "min") && e.some(([k]) => k === "max")) return `De ${(v as S).min} a ${(v as S).max} h`;
  return e.map(([k, x]) => `${humano(k)}: ${x} h`).join(" · ");
}
export const texto = (v: unknown) => (typeof v === "string" && v ? v : typeof v === "number" ? String(v) : null);

/**
 * Compatibilidad radar ↔ GPS (Edgar, 3-12-2026, probado en la vida real). Sale solo en la ficha, en el ⓘ de «Avisa en»,
 * en todos los radares (no en los resultados del recomendador).
 */
export const AVISO_COMPAT =
  "Se entienden con ciclocomputadores de otras marcas. Al emparejar marcas distintas (por ejemplo, un Garmin con un radar Coospo) es normal que la pantalla muestre un aviso: lo aceptas y listo, el radar te avisa igual. Lo hemos probado nosotros.";

const GENERAL: Fila[] = [
  { label: "Peso", valor: (s) => num(s.weight_g ?? null, " g") },
  { label: "Medidas", valor: (s) => (texto(s.dimensions_mm) ? `${texto(s.dimensions_mm)} mm` : null) },
  { label: "Resistencia al agua", valor: (s) => texto(s.water_rating) },
  { label: "Garantía", valor: (s) => num(s.warranty_years, s.warranty_years === 1 ? " año" : " años") },
];

const FILAS: Record<TipoAcc, { titulo: string; filas: Fila[] }[]> = {
  gps: [
    { titulo: "General", filas: [{ label: "Tipo", valor: (s) => (s.has_gps === false ? "Ciclocomputador sin GPS" : "Ciclocomputador con GPS") }, ...GENERAL] },
    { titulo: "Pantalla", filas: [
      { label: "Tamaño", valor: (s) => num(sub(s.screen, "size_in"), "″") },
      { label: "Táctil", valor: (s) => sino(sub(s.screen, "touch")) },
      { label: "Color", valor: (s) => sino(sub(s.screen, "color")) },
      { label: "Tecnología", valor: (s) => texto(sub(s.screen, "technology")) },
    ] },
    { titulo: "Batería", filas: [
      { label: "Autonomía", valor: (s) => horas(sub(s.battery, "hours")) },
      { label: "Carga", valor: (s) => texto(sub(s.battery, "charging"))?.toUpperCase() ?? null },
    ] },
    { titulo: "Navegación", filas: [
      { label: "GPS multibanda", valor: (s) => sino(s.multiband) },
      { label: "Satélites", valor: (s) => lista(s.gnss) },
      { label: "Mapas", valor: (s) => sino(s.maps) },
      { label: "Giro a giro", valor: (s) => sino(s.turn_by_turn) },
      { label: "Recalcula la ruta", valor: (s) => sino(s.rerouting) },
      { label: "Crea rutas en el aparato", valor: (s) => sino(s.on_device_routing) },
      { label: "Perfil de subidas", valor: (s) => sino(s.climb_profile) },
      { label: "Altímetro barométrico", valor: (s) => sino(s.barometric_altimeter) },
    ] },
    { titulo: "Entreno y sensores", filas: [
      { label: "Entrenos estructurados", valor: (s) => sino(s.structured_workouts) },
      { label: "Controla el rodillo", valor: (s) => sino(s.controls_trainer) },
      { label: "Avisa del radar", valor: (s) => sino(s.controls_radar) },
      { label: "Controla las luces", valor: (s) => sino(s.controls_lights) },
      { label: "Sensores", valor: (s) => lista(s.sensors_supported) },
    ] },
    { titulo: "Conexión y apps", filas: [
      { label: "Conectividad", valor: (s) => lista(s.connectivity) },
      { label: "Apps", valor: (s) => lista(s.apps) },
      { label: "Seguimiento en directo", valor: (s) => sino(s.live_tracking) },
      { label: "Detección de incidentes", valor: (s) => sino(s.incident_detection) },
      { label: "Idioma español", valor: (s) => sino(s.language_es) },
    ] },
    { titulo: "Extras", filas: [
      { label: "Memoria", valor: (s) => num(s.storage_gb, " GB") },
      { label: "Altavoz", valor: (s) => sino(s.speaker) },
      { label: "En la caja", valor: (s) => lista(s.in_box) },
    ] },
  ],
  radar: [
    { titulo: "General", filas: [{ label: "Tipo", valor: (s) => `Luz ${s.position === "delantera" ? "delantera" : "trasera"} con radar` }, ...GENERAL] },
    { titulo: "Radar", filas: [
      { label: "Detecta coches a", valor: (s) => num(s.radar_range_m, " m") },
      { label: "Avisa en", valor: (s) => lista(s.alerts_on), info: AVISO_COMPAT },
      { label: "Conectividad", valor: (s) => lista(s.connectivity) },
    ] },
    { titulo: "Luz", filas: [
      { label: "Luz máxima", valor: (s) => num(s.lumens_max, " lm") },
      { label: "Modos", valor: (s) => lista(s.modes) },
      { label: "Luz de freno", valor: (s) => sino(s.brake_light) },
      { label: "Encendido automático", valor: (s) => sino(s.auto_light) },
      { label: "Se ve de día a", valor: (s) => num(s.daylight_visible_km, " km") },
      { label: "Homologada StVZO", valor: (s) => sino(s.stvzo) },
      { label: "Cámara", valor: (s) => sino(s.camera) },
    ] },
    { titulo: "Batería", filas: [
      { label: "Autonomía", valor: (s) => horas(s.battery_hours) },
      { label: "Carga", valor: (s) => texto(s.charging) },
    ] },
    { titulo: "Montaje", filas: [
      { label: "Soporte", valor: (s) => texto(s.mount) ?? lista(s.mount_options) },
      { label: "En la caja", valor: (s) => lista(s.in_box) },
    ] },
  ],
};

export function apartados(a: Accesorio, pesoG: number | null): Apartado[] {
  const s: S = { ...a.specs, weight_g: pesoG ?? a.specs.weight_g };
  return FILAS[a.tipo].map((g) => ({ titulo: g.titulo, filas: g.filas.map((f) => ({ label: f.label, valor: f.valor(s, a), info: f.info })) }));
}
export const cuenta = (xs: Apartado[]) => {
  const f = xs.flatMap((x) => x.filas);
  return { campos: f.length, publicados: f.filter((x) => x.valor !== null).length };
};
export const valor = (v: string | null) => v ?? MISSING;

/** «De un vistazo»: lo que más pesa al elegir (chips de la ficha y línea de la tarjeta) */
export function vistazo(a: Accesorio, pesoG?: number | null): string[] {
  const s = a.specs;
  const h = (x: unknown) => { const t = horas(x); return t?.startsWith("Hasta") ? t.replace("Hasta", "hasta") : null; };
  if (a.tipo === "gps") {
    const sz = num(sub(s.screen, "size_in"), "″");
    return [
      sz ? `${sz}${sub(s.screen, "touch") === true ? " táctil" : sub(s.screen, "color") === true ? " color" : ""}` : null,
      s.maps === true ? "mapas" : null,
      h(sub(s.battery, "hours")),
      pesoG ? `${pesoG} g` : null,
    ].filter((x): x is string => !!x);
  }
  return [
    num(s.radar_range_m, " m de radar"),
    num(s.lumens_max, " lm"),
    h(s.battery_hours),
    pesoG ? `${pesoG} g` : null,
  ].filter((x): x is string => !!x);
}
