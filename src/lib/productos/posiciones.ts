// Comparador de accesorios: lo que también usa el navegador (selector y botones), aparte para no cargarle las fichas enteras.
export const MAX_COMPARAR = 4;

/** Lo que se puede comparar entre sí. Los packs de radar con faro, solo entre ellos */
export const POSICIONES = {
  delantera: { plural: "Delanteras", ruta: "delanteras" },
  trasera: { plural: "Traseras", ruta: "traseras" },
  combo: { plural: "Packs radar + faro", ruta: "packs" },
} as const;
export type Posicion = keyof typeof POSICIONES;

/** Direcciones a las que solo les falta la lista de slugs, separados por comas */
export const rutaLuces = (pos: Posicion) => `/comparativa/luces?tipo=${POSICIONES[pos].ruta}&luces=`;
export const RUTA_GPS = "/comparativa/ciclocomputadores?gps=";
export const RUTA_RELOJES = "/comparativa/relojes?relojes=";
export const RUTA_RODILLOS = "/comparativa/rodillos?rodillos=";
