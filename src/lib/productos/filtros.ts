// Barra de filtros de los listados de accesorios (Edgar, 28-12-2026: como la del comparador de bicis). Funciones puras.
// Cada familia lleva tres filtros propios, elegidos entre los datos que publican casi todas las marcas. Quien no publica un
// dato no sale al filtrar por él, y la página dice cuántos son. Si añades un filtro, añádelo en FILTROS_ACCESORIOS (next.config.ts).
import { normalize } from "../catalogFilters";
import { energiaDe } from "../accesorios/recomendar";
import { tieneBloques, type Listado } from "./familias";
import { MEDIDAS } from "./comparar";
import { aLaVentaProducto } from "./precio";
import { APPS_RODILLO, nombreCambio } from "./rodillo";
import type { Producto } from "./tipos";

type Valor = number | string | string[] | null;
type Filtro = {
  label: string;
  /** El dato del producto; null = la marca no lo publica */
  valor: (p: Producto) => Valor;
  opciones: Record<string, { label: string; vale: (v: never) => boolean }>;
};
const entre = (label: string, min: number, max = Infinity) => ({ label, vale: (v: number) => v >= min && v <= max });
const es = (label: string, k: string) => ({ label, vale: (v: string) => v === k });
/** Datos con varios valores (apps, cambios compatibles) */
const tiene = (label: string, k: string) => ({ label, vale: (v: string[]) => v.includes(k) });
const varios = (k: string) => (p: Producto) => { const v = p.specs[k]; return Array.isArray(v) && v.length ? v.map(String) : null; };
const siNo = (label: string, k: string): Filtro => ({ label, valor: (p) => (p.specs[k] === true ? "si" : p.specs[k] === false ? "no" : null), opciones: { si: es("Sí", "si"), no: es("No", "no") } });
const desde = (u: string, ...ns: number[]) => Object.fromEntries(ns.map((n) => [String(n), entre(`${n} ${u} o más`, n)]));

const horas = MEDIDAS["Autonomía"];
const lumenes = (p: Producto) => (typeof p.specs.lumens_max === "number" ? p.specs.lumens_max : null);
/** mm de la esfera: el tamaño que se vende («47 mm») o, si no, el de la caja */
const esfera = (p: Producto) => {
  const m = /^([\d.,]+)\s*mm/.exec(p.talla ?? "");
  return m ? Number(m[1].replace(",", ".")) : typeof p.specs.case_size_mm === "number" ? p.specs.case_size_mm : null;
};
/** Los mismos tramos en Luces y en sus tres secciones, para que el filtro siga puesto al entrar en una. Cortes: los de `tramoLumenes` */
const LUMENES: Filtro = {
  label: "Lúmenes",
  valor: lumenes,
  opciones: {
    "0-29": entre("Menos de 30", 0, 29.99), "30-99": entre("De 30 a 99", 30, 99.99), "100-400": entre("De 100 a 400", 100, 400),
    "401-800": entre("De 401 a 800", 400.01, 800), "801-1500": entre("De 801 a 1.500", 800.01, 1500), "1501-": entre("Más de 1.500", 1500.01),
  },
};
const NAVEGACION: Filtro = {
  label: "Navegación",
  valor: (p) => (p.specs.has_gps === false ? "sin-gps" : p.specs.maps === true ? "mapas" : p.specs.maps === false ? "gps" : null),
  opciones: { mapas: es("Con mapas", "mapas"), gps: es("GPS sin mapas", "gps"), "sin-gps": es("Sin GPS", "sin-gps") },
};
const ENERGIA: Filtro = {
  label: "Energía",
  valor: (p) => energiaDe(p.specs),
  opciones: { bateria: es("Batería o pilas", "bateria"), "e-bike": es("Conectada a la e-bike", "e-bike"), dinamo: es("Dinamo", "dinamo") },
};
const AUTONOMIA: Filtro = { label: "Autonomía máx.", valor: horas, opciones: desde("h", 5, 10, 20, 40) };
// `brake_light` solo se apunta cuando la marca dice que la lleva
const FRENO: Filtro = { label: "Luz de freno", valor: (p) => (p.specs.brake_light === true ? "si" : null), opciones: { si: es("Sí", "si") } };
const APP: Filtro = { label: "App", valor: varios("apps"), opciones: Object.fromEntries(Object.entries(APPS_RODILLO).map(([k, l]) => [k, tiene(l, k)])) };
const CAMBIO: Filtro = {
  label: "Tu cambio",
  valor: varios("drivetrains"),
  opciones: Object.fromEntries(["shimano", "sram", "campagnolo"].flatMap((m) => [8, 9, 10, 11, 12, 13].map((v) => `${m}-${v}`)).map((k) => [k, tiene(nombreCambio(k), k)])),
};
const PLEGABLE = siNo("Plegable", "foldable");
/** Filtros propios de un listado, por el nombre que llevan en la dirección. Los tramos de lúmenes, los del ⓘ de la ficha */
export function filtrosDe(l: Listado): Record<string, Filtro> {
  // El índice, Luces, Ciclocomputadores y Smartwatches juntan productos distintos: solo llevan lo común (y Luces, los lúmenes: Edgar, 28-12-2026)
  if (l.clase === "grupo") return { lumenes: LUMENES };
  if (l.clase !== "familia" || tieneBloques(l)) return {};
  switch (l.familia) {
    case "luz-delantera":
      return {
        lumenes: LUMENES,
        autonomia: AUTONOMIA, energia: ENERGIA,
      };
    case "luz-trasera":
      return {
        lumenes: LUMENES,
        energia: ENERGIA, freno: FRENO,
      };
    case "luz-radar":
      return { lumenes: LUMENES, alcance: { label: "Alcance radar", valor: MEDIDAS["Detecta coches a"], opciones: desde("m", 150, 160, 190) }, autonomia: AUTONOMIA, freno: FRENO };
    case "ciclocomputador":
      return {
        ...(l.seccion?.ruta === "con-gps" ? { navegacion: NAVEGACION } : {}),
        pantalla: { label: "Pantalla", valor: MEDIDAS["Tamaño"], opciones: { compacta: entre("Hasta 2,4″", 0, 2.4), media: entre("De 2,5 a 2,9″", 2.41, 2.99), grande: entre("3″ o más", 3) } },
        autonomia: { ...AUTONOMIA, opciones: desde("h", 20, 30, 40) },
      };
    case "rodillo":
      if (l.seccion?.ruta === "de-rulos") return { plegable: PLEGABLE, resistencia: { label: "Resistencia", valor: (p) => { const r = p.specs.resistance_type; return typeof r !== "string" ? null : r === "sin_resistencia" ? "no" : "si"; }, opciones: { si: es("Con resistencia", "si"), no: es("Sin resistencia", "no") } } };
      if (l.seccion?.ruta === "de-rueda") return { interactivo: siNo("Interactivo", "smart"), app: APP, plegable: PLEGABLE };
      return {
        cambio: CAMBIO,
        trae: { label: "Trae", valor: (p) => (typeof p.specs.comes_with === "string" ? p.specs.comes_with : null), opciones: { casete: es("Casete", "casete"), zwift_cog: es("Zwift Cog", "zwift_cog"), nada: es("Sin casete", "nada") } },
        app: APP,
        precision: { label: "Precisión", valor: MEDIDAS["Precisión"], opciones: { "1": entre("±1 %", 0, 1), "2": entre("±2 % o mejor", 0, 2), "2.5": entre("±2,5 % o mejor", 0, 2.5) } },
      };
    case "reloj":
      return {
        esfera: { label: "Esfera", valor: esfera, opciones: { s: entre("Hasta 42 mm", 0, 42.99), m: entre("De 43 a 46 mm", 43, 46.99), l: entre("47 mm o más", 47) } },
        ...(l.seccion?.ruta === "con-gps" ? { navegacion: NAVEGACION } : {}),
        autonomia: { label: "Autonomía", valor: (p) => { const h = MEDIDAS["Modo reloj"](p); return h === null ? null : h / 24; }, opciones: desde("días", 7, 14, 21) },
      };
  }
}

export const ORDENES = {
  "precio-asc": "Precio: de menor a mayor",
  "precio-desc": "Precio: de mayor a menor",
  peso: "Más ligeros",
  marca: "Marca: de la A a la Z",
} as const;
export type Orden = keyof typeof ORDENES;

export type FiltrosProducto = {
  marca?: string; precioMin?: number; precioMax?: number; q?: string; orden: Orden; pagina: number;
  /** Los propios de la familia: nombre → opción */
  propios: Record<string, string>;
};
export const SIN_FILTROS: FiltrosProducto = { orden: "precio-asc", pagina: 1, propios: {} };

/** Lee la dirección; lo que no se entiende se ignora */
export function leerFiltros(sp: Record<string, string | string[] | undefined>, l: Listado, todos: Producto[]): FiltrosProducto {
  const uno = (k: string) => { const v = sp[k]; return (Array.isArray(v) ? v[0] : v)?.trim() || undefined; };
  const euros = (k: string) => { const n = Number(uno(k)); return Number.isFinite(n) && n > 0 ? n : undefined; };
  const marca = uno("marca");
  const orden = uno("orden");
  const pagina = Number(uno("pagina"));
  return {
    // Vale el identificador o el nombre escrito a mano
    marca: marca && todos.find((p) => p.marcaSlug === marca || normalize(p.marca) === normalize(marca))?.marcaSlug,
    precioMin: euros("precioMin"),
    precioMax: euros("precioMax"),
    q: uno("q")?.slice(0, 80),
    orden: orden && Object.hasOwn(ORDENES, orden) ? (orden as Orden) : "precio-asc",
    pagina: Number.isInteger(pagina) && pagina > 0 ? pagina : 1,
    propios: Object.fromEntries(Object.entries(filtrosDe(l)).flatMap(([k, d]) => { const v = uno(k); return v && Object.hasOwn(d.opciones, v) ? [[k, v]] : []; })),
  };
}

export function aDireccion(f: FiltrosProducto): string {
  const { propios, orden, pagina, ...resto } = f;
  const todo = { ...resto, ...propios, ...(orden !== "precio-asc" ? { orden } : {}), ...(pagina > 1 ? { pagina } : {}) };
  const qs = new URLSearchParams(Object.entries(todo).flatMap(([k, v]) => (v ? [[k, String(v)]] : []))).toString();
  return qs ? `?${qs}` : "";
}

const cumple = (d: Filtro, opcion: string, p: Producto) => { const v = d.valor(p); return v !== null && d.opciones[opcion].vale(v as never); };

/** Filtra y ordena: siempre primero lo que se puede comprar. `sinDato`: los que cumplirían lo demás, pero no publican un dato pedido */
export function filtrar(xs: Producto[], f: FiltrosProducto, l: Listado): { lista: Producto[]; sinDato: number } {
  const defs = filtrosDe(l);
  const palabras = f.q ? normalize(f.q).split(/\s+/).filter(Boolean) : [];
  const pedidos = Object.entries(f.propios);
  let sinDato = 0;
  const lista = xs.filter((p) => {
    if (f.marca && p.marcaSlug !== f.marca) return false;
    if ((f.precioMin || f.precioMax) && (p.precio === null || p.precio < (f.precioMin ?? 0) * 100 || p.precio > (f.precioMax ?? Infinity) * 100)) return false;
    const texto = normalize(`${p.marca} ${p.modelo} ${p.nombre}`);
    if (!palabras.every((w) => texto.includes(w))) return false;
    if (pedidos.every(([k, v]) => cumple(defs[k], v, p))) return true;
    if (pedidos.every(([k, v]) => defs[k].valor(p) === null || cumple(defs[k], v, p))) sinDato++;
    return false;
  });
  const precio = (a: Producto, b: Producto) => (a.precio ?? Infinity) - (b.precio ?? Infinity) || 0;
  const por: Record<Orden, (a: Producto, b: Producto) => number> = {
    "precio-asc": precio,
    "precio-desc": (a, b) => (b.precio ?? 0) - (a.precio ?? 0),
    peso: (a, b) => (a.peso ?? Infinity) - (b.peso ?? Infinity) || precio(a, b),
    marca: (a, b) => a.marca.localeCompare(b.marca, "es") || precio(a, b),
  };
  return { lista: lista.sort((a, b) => Number(aLaVentaProducto(b)) - Number(aLaVentaProducto(a)) || por[f.orden](a, b)), sinDato };
}

/** Opciones de un filtro con cuántos productos hay; las vacías no salen */
export const opcionesDe = (d: Filtro, xs: Producto[]) =>
  Object.entries(d.opciones).map(([k, o]) => ({ k, label: o.label, n: xs.filter((p) => cumple(d, k, p)).length })).filter((o) => o.n > 0);
