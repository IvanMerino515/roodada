// Sección de guías (28-11-2026): artículos propios con datos del catálogo, para Google y los buscadores de IA.
// Cada guía tiene aquí sus datos (título, fechas, preguntas…) y su texto en src/content/guias/<slug>.tsx.
// Calendario editorial y borradores: doc «Roodada · Calendario editorial de la web».

export type Pregunta = { q: string; a: string };

export type Guia = {
  slug: string;
  /** H1 y título de la tarjeta del índice */
  titulo: string;
  /** Título para Google (sin « · Roodada», lo pone la plantilla) */
  tituloSeo: string;
  descripcion: string;
  /** Etiqueta encima del H1 */
  tema: string;
  /** AAAA-MM-DD */
  publicada: string;
  actualizada: string;
  /** Fecha de las cifras del catálogo que usa el texto */
  datosDe: string;
  minutos: number;
  /**
   * Foto de portada en public/guias/ (1600 × 900, 16:9, JPG o WebP), con la dirección de arte de la guía de
   * Instagram. Sin ella, la guía sale sin foto arriba y comparte la imagen general de Roodada
   */
  imagen?: { src: string; alt: string; generada?: boolean };
  preguntas: Pregunta[];
};

export const GUIAS: Guia[] = [
  {
    slug: "shimano-105-ultegra-dura-ace",
    titulo: "Shimano 105, Ultegra o Dura-Ace: ¿qué cambia?",
    tituloSeo: "Shimano 105, Ultegra o Dura-Ace: diferencias y precio de las bicis que los llevan",
    descripcion:
      "Qué cambia entre los tres grupos de carretera de Shimano y cuánto cuestan las bicis que los montan: datos reales de 471 bicis a la venta en Roodada.",
    tema: "Componentes",
    publicada: "2026-12-01",
    actualizada: "2026-12-01",
    datosDe: "2026-11-28",
    minutos: 6,
    preguntas: [
      {
        q: "¿Se nota la diferencia entre 105 y Ultegra?",
        a: "Al cambiar, poco: los dos son precisos. Ultegra pesa algo menos y tiene mejores acabados, pero la bici típica cuesta el doble (5.999 € frente a 2.999 € en Roodada).",
      },
      {
        q: "¿Merece la pena Dura-Ace?",
        a: "Si no compites, casi nunca. Frente a Ultegra, lo que ganas es sobre todo peso, y la bici típica sube de 5.999 € a 9.999 €.",
      },
      {
        q: "¿Cuánto cuesta una bici con Shimano 105?",
        a: "En Roodada hay 212 a la venta, desde 799 € hasta 7.499 €. La mitad cuesta menos de 2.999 €.",
      },
      {
        q: "¿Qué es mejor, 105 Di2 o Ultegra?",
        a: "Funcionan igual: los dos son electrónicos y de 12 velocidades. Ultegra pesa menos y cuesta más. Si te importa el cambio electrónico pero no el peso, el 105 Di2 es la opción con mejor precio.",
      },
      {
        q: "¿Y SRAM o Campagnolo?",
        a: "También tienen gamas parecidas: en SRAM, Rival, Force y Red. Lo contaremos en otra guía.",
      },
    ],
  },
];

export const guia = (slug: string) => GUIAS.find((g) => g.slug === slug);

/** Más reciente primero */
export const guiasOrdenadas = () => [...GUIAS].sort((a, b) => b.publicada.localeCompare(a.publicada));

/** «1 de diciembre de 2026» */
export const fechaLarga = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Madrid" });
