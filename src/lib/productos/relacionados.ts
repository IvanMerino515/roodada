// Productos relacionados en la ficha (8-12-2026): tamaños hermanos de un reloj, otros de la marca y alternativas por precio.
// Funciones puras sobre la lista de productos (getProductos).
import { aLaVentaProducto } from "./precio";
import type { Producto } from "./tipos";

/** Milímetros de una talla «47 mm» (o del diámetro de la caja) para ordenar los tamaños */
const mm = (p: Producto) => {
  const t = p.talla?.match(/(\d+(?:[.,]\d+)?)\s*mm/);
  if (t) return Number(t[1].replace(",", "."));
  return typeof p.specs.case_size_mm === "number" ? p.specs.case_size_mm : Infinity;
};

/**
 * Relojes: el mismo reloj en otros tamaños de esfera = misma marca y misma specs.edicion (RELOJES_FRONT.md). Incluye el
 * propio, ordenado de menor a mayor. Solo si hay más de un tamaño.
 */
export function hermanos(p: Producto, todos: Producto[]): Producto[] {
  const ed = p.specs.edicion;
  if (p.familia !== "reloj" || typeof ed !== "string" || !ed) return [];
  const xs = todos.filter((x) => x.familia === "reloj" && x.marcaSlug === p.marcaSlug && x.specs.edicion === ed);
  return xs.length > 1 ? xs.sort((a, b) => mm(a) - mm(b)) : [];
}

/**
 * Relojes y rodillos: las otras versiones del mismo modelo que tienen ficha nuestra (Acero / Titanio / UTMB…, con casete / con Zwift Cog), para enlazarlas
 * (Edgar, 20-12-2026). Los otros tamaños no: ya están en el selector «Tamaño de esfera».
 */
export const otrasVersiones = (p: Producto, todos: Producto[]): Producto[] =>
  p.familia !== "reloj" && p.familia !== "rodillo" ? [] : todos
    .filter((x) => x.modeloId === p.modeloId && x.id !== p.id && (p.familia === "rodillo" || x.specs.edicion !== p.specs.edicion))
    .sort((a, b) => String(a.specs.edicion).localeCompare(String(b.specs.edicion), "es") || (p.familia === "rodillo" ? (a.precio ?? Infinity) - (b.precio ?? Infinity) : mm(a) - mm(b)));

/** Uno por modelo: el primero que aparece (la lista llega ordenada por preferencia) */
const unoPorModelo = (xs: Producto[]) => xs.filter((x, i) => xs.findIndex((y) => y.modeloId === x.modeloId) === i);

/** Misma familia y marca, otro modelo, a la venta; los más baratos primero */
export function deLaMarca(p: Producto, todos: Producto[], n = 4): Producto[] {
  const xs = todos
    .filter((x) => x.familia === p.familia && x.marcaSlug === p.marcaSlug && x.modeloId !== p.modeloId && aLaVentaProducto(x))
    .sort((a, b) => a.precio! - b.precio!);
  return unoPorModelo(xs).slice(0, n);
}

/**
 * Alternativas: misma familia, otras marcas, a la venta y con un precio a ±30 % (como en las bicis, que usan ±25 %: aquí
 * los precios son más bajos y un margen algo mayor da opciones). Las más cercanas en precio primero; una por modelo. En rodillos,
 * del mismo tipo: unos rulos no sustituyen a uno de transmisión directa.
 */
export function alternativas(p: Producto, todos: Producto[], n = 4): Producto[] {
  if (p.precio === null) return [];
  const precio = p.precio;
  const xs = todos
    .filter((x) => x.familia === p.familia && x.specs.trainer_type === p.specs.trainer_type && x.marcaSlug !== p.marcaSlug && aLaVentaProducto(x) && Math.abs(x.precio! - precio) <= precio * 0.3)
    .sort((a, b) => Math.abs(a.precio! - precio) - Math.abs(b.precio! - precio));
  return unoPorModelo(xs).slice(0, n);
}
