import Link from "next/link";

import { BicisDeGrupo } from "@/components/BicisDeGrupo";

// Texto revisado por Edgar (30-11-2026) sobre el doc «Roodada · Guía: Shimano 105, Ultegra o Dura-Ace». Cifras del catálogo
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
        Una de las cosas más complicadas del ciclismo es la puerta de entrada. Por eso, desde Roodada, queremos ponértelo
        fácil: contarte de forma sencilla qué es cada cosa para que tomes la decisión que más te convenga y pierdas el miedo
        a tanto nombre raro.
      </p>

      <h2>¿Qué es Shimano y a qué se refieren las marcas con 105, Ultegra o Dura-Ace?</h2>
      <p>
        Shimano es una marca japonesa que nació en 1921 en Sakai, cerca de Osaka, fabricando piñones libres para
        bicicletas. Su grupo más alto, Dura-Ace, lleva en el pelotón desde 1973.
      </p>
      <p>
        En Roodada, la mitad de las bicis con 105 cuestan menos de 2.999 €; con Ultegra, menos de 5.999 €; y con Dura-Ace,
        menos de 9.999 €. Para la mayoría de ciclistas, el 105 es el que tiene más sentido. Hace años, el 105 era una
        transmisión más peleona: menos fina al cambiar y se desajustaba con facilidad. Hoy ha evolucionado mucho y Shimano lo
        ha afinado muchísimo, sobre todo en su versión Di2.
      </p>
      <p>
        Te contamos qué es cada uno, para quién es y cuánto cuestan las bicis que los llevan, con datos de 471 bicis a la
        venta en Roodada (28 de noviembre de 2026).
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
      <p>
        105, Ultegra y Dura-Ace hacen lo mismo: cambiar de marcha y frenar. Lo que cambia es el peso, el tacto y, sobre todo,
        el precio de la bici. Piensa en los coches: el 105 es un modelo de gama media bien equipado, el Ultegra es la gama
        alta y el Dura-Ace es el deportivo de competición. Los tres te llevan a todas partes; lo que cambia es cómo y cuánto
        pagas.
      </p>
      <p>
        Cada salto de gama casi dobla el precio típico de la bici. El peso baja algo más de un kilo del 105 al Dura-Ace, pero
        no todo es mérito del grupo: las bicis más caras también llevan cuadros y ruedas más ligeros. ¿Esto es importante?
        Depende. Si eres un Roodador novato, gastarte 1.000 € más solo por el grupo puede no ser la mejor opción. Si ya eres
        un Roodador experto… sabemos que te los vas a gastar.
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
        El 105 es el grupo más habitual en las bicis de carretera de gama media. La versión actual tiene 12 velocidades y
        frenos de disco hidráulicos, y se vende en dos versiones: mecánica (con cable) y Di2 (electrónica).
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
        Ultegra llevan cambio electrónico (el 94 % en Roodada). Funciona igual que el Dura-Ace; la diferencia está en el peso
        y en los materiales.
      </p>
      <ul>
        <li><strong>Para quién:</strong> quien entrena varios días a la semana o quiere una bici para muchos años.</li>
        <li><strong>Lo bueno:</strong> el tacto y la precisión de un grupo de competición, en una bici bastante más barata.</li>
        <li><strong>Lo menos bueno:</strong> la bici típica cuesta el doble que una con 105.</li>
        <li>
          <strong>En Roodada:</strong> 161 bicis, la mitad por menos de 5.999 €.{" "}
          <Link href="/comparador?q=ultegra">Ver las bicis con Ultegra</Link>
        </li>
      </ul>
      <BicisDeGrupo grupo="Ultegra" patron={/ultegra/i} href="/comparador?q=ultegra" />

      <h2>Shimano Dura-Ace: el de competición</h2>
      <p>
        Dura-Ace es el grupo más ligero de Shimano y el que llevan los equipos profesionales. Como el Ultegra, la versión
        actual de 12 velocidades es Di2.
      </p>
      <ul>
        <li><strong>Para quién:</strong> quien compite, o quien quiere lo más ligero y no mira el precio.</li>
        <li><strong>Lo bueno:</strong> el menor peso y los mejores acabados.</li>
        <li>
          <strong>Lo menos bueno:</strong> el precio, de la bici y de los recambios. Frente al Ultegra, la diferencia que
          se nota al pedalear es pequeña.
        </li>
        <li>
          <strong>En Roodada:</strong> 98 bicis, la mitad por menos de 9.999 €.{" "}
          <Link href="/comparador?q=dura-ace">Ver las bicis con Dura-Ace</Link>
        </li>
      </ul>
      <BicisDeGrupo grupo="Dura-Ace" patron={/dura[- ]?ace/i} href="/comparador?q=dura-ace" />

      <h2>¿Mecánico o Di2?</h2>
      <p>
        Lo primero: ¿qué quiere decir mecánico o electrónico? Se refiere al sistema que mueve la cadena entre los piñones y
        los platos cuando cambias de marcha.
      </p>
      <p>
        En el cambio mecánico, al mover la maneta tiras de un cable de acero. Ese cable, bien tensado, desplaza el cambio y la
        cadena salta al piñón o al plato siguiente. Funciona muy bien, pero con el uso el cable se estira y de vez en cuando
        hay que ajustarlo o cambiarlo.
      </p>
      <p>
        En el cambio electrónico, sigues pulsando la maneta, pero ya no tiras de ningún cable. La maneta manda una orden y un
        pequeño motor dentro del cambio mueve la cadena. Di2 es el cambio electrónico de Shimano: en la versión actual de 12
        velocidades, las manetas mandan la orden sin cables, y los cambios van conectados a una batería escondida en la tija
        del sillín. Cambia siempre igual de preciso, no hay cables que ajustar y solo tienes que acordarte de cargar la
        batería de vez en cuando, como el móvil, pero mucho menos a menudo.
      </p>
      <p>
        En la generación actual de 12 velocidades, solo el 105 te deja elegir entre los dos (aún quedan algunas bicis con
        Ultegra mecánico de 11 velocidades, la generación anterior). En Roodada, la bici típica con{" "}
        <strong>105 mecánico cuesta 2.499 €</strong> y con <strong>105 Di2, 3.990 €</strong>: unos 1.500 € más. Si el
        presupuesto es ajustado, el 105 mecánico cambia muy bien y ese dinero rinde más en unas buenas ruedas o en acertar con
        la talla y el ajuste.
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
        <Link href="/talla-bicicleta">Calcula tu talla en cada marca</Link>, o <Link href="/guia">haz la guía</Link> y te
        decimos qué bicis te encajan.
      </p>
      <h2>Fuentes</h2>
      <ul>
        <li>
          <a href="https://www.shimano.com/en/corporate/about/history/" target="_blank" rel="noopener noreferrer">
            Historia de Shimano
          </a>{" "}
          (web oficial)
        </li>
        <li>Catálogo de Roodada a 28-11-2026 (cifras de la tabla)</li>
      </ul>
    </>
  );
}
