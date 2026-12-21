// Productos que no son bicis (8-12-2026): familias, nombres y rutas. Una sola fuente para la ficha (/accesorio/<slug>),
// los listados (/accesorios/…), las migas, el JSON-LD y el sitemap. Nombres de Edgar (docs/LUCES_FRONT.md): «Focos» o
// «Luz delantera», «Luz trasera», «Con radar». Si se añade una familia (rodillos, cascos…), va aquí y en `familiaDe`.

export type Familia = "ciclocomputador" | "reloj" | "luz-delantera" | "luz-trasera" | "luz-radar";
export type Grupo = "luces" | "electronica";

type Def = {
  /** Una: «Luz trasera» */
  singular: string;
  /** Varias, como título de su listado: «Luces traseras» */
  plural: string;
  grupo: Grupo;
  /** Ruta del listado, debajo de /accesorios */
  ruta: string[];
  /** Una frase para el listado y la descripción */
  intro: string;
};

export const FAMILIAS: Record<Familia, Def> = {
  "luz-delantera": {
    singular: "Foco delantero",
    plural: "Focos delanteros",
    grupo: "luces",
    ruta: ["luces", "delanteras"],
    intro: "Luces delanteras para ver y que te vean: lúmenes, autonomía y resistencia al agua según la ficha oficial de cada marca.",
  },
  "luz-trasera": {
    singular: "Luz trasera",
    plural: "Luces traseras",
    grupo: "luces",
    ruta: ["luces", "traseras"],
    intro: "Luces traseras para que te vean de día y de noche: autonomía, luz de freno y resistencia al agua según la ficha oficial.",
  },
  "luz-radar": {
    singular: "Luz con radar",
    plural: "Luces con radar",
    grupo: "luces",
    ruta: ["luces", "con-radar"],
    intro: "Luces traseras con radar que te avisan de los coches que se acercan por detrás, en el ciclocomputador o en el móvil.",
  },
  ciclocomputador: {
    singular: "Ciclocomputador",
    plural: "Ciclocomputadores GPS",
    grupo: "electronica",
    ruta: ["ciclocomputadores"],
    intro: "Ciclocomputadores con y sin GPS: pantalla, mapas, autonomía y con qué sensores se entienden.",
  },
  reloj: {
    singular: "Reloj GPS",
    plural: "Relojes GPS",
    grupo: "electronica",
    ruta: ["relojes-gps"],
    intro: "Relojes GPS para correr, montar en bici o nadar: cada tamaño de esfera con su precio, autonomía y sensores.",
  },
};

export const GRUPOS: Record<Grupo, { nombre: string; ruta: string[]; intro: string }> = {
  luces: { nombre: "Luces", ruta: ["luces"], intro: "Focos delanteros, luces traseras y luces con radar, con los datos oficiales de cada marca." },
  electronica: { nombre: "Electrónica", ruta: ["electronica"], intro: "Ciclocomputadores y relojes GPS, con los datos oficiales de cada marca." },
};

export const FAMILIAS_ORDEN: Familia[] = ["luz-delantera", "luz-trasera", "luz-radar", "ciclocomputador", "reloj"];

/** Categorías de la base que son productos (no bicis) */
export const CATEGORIAS_PRODUCTO = ["accesorio-luces", "electronica-ciclocomputadores", "electronica-relojes"] as const;

/**
 * Familia de un producto según su categoría y sus datos. Los «combo» (radar + faro que se venden juntos) van con los radares
 * (Edgar, LUCES_FRONT.md). null: una categoría o posición que aún no sabemos enseñar.
 */
export function familiaDe(categoria: string, specs: Record<string, unknown>): Familia | null {
  if (categoria === "electronica-ciclocomputadores") return "ciclocomputador";
  if (categoria === "electronica-relojes") return "reloj";
  if (categoria !== "accesorio-luces") return null;
  if (specs.radar === true || specs.position === "combo") return "luz-radar";
  if (specs.position === "delantera") return "luz-delantera";
  if (specs.position === "trasera") return "luz-trasera";
  return null;
}

export const rutaFamilia = (f: Familia) => `/accesorios/${FAMILIAS[f].ruta.join("/")}`;
export const rutaGrupo = (g: Grupo) => `/accesorios/${GRUPOS[g].ruta.join("/")}`;

/** Migas de una ficha o un listado: Accesorios → grupo → familia (sin la página actual) */
export function migas(f: Familia): { nombre: string; ruta: string }[] {
  const g = FAMILIAS[f].grupo;
  return [
    { nombre: "Accesorios", ruta: "/accesorios" },
    { nombre: GRUPOS[g].nombre, ruta: rutaGrupo(g) },
    { nombre: FAMILIAS[f].plural, ruta: rutaFamilia(f) },
  ];
}

/** Qué hay en una ruta de /accesorios: el índice, un grupo o una familia */
export type Listado = { clase: "indice" } | { clase: "grupo"; grupo: Grupo } | { clase: "familia"; familia: Familia };

export function listadoDe(ruta: string[]): Listado | null {
  const r = ruta.join("/");
  if (!r) return { clase: "indice" };
  for (const g of Object.keys(GRUPOS) as Grupo[]) if (GRUPOS[g].ruta.join("/") === r) return { clase: "grupo", grupo: g };
  for (const f of FAMILIAS_ORDEN) if (FAMILIAS[f].ruta.join("/") === r) return { clase: "familia", familia: f };
  return null;
}

/** Todas las rutas de listado, para generateStaticParams y el sitemap */
export const RUTAS_LISTADO: string[][] = [[], ...Object.values(GRUPOS).map((g) => g.ruta), ...FAMILIAS_ORDEN.map((f) => FAMILIAS[f].ruta)];

/** Menú de accesorios (cabecera): por grupo, sus familias con cuántos productos hay. Sin productos, vacío (no se enseña). */
export function menuAccesorios(productos: { familia: Familia }[]) {
  const n = (f: Familia) => productos.filter((p) => p.familia === f).length;
  return (Object.keys(GRUPOS) as Grupo[])
    .map((g) => {
      const familias = FAMILIAS_ORDEN.filter((f) => FAMILIAS[f].grupo === g && n(f) > 0).map((f) => ({ titulo: FAMILIAS[f].plural, path: rutaFamilia(f), n: n(f) }));
      return { nombre: GRUPOS[g].nombre, path: rutaGrupo(g), n: familias.reduce((a, f) => a + f.n, 0), familias };
    })
    .filter((g) => g.n > 0);
}
