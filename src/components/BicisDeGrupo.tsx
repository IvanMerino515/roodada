import Link from "next/link";

import { BikeCard } from "@/components/BikeCard";
import { getCatalog } from "@/lib/catalog/load";
import { resumen } from "@/lib/landings";

/**
 * Bicis reales dentro de una guía (28-11-2026): las mejores por calidad-precio, una por modelo, de las que llevan
 * un grupo concreto. Salen del catálogo del día (misma caché que el resto de la web), así que la foto, el precio y la
 * nota siempre están al día y cada tarjeta lleva a su ficha.
 */
export async function BicisDeGrupo({
  grupo,
  patron,
  href,
  cuantas = 4,
}: {
  /** Nombre que se lee: «105», «Ultegra»… */
  grupo: string;
  /** Se busca en el grupo de la bici (sin distinguir mayúsculas) */
  patron: RegExp;
  /** «Ver todas»: el comparador con la búsqueda de ese grupo */
  href: string;
  cuantas?: number;
}) {
  const bikes = await getCatalog({ sizes: false });
  const conGrupo = bikes.filter((b) => !b.electric && patron.test(b.specs.groupset ?? ""));
  const { mejores, total } = resumen(conGrupo, cuantas);
  if (mejores.length === 0) return null;
  return (
    <figure className="m-0 grid gap-1 my-1">
      <ul className="grid grid-cols-2 gap-1 list-none m-0 p-0">
        {mejores.map((b) => (
          <li key={b.id}>
            <BikeCard bike={b} />
          </li>
        ))}
      </ul>
      <figcaption className="text-small flex flex-wrap items-baseline justify-between gap-1">
        <span>Las mejores con {grupo} por calidad-precio, una por modelo.</span>
        <Link href={href} className="link">Ver las {total.toLocaleString("es-ES", { useGrouping: "always" })} →</Link>
      </figcaption>
    </figure>
  );
}
