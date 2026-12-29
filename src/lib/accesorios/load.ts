import "server-only";
import { cacheLife, cacheTag } from "next/cache";

import type { Familia } from "../productos/familias";
import { getProductos } from "../productos/load";
import { comoAccesorio } from "../productos/specs";
import { specsGuia } from "./recomendar";
import type { Accesorio, TipoAcc } from "./tipos";

const TIPO: Partial<Record<Familia, TipoAcc>> = { ciclocomputador: "gps", "luz-delantera": "delantera", "luz-trasera": "trasera", "luz-radar": "radar", rodillo: "rodillo" };

/**
 * Lo que recomienda la guía de accesorios. Sale de getProductos (mismo precio y mismas reglas que la ficha y los listados), sin
 * los agotados. De specs solo van las claves que se usan: esto viaja al navegador y son unos 650 productos.
 */
export async function getAccesorios(): Promise<Accesorio[]> {
  "use cache";
  cacheLife("days");
  cacheTag("catalogo", "accesorios");
  return (await getProductos()).flatMap((p) => {
    const tipo = TIPO[p.familia];
    if (!tipo || p.enStock === false) return [];
    return [{ ...comoAccesorio(p), tipo, specs: specsGuia(p.specs) }];
  });
}
