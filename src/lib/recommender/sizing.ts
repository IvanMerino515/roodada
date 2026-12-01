// Talla recomendada por altura (docs/data/ANALISIS.md §5). Tres resultados, siempre visibles:
// "oficial" (la altura cae en el rango que publica la marca), "estimada" (rango estimado) y
// "entre" (solape de dos tallas, o hueco entre dos tallas; fuera de la tabla, solo a menos de GAP_CM).
import type { Size } from "../catalog/types";

export const GAP_CM = 3;
/** Holgura mínima cómoda entre la entrepierna y el tubo horizontal */
export const STANDOVER_MARGIN_MM = 20;

export type SizeFit = {
  /** unica: talla única sin alturas publicadas (muchas plegables y de carga): entra, pero hay que probarla */
  fit: "oficial" | "estimada" | "entre" | "unica";
  size: Size;
  /** La otra talla posible cuando fit = "entre" */
  alternative?: Size;
};

const hasRange = (s: Size): s is Size & { heightMin: number; heightMax: number } =>
  s.heightMin !== null && s.heightMax !== null;
const center = (s: Size & { heightMin: number; heightMax: number }) => (s.heightMin + s.heightMax) / 2;

/**
 * Talla por altura. Con la entrepierna, si estás entre dos tallas y la elegida te deja poca holgura
 * sobre el tubo, se prefiere la otra.
 */
/**
 * Talla única sin alturas publicadas: solo la acepta quien lo pide (la guía) y solo para alturas de adulto
 * (UNICA_CM): la marca no dice para quién es, así que se trata como «pruébala», nunca como talla segura.
 */
export const UNICA_CM = { min: 150, max: 195 } as const;

export function fitSize(sizes: Size[], heightCm: number, inseamCm?: number, opts: { unica?: boolean } = {}): SizeFit | null {
  const fit = fitByHeight(sizes, heightCm, opts.unica === true);
  if (fit?.fit === "entre" && fit.alternative && inseamCm) {
    const main = standoverClearance(fit.size, inseamCm);
    const alt = standoverClearance(fit.alternative, inseamCm);
    if (main !== null && alt !== null && main < STANDOVER_MARGIN_MM && alt >= STANDOVER_MARGIN_MM) {
      return { fit: "entre", size: fit.alternative, alternative: fit.size };
    }
  }
  return fit;
}

/** Milímetros entre la entrepierna y el tubo horizontal; negativo = no pasas por encima. null sin datos. */
export function standoverClearance(size: Size, inseamCm?: number): number | null {
  if (!inseamCm || size.standoverMm === null) return null;
  return inseamCm * 10 - size.standoverMm;
}

function fitByHeight(sizes: Size[], heightCm: number, unica: boolean): SizeFit | null {
  const ranged = sizes.filter(hasRange).sort((a, b) => a.heightMin - b.heightMin);
  if (ranged.length === 0) {
    const adulto = heightCm >= UNICA_CM.min && heightCm <= UNICA_CM.max;
    return unica && adulto && sizes.length === 1 ? { fit: "unica", size: sizes[0] } : null;
  }

  const inside = ranged.filter((s) => heightCm >= s.heightMin && heightCm <= s.heightMax);
  if (inside.length === 1) {
    const s = inside[0];
    return { fit: s.heightSource === "oficial" ? "oficial" : "estimada", size: s };
  }
  if (inside.length > 1) {
    const [a, b] = [...inside].sort((x, y) => Math.abs(center(x) - heightCm) - Math.abs(center(y) - heightCm));
    return { fit: "entre", size: a, alternative: b };
  }

  // Ninguna talla cubre la altura. En un hueco entre dos tallas de la misma bici (BH deja huecos de hasta
  // 16 cm en sus tablas), estás entre esas dos, sea cual sea el hueco. Por encima o por debajo de toda la
  // tabla, solo si hay una talla a menos de GAP_CM; si no, no encaja
  const below = ranged.filter((s) => s.heightMax < heightCm).at(-1);
  const above = ranged.find((s) => s.heightMin > heightCm);
  const dBelow = below ? heightCm - below.heightMax : Infinity;
  const dAbove = above ? above.heightMin - heightCm : Infinity;
  if (below && above) {
    const [near, far] = dBelow <= dAbove ? [below, above] : [above, below];
    return { fit: "entre", size: near, alternative: far };
  }
  if (Math.min(dBelow, dAbove) > GAP_CM) return null;
  const nearest = dBelow <= dAbove ? below! : above!;
  const other = nearest === below ? above : below;
  const otherClose = other && Math.max(dBelow, dAbove) <= GAP_CM ? other : undefined;
  return { fit: "entre", size: nearest, alternative: otherClose };
}

/** Relación stack/reach: más alta = postura más erguida y cómoda */
export function uprightRatio(s: Size): number | null {
  return s.stackMm && s.reachMm ? s.stackMm / s.reachMm : null;
}
