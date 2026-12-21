// Recomendador de accesorios (propuesta aprobada por Edgar, 3-12-2026). Funciones puras: sin base de datos.
// Solo puntúa con datos de la ficha oficial; un dato que la marca no publica no suma ni resta (y se dice).
// «Fácil de usar» no entra todavía: lo define Edgar.
import { esColor, horasGps, sub } from "./ficha";
import type { Accesorio, TipoAcc } from "./tipos";

export type Nivel = "justo" | "apano" | "tope";
export type Uso = "rutas" | "entreno" | "rodar" | "montana";
export type Llevas = "garmin" | "wahoo" | "hammerhead" | "bryton" | "otro" | "nada";
export type Prioridad = "bateria" | "mapas" | "pantalla" | "precio" | "visibilidad";

/** De dónde saca la energía la luz (misma palabra que specs.alimentacion) */
export type Energia = "bateria" | "e-bike" | "dinamo";

export type RespuestasAcc = {
  tipos: TipoAcc[];
  nivel?: Nivel;
  energia?: Energia;
  presupuesto?: number | null; // € (null = sin límite)
  uso?: Uso;
  llevas?: Llevas;
  prioridades: Prioridad[];
};

export const NIVELES: Record<Nivel, { label: string; hint: string }> = {
  justo: { label: "Que funcione y ya", hint: "Lo enciendo, salgo y poco más. Te hacemos menos preguntas." },
  apano: { label: "Uso apps, rutas y algún sensor", hint: "Strava, rutas en el móvil, sensor de cadencia o pulso…" },
  tope: { label: "Exprimo datos, potencia y entrenos", hint: "Entrenos estructurados, potenciómetro, rodillo. Afinamos más." },
};
export const USOS: Record<Uso, { label: string; hint: string }> = {
  rutas: { label: "Rutas largas y cicloturismo", hint: "Muchas horas encima: batería, mapas y que te lleve por donde no conoces." },
  entreno: { label: "Entrenar", hint: "Entrenos, sensores, rodillo y muchos datos en pantalla." },
  rodar: { label: "Salir a rodar o por ciudad", hint: "Salidas normales: que sea sencillo, se vea bien y no cueste un dineral." },
  montana: { label: "Montaña o gravel", hint: "Caminos y pistas: mapas, perfil de altura y que aguante agua y barro." },
};
// Solo luces (sin GPS): las mismas respuestas por dentro, con preguntas pensadas para una luz (Edgar, 3-12-2026:
// «exprimo datos» o «uso apps» no tienen sentido para una luz)
export const NIVELES_LUZ: Record<Nivel, { label: string; hint: string }> = {
  justo: { label: "Que se vea y que avise", hint: "La enciendo y salgo. Sin apps ni ajustes." },
  apano: { label: "Que avise en mi GPS o en el móvil", hint: "La emparejo con la pantalla y que se encienda y apague sola." },
  tope: { label: "Quiero la más completa", hint: "Alcance del radar, autonomía, modos, luz de freno, cámara… Afinamos más." },
};
export const USOS_LUZ: Record<Uso, { label: string; hint: string }> = {
  rutas: { label: "Rutas largas y cicloturismo", hint: "Muchas horas encima: que la batería aguante todo el día." },
  entreno: { label: "Carretera con tráfico", hint: "Que detecte los coches de lejos, te avise con tiempo y que se te vea aunque haya niebla, lluvia o poca luz." },
  rodar: { label: "Ciudad y salidas cortas", hint: "Que se vea bien de día y de noche, con luz de freno." },
  montana: { label: "Caminos, montaña o gravel", hint: "Poco tráfico y mucho tiempo fuera: batería y que aguante agua y barro." },
};
// Luces sin radar (21-12-2026): los mismos usos, sin hablar de detectar coches
export const USOS_SIN_RADAR: typeof USOS = {
  ...USOS_LUZ,
  entreno: { label: "Carretera con tráfico", hint: "Que se te vea de día y de noche, también con niebla o lluvia, y que alumbre donde no hay farolas." },
  rodar: { label: "Ciudad y salidas cortas", hint: "Con farolas: que te vean bien y no gastar de más." },
  montana: { label: "Caminos, montaña o gravel", hint: "Sin farolas y mucho tiempo fuera: que alumbre, que dure y que aguante agua y barro." },
};
export const ENERGIAS: Record<Energia, { label: string; hint: string }> = {
  bateria: { label: "De su propia batería", hint: "Vale para cualquier bici. Se quita y se carga en casa." },
  "e-bike": { label: "De la batería de mi bici eléctrica", hint: "Va conectada a la e-bike: no hay que cargarla aparte." },
  dinamo: { label: "De la dinamo de mi bici", hint: "Solo si tu rueda lleva un buje con dinamo." },
};
/** Con GPS o radar se pregunta el nivel; para una luz normal no hace falta */
const conNivel = (tipos: TipoAcc[]) => tipos.includes("gps") || tipos.includes("radar");
/** ¿Alguna luz sin radar? Entonces hay que saber de dónde saca la energía */
const luzNormal = (tipos: TipoAcc[]) => tipos.includes("delantera") || tipos.includes("trasera");

/** Textos de nivel y uso según lo que busca: con GPS, los del GPS; con radar, los de radar; si no, los de luz normal */
export const textosPara = (tipos: TipoAcc[]) =>
  tipos.includes("gps") ? { niveles: NIVELES, usos: USOS } : { niveles: NIVELES_LUZ, usos: tipos.includes("radar") ? USOS_LUZ : USOS_SIN_RADAR };

export const LLEVAS: Record<Llevas, string> = {
  garmin: "Garmin", wahoo: "Wahoo", hammerhead: "Hammerhead", bryton: "Bryton", otro: "Otra marca", nada: "Nada todavía",
};
export const PRIORIDADES: Record<Prioridad, string> = {
  bateria: "Batería", mapas: "Mapas y navegación", pantalla: "Pantalla grande", precio: "Precio", visibilidad: "Que se me vea bien",
};
/** Qué prioridades tienen sentido según lo que busca (mapas y pantalla, solo GPS; que se te vea, solo luces) */
export const prioridadesPara = (tipos: TipoAcc[]): Prioridad[] =>
  (Object.keys(PRIORIDADES) as Prioridad[]).filter(
    (k) => (k !== "mapas" && k !== "pantalla") || tipos.includes("gps") ? k !== "visibilidad" || tipos.some((t) => t !== "gps") : false,
  );
export const TIPOS: Record<TipoAcc, { label: string; hint: string }> = {
  gps: { label: "Ciclocomputador", hint: "GPS para el manillar: datos, rutas y navegación." },
  delantera: { label: "Luz delantera", hint: "Para ver el camino y que te vean de frente." },
  trasera: { label: "Luz trasera", hint: "Para que te vean por detrás. Sin radar." },
  radar: { label: "Luz trasera con radar", hint: "Además de alumbrar, avisa de los coches que vienen por detrás." },
};

/** Marcar o desmarcar un tipo. La trasera con y sin radar se excluyen: solo se lleva una */
export function alternar(tipos: TipoAcc[], t: TipoAcc): TipoAcc[] {
  if (tipos.includes(t)) return tipos.filter((x) => x !== t);
  const otra = t === "radar" ? "trasera" : t === "trasera" ? "radar" : null;
  const nuevos = [...tipos.filter((x) => x !== otra), t];
  return (Object.keys(TIPOS) as TipoAcc[]).filter((x) => nuevos.includes(x)); // siempre en el mismo orden
}

/** Tramos de presupuesto, para todo junto, según lo que busca (precios reales del catálogo, 21-12-2026) */
export function tramos(tipos: TipoAcc[]): (number | null)[] {
  const tiene = (t: TipoAcc) => tipos.includes(t);
  if (tiene("gps")) return tipos.length > 1 ? [300, 500, 800, null] : [150, 300, 500, null];
  if (tiene("radar")) return tiene("delantera") ? [150, 300, 500, null] : [100, 200, null];
  if (tiene("delantera")) return tiene("trasera") ? [60, 120, 250, null] : [50, 100, 200, null];
  return [30, 60, 100, null];
}

export type Paso = "tipos" | "nivel" | "energia" | "presupuesto" | "uso" | "llevas" | "prioridades";

/** Preguntas según lo respondido: el nivel decide cuántas (Edgar: «el nivel, sobre el uso de estos aparatos») */
export function pasos(r: RespuestasAcc): Paso[] {
  const nivel = conNivel(r.tipos);
  const p: Paso[] = ["tipos"];
  if (nivel) p.push("nivel");
  if (luzNormal(r.tipos)) p.push("energia");
  p.push("presupuesto", "uso");
  // Qué lleva ya: siempre si busca radar sin GPS (tiene que avisar en su pantalla); con GPS, desde «me apaño»
  if (nivel && (r.nivel !== "justo" || !r.tipos.includes("gps"))) p.push("llevas");
  if (!nivel || r.nivel === "tope") p.push("prioridades");
  return p;
}

// ── Datos de la ficha ──
const b = (v: unknown) => v === true;
const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const coma = (v: unknown) => String(v).replace(".", ",");
const maxObj = (v: unknown): number | null => {
  if (typeof v === "number") return v;
  if (!v || typeof v !== "object") return null;
  const xs = Object.values(v as Record<string, unknown>).map(n).filter((x): x is number => x !== null);
  return xs.length ? Math.max(...xs) : null;
};
const bateriaGps = (s: Record<string, unknown>) => maxObj(horasGps(s));
const bateriaLuz = (s: Record<string, unknown>) => maxObj(s.battery_hours);
const pantalla = (s: Record<string, unknown>) => n(s.screen_size_in ?? sub(s.screen, "size_in"));
const esIP = (v: unknown) => typeof v === "string" && v.startsWith("IP");
/** Los lúmenes calculados desde lux son nuestros, no de la marca: se dice */
const textoLumenes = (a: Accesorio) => `${a.specs.lumens_max} lúmenes${a.specs.lumens_estimado ? " (estimados)" : ""}`;

type Rasgo = { clave: string; texto: (a: Accesorio) => string; valor: (a: Accesorio) => number | boolean | null; mas: "alto" | "bajo" | "si";
  /** A partir de esta cifra ya no suma más (y se puntúa desde 0): una linterna de 12.000 lm no es mejor para ir por ciudad */
  tope?: Partial<Record<Uso, number>> & { rodar: number } };

/** Rasgos comunes a las luces, con y sin radar */
const DIA: Rasgo = { clave: "dia", mas: "alto", valor: (a) => n(a.specs.daylight_visible_km), texto: (a) => `se ve de día a ${coma(a.specs.daylight_visible_km)} km` };
const FRENO: Rasgo = { clave: "freno", mas: "si", valor: (a) => b(a.specs.brake_light), texto: () => "luz de freno" };
const AGUA: Rasgo = { clave: "agua", mas: "si", valor: (a) => (a.specs.water_rating ? true : null), texto: (a) => `resistente al agua${esIP(a.specs.water_rating) ? ` (${a.specs.water_rating})` : ""}` };
const AUTO: Rasgo = { clave: "auto", mas: "si", valor: (a) => b(a.specs.auto_light), texto: () => "se enciende y apaga sola" };
const BARATO: Rasgo = { clave: "barato", mas: "bajo", valor: (a) => a.precio, texto: () => "de los más baratos" };
const BATERIA_LUZ: Rasgo = { clave: "bateria", mas: "alto", valor: (a) => bateriaLuz(a.specs), texto: (a) => `hasta ${coma(bateriaLuz(a.specs))} h de batería` };
// ponytail: la autonomía publicada suele ser la del destello; con tope de un día, 800 h no arrasan. Si hace falta afinar, modes_table
const BATERIA_NORMAL: Rasgo = { ...BATERIA_LUZ, tope: { rodar: 24 } };
// Topes de lúmenes: los tramos de Edgar (CONTRATO_CAMPOS.md, tramoLumenes)
const LUZ_DELANTERA: Rasgo = { clave: "luz", mas: "alto", valor: (a) => n(a.specs.lumens_max), texto: textoLumenes, tope: { rodar: 400, entreno: 800, rutas: 800, montana: 1500 } };
const LUZ_TRASERA: Rasgo = { ...LUZ_DELANTERA, tope: { rodar: 80, entreno: 150, rutas: 150, montana: 80 } };
/** Por debajo de esto, sin farolas, una delantera no alumbra el camino (mismos tramos): no se recomienda */
const LUZ_MINIMA: Partial<Record<Uso, number>> = { rutas: 400, entreno: 400, montana: 800 };

const RASGOS: Record<TipoAcc, Rasgo[]> = {
  delantera: [LUZ_DELANTERA, BATERIA_NORMAL, DIA, AGUA, AUTO, BARATO],
  trasera: [LUZ_TRASERA, BATERIA_NORMAL, DIA, FRENO, AGUA, AUTO, BARATO],
  gps: [
    { clave: "bateria", mas: "alto", valor: (a) => bateriaGps(a.specs), texto: (a) => `hasta ${coma(bateriaGps(a.specs))} h de batería` },
    { clave: "mapas", mas: "si", valor: (a) => b(a.specs.maps), texto: () => "mapas en el aparato" },
    { clave: "navegacion", mas: "si", valor: (a) => b(a.specs.turn_by_turn) || b(a.specs.on_device_routing) || null, texto: () => "navegación giro a giro" },
    { clave: "recalcula", mas: "si", valor: (a) => b(a.specs.rerouting), texto: () => "recalcula la ruta si te sales" },
    { clave: "entrenos", mas: "si", valor: (a) => b(a.specs.structured_workouts), texto: () => "entrenos estructurados" },
    { clave: "rodillo", mas: "si", valor: (a) => b(a.specs.controls_trainer), texto: () => "controla el rodillo" },
    { clave: "sensores", mas: "alto", valor: (a) => (Array.isArray(a.specs.sensors_supported) ? a.specs.sensors_supported.length : null), texto: () => "muchos tipos de sensores" },
    { clave: "subidas", mas: "si", valor: (a) => b(a.specs.climb_profile), texto: () => "asistente de subidas" },
    { clave: "perfil", mas: "si", valor: (a) => b(a.specs.elevation_graph), texto: () => "perfil de altura de la ruta" },
    { clave: "altimetro", mas: "si", valor: (a) => b(a.specs.barometric_altimeter), texto: () => "altímetro barométrico" },
    AGUA,
    { clave: "pantalla", mas: "alto", valor: (a) => pantalla(a.specs), texto: (a) => `pantalla de ${coma(pantalla(a.specs))}″` },
    { clave: "color", mas: "si", valor: (a) => esColor(a.specs), texto: () => "pantalla en color" },
    { clave: "radar", mas: "si", valor: (a) => b(a.specs.controls_radar), texto: () => "avisa del radar trasero" },
    BARATO,
  ],
  radar: [
    { clave: "alcance", mas: "alto", valor: (a) => n(a.specs.radar_range_m), texto: (a) => `detecta coches a ${a.specs.radar_range_m} m` },
    BATERIA_LUZ,
    { clave: "luz", mas: "alto", valor: (a) => n(a.specs.lumens_max), texto: textoLumenes },
    DIA,
    FRENO,
    { clave: "camara", mas: "si", valor: (a) => b(a.specs.camera), texto: () => "cámara integrada" },
    AGUA,
    AUTO,
    BARATO,
  ],
};

const PESOS_USO: Record<TipoAcc, Record<Uso, Record<string, number>>> = {
  gps: {
    rutas: { bateria: 3, mapas: 2, navegacion: 2, recalcula: 1.5, perfil: 1, radar: 0.5 },
    entreno: { entrenos: 3, rodillo: 2, sensores: 2, subidas: 1, bateria: 0.5 },
    rodar: { barato: 3, bateria: 1, color: 1, radar: 1 },
    montana: { mapas: 2.5, recalcula: 2, subidas: 1.5, perfil: 1.5, altimetro: 1, agua: 1, bateria: 1 },
  },
  // Luces sin radar (21-12-2026, propuesta de Claude: pendiente de que Edgar la revise)
  delantera: {
    rutas: { bateria: 3, luz: 2, agua: 1, barato: 0.5 },
    entreno: { luz: 3, dia: 1, bateria: 1, agua: 0.5, barato: 0.5 },
    rodar: { barato: 3, luz: 2, bateria: 1 },
    montana: { luz: 3, bateria: 2, agua: 1.5, barato: 0.5 },
  },
  trasera: {
    rutas: { bateria: 3, luz: 2, dia: 1, agua: 1, barato: 0.5 },
    entreno: { luz: 3, dia: 2, freno: 1, bateria: 1, barato: 0.5 },
    rodar: { barato: 3, luz: 2, freno: 1.5, bateria: 0.5 },
    montana: { bateria: 2, luz: 2, agua: 1.5, barato: 0.5 },
  },
  radar: {
    rutas: { bateria: 3, alcance: 1.5, dia: 1 },
    // Carretera con tráfico (Edgar, 3-12-2026): además del radar, los lúmenes y que se vea de día pesan mucho
    entreno: { alcance: 2, luz: 2, dia: 1.5, bateria: 1 },
    rodar: { luz: 2, dia: 2, freno: 1.5, barato: 2 },
    montana: { bateria: 2, alcance: 1.5, luz: 1, agua: 1.5 },
  },
};

function pesos(tipo: TipoAcc, r: RespuestasAcc): Record<string, number> {
  const w = { ...PESOS_USO[tipo][r.uso ?? "rodar"] };
  const add = (k: string, x: number) => (w[k] = (w[k] ?? 0) + x);
  if (r.nivel === "justo" && conNivel([tipo])) add("barato", 1);
  if (r.nivel === "tope" && tipo === "gps") { add("sensores", 1); add("entrenos", 1); }
  // Luces: «que avise en mi GPS o en el móvil» → que se encienda sola; «la más completa» → alcance, batería, freno, cámara
  if (r.nivel === "apano" && tipo === "radar") add("auto", 1);
  if (r.nivel === "tope" && tipo === "radar") { add("alcance", 1); add("bateria", 1); add("freno", 0.5); add("camara", 1); }
  for (const p of r.prioridades) {
    if (p === "bateria") add("bateria", 2);
    if (p === "precio") add("barato", 2);
    if (p === "mapas" && tipo === "gps") { add("mapas", 2); add("navegacion", 1); }
    if (p === "pantalla" && tipo === "gps") { add("pantalla", 2); add("color", 1); }
    if (p === "visibilidad" && tipo !== "gps") { add("luz", 2); add("dia", 1.5); }
  }
  return w;
}

export type Puntuado = { a: Accesorio; puntos: number; porque: string[]; noPublica: string[] };

/** Puntúa un tipo: cada rasgo de 0 a 1 dentro de los candidatos, por su peso. Sin dato = 0 y se apunta. */
function puntuar(tipo: TipoAcc, lista: Accesorio[], r: RespuestasAcc): Puntuado[] {
  const w = pesos(tipo, r);
  const rasgos = RASGOS[tipo].filter((x) => w[x.clave]);
  const rango = new Map<string, [number, number]>();
  for (const x of rasgos) {
    if (x.mas === "si" || x.tope) continue;
    const vs = lista.map((a) => x.valor(a)).filter((v): v is number => typeof v === "number");
    if (vs.length) rango.set(x.clave, [Math.min(...vs), Math.max(...vs)]);
  }
  return lista.map((a) => {
    let puntos = 0;
    const aportes: [number, string][] = [];
    const noPublica: string[] = [];
    for (const x of rasgos) {
      const v = x.valor(a);
      let f = 0;
      if (v === null || v === undefined) { if (x.clave !== "barato") noPublica.push(x.clave); continue; }
      if (x.mas === "si") f = v === true ? 1 : 0;
      else if (x.tope) f = Math.min(1, (v as number) / (x.tope[r.uso ?? "rodar"] ?? x.tope.rodar));
      // Barato: a cuántos gana en precio. Con mínimo y máximo, uno de 799 € hacía «de los más baratos» a casi todos
      else if (x.clave === "barato") f = lista.length > 1 ? lista.filter((y) => y.precio !== null && y.precio > (v as number)).length / (lista.length - 1) : 0;
      else {
        const [lo, hi] = rango.get(x.clave) ?? [0, 0];
        const t = hi > lo ? ((v as number) - lo) / (hi - lo) : 0.5;
        f = x.mas === "alto" ? t : 1 - t;
      }
      puntos += w[x.clave] * f;
      if (f >= (x.clave === "barato" ? 0.75 : 0.6)) aportes.push([w[x.clave] * f, x.texto(a)]);
    }
    // Ya lleva esa marca: sigue en su ecosistema (sensores, app, menús que ya conoce)
    if (tipo === "gps" && r.llevas && r.llevas === a.marcaSlug) { puntos += 1; aportes.push([1, `sigues con ${a.marca}, que ya conoces`]); }
    return { a, puntos, porque: aportes.sort((p, q) => q[0] - p[0]).slice(0, 3).map(([, t]) => t), noPublica };
  });
}

const enPresupuesto = (a: Accesorio, euros: number | null | undefined) => (euros ? a.precio !== null && a.precio <= euros * 100 : true);

/** Las que solo dicen `ebike` también van conectadas a la bici. Pilas y batería externa cuentan como batería */
export const energiaDe = (s: Record<string, unknown>): Energia =>
  s.alimentacion === "dinamo" ? "dinamo" : s.alimentacion === "e-bike" || (s.ebike === true && !s.alimentacion) ? "e-bike" : "bateria";

/** Los que se pueden recomendar de un tipo con lo respondido hasta ahora */
function candidatos(todos: Accesorio[], tipo: TipoAcc, r: RespuestasAcc): Accesorio[] {
  const minimo = tipo === "delantera" && r.uso ? LUZ_MINIMA[r.uso] ?? 0 : 0;
  return todos.filter((a) => {
    if (a.tipo !== tipo || !enPresupuesto(a, r.presupuesto)) return false;
    // El pack de radar + faro ya trae la delantera
    if (tipo === "radar") return a.specs.position !== "combo" || !r.tipos.includes("delantera");
    if (tipo === "gps") return true;
    const lm = n(a.specs.lumens_max);
    // Las de casco no van en la bici. Sin lúmenes publicados (o estimados por nosotros) no se descarta
    return a.specs.montaje !== "casco" && (!r.energia || energiaDe(a.specs) === r.energia) && (lm === null || !!a.specs.lumens_estimado || lm >= minimo);
  });
}

/** Uno por modelo (la versión mejor puntuada) y como mucho MAX_MARCA por marca, de mejor a peor; sin precio, al final */
const MAX_MARCA = 2;
function mejores(xs: Puntuado[], cuantas: number) {
  const visto = new Set<number>();
  const porMarca = new Map<string, number>();
  return xs
    .sort((p, q) => (p.a.precio === null ? 1 : 0) - (q.a.precio === null ? 1 : 0) || q.puntos - p.puntos || (p.a.precio ?? 0) - (q.a.precio ?? 0))
    .filter((x) => {
      if (visto.has(x.a.modeloId) || (porMarca.get(x.a.marcaSlug) ?? 0) >= MAX_MARCA) return false;
      visto.add(x.a.modeloId); porMarca.set(x.a.marcaSlug, (porMarca.get(x.a.marcaSlug) ?? 0) + 1); return true;
    })
    .slice(0, cuantas);
}

/** Varias cosas a la vez (GPS + radar, delantera + trasera…): una de cada, con el precio de todas juntas */
export type Conjunto = { items: Puntuado[]; total: number };

export type ResultadoAcc =
  | { modo: "uno"; tipo: TipoAcc; lista: Puntuado[]; total: number }
  | { modo: "conjunto"; conjuntos: Conjunto[]; total: number };

export function recomendar(todos: Accesorio[], r: RespuestasAcc, cuantas = 5): ResultadoAcc {
  if (r.tipos.length < 2) {
    const tipo = r.tipos[0] ?? "gps";
    const pool = candidatos(todos, tipo, r);
    return { modo: "uno", tipo, lista: mejores(puntuar(tipo, pool, r), cuantas), total: pool.length };
  }
  const pools = r.tipos.map((t) => candidatos(todos, t, r).filter((a) => a.precio !== null));
  const minimos = pools.map((p) => Math.min(...p.map((a) => a.precio!)));
  const suma = (xs: number[]) => xs.reduce((x, y) => x + y, 0);
  const max = r.presupuesto ? r.presupuesto * 100 : Infinity;
  // De cada cosa, solo lo que deja sitio para lo más barato de las demás
  const listas = pools.map((p, i) => mejores(puntuar(r.tipos[i], p.filter((a) => a.precio! + suma(minimos) - minimos[i] <= max), r), 40));
  const conjuntos = listas
    .reduce<Puntuado[][]>((acc, l) => acc.flatMap((c) => l.map((x) => [...c, x])), [[]])
    .map((items) => ({ items, total: suma(items.map((x) => x.a.precio!)), puntos: suma(items.map((x) => x.puntos)) }))
    .filter((c) => c.total <= max)
    .sort((p, q) => q.puntos - p.puntos || p.total - q.total);
  // El primero no se repite (y MAX_MARCA por marca); los demás salen como mucho en dos conjuntos
  const veces = new Map<string, number>();
  const cuenta = (k: string) => veces.get(k) ?? 0;
  const top: Conjunto[] = [];
  for (const { items, total } of conjuntos) {
    const [primero, ...resto] = items.map((x) => x.a);
    const claves = [`m${primero.modeloId}`, `b${primero.marcaSlug}`, ...resto.map((a) => `r${a.modeloId}`)];
    if (cuenta(claves[0]) >= 1 || claves.slice(1).some((k) => cuenta(k) >= 2)) continue;
    claves.forEach((k) => veces.set(k, cuenta(k) + 1));
    top.push({ items, total });
    if (top.length === cuantas) break;
  }
  return { modo: "conjunto", conjuntos: top, total: conjuntos.length };
}

/** Cuántos quedan con lo respondido (contador de la guía) */
export const quedan = (todos: Accesorio[], r: RespuestasAcc) => r.tipos.reduce((s, t) => s + candidatos(todos, t, r).length, 0);

/** Claves de specs que usan el recomendador y la línea «de un vistazo» de la tarjeta. Si se usa una nueva, añadirla */
export const SPECS_GUIA = [
  "alimentacion", "auto_light", "barometric_altimeter", "battery", "battery_hours", "battery_kind", "battery_model", "brake_light", "camera", "climb_profile",
  "controls_radar", "controls_trainer", "daylight_visible_km", "ebike", "elevation_graph", "has_gps", "lumens_estimado", "lumens_max", "maps", "montaje",
  "on_device_routing", "position", "positioning_type", "radar_range_m", "rerouting", "screen", "screen_size_in", "screen_touch", "screen_type", "sensors_supported",
  "structured_workouts", "turn_by_turn", "water_rating",
];
