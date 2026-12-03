// Recomendador de accesorios (propuesta aprobada por Edgar, 3-12-2026). Funciones puras: sin base de datos.
// Solo puntúa con datos de la ficha oficial; un dato que la marca no publica no suma ni resta (y se dice).
// «Fácil de usar» no entra todavía: lo define Edgar.
import type { Accesorio, TipoAcc } from "./tipos";

export type Nivel = "justo" | "apano" | "tope";
export type Uso = "rutas" | "entreno" | "rodar" | "montana";
export type Llevas = "garmin" | "wahoo" | "hammerhead" | "bryton" | "otro" | "nada";
export type Prioridad = "bateria" | "mapas" | "pantalla" | "precio" | "visibilidad";

export type RespuestasAcc = {
  tipos: TipoAcc[];
  nivel?: Nivel;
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
  montana: { label: "Montaña o gravel", hint: "Caminos y pistas: mapas, perfil de subidas y que aguante agua y barro." },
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
/** Textos de nivel y uso según lo que busca: con GPS, los del GPS; solo luces, los de luz */
export const textosPara = (tipos: TipoAcc[]) =>
  tipos.includes("gps") ? { niveles: NIVELES, usos: USOS } : { niveles: NIVELES_LUZ, usos: USOS_LUZ };

export const LLEVAS: Record<Llevas, string> = {
  garmin: "Garmin", wahoo: "Wahoo", hammerhead: "Hammerhead", bryton: "Bryton", otro: "Otra marca", nada: "Nada todavía",
};
export const PRIORIDADES: Record<Prioridad, string> = {
  bateria: "Batería", mapas: "Mapas y navegación", pantalla: "Pantalla grande", precio: "Precio", visibilidad: "Que se me vea bien",
};
/** Qué prioridades tienen sentido según lo que busca (mapas y pantalla, solo GPS; que se te vea, solo luces) */
export const prioridadesPara = (tipos: TipoAcc[]): Prioridad[] =>
  (Object.keys(PRIORIDADES) as Prioridad[]).filter(
    (k) => (k !== "mapas" && k !== "pantalla") || tipos.includes("gps") ? k !== "visibilidad" || tipos.includes("radar") : false,
  );
export const TIPOS: Record<TipoAcc, { label: string; hint: string }> = {
  gps: { label: "Ciclocomputador", hint: "GPS para el manillar: datos, rutas y navegación." },
  radar: { label: "Luz con radar", hint: "Luz trasera que avisa de los coches que vienen por detrás." },
};

/** Tramos de presupuesto según lo que busca (precios reales del catálogo: GPS 24–799 €, luces 24–479 €) */
export function tramos(tipos: TipoAcc[]): (number | null)[] {
  if (tipos.includes("gps") && tipos.includes("radar")) return [300, 500, 800, null];
  if (tipos.includes("radar")) return [100, 200, null];
  return [150, 300, 500, null];
}

/** Preguntas según lo respondido: el nivel decide cuántas (Edgar: «el nivel, sobre el uso de estos aparatos») */
export function pasos(r: RespuestasAcc): ("tipos" | "nivel" | "presupuesto" | "uso" | "llevas" | "prioridades")[] {
  const p: ("tipos" | "nivel" | "presupuesto" | "uso" | "llevas" | "prioridades")[] = ["tipos", "nivel", "presupuesto", "uso"];
  // Qué lleva ya: siempre si solo busca radar (tiene que avisar en su pantalla); si no, desde «me apaño»
  if (r.nivel !== "justo" || (r.tipos.includes("radar") && !r.tipos.includes("gps"))) p.push("llevas");
  if (r.nivel === "tope") p.push("prioridades");
  return p;
}

// ── Datos de la ficha ──
const b = (v: unknown) => v === true;
const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const maxObj = (v: unknown): number | null => {
  if (typeof v === "number") return v;
  if (!v || typeof v !== "object") return null;
  const xs = Object.values(v as Record<string, unknown>).map(n).filter((x): x is number => x !== null);
  return xs.length ? Math.max(...xs) : null;
};
const bateriaGps = (s: Record<string, unknown>) => maxObj((s.battery as { hours?: unknown } | undefined)?.hours);
const bateriaRadar = (s: Record<string, unknown>) => maxObj(s.battery_hours);
const pantalla = (s: Record<string, unknown>) => n((s.screen as { size_in?: unknown } | undefined)?.size_in);

type Rasgo = { clave: string; texto: (a: Accesorio) => string; valor: (a: Accesorio) => number | boolean | null; mas: "alto" | "bajo" | "si" };

const RASGOS: Record<TipoAcc, Rasgo[]> = {
  gps: [
    { clave: "bateria", mas: "alto", valor: (a) => bateriaGps(a.specs), texto: (a) => `hasta ${bateriaGps(a.specs)} h de batería` },
    { clave: "mapas", mas: "si", valor: (a) => b(a.specs.maps), texto: () => "mapas en el aparato" },
    { clave: "navegacion", mas: "si", valor: (a) => b(a.specs.turn_by_turn) || b(a.specs.on_device_routing) || null, texto: () => "navegación giro a giro" },
    { clave: "recalcula", mas: "si", valor: (a) => b(a.specs.rerouting), texto: () => "recalcula la ruta si te sales" },
    { clave: "entrenos", mas: "si", valor: (a) => b(a.specs.structured_workouts), texto: () => "entrenos estructurados" },
    { clave: "rodillo", mas: "si", valor: (a) => b(a.specs.controls_trainer), texto: () => "controla el rodillo" },
    { clave: "sensores", mas: "alto", valor: (a) => (Array.isArray(a.specs.sensors_supported) ? a.specs.sensors_supported.length : null), texto: () => "muchos tipos de sensores" },
    { clave: "subidas", mas: "si", valor: (a) => b(a.specs.climb_profile), texto: () => "perfil de las subidas" },
    { clave: "altimetro", mas: "si", valor: (a) => b(a.specs.barometric_altimeter), texto: () => "altímetro barométrico" },
    { clave: "agua", mas: "si", valor: (a) => (a.specs.water_rating ? true : null), texto: (a) => `resistente al agua (${a.specs.water_rating})` },
    { clave: "pantalla", mas: "alto", valor: (a) => pantalla(a.specs), texto: (a) => `pantalla de ${String(pantalla(a.specs)).replace(".", ",")}″` },
    { clave: "color", mas: "si", valor: (a) => b((a.specs.screen as { color?: unknown } | undefined)?.color), texto: () => "pantalla en color" },
    { clave: "radar", mas: "si", valor: (a) => b(a.specs.controls_radar), texto: () => "avisa del radar trasero" },
    { clave: "barato", mas: "bajo", valor: (a) => (a.precio !== null ? a.precio : null), texto: () => "de los más baratos" },
  ],
  radar: [
    { clave: "alcance", mas: "alto", valor: (a) => n(a.specs.radar_range_m), texto: (a) => `detecta coches a ${a.specs.radar_range_m} m` },
    { clave: "bateria", mas: "alto", valor: (a) => bateriaRadar(a.specs), texto: (a) => `hasta ${bateriaRadar(a.specs)} h de batería` },
    { clave: "luz", mas: "alto", valor: (a) => n(a.specs.lumens_max), texto: (a) => `${a.specs.lumens_max} lúmenes` },
    { clave: "dia", mas: "alto", valor: (a) => n(a.specs.daylight_visible_km), texto: (a) => `se ve de día a ${String(a.specs.daylight_visible_km).replace(".", ",")} km` },
    { clave: "freno", mas: "si", valor: (a) => b(a.specs.brake_light), texto: () => "luz de freno" },
    { clave: "camara", mas: "si", valor: (a) => b(a.specs.camera), texto: () => "cámara integrada" },
    { clave: "agua", mas: "si", valor: (a) => (a.specs.water_rating ? true : null), texto: (a) => `resistente al agua (${a.specs.water_rating})` },
    { clave: "auto", mas: "si", valor: (a) => b(a.specs.auto_light), texto: () => "se enciende y apaga sola" },
    { clave: "barato", mas: "bajo", valor: (a) => (a.precio !== null ? a.precio : null), texto: () => "de los más baratos" },
  ],
};

const PESOS_USO: Record<TipoAcc, Record<Uso, Record<string, number>>> = {
  gps: {
    rutas: { bateria: 3, mapas: 2, navegacion: 2, recalcula: 1.5, radar: 0.5 },
    entreno: { entrenos: 3, rodillo: 2, sensores: 2, subidas: 1, bateria: 0.5 },
    rodar: { barato: 3, bateria: 1, color: 1, radar: 1 },
    montana: { mapas: 2.5, recalcula: 2, subidas: 1.5, altimetro: 1, agua: 1, bateria: 1 },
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
  if (r.nivel === "justo") add("barato", 1);
  if (r.nivel === "tope" && tipo === "gps") { add("sensores", 1); add("entrenos", 1); }
  // Luces: «que avise en mi GPS o en el móvil» → que se encienda sola; «la más completa» → alcance, batería, freno, cámara
  if (r.nivel === "apano" && tipo === "radar") add("auto", 1);
  if (r.nivel === "tope" && tipo === "radar") { add("alcance", 1); add("bateria", 1); add("freno", 0.5); add("camara", 1); }
  for (const p of r.prioridades) {
    if (p === "bateria") add("bateria", 2);
    if (p === "precio") add("barato", 2);
    if (p === "mapas" && tipo === "gps") { add("mapas", 2); add("navegacion", 1); }
    if (p === "pantalla" && tipo === "gps") { add("pantalla", 2); add("color", 1); }
    if (p === "visibilidad" && tipo === "radar") { add("luz", 2); add("dia", 1.5); }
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
    if (x.mas === "si") continue;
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
      else {
        const [lo, hi] = rango.get(x.clave) ?? [0, 0];
        const t = hi > lo ? ((v as number) - lo) / (hi - lo) : 0.5;
        f = x.mas === "alto" ? t : 1 - t;
      }
      puntos += w[x.clave] * f;
      if (f >= 0.6) aportes.push([w[x.clave] * f, x.texto(a)]);
    }
    // Ya lleva esa marca: sigue en su ecosistema (sensores, app, menús que ya conoce)
    if (tipo === "gps" && r.llevas && r.llevas === a.marcaSlug) { puntos += 1; aportes.push([1, `sigues con ${a.marca}, que ya conoces`]); }
    return { a, puntos, porque: aportes.sort((p, q) => q[0] - p[0]).slice(0, 3).map(([, t]) => t), noPublica };
  });
}

const enPresupuesto = (a: Accesorio, euros: number | null | undefined) => (euros ? a.precio !== null && a.precio <= euros * 100 : true);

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

export type Pareja = { gps: Puntuado; radar: Puntuado; total: number; aviso: string | null };

export type ResultadoAcc =
  | { modo: "uno"; tipo: TipoAcc; lista: Puntuado[]; total: number }
  | { modo: "pareja"; parejas: Pareja[]; total: number };

/**
 * Compatibilidad radar ↔ GPS (Edgar, 3-12-2026, probado en la vida real): en general se conectan; entre marcas distintas
 * suele saltar un aviso al emparejarlos (p. ej. Garmin + Coospo). No se filtra: se avisa.
 */
export function avisoCompat(gps: { slug: string; nombre: string } | null, radar: { slug: string; nombre: string }, tuyo: boolean): string | null {
  if (!gps || gps.slug === "nada" || gps.slug === radar.slug) return null;
  const quien = tuyo ? (gps.slug === "otro" ? "tu ciclocomputador" : `tu ${gps.nombre}`) : `el ${gps.nombre}`;
  return `Se entienden: ${radar.nombre} avisa en ${quien}. Al emparejar marcas distintas (por ejemplo, un Garmin con un radar Coospo) es normal que la pantalla muestre un aviso: lo aceptas y listo, el radar te avisa igual. Lo hemos probado nosotros.`;
}

/** Aviso para lo que ya lleva (respuesta «¿Qué llevas ya?») */
export const avisoLlevas = (llevas: Llevas | undefined, radar: Accesorio) =>
  llevas ? avisoCompat({ slug: llevas, nombre: LLEVAS[llevas] }, { slug: radar.marcaSlug, nombre: radar.marca }, true) : null;

export function recomendar(todos: Accesorio[], r: RespuestasAcc, cuantas = 5): ResultadoAcc {
  const de = (t: TipoAcc) => todos.filter((a) => a.tipo === t);
  if (r.tipos.includes("gps") && r.tipos.includes("radar")) {
    const g = mejores(puntuar("gps", de("gps").filter((a) => enPresupuesto(a, r.presupuesto)), r).filter((x) => x.a.precio !== null), 8);
    const d = mejores(puntuar("radar", de("radar").filter((a) => enPresupuesto(a, r.presupuesto)), r).filter((x) => x.a.precio !== null), 8);
    const parejas: Pareja[] = [];
    for (const x of g) for (const y of d) {
      const total = (x.a.precio ?? 0) + (y.a.precio ?? 0);
      if (r.presupuesto && total > r.presupuesto * 100) continue;
      parejas.push({ gps: x, radar: y, total, aviso: avisoCompat({ slug: x.a.marcaSlug, nombre: x.a.marca }, { slug: y.a.marcaSlug, nombre: y.a.marca }, false) });
    }
    parejas.sort((p, q) => q.gps.puntos + q.radar.puntos - (p.gps.puntos + p.radar.puntos) || p.total - q.total);
    const visto = new Set<number>();
    const porMarca = new Map<string, number>();
    const top = parejas.filter((p) => {
      const m = p.gps.a.marcaSlug;
      if (visto.has(p.gps.a.modeloId) || (porMarca.get(m) ?? 0) >= MAX_MARCA) return false;
      visto.add(p.gps.a.modeloId); porMarca.set(m, (porMarca.get(m) ?? 0) + 1); return true;
    }).slice(0, cuantas);
    return { modo: "pareja", parejas: top, total: parejas.length };
  }
  const tipo = r.tipos[0] ?? "gps";
  const pool = de(tipo).filter((a) => enPresupuesto(a, r.presupuesto));
  return { modo: "uno", tipo, lista: mejores(puntuar(tipo, pool, r), cuantas), total: pool.length };
}

/** Cuántos quedan con lo respondido (contador de la guía) */
export function quedan(todos: Accesorio[], r: RespuestasAcc) {
  return todos.filter((a) => r.tipos.includes(a.tipo) && enPresupuesto(a, r.presupuesto)).length;
}
