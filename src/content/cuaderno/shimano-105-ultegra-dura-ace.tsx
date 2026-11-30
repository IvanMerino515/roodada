import Link from "next/link";

import { BicisDeGrupo } from "@/components/BicisDeGrupo";

// Texto revisado en el doc «Roodada · Guía: Shimano 105, Ultegra o Dura-Ace» (28-11-2026). Cifras del catálogo
// a 28-11-2026: bicis sin motor con cada grupo, a la venta y con precio en €. Actualizar cada 3 meses.

const FILAS: [string, string, string, string][] = [
  ["Gama", "Media", "Alta", "Competición"],
  ["Bicis a la venta en Roodada", "212", "161", "98"],
  ["Marcas que lo montan", "31", "33", "29"],
  ["La más barata", "799 €", "2.899 €", "4.410 €"],
  ["Precio típico (la mitad cuesta menos)", "2.999 €", "5.999 €", "9.999 €"],
  ["La más cara", "7.499 €", "11.690 €", "22.800 €"],
  ["Peso típico de la bici completa", "8,7 kg", "7,7 kg", "7,3 kg"],
  ["Con cambio electrónico (Di2)", "56 %", "94 %", "93 %"],
  ["Con cuadro de carbono", "86 %", "96 %", "95 %"],
];

const ELEGIR: [string, string, string][] = [
  ["Empiezas, o sales el fin de semana", "105 mecánico", "Unos 2.500 €"],
  ["Sales a menudo y quieres el cambio más cómodo", "105 Di2", "Unos 4.000 €"],
  ["Entrenas en serio varios días a la semana", "Ultegra", "Unos 6.000 €"],
  ["Compites o buscas lo más ligero", "Dura-Ace", "Unos 10.000 €"],
];

export default function Shimano105UltegraDuraAce() {
  return (
    <>
      <p className="text-h4 font-display">
        Los tres hacen lo mismo: cambiar de marcha y frenar. Lo que cambia es el peso, el tacto y, sobre todo, el precio de
        la bici.
      </p>
      <p>
        En Roodada, la mitad de las bicis con 105 cuestan menos de 2.999 €; con Ultegra, menos de 5.999 €; y con Dura-Ace,
        menos de 9.999 €. Para la mayoría de ciclistas, el 105 es el que tiene más sentido. Te contamos qué es cada uno,
        para quién es y cuánto cuestan las bicis que los llevan, con datos de 471 bicis a la venta en Roodada.
      </p>

      <h2>Primero: ¿qué es un grupo?</h2>
      <p>
        El grupo es el conjunto de piezas que mueven y frenan la bici: las manetas, los cambios, los platos, la cadena, los
        piñones y los frenos. Las marcas lo venden por gamas, y cada gama sube en precio, baja en peso y afina el tacto.
      </p>
      <p>
        En carretera, Shimano tiene tres gamas principales. De menos a más: <strong>105</strong>,{" "}
        <strong>Ultegra</strong> y <strong>Dura-Ace</strong>. Por debajo están Tiagra, Sora y Claris, para bicis más
        económicas.
      </p>

      <h2>Los tres, con datos</h2>
      <p>
        Cada salto de gama dobla, más o menos, el precio típico de la bici. El peso baja en torno a un kilo del 105 al
        Dura-Ace, pero no todo es mérito del grupo: las bicis más caras también tienen cuadros y ruedas más ligeros.
      </p>
      <div className="overflow-x-auto border border-border bg-white">
        <table className="w-full border-collapse text-left num min-w-65">
          <caption className="sr-only">Shimano 105, Ultegra y Dura-Ace en el catálogo de Roodada</caption>
          <thead>
            <tr className="border-b border-border">
              <td className="p-1.5" />
              <th scope="col" className="p-1.5 eyebrow">Shimano 105</th>
              <th scope="col" className="p-1.5 eyebrow">Ultegra</th>
              <th scope="col" className="p-1.5 eyebrow">Dura-Ace</th>
            </tr>
          </thead>
          <tbody>
            {FILAS.map(([etiqueta, ...valores]) => (
              <tr key={etiqueta} className="border-b border-border last:border-b-0">
                <th scope="row" className="p-1.5 font-normal text-small">{etiqueta}</th>
                {valores.map((v, i) => (
                  <td key={i} className="p-1.5 font-semibold">{v}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-small">
        Bicis sin motor con cada grupo (casi todas de carretera), a la venta y con precio en euros; el porcentaje de Di2,
        sobre todas las del catálogo. El peso, de las bicis cuya marca lo publica (85, 75 y 45 bicis).
      </p>

      <h2>Shimano 105: la gama media que lo hace casi todo</h2>
      <p>
        El 105 es el grupo más habitual en bicis de carretera de gama media. La versión actual tiene 12 velocidades y frenos
        de disco hidráulicos, y se vende en dos variantes: mecánica (con cable) y Di2 (electrónica).
      </p>
      <ul>
        <li><strong>Para quién:</strong> quien empieza en serio, sale los fines de semana o hace marchas cicloturistas.</li>
        <li><strong>Lo bueno:</strong> cambia con precisión, es fiable y los recambios son baratos y fáciles de encontrar.</li>
        <li><strong>Lo menos bueno:</strong> pesa algo más que los otros dos.</li>
        <li>
          <strong>En Roodada:</strong> 212 bicis, la mitad por menos de 2.999 €.{" "}
          <Link href="/comparador?q=105">Ver las bicis con 105</Link>
        </li>
      </ul>
      <BicisDeGrupo grupo="105" patron={/\b105\b/i} href="/comparador?q=105" />

      <h2>Shimano Ultegra: casi un Dura-Ace, por bastante menos</h2>
      <p>
        Ultegra es la gama alta. La versión actual de 12 velocidades solo existe en Di2, y por eso casi todas las bicis con
        Ultegra llevan cambio electrónico (el 94 % en Roodada). Funciona igual que Dura-Ace; la diferencia está en el peso y
        en los materiales.
      </p>
      <ul>
        <li><strong>Para quién:</strong> quien entrena varios días a la semana o quiere una bici para muchos años.</li>
        <li><strong>Lo bueno:</strong> el tacto y la precisión de un grupo de competición, con un precio de bici bastante más bajo.</li>
        <li><strong>Lo menos bueno:</strong> la bici típica cuesta el doble que una con 105.</li>
        <li>
          <strong>En Roodada:</strong> 161 bicis, la mitad por menos de 5.999 €.{" "}
          <Link href="/comparador?q=ultegra">Ver las bicis con Ultegra</Link>
        </li>
      </ul>
      <BicisDeGrupo grupo="Ultegra" patron={/ultegra/i} href="/comparador?q=ultegra" />

      <h2>Shimano Dura-Ace: el de competición</h2>
      <p>
        Dura-Ace es el grupo más ligero de Shimano y el que llevan los equipos profesionales. Como Ultegra, la versión actual
        de 12 velocidades es Di2.
      </p>
      <ul>
        <li><strong>Para quién:</strong> quien compite, o quien quiere lo más ligero y no mira el precio.</li>
        <li><strong>Lo bueno:</strong> el menor peso y los mejores acabados.</li>
        <li>
          <strong>Lo menos bueno:</strong> el precio, de la bici y de los recambios. Frente a Ultegra, la diferencia que se
          nota al pedalear es pequeña.
        </li>
        <li>
          <strong>En Roodada:</strong> 98 bicis, la mitad por menos de 9.999 €.{" "}
          <Link href="/comparador?q=dura-ace">Ver las bicis con Dura-Ace</Link>
        </li>
      </ul>
      <BicisDeGrupo grupo="Dura-Ace" patron={/dura[- ]?ace/i} href="/comparador?q=dura-ace" />

      <h2>¿Mecánico o Di2?</h2>
      <p>
        Di2 es el cambio electrónico de Shimano: en lugar de un cable que tira del cambio, un botón manda la orden y un motor
        pequeño mueve la cadena. Cambia siempre igual de preciso, no hay que ajustar cables y se carga con una batería cada
        pocas semanas.
      </p>
      <p>
        En la generación actual de 12 velocidades, solo el 105 te deja elegir entre los dos (aún quedan algunas bicis con
        Ultegra mecánico de 11 velocidades, la generación anterior). En Roodada, la bici típica con{" "}
        <strong>105 mecánico cuesta 2.499 €</strong> y con <strong>105 Di2, 3.990 €</strong>: unos 1.500 € más. Si el
        presupuesto es ajustado, el 105 mecánico cambia muy bien y ese dinero rinde más en unas buenas ruedas o en la talla y
        el ajuste.
      </p>

      <h2>¿Cuál elegir?</h2>
      <div className="overflow-x-auto border border-border bg-white">
        <table className="w-full border-collapse text-left min-w-60">
          <caption className="sr-only">Qué grupo elegir según cómo montas</caption>
          <thead>
            <tr className="border-b border-border">
              <th scope="col" className="p-1.5 eyebrow">Si tú…</th>
              <th scope="col" className="p-1.5 eyebrow">Elige</th>
              <th scope="col" className="p-1.5 eyebrow">Presupuesto típico</th>
            </tr>
          </thead>
          <tbody>
            {ELEGIR.map(([perfil, grupo, precio]) => (
              <tr key={perfil} className="border-b border-border last:border-b-0">
                <td className="p-1.5">{perfil}</td>
                <td className="p-1.5 font-semibold">{grupo}</td>
                <td className="p-1.5 num">{precio}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        Antes que el grupo, mira la talla: una bici de tu talla con 105 va mejor que una con Dura-Ace que no te encaja.{" "}
        <Link href="/talla-bicicleta">Calcula tu talla en cada marca</Link> o <Link href="/guia">haz la guía</Link> y te
        decimos qué bicis te encajan.
      </p>
    </>
  );
}
