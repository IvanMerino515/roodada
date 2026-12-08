// Cuaderno de ruta (30-11-2026, antes «Guías»): los posts de Roodada en /cuaderno, con datos del catálogo, para
// Google y los buscadores de IA. Tres categorías: guías de compra, historias del ciclismo y datos (actualidad).
// Cada post tiene aquí sus datos (título, fechas, preguntas…) y su texto en src/content/cuaderno/<slug>.tsx.
// Calendario editorial y borradores: doc «Roodada · Calendario editorial de la web».

export const SECCION = "Cuaderno de ruta";

/** Categorías, en el orden del índice */
export const CATEGORIAS = {
  guias: { nombre: "Guías de compra", texto: "Qué cambia de verdad entre una bici y otra, y cuánto cuesta." },
  historias: { nombre: "Historias", texto: "Anécdotas del ciclismo y de cómo han cambiado las bicis." },
  datos: { nombre: "Datos", texto: "Lo que dicen los precios y las bicis del catálogo de Roodada." },
} as const;
export type Categoria = keyof typeof CATEGORIAS;

export type Pregunta = { q: string; a: string };

export type Post = {
  categoria: Categoria;
  slug: string;
  /** H1 y título de la tarjeta del índice */
  titulo: string;
  /** Título para Google (sin « · Roodada», lo pone la plantilla) */
  tituloSeo: string;
  descripcion: string;
  /** Rótulo corto de la portada automática (2–5 palabras): «105 · Ultegra · Dura-Ace» */
  rotulo: string;
  /** Tema concreto, debajo de la categoría: «Componentes», «Tallas»… */
  tema: string;
  /** AAAA-MM-DD */
  publicada: string;
  actualizada: string;
  /** Fecha de las cifras del catálogo que usa el texto */
  datosDe: string;
  minutos: number;
  /**
   * Foto de portada en public/cuaderno/ (1600 × 900, 16:9, JPG o WebP), con la dirección de arte de la guía de
   * Instagram. Sin ella, sale la portada automática (`PortadaPost`, con el rótulo) y la imagen para compartir se
   * genera con el título (`opengraph-image.tsx`)
   */
  imagen?: { src: string; alt: string; generada?: boolean };
  preguntas: Pregunta[];
};

export const POSTS: Post[] = [
  {
    categoria: "datos",
    slug: "black-friday-bicis-2026",
    titulo: "Black Friday en bicis: cuánto bajaron de verdad los precios",
    tituloSeo: "Black Friday 2026 en bicis: cuánto bajaron de verdad los precios",
    descripcion:
      "Seguimos el precio de 4.080 bicis: en el Black Friday bajaron 238, un 19,5 % de media, sobre todo de montaña y de cinco marcas. Y ninguna subió antes para bajar después.",
    rotulo: "Black Friday 2026",
    tema: "Precios",
    publicada: "2026-12-08",
    actualizada: "2026-12-08",
    datosDe: "2026-12-08",
    minutos: 4,
    preguntas: [
      {
        q: "¿Cuánto bajaron las bicis en el Black Friday de 2026?",
        a: "De 4.080 bicis con precio antes del 20 de noviembre, en Roodada vimos bajar 238 entre el 20 y el 30. La bajada típica fue del 19,5 %, unos 756 €.",
      },
      {
        q: "¿Qué marcas de bicis hicieron más descuentos en el Black Friday?",
        a: "Commencal (84 bicis, un 23 % de bajada típica), Radon (35, un 8 %), Specialized (32, un 20 %), Giant (30, un 25 %) y Canyon (20, un 20 %). Entre las cinco suman el 84 % de las bajadas que vimos.",
      },
      {
        q: "¿Las tiendas suben los precios antes del Black Friday?",
        a: "En nuestros datos, no: ninguna de las 238 bicis rebajadas había subido de precio desde que la seguimos, y ningún precio del Black Friday estaba por encima del primero que vimos. Sí hubo 24 bicis que subieron esos días.",
      },
      {
        q: "¿Siguen rebajadas las bicis después del Black Friday?",
        a: "La mayoría, sí: a 8 de diciembre, 187 de las 238 seguían con el precio del Black Friday y solo 47 habían vuelto al de antes o más.",
      },
    ],
  },
  {
    categoria: "historias",
    slug: "olano-mundial-rueda-pinchada",
    titulo: "El Mundial que Olano ganó con una rueda pinchada",
    tituloSeo: "Olano, Mundial de Duitama 1995: campeón con la rueda pinchada",
    descripcion:
      "Duitama, 1995: Olano pincha a 2 km de la meta y gana el Mundial con Induráin segundo. Por qué pudo seguir rodando y por qué hoy 2 de cada 3 bicis de carretera vienen tubeless.",
    rotulo: "Duitama 1995",
    tema: "Mundiales",
    publicada: "2026-12-03",
    actualizada: "2026-12-03",
    datosDe: "2026-12-03",
    minutos: 5,
    preguntas: [
      {
        q: "¿Quién ganó el Mundial de ciclismo en ruta de 1995?",
        a: "Abraham Olano, el 8 de octubre de 1995 en Duitama (Colombia). Miguel Induráin fue segundo a 35 segundos y Marco Pantani, tercero. Fue el primer español campeón del mundo de ruta.",
      },
      {
        q: "¿Es verdad que Olano ganó el Mundial con una rueda pinchada?",
        a: "Sí. Pinchó el tubular trasero a unos 2 km de la meta y siguió pedaleando hasta ganar en solitario. Con un tubular se puede rodar un rato pinchado, porque va pegado a la llanta.",
      },
      {
        q: "¿Qué es una bici tubeless ready?",
        a: "Una bici cuyas ruedas admiten cubiertas sin cámara con líquido sellante, que tapa solo los pinchazos pequeños. Para pasarla a tubeless basta con poner cubiertas tubeless, válvulas y líquido.",
      },
      {
        q: "¿Cuántas bicis vienen preparadas para tubeless?",
        a: "En Roodada, al menos 2 de cada 3 bicis de carretera y de montaña. En carretera y gravel de más de 5.000 €, el 72 %; por debajo de 1.000 €, el 32 %.",
      },
    ],
  },
  {
    categoria: "guias",
    slug: "shimano-105-ultegra-dura-ace",
    titulo: "Shimano 105, Ultegra o Dura-Ace: ¿qué cambia?",
    tituloSeo: "Shimano 105, Ultegra o Dura-Ace: diferencias y precio de las bicis que los llevan",
    descripcion:
      "Qué cambia entre los tres grupos de carretera de Shimano y cuánto cuestan las bicis que los montan: datos reales de 471 bicis a la venta en Roodada.",
    rotulo: "105 · Ultegra · Dura-Ace",
    tema: "Componentes",
    publicada: "2026-11-30",
    actualizada: "2026-11-30",
    datosDe: "2026-11-28",
    minutos: 6,
    preguntas: [
      {
        q: "¿Se nota la diferencia entre 105 y Ultegra?",
        a: "Al cambiar, poco: los dos son precisos. El Ultegra pesa algo menos y tiene mejores acabados, pero la bici típica cuesta el doble (5.999 € frente a 2.999 € en Roodada).",
      },
      {
        q: "¿Merece la pena el Dura-Ace?",
        a: "Si no compites, casi nunca. Frente al Ultegra, lo que ganas es sobre todo peso, y la bici típica sube de 5.999 € a 9.999 €.",
      },
      {
        q: "¿Cuánto cuesta una bici con Shimano 105?",
        a: "En Roodada hay 212 a la venta, desde 799 € hasta 7.499 €. La mitad cuesta menos de 2.999 €.",
      },
      {
        q: "¿Qué es mejor, 105 Di2 o Ultegra?",
        a: "Funcionan igual: los dos son electrónicos y de 12 velocidades. El Ultegra pesa menos y cuesta más. Si te importa el cambio electrónico pero no el peso, el 105 Di2 es la opción con mejor precio.",
      },
      {
        q: "¿Y SRAM o Campagnolo?",
        a: "También tienen gamas parecidas: en SRAM, Rival, Force y Red. Pero eso, para otro día.",
      },
    ],
  },
];

export const post = (slug: string) => POSTS.find((p) => p.slug === slug);

/** Más reciente primero */
export const postsOrdenados = () => [...POSTS].sort((a, b) => b.publicada.localeCompare(a.publicada));

/** «1 de diciembre de 2026» */
export const fechaLarga = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Madrid" });
