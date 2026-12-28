import type { Metadata } from "next";
import Link from "next/link";

import { LegalPage } from "@/components/LegalPage";
import { CONTACTO } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Cómo ordenamos y cómo nos financiamos",
  description: "Qué decide el orden de las bicis en Roodada, de dónde salen los precios y cómo ganamos dinero.",
  alternates: { canonical: "/transparencia" },
};

// Información sobre los parámetros de clasificación (Ley General para la Defensa de los Consumidores,
// art. 20, tras la directiva Ómnibus) y sobre la afiliación. Si cambia la lógica de src/lib/recommender
// o los pesos de score_formulas, revisar esta página (y docs/RECOMENDADOR.md).
export default function TransparencyPage() {
  return (
    <LegalPage title="Cómo ordenamos y cómo nos financiamos" updated="30 de noviembre de 2026">
      <p>
        En corto: el orden lo deciden tus respuestas y los datos de cada bici. Nadie paga por salir antes, y las
        comisiones no cuentan para ordenar.
      </p>

      <h2>Cómo ordena la guía</h2>
      <ol className="grid gap-1 pl-3 list-decimal">
        <li>
          Quitamos las bicis que no encajan: otro uso, eléctrica o no según lo que pidas, por encima de tu presupuesto más
          un pequeño margen (un 10 % o 500 €, lo que sea menor), sin stock o sin una talla para tu altura (las de talla única
          sin alturas publicadas sí entran, avisando de que hay que probarlas). Si nos lo dices, también las que no tienen
          algo que marcas como imprescindible (cambio electrónico, cuadro de carbono…), las que no llevan el
          grupo que pides (o uno superior de su marca) o los platos que pides, las de marcas que descartas y tu propia bici. Si una respuesta define el tipo de bici (plegable para el tren o el metro,
          de carga, la suspensión de tu tipo de montaña, portabultos para viajar con alforjas), solo entran las que lo
          cumplen; si ninguna lo cumple en tu presupuesto, te lo decimos y te enseñamos desde cuánto hay.
        </li>
        <li>
          Puntuamos las que quedan sobre 100: 70 puntos por lo que nos dices y 30 por la nota calidad-precio. De esos 70,
          lo normal es 30 por tu terreno y tu uso, 30 por lo que priorizas (o lo habitual en tu tipo de ciclista) y 10 por
          aprovechar tu presupuesto; si nos dices qué pesa más para ti, lo repartimos a su favor. La talla no da puntos:
          si no hay tu talla, la bici no sale, y si es estimada o estás entre dos, te avisamos. Si la marca no publica el
          peso, usamos el estimado y lo indicamos; cualquier otro dato que falte cuenta como término medio. Si se pasa de
          tu presupuesto, baja un 15 %. Puedes elegir dos usos o dos terrenos que vayan juntos: entran las bicis de los dos usos y suma lo que pide cada
          terreno.
        </li>
        <li>
          Te enseñamos de 3 a 5, una por modelo, cada una con su papel: la que más encaja y, según el caso, la más cómoda o
          la más deportiva, la que te ahorra dinero y una que se pasa un poco de tu presupuesto solo si a cambio gana algo
          claro (mejor gama, cambio electrónico, menos peso…). Todas caben en tu presupuesto salvo esa, y cada una lleva lo
          que tiene a favor y en contra frente a las demás. Si solo encajan una o dos (o ninguna), añadimos la más barata de
          las que se pasan hasta un 15 % del presupuesto y alguna de tu presupuesto a la que le falta algo de lo que pediste
          como imprescindible; va marcada como «Te encajaría si…» y dice qué le falta. Al
          final puedes ver todas las demás que encajan contigo, de más a menos encaje.
        </li>
      </ol>

      <h2>Cómo se calcula la nota calidad-precio</h2>
      <p>
        Es una nota de 0 a 10 que compara lo que trae cada bici con lo que suelen traer las de su mismo tipo por ese precio.
        Un 6 es lo normal; más, que trae más de lo habitual. En carretera y gravel damos hasta 35 puntos al grupo, 20 al cuadro,
        20 a las ruedas, 15 al peso, 5 a los frenos y 10 a que traiga potenciómetro. En montaña, la suspensión (30 %), el
        grupo (25 %), el cuadro (15 %), las ruedas (10 %), el peso (10 %), los frenos (5 %) y la tija telescópica (5 %). En
        ciudad, el grupo (30 %), que traiga luces, guardabarros y portabultos (25 %), el cuadro (15 %), el peso (15 %) y los
        frenos (15 %). En las eléctricas, el motor y la batería son el 40 % y lo demás se reparte el resto. Si falta un dato,
        cuenta como término medio. En la ficha te decimos qué suma y qué resta. En bicis infantiles no la mostramos.
      </p>

      <h2>Cómo ordena el comparador y las páginas de tipos y marcas</h2>
      <p>
        Por defecto, por la nota calidad-precio. Puedes cambiar el orden (precio, peso…) y los filtros. En las páginas de
        tipos, precios y marcas destacamos las de mejor nota que están a la venta.
      </p>

      <h2>De dónde salen los precios</h2>
      <p>
        De la web oficial de cada marca o tienda, el día que lo comprobamos, que indicamos en cada ficha. Cuando mostramos
        una rebaja, el precio anterior es el que la propia tienda publica como precio anterior. El precio y las
        condiciones que valen son los de la tienda en el momento de comprar.
      </p>

      <h2>Cómo nos financiamos</h2>
      <p>
        Roodada es gratis para ti. Algunos enlaces a tiendas son de afiliado: si compras después de pulsarlos, la tienda
        nos paga una pequeña comisión. Te cuesta lo mismo y lo indicamos junto al botón de compra. Las comisiones no
        cuentan para el orden: el recomendador y la nota calidad-precio no saben qué enlaces son de afiliado. No
        aceptamos pagos de marcas o tiendas por aparecer ni por subir posiciones.
      </p>
      <p>
        ¿Ves algo que no cuadra? Escríbenos a <a href={`mailto:${CONTACTO}`}>{CONTACTO}</a>. Más detalles legales en el{" "}
        <Link href="/aviso-legal">aviso legal</Link>.
      </p>
    </LegalPage>
  );
}
