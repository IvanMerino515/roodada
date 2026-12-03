// Recomendador de accesorios (3-12-2026): tipos compartidos entre el servidor (load.ts), la lógica (recomendar.ts) y la guía.

export type TipoAcc = "gps" | "radar";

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
  url: string;
  specs: Record<string, unknown>;
};

/** Ficha de un accesorio: todo lo de la tarjeta más fotos, tienda, stock, fecha y notas */
export type FichaAcc = {
  a: Accesorio;
  fotos: { url: string; alt: string | null }[];
  tienda: string | null;
  enStock: boolean | null;
  comprobado: string | null;
  notas: string | null;
  otros: Accesorio[];
};
