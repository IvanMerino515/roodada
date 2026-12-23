// Ficha de accesorio (3-12-2026, mockup «Ficha · Wahoo ELEMNT ACE»): apartados y filas, y el «de un vistazo».
// Solo lo que dice la ficha oficial; lo que no publica la marca sale como «No publicado».
import { MISSING } from "../format";
import { explicacionIP, valorIP } from "../productos/ip";
import type { Discrepancia } from "../productos/tipos";
import type { Accesorio } from "./tipos";

export type S = Record<string, unknown>;
export type Fila = { label: string; valor: (s: S, a: Accesorio) => string | null; info?: string | ((s: S) => string | null); /** Clave del schema: sus notas y discrepancias van al ⓘ */ campo?: string };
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

/** Valores de la base → como se escriben en la web (enums en minúsculas y textos de pantalla en inglés) */
const NOMBRES: Record<string, string> = {
  gps: "GPS", glonass: "GLONASS", galileo: "Galileo", beidou: "BeiDou", qzss: "QZSS",
  bluetooth: "Bluetooth", wifi: "Wi-Fi", nfc: "NFC", lte: "LTE", movil: "Datos móviles", "ant+": "ANT+",
  "usb-c": "USB-C", "micro-usb": "Micro-USB", "cable-propio": "Cable propio",
  cambio_electronico: "cambio electrónico", ebike: "e-bike", camara: "cámara", presion_neumaticos: "presión de neumáticos",
  fc_externa: "banda de pulso", foot_pod: "sensor de zancada", temperatura_ambiente: "temperatura ambiente",
  amoled: "AMOLED", mip: "MIP", lcd: "LCD", microled: "MicroLED", "e-ink": "Tinta electrónica", plastico: "plástico", ceramica: "cerámica",
  "bryton active": "Bryton Active", "connect iq": "Connect IQ", "garmin connect": "Garmin Connect",
  "hammerhead companion": "Hammerhead Companion", "hammerhead dashboard": "Hammerhead Dashboard", "igpsport app": "iGPSPORT",
  komoot: "Komoot", onelapfit: "OneLapFit", relive: "Relive", "ride with gps": "Ride with GPS", ridewithgps: "Ride with GPS",
  "sigma data center": "Sigma Data Center", "sigma ride": "Sigma Ride", strava: "Strava", trailforks: "Trailforks",
  trainingpeaks: "TrainingPeaks", wahoo: "Wahoo", waze: "Waze",
  transflective: "Transflectiva", transmissive: "Transmisiva", "color tft lcd": "TFT LCD a color", "color tft lcd screen": "TFT LCD a color",
  "color tft touch screen": "TFT táctil a color", "color tft capacitive touch screen": "TFT táctil capacitiva a color",
  "color tft mip touch screen": "TFT MIP táctil a color", "high reflectance color tft lcd": "TFT LCD a color de alta reflectancia",
  "mono lcd": "LCD monocromo", "segment type htn lcd": "LCD HTN de segmentos",
};
export const nombres = (v: unknown) => (Array.isArray(v) ? lista(v.map((x) => NOMBRES[String(x).toLowerCase()] ?? x)) : typeof v === "string" && v ? (NOMBRES[v.toLowerCase()] ?? v) : null);

export const mayuscula = (t: string | null) => t && t.charAt(0).toUpperCase() + t.slice(1);

export const FALTA_IDIOMA = "No especificado por el fabricante";

/** Horas de un ciclocomputador: clave nueva o antigua */
export const horasGps = (s: S) => s.battery_hours ?? sub(s.battery, "hours");
export const esColor = (s: S): boolean | null => {
  if (s.screen_type === "color" || s.screen_type === "monocromo") return s.screen_type === "color";
  const c = sub(s.screen, "color");
  return typeof c === "boolean" ? c : null;
};
export const temperatura = (v: unknown) => {
  const [min, max] = [sub(v, "min"), sub(v, "max")];
  return typeof min === "number" && typeof max === "number" ? `De ${min} a ${max} °C` : null;
};
export const pais = (v: unknown) => (typeof v === "string" && /^[A-Z]{2}$/.test(v) ? (new Intl.DisplayNames("es", { type: "region" }).of(v) ?? v) : null);

const GENERAL: Fila[] = [
  { label: "Peso", valor: (s) => num(s.weight_g ?? null, " g") },
  { label: "Medidas", valor: (s) => (texto(s.dimensions_mm) ? `${texto(s.dimensions_mm)} mm` : null) },
  { label: "Resistencia al agua", valor: (s) => texto(s.water_rating) },
  { label: "Garantía", valor: (s) => num(s.warranty_years, s.warranty_years === 1 ? " año" : " años") },
];

/** ⓘ de «Navegación» (Edgar, 18-12-2026): qué quiere decir cada dato, según sea «Sí» o «No». Definiciones del schema de datos. */
const SIN_GPS = "No tiene GPS: no sabe dónde estás, así que no puede enseñarte mapas ni guiarte por una ruta.";
const DE_RUTA = new Set(["maps", "turn_by_turn", "rerouting", "on_device_routing"]);
export const explica = (campo: string, si: string, no: string) => (s: S) =>
  s[campo] === true ? si : s[campo] === false ? (s.has_gps === false && DE_RUTA.has(campo) ? SIN_GPS : no) : null;

const FILAS: Record<"gps" | "radar", { titulo: string; filas: Fila[] }[]> = {
  // Ciclocomputadores (mockup de Edgar del 12-12-2026, tickets T1-T13): claves nuevas del schema y, si faltan, las antiguas
  gps: [
    { titulo: "General", filas: [
      { label: "Tipo", valor: (s) => (s.has_gps === false ? "Ciclocomputador sin GPS" : "Ciclocomputador con GPS") },
      { label: "Peso", valor: (s) => num(s.weight_g ?? null, " g"), info: (s) => texto(s.peso_nota) },
      { label: "Medidas", campo: "dimensions_mm", valor: (s) => (texto(s.dimensions_mm) ? `${texto(s.dimensions_mm)} mm` : null) },
      {
        label: "Resistencia al agua",
        campo: "water_rating",
        valor: (s) => { const t = texto(s.water_rating); return t ? valorIP(t) : null; },
        info: (s) => [explicacionIP(s.water_rating), texto(s.water_rating_nota)].filter(Boolean).join(" ") || null,
      },
      { label: "Garantía", campo: "warranty_years", valor: (s) => num(s.warranty_years, s.warranty_years === 1 ? " año" : " años") },
      { label: "Temperatura de uso", campo: "operating_temp_c", valor: (s) => temperatura(s.operating_temp_c) },
      { label: "Material", campo: "material", valor: (s) => mayuscula(texto(s.material)) },
      { label: "Fabricado en", campo: "made_in", valor: (s) => pais(s.made_in) },
    ] },
    { titulo: "Pantalla", filas: [
      { label: "Tamaño", campo: "screen_size_in", valor: (s) => num(s.screen_size_in ?? sub(s.screen, "size_in"), "″") },
      { label: "Táctil", campo: "screen_touch", valor: (s) => sino(s.screen_touch ?? sub(s.screen, "touch")) },
      { label: "Color", campo: "screen_type", valor: (s) => { const c = esColor(s); return c === null ? null : c ? "Color" : "Monocromo"; } },
      { label: "Tecnología", campo: "screen_technology", valor: (s) => nombres(s.screen_technology ?? sub(s.screen, "technology")) },
      { label: "Resolución", campo: "screen_resolution", valor: (s) => { const t = texto(s.screen_resolution ?? sub(s.screen, "resolution")); return t ? `${t} px` : null; } },
      { label: "Botones", campo: "buttons_count", valor: (s) => num(s.buttons_count ?? s.buttons, "") },
      { label: "Campos por página", campo: "data_fields_per_page", valor: (s) => num(s.data_fields_per_page, "") },
    ] },
    { titulo: "Batería", filas: [
      {
        label: "Tipo",
        campo: "battery_kind",
        valor: (s) => (s.battery_kind === "pila" ? ["Pila", texto(s.battery_model)].filter(Boolean).join(" · ") : s.battery_kind === "recargable" ? "Recargable" : texto(sub(s.battery, "type"))),
        // Con pila no hay fila de autonomía: la duración que da la marca va aquí
        info: (s) => (s.battery_kind === "pila" ? texto(s.battery_hours_nota) : null),
      },
      {
        label: "Autonomía",
        campo: "battery_hours",
        valor: (s) => horas(horasGps(s)),
        info: (s) => texto(s.battery_hours_nota)?.replace(" (ver discrepancia)", "") ?? null,
      },
      { label: "Capacidad", campo: "battery_mah", valor: (s) => (typeof s.battery_mah === "number" ? `${s.battery_mah.toLocaleString("es-ES", { useGrouping: "always" })} mAh` : null) },
      { label: "Carga solar", campo: "battery_solar", valor: (s) => sino(s.battery_solar ?? sub(s.battery, "solar")) },
      { label: "Carga", campo: "charging", valor: (s) => nombres(s.charging ?? sub(s.battery, "charging")) },
    ] },
    { titulo: "Navegación", filas: [
      { label: "GPS multibanda", campo: "multiband", valor: (s) => sino(s.multiband),
        info: explica("multiband", "Recibe dos frecuencias de cada satélite, no una. La posición es más precisa entre edificios altos, en bosques cerrados y en valles.", "Usa una sola frecuencia de cada satélite. Funciona bien a cielo abierto, pero puede perder precisión entre edificios altos o en bosques cerrados.") },
      { label: "Satélites", campo: "gnss", valor: (s) => nombres(s.gnss),
        info: () => "Sistemas de satélites que usa para saber dónde estás. Cuantos más, más fácil es que mantenga la señal." },
      { label: "Mapas", campo: "maps", valor: (s) => sino(s.maps),
        info: explica("maps", "Enseña un mapa en la pantalla, con calles y caminos, y ves dónde estás en él.", "No enseña un mapa con calles y caminos en la pantalla.") },
      { label: "Giro a giro", campo: "turn_by_turn", valor: (s) => sino(s.turn_by_turn),
        info: explica("turn_by_turn", "Cuando sigues una ruta, te avisa en la pantalla de cada giro antes de llegar.", "No te avisa de los giros cuando sigues una ruta.") },
      { label: "Recalcula la ruta", campo: "rerouting", valor: (s) => sino(s.rerouting),
        info: explica("rerouting", "Si te sales de la ruta, calcula otro camino para volver a ella o llegar al destino.", "Si te sales de la ruta, no calcula otro camino: tienes que volver a ella por tu cuenta.") },
      { label: "Crea rutas en el aparato", campo: "on_device_routing", valor: (s) => sino(s.on_device_routing),
        info: explica("on_device_routing", "Puedes crear una ruta en el propio aparato, sin usar el móvil ni el ordenador.", "No puedes crear una ruta en el propio aparato.") },
      // Perfil y asistente son cosas distintas (Edgar, 11, 14 y 18-12-2026): nunca se deduce uno del otro
      { label: "Perfil de altura de la ruta", campo: "elevation_graph", valor: (s) => sino(s.elevation_graph),
        info: explica("elevation_graph", "Enseña una gráfica continua con todas las subidas y bajadas de la ruta y en qué punto estás. No es lo mismo que el asistente de subidas, que abre una pantalla para cada subida.", "No enseña la gráfica con las subidas y bajadas de la ruta.") },
      {
        label: "Asistente de subidas (ClimbPro, iClimb, Summit…)",
        campo: "climb_profile",
        valor: (s) => (s.climb_profile === true && texto(s.climb_profile_name) ? `Sí · ${texto(s.climb_profile_name)}` : sino(s.climb_profile)),
        info: explica("climb_profile", "Detecta cada subida de la ruta y, al empezarla, abre una pantalla solo para ella con lo que te falta hasta la cima, el desnivel y la pendiente. No es lo mismo que el perfil de altura, que es la gráfica de toda la ruta.", "No detecta las subidas ni abre una pantalla dedicada a cada una."),
      },
      { label: "Altímetro barométrico", campo: "barometric_altimeter", valor: (s) => sino(s.barometric_altimeter),
        info: explica("barometric_altimeter", "Mide la altitud con un sensor de presión del aire: el desnivel y la pendiente salen más precisos que solo con GPS.", "No lleva sensor de presión del aire para medir la altitud.") },
    ] },
    { titulo: "Entreno y sensores", filas: [
      { label: "Entrenos estructurados", campo: "structured_workouts", valor: (s) => sino(s.structured_workouts) },
      { label: "Controla el rodillo", campo: "controls_trainer", valor: (s) => sino(s.controls_trainer) },
      { label: "Avisa del radar", campo: "controls_radar", valor: (s) => sino(s.controls_radar) },
      { label: "Controla las luces", campo: "controls_lights", valor: (s) => sino(s.controls_lights) },
      { label: "Sensores", campo: "sensors_supported", valor: (s) => mayuscula(nombres(s.sensors_supported)) },
      { label: "Conexión de sensores", campo: "sensor_link", valor: (s) => (s.sensor_link === "cable" ? "Por cable" : s.sensor_link === "inalambrico" ? "Inalámbrica" : null) },
      { label: "Otros dispositivos", campo: "connected_devices", valor: (s) => mayuscula(nombres(s.connected_devices)) },
      { label: "Sensor de viento", campo: "wind_sensor", valor: (s) => sino(s.wind_sensor) },
    ] },
    { titulo: "Conexión y apps", filas: [
      { label: "Conectividad", campo: "connectivity", valor: (s) => nombres(s.connectivity) },
      { label: "Apps", campo: "apps", valor: (s) => nombres(s.apps) },
      { label: "Seguimiento en directo", campo: "live_tracking", valor: (s) => sino(s.live_tracking) },
      { label: "Detección de incidentes", campo: "incident_detection", valor: (s) => sino(s.incident_detection) },
      { label: "Comunicador satelital", campo: "satellite_messenger_compatible", valor: (s) => ((s.satellite_messenger_compatible ?? s.inreach_compatible) === true ? "Compatible" : sino(s.satellite_messenger_compatible ?? s.inreach_compatible)) },
      {
        // La única fila que sale sin dato (Edgar, 11-12-2026)
        label: "Idioma español",
        campo: "language_es",
        valor: (s) => sino(s.language_es) ?? FALTA_IDIOMA,
        info: (s) => (typeof s.language_es === "boolean" ? null : "El fabricante no indica si la interfaz está en español."),
      },
    ] },
    { titulo: "Extras", filas: [
      // Sin gigas, a veces hay nota: «Memoria de 750 h de historial» (notas_campo.storage_gb)
      { label: "Memoria", campo: "storage_gb", valor: (s) => num(s.storage_gb, " GB") ?? texto(sub(s.notas_campo, "storage_gb")) },
      { label: "RAM", campo: "ram_gb", valor: (s) => num(s.ram_gb, " GB") },
      { label: "Altavoz", campo: "speaker", valor: (s) => sino(s.speaker) },
      { label: "Micrófono", campo: "microphone", valor: (s) => sino(s.microphone) },
      { label: "Comandos de voz", campo: "voice_commands", valor: (s) => sino(s.voice_commands) },
      { label: "Pago sin contacto", campo: "contactless_payment", valor: (s) => sino(s.contactless_payment ?? s.garmin_pay) },
      { label: "Soporte", campo: "mount", valor: (s) => texto(s.mount) },
      { label: "En la caja", campo: "in_box", valor: (s) => lista(s.in_box) },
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

/**
 * ⓘ de una fila: lo propio, la nota de Edgar (specs.notas_campo, T12) y, si no hay nota que ya lo cuente, la diferencia entre
 * la web y la ficha técnica (T11; manda la ficha técnica). Si la web no da el dato, no hay discrepancia que contar.
 */
function infoDe(f: Fila, s: S, ds: Discrepancia[], v: string | null): string | undefined {
  // «7,5 h según el manual; se guarda 7 h (…decisión de Edgar)»: lo de cómo se guarda es interno
  const limpia = (t: string | null) => t?.replace(/[;.]\s*se guarda [^.]*\.?/i, ".") ?? null;
  const nota = limpia(f.campo ? texto(sub(s.notas_campo, f.campo)) : null);
  const propia = limpia((typeof f.info === "function" ? f.info(s) : f.info) ?? null);
  // El idioma lo decidió Edgar a mano (14-12-2026: todos los Coospo en español, aunque el manual del BC200 diga que no)
  // y hay notas que ya cuentan lo que dice la web («La web de Polar indica…»)
  const d = nota || propia?.includes("La web de ") || f.campo === "language_es" ? undefined : ds.find((x) => x.campo === f.campo && !x.web.startsWith("(no indica"));
  const xs = [
    propia,
    nota === v ? null : nota,
    d && `El dato de la web oficial es ${d.web}, sin embargo en su ficha técnica especifica ${d.tecnica}`.replace(/\.?$/, "."),
  ].filter((x): x is string => !!x);
  return xs.length ? xs.join(" ") : undefined;
}

export const rellenar = (grupos: { titulo: string; filas: Fila[] }[], s: S, a: Accesorio, discrepancias: Discrepancia[]): Apartado[] =>
  grupos.map((g) => ({ titulo: g.titulo, filas: g.filas.map((f) => { const v = f.valor(s, a); return { label: f.label, valor: v, info: infoDe(f, s, discrepancias, v) }; }) }));

export const apartados = (a: Accesorio, pesoG: number | null, discrepancias: Discrepancia[] = []): Apartado[] =>
  rellenar(FILAS[a.tipo === "gps" ? "gps" : "radar"], { ...a.specs, weight_g: pesoG ?? a.specs.weight_g }, a, discrepancias);

/** Filas de un apartado de los ciclocomputadores, para reutilizarlas en los relojes (mismas definiciones y mismos ⓘ) */
export const filasGps = (titulo: string): Fila[] => FILAS.gps.find((g) => g.titulo === titulo)?.filas ?? [];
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
    const peso = pesoG ? `${pesoG} g` : null;
    if (s.has_gps === false) {
      const pila = s.battery_kind === "pila" ? ["pila", texto(s.battery_model)?.split(",")[0]].filter(Boolean).join(" ") : null;
      return [s.positioning_type === "magnetico" ? "sin GPS (magnético)" : "sin GPS", pila, h(horasGps(s)), peso].filter((x): x is string => !!x);
    }
    const sz = num(s.screen_size_in ?? sub(s.screen, "size_in"), "″");
    return [
      sz ? `${sz}${(s.screen_touch ?? sub(s.screen, "touch")) === true ? " táctil" : esColor(s) ? " color" : ""}` : null,
      s.maps === true ? "mapas" : null,
      h(horasGps(s)),
      s.elevation_graph === true ? "perfil de altura" : null,
      peso,
    ].filter((x): x is string => !!x);
  }
  return [
    num(s.radar_range_m, " m de radar"),
    num(s.lumens_max, " lm"),
    h(s.battery_hours),
    pesoG ? `${pesoG} g` : null,
  ].filter((x): x is string => !!x);
}
