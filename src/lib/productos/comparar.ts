// Comparador de accesorios: luces (20-12-2026), ciclocomputadores (21-12-2026, tickets T8-T10 y T13) y relojes (22-12-2026, M2). Bocetos en docs/mockups/
// del repo de datos. Reglas de Edgar: las mismas filas que la ficha; «No publicado» si otro sí tiene el dato; el que gana, con ●
// y en amarillo, y solo entre los del mismo tipo (`tipoDe`). Funciones puras.
import { explica, nombres, sino, sub, type Apartado } from "../accesorios/ficha";
import { energiaDe } from "../accesorios/recomendar";
import { MAX_COMPARAR, POSICIONES, RUTA_GPS, RUTA_RELOJES, RUTA_RODILLOS, rutaLuces, type Posicion } from "./posiciones";
import { avisosPrecio, disponible, precioTexto } from "./precio";
import type { Familia } from "./familias";
import { horasReloj } from "./reloj";
import { apartadosCompletos, explicaConectividad } from "./specs";
import type { Producto } from "./tipos";

export const posicionDe = (p: Producto): Posicion | null =>
  p.familia.startsWith("luz-") && typeof p.specs.position === "string" && p.specs.position in POSICIONES ? (p.specs.position as Posicion) : null;

/** Qué se compara según la dirección: hasta cuatro luces sin repetir y todas de la misma posición (manda `tipo`; si falta, la primera luz) */
export function seleccion(tipo: string | undefined, slugs: string[], todos: Producto[]): { pos: Posicion; luces: Producto[] } {
  const xs = [...new Set(slugs)].flatMap((s) => todos.find((p) => p.slug === s && posicionDe(p)) ?? []);
  const pos = (Object.keys(POSICIONES) as Posicion[]).find((k) => POSICIONES[k].ruta === tipo) ?? (xs[0] && posicionDe(xs[0])) ?? "delantera";
  return { pos, luces: xs.filter((p) => posicionDe(p) === pos).slice(0, MAX_COMPARAR) };
}

/** Lo mismo para ciclocomputadores y relojes: con y sin GPS se pueden mezclar (bocetos aprobados) */
export const seleccionDe = (familia: Familia, slugs: string[], todos: Producto[]): Producto[] =>
  [...new Set(slugs)].flatMap((s) => todos.find((p) => p.slug === s && p.familia === familia) ?? []).slice(0, MAX_COMPARAR);

/** Dirección del comparador con este producto ya puesto; null si no se puede comparar */
export function rutaCompararCon(p: Producto): string | null {
  const pos = posicionDe(p);
  return pos ? rutaLuces(pos) + p.slug : p.familia === "ciclocomputador" ? RUTA_GPS + p.slug : p.familia === "reloj" ? RUTA_RELOJES + p.slug : p.familia === "rodillo" ? RUTA_RODILLOS + p.slug : null;
}

const alimentacion = (p: Producto) => energiaDe(p.specs);

/** Solo compiten entre sí los del mismo tipo: luces con la misma alimentación, ciclocomputadores y relojes con el mismo posicionamiento, rodillos del mismo tipo */
export const tipoDe = (p: Producto): string => (p.familia.startsWith("luz-") ? alimentacion(p) : p.familia === "rodillo" ? String(p.specs.trainer_type) : String(p.specs.positioning_type ?? "gps"));

/** Etiqueta en la cabecera del que no es del tipo corriente */
export const etiquetaDe = (p: Producto): string | null =>
  ({ dinamo: "Dinamo", "e-bike": "Para e-bike", magnetico: "Magnético · sin GPS", sensor_inalambrico: "Sin GPS", sin_gps: "Sin GPS", rueda: "De rueda", rodillo_libre: "De rulos" })[tipoDe(p)] ?? null;

const n = (v: unknown) => (typeof v === "number" ? v : null);

/** La mayor autonomía publicada. No cuentan la de solo radar ni la que solo se da a máxima potencia (la marca calla la larga) */
function autonomia(v: unknown): number | null {
  if (typeof v === "number") return v;
  if (!v || typeof v !== "object") return null;
  const xs = Object.entries(v).filter(([k, x]) => typeof x === "number" && !k.includes("radar")) as [string, number][];
  return !xs.length || (xs.length === 1 && xs[0][0] === "alta") ? null : Math.max(...xs.map(([, x]) => x));
}

/** Lo que se puede medir. Gana el mayor, menos en precio y peso. Sin cifra (null) no compite */
/**
 * Horas de una carga completa. Las marcas lo escriben de mil formas («2:30 hrs», «2-4 h», «3 h con adaptador; 5 h con
 * ordenador»): si hay varios cargadores, el más rápido; si es un margen, lo más largo. Una carga parcial («80 % en…») no vale
 */
export function horasDeCarga(v: unknown): number | null {
  if (typeof v !== "string" || v.includes("%")) return null;
  const t = v.replace(/(?!^)[(（].*?[)）]/g, " ").replace(/(\d),(\d)/g, "$1.$2").replace(/[\d.]+\s*-\s*(?=[\d.]+\s*(h|min))/gi, "");
  const hs = [...t.matchAll(/(\d+):(\d\d)\s*h|(\d+(?:\.\d+)?)\s*h(?:oras|rs)?(?:\s*(\d+)\s*min)?|(\d+)\s*min/gi)]
    .map(([, h, m, H, M, soloMin]) => (h ? +h + +m / 60 : H ? +H + +(M ?? 0) / 60 : +soloMin / 60)).filter((x) => x > 0);
  return hs.length ? Math.min(...hs) : null;
}

export const MEDIDAS: Record<string, (p: Producto) => number | null> = {
  // El precio de un paquete de varias unidades no se puede comparar con el de una
  Precio: (p) => ((n(p.specs.unidades) ?? 1) > 1 ? null : p.precio),
  Peso: (p) => p.peso,
  "Resistencia al agua": (p) => { const m = /^IP[0-6X](\d)$/i.exec(String(p.specs.water_rating ?? "").trim()); return m ? Number(m[1]) : null; },
  // Estimados desde lux: se enseñan con su ⓘ, pero no ganan a una cifra oficial
  "Lúmenes máximos": (p) => (p.specs.lumens_estimado ? null : n(p.specs.lumens_max)),
  "Lúmenes continuos": (p) => n(p.specs.lumens_continuous),
  "Alcance del haz": (p) => n(p.specs.beam_range_m),
  "Se ve de día a": (p) => n(p.specs.daylight_visible_km),
  "Ángulo de visión": (p) => n(p.specs.viewing_angle_deg),
  "Detecta coches a": (p) => n(p.specs.radar_range_m),
  "Vehículos a la vez": (p) => n(p.specs.radar_targets_max),
  "Autonomía": (p) => autonomia(p.specs.battery_hours ?? sub(p.specs.battery, "hours")),
  "Batería": (p) => n(p.specs.battery_mah),
  "Tiempo de carga": (p) => horasDeCarga(p.specs.charge_time_text),
  // Ciclocomputadores (T9)
  // En los relojes no compite: no está en las reglas aprobadas y lo que importa son las horas
  Capacidad: (p) => (p.familia === "reloj" ? null : n(p.specs.battery_mah)),
  "Garantía": (p) => n(p.specs.warranty_years),
  "Tamaño": (p) => n(p.specs.screen_size_in ?? sub(p.specs.screen, "size_in")),
  "Campos por página": (p) => n(p.specs.data_fields_per_page),
  Memoria: (p) => n(p.specs.storage_gb),
  RAM: (p) => n(p.specs.ram_gb),
  // Relojes: cada modo de batería compite por separado
  "Modo reloj": (p) => n(horasReloj(p.specs)),
  "Con GPS": (p) => n(p.specs.battery_hours_gps),
  "Ahorro de energía": (p) => n(p.specs.battery_hours_saver),
  ATM: (p) => n(p.specs.water_rating_atm),
  // Rodillos. El ruido solo se compara medido a la misma velocidad: casi todas las marcas, a 25 km/h
  "Potencia máxima": (p) => n(p.specs.max_power_w),
  "Pendiente máxima": (p) => n(p.specs.max_grade_pct),
  "Precisión": (p) => n(p.specs.accuracy_pct),
  Ruido: (p) => (p.specs.noise_speed_kmh === 25 ? n(p.specs.noise_db) : null),
  "Peso máximo del ciclista": (p) => n(p.specs.max_rider_weight_kg),
};
const GANA_MENOR = new Set(["Precio", "Peso", "Tiempo de carga", "Precisión", "Ruido"]);

/** valor null: «No publicado», o `noAplica` si el producto no puede tener ese dato */
export type Celda = { valor: string | null; info?: string; noAplica?: string; gana: boolean };
export type FilaComparada = { label: string; celdas: Celda[]; cambia: boolean };

function noAplica(label: string, titulo: string, p: Producto): string | undefined {
  if (p.familia === "ciclocomputador") {
    if (p.specs.has_gps === false && (label === "GPS multibanda" || label === "Satélites")) return "Sin GPS";
    // La duración de la pila la da la marca en años: está en el ⓘ de «Tipo»
    return p.specs.battery_kind === "pila" && titulo === "Batería" ? "No aplica: va con pila" : undefined;
  }
  if (p.familia === "reloj") {
    if (p.specs.has_gps === false && (label.startsWith("Con GPS") || label === "Satélites")) return "Sin GPS";
    // Una pulsera (vívosmart) se elige por la talla de la correa
    return label === "Diámetro de la esfera" && p.talla && !/mm/.test(p.talla) ? "No aplica: va por talla de correa" : undefined;
  }
  if (p.familia === "rodillo") return p.specs.smart === false && ["Pendiente máxima", "Precisión", "Apps"].includes(label) ? "No es interactivo" : undefined;
  if (titulo === "Radar" && p.specs.radar !== true) return "Sin radar";
  const al = alimentacion(p);
  if (al !== "bateria" && (titulo === "Batería" || label === "Tipo de carga")) return al === "dinamo" ? "No aplica: va con dinamo" : "No aplica: va con la batería de la e-bike";
}

const compra = (p: Producto): Apartado["filas"] => [
  { label: "Precio", valor: p.precio === null ? null : precioTexto(p), info: avisosPrecio(p).join(" ") || undefined },
  { label: "Disponible", valor: disponible(p) },
];

/**
 * Relojes: el precio, lo primero (Edgar, 22-12-2026), y justo debajo el diámetro de la esfera (cada tamaño tiene su precio). Los nombres de
 * los sistemas de cada marca no van con el dato: salen aparte, en «Además este dispositivo tiene…», y no compiten.
 */
function apartadosReloj(p: Producto): Apartado[] {
  const esfera = (f: { label: string }) => f.label === "Diámetro de la esfera" || f.label === "Talla de la correa";
  return apartadosCompletos(p).map((g) => {
    if (g.titulo === "General") return { ...g, filas: [compra(p)[0], ...g.filas.filter(esfera), compra(p)[1], ...g.filas.filter((f) => !esfera(f))] };
    return { ...g, filas: g.filas.map((f) => (g.titulo === "Recuperación" || f.label.startsWith("Asistente de subidas") ? { ...f, valor: f.valor && sinNombre(f.valor) } : f)) };
  });
}

/** «Sí · ClimbPro» o «Sí (Garmin Pay)» → «Sí»: el nombre que le pone cada marca no es una diferencia */
const sinNombre = (v: string) => v.replace(/^Sí (·|\().*$/, "Sí");

/** Los apartados de la ficha, con precio y disponibilidad delante y lo que solo sale al comparar */
function apartadosDe(p: Producto): Apartado[] {
  if (p.familia === "reloj") return apartadosReloj(p);
  const conectividad = { label: "Conectividad", valor: nombres(p.specs.connectivity), info: explicaConectividad(p.specs.connectivity) };
  return apartadosCompletos(p).map((g) => {
    if (g.titulo === "General") return { ...g, filas: [...compra(p), ...g.filas] };
    if (p.familia === "rodillo") return g;
    if (p.familia === "ciclocomputador") return g.titulo !== "Navegación" ? g : { ...g, filas: [...g.filas, {
      // T13: solo en el comparador
      label: "Avisos de cruces de senderos", valor: sino(p.specs.trail_junction_alerts),
      info: explica("trail_junction_alerts", "Te avisa de los cruces de senderos que tienes por delante.", "No te avisa de los cruces de senderos.")(p.specs) ?? undefined,
    }] };
    // La ficha solo enseña la conectividad en las de radar; aquí, en todas las luces que la publican
    if (g.titulo === "Radar") return { ...g, filas: g.filas.filter((f) => f.label !== "Conectividad") };
    return g.titulo === "Luz" ? { ...g, filas: [...g.filas, conectividad] } : g;
  });
}

/** «ANT+, Bluetooth» y «Bluetooth, ANT+» son lo mismo: la fila no cambia */
const sinOrden = (v: string) => v.toLowerCase().split(", ").sort().join();

/** Filas por apartado de productos de la misma familia. Una fila sale si alguno tiene el dato */
export function comparar(ps: Producto[]): { titulo: string; filas: FilaComparada[] }[] {
  const datos = ps.map(apartadosDe);
  const tipos = ps.map(tipoDe);
  return (datos[0] ?? []).map(({ titulo, filas }, g) => ({
    titulo,
    filas: filas.map(({ label }, f): FilaComparada => {
      const xs = datos.map((d) => d[g].filas[f]);
      const nums = ps.map((p, i) => (xs[i].valor === null ? null : MEDIDAS[label]?.(p) ?? null));
      const ganan = new Set<number>();
      for (const tipo of new Set(tipos)) {
        const ix = ps.map((_, i) => i).filter((i) => nums[i] !== null && tipos[i] === tipo);
        const vs = ix.map((i) => nums[i]!);
        if (new Set(vs).size < 2) continue; // hacen falta dos datos y que no empaten todos
        const mejor = GANA_MENOR.has(label) ? Math.min(...vs) : Math.max(...vs);
        ix.filter((i) => nums[i] === mejor).forEach((i) => ganan.add(i));
      }
      const celdas = xs.map((x, i): Celda =>
        x.valor !== null ? { valor: x.valor, info: x.info, gana: ganan.has(i) } : { valor: null, noAplica: noAplica(label, titulo, ps[i]), gana: false });
      return { label, celdas, cambia: new Set(celdas.map((c) => sinOrden(sinNombre(c.valor ?? c.noAplica ?? "")))).size > 1 };
    }).filter((x) => x.celdas.some((c) => c.valor !== null)),
  })).filter((g) => g.filas.length > 0);
}
