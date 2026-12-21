// Comparador de accesorios: luces (20-12-2026) y ciclocomputadores (21-12-2026, tickets T8-T10 y T13). Bocetos en docs/mockups/
// del repo de datos. Reglas de Edgar: las mismas filas que la ficha; «No publicado» si otro sí tiene el dato; el que gana, con ●
// y en amarillo, y solo entre los del mismo tipo (`tipoDe`). Funciones puras.
import { explica, nombres, sino, sub, type Apartado } from "../accesorios/ficha";
import { energiaDe } from "../accesorios/recomendar";
import { MAX_COMPARAR, POSICIONES, RUTA_GPS, rutaLuces, type Posicion } from "./posiciones";
import { avisosPrecio, disponible, precioTexto } from "./precio";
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

/** Lo mismo para los ciclocomputadores: con y sin GPS se pueden mezclar (boceto aprobado) */
export const seleccionGps = (slugs: string[], todos: Producto[]): Producto[] =>
  [...new Set(slugs)].flatMap((s) => todos.find((p) => p.slug === s && p.familia === "ciclocomputador") ?? []).slice(0, MAX_COMPARAR);

/** Dirección del comparador con este producto ya puesto; null si su familia aún no tiene comparador */
export function rutaCompararCon(p: Producto): string | null {
  const pos = posicionDe(p);
  return pos ? rutaLuces(pos) + p.slug : p.familia === "ciclocomputador" ? RUTA_GPS + p.slug : null;
}

const alimentacion = (p: Producto) => energiaDe(p.specs);

/** Solo compiten entre sí los del mismo tipo: luces con la misma alimentación, ciclocomputadores con el mismo posicionamiento */
export const tipoDe = (p: Producto): string => (p.familia === "ciclocomputador" ? String(p.specs.positioning_type ?? "gps") : alimentacion(p));

/** Etiqueta en la cabecera del que no es del tipo corriente */
export const etiquetaDe = (p: Producto): string | null =>
  ({ dinamo: "Dinamo", "e-bike": "Para e-bike", magnetico: "Magnético · sin GPS", sensor_inalambrico: "Sin GPS" })[tipoDe(p)] ?? null;

const n = (v: unknown) => (typeof v === "number" ? v : null);

/** La mayor autonomía publicada. No cuentan la de solo radar ni la que solo se da a máxima potencia (la marca calla la larga) */
function autonomia(v: unknown): number | null {
  if (typeof v === "number") return v;
  if (!v || typeof v !== "object") return null;
  const xs = Object.entries(v).filter(([k, x]) => typeof x === "number" && !k.includes("radar")) as [string, number][];
  return !xs.length || (xs.length === 1 && xs[0][0] === "alta") ? null : Math.max(...xs.map(([, x]) => x));
}

/** Lo que se puede medir. Gana el mayor, menos en precio y peso. Sin cifra (null) no compite */
const MEDIDAS: Record<string, (p: Producto) => number | null> = {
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
  // Ciclocomputadores (T9)
  Capacidad: (p) => n(p.specs.battery_mah),
  "Garantía": (p) => n(p.specs.warranty_years),
  "Tamaño": (p) => n(p.specs.screen_size_in ?? sub(p.specs.screen, "size_in")),
  "Campos por página": (p) => n(p.specs.data_fields_per_page),
  Memoria: (p) => n(p.specs.storage_gb),
  RAM: (p) => n(p.specs.ram_gb),
};
const GANA_MENOR = new Set(["Precio", "Peso"]);

/** valor null: «No publicado», o `noAplica` si el producto no puede tener ese dato */
export type Celda = { valor: string | null; info?: string; noAplica?: string; gana: boolean };
export type FilaComparada = { label: string; celdas: Celda[]; cambia: boolean };

function noAplica(label: string, titulo: string, p: Producto): string | undefined {
  if (p.familia === "ciclocomputador") {
    if (p.specs.has_gps === false && (label === "GPS multibanda" || label === "Satélites")) return "Sin GPS";
    // La duración de la pila la da la marca en años: está en el ⓘ de «Tipo»
    return p.specs.battery_kind === "pila" && titulo === "Batería" ? "No aplica: va con pila" : undefined;
  }
  if (titulo === "Radar" && p.specs.radar !== true) return "Sin radar";
  const al = alimentacion(p);
  if (al !== "bateria" && (titulo === "Batería" || label === "Tipo de carga")) return al === "dinamo" ? "No aplica: va con dinamo" : "No aplica: va con la batería de la e-bike";
}

/** Los apartados de la ficha, con precio y disponibilidad delante y lo que solo sale al comparar */
function apartadosDe(p: Producto): Apartado[] {
  const conectividad = { label: "Conectividad", valor: nombres(p.specs.connectivity), info: explicaConectividad(p.specs.connectivity) };
  return apartadosCompletos(p).map((g) => {
    if (g.titulo === "General") return { ...g, filas: [
      { label: "Precio", valor: p.precio === null ? null : precioTexto(p), info: avisosPrecio(p).join(" ") || undefined },
      { label: "Disponible", valor: disponible(p) },
      ...g.filas,
    ] };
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
      return { label, celdas, cambia: new Set(celdas.map((c) => sinOrden(c.valor ?? c.noAplica ?? ""))).size > 1 };
    }).filter((x) => x.celdas.some((c) => c.valor !== null)),
  })).filter((g) => g.filas.length > 0);
}
