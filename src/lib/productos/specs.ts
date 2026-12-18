// Especificaciones de la ficha de producto (8-12-2026) por familia, con las reglas de Edgar (docs/LUCES_FRONT.md y
// RELOJES_FRONT.md): solo lo que publica la marca («No publicado» si falta, nunca estimado salvo los lúmenes desde lux, que
// llevan su ⓘ) y nunca las claves internas (sku de marca, tipo_lezyne, shopify_variant…). Los ciclocomputadores usan las
// filas de la ficha de Edgar (accesorios/ficha.ts). Funciones puras.
import { apartados as apartadosAcc, AVISO_COMPAT, horas, lista, sino, sub, texto, vistazo as vistazoAcc, type Apartado } from "../accesorios/ficha";
import type { Accesorio } from "../accesorios/tipos";
import { FAMILIAS } from "./familias";
import { explicacionIP, valorIP } from "./ip";
import type { Producto } from "./tipos";

type S = Record<string, unknown>;
type Fila = { label: string; valor: (s: S, p: Producto) => string | null; info?: (s: S) => string | undefined };

/** 1.000 con punto de miles y coma decimal, más la unidad */
export const cifra = (v: unknown, u: string) =>
  typeof v === "number" ? `${v.toLocaleString("es-ES", { useGrouping: "always", maximumFractionDigits: 2 })}${u}` : null;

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
  { label: "Tipo de carga", valor: (s) => texto(s.charging) },
  { label: "Tipo", valor: (_s, p) => FAMILIAS[p.familia].singular },
  { label: "Montaje", valor: (s) => (s.montaje === "casco" ? "En el casco" : texto(s.mount)), info: (s) => texto(s.mount_nota) ?? undefined },
  { label: "Peso", valor: (_s, p) => cifra(p.peso, " g"), info: (s) => texto(s.peso_nota) ?? undefined },
  { label: "Medidas", valor: (s) => (texto(s.dimensions_mm) ? `${texto(s.dimensions_mm)} mm` : null) },
  {
    label: "Resistencia al agua",
    valor: (s) => { const t = texto(s.water_rating); return t ? valorIP(t) : null; },
    // water_rating_nota: aviso cuando la web y la guía no dicen lo mismo (See.Sense AGILE: guía IPX6, web IP67)
    info: (s) => [explicacionIP(s.water_rating), texto(s.water_rating_nota)].filter((x): x is string => !!x).join(" ") || undefined,
  },
];

/** specs.position: «delantera», «trasera» o «combo» */
const posicion = (s: S) => (typeof s.position === "string" ? s.position : null);

/**
 * Tramos de lúmenes (CONTRATO_CAMPOS.md, 9-12-2026): texto del ⓘ de «Lúmenes máximos» según la cifra publicada (que puede ser
 * en destello) y la posición. Los límites caen en el tramo de abajo (400 = «100–400»). Sin tramo para «combo».
 */
export function tramoLumenes(lm: unknown, pos: string | null): string | undefined {
  if (typeof lm !== "number") return undefined;
  if (pos === "delantera") {
    if (lm < 100) return "Para que te vean; no alumbra el camino.";
    if (lm <= 400) return "Para ciudad y carriles con alumbrado.";
    if (lm <= 800) return "Carretera sin alumbrado y pistas fáciles a ritmo medio.";
    if (lm <= 1500) return "Caminos oscuros y MTB nocturno a buen ritmo. En destello también te hace visible de día.";
    return "MTB técnico y bajadas rápidas en oscuridad total; en ciudad sobra.";
  }
  if (pos === "trasera") {
    if (lm < 30) return "Señal básica de posición de noche, a distancia corta.";
    if (lm <= 80) return "Buena visibilidad nocturna.";
    if (lm <= 150) return "Visible de noche desde lejos y, en destello, también de día.";
    return "Máxima visibilidad: de día y con lluvia o niebla.";
  }
  return undefined;
}

// Orden del contrato. Las filas sin dato no salen (apartados()); «Luz de freno» no sale en delanteras ni «Alcance del haz» en traseras.
const LUZ: Fila[] = [
  {
    label: "Lúmenes máximos",
    valor: (s) => cifra(s.lumens_max, " lm"),
    info: (s) => {
      const t = [texto(s.lumens_max_nota) ?? (sub(s.lumens_estimado, "nota_i") as string | undefined), tramoLumenes(s.lumens_max, posicion(s))].filter((x): x is string => !!x);
      return t.length ? t.join(" ") : undefined;
    },
  },
  { label: "Alcance del haz", valor: (s) => cifra(s.beam_range_m, " m") },
  { label: "Luz de freno", valor: (s) => sino(s.brake_light) },
  { label: "Modos", valor: (s) => lista(s.modes) ?? texto(s.modes_text), info: (s) => texto(s.modes_nota) ?? undefined },
  // Opcionales: solo si hay dato
  { label: "Lúmenes continuos", valor: (s) => cifra(s.lumens_continuous, " lm") },
  {
    label: "Lux",
    valor: (s) => [cifra(s.lux_low_beam, " lux"), cifra(s.lux_high_beam, " lux en largas")].filter(Boolean).join(" · ") || null,
  },
  { label: "Se ve de día a", valor: (s) => cifra(s.daylight_visible_km, " km") },
  { label: "Ángulo de visión", valor: (s) => cifra(s.viewing_angle_deg, "°") },
  { label: "Encendido automático", valor: (s) => sino(s.auto_light) },
  { label: "Intermitentes", valor: (s) => (s.indicator === true ? "Sí" : null) },
  { label: "Para e-bike", valor: (s) => (s.s_pedelec === true ? "Sí, también S-Pedelec" : sino(s.ebike)) },
  { label: "Sirve delante y detrás", valor: (s) => (s.tambien_trasera === true ? "Sí" : null) },
  { label: "Unidades", valor: (s) => (typeof s.unidades === "number" && s.unidades > 1 ? `${s.unidades} unidades por este precio` : null) },
  { label: "Cámara", valor: (s) => (s.camera === true ? "Sí" : null) },
  { label: "Resolución de la cámara", valor: (s) => texto(s.camera_resolution) },
];

const BATERIA_LUZ: Fila[] = [
  {
    label: "Autonomía",
    valor: (s) => autonomiaLuz(s.battery_hours),
    // battery_hours_nota: aviso de la recaptura cuando manual y web no cuadran (Coospo TR70: manual 40 h, web 50 h)
    info: (s) => texto(s.battery_hours_nota) ?? (sub(s.battery_hours, "max") !== undefined ? "Es la mayor cifra oficial: casi siempre en destello o en el modo más bajo." : undefined),
  },
  { label: "Batería", valor: (s) => cifra(s.battery_mah, " mAh") },
  { label: "Tiempo de carga", valor: (s) => texto(s.charge_time_text) },
];

/** ⓘ de «Conectividad»: qué es ANT+ (Edgar, 11-12-2026) */
const explicaConectividad = (v: unknown): string | undefined =>
  /ant\+/i.test(lista(v) ?? "")
    ? "ANT+ es un protocolo inalámbrico de bajo consumo que usan ciclocomputadores, relojes y sensores deportivos para hablar entre sí (por ejemplo, para mostrar en tu ciclocomputador el aviso del radar). Si tu dispositivo no lo tiene, suele servir Bluetooth."
    : undefined;

const RADAR: Fila[] = [
  { label: "Detecta coches a", valor: (s) => cifra(s.radar_range_m, " m") },
  { label: "Avisa en", valor: (s) => lista(s.alerts_on), info: () => AVISO_COMPAT },
  { label: "Vehículos a la vez", valor: (s) => cifra(s.radar_targets_max, "") },
  { label: "Solo radar (sin luz)", valor: (s) => sino(s.radar_only_mode) },
  { label: "Conectividad", valor: (s) => lista(s.connectivity), info: (s) => explicaConectividad(s.connectivity) },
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

/**
 * Apartados de la ficha técnica (CONTRATO_CAMPOS.md): una fila sin dato no sale (nada de «No publicado» en la ficha individual;
 * eso será del comparador). Luz de freno solo en luces que no son delanteras y alcance del haz solo en las que no son traseras.
 */
export function apartados(p: Producto): Apartado[] {
  const grupos =
    p.familia === "reloj"
      ? RELOJ
      : [
          { titulo: "General", filas: GENERAL_LUZ },
          ...(p.familia === "luz-radar" ? [{ titulo: "Radar", filas: RADAR }] : []),
          { titulo: "Luz", filas: LUZ },
          { titulo: "Batería", filas: BATERIA_LUZ },
        ];
  const pos = posicion(p.specs);
  const fuera = new Set<string>([...(pos === "delantera" ? ["Luz de freno"] : []), ...(pos === "trasera" ? ["Alcance del haz"] : [])]);
  const todos = p.familia === "ciclocomputador" ? apartadosAcc(comoAccesorio(p), p.peso, p.discrepancias) : aplicar(grupos, p);
  return todos
    .map((g) => ({ ...g, filas: g.filas.filter((f) => f.valor !== null && !fuera.has(f.label)) }))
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
    cifra(p.peso, " g"),
    texto(s.charging),
    s.montaje === "casco" ? "para casco" : null,
  ].filter((x): x is string => !!x).slice(0, 5);
}

/**
 * Avisos que hay que leer antes de comprar (no van en el ⓘ del precio): luz de dinamo, varias unidades, peculiaridades de
 * la marca y avisos de envío de los relojes. Nunca data_notes entero: ahí hay notas internas de captura.
 */
export function avisos(p: Producto): string[] {
  const s = p.specs;
  const out: string[] = [];
  if (s.positioning_type === "magnetico") out.push("Tecnología magnética: no GPS.");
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
