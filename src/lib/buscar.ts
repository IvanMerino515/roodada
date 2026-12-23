// Buscador de la cabecera (23-12-2026, maqueta del menú nuevo): bicis, accesorios, marcas, secciones y posts del Cuaderno.
// Funciones puras sobre los datos que la web ya tiene en caché (catálogo, productos, POSTS): ni una consulta más a la base.
// Sugerencias mientras se escribe en /api/buscar y la lista completa en /buscar (noindex).

/** Sin tildes, mayúsculas ni signos: «Cervélo S5 — Dura-Ace» → «cervelo s5 dura ace» */
export const norm = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

export type Tipo = "marca" | "seccion" | "bici" | "accesorio" | "post";

/** Lo que se puede encontrar: `texto` es donde se busca (nombre, marca, tipo…); `titulo`, lo que se enseña */
export type Entrada = {
  tipo: Tipo;
  titulo: string;
  sub?: string;
  href: string;
  texto: string;
  /** Para no repetir: en las sugerencias, una bici por modelo */
  grupo?: string;
  /** A la venta: delante en el orden */
  venta?: boolean;
  /** Entre dos igual de buenas, la de más peso (bicis de la marca, productos de la sección…) */
  peso?: number;
};

export type Indice = { entradas: (Entrada & { _n: string; _p: string[] })[] };

export function indexar(entradas: Entrada[]): Indice {
  return { entradas: entradas.map((e) => ({ ...e, _n: ` ${norm(e.texto)} `, _p: norm(e.titulo).split(" ") })) };
}

/**
 * Coincide si están todas las palabras de la búsqueda, como inicio de palabra («tarm» encuentra «Tarmac»; «sl7» no
 * encuentra «sl»). Puntos: el título empieza por la búsqueda > todas las palabras están en el título > solo en el texto.
 */
export function puntuar(e: Indice["entradas"][number], palabras: string[], frase: string): number {
  if (!palabras.every((p) => e._n.includes(` ${p}`))) return 0;
  const t = ` ${e._p.join(" ")} `;
  let s = 1;
  if (palabras.every((p) => t.includes(` ${p}`))) s += 2;
  if (t.startsWith(` ${frase}`)) s += 2;
  if (e._p.join(" ") === frase) s += 3;
  if (e.venta) s += 0.5;
  return s;
}

export const ORDEN_TIPOS: Tipo[] = ["marca", "seccion", "bici", "accesorio", "post"];
export const NOMBRE_TIPO: Record<Tipo, string> = {
  marca: "Marcas",
  seccion: "Secciones",
  bici: "Bicis",
  accesorio: "Accesorios",
  post: "Cuaderno de ruta",
};

export type Resultado = Omit<Entrada, "texto" | "grupo" | "venta" | "peso">;
export type Grupo = { tipo: Tipo; nombre: string; total: number; items: Resultado[] };

/**
 * Resultados agrupados por tipo, en el orden de ORDEN_TIPOS. `limites` = cuántos de cada tipo; `unoPorGrupo` deja uno
 * por modelo (sugerencias: «Tarmac SL8» una vez, no sus 12 montajes). Búsquedas de menos de 2 letras: nada.
 */
export function buscar(ind: Indice, q: string, limites: Partial<Record<Tipo, number>>, unoPorGrupo = false): Grupo[] {
  const frase = norm(q);
  if (frase.length < 2) return [];
  const palabras = frase.split(" ");
  const hits = ind.entradas
    .map((e) => ({ e, s: puntuar(e, palabras, frase) }))
    .filter((h) => h.s > 0)
    .sort((a, b) => b.s - a.s || (b.e.peso ?? 0) - (a.e.peso ?? 0) || a.e.titulo.localeCompare(b.e.titulo, "es"));
  return ORDEN_TIPOS.flatMap((tipo) => {
    let xs = hits.filter((h) => h.e.tipo === tipo);
    const total = xs.length;
    if (unoPorGrupo) {
      const vistos = new Set<string>();
      xs = xs.filter((h) => !h.e.grupo || (vistos.has(h.e.grupo) ? false : (vistos.add(h.e.grupo), true)));
    }
    if (!xs.length) return [];
    const items = xs.slice(0, limites[tipo] ?? 0).map(({ e }) => ({ tipo: e.tipo, titulo: e.titulo, sub: e.sub, href: e.href }));
    return items.length ? [{ tipo, nombre: NOMBRE_TIPO[tipo], total, items }] : [];
  });
}
