// Configurador de la ficha (Edgar, 26-12-2026; mock-up de KDNS v4): las opciones que la marca deja elegir al comprar, con el
// precio de cada montaje. Los datos vienen de variants.configurator (formato explicado en CONTINUAR_front.md, sección 24).
// Funciones puras: sin base de datos ni pantalla. Lo que la marca no publica no se inventa.

export type Opcion = {
  code: string; name: string;
  /** Suplemento en céntimos de `currency`; puede ser negativo */
  extra_minor?: number;
  /** La que la tienda trae marcada */
  default?: boolean;
  hex?: string[];
  /** Códigos de opciones de otros grupos con las que no se combina (vale en los dos sentidos) */
  not_with?: string[];
  photo_url?: string | null;
};
export type Grupo = {
  code: string; name: string; required?: boolean; options?: Opcion[];
  show_if?: { group: string; options: string[] }[];
  type?: string; max_length?: number; multiple?: number;
};
type Regla = { group: string; when: { groups: string[]; same: boolean }; allow?: string[]; allow_same_as?: string; deny_same_as?: string };
export type Configurador = {
  version: number; url: string; read_at: string; currency: string; groups: Grupo[];
  price_by: string[]; prices: { options: Record<string, string>; price_minor: number }[];
  stock_by?: string[]; stock?: Record<string, Record<string, boolean>>;
  unavailable?: Record<string, string>[]; rules?: Regla[];
};
/** Lo elegido: código(s) por grupo. En los de texto, lo escrito */
export type Eleccion = Record<string, string[]>;

/** Las KDNS (version 1) llevan el precio en price_cents y sin moneda: se dejan como las demás */
export function normalizar(crudo: unknown): Configurador | null {
  const c = crudo as (Omit<Configurador, "prices"> & { prices: { options: Record<string, string>; price_cents?: number; price_minor?: number }[] }) | null;
  if (!c?.groups?.length || !c.prices?.length) return null;
  return {
    ...c,
    currency: c.currency ?? "EUR",
    price_by: c.price_by ?? [],
    groups: c.version === 1 ? c.groups.map((g) => ({ ...g, required: true })) : c.groups,
    prices: c.prices.map((p) => ({ options: p.options, price_minor: p.price_minor ?? p.price_cents! })),
  };
}

export const esTalla = (g: Grupo) => g.name === "Talla";
export const opcion = (g: Grupo, code?: string) => g.options?.find((o) => o.code === code);
const color = (code: string) => code.split("-").at(-1);
const visible = (g: Grupo, sel: Eleccion) => (g.show_if ?? []).every((s) => sel[s.group]?.some((x) => s.options.includes(x)));

/** Con qué grupo ya elegido choca una opción; null si se puede */
export function choca(c: Configurador, sel: Eleccion, g: Grupo, o: Opcion): Grupo | null {
  for (const h of c.groups) {
    if (h.code === g.code) continue;
    for (const x of sel[h.code] ?? []) if (o.not_with?.includes(x) || opcion(h, x)?.not_with?.includes(o.code)) return h;
  }
  const grupo = (code: string) => c.groups.find((h) => h.code === code) ?? g;
  for (const u of c.unavailable ?? []) {
    const otros = Object.keys(u).filter((k) => k !== g.code);
    if (u[g.code] === o.code && otros.every((k) => sel[k]?.[0] === u[k])) return grupo(otros.at(-1)!);
  }
  for (const r of c.rules ?? []) {
    if (r.group !== g.code) continue;
    const [a, b] = r.when.groups.map((k) => sel[k]?.[0]);
    if (!a || !b || (color(a) === color(b)) !== r.when.same) continue;
    const igual = (k?: string) => !!k && !!sel[k]?.[0] && color(sel[k][0]) === color(o.code);
    if (r.allow ? !r.allow.includes(o.code) && !igual(r.allow_same_as) : igual(r.deny_same_as)) return grupo(r.when.groups[0]);
  }
  return null;
}

/** Cuánto cuesta como poco una opción: su suplemento y la fila de precio más barata que la lleva */
const coste = (c: Configurador, g: Grupo, o: Opcion) =>
  (o.extra_minor ?? 0) + (c.price_by.includes(g.code) ? Math.min(...c.prices.filter((p) => (p.options[g.code] ?? o.code) === o.code).map((p) => p.price_minor)) : 0);
export const influye = (c: Configurador, g: Grupo) => c.price_by.includes(g.code) || !!g.options?.some((o) => o.extra_minor);

const sinStock = (c: Configurador, g: Grupo, o: Opcion) => c.stock_by?.[0] === g.code && !Object.values(c.stock?.[o.code] ?? {}).some(Boolean);

/**
 * Lo que sale marcado sin tocar nada: siempre lo más barato (Edgar, 26-12-2026) que se pueda comprar; a igual precio, la opción
 * de serie. Si el grupo no cambia el precio, la de serie; si solo hay
 * una que se pueda, esa. La talla nunca: la elige la persona.
 */
function inicial(c: Configurador, sel: Eleccion, g: Grupo): string[] {
  const ops = (g.options ?? []).filter((o) => !choca(c, sel, g, o));
  if (g.required && ops.length === 1 && (g.options!.length === 1 || !esTalla(g))) return [ops[0].code];
  if (esTalla(g) || !ops.length) return [];
  const serie = ops.find((o) => o.default);
  if (!g.required && !g.options!.some((o) => o.default)) return [];
  if (!influye(c, g)) return serie ? [serie.code] : [];
  const venta = ops.filter((o) => !sinStock(c, g, o));
  const lista = venta.length ? venta : ops;
  return [lista.reduce((m, o) => (coste(c, g, o) < coste(c, g, m) ? o : m), serie && lista.includes(serie) ? serie : lista[0]).code];
}

/** El montaje entero: lo elegido más lo que sale marcado, solo en los grupos que tocan */
export function montaje(c: Configurador, elegido: Eleccion): Eleccion {
  let sel: Eleccion = {};
  // Un grupo puede abrir otros y una pieza elegida cambiar la de serie de otro: se repite hasta que no cambia nada
  for (let i = 0; i < 10; i++) {
    const antes = JSON.stringify(sel);
    sel = { ...sel };
    for (const g of c.groups) {
      delete sel[g.code];
      if (!visible(g, sel)) continue;
      const v = elegido[g.code] ?? inicial(c, sel, g);
      if (v.length) sel[g.code] = v;
    }
    if (JSON.stringify(sel) === antes) break;
  }
  return sel;
}

export const visibles = (c: Configurador, sel: Eleccion) => c.groups.filter((g) => visible(g, sel));

/** Elegir manda sobre lo anterior: lo que no se pueda combinar con la opción nueva deja de estar elegido */
export function elegir(c: Configurador, elegido: Eleccion, g: Grupo, valor: string[]): Eleccion {
  const out: Eleccion = { ...elegido, [g.code]: valor };
  for (const h of c.groups) {
    if (h.code === g.code || !out[h.code]) continue;
    if (out[h.code].some((x) => { const o = opcion(h, x); return o && choca(c, out, h, o); })) delete out[h.code];
  }
  return out;
}

/** Precio del montaje en céntimos de la moneda de la tienda. `desde`: falta elegir algo que lo cambia */
export function precio(c: Configurador, sel: Eleccion): { minor: number; desde: boolean } | null {
  const filas = c.prices.filter((p) => Object.entries(p.options).every(([k, v]) => !sel[k] || sel[k][0] === v));
  if (!filas.length) return null;
  const min = Math.min(...filas.map((p) => p.price_minor));
  const extras = c.groups.flatMap((g) => (sel[g.code] ?? []).map((x) => opcion(g, x)?.extra_minor ?? 0)).reduce((a, b) => a + b, 0);
  return { minor: min + extras, desde: filas.some((p) => p.price_minor !== min) };
}

/** ¿Hay stock? null si la tienda no lo dice por color y talla o falta elegir */
export function hayStock(c: Configurador, sel: Eleccion): boolean | null {
  const [a, b] = (c.stock_by ?? []).map((k) => sel[k]?.[0]);
  return c.stock && a && b ? c.stock[a]?.[b] === true : null;
}

/** Grupos obligatorios sin elegir */
export const faltan = (c: Configurador, sel: Eleccion) => visibles(c, sel).filter((g) => g.required && !g.type && !sel[g.code]?.length);

/** KDNS abre su web con todo elegido: los códigos de sus grupos son los parámetros de su dirección. Las demás no lo permiten */
export const conEnlace = (c: Configurador) => c.version === 1;
export function enlace(c: Configurador, url: string, pedido: URLSearchParams): string {
  if (!conEnlace(c)) return url;
  const u = new URL(url);
  // Solo códigos que existen en el configurador: lo demás de la dirección no se pasa a la tienda
  for (const g of c.groups) { const v = pedido.get(g.code); if (v && opcion(g, v)) u.searchParams.set(g.code, v); }
  return u.toString();
}

const LARGO = 38;
/**
 * Nombre resumido y lo que se deja para el ⓘ. Stevens escribe «Deda Superbox · Paquete de potencia, manillar…»: se queda con el
 * principio, y con algo más si dos opciones del grupo se llamarían igual (50/34 y 52/36 dientes).
 */
export function resumir(g: Grupo): Map<string, { corto: string; detalle: string }> {
  const ops = g.options ?? [];
  // «Cinta de manillar Scorpo» en el grupo «Cinta de manillar»: el título ya lo dice
  const sinGrupo = (n: string) => (n.toLowerCase().startsWith(`${g.name.toLowerCase()} `) ? n.slice(g.name.length + 1) : n);
  const trozos = ops.map((o) => { const [a, ...b] = sinGrupo(o.name).split(" · "); return [a, ...b.join(" · ").split(", ")].filter(Boolean); });
  const junta = (t: string[], n: number) => [t[0], t.slice(1, n).join(", ")].filter(Boolean).join(" · ");
  let n = Infinity;
  if (ops.some((o) => o.name.length > LARGO) && !ops.some((o) => o.hex)) {
    n = 1;
    while (n < 9 && new Set(trozos.map((t) => junta(t, n))).size < ops.length) n++;
  }
  return new Map(ops.map((o, i) => [o.code, n === Infinity ? { corto: o.name, detalle: "" } : { corto: junta(trozos[i], n), detalle: trozos[i].slice(n).join(", ") }]));
}

/** ¿La pieza lleva potenciómetro? 4iiii y Quarq solo hacen potenciómetros; «PowerTube» es una batería */
export const llevaPotenciometro = (nombre: string) => !/^sin /i.test(nombre) && /4iii|power ?meter|powercrank|potenci[oó]metro|quarq|\bPM\b/i.test(nombre);

/** Alto aproximado de un grupo en pantalla, en píxeles: sirve para que las dos columnas de la ficha queden iguales */
function alto(g: Grupo): number {
  const n = g.options?.length ?? 0;
  if (g.type === "text") return 130;
  if (g.options?.some((o) => o.hex) && n > 6) return 64 + 48 * Math.ceil(n / 9);
  if (g.options?.every((o) => o.name.length <= 9)) return 64 + 52 * Math.ceil(n / 5) + (esTalla(g) ? 40 : 0);
  return n > 6 && !g.multiple ? 112 : 64 + 50 * n;
}
/**
 * Cómo se reparte la ficha para que las dos columnas midan lo mismo y no quede hueco (la foto se adapta a lo que sobra):
 * - corta: pocas opciones; el precio final va a la derecha, debajo de ellas.
 * - media: todas abiertas a la derecha y el precio final bajo la foto (mock-up de KDNS).
 * - larga: no caben; cada categoría es una fila plegable. También si elegir una abre muchas más (colores a tu gusto).
 */
export function disposicion(c: Configurador): "corta" | "media" | "larga" {
  const grupos = visibles(c, montaje(c, {}));
  const suma = grupos.reduce((a, g) => a + alto(g), 0);
  if (suma > (grupos.length > 6 ? 770 : 1100) || new Set(c.groups.map((g) => g.name)).size > 8) return "larga";
  return suma > 550 ? "media" : "corta";
}

/** Lo que suma o resta un grupo respecto a su opción más barata, en céntimos de la tienda */
export function suplemento(c: Configurador, sel: Eleccion, serie: Eleccion, g: Grupo): number {
  const a = precio(c, sel), b = serie[g.code] && precio(c, { ...sel, [g.code]: serie[g.code] });
  const extra = (sel[g.code] ?? []).reduce((s, x) => s + (opcion(g, x)?.extra_minor ?? 0), 0);
  return a && b ? a.minor - b.minor : extra;
}
