// Productos que no son bicis (8-12-2026): familias, nombres y rutas. Una sola fuente para la ficha (/accesorio/<slug>),
// los listados (/accesorios/…), las migas, el JSON-LD y el sitemap. Nombres de Edgar (docs/LUCES_FRONT.md): «Focos» o
// «Luz delantera», «Luz trasera», «Con radar». Si se añade una familia (cascos…), va aquí y en `familiaDe`.

export type Familia = "ciclocomputador" | "reloj" | "luz-delantera" | "luz-trasera" | "luz-radar" | "rodillo";
/** Orden de Edgar (28-12-2026): Luces (delanteras, traseras y con radar), Ciclocomputadores y Smartwatches deportivos; los rodillos, al final (29-12-2026). Solo las luces van en grupo */
export type Grupo = "luces";

type Def = {
  /** Una: «Luz trasera» */
  singular: string;
  /** Varias, como título de su listado: «Luces traseras» */
  plural: string;
  grupo: Grupo | null;
  /** Ruta del listado, debajo de /accesorios */
  ruta: string[];
  /** Una frase para el listado y la descripción */
  intro: string;
};

export const FAMILIAS: Record<Familia, Def> = {
  "luz-delantera": {
    singular: "Foco delantero",
    plural: "Luces delanteras",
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
    plural: "Ciclocomputadores",
    grupo: null,
    ruta: ["ciclocomputadores"],
    intro: "Ciclocomputadores con y sin GPS: pantalla, mapas, autonomía y con qué sensores se entienden.",
  },
  reloj: {
    singular: "Smartwatch",
    plural: "Smartwatches deportivos",
    grupo: null,
    ruta: ["smartwatches"],
    intro: "Smartwatches y pulseras para correr, montar en bici o nadar: cada tamaño de esfera con su precio, autonomía y sensores.",
  },
  rodillo: {
    singular: "Rodillo",
    plural: "Rodillos",
    grupo: null,
    ruta: ["rodillos"],
    intro: "Rodillos para entrenar en casa: potencia, cuestas que imitan, apps y si sirven para el cambio y el eje de tu bici.",
  },
};

export const GRUPOS: Record<Grupo, { nombre: string; ruta: string[]; intro: string }> = {
  luces: { nombre: "Luces", ruta: ["luces"], intro: "Luces delanteras, traseras y con radar, con los datos oficiales de cada marca." },
};

export const FAMILIAS_ORDEN: Familia[] = ["luz-delantera", "luz-trasera", "luz-radar", "ciclocomputador", "reloj", "rodillo"];

type Specs = Record<string, unknown>;
type Seccion = { ruta: string; plural: string; intro: string; vale: (s: Specs) => boolean };
/** Secciones de una familia que se separan por un dato, no por su categoría. Sin el dato, el producto solo sale en la búsqueda y en su ficha */
export const SECCIONES: Partial<Record<Familia, Seccion[]>> = {
  ciclocomputador: [
    { ruta: "con-gps", plural: "Ciclocomputadores con GPS", intro: "Con GPS propio: guardan la ruta, la velocidad y la distancia, con mapas o sin ellos.", vale: (s) => s.has_gps === true },
    { ruta: "sin-gps", plural: "Ciclocomputadores sin GPS", intro: "Sin GPS: miden la velocidad y la distancia con un sensor en la rueda.", vale: (s) => s.has_gps === false },
  ],
  reloj: [
    { ruta: "con-gps", plural: "Smartwatches con GPS", intro: "Con GPS propio: guardan la ruta, la velocidad y la distancia sin llevar el móvil.", vale: (s) => s.has_gps === true },
    { ruta: "sin-gps", plural: "Smartwatches sin GPS", intro: "Sin GPS propio: para guardar la ruta necesitan otro aparato, como el móvil.", vale: (s) => s.has_gps === false },
  ],
  rodillo: [
    { ruta: "transmision-directa", plural: "Rodillos de transmisión directa", intro: "Quitas la rueda trasera y la cadena mueve el rodillo: los más precisos y los que imitan cuestas más duras.", vale: (s) => s.trainer_type === "directo" },
    { ruta: "de-rueda", plural: "Rodillos de rueda", intro: "La bici se monta con su rueda trasera, que gira apoyada en el rodillo: no hace falta casete.", vale: (s) => s.trainer_type === "rueda" },
    { ruta: "de-rulos", plural: "Rodillos de rulos", intro: "La bici va suelta encima de tres rulos: entrenas el pedaleo y el equilibrio.", vale: (s) => s.trainer_type === "rodillo_libre" },
  ],
};

/** Categorías de la base que son productos (no bicis) */
export const CATEGORIAS_PRODUCTO = ["accesorio-luces", "electronica-ciclocomputadores", "electronica-relojes", "entrenamiento-rodillos"] as const;

/**
 * Familia de un producto según su categoría y sus datos. Los «combo» (radar + faro que se venden juntos) van con los radares
 * (Edgar, LUCES_FRONT.md). null: una categoría o posición que aún no sabemos enseñar.
 */
export function familiaDe(categoria: string, specs: Record<string, unknown>): Familia | null {
  if (categoria === "electronica-ciclocomputadores") return "ciclocomputador";
  if (categoria === "electronica-relojes") return "reloj";
  if (categoria === "entrenamiento-rodillos") return "rodillo";
  if (categoria !== "accesorio-luces") return null;
  if (specs.radar === true || specs.position === "combo") return "luz-radar";
  if (specs.position === "delantera") return "luz-delantera";
  if (specs.position === "trasera") return "luz-trasera";
  return null;
}

export const rutaFamilia = (f: Familia) => `/accesorios/${FAMILIAS[f].ruta.join("/")}`;
export const rutaGrupo = (g: Grupo) => `/accesorios/${GRUPOS[g].ruta.join("/")}`;

/** Migas de una ficha o un listado: Accesorios → grupo, si lo hay → familia (sin la página actual) */
export function migas(f: Familia, specs?: Specs): { nombre: string; ruta: string }[] {
  const g = FAMILIAS[f].grupo;
  const s = specs && SECCIONES[f]?.find((x) => x.vale(specs));
  return [
    { nombre: "Accesorios", ruta: "/accesorios" },
    ...(g ? [{ nombre: GRUPOS[g].nombre, ruta: rutaGrupo(g) }] : []),
    { nombre: FAMILIAS[f].plural, ruta: rutaFamilia(f) },
    ...(s ? [{ nombre: s.plural, ruta: `${rutaFamilia(f)}/${s.ruta}` }] : []),
  ];
}

/** Qué hay en una ruta de /accesorios: el índice, un grupo, una familia o una sección de una familia */
export type Listado = { clase: "indice" } | { clase: "grupo"; grupo: Grupo } | { clase: "familia"; familia: Familia; seccion?: Seccion };

export function listadoDe(ruta: string[]): Listado | null {
  const r = ruta.join("/");
  if (!r) return { clase: "indice" };
  for (const g of Object.keys(GRUPOS) as Grupo[]) if (GRUPOS[g].ruta.join("/") === r) return { clase: "grupo", grupo: g };
  for (const f of FAMILIAS_ORDEN) if (FAMILIAS[f].ruta.join("/") === r) return { clase: "familia", familia: f };
  for (const f of FAMILIAS_ORDEN) for (const s of SECCIONES[f] ?? []) if ([...FAMILIAS[f].ruta, s.ruta].join("/") === r) return { clase: "familia", familia: f, seccion: s };
  return null;
}

/** Todas las rutas de listado, para generateStaticParams y el sitemap */
export const RUTAS_LISTADO: string[][] = [[], ...Object.values(GRUPOS).map((g) => g.ruta), ...FAMILIAS_ORDEN.flatMap((f) => [FAMILIAS[f].ruta, ...(SECCIONES[f] ?? []).map((s) => [...FAMILIAS[f].ruta, s.ruta])])];

type Ubicable = { familia: Familia; specs: Specs };
export const enListado = (p: Ubicable, l: Listado): boolean =>
  l.clase === "indice" || (l.clase === "grupo" ? FAMILIAS[p.familia].grupo === l.grupo : p.familia === l.familia && (!l.seccion || l.seccion.vale(p.specs)));
export const rutaListado = (l: Listado) => (l.clase === "indice" ? "/accesorios" : l.clase === "grupo" ? rutaGrupo(l.grupo) : rutaFamilia(l.familia) + (l.seccion ? `/${l.seccion.ruta}` : ""));
/** Los que reparten sus productos en bloques (índice, Luces, Smartwatches): solo llevan los filtros comunes */
export const tieneBloques = (l: Listado) => l.clase !== "familia" || (!l.seccion && !!SECCIONES[l.familia]);

/** Página que piden los desplegables Tipo y Subtipo: el subtipo solo cuenta si es de ese tipo (al cambiar de Luces a Relojes, no) */
export const rutaElegida = (tipo: string, subtipo?: string | null) => (subtipo?.startsWith(`${tipo}/`) ? subtipo : tipo);

/**
 * El orden de accesorios, con cuántos productos hay: Luces con sus familias dentro y las demás familias con sus secciones, si las
 * tienen. Lo usan el menú de la cabecera, los desplegables Tipo y Subtipo, los bloques, el buscador y el sitemap. Lo vacío no sale.
 */
export function menuAccesorios(productos: Ubicable[]) {
  const nodo = (nombre: string, l: Listado) => ({ nombre, path: rutaListado(l), n: productos.filter((p) => enListado(p, l)).length });
  const hijas = (xs: ReturnType<typeof nodo>[]) => xs.filter((x) => x.n > 0).map(({ nombre, ...x }) => ({ titulo: nombre, ...x }));
  const deFamilia = (f: Familia) => nodo(FAMILIAS[f].plural, { clase: "familia", familia: f });
  return [
    ...(Object.keys(GRUPOS) as Grupo[]).map((g) => ({ ...nodo(GRUPOS[g].nombre, { clase: "grupo", grupo: g }), familias: hijas(FAMILIAS_ORDEN.filter((f) => FAMILIAS[f].grupo === g).map(deFamilia)) })),
    ...FAMILIAS_ORDEN.filter((f) => !FAMILIAS[f].grupo).map((f) => ({ ...deFamilia(f), familias: hijas((SECCIONES[f] ?? []).map((s) => nodo(s.plural, { clase: "familia", familia: f, seccion: s }))) })),
  ].filter((g) => g.n > 0);
}
