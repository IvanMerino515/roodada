// Especificaciones de la ficha de producto (8-12-2026) por familia, con las reglas de Edgar (docs/LUCES_FRONT.md y
// RELOJES_FRONT.md): solo lo que publica la marca («No publicado» si falta, nunca estimado salvo los lúmenes desde lux, que
// llevan su ⓘ) y nunca las claves internas (sku de marca, tipo_lezyne, shopify_variant…). Los ciclocomputadores usan las
// filas de la ficha de Edgar (accesorios/ficha.ts). Funciones puras.
import { apartados as apartadosAcc, AVISO_COMPAT, horas, lista, sino, sub, texto, vistazo as vistazoAcc, type Apartado } from "../accesorios/ficha";
import type { Accesorio } from "../accesorios/tipos";
import { FAMILIAS } from "./familias";
import type { Producto } from "./tipos";

type S = Record<string, unknown>;
type Fila = { label: string; valor: (s: S, p: Producto) => string | null; info?: (s: S) => string | undefined };

/** 1.000 con punto de miles y coma decimal, más la unidad */
export const cifra = (v: unknown, u: string) =>
  typeof v === "number" ? `${v.toLocaleString("es-ES", { useGrouping: "always", maximumFractionDigits: 2 })}${u}` : null;

const ALIMENTACION: Record<string, string> = {
  bateria: "Batería integrada",
  dinamo: "Dinamo (buje dinamo de la bici)",
  "e-bike": "Batería de la e-bike",
  pilas: "Pilas",
  externa: "Batería externa",
};

/** Autonomía de una luz: «Hasta 270 h»; si solo hay la de máxima potencia (Knog Blinder), «X h a máxima potencia» */
export function autonomiaLuz(v: unknown): string | null {
  if (v && typeof v === "object" && !("max" in v) && typeof (v as S).alta === "number") return `${cifra((v as S).alta, " h")} a máxima potencia`;
  return horas(v);
}

const MODO: Record<string, string> = { solo_gps: "Solo GPS", alto_rendimiento: "Alto rendimiento", entrenamiento_eficiente: "Entrenamiento eficiente", max: "Máxima" };
/** Autonomía con GPS de un reloj: «Solo GPS: 47 h · Máxima: 120 h» */
function autonomiaGps(v: unknown): string | null {
  if (typeof v === "number") return `Hasta ${cifra(v, " h")}`;
  if (!v || typeof v !== "object") return null;
  const e = Object.entries(v as S).filter(([, x]) => typeof x === "number") as [string, number][];
  return e.length ? e.map(([k, x]) => `${MODO[k] ?? k.replace(/_/g, " ")}: ${cifra(x, " h")}`).join(" · ") : null;
}

const GENERAL_LUZ: Fila[] = [
  { label: "Tipo", valor: (_s, p) => FAMILIAS[p.familia].singular },
  { label: "Alimentación", valor: (s) => (typeof s.alimentacion === "string" ? (ALIMENTACION[s.alimentacion] ?? s.alimentacion) : null) },
  { label: "Para e-bike", valor: (s) => (s.s_pedelec === true ? "Sí, también S-Pedelec" : sino(s.ebike)) },
  { label: "Montaje", valor: (s) => (s.montaje === "casco" ? "En el casco" : texto(s.mount)) },
  { label: "Sirve delante y detrás", valor: (s) => (s.tambien_trasera === true ? "Sí" : null) },
  { label: "Peso", valor: (_s, p) => cifra(p.peso, " g"), info: (s) => texto(s.peso_nota) ?? undefined },
  { label: "Medidas", valor: (s) => (texto(s.dimensions_mm) ? `${texto(s.dimensions_mm)} mm` : null) },
  { label: "Resistencia al agua", valor: (s) => texto(s.water_rating) },
  { label: "Homologada en Alemania (StVZO)", valor: (s) => sino(s.stvzo) },
  { label: "Unidades", valor: (s) => (typeof s.unidades === "number" && s.unidades > 1 ? `${s.unidades} unidades por este precio` : null) },
];

const LUZ: Fila[] = [
  {
    label: "Lúmenes máximos",
    valor: (s) => cifra(s.lumens_max, " lm"),
    info: (s) => texto(s.lumens_max_nota) ?? (sub(s.lumens_estimado, "nota_i") as string | undefined) ?? undefined,
  },
  { label: "Lúmenes continuos", valor: (s) => cifra(s.lumens_continuous, " lm") },
  {
    label: "Lux (StVZO)",
    valor: (s) => [cifra(s.lux_low_beam, " lux"), cifra(s.lux_high_beam, " lux en largas")].filter(Boolean).join(" · ") || null,
  },
  { label: "Alcance del haz", valor: (s) => cifra(s.beam_range_m, " m") },
  { label: "Se ve de día a", valor: (s) => cifra(s.daylight_visible_km, " km") },
  { label: "Luz de freno", valor: (s) => sino(s.brake_light) },
  { label: "Encendido automático", valor: (s) => sino(s.auto_light) },
  { label: "Intermitentes", valor: (s) => (s.indicator === true ? "Sí" : null) },
  { label: "Modos", valor: (s) => lista(s.modes) ?? texto(s.modes_text), info: (s) => texto(s.modes_nota) ?? undefined },
  { label: "Cámara", valor: (s) => (s.camera === true ? "Sí" : null) },
];

const BATERIA_LUZ: Fila[] = [
  {
    label: "Autonomía",
    valor: (s) => autonomiaLuz(s.battery_hours),
    // battery_hours_nota: aviso de la recaptura cuando manual y web no cuadran (Coospo TR70: manual 40 h, web 50 h)
    info: (s) => texto(s.battery_hours_nota) ?? (sub(s.battery_hours, "max") !== undefined ? "Es la mayor cifra oficial: casi siempre en destello o en el modo más bajo." : undefined),
  },
  { label: "Batería", valor: (s) => cifra(s.battery_mah, " mAh") },
  { label: "Carga", valor: (s) => texto(s.charging) },
  { label: "Tiempo de carga", valor: (s) => texto(s.charge_time_text) },
];

const RADAR: Fila[] = [
  { label: "Detecta coches a", valor: (s) => cifra(s.radar_range_m, " m") },
  { label: "Avisa en", valor: (s) => lista(s.alerts_on), info: () => AVISO_COMPAT },
  { label: "Vehículos a la vez", valor: (s) => cifra(s.radar_targets_max, "") },
  { label: "Solo radar (sin luz)", valor: (s) => sino(s.radar_only_mode) },
  { label: "Conectividad", valor: (s) => lista(s.connectivity) },
];

const RELOJ: { titulo: string; filas: Fila[] }[] = [
  {
    titulo: "Esfera y caja",
    filas: [
      { label: "Tamaño", valor: (s, p) => (p.talla && /mm/.test(p.talla) ? `Esfera de ${p.talla}` : cifra(s.case_size_mm, " mm")) },
      { label: "Talla de la correa", valor: (s, p) => (p.talla && !/mm/.test(p.talla) ? p.talla : texto(s.strap_size)) },
      { label: "Caja", valor: (s) => texto(s.case_material) },
      { label: "Cristal", valor: (s) => texto(s.lens) },
      { label: "Bisel", valor: (s) => texto(s.bezel) },
      { label: "Correa", valor: (s) => texto(s.strap) },
      { label: "Peso", valor: (_s, p) => cifra(p.peso, " g (con correa)") },
      { label: "Resistencia al agua", valor: (s) => texto(s.water_rating) },
    ],
  },
  {
    titulo: "Pantalla",
    filas: [
      { label: "Tecnología", valor: (s) => texto(sub(s.screen, "technology")) },
      { label: "Tamaño", valor: (s) => cifra(sub(s.screen, "size_in"), "″") },
      { label: "Resolución", valor: (s) => texto(sub(s.screen, "resolution")) },
      { label: "Táctil", valor: (s) => sino(sub(s.screen, "touch")) },
    ],
  },
  {
    titulo: "Batería",
    filas: [
      { label: "Modo reloj", valor: (s) => (typeof s.battery_smartwatch_days === "number" ? `Hasta ${cifra(s.battery_smartwatch_days, " días")}` : null) },
      {
        label: "Con GPS",
        // Garmin da la autonomía por modos en un texto (battery_text): sin cifra propia, «Depende del modo» y el detalle en el ⓘ
        valor: (s) => autonomiaGps(sub(s.battery, "hours")) ?? (texto(s.battery_text) ? "Depende del modo" : null),
        info: (s) => texto(s.battery_text) ?? undefined,
      },
      { label: "Carga solar", valor: (s) => (sub(s.battery, "solar") === true ? "Sí" : null) },
    ],
  },
  {
    titulo: "GPS y mapas",
    filas: [
      { label: "Satélites", valor: (s) => lista(s.gnss)?.toUpperCase().replace(/, /g, ", ") ?? null },
      { label: "Multibanda", valor: (s) => sino(s.multiband) },
      { label: "Mapas", valor: (s) => sino(s.maps) },
      { label: "Memoria", valor: (s) => cifra(s.storage_gb, " GB") },
    ],
  },
  {
    titulo: "Sensores y deporte",
    filas: [
      { label: "Sensores", valor: (s) => lista(s.sensors) },
      { label: "Métricas", valor: (s) => lista(s.metrics) },
      { label: "Deportes", valor: (s) => lista(s.sport_profiles) },
      { label: "Conectividad", valor: (s) => lista(s.connectivity) },
    ],
  },
  {
    titulo: "Funciones",
    filas: [
      { label: "Música", valor: (s) => sino(s.music) },
      { label: "Pagos", valor: (s) => sino(s.payments) },
      { label: "Linterna", valor: (s) => sino(s.flashlight) },
      { label: "Llamadas", valor: (s) => sino(s.calls) },
      { label: "En la caja", valor: (s) => lista(s.in_box) },
    ],
  },
];

const comoAccesorio = (p: Producto): Accesorio => ({
  id: p.id, slug: p.slug, nombre: p.nombre, modelo: p.modelo, modeloId: p.modeloId, marca: p.marca, marcaSlug: p.marcaSlug,
  tipo: p.tipo ?? "gps", precio: p.precio, origen: p.origen, convertido: p.convertido, foto: p.foto, peso: p.peso, url: p.salida?.url ?? "", specs: p.specs,
});

const aplicar = (grupos: { titulo: string; filas: Fila[] }[], p: Producto): Apartado[] =>
  grupos.map((g) => ({
    titulo: g.titulo,
    filas: g.filas.map((f) => ({ label: f.label, valor: f.valor(p.specs, p), info: f.info?.(p.specs) })),
  }));

/** Apartados de la ficha técnica. Las filas que solo tienen sentido si son «sí» (intermitentes, cámara…) no salen vacías. */
export function apartados(p: Producto): Apartado[] {
  if (p.familia === "ciclocomputador") return apartadosAcc(comoAccesorio(p), p.peso);
  const grupos =
    p.familia === "reloj"
      ? RELOJ
      : [
          { titulo: "General", filas: GENERAL_LUZ },
          ...(p.familia === "luz-radar" ? [{ titulo: "Radar", filas: RADAR }] : []),
          { titulo: "Luz", filas: LUZ },
          { titulo: "Batería", filas: BATERIA_LUZ },
        ];
  const OPCIONALES = new Set(["Sirve delante y detrás", "Unidades", "Intermitentes", "Cámara", "Talla de la correa", "Bisel", "Carga solar", "Lux (StVZO)"]);
  return aplicar(grupos, p)
    .map((g) => ({ ...g, filas: g.filas.filter((f) => f.valor !== null || !OPCIONALES.has(f.label)) }))
    .filter((g) => g.filas.length > 0);
}

/** «De un vistazo»: lo que más pesa al elegir (chips de la ficha y línea de la tarjeta) */
export function vistazo(p: Producto): string[] {
  const s = p.specs;
  if (p.familia === "ciclocomputador") return vistazoAcc(comoAccesorio(p), p.peso);
  if (p.familia === "reloj") {
    const dias = typeof s.battery_smartwatch_days === "number" ? `hasta ${cifra(s.battery_smartwatch_days, " días")}` : null;
    return [
      p.talla && /mm/.test(p.talla) ? `esfera de ${p.talla}` : cifra(s.case_size_mm, " mm"),
      texto(sub(s.screen, "technology")),
      dias,
      s.multiband === true ? "multibanda" : null,
      sub(s.battery, "solar") === true ? "solar" : null,
    ].filter((x): x is string => !!x);
  }
  const auto = autonomiaLuz(s.battery_hours);
  return [
    p.familia === "luz-radar" ? cifra(s.radar_range_m, " m de radar") : null,
    cifra(s.lumens_max, " lm"),
    // Solo la cifra simple: con varios modos («Peloton: 5 h · Diurno: 6 h») no cabe en una línea
    auto?.startsWith("Hasta") ? auto.replace("Hasta", "hasta") : null,
    texto(s.water_rating),
    s.montaje === "casco" ? "para casco" : null,
    s.stvzo === true ? "StVZO" : null,
    cifra(p.peso, " g"),
  ].filter((x): x is string => !!x).slice(0, 5);
}

/**
 * Avisos que hay que leer antes de comprar (no van en el ⓘ del precio): luz de dinamo, varias unidades, peculiaridades de
 * la marca y avisos de envío de los relojes. Nunca data_notes entero: ahí hay notas internas de captura.
 */
export function avisos(p: Producto): string[] {
  const s = p.specs;
  const out: string[] = [];
  if (s.alimentacion === "dinamo") out.push("Luz de dinamo: funciona solo con un buje dinamo en la bici (no lleva batería).");
  if (s.alimentacion === "pilas") out.push("Funciona con pilas.");
  if (s.alimentacion === "externa" || s.bateria_externa === true) out.push("Se alimenta de una batería externa.");
  if (typeof s.unidades === "number" && s.unidades > 1) out.push(`El precio es por ${s.unidades} unidades (no es un pack de delantera y trasera).`);
  if (typeof s.availability_note === "string" && s.availability_note) out.push(s.availability_note);
  return out;
}

/** Otras versiones de la ficha oficial, con su precio («Titanio con correa de cuero: 1.299,99 €») */
export const versiones = (p: Producto): string[] => (Array.isArray(p.specs.opciones) ? p.specs.opciones.map(String) : []);

/** Tabla de modos de una luz (recaptura 9-12-2026, specs.modes_table): modo · lúmenes · autonomía, tal cual la publica la marca */
export type FilaModo = { modo: string; lm: string; horas: string };
export function tablaModos(p: Producto): FilaModo[] {
  const t = p.specs.modes_table;
  if (!Array.isArray(t)) return [];
  return t.map((f: S) => ({
    modo: String(f.modo ?? ""),
    // Busch & Müller da lux en vez de lúmenes (StVZO): se muestra la unidad que publica la marca
    lm: typeof f.lm === "number" ? cifra(f.lm, " lm")! : typeof f.lm === "string" ? `${f.lm} lm` : typeof f.lux === "number" ? cifra(f.lux, " lux")! : "—",
    horas: typeof f.horas_texto === "string" ? (/^\d+:\d{2}$/.test(f.horas_texto) ? `${f.horas_texto} h` : f.horas_texto) : typeof f.horas === "number" ? cifra(f.horas, " h")! : "—",
  }));
}
