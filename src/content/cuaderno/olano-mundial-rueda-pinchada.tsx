import Link from "next/link";

import { VideoYoutube } from "@/components/VideoYoutube";

// Historia del calendario editorial (jueves 3-12-2026). Datos de la carrera contrastados en bikeraceinfo, Wikipedia y
// Joan Seguidor (el pinchazo a 2 km y en el tubular trasero solo lo cuenta Joan Seguidor). Cifras de tubeless del
// catálogo a 3-12-2026: bicis con precio; la marca solo dice «tubeless ready» cuando lo es, así que son mínimos.

const PODIO: [string, string, string, string][] = [
  ["1", "Abraham Olano", "España", "7 h 09' 55\""],
  ["2", "Miguel Induráin", "España", "+ 35\""],
  ["3", "Marco Pantani", "Italia", "+ 35\""],
  ["4", "Mauro Gianetti", "Suiza", "+ 35\""],
  ["5", "Pascal Richard", "Suiza", "+ 53\""],
];

const TUBELESS: [string, string][] = [
  ["Carretera", "66 %"],
  ["Montaña", "64 %"],
  ["Gravel", "52 %"],
  ["Urbana", "30 %"],
];

const POR_PRECIO: [string, string][] = [
  ["Menos de 1.000 €", "32 %"],
  ["De 1.000 a 2.000 €", "40 %"],
  ["De 2.000 a 3.000 €", "54 %"],
  ["De 3.000 a 5.000 €", "56 %"],
  ["Más de 5.000 €", "72 %"],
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
                <td key={i} className={i === 1 ? "p-1.5 font-semibold" : "p-1.5"}>{v}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function OlanoMundialRuedaPinchada() {
  return (
    <>
      <p className="text-h4 font-display">
        8 de octubre de 1995, Duitama, Colombia. Faltan dos kilómetros para ser campeón del mundo y la rueda de atrás
        empieza a perder aire. Abraham Olano no se para.
      </p>

      <h2>Un Mundial pensado para escaladores</h2>
      <p>
        El Mundial de 1995 se corrió en Boyacá, en plenos Andes. Eran 15 vueltas a un circuito de 17,7 km: 265,5 km en
        total. En cada vuelta se subía el Alto del Cogollo, de 2.500 a 2.900 metros de altitud en apenas 4 km. Quince veces.
        Salieron 98 corredores y solo 20 terminaron.
      </p>
      <p>
        España llegaba con el mejor ciclista del mundo. Miguel Induráin acababa de ganar su quinto Tour de Francia y esa
        misma semana había sido campeón del mundo contrarreloj, con Olano segundo. En la ruta, todos esperaban que atacara
        él.
      </p>

      <h2>El ataque y el pinchazo</h2>
      <p>
        No atacó Induráin. En la última vuelta saltó Olano, y nadie se atrevió a ir tras él: quien lo intentara se llevaba a
        Induráin a rueda. El corredor más fuerte de la carrera hacía de gregario.
      </p>
      <p>
        A unos 2 km de la meta, el tubular trasero de Olano pinchó. Cambiar la rueda era perder el Mundial, así que siguió
        pedaleando con la rueda medio vacía hasta la línea. Llegó solo. 35 segundos después, Induráin ganó el sprint por la
        plata a Pantani. Doblete español.
      </p>
      <VideoYoutube
        id="brmwL6kEhjs"
        titulo="Abraham Olano gana el Mundial de ciclismo con la rueda pinchada"
        pie="El final de la carrera, con la rueda trasera de Olano pinchada en los últimos metros. Vídeo de YouTube: al pulsarlo se carga desde youtube-nocookie.com."
      />
      <Tabla titulo="Mundial de ruta 1995: los cinco primeros" cols={["", "Corredor", "País", "Tiempo"]} filas={PODIO} />
      <p>
        Olano fue el primer español campeón del mundo de ruta. En 1998 ganó también el Mundial contrarreloj y la Vuelta a
        España.
      </p>

      <h2>¿Cómo se puede correr con una rueda pinchada?</h2>
      <p>
        Por el tubular. En los 90, los profesionales corrían con tubulares: la cámara va cosida dentro de la cubierta y todo
        se pega a la llanta con cola. Al pinchar, el tubular no se sale de la llanta, así que se puede seguir rodando un rato.
        Despacio y con cuidado, pero se puede.
      </p>
      <p>
        Con una cubierta normal y su cámara (lo que llevaban casi todas las bicis de la calle), un pinchazo a esa velocidad
        es otra historia: la cubierta pierde la forma, puede salirse de la llanta y la bici deja de girar bien.
      </p>

      <h2>Treinta años después: el tubeless</h2>
      <p>
        Hoy, muchas bicis no llevan ni tubular ni cámara: llevan <strong>tubeless</strong>. La cubierta cierra contra la
        llanta sin cámara, y dentro se pone un líquido sellante. Cuando un pincho o un cristal hace un agujero pequeño, el
        líquido lo tapa en segundos. Muchas veces ni te enteras de que has pinchado.
      </p>
      <p>
        Empezó en la montaña: Mavic, Hutchinson y Michelin presentaron el sistema UST en 1999. En carretera llegó en 2006,
        con las primeras cubiertas tubeless de Hutchinson y las ruedas Dura-Ace de Shimano.
      </p>
      <p>
        Hoy es lo normal en las bicis de gama media y alta. En el catálogo de Roodada, al menos 2 de cada 3 bicis de
        carretera vienen preparadas para tubeless («tubeless ready»):
      </p>
      <Tabla titulo="Bicis preparadas para tubeless por tipo" cols={["Tipo de bici", "Tubeless ready"]} filas={TUBELESS} />
      <p>Y cuanto más cara es la bici, más probable es que lo lleve. En carretera y gravel:</p>
      <Tabla titulo="Bicis de carretera y gravel preparadas para tubeless por precio" cols={["Precio", "Tubeless ready"]} filas={POR_PRECIO} />
      <p>
        Son mínimos: algunas marcas no lo indican en su ficha aunque la bici lo admita.
      </p>

      <h2>¿Merece la pena el tubeless?</h2>
      <ul>
        <li>
          <strong>A favor:</strong> pinchas mucho menos, puedes llevar menos presión (más agarre y más comodidad) y no hay
          cámara que se pellizque en un bache.
        </li>
        <li>
          <strong>En contra:</strong> montarlo la primera vez es más engorroso, hay que reponer el líquido cada pocos meses y,
          si el agujero es grande, toca poner una mecha o, al final, una cámara.
        </li>
      </ul>
      <p>
        Si sales por caminos o por carreteras con mucha gravilla, se nota de verdad. Y si tu bici viene «tubeless ready», el
        cambio es solo de cubiertas, válvulas y líquido.
      </p>
      <p>
        Olano necesitó un tubular y mucha cabeza fría. Tú, probablemente, solo un poco de líquido. ¿Buscas bici?{" "}
        <Link href="/comparador">Mira el comparador</Link> o <Link href="/guia">haz la guía</Link> y te decimos cuáles te
        encajan.
      </p>

      <h2>Fuentes</h2>
      <ul>
        <li>
          <a href="https://www.bikeraceinfo.com/worlds/worlds-1995.html" target="_blank" rel="noopener noreferrer">
            Mundial de 1995 en BikeRaceInfo
          </a>{" "}
          (recorrido y clasificación)
        </li>
        <li>
          <a href="https://joanseguidor.com/mundial-ciclismo-duitama/" target="_blank" rel="noopener noreferrer">
            «El Mundial de Duitama siempre permanece en el recuerdo», Joan Seguidor
          </a>{" "}
          (el Alto del Cogollo y el pinchazo)
        </li>
        <li>
          <a href="https://en.wikipedia.org/wiki/Abraham_Olano" target="_blank" rel="noopener noreferrer">
            Abraham Olano en Wikipedia
          </a>
        </li>
        <li>
          <a href="https://www.bikeradar.com/features/whatever-happened-to-tubeless-road-tyres/" target="_blank" rel="noopener noreferrer">
            «Whatever happened to tubeless road tyres?», BikeRadar
          </a>{" "}
          (historia del tubeless)
        </li>
        <li>Catálogo de Roodada a 3-12-2026 (bicis preparadas para tubeless)</li>
      </ul>
    </>
  );
}
