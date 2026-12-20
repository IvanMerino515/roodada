// Comparador de luces: lo que también usa el navegador (selector y botones), aparte para no cargarle las fichas enteras.
export const MAX_LUCES = 4;

/** Lo que se puede comparar entre sí. Los packs de radar con faro, solo entre ellos */
export const POSICIONES = {
  delantera: { plural: "Delanteras", ruta: "delanteras" },
  trasera: { plural: "Traseras", ruta: "traseras" },
  combo: { plural: "Packs radar + faro", ruta: "packs" },
} as const;
export type Posicion = keyof typeof POSICIONES;

export const rutaComparar = (pos: Posicion, slugs: string[]) =>
  `/comparativa/luces?tipo=${POSICIONES[pos].ruta}${slugs.length ? `&luces=${slugs.join(",")}` : ""}`;
