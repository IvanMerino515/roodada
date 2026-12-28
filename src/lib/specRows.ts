// Filas de especificaciones: una sola definición para la ficha y la comparativa.
import { tieneNota } from "./recommender/calidad";
import { autonomiaTexto } from "./catalog/autonomia";
import type { Bike } from "./catalog/types";
import { CATEGORY_LABEL, DISCIPLINE_LABEL, kg, label, priceLabel } from "./format";
import { TIER_LABELS } from "./recommender/tiers";

/**
 * Marcas cuyas bicis se customizan al comprarlas (su web deja elegir grupo, ruedas, cockpit…): el peso puede variar mucho.
 * Edgar, 3-12-2026: aviso DENTRO del ⓘ del peso, detrás del de oficial/estimado (si hay peso oficial, se enseña el oficial).
 */
const PESO_CUSTOMIZABLE = new Set(["avenger", "elves", "winspace", "cbk", "kdns"]);
const AVISO_CUSTOM = "Esta bici suele customizarse al comprarla: el peso puede variar mucho.";

export type SpecRow = {
  group: string;
  label: string;
  value: (b: Bike) => string | null;
  /** Para resaltar la mejor en la comparativa: mayor o menor es mejor */
  better?: "higher" | "lower";
  numeric?: (b: Bike) => number | null;
  /** Aclaración visible bajo el valor (p. ej. que el dato es una estimación) */
  note?: (b: Bike) => string | null;
  /** Explicación tras un ⓘ junto al valor (de dónde sale el dato) */
  info?: (b: Bike) => string | null;
  /** En General: si ninguna bici tiene el dato, la fila no sale (las demás de General salen siempre) */
  optional?: boolean;
};

/** Con suspensión delantera o doble. Sin ella (carretera, triatlón, gravel rígida…) no se enseña el apartado */
const hasSuspension = (b: Bike) => b.specs.suspension === "delantera" || b.specs.suspension === "doble";

const mm = (v: number | null) => (v === null ? null : `${v} mm`);
const yes = (v: boolean | null) => (v === null ? null : v ? "Sí" : "No");
const SYSTEM_LABEL: Record<string, string> = { di2: "Di2", axs: "AXS", eps: "EPS" };
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** «Di2 (electrónico)», «105 (mecánico)», «Electrónico», «Mecánico» */
function shiftingText(b: Bike): string | null {
  const { shifting, shiftingSystem, groupset, groupsetBrand } = b.specs;
  if (shifting === "electronico") {
    const sys = shiftingSystem ? SYSTEM_LABEL[shiftingSystem] : undefined;
    return sys ? `${sys} (electrónico)` : "Electrónico";
  }
  if (shifting === "mecanico") {
    const line = groupset && groupsetBrand ? groupset.replace(new RegExp(`^${groupsetBrand}\\s+`, "i"), "").trim() : groupset;
    return line && line.toLowerCase() !== (groupsetBrand ?? "").toLowerCase() ? `${line} (mecánico)` : "Mecánico";
  }
  return null;
}

export const SPEC_ROWS: SpecRow[] = [
  { group: "General", label: "Precio", value: (b) => priceLabel(b), better: "lower", numeric: (b) => (b.priceState === "ok" || b.priceState === "desde" || b.priceState === "estimado" || b.priceState === "convertido" ? b.priceCents : null) },
  { group: "General", label: "Calidad-precio", value: (b) => (!tieneNota(b) ? null : `${b.quality.total.toLocaleString("es-ES", { useGrouping: "always" })}/10`), better: "higher", numeric: (b) => (!tieneNota(b) ? null : b.quality.total) },
  { group: "General", label: "Tipo", value: (b) => `${CATEGORY_LABEL[b.category]} · ${DISCIPLINE_LABEL[b.specs.discipline]}` },
  { group: "General", label: "Eléctrica", value: (b) => yes(b.electric) },
  { group: "General", label: "Cuadro", value: (b) => label(b.frameMaterial) },
  {
    group: "General",
    label: "Peso",
    value: (b) => kg(b.weightG) ?? b.weightEstimate?.label ?? null,
    better: "lower",
    // La estimación no compite por "la más ligera": solo pesos oficiales
    numeric: (b) => b.weightG,
    // ⓘ en los dos casos (Edgar, 25 nov 2026): de dónde sale el peso; y en las customizables, además el aviso (3 dic 2026)
    info: (b) => {
      const origen =
        b.weightG !== null
          ? `El peso de esta bicicleta es el oficial declarado por ${b.brand}.`
          : b.weightEstimate
            ? `El peso en este caso es estimado, ya que ${b.brand} no publica el peso oficial de esta bicicleta.`
            : null;
      const custom = PESO_CUSTOMIZABLE.has(b.brandSlug) ? AVISO_CUSTOM : null;
      return [origen, custom].filter(Boolean).join(" ") || null;
    },
  },
  { group: "General", label: "Año", value: (b) => (b.modelYear ? String(b.modelYear) : null) },
  // Bici rígida con tija telescópica (gravel, sobre todo): sin apartado Suspensión, el dato va aquí y solo si es «Sí»
  { group: "General", label: "Tija telescópica", optional: true, value: (b) => (!hasSuspension(b) && b.specs.dropperPost ? "Sí" : null) },
  { group: "Transmisión", label: "Grupo", value: (b) => b.specs.groupset },
  { group: "Transmisión", label: "Gama", value: (b) => (b.tier ? cap(TIER_LABELS[b.tier]) : null), better: "higher", numeric: (b) => b.tier },
  { group: "Transmisión", label: "Cambio", value: (b) => shiftingText(b) },
  { group: "Transmisión", label: "Velocidades", value: (b) => (b.specs.speeds ? String(b.specs.speeds) : null) },
  { group: "Transmisión", label: "Platos", value: (b) => label(b.specs.drivetrain) },
  { group: "Frenos y ruedas", label: "Frenos", value: (b) => label(b.specs.brakes) },
  { group: "Frenos y ruedas", label: "Rueda", value: (b) => label(b.specs.wheelSize) },
  { group: "Frenos y ruedas", label: "Cubierta", value: (b) => mm(b.specs.tyreWidthMm), better: "higher", numeric: (b) => b.specs.tyreWidthMm },
  { group: "Frenos y ruedas", label: "Paso de rueda máximo", value: (b) => mm(b.specs.maxTyreWidthMm), better: "higher", numeric: (b) => b.specs.maxTyreWidthMm },
  { group: "Frenos y ruedas", label: "Tubeless", value: (b) => (b.specs.tubeless ? "Sí" : null) },
  { group: "Suspensión", label: "Suspensión", value: (b) => label(b.specs.suspension) },
  { group: "Suspensión", label: "Recorrido delantero", value: (b) => (b.specs.travelFrontMm ? mm(b.specs.travelFrontMm) : null) },
  { group: "Suspensión", label: "Recorrido trasero", value: (b) => (b.specs.travelRearMm ? mm(b.specs.travelRearMm) : null) },
  { group: "Suspensión", label: "Tija telescópica", value: (b) => yes(b.specs.dropperPost) },
  { group: "Eléctrica", label: "Motor", value: (b) => (b.electric ? [b.specs.motorBrand, b.specs.motorTorqueNm && `${b.specs.motorTorqueNm} Nm`].filter(Boolean).join(" · ") || null : null) },
  {
    group: "Eléctrica",
    label: "Batería",
    // Eléctrica sin el dato: la fila sale igual («No publicada») para que el ⓘ lo explique
    value: (b) => (b.electric ? (b.specs.batteryWh ? `${b.specs.batteryWh} Wh` : "No publicada") : null),
    better: "higher",
    numeric: (b) => (b.electric ? b.specs.batteryWh : null),
    // El ⓘ de la batería: la autonomía (de la marca o estimada, ver catalog/autonomia.ts)
    info: (b) => (b.electric ? autonomiaTexto(b) : null),
  },
  // «Equipamiento» (luces, guardabarros, portabultos, caballete) quitado el 23 nov (Edgar): no se enseña en ninguna bici
];

/** Filas que tienen sentido para estas bicis (sin la sección eléctrica si ninguna lo es, etc.) */

export function rowsFor(bikes: Bike[]): SpecRow[] {
  const suspension = bikes.some(hasSuspension);
  return SPEC_ROWS.filter(
    (r) =>
      (r.group !== "Suspensión" || suspension) &&
      (bikes.some((b) => r.value(b) !== null) || (r.group === "General" && !r.optional)),
  );
}
