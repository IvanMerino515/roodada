// Recomendador de accesorios (3-12-2026): tipos compartidos entre el servidor (load.ts), la lógica (recomendar.ts) y la guía.

/** delantera y trasera: luces sin radar */
export type TipoAcc = "gps" | "delantera" | "trasera" | "radar" | "rodillo";

export type Accesorio = {
  id: number;
  slug: string;
  nombre: string;
  modelo: string;
  modeloId: number;
  marca: string;
  marcaSlug: string;
  tipo: TipoAcc;
  /** Céntimos de €; null = la marca no publica precio */
  precio: number | null;
  /** De dónde sale el precio: oferta de la tienda, PVP de la marca (sin tienda) o sin precio */
  origen: "tienda" | "pvp" | "sin_precio";
  /** Si el precio en € es una conversión: moneda original e importe (unidades menores) */
  convertido: { moneda: string; original: number } | null;
  foto: string | null;
  /** Peso oficial en gramos (variants.weight_g) */
  peso: number | null;
  specs: Record<string, unknown>;
};
