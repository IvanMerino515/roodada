// Las preguntas de la guía, en orden: tipo de Roodador, eléctrica, presupuesto, uso, altura, detalles del uso
// (ciudad: km, cuestas y dónde la guardas; eléctrica: km por salida), tu bici actual, terreno, prioridades, qué pesa más y filtros.
// Avanzado y experto ven además los usos detallados, la entrepierna (opcional), su bici actual (y el experto, su
// stack y reach), el terreno, las prioridades y los imprescindibles y descartes. Única fuente para el formulario,
// la URL de resultados (?uso=…&electrica=…) y el algoritmo.
import { z } from "zod";

import { groupsetTier } from "./tiers";

import type { Category, Discipline } from "../catalog/types";

// Quién ve cada uso: el Roodador novato o curioso elige entre pocas opciones amplias;
// el avanzado y el experto, entre las detalladas.
export const USES = {
  carretera: { label: "Carretera", hint: "Asfalto: salidas, puertos y kilómetros", category: "bici-carretera", disciplines: ["competicion", "aero", "triatlon", "endurance"], audience: "basico" },
  "carretera-rapida": { label: "Carretera rápida", hint: "Velocidad, competición, salidas en grupo", category: "bici-carretera", disciplines: ["competicion", "aero", "triatlon"], audience: "detallado" },
  "carretera-comoda": { label: "Carretera larga y cómoda", hint: "Muchos kilómetros sin castigar la espalda", category: "bici-carretera", disciplines: ["endurance"], audience: "detallado" },
  gravel: { label: "Caminos y gravel", hint: "Asfalto y tierra en la misma salida", category: "bici-gravel", disciplines: ["gravel", "ciclocross"], audience: "todos" },
  montana: { label: "Montaña", hint: "Pistas, senderos y monte", category: "bici-mtb", disciplines: ["xc", "trail", "enduro", "descenso"], audience: "basico" },
  "montana-suave": { label: "Montaña suave", hint: "Pistas y senderos fáciles, rodar rápido", category: "bici-mtb", disciplines: ["xc"], audience: "detallado" },
  "montana-tecnica": { label: "Montaña técnica", hint: "Bajadas, raíces y piedras", category: "bici-mtb", disciplines: ["trail", "enduro", "descenso"], audience: "detallado" },
  ciudad: { label: "Ciudad y desplazamientos", hint: "Ir al trabajo, recados, día a día", category: "bici-urbana", disciplines: ["urbana", "cargo", "plegable"], audience: "todos" },
  // Paseo también con urbanas (30-11-2026): para pasear tranquilo valen las cómodas de ciudad, no solo las de trekking
  paseo: { label: "Viajes y paseos", hint: "Rutas tranquilas, cicloturismo", category: "bici-urbana", disciplines: ["trekking", "urbana"], audience: "todos" },
  // Dos usos a la vez (26-12-2026, ver USOS_DOBLES): no sale como opción, sale al marcar los dos
  "ciudad-paseo": { label: "Ciudad y paseos", hint: "", category: "bici-urbana", disciplines: ["urbana", "cargo", "plegable", "trekking"], audience: "doble" },
  infantil: { label: "Para un niño o niña", hint: "Según su altura", category: "bici-infantil", disciplines: ["infantil"], audience: "todos" },
} as const satisfies Record<string, { label: string; hint: string; category: Category; disciplines: Discipline[]; audience: "basico" | "detallado" | "todos" | "doble" }>;

export type UseKey = keyof typeof USES;

/** Usos compatibles, que se pueden marcar a la vez (Edgar, 26-12-2026): la pareja es otro uso, con las bicis de los dos */
const USOS_DOBLES: Partial<Record<UseKey, readonly [UseKey, UseKey]>> = {
  carretera: ["carretera-rapida", "carretera-comoda"],
  montana: ["montana-suave", "montana-tecnica"],
  "ciudad-paseo": ["ciudad", "paseo"],
};
/** Si esa opción está marcada, sola o en pareja */
export const usoMarcado = (uso: UseKey | undefined, k: UseKey) => uso === k || Boolean(uso && USOS_DOBLES[uso]?.includes(k));
/** El uso que queda al pulsar una opción: la quita, la suma a la que había si van juntas, o la cambia */
export function pulsarUso(uso: UseKey | undefined, k: UseKey): UseKey | undefined {
  if (uso === k) return undefined;
  const pareja = uso && USOS_DOBLES[uso];
  if (pareja?.includes(k)) return pareja.find((x) => x !== k);
  return (Object.keys(USOS_DOBLES) as UseKey[]).find((d) => uso && USOS_DOBLES[d]!.includes(uso) && USOS_DOBLES[d]!.includes(k)) ?? k;
}
/** «Carretera rápida y carretera larga y cómoda» si marcó las dos; al novato, «Carretera» */
export function usoLabel(uso: UseKey, nivel?: LevelKey): string {
  const pareja = nivel && isDetailed(nivel) && uso !== "ciudad-paseo" ? USOS_DOBLES[uso] : undefined;
  return pareja ? `${USES[pareja[0]].label} + ${USES[pareja[1]].label.toLowerCase()}` : USES[uso].label;
}

export const ELECTRIC = { si: "Sí, eléctrica", no: "No, sin motor", igual: "Me da igual" } as const;
export type ElectricKey = keyof typeof ELECTRIC;

/** Tipo de Roodador (bicicletero). Cuanto más experto, más detalle se le pregunta. */
export const LEVELS = {
  novato: { label: "Roodador novato", hint: "Todavía te cuesta quitarte los ruedines: sabes montar en bici, pero entras desde cero." },
  curioso: { label: "Roodador curioso", hint: "Te empieza a picar el gusanillo: ya has rodado alguna vez y tienes ganas de hacer más rutas." },
  avanzado: { label: "Roodador avanzado", hint: "Sales 2 o 3 veces por semana, sabes lo que es un KOM/QOM y quieres mejorar lo que tienes en casa." },
  experto: { label: "Roodador experto", hint: "En tu grupeta partes el bacalao, compites y en las marchas miras a los pros de tú a tú." },
} as const;
export type LevelKey = keyof typeof LEVELS;

/** Avanzado y experto: usos detallados, prioridades y entrepierna */
export const isDetailed = (nivel: LevelKey) => nivel === "avanzado" || nivel === "experto";

export function usesFor(nivel: LevelKey): UseKey[] {
  const want = isDetailed(nivel) ? "detallado" : "basico";
  return (Object.keys(USES) as UseKey[]).filter((k) => USES[k].audience === "todos" || USES[k].audience === want);
}

export const PRIORITIES = {
  comodidad: { label: "Comodidad", hint: "Postura más erguida" },
  ligereza: { label: "Ligereza", hint: "Menos kilos que mover" },
  componentes: { label: "Mejores componentes", hint: "Cambio y frenos de gama alta" },
  versatilidad: { label: "Versatilidad", hint: "Cubiertas anchas, sirve para más terrenos" },
  autonomia: { label: "Autonomía", hint: "Batería grande", onlyElectric: true },
  ciudad: { label: "Lista para ciudad", hint: "Luces, guardabarros, portabultos, caballete", onlyUses: ["ciudad", "paseo", "ciudad-paseo"] },
} as const;
export type PriorityKey = keyof typeof PRIORITIES;

export const MAX_PRIORITIES = 2;

/** «¿Qué pesa más para ti?» (Edgar, 28-12-2026): reparte los puntos (REPARTO en weights.ts). A todos menos infantil */
export const MANDA = {
  igual: { label: "Todo por igual", hint: "Equilibramos terreno, gustos y precio" },
  terreno: { label: "Mi terreno", hint: "Que sea la mejor para donde ruedo" },
  gustos: { label: "Lo que yo priorizo", hint: "Que cumpla lo que he marcado como importante" },
  bolsillo: { label: "Gastar lo justo", hint: "Que sobre presupuesto, sin comprar cualquier cosa" },
} as const;
export type MandaKey = keyof typeof MANDA;
/** «Lo que yo priorizo», solo a quien se le preguntan las prioridades */
export const mandaFor = (nivel: LevelKey) => (Object.keys(MANDA) as MandaKey[]).filter((k) => k !== "gustos" || isDetailed(nivel));
/**
 * Presupuesto solo para la bici (en el futuro, accesorios aparte: bundles). Las recomendaciones usan hasta el 100 %;
 * solo «Si estiras un poco» puede pasarse, como mucho un 10 % o 500 €, lo que sea menor. Si solo encajan una o dos, hasta
 * un 15 % (`pocasPct`, Edgar, 26-12-2026).
 */
export const BUDGET = { min: 200, max: 15000, step: 100, stretchPct: 0.1, stretchMaxEur: 500, pocasPct: 0.15 } as const;
export const HEIGHT = { min: 90, max: 215 } as const;
/** Entrepierna: opcional, solo para avanzado y experto */
export const INSEAM = { min: 40, max: 110 } as const;

// ─── Fase 2: avanzado y experto ───

/**
 * Terreno (o tipo de uso), para todos los niveles y todos los usos menos infantil: cambia lo que pesa en la nota.
 * Cada opción tiene tres textos de «qué te recomendaremos», con ejemplos de nuestro catálogo y una referencia distinta;
 * la guía enseña uno cada vez, rotando, para que quien repita no lea siempre el mismo.
 * Carretera y gravel comparten opciones (mismas claves, textos distintos); montaña, ciudad y paseo tienen las suyas.
 * Referencias comprobadas (28 y 29-11-2026): Pantani/Ventoux 2000 con Bianchi XL EV2; Induráin/hora 1994 con Pinarello
 * Espada; LeMond/Tour 1989 por 8 s con acoples; Boardman/oro en Barcelona 92 con la Lotus 108; Domane/Cancellara;
 * Hinault/París-Roubaix 1981 de campeón del mundo; Merckx/hora 1972 en México con Colnago; Pogačar/Tour 2024 con
 * Colnago V4Rs; Strade Bianche (Cancellara 3 victorias y sector; Pogačar 2024 tras 81 km en solitario, también con
 * sector); Vermeersch, primer Mundial de gravel (2022); Schurter, 10 Mundiales de XC (el 10.º en 2022); Aínsa, sede de
 * la Enduro World Series (2018); Vía Verde de Ojos Negros, la más larga de España; aparcamiento de bicis de la estación
 * de Utrecht, el mayor del mundo (12.500 plazas, 2019). Sin buscar, por ser muy conocidas: Bahamontes, Lucho Herrera,
 * Cipollini/Saeco, Freire, Sagan, Valverde, cinco Tours de Induráin, L'Eroica, Unbound Gravel, Cape Epic, Atlanta 96,
 * Megavalanche, Red Bull Rampage, Fort William, Vouilloz, Moab, Finale Ligure, Brompton, Christiania, Vélib',
 * Camino de Santiago (200 km en bici), EuroVelo 6, Vía Verde de la Sierra, Danubio, Delta del Ebro.
 */
type TerrenoDef = { label: string; hint: string; info: readonly [string, string, string] };

const TERRENOS_CARRETERA = {
  puertos: {
    label: "Puertos y subidas",
    hint: "Cuentan el peso y un desarrollo fácil",
    info: [
      "Te recomendaremos bicis escaladoras: cuanto más ligeras, mejor, como la Specialized Aethos o la Bianchi Specialissima. La idea es la de la Bianchi con la que Marco Pantani ganó en el Mont Ventoux en el Tour de 2000.",
      "Te recomendaremos bicis escaladoras, ligeras para cuando la carretera se empina, como la Cervélo R5 o la Specialized Aethos. Bicis para emular a Federico Bahamontes, el Águila de Toledo, seis veces rey de la montaña del Tour.",
      "Te recomendaremos bicis escaladoras: poco peso para subir puertos, como la Bianchi Specialissima o la Cervélo R5. Para subir como Lucho Herrera, el Jardinerito, el primer colombiano que ganó una gran vuelta (la Vuelta de 1987).",
    ],
  },
  llano: {
    label: "Llano y rápido",
    hint: "Rodar a alta velocidad: cuenta la aerodinámica",
    info: [
      "Te recomendaremos bicis aero, con cuadros que cortan el viento para mantener la velocidad, como la Cervélo S5, la Canyon Aeroad o la Trek Madone. Herederas de la Pinarello Espada con la que Miguel Induráin batió el récord de la hora en 1994.",
      "Te recomendaremos bicis aero para rodar rápido en llano, como la Trek Madone o la Giant Propel. Ir más aerodinámico gana carreras: Greg LeMond ganó el Tour de 1989 por 8 segundos en la contrarreloj final, con acoples en el manillar.",
      "Te recomendaremos bicis aero, que cortan el viento, como la Canyon Aeroad o la Bianchi Oltre. En la línea de la Lotus 108 de cuadro de carbono con la que Chris Boardman ganó el oro de persecución en Barcelona 92.",
    ],
  },
  grupeta: {
    label: "Grupeta",
    hint: "Salidas en grupo a ritmo alto",
    info: [
      "Te recomendaremos bicis de competición todoterreno: postura deportiva y buenos componentes para seguir el ritmo del grupo, como la Specialized Tarmac o la Canyon Ultimate. Para ir a rueda como el tren rojo del Saeco que lanzaba los sprints de Mario Cipollini.",
      "Te recomendaremos bicis rápidas y reactivas para los cambios de ritmo del grupo, como la Canyon Ultimate o la Specialized Tarmac. Las de los que saben moverse en el pelotón, como Óscar Freire, tres veces campeón del mundo.",
      "Te recomendaremos bicis de competición todoterreno, de postura deportiva, como la Specialized Tarmac o la Canyon Ultimate. Para aguantar a rueda y rematar como Peter Sagan, campeón del mundo tres años seguidos (2015–2017).",
    ],
  },
  competicion: {
    label: "Competición",
    hint: "Carreras y marchas a tope",
    info: [
      "Te recomendaremos bicis de carreras: ligeras, postura de competición y con potenciómetro si cabe en tu presupuesto. Como la Colnago V4Rs con la que Tadej Pogačar ganó el Tour de 2024.",
      "Te recomendaremos bicis de carreras: ligeras, de postura de competición y con potenciómetro si cabe en tu presupuesto. Colnago lleva medio siglo en esto: con una Colnago batió Eddy Merckx el récord de la hora en México en 1972.",
      "Te recomendaremos bicis de carreras, ligeras y de postura de competición, con potenciómetro si cabe en tu presupuesto. Pensadas para marchas a tope, con el espíritu de Miguel Induráin y sus cinco Tours seguidos (1991–1995).",
    ],
  },
  polivalente: {
    label: "Un poco de todo",
    hint: "Polivalente: salidas largas, subidas, llano y asfalto roto",
    info: [
      "Te recomendaremos bicis equilibradas: cómodas para muchas horas y con sitio para cubiertas anchas en asfalto roto, como la Trek Domane (nacida para el pavés de la París-Roubaix con Fabian Cancellara) o la Specialized Roubaix.",
      "Te recomendaremos bicis equilibradas, cómodas para muchas horas y que admiten cubiertas anchas, como la Specialized Roubaix o la Canyon Endurace. Bicis para todo, como Bernard Hinault, que ganó la París-Roubaix de 1981 con el maillot de campeón del mundo.",
      "Te recomendaremos bicis equilibradas, para subir, rodar en llano y meterse por asfalto roto, como la Canyon Endurace o la Trek Domane. Bicis para todos los terrenos, como Alejandro Valverde, campeón del mundo en 2018.",
    ],
  },
} as const satisfies Record<string, TerrenoDef>;

const TERRENOS_GRAVEL = {
  puertos: {
    label: "Puertos y subidas",
    hint: "Cuentan el peso y un desarrollo fácil",
    info: [
      "Te recomendaremos gravel ligeras, que suban bien por pistas y puertos de tierra, como la Specialized Crux o la Canyon Grail. Como las rampas de la Strade Bianche, que acaba subiendo hasta la Piazza del Campo de Siena.",
      "Te recomendaremos gravel ligeras para subir por tierra, como la Cervélo Áspero o la Orbea Terra. Para las cuestas de la Strade Bianche, donde Tadej Pogačar atacó a 81 km de meta y ganó en solitario en 2024.",
      "Te recomendaremos gravel ligeras para las subidas de tierra, como la Specialized Crux o la Bianchi Impulso. Las pistas de L'Eroica, la marcha de bicis clásicas por las strade bianche de la Toscana.",
    ],
  },
  llano: {
    label: "Llano y rápido",
    hint: "Rodar a alta velocidad: cuenta la aerodinámica",
    info: [
      "Te recomendaremos gravel rápidas, de postura deportiva, para rodar deprisa por pistas llanas, como la Cervélo Áspero o la Orbea Terra Race. Como las del primer Mundial de gravel (Véneto, 2022), que ganó Gianni Vermeersch.",
      "Te recomendaremos gravel rápidas para pistas llanas, como la BMC Kaius o la Giant Revolt. Para rodar a fuego por los sectores de tierra de la Strade Bianche, la carrera que Fabian Cancellara ganó tres veces.",
      "Te recomendaremos gravel rápidas y de postura deportiva, como la Orbea Terra Race o la Specialized Crux. Pensadas para pistas largas y rápidas como las de Unbound Gravel: 200 millas por las Flint Hills de Kansas.",
    ],
  },
  grupeta: {
    label: "Grupeta",
    hint: "Salidas en grupo a ritmo alto",
    info: [
      "Te recomendaremos gravel de postura deportiva y buenos componentes, para salidas en grupo a ritmo alto, como la Canyon Grail o la Cannondale Topstone. Como las grupetas que recorren la Toscana en L'Eroica.",
      "Te recomendaremos gravel de postura deportiva y buenos componentes, como la Specialized Diverge o la Orbea Terra. Para seguir al grupo por pistas como las de la Strade Bianche, que ya tiene sectores con el nombre de Cancellara y de Pogačar.",
      "Te recomendaremos gravel rápidas y bien equipadas para ir en grupo, como la Giant Revolt o la Canyon Grizl. Para tiradas largas en grupo como Unbound Gravel, la carrera de 200 millas de Kansas.",
    ],
  },
  competicion: {
    label: "Competición",
    hint: "Carreras y marchas a tope",
    info: [
      "Te recomendaremos gravel de carreras: ligeras, de postura de competición y con potenciómetro si cabe en tu presupuesto, como la BMC Kaius o la Cervélo Áspero. Como la de Gianni Vermeersch, primer campeón del mundo de gravel (2022).",
      "Te recomendaremos gravel de carreras, ligeras y de postura de competición, como la Orbea Terra Race o la Specialized Crux. Para pistas como las de la Strade Bianche, que Pogačar ganó en 2024 tras 81 km en solitario.",
      "Te recomendaremos gravel de carreras, con potenciómetro si cabe en tu presupuesto, como la BMC Kaius o la Orbea Terra Race. Para carreras de un día como Unbound Gravel: 200 millas por las Flint Hills de Kansas.",
    ],
  },
  polivalente: {
    label: "Un poco de todo",
    hint: "Polivalente: salidas largas, subidas, llano y asfalto roto",
    info: [
      "Te recomendaremos gravel equilibradas: cómodas para muchas horas y con sitio para cubiertas anchas, como la Specialized Diverge o la Canyon Grizl. Para rutas como L'Eroica, por las strade bianche de la Toscana.",
      "Te recomendaremos gravel equilibradas, para asfalto y tierra, como la Trek Checkpoint o la Cannondale Topstone. Como la Strade Bianche, que Cancellara ganó tres veces y donde un sector lleva su nombre.",
      "Te recomendaremos gravel equilibradas, cómodas y con cubiertas anchas, como la Canyon Grizl o la Giant Revolt. Para salidas largas por pistas, del estilo de Unbound Gravel en Kansas.",
    ],
  },
} as const satisfies Record<keyof typeof TERRENOS_CARRETERA, TerrenoDef>;

const TERRENOS_MONTANA = {
  xc: {
    label: "Subidas y rutas largas",
    hint: "Rally y maratón (XC): más ligera, poco recorrido",
    info: [
      "Te recomendaremos bicis de XC: ligeras y con poco recorrido de suspensión (80–120 mm), para subir rápido y hacer muchos kilómetros. Las de Nino Schurter, diez veces campeón del mundo de XC.",
      "Te recomendaremos bicis de XC, ligeras y eficientes, con 80–120 mm de suspensión. Para pruebas largas como la Cape Epic, ocho días por parejas en Sudáfrica.",
      "Te recomendaremos bicis de XC: poco peso y suspensión corta para pedalear sin perder fuerza. La modalidad que entró en los Juegos Olímpicos en Atlanta 96.",
    ],
  },
  trail: {
    label: "Senderos variados",
    hint: "Trail: subir y bajar por igual",
    info: [
      "Te recomendaremos bicis de trail, con 120–150 mm de suspensión: suben bien y bajan con confianza. Para senderos como los de Finale Ligure, en la costa de Liguria.",
      "Te recomendaremos bicis de trail, polivalentes, con 120–150 mm de recorrido y mejor si llevan tija telescópica. Para rutas como las de Moab (Utah), famosas por su Slickrock Trail.",
      "Te recomendaremos bicis de trail: ni tan ligeras como una de XC ni tan grandes como una de enduro, con 120–150 mm. La bici para hacer un poco de todo en el monte.",
    ],
  },
  enduro: {
    label: "Bajadas técnicas",
    hint: "Enduro: subes pedaleando y lo que cuenta es bajar",
    info: [
      "Te recomendaremos bicis de enduro: 150–180 mm de suspensión y tija telescópica para bajar con raíces y piedras. Para bajadas como las de Aínsa, en el Pirineo de Huesca, sede de la Enduro World Series.",
      "Te recomendaremos bicis de enduro, con 150–180 mm y tija telescópica. Pensadas para carreras como la Megavalanche, la salida en masa desde el glaciar de Alpe d'Huez.",
      "Te recomendaremos bicis de enduro: mucho recorrido (150–180 mm) y tija telescópica, que aún se pueden subir pedaleando. Para el monte más técnico.",
    ],
  },
  descenso: {
    label: "Bike park y descenso",
    hint: "Subes en remonte y solo bajas",
    info: [
      "Te recomendaremos bicis de descenso o de mucho recorrido (180 mm o más). Las del descenso de Fort William, en Escocia, un clásico de la Copa del Mundo.",
      "Te recomendaremos bicis de descenso, con 180 mm o más de suspensión, para bike park y remontes. El terreno de Nicolas Vouilloz, siete veces campeón del mundo de descenso.",
      "Te recomendaremos bicis de descenso o freeride, con 180 mm o más. La familia de bicis de la Red Bull Rampage, en el desierto de Utah.",
    ],
  },
} as const satisfies Record<string, TerrenoDef>;

const TERRENOS_CIUDAD = {
  cortos: {
    label: "Trayectos cortos",
    hint: "Recados y paseos por la ciudad",
    info: [
      "Te recomendaremos bicis urbanas cómodas, de postura erguida, para moverte por la ciudad sin pensarlo. Como en Ámsterdam, donde la bici es la forma normal de ir a cualquier sitio.",
      "Te recomendaremos bicis urbanas cómodas y sencillas para trayectos cortos. Como las de Sevilla, que en pocos años llenó la ciudad de carriles bici.",
      "Te recomendaremos bicis urbanas cómodas, de las de subir y bajar en cada esquina. El uso que popularizaron las bicis públicas como el Vélib' de París.",
    ],
  },
  diario: {
    label: "Ir a trabajar a diario",
    hint: "Equipada: luces, guardabarros, portabultos",
    info: [
      "Te recomendaremos bicis urbanas equipadas de serie (luces, guardabarros, portabultos) para ir a trabajar llueva o no. Como las miles que aparcan cada día en la estación de Utrecht, el mayor aparcamiento de bicis del mundo (12.500 plazas).",
      "Te recomendaremos bicis urbanas listas para el día a día: luces, guardabarros y portabultos de serie. Como las de Copenhague, donde ir al trabajo en bici es lo normal.",
      "Te recomendaremos bicis urbanas equipadas y fiables para usarla cada día. Las bicis de quienes dejan el coche en casa y llegan antes.",
    ],
  },
  carga: {
    label: "Llevar carga o niños",
    hint: "Bicis de carga (cargo)",
    info: [
      "Te recomendaremos bicis de carga, para la compra o para llevar a los niños. Como las bakfiets holandesas, con el cajón delante.",
      "Te recomendaremos bicis de carga (cargo). Una de las más conocidas, la de tres ruedas con cajón, nació en Christiania, en Copenhague.",
      "Te recomendaremos bicis de carga, como las que ya usan muchas ciudades europeas para repartir paquetes sin coche.",
    ],
  },
  tren: {
    label: "Combinarla con tren o metro",
    hint: "Plegable y ligera, para subirla contigo",
    info: [
      "Te recomendaremos bicis plegables y ligeras para subirlas al tren o al metro, como la Brompton, que se fabrica en Londres desde los años 70.",
      "Te recomendaremos bicis plegables: se cierran en segundos y caben en el maletero, en la oficina o debajo de la mesa.",
      "Te recomendaremos plegables ligeras para combinar con el transporte público. Tienen hasta su campeonato del mundo, el Brompton World Championship, en el que se corre con chaqueta y corbata.",
    ],
  },
} as const satisfies Record<string, TerrenoDef>;

const TERRENOS_PASEO = {
  tranquilo: {
    label: "Paseos tranquilos",
    hint: "Sin prisa: cómoda y erguida",
    info: [
      "Te recomendaremos bicis cómodas, de postura erguida, para pasear sin prisa. Como por el Delta del Ebro, llano y entre arrozales.",
      "Te recomendaremos bicis cómodas para rodar tranquilo, como en la ruta del Danubio entre Passau y Viena, una de las más famosas de Europa.",
      "Te recomendaremos bicis cómodas y fáciles de llevar, para disfrutar del paisaje sin mirar el reloj.",
    ],
  },
  viasverdes: {
    label: "Vías verdes y caminos",
    hint: "Tierra compacta: cubiertas anchas",
    info: [
      "Te recomendaremos bicis con cubiertas anchas para caminos de tierra y vías verdes, las rutas sobre antiguas vías de tren. Como la Vía Verde de Ojos Negros, la más larga de España.",
      "Te recomendaremos bicis de trekking con cubiertas anchas. Para vías verdes como la de la Sierra, en Cádiz, con los buitres del Peñón de Zaframagón.",
      "Te recomendaremos bicis con cubiertas anchas para caminos y pistas. Para las vías verdes, que aprovechan los trazados de trenes que ya no circulan.",
    ],
  },
  alforjas: {
    label: "Viajar con alforjas",
    hint: "Cicloturismo de varios días: portabultos",
    info: [
      "Te recomendaremos bicis de cicloturismo con portabultos para las alforjas. Para el Camino de Santiago en bici: para la Compostela hay que hacer al menos los últimos 200 km.",
      "Te recomendaremos bicis robustas con portabultos para viajar varios días. Como en la EuroVelo 6, que va del Atlántico al mar Negro.",
      "Te recomendaremos bicis de cicloturismo con portabultos de serie, para llevar el equipaje en la bici y no en la espalda.",
    ],
  },
  rutalarga: {
    label: "Rutas largas de un día",
    hint: "Muchos km: cómoda y ligera",
    info: [
      "Te recomendaremos bicis cómodas y lo más ligeras posible para jornadas largas, como las de la Vía Verde de Ojos Negros, la más larga de España.",
      "Te recomendaremos bicis cómodas para muchas horas, para etapas largas como las del Camino de Santiago en bici.",
      "Te recomendaremos bicis cómodas y ligeras, para rodar todo el día por el Danubio o el Delta del Ebro.",
    ],
  },
} as const satisfies Record<string, TerrenoDef>;

/** Todas las opciones (para leer la URL y enseñar la respuesta) */
export const TERRENOS = { ...TERRENOS_CARRETERA, ...TERRENOS_MONTANA, ...TERRENOS_CIUDAD, ...TERRENOS_PASEO } as const;
export type TerrenoKey = keyof typeof TERRENOS;

/** Las opciones de terreno para cada uso (infantil, ninguna) */
export function terrenosFor(uso?: UseKey): Partial<Record<TerrenoKey, TerrenoDef>> {
  switch (uso) {
    case "carretera":
    case "carretera-rapida":
    case "carretera-comoda":
      return TERRENOS_CARRETERA;
    case "gravel":
      return TERRENOS_GRAVEL;
    case "montana":
      return TERRENOS_MONTANA;
    case "montana-suave":
      return { xc: TERRENOS_MONTANA.xc, trail: TERRENOS_MONTANA.trail };
    case "montana-tecnica":
      return { trail: TERRENOS_MONTANA.trail, enduro: TERRENOS_MONTANA.enduro, descenso: TERRENOS_MONTANA.descenso };
    case "ciudad":
      return TERRENOS_CIUDAD;
    case "paseo":
      return TERRENOS_PASEO;
    case "ciudad-paseo":
      return { ...TERRENOS_CIUDAD, ...TERRENOS_PASEO };
    default:
      return {};
  }
}
/** Se pregunta en todos los usos menos infantil, a todos los niveles */
export const terrenoApplies = (uso?: UseKey) => Object.keys(terrenosFor(uso)).length > 0;
const MONTANA_ORDEN = Object.keys(TERRENOS_MONTANA);
/**
 * Terrenos que se pueden marcar a la vez (Edgar, 26-12-2026). «Un poco de todo» va solo; en montaña, solo los vecinos
 * (de XC a enduro no hay una bici para los dos); plegable y de carga, solo con ir por ciudad: definen el tipo de bici.
 */
export function terrenosCompatibles(x: TerrenoKey, y: TerrenoKey) {
  if (x === y || x === "polivalente" || y === "polivalente") return false;
  const [i, j] = [x, y].map((t) => MONTANA_ORDEN.indexOf(t));
  if (i >= 0 || j >= 0) return i >= 0 && j >= 0 && Math.abs(i - j) === 1;
  const ciudad = (t: TerrenoKey) => t === "cortos" || t === "diario";
  const define = (t: TerrenoKey) => t === "tren" || t === "carga";
  return (!define(x) || ciudad(y)) && (!define(y) || ciudad(x));
}
/** Los terrenos que cuentan: los de su uso (p. ej., «llano» no vale en montaña) y, si son dos, que vayan juntos */
export function terrenosDe(a: { uso?: UseKey; terreno?: TerrenoKey; terreno2?: TerrenoKey }): TerrenoKey[] {
  const [x, y] = [a.terreno, a.terreno2].filter((t): t is TerrenoKey => t !== undefined && t in terrenosFor(a.uso));
  return !x ? [] : y && terrenosCompatibles(x, y) ? [x, y] : [x];
}
/** Lo que queda al pulsar un terreno: lo quita, lo suma si va con el que había, o lo cambia */
export function pulsarTerreno(actuales: TerrenoKey[], k: TerrenoKey): { terreno?: TerrenoKey; terreno2?: TerrenoKey } {
  const ultimo = actuales.at(-1);
  const [terreno, terreno2] = actuales.includes(k) ? actuales.filter((t) => t !== k) : ultimo && terrenosCompatibles(ultimo, k) ? [ultimo, k] : [k];
  return { terreno, terreno2 };
}
export function terrenoTitle(uso?: UseKey) {
  if (uso === "montana" || uso === "montana-suave" || uso === "montana-tecnica") return "¿Qué tipo de montaña haces?";
  if (uso === "ciudad" || uso === "ciudad-paseo") return "¿Cómo la vas a usar?";
  if (uso === "paseo") return "¿Qué tipo de rutas haces?";
  return "¿Por dónde ruedas sobre todo?";
}

/** Imprescindibles: filtros duros (si se marca, las que no lo tienen no salen) */
export const IMPRESCINDIBLES = {
  electronico: "Cambio electrónico",
  carbono: "Cuadro de carbono",
  potenciometro: "Potenciómetro de serie",
  hidraulico: "Frenos de disco hidráulicos",
  tubeless: "Ruedas tubeless",
} as const;
export type ImprescindibleKey = keyof typeof IMPRESCINDIBLES;

/**
 * Grupo de transmisión que busca (vacío = cualquiera). Edgar, 26-12-2026: si pide Ultegra, ve Ultegra o superior si
 * entra en su presupuesto. `incluye`: ese grupo y los superiores de su marca; sin `incluye`, toda la marca.
 */
type GrupoDef = { label: string; marca: "Shimano" | "SRAM" | "Campagnolo"; incluye?: readonly string[] };
export const GRUPOS = {
  shimano: { label: "Shimano", marca: "Shimano" },
  sram: { label: "SRAM", marca: "SRAM" },
  campagnolo: { label: "Campagnolo", marca: "Campagnolo" },
  // Carretera
  "shimano-105": { label: "Shimano 105", marca: "Shimano", incluye: ["Shimano 105", "Shimano Ultegra", "Shimano Dura-Ace"] },
  "shimano-ultegra": { label: "Shimano Ultegra", marca: "Shimano", incluye: ["Shimano Ultegra", "Shimano Dura-Ace"] },
  "shimano-dura-ace": { label: "Shimano Dura-Ace", marca: "Shimano", incluye: ["Shimano Dura-Ace"] },
  // Gravel (la base no distingue las series 400, 600 y 800 de GRX)
  "shimano-grx": { label: "Shimano GRX", marca: "Shimano", incluye: ["Shimano GRX"] },
  // Carretera y gravel
  "sram-apex": { label: "SRAM Apex", marca: "SRAM", incluye: ["SRAM Apex", "SRAM Rival", "SRAM Force", "SRAM Red"] },
  "sram-rival": { label: "SRAM Rival", marca: "SRAM", incluye: ["SRAM Rival", "SRAM Force", "SRAM Red"] },
  "sram-force": { label: "SRAM Force", marca: "SRAM", incluye: ["SRAM Force", "SRAM Red"] },
  "sram-red": { label: "SRAM Red", marca: "SRAM", incluye: ["SRAM Red"] },
  // Montaña
  "shimano-deore": { label: "Shimano Deore", marca: "Shimano", incluye: ["Shimano Deore", "Shimano SLX", "Shimano XT", "Shimano XTR"] },
  "shimano-slx": { label: "Shimano SLX", marca: "Shimano", incluye: ["Shimano SLX", "Shimano XT", "Shimano XTR"] },
  "shimano-xt": { label: "Shimano XT", marca: "Shimano", incluye: ["Shimano XT", "Shimano XTR"] },
  "shimano-xtr": { label: "Shimano XTR", marca: "Shimano", incluye: ["Shimano XTR"] },
  "sram-70": { label: "SRAM Eagle 70", marca: "SRAM", incluye: ["SRAM Eagle 70", "SRAM Eagle 90", "SRAM GX", "SRAM X0", "SRAM XX", "SRAM XX SL"] },
  "sram-gx": { label: "SRAM GX o Eagle 90", marca: "SRAM", incluye: ["SRAM GX", "SRAM Eagle 90", "SRAM X0", "SRAM XX", "SRAM XX SL"] },
  "sram-x0": { label: "SRAM X0", marca: "SRAM", incluye: ["SRAM X0", "SRAM XX", "SRAM XX SL"] },
  "sram-xx": { label: "SRAM XX", marca: "SRAM", incluye: ["SRAM XX", "SRAM XX SL"] },
} as const satisfies Record<string, GrupoDef>;
export type GrupoKey = keyof typeof GRUPOS;
const esMarca = (k: GrupoKey) => !("incluye" in GRUPOS[k]);

/** Hay grupos por encima que también entran («Ultegra o superior») */
export const superior = (k: GrupoKey) => ((GRUPOS[k] as GrupoDef).incluye?.length ?? 0) > 1;

/** Los grupos que se ofrecen en cada uso. En ciudad y paseo, solo la marca: mandan los bujes internos y CUES */
export function gruposFor(uso?: UseKey): GrupoKey[] {
  switch (uso && USES[uso].category) {
    case "bici-carretera":
      return ["shimano-105", "shimano-ultegra", "shimano-dura-ace", "sram-rival", "sram-force", "sram-red", "campagnolo"];
    case "bici-gravel":
      return ["shimano-grx", "sram-apex", "sram-rival", "sram-force", "sram-red", "campagnolo"];
    case "bici-mtb":
      return ["shimano-deore", "shimano-slx", "shimano-xt", "shimano-xtr", "sram-70", "sram-gx", "sram-x0", "sram-xx"];
    default:
      return ["shimano", "sram", "campagnolo"];
  }
}
/** Los que pidió y valen para su uso (Ultegra no cuenta si cambia a montaña). La marca sola vale siempre: enlaces de antes */
export const grupoFor = (a: { uso?: UseKey; grupo?: GrupoKey[] }) =>
  (a.grupo ?? []).filter((k) => esMarca(k) || gruposFor(a.uso).includes(k));

/**
 * Platos que busca (Edgar, 26-12-2026): una medida exacta y obligatoria, como el resto de imprescindibles. Las de SRAM van
 * aparte: sus cassettes empiezan en 10 dientes, así que con platos más pequeños dan un desarrollo parecido (48/10 = 4,8 y
 * 52/11 = 4,7), pero no son la misma medida. En gravel, uno o dos; en montaña casi todo es monoplato y no se pregunta.
 */
export const PLATOS = {
  "50/34": { label: "50/34", hint: "Compactos: los más fáciles para subir" },
  "52/36": { label: "52/36", hint: "Intermedios: para subir y rodar" },
  "54/40": { label: "54/40", hint: "Grandes: para rodar rápido" },
  "46/33": { label: "46/33", hint: "De SRAM: desarrollo parecido a 50/34" },
  "48/35": { label: "48/35", hint: "De SRAM: desarrollo parecido a 52/36" },
  "50/37": { label: "50/37", hint: "De SRAM: desarrollo parecido a 54/40" },
  uno: { label: "Monoplato", hint: "Más sencillo: sin desviador delantero" },
  dos: { label: "Dos platos", hint: "Más marchas y menos salto entre ellas" },
} as const;
export type PlatosKey = keyof typeof PLATOS;
export function platosFor(uso?: UseKey): PlatosKey[] {
  const c = uso && USES[uso].category;
  return c === "bici-carretera" ? ["50/34", "52/36", "54/40", "46/33", "48/35", "50/37"] : c === "bici-gravel" ? ["uno", "dos"] : [];
}
/** Los platos solo cuentan si son una opción de su uso */
export const platoFor = (a: { uso?: UseKey; platos?: PlatosKey }) =>
  a.platos && platosFor(a.uso).includes(a.platos) ? a.platos : undefined;

/** Geometría de tu bici actual (mm), para el experto */
export const STACK = { min: 450, max: 700 } as const;
export const REACH = { min: 330, max: 450 } as const;

/** Su bici, si no está en nuestro catálogo: nombre, peso (kg) y grupo, escritos por él */
export const MI_PESO = { min: 5, max: 35 } as const;

// ─── Fase 3: según el uso ───

/** Ciudad y paseo: km al día (ida y vuelta) */
export const KM_DIA = {
  corto: { label: "Menos de 5 km", km: 3 },
  medio: { label: "De 5 a 15 km", km: 10 },
  largo: { label: "Más de 15 km", km: 20 },
} as const;
export type KmDiaKey = keyof typeof KM_DIA;

export const CUESTAS = { si: "Sí, hay cuestas", no: "No, es llano" } as const;
export type CuestasKey = keyof typeof CUESTAS;

export const GUARDAR = {
  garaje: { label: "Garaje o trastero", hint: "Sin subirla a mano" },
  ascensor: { label: "En casa, con ascensor", hint: "" },
  escaleras: { label: "Hay que subirla por escaleras", hint: "O llevarla en el tren o a la oficina" },
} as const;
export type GuardarKey = keyof typeof GUARDAR;
export const usoCiudad = (uso?: UseKey) => uso === "ciudad" || uso === "paseo" || uso === "ciudad-paseo";

/** Eléctrica: km por salida, para cruzarlo con la autonomía que publica la marca */
export const SALIDA_KM = [30, 60, 100, 150] as const;

const keys = <T extends object>(o: T) => Object.keys(o) as [keyof T & string, ...(keyof T & string)[]];

export const answersSchema = z.object({
  uso: z.enum(keys(USES)),
  electrica: z.enum(keys(ELECTRIC)),
  presupuesto: z.coerce.number().int().min(BUDGET.min).max(BUDGET.max),
  altura: z.coerce.number().int().min(HEIGHT.min).max(HEIGHT.max),
  nivel: z.enum(keys(LEVELS)),
  prioridades: z.array(z.enum(keys(PRIORITIES))).max(MAX_PRIORITIES),
  manda: z.enum(keys(MANDA)).optional(),
  entrepierna: z.coerce.number().int().min(INSEAM.min).max(INSEAM.max).optional(),
  // Fase 2 (avanzado y experto)
  bici: z.string().regex(/^[a-z0-9-]{1,120}$/).optional(),
  stack: z.coerce.number().int().min(STACK.min).max(STACK.max).optional(),
  reach: z.coerce.number().int().min(REACH.min).max(REACH.max).optional(),
  terreno: z.enum(keys(TERRENOS)).optional(),
  terreno2: z.enum(keys(TERRENOS)).optional(),
  // Su bici si no está en el catálogo
  mibici: z.string().trim().min(2).max(60).optional(),
  mipeso: z.coerce.number().min(MI_PESO.min).max(MI_PESO.max).optional(),
  migrupo: z.string().max(40).refine((g) => groupsetTier(g) !== null, "Grupo desconocido").optional(),
  mielec: z.enum(["si"]).optional(),
  imprescindibles: z.array(z.enum(keys(IMPRESCINDIBLES))).default([]),
  grupo: z.array(z.enum(keys(GRUPOS))).default([]),
  platos: z.enum(keys(PLATOS)).optional(),
  descartar: z.array(z.string().regex(/^[a-z0-9-]{1,60}$/)).max(30).default([]),
  // Fase 3 (según el uso)
  km: z.enum(keys(KM_DIA)).optional(),
  cuestas: z.enum(keys(CUESTAS)).optional(),
  guardar: z.enum(keys(GUARDAR)).optional(),
  salida: z.coerce.number().int().min(10).max(300).optional(),
});

type Parsed = z.infer<typeof answersSchema>;
/** Las listas de la fase 2 son opcionales al construir respuestas a mano (pruebas, guía): vacías = sin filtro */
export type Answers = Omit<Parsed, "imprescindibles" | "grupo" | "descartar"> &
  Partial<Pick<Parsed, "imprescindibles" | "grupo" | "descartar">>;

/** Lee las respuestas de la URL. Devuelve null si falta o sobra algo (se vuelve a la guía). */
export function parseAnswers(params: Record<string, string | string[] | undefined>): Answers | null {
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const list = (v: string | string[] | undefined) => (one(v) ? one(v)!.split(",").filter(Boolean) : []);
  // Enlaces de antes del 28-12-2026: «Gastar lo menos posible» era una prioridad
  const elegidas = list(params.prioridades);
  const parsed = answersSchema.safeParse({
    uso: one(params.uso),
    electrica: one(params.electrica),
    presupuesto: one(params.presupuesto),
    altura: one(params.altura),
    nivel: one(params.nivel),
    prioridades: elegidas.filter((p) => p !== "ahorro"),
    manda: one(params.manda) || (elegidas.includes("ahorro") ? "bolsillo" : undefined),
    entrepierna: one(params.entrepierna) || undefined,
    bici: one(params.bici) || undefined,
    stack: one(params.stack) || undefined,
    reach: one(params.reach) || undefined,
    terreno: one(params.terreno) || undefined,
    terreno2: one(params.terreno2) || undefined,
    mibici: one(params.mibici) || undefined,
    mipeso: one(params.mipeso) || undefined,
    migrupo: one(params.migrupo) || undefined,
    mielec: one(params.mielec) || undefined,
    imprescindibles: list(params.imprescindibles),
    grupo: list(params.grupo),
    platos: one(params.platos) || undefined,
    descartar: list(params.descartar),
    km: one(params.km) || undefined,
    cuestas: one(params.cuestas) || undefined,
    guardar: one(params.guardar) || undefined,
    salida: one(params.salida) || undefined,
  });
  if (!parsed.success) return null;
  // Listas vacías fuera: sin filtro es lo mismo que no decir nada
  const out: Answers = { ...parsed.data };
  for (const k of ["imprescindibles", "grupo", "descartar"] as const) if (!out[k]?.length) delete out[k];
  return out;
}

export function answersToSearch(a: Answers): string {
  const p = new URLSearchParams({
    uso: a.uso,
    electrica: a.electrica,
    presupuesto: String(a.presupuesto),
    altura: String(a.altura),
    nivel: a.nivel,
  });
  if (a.prioridades.length) p.set("prioridades", a.prioridades.join(","));
  if (a.entrepierna) p.set("entrepierna", String(a.entrepierna));
  for (const k of ["manda", "bici", "stack", "reach", "terreno", "terreno2", "mibici", "mipeso", "migrupo", "mielec", "km", "cuestas", "guardar", "salida", "platos"] as const) if (a[k]) p.set(k, String(a[k]));
  for (const k of ["imprescindibles", "grupo", "descartar"] as const) if (a[k]?.length) p.set(k, a[k]!.join(","));
  return p.toString();
}

/** Prioridades que tienen sentido para estas respuestas (autonomía solo con eléctricas, etc.) */
export function availablePriorities(uso: UseKey, electrica: ElectricKey): PriorityKey[] {
  return (Object.keys(PRIORITIES) as PriorityKey[]).filter((k) => {
    const p = PRIORITIES[k] as { onlyElectric?: boolean; onlyUses?: readonly string[] };
    if (p.onlyElectric && electrica === "no") return false;
    if (p.onlyUses && !p.onlyUses.includes(uso)) return false;
    return true;
  });
}
