// Resistencia al agua de las luces (CONTRATO_CAMPOS.md, 9-12-2026): «IP67 · Protección media-alta» y un ⓘ con el nivel y lo que
// significa el 2.º dígito (agua). El 1.er dígito (polvo) NO se explica aquí: va en la descripción. Solo valores tipo «IP67» o
// «IPX7»; cualquier otro texto de la marca («resistente a lluvia»…) se enseña tal cual y sin ⓘ. Funciones puras.

type Nivel = "baja" | "media" | "media-alta" | "alta";

const NIVEL: Nivel[] = ["baja", "baja", "baja", "baja", "media", "media", "media-alta", "media-alta", "alta", "alta"];

/** Qué aguanta cada nivel (tabla del contrato) */
const QUE_AGUANTA: Record<Nivel, string> = {
  baja: "nada, gotas o lluvia ligera",
  media: "salpicaduras y chorros suaves",
  "media-alta": "chorros potentes o inmersión breve",
  alta: "inmersión continua o chorros a presión",
};

/** 2.º dígito: qué dice la norma (IEC 60529) y qué significa en la práctica */
const AGUA: string[][] = [
  ["sin protección contra el agua", "No está pensada para usarla con lluvia."],
  ["resiste gotas que caen en vertical", "No está pensada para usarla con lluvia."],
  ["resiste gotas con la luz inclinada hasta 15°", "Aguanta lluvia muy ligera; no está pensada para lluvia fuerte."],
  ["resiste lluvia en forma de spray", "Aguanta lluvia ligera; no está pensada para lluvia fuerte."],
  ["resiste salpicaduras de agua desde cualquier dirección", "Aguanta lluvia ligera y barro salpicado; no está pensada para lluvia fuerte sostenida ni para sumergirla."],
  ["resiste chorros de agua a baja presión", "Aguanta lluvia y salpicaduras; no está pensada para sumergirla."],
  ["aguanta chorros de agua potentes", "Resiste lluvia fuerte y se puede limpiar con manguera; no está pensada para sumergirla."],
  ["aguanta una inmersión temporal (hasta 1 m durante 30 min)", "Resiste lluvia fuerte y una inmersión breve."],
  ["aguanta una inmersión continua (la profundidad la fija la marca)", "Resiste lluvia fuerte e inmersión según indique la marca."],
  ["aguanta chorros de agua a alta presión y temperatura", "Resiste lluvia fuerte y limpieza a presión."],
];

const leer = (v: unknown) => {
  if (typeof v !== "string") return null;
  const m = /^IP([0-6X])([0-9])$/i.exec(v.trim());
  return m ? { codigo: `IP${m[1].toUpperCase()}${m[2]}`, agua: Number(m[2]) } : null;
};

/** «IP67» → «IP67 · Protección media-alta»; si no es un código IP, el texto tal cual */
export function valorIP(v: string): string {
  const ip = leer(v);
  return ip ? `${ip.codigo} · Protección ${NIVEL[ip.agua]}` : v;
}

/** Texto del ⓘ: nivel, qué aguanta y qué dice el 2.º dígito; `undefined` si no es un código IP */
export function explicacionIP(v: unknown): string | undefined {
  const ip = leer(v);
  if (!ip) return undefined;
  const nivel = NIVEL[ip.agua];
  const [norma, practica] = AGUA[ip.agua];
  return `Protección ${nivel}: ${QUE_AGUANTA[nivel]}. Segundo número (${ip.agua}): ${norma}. ${practica}`;
}
