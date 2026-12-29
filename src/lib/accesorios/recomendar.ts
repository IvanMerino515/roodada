// Recomendador de accesorios. Reglas de Edgar del 22-12-2026 (docs/ACCESORIOS_FRONT.md, «Guía de accesorios»): preguntas según el
// Roodador y resultado en tres: el completo, el equilibrado (deja sitio para otro producto) y el listo (cumple el 80 % por menos).
// Funciones puras: sin base de datos. Solo puntúa con datos de la ficha oficial; una cifra que la marca no publica cuenta como la
// media de los demás.
import { eurExacto } from "../format";
import { LEVELS, type LevelKey } from "../recommender/questions";
import { esColor, horasGps, sub } from "./ficha";
import type { Accesorio, TipoAcc } from "./tipos";

export type Pide = "velocidad" | "cadencia" | "rutas";
export type Pantalla = "compacta" | "grande" | "igual";
export type Donde = "ciudad" | "carretera" | "caminos" | "dia";
export type Rato = "corto" | "medio" | "largo";
export type Llevas = "garmin" | "wahoo" | "hammerhead" | "bryton" | "igpsport" | "coospo" | "magene" | "sigma" | "otro" | "movil" | "nada";
/** Rodillos: para qué, qué cambio y qué eje lleva su bici, y si tiene un casete para dejarlo puesto */
export type Uso = "apps" | "casa" | "equilibrio";
export type Cambio = "8" | "9" | "10" | "11" | "shimano-12" | "sram-12" | "sram-13" | "campagnolo" | "nose";
export type Eje = "qr" | "12x142" | "12x148" | "nose";
export type Casete = "si" | "no";
/** De dónde saca la energía la luz (misma palabra que specs.alimentacion) */
export type Energia = "bateria" | "e-bike" | "dinamo";

export type RespuestasAcc = {
  tipos: TipoAcc[];
  roodador?: LevelKey;
  pide?: Pide;
  pantalla?: Pantalla;
  donde?: Donde;
  rato?: Rato;
  energia?: Energia;
  llevas?: Llevas;
  /** Cuánto duran sus salidas (radar: va encendido todo el rato) */
  salidas?: Rato;
  uso?: Uso;
  cambio?: Cambio;
  eje?: Eje;
  casete?: Casete;
  presupuesto?: number | null; // € (null = sin límite)
};

type Textos<K extends string> = Record<K, { label: string; hint?: string }>;
export const ROODADORES: Textos<LevelKey> = LEVELS;
export const PIDE: Textos<Pide> = {
  velocidad: { label: "Velocidad y kilómetros", hint: "Lo básico: cuánto llevas y a qué velocidad vas." },
  cadencia: { label: "También cadencia o pulso", hint: "Tiene que admitir sensores. El sensor puede venderse aparte." },
  rutas: { label: "Que me guíe por rutas", hint: "Con mapas e indicaciones giro a giro." },
};
export const PANTALLAS: Textos<Pantalla> = {
  compacta: { label: "Compacta", hint: "Hasta 2,6 pulgadas: abulta y pesa menos." },
  grande: { label: "Grande", hint: "Desde 3 pulgadas: mapas y datos se leen mejor." },
  igual: { label: "Me da igual" },
};
export const DONDES: Textos<Donde> = {
  ciudad: { label: "Ciudad, con farolas", hint: "Lo importante es que te vean." },
  carretera: { label: "Carretera sin farolas", hint: "Que se te vea de lejos y que alumbre el camino." },
  caminos: { label: "Caminos o monte de noche", hint: "Mucha luz y que aguante agua y barro." },
  dia: { label: "Solo de día, para que me vean", hint: "Cuenta el destello diurno, no alumbrar." },
};
export const RATOS: Textos<Rato> = { corto: { label: "Menos de 1 hora" }, medio: { label: "De 1 a 3 horas" }, largo: { label: "Más de 3 horas" } };
export const SALIDAS: Textos<Rato> = { corto: { label: "Hasta 3 horas" }, medio: { label: "De 3 a 6 horas" }, largo: { label: "Más de 6 horas" } };
export const ENERGIAS: Textos<Energia> = {
  bateria: { label: "De su propia batería", hint: "Vale para cualquier bici. Se quita y se carga en casa." },
  "e-bike": { label: "De la batería de mi bici eléctrica", hint: "Va conectada a la e-bike: no hay que cargarla aparte." },
  dinamo: { label: "De la dinamo de mi bici", hint: "Solo si tu rueda lleva un buje con dinamo." },
};
export const LLEVAS: Record<Llevas, string> = {
  garmin: "Garmin", wahoo: "Wahoo", hammerhead: "Hammerhead", bryton: "Bryton", igpsport: "iGPSport", coospo: "Coospo", magene: "Magene", sigma: "Sigma",
  otro: "Otra marca", movil: "Solo el móvil", nada: "Nada todavía",
};
export const USOS: Textos<Uso> = {
  apps: { label: "Entrenar con apps como Zwift", hint: "Interactivo: si en la pantalla hay una cuesta, el rodillo se endurece solo." },
  casa: { label: "Rodar en casa, sin apps", hint: "Sencillo: la resistencia no la mueve ninguna app." },
  equilibrio: { label: "Calentar y mejorar el pedaleo", hint: "Rulos: la bici va suelta encima y tienes que mantener el equilibrio." },
};
export const CAMBIOS: Textos<Cambio> = {
  "8": { label: "Shimano o SRAM de 8 velocidades" }, "9": { label: "Shimano o SRAM de 9 velocidades" }, "10": { label: "Shimano o SRAM de 10 velocidades" },
  "11": { label: "Shimano o SRAM de 11 velocidades" }, "shimano-12": { label: "Shimano de 12 velocidades" }, "sram-12": { label: "SRAM de 12 velocidades" },
  "sram-13": { label: "SRAM de 13 velocidades" }, campagnolo: { label: "Campagnolo", hint: "De 9 a 12 velocidades." }, nose: { label: "No lo sé" },
};
export const EJES: Textos<Eje> = {
  qr: { label: "Cierre rápido", hint: "Una palanca fina. Lo normal con frenos de llanta y en bicis de hace años." },
  "12x142": { label: "Eje pasante de 142 mm", hint: "Un eje grueso que se atornilla. Lo normal en carretera y gravel con frenos de disco." },
  "12x148": { label: "Eje pasante de 148 mm (Boost)", hint: "Lo normal en las bicis de montaña modernas." },
  nose: { label: "No lo sé" },
};
export const CASETES: Textos<Casete> = {
  si: { label: "Sí, tengo uno", hint: "Se queda puesto en el rodillo. Tiene que ser como el de tu bici." },
  no: { label: "No, o no lo sé", hint: "Buscamos primero los que ya traen uno que te vale o que no lo necesitan." },
};
export const TIPOS: Record<TipoAcc, { label: string; hint: string }> = {
  gps: { label: "Ciclocomputador", hint: "GPS para el manillar: datos, rutas y navegación." },
  delantera: { label: "Luz delantera", hint: "Para ver el camino y que te vean de frente." },
  trasera: { label: "Luz trasera", hint: "Para que te vean por detrás. Sin radar." },
  radar: { label: "Luz trasera con radar", hint: "Además de alumbrar, avisa de los coches que vienen por detrás." },
  rodillo: { label: "Rodillo", hint: "Para entrenar en casa con tu bici. Se busca solo." },
};

/** Marcar o desmarcar un tipo. La trasera con y sin radar se excluyen: solo se lleva una. El rodillo va solo: no comparte uso ni presupuesto con lo demás */
export function alternar(tipos: TipoAcc[], t: TipoAcc): TipoAcc[] {
  if (tipos.includes(t)) return tipos.filter((x) => x !== t);
  if (t === "rodillo" || tipos.includes("rodillo")) return [t];
  const otra = t === "radar" ? "trasera" : t === "trasera" ? "radar" : null;
  const nuevos = [...tipos.filter((x) => x !== otra), t];
  return (Object.keys(TIPOS) as TipoAcc[]).filter((x) => nuevos.includes(x)); // siempre en el mismo orden
}

const experimentado = (r: RespuestasAcc) => r.roodador === "avanzado" || r.roodador === "experto";
const luzNormal = (tipos: TipoAcc[]) => tipos.includes("delantera") || tipos.includes("trasera");

export type Paso = "tipos" | "roodador" | "pide" | "pantalla" | "donde" | "rato" | "energia" | "llevas" | "salidas" | "uso" | "cambio" | "eje" | "casete" | "presupuesto";

/** Pocas preguntas y solo las que cambian el resultado. Avanzado y experto quieren mapas: no se les pregunta (Edgar, 22-12) */
export function pasos(r: RespuestasAcc): Paso[] {
  const [gps, radar, luz] = [r.tipos.includes("gps"), r.tipos.includes("radar"), luzNormal(r.tipos)];
  const p: Paso[] = ["tipos", "roodador"];
  if (r.tipos.includes("rodillo")) {
    p.push("uso");
    // Los rulos valen para cualquier bici. El casete solo se pregunta con apps: sin ellas casi todos son de rueda y no lo usan
    if (r.uso && r.uso !== "equilibrio") p.push("cambio", "eje");
    if (r.uso === "apps") p.push("casete");
  }
  if (gps) { if (!experimentado(r)) p.push("pide"); p.push("pantalla"); }
  if (luz) p.push("donde", "energia");
  // Al novato se le suponen salidas cortas. Con GPS o radar ya hay bastantes preguntas
  if (luz && !gps && !radar && r.roodador !== "novato") p.push("rato");
  if (radar) { if (!gps) p.push("llevas"); p.push("salidas"); }
  p.push("presupuesto");
  return p;
}

// ── Datos de la ficha ──
type S = Record<string, unknown>;
const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const coma = (v: unknown) => String(v).replace(".", ",");
const maxObj = (v: unknown): number | null => {
  if (typeof v === "number") return v;
  if (!v || typeof v !== "object") return null;
  const xs = Object.values(v as S).map(n).filter((x): x is number => x !== null);
  return xs.length ? Math.max(...xs) : null;
};
const pulgadas = (s: S) => n(s.screen_size_in ?? sub(s.screen, "size_in"));
const conSensor = (s: S, k: string) => Array.isArray(s.sensors_supported) && s.sensors_supported.includes(k);
/** Las que solo dicen `ebike` también van conectadas a la bici. Pilas y batería externa cuentan como batería */
export const energiaDe = (s: S): Energia =>
  s.alimentacion === "dinamo" ? "dinamo" : s.alimentacion === "e-bike" || ((s.ebike === true || s.ebike_powered === true) && !s.alimentacion) ? "e-bike" : "bateria";

// Modos de luz (specs.modes_table). Lo que alumbra es la luz fija: el máximo publicado de lúmenes y horas suele ser el del destello
export type Modo = { modo: string; lm: number | null; horas: number | null };
const DESTELLO = /destello|puls|parpade|estrobo|sos\b|baliza|respira|aviso|alerta|disco|rotaci|barrido|c[ií]rculo|de lado|de atr|de delante|^r[aá]pido|^lento|frenada/i;
const DIURNO = /diurn|\bdrl\b/i;
/** Lo justo de la tabla para el navegador: «0-100» lm es 100, y con radar valen las horas con el radar encendido */
export function recortarModos(v: unknown): Modo[] {
  if (!Array.isArray(v)) return [];
  return v.flatMap((m: S) => {
    if (typeof m?.modo !== "string" || /solo radar/i.test(m.modo)) return [];
    const cifras = typeof m.lm === "string" ? (m.lm.match(/\d+(\.\d+)?/g) ?? []).map(Number) : [];
    const radar = /([\d,]+) h con el radar activado/.exec(String(m.horas_texto ?? ""));
    return [{ modo: m.modo, lm: n(m.lm) ?? (cifras.length ? Math.max(...cifras) : null), horas: radar ? Number(radar[1].replace(",", ".")) : n(m.horas) }];
  });
}
const modos = (a: Accesorio) => (Array.isArray(a.specs.modes_table) ? (a.specs.modes_table as Modo[]) : []);
const fijos = (a: Accesorio) => modos(a).filter((m) => !DESTELLO.test(m.modo) && !/^(luz diurna|drl)/i.test(m.modo));
const maxLm = (ms: Modo[]) => maxObj(ms.map((m) => m.lm));
/** Horas del modo que más dura con esa luz o más. null = la marca no da lúmenes y horas por modo */
const horasCon = (ms: Modo[], min: number) => {
  const xs = ms.filter((m) => m.lm !== null && m.horas !== null);
  return xs.length ? Math.max(0, ...xs.filter((m) => m.lm! >= min).map((m) => m.horas!)) : null;
};
const lumenes = (a: Accesorio) => n(a.specs.lumens_max);
const lumenesFijos = (a: Accesorio) => maxLm(fijos(a)) ?? lumenes(a);

// Tramos de lúmenes de Edgar (CONTRATO_CAMPOS.md): `util`, para contar las horas; `min`, sin eso no se recomienda; `tope`, más ya no suma
const LUZ: Record<"delantera" | "trasera", Record<Donde, { util: number; min: number; tope: number }>> = {
  delantera: { ciudad: { util: 100, min: 0, tope: 400 }, carretera: { util: 400, min: 400, tope: 800 }, caminos: { util: 800, min: 800, tope: 1500 }, dia: { util: 100, min: 0, tope: 800 } },
  trasera: { ciudad: { util: 30, min: 0, tope: 80 }, carretera: { util: 30, min: 0, tope: 150 }, caminos: { util: 30, min: 0, tope: 80 }, dia: { util: 80, min: 0, tope: 150 } },
};
const HORAS_LUZ: Record<Rato, number> = { corto: 1, medio: 3, largo: 5 };
const HORAS_RADAR: Record<Rato, number> = { corto: 3, medio: 6, largo: 9 };
const donde = (r: RespuestasAcc): Donde => r.donde ?? (r.roodador === "novato" || r.roodador === "curioso" ? "ciudad" : "carretera");
const horasPedidas = (tipo: TipoAcc, r: RespuestasAcc) =>
  tipo === "radar" ? HORAS_RADAR[r.salidas ?? "corto"] : r.salidas && tipo === "trasera" ? HORAS_RADAR[r.salidas] : HORAS_LUZ[r.rato ?? (r.roodador === "novato" ? "corto" : "medio")];
/** Horas con luz útil para lo que ha respondido */
function horasUtiles(a: Accesorio, r: RespuestasAcc) {
  if (a.tipo === "radar") return horasCon(modos(a), 20) ?? maxObj(modos(a).map((m) => m.horas));
  const t = a.tipo === "trasera" ? "trasera" : "delantera";
  const d = donde(r);
  return horasCon(t === "delantera" && d !== "dia" ? fijos(a) : modos(a), LUZ[t][d].util);
}
const luzPara = (a: Accesorio, r: RespuestasAcc) => (a.tipo === "delantera" && donde(r) !== "dia" ? lumenesFijos(a) : lumenes(a));

/** Agua, por el segundo número del IP. Lo de Bryton («1 m, 30 min») es como un IPX7 sin certificar */
const agua = (v: unknown) => {
  if (typeof v !== "string") return null;
  const m = /^IP[0-6X](\d)$/i.exec(v.trim());
  if (m) return Number(m[1]) >= 6 ? 1 : Number(m[1]) >= 4 ? 0.5 : 0;
  return /lluvia/i.test(v) ? 0.25 : /1 m\b/.test(v) ? 1 : null;
};

// ── Rodillos (29-12-2026) ──
const directo = (s: S) => s.trainer_type === "directo";
const incluye = (v: unknown, ...ks: string[]) => Array.isArray(v) && (v.includes("cualquiera") || ks.some((k) => v.includes(k)));
/** ¿Sirve para el cambio de su bici? «8» a «11»: Shimano y SRAM comparten núcleo en todos los que tenemos */
const valeCambio = (s: S, c: Cambio | undefined) =>
  !c || c === "nose" || (c === "campagnolo" ? ["9", "10", "11", "12"].every((v) => incluye(s.drivetrains, `campagnolo-${v}`)) : incluye(s.drivetrains, c.includes("-") ? c : `shimano-${c}`));
const valeEje = (s: S, e: Eje | undefined) => !e || e === "nose" || incluye(s.axles, ...(e === "qr" ? ["qr_130", "qr_135"] : [e]));
/** Los casetes SRAM XD y XDR no entran en el núcleo que traen: hace falta otro, aparte. Con Zwift Cog da igual */
const otroNucleo = (s: S, c: Cambio | undefined) => directo(s) && s.comes_with !== "zwift_cog" && (c === "sram-12" || c === "sram-13");
/** Con qué monta la bici sin comprar nada más: 1 = listo, 0 = falta el casete, null = la marca no lo dice */
function caseteListo(s: S, c: Cambio | undefined): number | null {
  if (!directo(s) || s.comes_with === "zwift_cog") return 1;
  if (s.comes_with === "nada" || otroNucleo(s, c)) return 0;
  if (s.comes_with !== "casete") return null;
  if (!c || c === "nose") return 1;
  const v = n(s.cassette_speeds);
  // Los casetes que traen son para Shimano o SRAM; un Campagnolo de 11 usa otro
  return v === null ? null : c !== "campagnolo" && Number(c.split("-").at(-1)) === v ? 1 : 0;
}
const faltaCasete = (s: S, c: Cambio | undefined) => otroNucleo(s, c) ? "tu cambio SRAM puede necesitar otro núcleo, que se vende aparte" : (s.comes_with === "casete" ? `el casete que trae es de ${s.cassette_speeds} velocidades: necesitas otro` : "sin casete: se compra aparte");
const PLEGABLE = (peso: number) => tiene(peso, (s) => s.foldable, "patas o cuerpo plegable");
function necesidadesRodillo(r: RespuestasAcc): Rasgo[] {
  const nivel = r.roodador ?? "curioso";
  const POTENCIA = (peso: number, tope: number) => cifra("la potencia máxima", peso, (a) => n(a.specs.max_power_w), tope, (x) => `frena hasta ${x.toLocaleString("es-ES", { useGrouping: "always" })} W`, (x) => `menos resistencia (${x.toLocaleString("es-ES", { useGrouping: "always" })} W)`);
  const DIRECTO = (peso: number): Rasgo => ({ peso, f: (a) => (directo(a.specs) ? 1 : 0), si: () => "transmisión directa (no gasta neumático)", no: () => "la rueda trasera va apoyada: gasta neumático" });
  const LIGERO = (peso: number, bueno: number): Rasgo => ({ dato: "el peso", peso, f: (a) => (a.peso ? Math.min(1, bueno / a.peso) : null), si: (a) => `pesa ${coma(Math.round(a.peso! / 100) / 10)} kg`, no: (a) => `pesa más (${coma(Math.round(a.peso! / 100) / 10)} kg)` });
  if (r.uso === "equilibrio") return [
    { peso: 1.5, f: (a) => (typeof a.specs.resistance_type === "string" ? (a.specs.resistance_type === "sin_resistencia" ? 0 : 1) : null), si: () => "con resistencia añadida, para apretar más", no: () => "sin resistencia añadida" },
    PLEGABLE(1.5), LIGERO(1, 6000),
  ];
  if (r.uso === "casa") return [
    POTENCIA(2.5, { novato: 500, curioso: 600, avanzado: 900, experto: 1000 }[nivel]), DIRECTO(1), PLEGABLE(1), LIGERO(0.5, 8000),
    { peso: 1.5, f: (a) => caseteListo(a.specs, r.cambio), si: (a) => (directo(a.specs) ? "trae casete" : "no necesita casete"), no: (a) => faltaCasete(a.specs, r.cambio) },
  ];
  const exigente = experimentado(r);
  const xs: Rasgo[] = [
    cifra("la pendiente máxima", 2, (a) => n(a.specs.max_grade_pct), { novato: 12, curioso: 16, avanzado: 20, experto: 25 }[nivel], (x) => `imita cuestas del ${coma(x)} %`, (x) => `imita cuestas menos duras (${coma(x)} %)`),
    {
      dato: "la precisión", peso: exigente ? 3 : 1, f: (a) => { const x = n(a.specs.accuracy_pct); return x === null ? null : x <= 1 ? 1 : x <= 2 ? 0.8 : x <= 2.5 ? 0.6 : 0.2; },
      si: (a) => `mide tus vatios con un ±${coma(a.specs.accuracy_pct)} % de error`, no: (a) => `mide peor tus vatios (±${coma(a.specs.accuracy_pct)} %)`,
    },
    POTENCIA(1, { novato: 1000, curioso: 1500, avanzado: 2000, experto: 2200 }[nivel]), DIRECTO(1.5), PLEGABLE(0.5),
    { dato: "con qué apps funciona", peso: 1, f: (a) => (Array.isArray(a.specs.apps) ? (a.specs.apps.includes("zwift") ? 1 : 0) : null), si: () => "funciona con Zwift", no: () => "la marca no nombra Zwift entre sus apps" },
    { peso: 0.5, f: (a) => (typeof a.specs.needs_power_outlet === "boolean" ? (a.specs.needs_power_outlet ? 0 : 1) : null), si: () => "funciona sin enchufe", no: () => "hay que enchufarlo" },
  ];
  if (r.casete !== "si" || r.cambio === "sram-12" || r.cambio === "sram-13") xs.push({
    dato: "si trae casete", peso: 2.5, f: (a) => caseteListo(a.specs, r.cambio),
    si: (a) => (!directo(a.specs) ? "no necesita casete" : a.specs.comes_with === "zwift_cog" ? "trae Zwift Cog (no necesita casete)" : r.cambio && r.cambio !== "nose" ? "trae casete para tu cambio" : "trae casete"), no: (a) => faltaCasete(a.specs, r.cambio),
  });
  return xs;
}
/** Lo que hay que saber antes de comprar cada rodillo, según lo respondido */
function avisoRodillo(s: S, r: RespuestasAcc): string | null {
  if (r.uso === "equilibrio") return null;
  const cog = s.comes_with === "zwift_cog";
  const listo = r.casete === "si" ? 1 : caseteListo(s, r.cambio);
  const noSabe = [r.cambio === "nose" && directo(s) && "el cambio", r.eje === "nose" && !incluye(s.axles) && "el eje"].filter(Boolean);
  return [
    listo === 0 ? "Al precio hay que sumarle un casete como el de tu bici." : listo === null ? "La marca no deja claro si trae un casete que te valga: compruébalo antes de comprar." : null,
    cog ? "Trae un solo piñón: las marchas se cambian en la app, no en la bici." : null,
    directo(s) && !cog && r.cambio === "shimano-12" ? "Si tu Shimano de 12 es de montaña, puede necesitar otro núcleo: míralo en la ficha." : null,
    otroNucleo(s, r.cambio) ? "Los casetes SRAM XD y XDR necesitan otro núcleo, que se vende aparte: míralo en la ficha." : null,
    r.uso === "apps" && !Array.isArray(s.apps) ? "La marca no publica con qué apps funciona: pregúntalo antes de comprar." : null,
    noSabe.length ? `Antes de comprar, comprueba en la ficha que admite ${noSabe.join(" y ")} de tu bici.` : null,
  ].filter(Boolean).join(" ") || null;
}

// ── Necesidades ──
/** f: de 0 a 1 (null = no publicado); si: por qué encaja; no: qué pierde; dato: cómo se llama si la marca no lo publica */
type Rasgo = { dato?: string; peso: number; f: (a: Accesorio) => number | null; si: (a: Accesorio) => string; no?: (a: Accesorio) => string };
const cifra = (dato: string, peso: number, v: (a: Accesorio) => number | null, tope: number, si: (x: number) => string, no?: (x: number) => string): Rasgo => ({
  dato, peso, f: (a) => { const x = v(a); return x === null ? null : Math.min(1, x / tope); }, si: (a) => si(v(a)!), no: no && ((a) => no(v(a)!)),
});
/** Sí o no. Si la marca no lo menciona no suma, pero nunca decimos que no lo tiene */
const tiene = (peso: number, v: (s: S) => unknown, texto: string): Rasgo => ({
  peso, f: (a) => (v(a.specs) === true ? 1 : 0), si: () => texto, no: (a) => (v(a.specs) === false ? `sin ${texto}` : `no consta que tenga ${texto}`),
});
const AGUA = (peso: number): Rasgo => ({ peso, f: (a) => agua(a.specs.water_rating), si: (a) => `resistente al agua${/^IP/.test(String(a.specs.water_rating)) ? ` (${a.specs.water_rating})` : ""}`, no: () => "menos protección contra el agua" });

/** Punto de partida de Claude (22-12-2026): Edgar los corrige viendo productos */
function necesidades(tipo: TipoAcc, r: RespuestasAcc): Rasgo[] {
  const horas = horasPedidas(tipo, r);
  if (tipo === "gps") {
    const guia = experimentado(r) || r.pide === "rutas";
    // Solo velocidad y km: lo demás es un extra, y un magnético ya cumple (Edgar, 22-12)
    const basico = !guia && r.pide === "velocidad";
    const extra = basico ? 0.5 : 1;
    const xs: Rasgo[] = [
      cifra("la batería", guia ? 2 : extra, (a) => maxObj(horasGps(a.specs)), guia ? 30 : 20, (x) => `hasta ${coma(x)} h de batería`, (x) => `menos batería (${coma(x)} h)`),
      tiene(extra, (s) => esColor(s), "pantalla en color"),
      tiene(extra, (s) => s.controls_radar, "aviso del radar trasero"),
      cifra("la pantalla", r.pantalla === "grande" ? 3 : guia ? 1 : 0.5, (a) => pulgadas(a.specs), r.pantalla === "compacta" ? 2.3 : 3, (x) => `pantalla de ${coma(x)}″`, (x) => `pantalla más pequeña (${coma(x)}″)`),
    ];
    if (basico) xs.push({ peso: 6, f: () => 1, si: () => "velocidad y kilómetros" });
    if (!guia && r.pide === "cadencia") xs.push({ ...tiene(3, (s) => conSensor(s, "cadencia"), "conexión con sensor de cadencia"), si: (a) => (a.specs.bundle_sensors === true ? "trae sensores en la caja" : "admite sensor de cadencia (se vende aparte)") });
    if (guia) xs.push(tiene(3, (s) => s.maps, "mapas"), tiene(2.5, (s) => s.turn_by_turn, "navegación giro a giro"), tiene(2, (s) => s.rerouting, "recálculo de la ruta si te sales"));
    if (experimentado(r)) xs.push(
      tiene(2, (s) => s.structured_workouts, "entrenos estructurados"), tiene(1.5, (s) => s.controls_trainer, "control del rodillo"),
      tiene(1.5, (s) => conSensor(s, "potencia"), "conexión con potenciómetro"), tiene(2, (s) => s.climb_profile, "asistente de subidas"),
      tiene(1, (s) => s.elevation_graph, "perfil de altura de la ruta"), tiene(0.5, (s) => s.barometric_altimeter, "altímetro barométrico"), tiene(1, (s) => s.multiband, "GPS multibanda"),
    );
    return xs;
  }
  if (tipo === "rodillo") return necesidadesRodillo(r);
  const HORAS = (peso: number, luz: string) => cifra("las horas por modo", peso, (a) => horasUtiles(a, r), horas, (x) => `${coma(x)} h ${luz}`, (x) => `dura menos (${coma(x)} h ${luz})`);
  const DIA = (peso: number) => cifra("a cuánto se ve de día", peso, (a) => n(a.specs.daylight_visible_km), 1.6, (x) => `se ve de día a ${coma(x)} km`);
  const FRENO = (peso: number) => tiene(peso, (s) => s.brake_light, "luz de freno");
  if (tipo === "radar") return [
    cifra("el alcance del radar", 2.5, (a) => n(a.specs.radar_range_m), 190, (x) => `detecta coches a ${x} m`, (x) => `detecta coches más cerca (${x} m)`),
    HORAS(3, "con luz y radar"),
    cifra("los lúmenes", 2, lumenes, 150, (x) => `${x} lúmenes`, (x) => `menos luz (${x} lúmenes)`),
    DIA(1), FRENO(1), AGUA(1), ...(r.roodador === "experto" ? [tiene(0.5, (s) => s.camera, "cámara integrada")] : []),
  ];
  const d = donde(r);
  const L = LUZ[tipo][d];
  const luz: Rasgo = {
    ...cifra("los lúmenes", 3, (a) => luzPara(a, r), L.tope, String, (x) => `menos luz (${x} lúmenes)`),
    // Los lúmenes calculados desde lux son nuestros, no de la marca: se dice
    si: (a) => `${luzPara(a, r)} lúmenes${a.specs.lumens_estimado ? " (estimados)" : tipo === "delantera" && d !== "dia" && fijos(a).length ? " en luz fija" : ""}`,
  };
  const comun = [luz, HORAS(r.energia && r.energia !== "bateria" ? 0 : 3, `con ${L.util} lúmenes o más`), AGUA(d === "caminos" ? 1.5 : 1)];
  if (tipo === "trasera") return [...comun, DIA(d === "ciudad" || d === "caminos" ? 0.5 : 1.5), FRENO(d === "ciudad" ? 1.5 : 1)];
  return d === "dia" ? [...comun, { peso: 2, f: (a) => (modos(a).length ? (modos(a).some((m) => DIURNO.test(m.modo)) ? 1 : 0) : null), si: () => "destello diurno", no: () => "sin modo diurno en su tabla" }] : comun;
}

export type Puntuado = {
  a: Accesorio;
  /** Cuánto cumple de lo que necesita, de 0 a 1. El precio no cuenta aquí */
  cumple: number;
  porque: string[];
  /** Publica menos de 2/3 de lo que importa: solo si no hay otro */
  pocosDatos: boolean;
  fs: (number | null)[];
};

function puntuar(tipo: TipoAcc, lista: Accesorio[], r: RespuestasAcc): Puntuado[] {
  const xs = necesidades(tipo, r).filter((x) => x.peso > 0);
  const total = xs.reduce((s, x) => s + x.peso, 0);
  const tabla = lista.map((a) => xs.map((x) => x.f(a)));
  const media = xs.map((_, k) => { const v = tabla.map((fs) => fs[k]).filter((f): f is number => f !== null); return v.length ? v.reduce((p, q) => p + q, 0) / v.length : 0; });
  return lista.map((a, i) => {
    const fs = tabla[i];
    return {
      a, fs,
      cumple: xs.reduce((s, x, k) => s + x.peso * (fs[k] ?? media[k]), 0) / total,
      pocosDatos: xs.reduce((s, x, k) => s + (fs[k] === null ? 0 : x.peso), 0) < (2 / 3) * total,
      porque: xs.map((x, k) => ({ x, f: fs[k] })).filter(({ f }) => f !== null && f >= 0.6).sort((p, q) => q.x.peso * q.f! - p.x.peso * p.f!).slice(0, 4).map(({ x }) => x.si(a)),
    };
  });
}

/** Qué pierde `b` frente a `a`: lo que más pesa primero */
function pierde(tipo: TipoAcc, a: Puntuado, b: Puntuado, r: RespuestasAcc): string[] {
  const xs = necesidades(tipo, r).filter((x) => x.peso > 0);
  const faltan = xs.filter((x, k) => b.fs[k] === null && a.fs[k] !== null && x.peso >= 2 && x.dato).map((x) => `${b.a.marca} no publica ${x.dato}`);
  return [...xs.map((x, k) => ({ x, d: a.fs[k] === null || b.fs[k] === null ? 0 : x.peso * (a.fs[k]! - b.fs[k]!) }))
    .filter(({ x, d }) => x.no && d / x.peso >= 0.15).sort((p, q) => q.d - p.d).slice(0, 3).map(({ x }) => x.no!(b.a)), ...faltan].slice(0, 3);
}

/** Filtra si deja donde elegir (3 modelos); si no, se queda como estaba y ya se verá en la nota */
const siQuedan = (xs: Accesorio[], f: (a: Accesorio) => boolean) => {
  const ys = xs.filter(f);
  return new Set(ys.map((a) => a.modeloId)).size >= 3 ? ys : xs;
};

/** Los que se pueden recomendar de un tipo con lo respondido hasta ahora. Sin precio no se puede recomendar por presupuesto */
function candidatos(todos: Accesorio[], tipo: TipoAcc, r: RespuestasAcc): Accesorio[] {
  const max = r.presupuesto ? r.presupuesto * 100 : Infinity;
  let xs = todos.filter((a) => a.tipo === tipo && a.precio !== null && a.precio > 0 && a.precio <= max);
  if (tipo === "gps") {
    // El paquete con sensores, solo a quien los pide: a los demás les sube el precio
    if (r.pide !== "cadencia") xs = xs.filter((a) => a.specs.bundle_sensors !== true);
    if (experimentado(r) || r.pide === "rutas") xs = xs.filter((a) => a.specs.maps === true && a.specs.turn_by_turn === true);
    else if (r.pide === "cadencia") xs = xs.filter((a) => conSensor(a.specs, "cadencia"));
    if (r.pantalla === "grande") xs = siQuedan(xs, (a) => (pulgadas(a.specs) ?? 0) >= 3);
    if (r.pantalla === "compacta") xs = siQuedan(xs, (a) => (pulgadas(a.specs) ?? 9) <= 2.6);
    return xs;
  }
  if (tipo === "rodillo") return xs.filter(({ specs: s }) =>
    (!r.uso || (r.uso === "equilibrio" ? s.trainer_type === "rodillo_libre" : s.trainer_type !== "rodillo_libre" && s.smart === (r.uso === "apps"))) && valeCambio(s, r.cambio) && valeEje(s, r.eje));
  if (tipo === "radar") {
    // Sin conexión publicada no consta que avise en ninguna pantalla. El pack de radar + faro ya trae la delantera
    xs = xs.filter((a) => Array.isArray(a.specs.connectivity) && (a.specs.position !== "combo" || !r.tipos.includes("delantera")) && (energiaDe(a.specs) !== "e-bike" || r.energia === "e-bike"));
  } else {
    const min = tipo === "delantera" && r.donde ? LUZ.delantera[r.donde].min : 0;
    xs = xs.filter((a) => {
      const lm = lumenesFijos(a);
      // Las de casco no van en la bici; las de batería externa se venden sin ella. Sin lúmenes publicados no se descarta
      return a.specs.montaje !== "casco" && a.specs.alimentacion !== "externa" && (!r.energia || energiaDe(a.specs) === r.energia) && (lm === null || !!a.specs.lumens_estimado || lm >= min);
    });
  }
  const horas = horasPedidas(tipo, r);
  return r.rato || r.salidas ? siQuedan(xs, (a) => (horasUtiles(a, r) ?? horas) >= horas) : xs;
}

/** Tramos de presupuesto, para todo junto: solo los que dan para algo */
export function tramos(todos: Accesorio[], r: RespuestasAcc): (number | null)[] {
  const tiene = (t: TipoAcc) => r.tipos.includes(t);
  const base = tiene("rodillo") ? (r.uso === "apps" ? [300, 500, 700, 1000] : [200, 300, 500])
    : tiene("gps") ? (r.tipos.length > 1 ? [150, 300, 500, 800] : [50, 150, 300, 500])
    : tiene("radar") ? (tiene("delantera") ? [150, 300, 500] : [100, 200, 300])
    : tiene("delantera") ? (tiene("trasera") ? [60, 120, 250] : [50, 100, 200]) : [30, 60, 100];
  return [...base.filter((t) => recomendar(todos, { ...r, presupuesto: t }).length > 0), null];
}

// ── Resultado en tres ──
export type Papel = "completo" | "equilibrado" | "listo" | "otra";
export type Opcion = { papel: Papel; items: Puntuado[]; total: number; /** Productos de más: no los ha pedido, pero caben */ extra: boolean; pierde: string[]; aviso: string | null; /** Solo en la primera: por qué lo es, comparada con las demás */ motivo: string | null };

export const AVISO_GARMIN = "Al conectarlos, Garmin avisa de que no asegura el 100 % de las funciones por ser de otra marca. Nosotros usamos un Edge 1050 con un radar Coospo y funciona perfectamente.";
export const AVISO_MEZCLA = "Al no ser de la misma marca, algunas funciones pueden no estar disponibles o ir de otra forma.";
/** «Cumple el 80 % de lo que necesita» (Edgar, 22-12) */
const MINIMO = 0.8;
/** Cuánto tira cada Roodador a lo caro en el completo: el experto se gasta más (Edgar, 22-12) */
const GASTA: Record<LevelKey, number> = { novato: 0.05, curioso: 0.08, avanzado: 0.12, experto: 0.3 };
/** Mezclar marcas compensa si ahorra esto o si el radar de la marca cumple menos que esto */
const AHORRO = 0.2;
const RADAR_VALE = 0.6;
/** Lo que propone el equilibrado si solo busca una cosa */
const PAREJA: Partial<Record<TipoAcc, TipoAcc>> = { gps: "radar", delantera: "trasera", trasera: "delantera", radar: "delantera" };

type Conjunto = { items: Puntuado[]; total: number; cumple: number };
const suma = (xs: number[]) => xs.reduce((x, y) => x + y, 0);
/** Relación entre lo que da y lo que cuesta (mismo exponente que «Cuál elegir») */
const valor = (c: { cumple: number; total: number }) => c.cumple / c.total ** 0.35;

/** De cada tipo, los mejores por nota, por valor y por precio: juntar los 300 con los 200 no hace falta */
function podar(xs: Puntuado[], conPocos = false): Puntuado[] {
  const buenos = !conPocos && xs.some((x) => !x.pocosDatos) ? xs.filter((x) => !x.pocosDatos) : xs;
  const top = (f: (x: Puntuado) => number, k: number) => [...buenos].sort((p, q) => f(q) - f(p) || p.a.precio! - q.a.precio!).slice(0, k);
  const marcas = new Map<string, Puntuado>();
  for (const x of top((y) => y.cumple, buenos.length)) if (!marcas.has(x.a.marcaSlug)) marcas.set(x.a.marcaSlug, x);
  return [...new Set([...top((x) => x.cumple, 20), ...top((x) => valor({ cumple: x.cumple, total: x.a.precio! }), 15), ...top((x) => -x.a.precio!, 8), ...marcas.values()])];
}

/** ¿Vale este radar con ese GPS? El de su marca primero; otro, si ahorra un 20 % o si el de su marca no llega o no cabe */
function parejaVale(radar: Puntuado, marca: string, precioGps: number, radares: Puntuado[], max: number) {
  if (radar.a.marcaSlug === marca) return true;
  const suyos = radares.filter((x) => x.a.marcaSlug === marca && x.cumple >= RADAR_VALE && precioGps + x.a.precio! <= max);
  return !suyos.length || precioGps + radar.a.precio! <= (1 - AHORRO) * (precioGps + Math.min(...suyos.map((x) => x.a.precio!)));
}

function conjuntos(listas: Puntuado[][], tipos: TipoAcc[], r: RespuestasAcc, max: number, todosRadares: Puntuado[]): Conjunto[] {
  const [g, d] = [tipos.indexOf("gps"), tipos.indexOf("radar")];
  const llevas = r.llevas && r.llevas in LLEVAS && !["otro", "movil", "nada"].includes(r.llevas) ? r.llevas : null;
  return listas.reduce<Puntuado[][]>((acc, l) => acc.flatMap((c) => l.map((x) => [...c, x])), [[]])
    .map((items) => ({ items, total: suma(items.map((x) => x.a.precio!)), cumple: suma(items.map((x) => x.cumple)) / items.length }))
    .filter(({ items, total }) => {
      if (total > max) return false;
      if (d < 0) return true;
      const otros = total - items[d].a.precio!;
      return g >= 0 ? parejaVale(items[d], items[g].a.marcaSlug, otros, todosRadares, max) : !llevas || parejaVale(items[d], llevas, 0, todosRadares, max);
    });
}
const mismaMarca = (c: Conjunto) => c.items.length > 1 && new Set(c.items.map((x) => x.a.marcaSlug)).size === 1;
const mejor = <T,>(xs: T[], f: (x: T) => number): T | undefined => xs.reduce<T | undefined>((m, x) => (m === undefined || f(x) > f(m) ? x : m), undefined);

const juntar = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} ${/^h?i(?!e)/i.test(xs.at(-1)!) ? "e" : "y"} ${xs.at(-1)}`);

/** Por qué la primera es la primera (Edgar, 22-12: como «Cuál elegir» en los comparadores). Solo dice lo que enseñan las tarjetas */
function motivoDe([uno, ...otras]: Opcion[], tipos: TipoAcc[], r: RespuestasAcc): string {
  const varios = tipos.length > 1;
  const pedidos = (o: Opcion) => o.items.slice(0, tipos.length);
  const nota = (o: Opcion) => suma(pedidos(o).map((x) => x.cumple));
  const precio = (o: Opcion) => suma(pedidos(o).map((x) => x.a.precio!));
  const lider = otras.every((o) => nota(uno) >= nota(o)) ? "Es la opción que más cumple de lo que has pedido" : "Está entre las que más cumplen de lo que has pedido";
  const razones = juntar(uno.items.flatMap((x) => x.porque.slice(0, varios ? 1 : 3)));
  const frases = otras.map((o, k) => {
    const quien = varios ? `La opción ${k + 2}` : `${tipos[0] === "gps" || tipos[0] === "rodillo" ? "El" : "La"} ${o.items[0].a.nombre}`;
    const d = precio(uno) - precio(o);
    const peor = tipos.flatMap((t, i) => pierde(t, uno.items[i], o.items[i], r).slice(0, varios ? 1 : 2).map((x) => (varios ? `${TIPOS[t].label.toLowerCase()}, ${x}` : x))).slice(0, 2);
    const dinero = `${quien} cuesta ${d === 0 ? "lo mismo" : `${eurExacto(Math.abs(d))} ${d > 0 ? "menos" : "más"}`}`;
    if (peor.length) return `${dinero}, ${d > 0 ? "a cambio de esto" : "y además"}: ${peor.join("; ")}.`;
    if (nota(uno) - nota(o) > 0.05 * tipos.length) return `${dinero} y cumple algo menos de lo que pides.`;
    return `${dinero} y en lo que pides van muy parejos${d > 0 ? ": si prefieres gastar menos, es buena opción" : ""}.`;
  });
  return [`${lider}${razones && `: ${razones}`}.`, ...frases].join(" ");
}

function avisoDe(items: Puntuado[], r: RespuestasAcc): string | null {
  if (items[0].a.tipo === "rodillo") return avisoRodillo(items[0].a.specs, r);
  const radar = items.find((x) => x.a.tipo === "radar");
  if (!radar) return null;
  const gps = items.find((x) => x.a.tipo === "gps")?.a.marcaSlug ?? (r.llevas === "movil" || r.llevas === "nada" ? undefined : r.llevas);
  if (!gps || gps === radar.a.marcaSlug) return null;
  return gps === "garmin" ? AVISO_GARMIN : AVISO_MEZCLA;
}

/** Tres opciones siempre que haya tres modelos (Edgar, 22-12), dentro del presupuesto y con productos distintos */
export function recomendar(todos: Accesorio[], r: RespuestasAcc): Opcion[] {
  const tipos = r.tipos;
  if (!tipos.length) return [];
  const max = r.presupuesto ? r.presupuesto * 100 : Infinity;
  const nivel = r.roodador ?? "curioso";
  const notas = (t: TipoAcc) => puntuar(t, candidatos(todos, t, r), r);
  const puntuados = tipos.map(notas);
  const radares = tipos.includes("radar") ? puntuados[tipos.indexOf("radar")] : [];
  const cs = conjuntos(puntuados.map((xs) => podar(xs)), tipos, r, max, radares);
  if (!cs.length) return [];
  const opcion = (papel: Papel, c: Conjunto, extra = false, ref?: Conjunto): Opcion => ({
    papel, items: c.items, total: c.total, extra, aviso: avisoDe(c.items, r), motivo: null,
    pierde: ref ? tipos.flatMap((t, k) => pierde(t, ref.items[k], c.items[k], r).slice(0, tipos.length > 1 ? 1 : 3).map((x) => (tipos.length > 1 ? `${TIPOS[t].label}: ${x}` : x))) : [],
  });
  const distinto = (c: Conjunto, ...otros: (Conjunto | undefined)[]) => otros.every((o) => !o || c.items[0].a.modeloId !== o.items[0].a.modeloId);

  // 1. El completo: lo que más cumple, tirando a lo caro según el Roodador. El experto, entre los GPS de gama alta si los hay
  const alta = nivel === "experto" && tipos[0] === "gps" ? cs.filter((c) => c.items[0].a.specs.tier_interno === "avanzado") : [];
  // Con radar, el primero siempre de la misma marca si la hay; mezclar para ahorrar, en los otros dos
  const deCasa = (xs: Conjunto[]) => {
    const marca = tipos.includes("gps") ? null : r.llevas;
    const ys = tipos.includes("radar") ? xs.filter((c) => { const rad = c.items.find((x) => x.a.tipo === "radar")!; return rad.cumple >= RADAR_VALE && rad.a.marcaSlug === (marca ?? c.items[0].a.marcaSlug); }) : [];
    return ys.length ? ys : xs;
  };
  const base = deCasa(alta.length ? alta : cs);
  const techo = Math.max(...base.map((c) => c.total));
  // Para velocidad, km o cadencia, si dos cumplen igual, el más barato: un GPS de 650 € ahí no aporta nada
  // Lo mismo en rodillos, salvo avanzado y experto con apps
  const barato = tipos[0] === "rodillo" ? !(experimentado(r) && r.uso === "apps") : tipos[0] === "gps" && !experimentado(r) && r.pide !== "rutas";
  const gasta = barato ? -0.02 : GASTA[nivel];
  const uno = mejor(base, (c) => c.cumple + gasta * (c.total / techo) + (mismaMarca(c) ? 0.05 : 0))!;

  // 2. El equilibrado: gama media-alta, más barato que el primero, y con sitio para otra cosa
  const menos = (xs: Conjunto[]) => xs.filter((c) => c.total < uno.total && c.cumple >= MINIMO * uno.cumple && distinto(c, uno));
  let dos: Conjunto | undefined, extra = false;
  const altaDos = menos(alta).length ? menos(alta) : menos(cs);
  const t2 = PAREJA[tipos[0]];
  if (tipos.length === 1 && t2) {
    // Sin límite de precio, el tope es lo que cuesta el primero y un poco más
    const tope = Math.min(max, uno.total * 1.25);
    const otros = puntuar(t2, candidatos(todos, t2, { ...r, energia: r.energia ?? "bateria", tipos: [tipos[0], t2], presupuesto: tope / 100 }), r);
    // El pack de radar + faro ya trae la delantera
    const pares = conjuntos([altaDos.map((c) => c.items[0]).filter((x) => x.a.specs.position !== "combo"), podar(otros)], [tipos[0], t2], r, tope, t2 === "radar" ? otros : radares);
    const par = mejor(pares.filter((c) => c.items[1].cumple >= RADAR_VALE), (c) => c.items[0].cumple * 0.65 + c.items[1].cumple * 0.35 + (mismaMarca(c) ? 0.05 : 0));
    if (par) { dos = par; extra = true; }
  }
  dos ??= mejor(altaDos.filter((c) => c.total <= 0.85 * uno.total), (c) => c.cumple + (mismaMarca(c) ? 0.05 : 0));

  // 3. El listo: cumple el 80 % o más y cuesta claramente menos que el segundo
  const limite = 0.9 * (dos ? suma(dos.items.slice(0, tipos.length).map((x) => x.a.precio!)) : uno.total);
  // Como mucho dos de la misma marca
  const repetida = dos && dos.items[0].a.marcaSlug === uno.items[0].a.marcaSlug ? uno.items[0].a.marcaSlug : null;
  const tres = mejor(cs.filter((c) => c.items[0].a.marcaSlug !== repetida && c.total <= limite && c.cumple >= MINIMO * uno.cumple && distinto(c, uno, dos)), (c) => valor(c) * (mismaMarca(c) ? 1.03 : 1));

  const elegidas = [opcion("completo", uno), ...(dos ? [opcion("equilibrado", dos, extra, uno)] : []), ...(tres ? [opcion("listo", tres, false, uno)] : [])];

  // Si alguna falta, se rellena hasta tres con lo que mejor cumple de lo que queda. Se afloja por orden: otra marca que cumpla el
  // 80 %; dos de la misma; la regla de las marcas de radar (sale con su aviso); tres de la misma; y, si busca varias cosas, repetir
  // la primera con otra compañía. Al final, los que publican pocos datos
  const vistos = [uno, dos, tres].filter((c): c is Conjunto => !!c);
  const libres = tipos.includes("radar") && elegidas.length < 3 ? conjuntos(puntuados.map((xs) => podar(xs)), tipos, { ...r, llevas: undefined }, max, []) : [];
  const pocos = elegidas.length < 3 ? conjuntos(puntuados.map((xs) => podar(xs, true)), tipos, { ...r, llevas: undefined }, max, []) : [];
  const deMarca = (x: Conjunto) => vistos.filter((v) => v.items[0].a.marcaSlug === x.items[0].a.marcaSlug).length;
  const nuevo = (x: Conjunto) => distinto(x, ...vistos);
  const otraCompania = (x: Conjunto) => tipos.length > 1 && vistos.every((v) => x.items.some((y, k) => y.a.modeloId !== v.items[k]?.a.modeloId));
  const pasadas: [Conjunto[], (x: Conjunto) => boolean][] = [
    [cs, (x) => nuevo(x) && !deMarca(x) && x.cumple >= MINIMO * uno.cumple], [cs, (x) => nuevo(x) && deMarca(x) < 2], [libres, (x) => nuevo(x) && deMarca(x) < 2],
    [cs, nuevo], [libres, nuevo], [cs, otraCompania], [libres, otraCompania], [pocos, nuevo], [pocos, otraCompania],
  ];
  for (const [xs, vale] of pasadas) {
    while (elegidas.length < 3) {
      const c = mejor(xs.filter(vale), (x) => x.cumple + (mismaMarca(x) ? 0.05 : 0));
      if (!c) break;
      vistos.push(c);
      elegidas.push(opcion("otra", c, false, uno));
    }
  }
  if (elegidas.length > 1) elegidas[0].motivo = motivoDe(elegidas, tipos, r);
  return elegidas;
}

/** Cuántos quedan con lo respondido (contador de la guía) */
export const quedan = (todos: Accesorio[], r: RespuestasAcc) => r.tipos.reduce((s, t) => s + candidatos(todos, t, r).length, 0);

/** Claves de specs que usan el recomendador y la línea «de un vistazo» de la tarjeta. Si se usa una nueva, añadirla */
export const SPECS_GUIA = [
  "alimentacion", "barometric_altimeter", "battery", "battery_hours", "battery_kind", "battery_model", "brake_light", "bundle_sensors", "camera", "climb_profile", "connectivity",
  "controls_radar", "controls_trainer", "daylight_visible_km", "ebike", "ebike_powered", "elevation_graph", "has_gps", "lumens_estimado", "lumens_max", "maps", "modes_table", "montaje",
  "multiband", "position", "positioning_type", "radar_range_m", "rerouting", "screen", "screen_size_in", "screen_touch", "screen_type", "sensors_supported",
  "structured_workouts", "tier_interno", "turn_by_turn", "water_rating",
  // Rodillos
  "accuracy_pct", "apps", "axles", "cassette_speeds", "comes_with", "drivetrains", "foldable", "max_grade_pct", "max_power_w", "needs_power_outlet", "resistance_type", "smart",
  "trainer_type", "weight_kg",
];

/** Un producto con solo lo que viaja al navegador */
export const specsGuia = (s: S): S => Object.fromEntries(SPECS_GUIA.filter((k) => s[k] != null).map((k) => [k, k === "modes_table" ? recortarModos(s[k]) : s[k]]));
