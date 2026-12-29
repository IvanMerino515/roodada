// «Cuál elegir» (idea de Edgar, 22-12-2026): al final de cada comparador, para quién es cada producto y cuál tiene la mejor
// relación calidad-precio ENTRE LOS ELEGIDOS. Sale de las filas del comparador: nunca dice nada que la tabla no enseñe.
// Lo que una marca no publica no cuenta ni a favor ni en contra, y se dice. Funciones puras.
import { eurExacto } from "../format";
import { comparar, etiquetaDe, MEDIDAS, tipoDe } from "./comparar";
import { aLaVentaProducto } from "./precio";
import type { Producto } from "./tipos";

type Criterio = {
  /** Etiqueta de la fila del comparador */
  fila: string;
  /** 0: se cuenta en el texto, pero no puntúa */
  peso: number;
  /** Cómo se dice: «más horas con GPS» (cifra) o «mapas» (sí o no) */
  nombre: string;
  /** Solo cifras: unidad del texto y cifra a partir de la cual ya no suma */
  u?: string;
  tope?: number;
  menor?: true;
  /** Sí o no que no es un «Sí» a secas («Sí, multibanda») */
  si?: RegExp;
};

const PESO = (peso: number): Criterio => ({ fila: "Peso", peso, nombre: "menos peso", u: " g", menor: true });
const AGUA: Criterio = { fila: "Resistencia al agua", peso: 1, nombre: "mejor protección contra el agua", tope: 7 };
// Los topes de las luces son los de la guía (recomendar.ts): la autonomía publicada suele ser en destello
const BATERIA_LUZ: Criterio = { fila: "Autonomía", peso: 2, nombre: "más autonomía máxima", u: " h", tope: 24 };

const CARGA: Criterio = { fila: "Tiempo de carga", peso: 0.5, nombre: "menos tiempo de carga", u: " h", menor: true };

/**
 * Qué pesa en cada familia. Luces: criterios de Edgar (22-12-2026): lúmenes por lo que cuestan, agua, autonomía, la carga lenta
 * resta un poco y el radar vale muchísimo. GPS y relojes: propuesta de Claude, sin afinar todavía
 */
const CRITERIOS: Record<"delantera" | "trasera" | "ciclocomputador" | "reloj", Criterio[]> = {
  delantera: [
    { fila: "Lúmenes máximos", peso: 3, nombre: "más luz", tope: 1500 }, BATERIA_LUZ, AGUA, CARGA,
    { fila: "Alcance del haz", peso: 0, nombre: "más alcance", u: " m" }, PESO(0),
  ],
  trasera: [
    { fila: "Lúmenes máximos", peso: 3, nombre: "más luz", tope: 150 }, BATERIA_LUZ, AGUA, CARGA,
    { fila: "Radar", peso: 10, nombre: "radar que avisa de los coches" },
    { fila: "Detecta coches a", peso: 0, nombre: "un radar que detecta de más lejos", u: " m" },
    { fila: "Luz de freno", peso: 0, nombre: "luz de freno" },
    { fila: "Se ve de día a", peso: 0, nombre: "que se ve de más lejos de día", u: " km" }, PESO(0),
  ],
  ciclocomputador: [
    { fila: "Mapas", peso: 2, nombre: "mapas" },
    { fila: "Autonomía", peso: 2, nombre: "más autonomía", u: " h", tope: 40 },
    { fila: "Tamaño", peso: 1.5, nombre: "pantalla más grande", u: "″" },
    { fila: "Giro a giro", peso: 1, nombre: "indicaciones giro a giro" },
    { fila: "Recalcula la ruta", peso: 1, nombre: "recálculo de la ruta" },
    { fila: "Perfil de altura de la ruta", peso: 1, nombre: "perfil de altura de la ruta" },
    { fila: "Asistente de subidas", peso: 1, nombre: "asistente de subidas" },
    { fila: "GPS multibanda", peso: 1, nombre: "GPS multibanda" },
    { fila: "Entrenos estructurados", peso: 1, nombre: "entrenos estructurados" },
    { fila: "Avisa del radar", peso: 1, nombre: "aviso del radar" },
    { fila: "Táctil", peso: 0.5, nombre: "pantalla táctil" },
    { fila: "Memoria", peso: 0.5, nombre: "más memoria", u: " GB" }, { ...AGUA, peso: 0.5 }, PESO(0.5),
  ],
  reloj: [
    { fila: "Mapas", peso: 2, nombre: "mapas" },
    { fila: "Con GPS", peso: 2, nombre: "más horas con GPS", u: " h", tope: 60 },
    { fila: "Modo reloj", peso: 1.5, nombre: "más días sin cargarlo", tope: 720 },
    { fila: "GPS", peso: 1, nombre: "GPS multibanda", si: /multibanda/ },
    { fila: "ATM", peso: 1, nombre: "más resistencia al agua", u: " ATM", tope: 10 },
    { fila: "Carga de entrenamiento", peso: 1, nombre: "carga de entrenamiento" },
    { fila: "Pago sin contacto", peso: 1, nombre: "pago sin contacto" },
    { fila: "Música en el reloj", peso: 1, nombre: "música en el reloj" }, PESO(1),
    { fila: "Asistente de subidas", peso: 0.5, nombre: "asistente de subidas" },
    { fila: "Perfil de altura de la ruta", peso: 0.5, nombre: "perfil de altura de la ruta" },
    { fila: "ECG", peso: 0.5, nombre: "electrocardiograma" },
    { fila: "Llamadas", peso: 0.5, nombre: "llamadas" },
    { fila: "Linterna", peso: 0.5, nombre: "linterna" },
    { fila: "Tamaño", peso: 0.5, nombre: "pantalla más grande", u: "″" },
    { fila: "Memoria", peso: 0.25, nombre: "más memoria", u: " GB" },
  ],
};

/** Cuánto pesa el precio: costar el doble pide ser un 27 % mejor (2^0,35) */
const EXPONENTE_PRECIO = 0.35;
/** Por debajo de esta ventaja no se nombra ganador */
const MARGEN = 0.03;
/** Parte de lo que importa que tiene que estar publicada para poder ganar */
const MINIMO_DATOS = 0.6;

export type Eleccion = { lema: string; texto: string; gana: boolean };
/** f: puntos de 0 a 1 (con tope); x: la cifra tal cual, para decir quién gana aunque los dos pasen del tope */
type Dato = { f: number | null; x: number | null; texto: string };

const juntar = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} y ${xs.at(-1)}`);
const mayus = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** «el doble», «un 33 % más», «unas 10 veces menos»: para comparar lúmenes como lo diría una persona */
export function relacion(a: number, b: number): string {
  const r = Math.max(a, b) / Math.min(a, b);
  const mas = a > b;
  if (r < 1.05) return "casi lo mismo";
  if (r < 1.9) return mas ? `un ${Math.round((r - 1) * 100)} % más` : `un ${Math.round((1 - 1 / r) * 100)} % menos`;
  if (r >= 2.5) return `unas ${Math.round(r)} veces ${mas ? "más" : "menos"}`;
  const [corto, justo, largo] = mas ? ["casi el doble", "el doble", "más del doble"] : ["poco más de la mitad", "la mitad", "menos de la mitad"];
  return r < 1.97 ? corto : r > 2.03 ? largo : justo;
}

/** Una caja por producto, en el mismo orden. null con menos de dos productos */
export function cualElegir(ps: Producto[]): Eleccion[] | null {
  // Rodillos: sin «Cuál elegir» hasta que Edgar decida qué pesa
  if (ps.length < 2 || ps[0].familia === "rodillo") return null;
  const luz = ps[0].familia.startsWith("luz-");
  const criterios = CRITERIOS[ps[0].familia === "reloj" || ps[0].familia === "ciclocomputador" ? ps[0].familia : ps[0].specs.position === "delantera" ? "delantera" : "trasera"];
  const filas = comparar(ps).flatMap((g) => g.filas);
  const el = luz ? "La" : "El";
  const o = luz ? "a" : "o";

  // Qué productos compiten: a la venta, con un precio que se pueda comparar y del tipo más repetido (con GPS, a batería…)
  const precio = ps.map((p) => (aLaVentaProducto(p) ? MEDIDAS.Precio(p) : null));
  const tipos = ps.map(tipoDe);
  const cuantos = (t: string) => tipos.filter((x, i) => x === t && precio[i] !== null).length;
  const tipo = [...new Set(tipos)].sort((a, b) => cuantos(b) - cuantos(a))[0];
  const compite = ps.map((_, i) => tipos[i] === tipo && precio[i] !== null);
  const ix = ps.map((_, i) => i).filter((i) => compite[i]);

  // Cada criterio de 0 a 1, respecto al mejor de los que compiten; null = la marca no lo publica
  const datos = criterios.map((c): Dato[] => {
    if (c.fila === "Radar") return ps.map((p) => ({ f: p.specs.radar === true ? 1 : 0, x: p.specs.radar === true ? 1 : 0, texto: "" }));
    const celdas = filas.find((f) => f.label === c.fila || f.label.startsWith(`${c.fila} (`))?.celdas;
    if (!celdas) return ps.map(() => ({ f: null, x: null, texto: "" }));
    const medida = MEDIDAS[c.fila];
    if (!medida) return celdas.map(({ valor }) => { const f = valor === null ? null : (c.si ?? /^Sí/).test(valor) ? 1 : 0; return { f, x: f, texto: "" }; });
    const v = ps.map((p, i) => (celdas[i].valor === null ? null : medida(p)));
    const max = Math.max(...ix.map((i) => v[i] ?? 0));
    const min = Math.min(...ix.map((i) => v[i] ?? Infinity));
    const techo = Math.min(c.tope ?? Infinity, max);
    return v.map((x, i) => ({
      f: x === null || !max ? null : Math.min(1, c.menor ? min / x : x / techo),
      x: x !== null && c.menor ? -x : x,
      texto: x === null || c.nombre === "más luz" ? "" : c.u ? x.toLocaleString("es-ES", { useGrouping: "always", maximumFractionDigits: 2 }) + c.u : celdas[i].valor!.replace(/^Hasta /, "").replace(/ [·(].*$/, ""),
    }));
  });
  const util = criterios.map((_, k) => ix.some((i) => datos[k][i].f !== null));
  const total = criterios.reduce((s, c, k) => s + (util[k] ? c.peso : 0), 0);
  // Sin dato, la media de los demás: ni suma ni resta
  const calidad = ps.map((_, i) => criterios.reduce((s, c, k) => {
    if (!util[k]) return s;
    const con = ix.map((j) => datos[k][j].f).filter((f): f is number => f !== null);
    return s + c.peso * (datos[k][i].f ?? con.reduce((a, b) => a + b, 0) / con.length);
  }, 0) / (total || 1));
  const publicado = ps.map((_, i) => criterios.reduce((s, c, k) => s + (util[k] && datos[k][i].f !== null ? c.peso : 0), 0) / (total || 1));
  const valor = ps.map((_, i) => (compite[i] && publicado[i] >= MINIMO_DATOS ? calidad[i] / precio[i]! ** EXPONENTE_PRECIO : 0));
  const orden = ix.filter((i) => valor[i] > 0).sort((a, b) => valor[b] - valor[a]);

  const [uno, dos] = orden;
  const hayVeredicto = orden.length > 1;
  const parejos = hayVeredicto && valor[dos] > valor[uno] * (1 - MARGEN);
  // Si empatan a precio, ninguno es «el más caro» ni «el más barato»
  const unico = (x: number) => (ix.filter((i) => precio[i] === x).length === 1 ? x : null);
  const masCaro = unico(Math.max(...ix.map((i) => precio[i]!)));
  const masBarato = unico(Math.min(...ix.map((i) => precio[i]!)));
  const masCompleto = Math.max(...orden.map((i) => calidad[i]));

  /** En qué gana `i` a `j`: lo que más pesa primero */
  const ventajas = (i: number, j: number, conCifraDelOtro: boolean) => criterios
    .map((c, k) => ({ c, a: datos[k][i], b: datos[k][j] }))
    .filter(({ a, b }) => a.x !== null && b.x !== null && a.x - b.x > 0.04 * Math.abs(b.x))
    .sort((x, y) => y.c.peso * (y.a.f! - y.b.f!) - x.c.peso * (x.a.f! - x.b.f!))
    .slice(0, 4)
    .map(({ c, a, b }) => c.nombre + (a.texto ? ` (${a.texto}${conCifraDelOtro ? ` frente a ${b.texto}` : ""})` : ""));
  const soloConsta = (i: number, j: number) => criterios.filter((_, k) => datos[k][i].x === 1 && !datos[k][i].texto && datos[k][j].x === null).map((c) => c.nombre).slice(0, 3);
  const euros = (i: number, j: number) => {
    const d = precio[i]! - precio[j]!;
    return d === 0 ? "Cuesta lo mismo" : `Cuesta ${eurExacto(Math.abs(d))} ${d > 0 ? "más" : "menos"}`;
  };
  const nombre = (i: number) => (ps.filter((p) => p.nombre === ps[i].nombre).length > 1 ? `${ps[i].marca} ${ps[i].nombre}` : ps[i].nombre);

  const LM = criterios.findIndex((c) => c.nombre === "más luz");
  /** «Da 1.600 lm: el doble que la R1-800 y un 33 % más que la VS1200S.» */
  const lumenes = (i: number) => {
    const x = LM < 0 ? null : datos[LM][i].x;
    const otras = x === null ? [] : ix.filter((j) => j !== i && datos[LM][j].x !== null);
    return otras.length ? ` Da ${x!.toLocaleString("es-ES", { useGrouping: "always" })} lm: ${juntar(otras.map((j) => `${relacion(x!, datos[LM][j].x!)} que la ${nombre(j)}`))}.` : "";
  };

  return ps.map((p, i): Eleccion => {
    const fuera = (lema: string, texto: string) => ({ lema, texto, gana: false });
    if (!compite[i]) {
      if (p.enStock === false) return fuera("Ahora sin stock", "No entra en la recomendación hasta que se pueda comprar.");
      if (precio[i] === null) return fuera("Sin precio comparable", "Sin un precio que se pueda comparar no podemos decir si compensa.");
      return fuera("De otro tipo", luz ? "No se alimenta igual que las demás: elige la que valga para tu bici." : (/sin gps/i.test(etiquetaDe(p) ?? "") ? "No lleva GPS como los demás: es otro tipo de aparato, más sencillo." : "Lleva GPS y los demás no: es otro tipo de aparato."));
    }
    if (ix.length < 2) return fuera("Sin rival", `Es ${luz ? "la única" : "el único"} de su tipo que se puede comprar ahora: añade ${luz ? "otra" : "otro"} para comparar.`);
    if (!hayVeredicto) return fuera("Faltan datos", "Las marcas publican demasiado poco para decir cuál compensa más.");
    if (publicado[i] < MINIMO_DATOS) return fuera("Faltan datos", `${p.marca} publica poco de lo que más importa: no podemos decir si compensa.`);

    const rival = i === uno ? dos : uno;
    const gana = i === uno && !parejos;
    const extremo = calidad[i] === masCompleto && calidad[i] > calidad[rival] ? `más complet${o}` : precio[i] === masCaro ? `más car${o}` : precio[i] === masBarato ? `más barat${o}` : null;
    const lema = gana ? "Mejor calidad-precio" : parejos && (i === uno || i === dos) ? `Muy parej${o}s en calidad-precio` : extremo ? `${el} ${extremo}` : "Otra opción";
    const v = ventajas(i, rival, true);
    const consta = soloConsta(i, rival);
    const dinero = `${euros(i, rival)} que ${luz ? "la" : "el"} ${nombre(rival)}`;
    const motivo = gana
      ? v.length ? `${precio[i]! > precio[rival]! ? "Pero" : "Y"} le gana en ${juntar(v)}.` : "Se queda cerca en lo demás, y por eso compensa."
      : v.length ? `Elígel${o} si para ti es importante: ${juntar(v)}.` : "No le gana en ninguno de los datos que más pesan.";
    return { lema, gana, texto: `${dinero}.${lumenes(i)} ${motivo}${consta.length ? ` ${mayus(juntar(consta))}: ${p.marca} lo confirma; ${ps[rival].marca} no lo publica.` : ""}` };
  });
}
