// Precio de un producto que no es bici (8-12-2026), con las reglas de Edgar (docs/ACCESORIOS_FRONT.md): tres casos
// (tienda, solo PVP, sin precio), los avisos del ⓘ y la tienda por la que se sale. Funciones puras: se prueban sin servidor.
import { eurExacto as eur } from "../format";
import { convertedHelp } from "../priceOrigin";
import type { Producto, Salida } from "./tipos";

export type OfertaBruta = {
  id: number;
  final_price_cents: number | null;
  in_stock: boolean;
  url: string;
  affiliate_url: string | null;
  original_currency: string | null;
  original_price_minor: number | null;
  last_checked_at?: string | null;
  tienda: string | null;
  envio: string | null;
};

type Resultado = Pick<Producto, "precio" | "origen" | "convertido" | "enStock" | "salida">;

const salidaDe = (o: OfertaBruta): Salida => ({ ofertaId: o.id, tienda: o.tienda, url: o.url, afiliado: o.affiliate_url, envio: o.envio });

/**
 * El precio que se enseña y por dónde se sale:
 * 1. Oferta en stock con precio → la más barata (tienda).
 * 2. Ofertas con precio pero ninguna en stock → la más barata, marcada sin stock (la ficha enseña lo que costaba).
 * 3. Sin precio de tienda pero con PVP de la marca (msrp_cents) → PVP; si hay una oferta sin precio (Rockbros: la tienda
 *    española), se sale por ella; si no, por la web de la marca.
 * 4. Nada → sin precio (BBB), saliendo por la oferta o la web de la marca.
 */
export function precioDe(ofertas: OfertaBruta[], msrp: number | null, specs: Record<string, unknown>, webMarca: string | null): Resultado {
  const conPrecio = ofertas.filter((o) => o.final_price_cents !== null).sort((a, b) => a.final_price_cents! - b.final_price_cents!);
  const enStock = conPrecio.find((o) => o.in_stock);
  const o = enStock ?? conPrecio[0];
  if (o) {
    return {
      precio: o.final_price_cents,
      origen: "tienda",
      convertido: o.original_currency ? { moneda: o.original_currency, original: o.original_price_minor ?? 0 } : null,
      enStock: !!enStock,
      salida: salidaDe(o),
    };
  }
  const sinPrecio = ofertas[0];
  const salida: Salida | null = sinPrecio ? salidaDe(sinPrecio) : webMarca ? { ofertaId: null, tienda: null, url: webMarca, afiliado: null, envio: null } : null;
  const pc = specs.precio_convertido as { moneda?: string; original_minor?: number } | undefined;
  if (msrp !== null) {
    return {
      precio: msrp,
      origen: "pvp",
      convertido: pc?.moneda ? { moneda: pc.moneda, original: pc.original_minor ?? 0 } : null,
      enStock: null,
      salida,
    };
  }
  return { precio: null, origen: "sin_precio", convertido: null, enStock: null, salida };
}

/** Precio tal como se lee en tarjeta y ficha */
export function precioTexto(p: Pick<Producto, "precio" | "origen" | "convertido">) {
  if (p.precio === null) return "Precio no publicado";
  if (p.convertido) return `Desde ${eur(p.precio)}`;
  return p.origen === "pvp" ? `PVP ${eur(p.precio)}` : eur(p.precio);
}

/**
 * Lo que va en el ⓘ del precio, en orden: conversión, nota de la marca (precio_nota_i), PVP y envío. El envío
 * (stores.shipping_note) va «la web avisa: …» y nunca se suma al precio. Vacío: sin ⓘ.
 */
export function avisosPrecio(p: Pick<Producto, "precio" | "origen" | "convertido" | "salida" | "marca" | "specs">): string[] {
  if (p.precio === null) return [];
  const out: string[] = [];
  if (p.convertido) out.push(convertedHelp({ currency: p.convertido.moneda, originalMinor: p.convertido.original }, "este producto"));
  const nota = p.specs.precio_nota_i;
  if (typeof nota === "string" && nota) out.push(nota);
  if (p.origen === "pvp" && !p.convertido && !nota) out.push(`Precio oficial de ${p.marca}; se vende en tiendas y cada una puede variarlo.`);
  if (p.salida?.envio) out.push(`Envío: la web avisa: ${p.salida.envio}`);
  else if (p.origen === "tienda") out.push("No incluye gastos de envío ni otros costes asociados.");
  return out;
}

/** «A la venta» para listados y alternativas: con precio, y si es de tienda, en stock */
export const aLaVentaProducto = (p: Producto) => p.precio !== null && p.enStock !== false;

/** Fila «Disponible» de la ficha y línea de la tarjeta */
export function disponible(p: Pick<Producto, "enStock" | "origen" | "salida" | "marca">) {
  if (p.enStock === true) return "En stock";
  if (p.enStock === false) return "Sin stock ahora";
  if (p.origen === "sin_precio") return `${p.marca} no publica precio`;
  // Solo PVP, pero con una tienda por la que salir (Rockbros: la tienda española)
  return p.salida?.tienda ? `En ${p.salida.tienda.split(" (")[0]}` : "Se vende en tiendas";
}

/** Texto del botón de salida */
export function textoSalida(p: Pick<Producto, "salida" | "marca">) {
  if (!p.salida) return null;
  return p.salida.tienda ? `Ver en ${p.salida.tienda.split(" (")[0]}` : `Ver en la web de ${p.marca}`;
}
