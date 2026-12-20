// Producto que no es bici (8-12-2026): lo que necesitan la ficha, los listados y las tarjetas. Lo carga productos/load.ts.
import type { TipoAcc } from "../accesorios/tipos";
import type { Familia } from "./familias";

/** Tienda por la que se sale a comprar (por /ir/<slug>) */
export type Salida = {
  ofertaId: number | null;
  tienda: string | null;
  /** Dirección de la tienda (la de afiliado, si la hay, la pone /ir solo para personas) */
  url: string;
  afiliado: string | null;
  /** stores.shipping_note: se enseña en el ⓘ del precio, nunca se suma */
  envio: string | null;
};

/** Dato que la web oficial y la ficha técnica dan distinto (specs_raw.ficha_v2.discrepancias): manda la ficha técnica */
export type Discrepancia = { campo: string; web: string; tecnica: string };

export type Producto = {
  id: number;
  slug: string;
  nombre: string;
  modelo: string;
  modeloId: number;
  marca: string;
  marcaSlug: string;
  familia: Familia;
  /** Lo que entiende el recomendador de accesorios (gps, radar); null en las demás familias */
  tipo: TipoAcc | null;
  /** Céntimos de €; null = sin precio */
  precio: number | null;
  /**
   * De dónde sale el precio (ACCESORIOS_FRONT.md): «tienda» (oferta), «pvp» (solo PVP de la marca, o la tienda no da precio:
   * Rockbros) o «sin_precio» (BBB)
   */
  origen: "tienda" | "pvp" | "sin_precio";
  /** Conversión a € desde otra moneda (oferta o specs.precio_convertido) */
  convertido: { moneda: string; original: number } | null;
  /** true en stock, false agotado en la tienda, null sin tienda (PVP o sin precio) */
  enStock: boolean | null;
  salida: Salida | null;
  foto: string | null;
  peso: number | null;
  colores: string[];
  /** Talla de variant_sizes: «47 mm», «S/M» (relojes) */
  talla: string | null;
  publicado: boolean;
  /** models.description_es: descripción en español, lo que diga el fabricante (CONTRATO_CAMPOS.md). null = aún no hay */
  descripcion: string | null;
  /** specs.destacados: lista corta de rasgos, en español */
  destacados: string[];
  specs: Record<string, unknown>;
  discrepancias: Discrepancia[];
};

/** Ficha: el producto y lo que solo hace falta en su página */
export type FichaProducto = {
  p: Producto;
  fotos: { url: string; alt: string | null }[];
  comprobado: string | null;
  /** Mismo reloj en otros tamaños de esfera (misma specs.edicion), con su precio */
  hermanos: Producto[];
  /** Otras versiones del mismo reloj con ficha propia (Acero, Titanio, UTMB…) */
  otrasVersiones: Producto[];
  /** Misma familia y marca, otro modelo */
  deLaMarca: Producto[];
  /** Misma familia, otras marcas, precio parecido */
  alternativas: Producto[];
};
