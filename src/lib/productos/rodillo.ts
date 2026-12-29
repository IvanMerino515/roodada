// Ficha de rodillos (29-12-2026). Datos: RECETA_rodillos.md del repo de datos. Sin dato no hay fila; un «false» sale como «No».
// Funciones puras.
import { lista, mayuscula, sino, texto, type Fila, type S } from "../accesorios/ficha";

const cifra = (v: unknown, u: string) => (typeof v === "number" ? v.toLocaleString("es-ES", { useGrouping: "always", maximumFractionDigits: 2 }) + u : null);
const codigos = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : []);
const traduce = (v: unknown, n: Record<string, string>) => lista(codigos(v).map((x) => n[x] ?? x));
const uno = (v: unknown, n: Record<string, string>) => (typeof v === "string" ? (n[v] ?? null) : null);
const mm = (v: unknown) => (texto(v) ? `${texto(v)} mm` : null);

export const TIPO_RODILLO: Record<string, string> = { directo: "Transmisión directa", rueda: "De rueda", rodillo_libre: "De rulos" };
const TIPO_INFO: Record<string, string> = {
  directo: "Quitas la rueda trasera y enganchas la bici al rodillo: la cadena lo mueve directamente. No gasta neumático y no patina.",
  rueda: "La bici se monta con su rueda trasera, que gira apoyada en el rodillo. Gasta neumático y puede patinar si aprietas fuerte.",
  rodillo_libre: "La bici va suelta encima de tres rulos, sin sujetar: tienes que mantener el equilibrio, como en la carretera.",
};
export const APPS_RODILLO: Record<string, string> = {
  zwift: "Zwift", rouvy: "Rouvy", mywhoosh: "MyWhoosh", trainerroad: "TrainerRoad", kinomap: "Kinomap", fulgaz: "FulGaz",
  trainingpeaks_virtual: "TrainingPeaks Virtual", wahoo_systm: "Wahoo SYSTM", tacx_training: "Tacx Training", elite_my_etraining: "Elite My E-Training",
  zycle: "Zycle", bestcycling: "Bestcycling", onelap: "OneLap", perfpro: "PerfPRO", peripedal: "PeriPedal", veloreality: "VeloReality", thinkrider: "ThinkRider",
};
const RESISTENCIA: Record<string, string> = {
  magnetica: "Magnética", electromagnetica: "Electromagnética", motor: "Con motor", fluido: "De fluido", aire: "De aire", sin_resistencia: "Sin resistencia añadida",
};
const MANDO: Record<string, string> = { sin_mando: "Sin mando", manual: "A mano", app: "Desde la app", zwift_click: "Desde la app, con mando Zwift Click" };
const TRAE: Record<string, string> = { casete: "Casete", zwift_cog: "Zwift Cog (un piñón)", nada: "Sin casete: se compra aparte", no_necesita: "No hace falta casete" };
const EJES: Record<string, string> = { qr_130: "Cierre rápido 130 mm", qr_135: "Cierre rápido 135 mm", "12x142": "Pasante 12 × 142 mm", "12x148": "Pasante 12 × 148 mm (Boost)", cualquiera: "Cualquiera" };
const CONEXION: Record<string, string> = { "ant+": "ANT+", "ant+ fe-c": "ANT+ FE-C", bluetooth: "Bluetooth", "bluetooth ftms": "Bluetooth FTMS", wifi: "Wi-Fi", cable: "Cable de red" };
const GRUPO: Record<string, string> = { shimano: "Shimano", sram: "SRAM", campagnolo: "Campagnolo" };

/** «shimano-12» → «Shimano 12v» */
export const nombreCambio = (c: string) => { const [m, v] = c.split("-"); return `${GRUPO[m] ?? m} ${v}v`; };

/** ["shimano-8"…"shimano-12", "sram-11"] → «Shimano de 8 a 12 velocidades · SRAM de 11 velocidades». Con saltos, la lista: «8, 9 y 11» */
export function cambios(v: unknown): string | null {
  const cs = codigos(v);
  if (!cs.length) return null;
  if (cs.includes("cualquiera")) return "Cualquiera";
  const por = new Map<string, number[]>();
  for (const c of cs) { const [m, n] = c.split("-"); por.set(m, [...(por.get(m) ?? []), Number(n)]); }
  return [...por].map(([m, ns]) => {
    ns.sort((a, b) => a - b);
    const [a, z] = [ns[0], ns[ns.length - 1]];
    const cuales = ns.length === 1 ? `${a}` : z - a === ns.length - 1 && ns.length > 2 ? `${a} a ${z}` : `${ns.slice(0, -1).join(", ")} y ${z}`;
    return `${GRUPO[m] ?? m} de ${cuales} velocidades`;
  }).join(" · ");
}

/** 365 → «12 meses»; 45 → «45 días» */
const gratis = (d: unknown) => (typeof d !== "number" ? null : d % 365 === 0 ? `${(d / 365) * 12} meses` : d % 30 === 0 ? `${d / 30} ${d === 30 ? "mes" : "meses"}` : `${d} días`);
const nota = (k: string) => (s: S) => texto(s[k]);

export const RODILLO: { titulo: string; filas: Fila[] }[] = [
  { titulo: "General", filas: [
    { label: "Tipo", campo: "trainer_type", valor: (s) => uno(s.trainer_type, TIPO_RODILLO), info: (s) => uno(s.trainer_type, TIPO_INFO) },
    { label: "Interactivo", campo: "smart", valor: (s) => sino(s.smart),
      info: (s) => (s.smart === true ? "Las apps cambian la resistencia solas: si en la pantalla hay una cuesta, el rodillo se endurece." : s.smart === false ? "Las apps no cambian la resistencia. Algunos modelos sí les mandan datos, como la velocidad." : null) },
    { label: "Necesita enchufe", campo: "needs_power_outlet", valor: (s) => sino(s.needs_power_outlet) },
    { label: "Garantía", campo: "warranty_years", valor: (s) => cifra(s.warranty_years, s.warranty_years === 1 ? " año" : " años") },
    { label: "Fabricado en", campo: "made_in", valor: (s) => texto(s.made_in) },
  ] },
  { titulo: "Compatibilidad con tu bici", filas: [
    { label: "Trae casete", campo: "comes_with", valor: (s) => (s.comes_with === "casete" && texto(s.cassette_included) ? `Sí: ${texto(s.cassette_included)}` : uno(s.comes_with, TRAE)),
      info: (s) => (s.comes_with === "zwift_cog" ? "Es un solo piñón que sirve para casi cualquier cambio. Las marchas se cambian en la app, no en la bici." : s.comes_with === "nada" ? "Necesitas un casete como el de tu bici, montado en el rodillo." : null) },
    { label: "Cambio de tu bici", campo: "drivetrains", valor: (s) => cambios(s.drivetrains), info: nota("drivetrain_notes") },
    { label: "Con otro núcleo", campo: "drivetrains_optional", valor: (s) => cambios(s.drivetrains_optional), info: "Funciona si cambias el núcleo del rodillo, que se vende aparte." },
    { label: "Eje de tu bici", campo: "axles", valor: (s) => traduce(s.axles, EJES) },
    { label: "Ruedas", campo: "wheel_sizes", valor: (s) => lista(s.wheel_sizes) },
    { label: "Peso máximo del ciclista", campo: "max_rider_weight_kg", valor: (s) => cifra(s.max_rider_weight_kg, " kg") },
  ] },
  { titulo: "Resistencia", filas: [
    { label: "Potencia máxima", campo: "max_power_w", valor: (s) => cifra(s.max_power_w, " W"),
      info: (s) => `Los vatios máximos con los que te frena${typeof s.max_power_speed_kmh === "number" ? `, medida a ${cifra(s.max_power_speed_kmh, " km/h")}. Si vas más despacio, frena menos` : ""}.` },
    { label: "Pendiente máxima", campo: "max_grade_pct", valor: (s) => cifra(s.max_grade_pct, " %"), info: "La cuesta más dura que puede imitar." },
    { label: "Simula bajadas", campo: "min_grade_pct", valor: (s) => (typeof s.min_grade_pct === "number" ? `Hasta ${cifra(s.min_grade_pct, " %")}` : null) },
    { label: "Tipo de resistencia", campo: "resistance_type", valor: (s) => uno(s.resistance_type, RESISTENCIA) },
    { label: "Cómo se cambia", campo: "remote_type", valor: (s) => uno(s.remote_type, MANDO) },
    { label: "Volante de inercia", campo: "flywheel_kg", valor: (s) => cifra(s.flywheel_kg, " kg") ?? (s.flywheel_type === "virtual" ? "Virtual" : null),
      info: (s) => (s.flywheel_type === "virtual" ? "El rodillo imita la inercia por su cuenta, sin un disco pesado." : "Un disco pesado que sigue girando y hace el pedaleo más parecido al de la calle.") },
    { label: "Ruido", campo: "noise_db", valor: (s) => (typeof s.noise_db === "number" ? `${cifra(s.noise_db, " dB")}${typeof s.noise_speed_kmh === "number" ? ` a ${cifra(s.noise_speed_kmh, " km/h")}` : ""}` : null),
      info: "Solo el rodillo, según la marca. La cadena de tu bici también suena." },
    { label: "Movimiento", campo: "motion", valor: (s) => texto(s.motion) },
    { label: "Simulador de pendiente", campo: "grade_simulator", valor: (s) => (texto(s.grade_simulator) ? `Compatible con ${texto(s.grade_simulator)}` : null), info: "Un aparato que se vende aparte y sube o baja la parte delantera de la bici." },
  ] },
  { titulo: "Medición y apps", filas: [
    { label: "Precisión", campo: "accuracy_pct", valor: (s) => (typeof s.accuracy_pct === "number" ? `±${cifra(s.accuracy_pct, " %")}` : null), info: "Cuánto se puede equivocar al medir tus vatios. Cuanto más baja, mejor." },
    { label: "Mide", campo: "measures", valor: (s) => mayuscula(lista(s.measures)) },
    { label: "Cadencia", campo: "cadence_sensor", valor: (s) => sino(s.cadence_sensor), info: "Si el rodillo mide tu ritmo de pedaleo sin un sensor aparte." },
    { label: "Calibración automática", campo: "auto_calibration", valor: (s) => sino(s.auto_calibration) },
    { label: "Conexión", campo: "protocols", valor: (s) => traduce(s.protocols, CONEXION),
      info: "Con ANT+ FE-C o Bluetooth FTMS, las apps y los ciclocomputadores pueden cambiar la resistencia. Con ANT+ o Bluetooth a secas, a veces solo leen los datos." },
    { label: "Apps", campo: "apps", valor: (s) => traduce(s.apps, APPS_RODILLO), info: "Las que nombra la marca. Muchas piden una suscripción aparte." },
    { label: "Apps por Wi-Fi", campo: "apps_wifi", valor: (s) => traduce(s.apps_wifi, APPS_RODILLO) },
    { label: "Cambio virtual", campo: "virtual_shifting", valor: (s) => (s.virtual_shifting === true && codigos(s.virtual_shifting_apps).length ? `Sí, en ${traduce(s.virtual_shifting_apps, APPS_RODILLO)}` : sino(s.virtual_shifting)),
      info: "Las marchas las cambia la app: el rodillo se endurece o se ablanda y la cadena no se mueve de piñón." },
    { label: "Suscripción incluida", campo: "subscription_included", valor: (s) => (s.subscription_included !== true ? sino(s.subscription_included) : ["Sí", uno(s.subscription_app, APPS_RODILLO), gratis(s.subscription_free_days)].filter(Boolean).join(" · ")), info: nota("subscription_notes") },
  ] },
  { titulo: "Medidas y contenido", filas: [
    { label: "Peso", campo: "weight_kg", valor: (s) => cifra(s.weight_kg ?? (typeof s.weight_g === "number" ? s.weight_g / 1000 : null), " kg"), info: (s) => texto(s.peso_nota) },
    { label: "Plegable", campo: "foldable", valor: (s) => sino(s.foldable) },
    { label: "Medidas", campo: "dimensions_mm", valor: (s) => mm(s.dimensions_mm) },
    { label: "Medidas plegado", campo: "folded_dimensions_mm", valor: (s) => mm(s.folded_dimensions_mm) },
    { label: "En la caja", campo: "in_box", valor: (s) => lista(s.in_box) },
  ] },
];

/** Lo que más pesa al elegir, para la tarjeta y los chips */
export const vistazoRodillo = (s: S): string[] => [
  uno(s.trainer_type, TIPO_RODILLO)?.toLowerCase(),
  s.smart === true ? "interactivo" : null,
  cifra(s.max_power_w, " W"),
  typeof s.max_grade_pct === "number" ? `cuestas del ${cifra(s.max_grade_pct, " %")}` : null,
  typeof s.accuracy_pct === "number" ? `±${cifra(s.accuracy_pct, " %")}` : null,
  s.comes_with === "casete" ? "con casete" : s.comes_with === "zwift_cog" ? "con Zwift Cog" : s.comes_with === "nada" ? "sin casete" : null,
  s.foldable === true ? "plegable" : null,
  cifra(s.weight_kg, " kg"),
].filter((x): x is string => !!x);
