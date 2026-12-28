// Modelo de datos de la web. Es una versión compacta de variant_listing + variant_sizes
// (ver docs/data/ANALISIS.md). null = la marca no publica el dato; nunca se inventa.

export type Category = "bici-carretera" | "bici-gravel" | "bici-mtb" | "bici-urbana" | "bici-infantil";

export type Discipline =
  | "competicion" | "aero" | "endurance" | "triatlon" | "ciclocross" | "gravel"
  | "xc" | "trail" | "enduro" | "descenso" | "dirt" | "fat"
  | "urbana" | "trekking" | "cargo" | "plegable" | "infantil";

export type Specs = {
  discipline: Discipline;
  groupset: string | null;
  groupsetBrand: string | null;
  shifting: "mecanico" | "electronico" | null;
  shiftingSystem: "di2" | "axs" | "eps" | "electronico_otro" | null;
  speeds: number | null;
  drivetrain: string | null;
  /** Dientes de los platos («50/34», «40»); null si la marca no los publica */
  chainrings: string | null;
  /** Piñones del cassette («11-34»); null si la marca no los publica */
  cassetteRange: string | null;
  brakes: string | null;
  suspension: "rigida" | "delantera" | "doble" | null;
  travelFrontMm: number | null;
  travelRearMm: number | null;
  wheelSize: string | null;
  tyreWidthMm: number | null;
  maxTyreWidthMm: number | null;
  tubeless: boolean | null; // en origen solo se marca cuando es true
  dropperPost: boolean;
  batteryWh: number | null;
  /** Autonomía que publica la marca («hasta X km»), si la da; y el texto tal cual (specs.range_km / range_text) */
  rangeKm: number | null;
  rangeText: string | null;
  motorBrand: string | null;
  motorTorqueNm: number | null;
  /** Potenciómetro de serie según la ficha de la marca (specs.power_meter); false si no lo lleva o no consta */
  powerMeter: boolean;
  lights: boolean;
  fenders: boolean;
  rack: boolean;
  kickstand: boolean;
};

export type Size = {
  label: string;
  order: number;
  heightMin: number | null;
  heightMax: number | null;
  heightSource: "oficial" | "estimado" | null;
  stackMm: number | null;
  reachMm: number | null;
  /** Altura del tubo horizontal sobre el suelo: con la entrepierna dice si pasas por encima */
  standoverMm: number | null;
};

export type Bike = {
  id: number;
  slug: string;
  name: string;
  modelId: number;
  modelName: string;
  brand: string;
  brandSlug: string;
  category: Category;
  electric: boolean;
  frameMaterial: string | null;
  weightG: number | null;
  /** Peso calculado por el modelo de la base cuando la marca no publica el oficial; null si hay oficial */
  weightEstimate: { grams: number; label: string } | null;
  modelYear: number | null;
  priceCents: number;
  /**
   * Cómo se puede mostrar el precio (src/lib/format.ts → priceLabel):
   * "ok" precio en €; "desde" precio de partida de un configurador; "sin_euros" la oferta está en stock pero sin
   * precio en € (tienda en $ o £, o la web no lo mostraba); "agotada" sin oferta en stock. Con "sin_euros" y
   * "agotada", priceCents vale 0 solo para que las cuentas no fallen: nunca se enseña.
   */
  priceState: "ok" | "desde" | "estimado" | "convertido" | "sin_euros" | "agotada";
  inStock: boolean;
  imageUrl: string;
  officialUrl: string;
  specs: Specs;
  sizes: Size[];
  /** Gama del grupo 1–5 (tiers.ts); null si no se puede deducir */
  tier: number | null;
  /** Percentiles dentro de su cohorte (categoría + eléctrica), 0 = mínimo, 1 = máximo */
  /**
   * weightAny: como weight, pero con el peso estimado cuando la marca no publica el oficial (comparado con los pesos
   * oficiales de su cohorte). Lo usan el recomendador y la nota calidad-precio (ahí, a media fuerza).
   */
  pct: { price: number; weight: number | null; weightAny: number | null; tyre: number | null; battery: number | null };
  /** Nota calidad-precio 0–10 (calidad.ts; en infantil, quality.ts) */
  quality: QualityScore;
};

export type QualityScore = {
  total: number;
  partials: Record<string, number | null>;
  /** Parte del peso de la fórmula cubierta con datos reales (0–1) */
  coverage: number;
  formulaVersion: number;
  /** Lo que más le suma, dicho con un ejemplo frente a las de su precio (tarjetas de la guía) */
  ejemplo?: string | null;
};
