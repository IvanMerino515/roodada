// Ficha de relojes (mockup de Edgar `mockup_ficha_relojes_v1.html`, aprobado el 14-12-2026; tickets T18-T23 de
// PROTOCOLO_recaptura_relojes_v0.2). Claves nuevas del schema y, si faltan, las antiguas. Sin dato no hay fila; un «false»
// sale como «No». El selector «Tamaño de esfera» vive en la página y no depende de esto. Funciones puras.
import { explica, filasGps, lista, mayuscula, nombres, num, pais, sino, sub, temperatura, texto, type Fila, type S } from "../accesorios/ficha";

/** 384 → «Hasta 16 días»; por debajo de dos días, en horas */
export const dias = (h: unknown) => (typeof h !== "number" ? null : h < 48 ? `Hasta ${num(h, " h")}` : `Hasta ${num(Math.round(h / 2.4) / 10, " días")}`);
export const horasReloj = (s: S) => s.battery_hours_smartwatch ?? (typeof s.battery_smartwatch_days === "number" ? s.battery_smartwatch_days * 24 : null);
const hasta = (h: unknown) => (typeof h === "number" ? `Hasta ${num(h, " h")}` : null);
/** «otro» es un hueco del schema, no un material */
const material = (v: unknown) => (v === "otro" ? null : mayuscula(nombres(v)));
export const pantalla = (s: S) => nombres(s.screen_technology ?? sub(s.screen, "technology"));
export const pulgadas = (s: S) => num(s.screen_size_in ?? sub(s.screen, "size_in"), "″");

/** Sistemas propios de cada marca: dato comparable, nombre comercial y qué es */
const SISTEMAS: { label: string; campo: string; nombre: string; info: string }[] = [
  { label: "Preparación", campo: "has_readiness_score", nombre: "readiness_score_system", info: "Una nota de lo recuperado que estás y de si tu cuerpo está listo para entrenar fuerte. Cada marca la calcula a su manera." },
  { label: "Carga de entrenamiento", campo: "has_training_load", nombre: "training_load_system", info: "Suma el esfuerzo de tus entrenos para que veas si haces demasiado o demasiado poco." },
  { label: "Tiempo de recuperación", campo: "has_recovery_time", nombre: "recovery_time_system", info: "Te orienta sobre cuánto descansar antes del siguiente entreno fuerte." },
  { label: "Estado de la VFC", campo: "has_hrv_status", nombre: "hrv_system", info: "VFC es la variabilidad de la frecuencia cardíaca (HRV en inglés): cuánto cambia el tiempo entre latidos. Ayuda a ver si estás descansado o cargado." },
  { label: "Estrés", campo: "has_stress_score", nombre: "stress_system", info: "Estima tu nivel de estrés a lo largo del día a partir del pulso." },
  { label: "Calidad del sueño", campo: "has_sleep_score", nombre: "sleep_score_system", info: "Una nota de lo bien que has dormido." },
];

/** Qué aguanta cada nivel de ATM (T18, tabla aprobada por Edgar el 14-12-2026). En la ficha solo sale el suyo, en el ⓘ (Edgar, 20-12) */
const ATM: [number, string][] = [
  [3, "Salpicaduras y lluvia. No sirve para nadar."],
  [5, "Natación en superficie y ducha."],
  [10, "Natación y snorkel. No sirve para bucear."],
  [20, "Buceo recreativo poco profundo."],
  [100, "Buceo profesional."],
];
function queAguanta(s: S): string | null {
  const atm = s.water_rating_atm;
  if (typeof atm !== "number") return null;
  // Los ordenadores de buceo de 10 ATM (Descent G2, Suunto Ocean) sí bucean: la regla general no vale para ellos
  const bucea = atm < 20 && /buceo/i.test(`${texto(s.water_rating) ?? ""} ${texto(sub(s.notas_campo, "water_rating_atm")) ?? ""}`);
  const uso = bucea ? "Está hecho para bucear, según la marca." : ATM.findLast(([n]) => n <= atm)?.[1];
  return uso ? `¿Qué aguanta? ${uso}` : null;
}

/** Los que tienen fila propia no se repiten en «Otros sensores» */
const CON_FILA = new Set(["pulso óptico", "spo2", "ecg", "brújula", "barómetro"]);
const DEPORTES: [string, string][] = [["swim", "natación"], ["golf", "golf"], ["ski", "esquí"], ["rowing", "remo"]];

const MULTIBANDA = filasGps("Navegación").find((f) => f.campo === "multiband");

export const RELOJ: { titulo: string; filas: Fila[] }[] = [
  { titulo: "General", filas: [
    { label: "Tipo", valor: (s) => mayuscula(texto(s.tipo_wearable)) ?? "Reloj" },
    { label: "Diámetro de la esfera", campo: "case_size_mm", valor: (s) => { const t = texto(s.talla); return t && /mm/.test(t) ? t : num(s.case_size_mm, " mm"); } },
    { label: "Talla de la correa", campo: "strap_size", valor: (s) => { const t = texto(s.talla); return t && !/mm/.test(t) ? t : texto(s.strap_size); } },
    { label: "Peso", campo: "weight_g", valor: (s) => num(s.weight_g, " g (con correa)"), info: (s) => texto(s.weight_nota) },
    { label: "Medidas", campo: "dimensions_mm", valor: (s) => (texto(s.dimensions_mm) ? `${texto(s.dimensions_mm)} mm` : null) },
    { label: "Caja", campo: "case_material", valor: (s) => material(s.case_material) },
    { label: "Bisel", campo: "bezel_material", valor: (s) => mayuscula(texto(s.bezel_material) ?? texto(s.bezel)) },
    { label: "Cristal", campo: "lens", valor: (s) => texto(s.lens) },
    { label: "Correa", campo: "strap_material", valor: (s) => texto(s.strap) ?? material(s.strap_material) },
    { label: "Ancho de la correa", campo: "strap_width_mm", valor: (s) => num(s.strap_width_mm, " mm") },
    { label: "Cierre rápido", campo: "quick_release", valor: (s) => sino(s.quick_release) },
    { label: "Temperatura de uso", campo: "operating_temp_c", valor: (s) => temperatura(s.operating_temp_c) },
    { label: "Norma militar", campo: "military_standard", valor: (s) => texto(s.military_standard) },
    { label: "Garantía", campo: "warranty_years", valor: (s) => num(s.warranty_years, s.warranty_years === 1 ? " año" : " años") },
    { label: "Fabricado en", campo: "made_in", valor: (s) => pais(s.made_in) },
  ] },
  { titulo: "Pantalla", filas: [
    { label: "Tecnología", campo: "screen_technology", valor: pantalla },
    { label: "Color", campo: "screen_color", valor: (s) => { const c = s.screen_color ?? sub(s.screen, "color"); return c === true ? "Color" : c === false ? "Sin color" : null; } },
    { label: "Tamaño", campo: "screen_size_in", valor: pulgadas },
    { label: "Táctil", campo: "screen_touch", valor: (s) => sino(s.screen_touch ?? sub(s.screen, "touch")) },
    { label: "Siempre encendida", campo: "screen_always_on", valor: (s) => sino(s.screen_always_on),
      info: explica("screen_always_on", "Puede enseñar la hora y los datos sin apagarse. Con esta opción activada, la batería dura menos.", "La pantalla se apaga y se enciende al girar la muñeca o tocarla.") },
    { label: "Resolución", campo: "screen_resolution", valor: (s) => { const t = texto(s.screen_resolution ?? sub(s.screen, "resolution")); return t ? `${t.replace(/\s*(píxeles|px)$/i, "")} px` : null; } },
    { label: "Botones", campo: "buttons_count", valor: (s) => num(s.buttons_count, "") },
  ] },
  { titulo: "Batería", filas: [
    { label: "Modo reloj", campo: "battery_hours_smartwatch", valor: (s) => dias(horasReloj(s)) },
    { label: "Con GPS", campo: "battery_hours_gps", valor: (s) => hasta(s.battery_hours_gps),
      info: (s) => texto(s.battery_hours_nota)?.replace(/\s*Consulta los detalles\.?$/, "") ?? null },
    { label: "Con GPS y música", campo: "battery_hours_gps_music", valor: (s) => hasta(s.battery_hours_gps_music) },
    { label: "Ahorro de energía", campo: "battery_hours_saver", valor: (s) => dias(s.battery_hours_saver) },
    { label: "Capacidad", campo: "battery_mah", valor: (s) => num(s.battery_mah, " mAh") },
    { label: "Carga solar", campo: "battery_solar", valor: (s) => sino(s.battery_solar ?? sub(s.battery, "solar")) },
    { label: "Carga", campo: "charging", valor: (s) => nombres(s.charging) },
  ] },
  { titulo: "Resistencia al agua", filas: [
    // 1 ATM = 10 m de presión: «10 ATM · 100 m» en todos, lo escriba la marca como lo escriba (WR50, «100 m», «5 ATM»…)
    { label: "ATM", campo: "water_rating_atm", valor: (s) => (typeof s.water_rating_atm === "number" ? `${s.water_rating_atm} ATM · ${s.water_rating_atm * 10} m` : texto(s.water_rating_text) ?? texto(s.water_rating)), info: queAguanta },
    { label: "Norma", campo: "water_rating_iso", valor: (s) => texto(s.water_rating_iso)?.toUpperCase().replace(/^ISO(?=\d)/, "ISO ") ?? null },
  ] },
  { titulo: "Navegación", filas: [
    // Una sola fila (Edgar, 20-12-2026): quien tiene multibanda ya tiene GPS
    { label: "GPS", campo: "multiband_gnss", valor: (s) => (s.has_gps === true && s.multiband === true ? "Sí, multibanda" : sino(s.has_gps)),
      info: (s) => (s.has_gps === false ? "No tiene GPS propio." : typeof MULTIBANDA?.info === "function" ? MULTIBANDA.info(s) : null) },
    ...filasGps("Navegación").filter((f) => f !== MULTIBANDA),
    { label: "Seguir un track", campo: "breadcrumb_navigation", valor: (s) => sino(s.breadcrumb_navigation),
      info: explica("breadcrumb_navigation", "Enseña el recorrido como una línea y ves si vas por ella o te has salido. No hace falta que tenga mapas.", "No enseña la línea del recorrido en la pantalla.") },
    { label: "Brújula", campo: "compass", valor: (s) => sino(s.compass) },
  ] },
  { titulo: "Entreno y sensores", filas: [
    { label: "Pulso óptico", campo: "has_optical_hr", valor: (s) => sino(s.has_optical_hr),
      info: explica("has_optical_hr", "Mide el pulso en la muñeca, sin banda en el pecho.", "No mide el pulso en la muñeca.") },
    { label: "SpO2", campo: "has_spo2", valor: (s) => sino(s.has_spo2),
      info: explica("has_spo2", "Estima el oxígeno en sangre desde la muñeca.", "No mide el oxígeno en sangre.") },
    { label: "ECG", campo: "has_ecg", valor: (s) => sino(s.has_ecg),
      info: explica("has_ecg", "Puede hacer un electrocardiograma desde la muñeca.", "No hace electrocardiogramas.") },
    { label: "Otros sensores", campo: "sensors", valor: (s) => (Array.isArray(s.sensors) ? mayuscula(lista(s.sensors.filter((x) => !CON_FILA.has(String(x))))) : null) },
    { label: "Fases del sueño", campo: "sleep_stages", valor: (s) => sino(s.sleep_stages) },
    { label: "Salud femenina", campo: "women_health", valor: (s) => sino(s.women_health) },
    { label: "Entrenos estructurados", campo: "structured_workouts", valor: (s) => sino(s.structured_workouts) },
    { label: "VO2 máx.", valor: (s) => (Array.isArray(s.metrics) && s.metrics.includes("vo2max") ? "Sí" : null),
      info: "Estima el oxígeno máximo que tu cuerpo aprovecha en un esfuerzo: una medida de tu forma física." },
    { label: "Deportes", campo: "sport_profiles", valor: (s) => {
      if (!Array.isArray(s.sport_profiles)) return null; // Polar no publica la lista: «Natación» a secas engañaría
      const xs = [...s.sport_profiles.map(String), ...DEPORTES.filter(([k]) => s[k] === true).map(([, n]) => n)];
      return mayuscula(lista([...new Set(xs)]));
    } },
    { label: "Sensores externos", campo: "external_sensors_supported", valor: (s) => mayuscula(nombres(s.external_sensors_supported)) },
  ] },
  { titulo: "Recuperación", filas: SISTEMAS.map(({ label, campo, nombre, info }) => ({
    // «Sí (Training Load)»: el dato comparable con el nombre que le da la marca
    label, campo, info, valor: (s: S) => (s[campo] === true && texto(s[nombre]) ? `Sí (${texto(s[nombre])})` : sino(s[campo])),
  })) },
  { titulo: "Conexión y apps", filas: [
    { label: "Conectividad", campo: "connectivity", valor: (s) => nombres(s.connectivity) },
    { label: "Pago sin contacto", campo: "payment_nfc", valor: (s) => ((s.payment_nfc ?? s.payments) === true && texto(s.payment_nfc_name) ? `Sí (${texto(s.payment_nfc_name)})` : sino(s.payment_nfc ?? s.payments)) },
    { label: "Música en el reloj", campo: "music_storage", valor: (s) => sino(s.music_storage ?? s.music), info: (s) => mayuscula(texto(s.music_system)) },
    { label: "Música en streaming", campo: "music_streaming", valor: (s) => sino(s.music_streaming) },
    { label: "Llamadas", campo: "phone_calls", valor: (s) => sino(s.phone_calls ?? s.calls) },
    { label: "Asistente de voz", campo: "voice_assistant", valor: (s) => sino(s.voice_assistant) },
    { label: "Tienda de apps", campo: "app_store", valor: (s) => sino(s.app_store) },
    { label: "Seguimiento en directo", campo: "live_tracking", valor: (s) => sino(s.live_tracking) },
    { label: "Idioma español", campo: "language_es", valor: (s) => sino(s.language_es) ?? "No especificado por el fabricante",
      info: (s) => (typeof s.language_es === "boolean" ? null : "El fabricante no indica si la interfaz está en español.") },
  ] },
  { titulo: "Extras", filas: [
    { label: "Detección de incidentes", campo: "incident_detection", valor: (s) => sino(s.incident_detection) },
    { label: "Detección de caídas", campo: "fall_detection", valor: (s) => sino(s.fall_detection) },
    { label: "Aviso de emergencia", campo: "emergency_sos", valor: (s) => sino(s.emergency_sos), info: (s) => texto(s.safety_features) },
    { label: "Linterna", campo: "flashlight", valor: (s) => sino(s.flashlight) },
    { label: "Altavoz", campo: "speaker", valor: (s) => sino(s.speaker) },
    { label: "Micrófono", campo: "microphone", valor: (s) => sino(s.microphone) },
    { label: "Comandos de voz", campo: "voice_commands", valor: (s) => sino(s.voice_commands) },
    { label: "Memoria", campo: "storage_gb", valor: (s) => num(s.storage_gb, " GB") },
    { label: "RAM", campo: "ram_gb", valor: (s) => num(s.ram_gb, " GB") },
    { label: "En la caja", campo: "in_box", valor: (s) => lista(s.in_box) },
  ] },
];

/** «Además este dispositivo tiene…» (T21): los sistemas propios de la marca con su explicación para el ⓘ (Edgar, 20-12-2026) */
export function sistemasPropios(s: S): { nombre: string; info: string }[] {
  const xs = SISTEMAS.flatMap(({ label, nombre, info }) => { const n = texto(s[nombre]); return n ? [{ nombre: n, info: `${label}. ${info}` }] : []; });
  const subidas = texto(s.climb_profile_name);
  return subidas ? [...xs, { nombre: subidas, info: "Asistente de subidas. Detecta cada subida de la ruta y, al empezarla, abre una pantalla solo para ella." }] : xs;
}
