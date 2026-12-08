import Link from "next/link";

// Post de datos del calendario editorial (previsto el sábado 5-12-2026, publicado el 8-12). Cifras de la tabla
// price_history a 8-12-2026: bicis con precio antes del 20-11 y el precio más bajo visto entre el 20 y el 30-11.
// La base apunta un precio solo cuando cambia, y en esos días revisamos las tiendas el 23, 24 y 26-11 (y todo el
// catálogo el 1-12): son bajadas vistas, no todas las que hubo. Las de Commencal llevan céntimos raros (,66, ,83):
// aquí se redondean al euro.

const MARCAS: [string, string, string][] = [
  ["Commencal", "84 de 130", "23 %"],
  ["Radon", "35 de 45", "8 %"],
  ["Specialized", "32 de 219", "20 %"],
  ["Giant", "30 de 191", "25 %"],
  ["Canyon", "20 de 140", "20 %"],
  ["Liv", "10 de 97", "13 %"],
];

const TIPOS: [string, string, string][] = [
  ["Montaña", "85", "20 %"],
  ["Montaña eléctrica", "70", "19 %"],
  ["Carretera", "31", "16 %"],
  ["Gravel", "21", "18 %"],
  ["Urbana eléctrica", "19", "20 %"],
];

const RANGOS: [string, string][] = [
  ["Menos del 10 %", "40"],
  ["Del 10 al 20 %", "83"],
  ["Del 20 al 30 %", "81"],
  ["Más del 30 %", "34"],
];

const MAYORES: { bici: string; slug: string; antes: string; bf: string; baja: string }[] = [
  { bici: "Commencal Meta Power TR Shimano Race", slug: "commencal-meta-power-tr-shimano-race-brushed-t2026_11", antes: "8.672 €", bf: "5.032 €", baja: "−42 %" },
  { bici: "Giant Anthem Advanced 29 1", slug: "giant-anthem-advanced-29-1-2024", antes: "5.599 €", bf: "3.359 €", baja: "−40 %" },
  { bici: "Commencal Meta TR V4 Ride", slug: "commencal-meta-tr-v4-ride-dirt-t2026_11", antes: "3.630 €", bf: "2.218 €", baja: "−39 %" },
  {
    bici: "Van Rysel EDR CF Shimano 105",
    slug: "van-rysel-bicicleta-carretera-edr-cf-rojo-shimano-105-12-velocidades-t2026_10",
    antes: "2.899 €",
    bf: "1.799 €",
    baja: "−38 %",
  },
];

function Tabla({ titulo, cols, filas }: { titulo: string; cols: string[]; filas: string[][] }) {
  return (
    <div className="overflow-x-auto border border-border bg-white">
      <table className="w-full border-collapse text-left num">
        <caption className="sr-only">{titulo}</caption>
        <thead>
          <tr className="border-b border-border">
            {cols.map((c) => (
              <th key={c} scope="col" className="p-1.5 eyebrow">{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.map((f) => (
            <tr key={f.join()} className="border-b border-border last:border-b-0">
              {f.map((v, i) => (
                <td key={i} className={i === 0 ? "p-1.5 font-semibold" : "p-1.5"}>{v}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function BlackFridayBicis2026() {
  return (
    <>
      <p className="text-h4 font-display">
        Hemos mirado qué pasó de verdad con los precios de las bicis en el Black Friday. Resumen: bajaron menos bicis de las
        que parecía, pero las que bajaron lo hicieron en serio. Y ninguna subió antes para bajar después.
      </p>

      <h2>Las cifras</h2>
      <ul>
        <li>
          De <strong>4.080 bicis</strong> que tenían precio antes del 20 de noviembre, vimos bajar <strong>238</strong>{" "}
          entre el 20 y el 30: <strong>una de cada 17</strong>.
        </li>
        <li>
          La bajada típica fue del <strong>19,5 %</strong>, unos <strong>756 €</strong> (la mitad bajó más y la mitad,
          menos).
        </li>
        <li>
          <strong>24 bicis subieron</strong> de precio esos mismos días.
        </li>
        <li>
          A 8 de diciembre, <strong>4 de cada 5</strong> de las rebajadas seguían con el precio del Black Friday.
        </li>
      </ul>

      <h2>Cómo lo hemos medido</h2>
      <p>
        Roodada apunta el precio de cada bici cada vez que cambia en la tienda. Para cada bici hemos comparado el último
        precio antes del 20 de noviembre con el más bajo que vimos entre el 20 y el 30.
      </p>
      <p>
        Una advertencia honesta: esos días revisamos las tiendas el 23, el 24 y el 26 de noviembre, y todo el catálogo el
        1 de diciembre. Una oferta que durase solo el viernes 27 se nos pudo escapar. Así que son <strong>bajadas
        vistas</strong>, no todas las que hubo.
      </p>

      <h2>Las rebajas fueron cosa de pocas marcas</h2>
      <p>
        Cinco marcas reúnen 201 de las 238 bajadas (el 84 %). Commencal rebajó casi dos de cada tres bicis; Radon rebajó
        muchas, pero poco.
      </p>
      <Tabla titulo="Marcas con más bicis rebajadas en el Black Friday" cols={["Marca", "Bicis rebajadas", "Bajada típica"]} filas={MARCAS} />
      <p>
        En el resto de marcas apenas registramos cambios esos días. Eso no siempre significa que no hubiera ofertas: algunas
        hacen descuentos en el carrito o con código, y esos no aparecen en el precio de la web.
      </p>

      <h2>Sobre todo, bicis de montaña</h2>
      <p>Dos de cada tres bicis rebajadas eran de montaña, con o sin motor. La carretera bajó menos y en menos bicis.</p>
      <Tabla titulo="Bicis rebajadas por tipo" cols={["Tipo", "Bicis rebajadas", "Bajada típica"]} filas={TIPOS} />

      <h2>¿Cuánto bajaron?</h2>
      <Tabla titulo="Bicis rebajadas según el tamaño de la bajada" cols={["Bajada", "Bicis"]} filas={RANGOS} />
      <p>Las mayores bajadas que vimos:</p>
      <div className="overflow-x-auto border border-border bg-white">
        <table className="w-full border-collapse text-left num min-w-60">
          <caption className="sr-only">Las bicis que más bajaron en el Black Friday</caption>
          <thead>
            <tr className="border-b border-border">
              <th scope="col" className="p-1.5 eyebrow">Bici</th>
              <th scope="col" className="p-1.5 eyebrow">Antes</th>
              <th scope="col" className="p-1.5 eyebrow">Black Friday</th>
              <th scope="col" className="p-1.5 eyebrow">Bajada</th>
            </tr>
          </thead>
          <tbody>
            {MAYORES.map((m) => (
              <tr key={m.slug} className="border-b border-border last:border-b-0">
                <td className="p-1.5">
                  <Link href={`/bici/${m.slug}`}>{m.bici}</Link>
                </td>
                <td className="p-1.5">{m.antes}</td>
                <td className="p-1.5 font-semibold">{m.bf}</td>
                <td className="p-1.5">{m.baja}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>El precio de hoy puede ser otro: en cada ficha está el actual.</p>

      <h2>¿Subieron antes para bajar después?</h2>
      <p>
        Es la sospecha de cada año, y la hemos comprobado. En nuestros datos, <strong>no</strong>: ninguna de las 238 bicis
        rebajadas había subido de precio desde que la seguimos (entre el 8 de octubre y el 11 de noviembre, según la
        marca), y ningún precio del Black Friday estaba por encima del primero que vimos.
      </p>
      <p>
        Lo que sí pasó es lo contrario: 24 bicis <strong>subieron</strong> esos días. La mayoría, poco (las Trek Marlin, de
        20 a 30 €); alguna, bastante (una Canyon Pathlite:ON 8, 500 € más).
      </p>

      <h2>¿Y ahora qué?</h2>
      <p>
        Si se te escapó, no está todo perdido: a 8 de diciembre, 187 de las 238 bicis rebajadas seguían con el precio del
        Black Friday, y solo 47 habían vuelto al de antes o más.
      </p>
      <p>
        Eso sí, una rebaja solo es buena si la bici te encaja. Antes de comprar, mira <Link href="/talla-bicicleta">tu
        talla en cada marca</Link> y, si dudas entre varias, <Link href="/guia">haz la guía</Link> o búscalas en el{" "}
        <Link href="/comparador">comparador</Link>.
      </p>

      <h2>Fuentes</h2>
      <ul>
        <li>Catálogo e historial de precios de Roodada a 8-12-2026: precios de la web de cada tienda, sin envío.</li>
      </ul>
    </>
  );
}
