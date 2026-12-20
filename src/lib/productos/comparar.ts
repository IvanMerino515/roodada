// Comparador de luces (20-12-2026, boceto docs/mockups/luces/mockup_comparador_luces_v1.html del repo de datos). Reglas de Edgar:
// delanteras con delanteras y traseras con traseras; las mismas filas que la ficha; «No publicado» si la otra sí tiene el dato;
// la ganadora, con ● y en amarillo. El ● solo entre luces con la misma alimentación. Funciones puras.
import { nombres } from "../accesorios/ficha";
import { MAX_LUCES, POSICIONES, type Posicion } from "./posiciones";
import { avisosPrecio, disponible, precioTexto } from "./precio";
import { apartados, ORDEN_LUZ } from "./specs";
import type { Producto } from "./tipos";

export const posicionDe = (p: Producto): Posicion | null =>
  p.familia.startsWith("luz-") && typeof p.specs.position === "string" && p.specs.position in POSICIONES ? (p.specs.position as Posicion) : null;

/** Qué se compara según la dirección: hasta cuatro luces sin repetir y todas de la misma posición (manda `tipo`; si falta, la primera luz) */
export function seleccion(tipo: string | undefined, slugs: string[], todos: Producto[]): { pos: Posicion; luces: Producto[] } {
  const xs = [...new Set(slugs)].flatMap((s) => todos.find((p) => p.slug === s && posicionDe(p)) ?? []);
  const pos = (Object.keys(POSICIONES) as Posicion[]).find((k) => POSICIONES[k].ruta === tipo) ?? (xs[0] && posicionDe(xs[0])) ?? "delantera";
  return { pos, luces: xs.filter((p) => posicionDe(p) === pos).slice(0, MAX_LUCES) };
}

type Alimentacion = "bateria" | "dinamo" | "e-bike";
/** Pilas y batería externa cuentan como batería */
export const alimentacion = (p: Producto): Alimentacion =>
  p.specs.alimentacion === "dinamo" || p.specs.alimentacion === "e-bike" ? p.specs.alimentacion : "bateria";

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
  "Autonomía": (p) => autonomia(p.specs.battery_hours),
  "Batería": (p) => n(p.specs.battery_mah),
};
const GANA_MENOR = new Set(["Precio", "Peso"]);

/** valor null: «No publicado», o `noAplica` si la luz no puede tener ese dato */
export type Celda = { valor: string | null; info?: string; noAplica?: string; gana: boolean };
export type FilaComparada = { label: string; celdas: Celda[]; cambia: boolean };

function noAplica(label: string, titulo: string, p: Producto): string | undefined {
  if (titulo === "Radar" && p.specs.radar !== true) return "Sin radar";
  const al = alimentacion(p);
  if (al !== "bateria" && (titulo === "Batería" || label === "Tipo de carga")) return al === "dinamo" ? "No aplica: va con dinamo" : "No aplica: va con la batería de la e-bike";
}

/** Filas por apartado. Una fila sale si alguna luz tiene el dato */
export function compararLuces(ps: Producto[]): { titulo: string; filas: FilaComparada[] }[] {
  const datos = ps.map((p) => {
    const f = new Map<string, { valor: string | null; info?: string }>(apartados(p).flatMap((g) => g.filas.map((x) => [x.label, x] as const)));
    if (p.precio !== null) f.set("Precio", { valor: precioTexto(p), info: avisosPrecio(p).join(" ") || undefined });
    f.set("Disponible", { valor: disponible(p) });
    // La ficha solo la enseña en las de radar; aquí, en todas las que la publican
    f.set("Conectividad", { valor: f.get("Conectividad")?.valor ?? nombres(p.specs.connectivity), info: f.get("Conectividad")?.info });
    return f;
  });
  return ORDEN_LUZ.map(({ titulo, labels }) => ({
    titulo,
    filas: labels.filter((l) => datos.some((d) => d.get(l)?.valor)).map((label) => {
      const ganan = new Set<number>();
      const nums = ps.map((p) => MEDIDAS[label]?.(p) ?? null);
      for (const al of new Set(ps.map(alimentacion))) {
        const ix = ps.map((_, i) => i).filter((i) => nums[i] !== null && datos[i].get(label)?.valor && alimentacion(ps[i]) === al);
        const vs = ix.map((i) => nums[i]!);
        if (new Set(vs).size < 2) continue; // hacen falta dos datos y que no empaten todas
        const mejor = GANA_MENOR.has(label) ? Math.min(...vs) : Math.max(...vs);
        ix.filter((i) => nums[i] === mejor).forEach((i) => ganan.add(i));
      }
      const celdas = datos.map((d, i): Celda => {
        const x = d.get(label);
        return x?.valor ? { valor: x.valor, info: x.info, gana: ganan.has(i) } : { valor: null, noAplica: noAplica(label, titulo, ps[i]), gana: false };
      });
      return { label, celdas, cambia: new Set(celdas.map((c) => c.valor ?? c.noAplica)).size > 1 };
    }),
  })).filter((g) => g.filas.length > 0);
}
