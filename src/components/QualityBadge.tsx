import type { Bike } from "@/lib/catalog/types";
import { decimal } from "@/lib/format";
import { etiquetaNota, tieneNota, type Explicacion } from "@/lib/recommender/calidad";

/**
 * Nota calidad-precio. No se muestra en infantil ni en las bicis sin precio (tieneNota).
 */
export function QualityBadge({ bike, large = false }: { bike: Bike; large?: boolean }) {
  if (!tieneNota(bike)) return null;
  const q = decimal(bike.quality.total);
  if (large) {
    return (
      <p className="flex flex-wrap items-baseline gap-1">
        <span className="font-display text-h2 num leading-none">{q}</span>
        <span className="eyebrow">sobre 10</span>
        {large && <span className="font-semibold">{etiquetaNota(bike.quality.total)}</span>}
      </p>
    );
  }
  return (
    <span className="eyebrow num">
      Calidad-precio {q}<span className="sr-only"> sobre 10</span>
    </span>
  );
}

/** Lo que suma y lo que resta en la nota, con cifras de las bicis de su tipo y precio (ficha) */
export function PorqueNota({ porque }: { porque: Explicacion | null }) {
  if (!porque) return <span className="block text-small mt-0.5">Lo que trae frente a lo normal a su precio (6 sobre 10).</span>;
  const { suma, resta, con } = porque;
  return (
    <div className="grid gap-1 mt-1 text-small">
      <p className="m-0 text-text-muted">{con}</p>
      {([["Lo que suma", "+", suma], ["Lo que resta", "−", resta]] as const).map(([titulo, signo, lineas]) =>
        lineas.length ? (
          <div key={titulo}>
            <p className="eyebrow m-0">{titulo}</p>
            <ul className="list-none m-0 p-0">
              {lineas.map((l) => (
                <li key={l} className="grid grid-cols-[auto_1fr] gap-1"><span aria-hidden="true">{signo}</span>{l}</li>
              ))}
            </ul>
          </div>
        ) : null,
      )}
      <p className="m-0 text-text-muted">Un 6 es lo normal a su precio.</p>
    </div>
  );
}
