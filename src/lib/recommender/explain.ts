// "Por qué esta bici": su papel en la lista, a favor (hasta 5) y en contra (al menos 1, hasta 3), y una explicación
// larga para la ficha. Cada punto dice respecto a qué: lo que pediste, la n.º 1, tu presupuesto o las de su tipo.
// El lenguaje cambia según el tipo de Roodador: palabras para el novato, datos para el experto.
// Todo sale de datos publicados; lo que falta se dice, no se rellena.
import type { Bike } from "../catalog/types";
import { label } from "../format";
import type { RoleKey } from "./index";
import { hasGrupo, hasPlatos } from "./filters";
import { NO_MINE, type Mine } from "./mine";
import { grupoFor, GRUPOS, LEVELS, platoFor, PLATOS, PRIORITIES, superior, type Answers, type LevelKey, type PriorityKey, usoCiudad } from "./questions";
import type { ScoreKey, Scored } from "./score";
import { weightIsEstimated, weightOf } from "./requisitos";
import { effectivePriorities, geometryDistance, recorridoFor, travelOf } from "./score";
import { STANDOVER_MARGIN_MM } from "./sizing";
import { TIER_LABELS } from "./tiers";
import { CONS, PROS } from "./weights";

export type Explanation = {
  /** Una línea bajo el papel: por qué está en la lista */
  why: string;
  /** A favor: hasta 5, lo que responde a lo que pidió primero */
  pros: string[];
  /** En contra: al menos 1 y hasta 3 */
  cons: string[];
  /** Explicación larga, en párrafos, para la ficha */
  story: string[];
};

const eur = (cents: number) =>
  new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 0, useGrouping: "always" }).format(cents / 100);
const metres = (cm: number) => (cm / 100).toLocaleString("es-ES", { useGrouping: "always", minimumFractionDigits: 2 }) + " m";
const kg = (g: number) => (g / 1000).toLocaleString("es-ES", { useGrouping: "always", maximumFractionDigits: 1 }) + " kg";
/** «talla M» o, si la marca ya la llama así, «Talla única» tal cual (no «talla Talla única») */
const UNICA = /^(única|unica|único|unico|one size|onesize|uni|os|tamaño único|talla única)$/i;
const talla = (label: string) => {
  const l = label.trim();
  if (UNICA.test(l)) return "talla única";
  return /^talla\b/i.test(l) ? l.replace(/^talla/i, "talla") : `talla ${l}`;
};
const Talla = (label: string) => capitalize(talla(label));

/** Peso de una bici para los textos: «12,4 kg» o, si la marca no lo publica, «12,4 kg (estimado)» */
const kgB = (b: Bike) => {
  const g = weightOf(b);
  return g === null ? "" : `${kg(g)}${weightIsEstimated(b) ? " (estimado)" : ""}`;
};
/** «7 de cada 10 bicis de su tipo»: se entiende mejor que un porcentaje (Edgar, 28-12-2026) */
const cuantas = (v: number, cuales: string) => {
  const n = Math.round(v * 10);
  return n >= 10 ? `casi todas las ${cuales}` : n < 1 ? `muy pocas ${cuales}` : `${n} de cada 10 ${cuales}`;
};
const DE_SU_TIPO = "bicis de su tipo";
const TUYAS = "bicis que te encajan";
/** Los más baratos, de un solo lado, valían 350–380 € en tiendas españolas (Mantel, 28-12-2026) */
const POTENCIOMETRO = "Potenciómetro de serie: comprarlo aparte cuesta desde unos 350 €";
const dec = (n: number) => n.toLocaleString("es-ES", { useGrouping: "always", maximumFractionDigits: 1 });
const capitalize = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
/** Primera letra en minúscula, salvo nombres propios (marca de la bici, grupos y siglas) */
const PROPER = /^(Shimano|SRAM|Campagnolo|microSHIFT|Enviolo|Pinion|Bosch|Yamaha|Brose|Fazua|TQ|[A-Z]{2,}|\d)/;
const uncap = (t: string, brand = "") => (PROPER.test(t) || (brand && t.startsWith(brand)) ? t : t.charAt(0).toLowerCase() + t.slice(1));
const listJoin = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} y ${xs.at(-1)}` : (xs[0] ?? ""));

/** El mismo dato dicho según el tipo de Roodador */
type Voice = Record<LevelKey, string>;
const say = (a: Answers, v: Voice) => v[a.nivel];
const words = (a: Answers) => a.nivel === "novato" || a.nivel === "curioso";

/** Cómo se nombra lo que pidió en «Pediste …:» */
const ASKED: Record<PriorityKey | "ahorro", string> = {
  comodidad: "comodidad",
  ligereza: "ligereza",
  componentes: "buenos componentes",
  ahorro: "gastar lo justo",
  versatilidad: "versatilidad",
  autonomia: "autonomía",
  ciudad: "que venga lista para ciudad",
};
const chose = (a: Answers, key: ScoreKey): key is PriorityKey | "ahorro" =>
  key === "ahorro" ? a.manda === "bolsillo" : (a.prioridades as string[]).includes(key);
const asked = (a: Answers, key: ScoreKey, text: string, brand = "") => (chose(a, key) ? `Pediste ${ASKED[key]}: ${uncap(text, brand)}` : text);

const ciudadKit = (b: Bike) =>
  ([
    [b.specs.lights, "luces"],
    [b.specs.fenders, "guardabarros"],
    [b.specs.rack, "portabultos"],
    [b.specs.kickstand, "caballete"],
  ] as const);

/** Quien compite o eligió «carretera rápida» quiere una postura deportiva: no se le avisa de ella */
const wantsSpeed = (a: Answers) => effectivePriorities(a).has("rendimiento") || a.uso === "carretera-rapida";
/** «plato de 34 con piñón de 34»: el más fácil que lleva */
const desarrollo = (b: Bike) =>
  `plato de ${Math.min(...b.specs.chainrings!.match(/\d+/g)!.map(Number))} con piñón de ${Math.max(...b.specs.cassetteRange!.match(/\d+/g)!.map(Number))}`;
const sportBike = (b: Bike) => b.category !== "bici-urbana" && b.category !== "bici-infantil";
const avg = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null);
const tierName = (t: number) => TIER_LABELS[t];

type Tagged = { key: string; text: string };

/** Lo que comparten todas las explicaciones de una misma lista */
type Ctx = { a: Answers; group: Scored[]; top: Scored; avgWeightG: number | null; mine: Mine };

// ───────────────────────────── A favor ─────────────────────────────

function weightPro(r: Scored, c: Ctx): string | null {
  const w = weightOf(r.bike);
  const p = r.bike.pct.weightAny;
  if (w === null || p === null || p > 0.4) return null;
  const diff = c.avgWeightG !== null ? c.avgWeightG - w : 0;
  const peso = kgB(r.bike);
  return asked(
    c.a,
    "ligereza",
    say(c.a, {
      novato: "Es de las más ligeras por este dinero: lo notarás en las subidas",
      curioso: `Pesa ${peso}: de las más ligeras por este dinero`,
      avanzado: diff >= 200 ? `${peso}, ${kg(diff)} menos que la media de tus opciones` : `Pesa ${peso}: ${cuantas(1 - p, DE_SU_TIPO)} pesan más`,
      experto: `${peso}: ${cuantas(1 - p, DE_SU_TIPO)} pesan más`,
    }),
  );
}

function groupsetPro(r: Scored, c: Ctx): string | null {
  const { specs: s, tier } = r.bike;
  if (!s.groupset || tier === null || (tier < 3 && !chose(c.a, "componentes"))) return null;
  const elec = s.shifting === "electronico";
  const hydraulic = s.brakes === "disco_hidraulico";
  return asked(
    c.a,
    "componentes",
    say(c.a, {
      novato: `${elec ? "Cambio electrónico: las marchas entran con un botón, sin fallos" : `Cambio ${s.groupset}, de gama ${tierName(tier)}`}${hydraulic ? ", y frenos de disco que frenan bien con lluvia" : ""}`,
      curioso: `${s.groupset}${elec ? " electrónico" : ""}, gama ${tierName(tier)}${hydraulic ? ", con frenos de disco hidráulicos" : ""}`,
      avanzado: `${s.groupset}${elec ? " electrónico" : ""}: gama ${tierName(tier)}${hydraulic ? " y frenos de disco hidráulicos" : ""}`,
      experto: `${s.groupset}${elec ? ` electrónico${s.shiftingSystem && s.shiftingSystem !== "electronico_otro" ? ` (${s.shiftingSystem.toUpperCase()})` : ""}` : ""}${s.speeds ? ` ${s.speeds}v` : ""}${hydraulic ? " + disco hidráulico" : ""}`,
    }),
  );
}

function posturePro(r: Scored, c: Ctx, sporty: boolean): string | null {
  const u = r.uprightPct;
  if (u === null) return null;
  if (sporty && u <= 0.4) {
    return say(c.a, {
      novato: "Postura deportiva: vas más estirado y más rápido",
      curioso: "Postura deportiva, de las más rápidas entre las que encajan contigo",
      avanzado: `Postura deportiva: vas más agachado que en ${cuantas(1 - u, TUYAS)}, y eso corta mejor el viento`,
      experto: `Geometría de competición: más baja y estirada que ${cuantas(1 - u, TUYAS)}`,
    });
  }
  if (!sporty && u >= 0.6) {
    return asked(
      c.a,
      "comodidad",
      say(c.a, {
        novato: "Vas más erguido: menos peso en la espalda y las manos",
        curioso: "Postura erguida: de las más cómodas entre las que encajan contigo",
        avanzado: `Vas más erguido que en ${cuantas(u, TUYAS)}, con menos carga en espalda y manos`,
        experto: `Geometría relajada: más alta y corta que ${cuantas(u, TUYAS)}`,
      }),
    );
  }
  return null;
}

function sizePro(r: Scored, c: Ctx): string | null {
  const { sizeFit, bike } = r;
  if (sizeFit.fit !== "oficial") return null;
  const z = sizeFit.size;
  const range = z.heightMin && z.heightMax ? ` (${metres(z.heightMin)}–${metres(z.heightMax)})` : "";
  const geo = z.stackMm && z.reachMm ? ` · stack ${z.stackMm} / reach ${z.reachMm} mm` : "";
  return say(c.a, {
    novato: `${Talla(z.label)}: según ${bike.brand}, es la tuya`,
    curioso: `${Talla(z.label)} para ${metres(c.a.altura)}, según la tabla de ${bike.brand}`,
    avanzado: `${Talla(z.label)} según la tabla de ${bike.brand}${range}`,
    experto: `${Talla(z.label)} (tabla de ${bike.brand})${geo}`,
  });
}

/** Lo que gana frente a la n.º 1 (para las demás) */
function vsTopPros(r: Scored, c: Ctx): Tagged[] {
  const out: Tagged[] = [];
  const b = r.bike;
  const t = c.top.bike;
  if (b.tier !== null && t.tier !== null && b.tier > t.tier && b.specs.groupset)
    out.push({ key: "componentes", text: `Frente a la n.º 1: pasas de gama ${tierName(t.tier)} a gama ${tierName(b.tier)} (${b.specs.groupset})` });
  if (b.specs.shifting === "electronico" && t.specs.shifting === "mecanico")
    out.push({ key: "cambio", text: "Cambio electrónico; la n.º 1 lo lleva mecánico" });
  const bw = weightOf(b);
  const tw = weightOf(t);
  if (bw !== null && tw !== null && tw - bw >= 300)
    out.push({ key: "ligereza", text: asked(c.a, "ligereza", `${kg(tw - bw)} más ligera que la n.º 1 (${kgB(b)})`) });
  const diff = t.priceCents - b.priceCents;
  if (diff >= 10000) out.push({ key: "precio", text: `${eur(diff)} más barata que la n.º 1` });
  if (b.electric && b.specs.batteryWh !== null && t.specs.batteryWh !== null && b.specs.batteryWh - t.specs.batteryWh >= 50)
    out.push({ key: "autonomia", text: `Batería de ${b.specs.batteryWh} Wh: ${b.specs.batteryWh - t.specs.batteryWh} Wh más que la n.º 1` });
  const tyresMatter = ["gravel", "montana", "montana-suave", "montana-tecnica", "paseo", "ciudad-paseo"].includes(c.a.uso) || effectivePriorities(c.a).has("versatilidad");
  if (tyresMatter && b.specs.maxTyreWidthMm !== null && t.specs.maxTyreWidthMm !== null && b.specs.maxTyreWidthMm - t.specs.maxTyreWidthMm >= 4)
    out.push({ key: "versatilidad", text: `Admite cubiertas de hasta ${b.specs.maxTyreWidthMm} mm (la n.º 1, hasta ${t.specs.maxTyreWidthMm})` });
  return out;
}

/** Lo único en lo que la n.º 1 gana a todas las demás de la lista */
function topUniquePros(c: Ctx): Tagged[] {
  const others = c.group.filter((r) => r !== c.top);
  if (!others.length) return [];
  const b = c.top.bike;
  const n = c.group.length;
  const out: Tagged[] = [];
  if (b.specs.shifting === "electronico" && others.every((o) => o.bike.specs.shifting === "mecanico"))
    out.push({ key: "cambio", text: `La única de tus ${n} opciones con cambio electrónico` });
  if (b.specs.powerMeter && sportBike(b) && others.every((o) => !o.bike.specs.powerMeter))
    out.push({ key: "potencia", text: `La única de tus ${n} opciones con potenciómetro de serie` });
  const bw = weightOf(b);
  if (bw !== null && others.every((o) => (weightOf(o.bike) ?? -1) > bw))
    out.push({ key: "ligereza", text: asked(c.a, "ligereza", `La más ligera de tus ${n} opciones (${kgB(b)})`) });
  if (b.category !== "bici-infantil" && others.every((o) => o.bike.quality.total < b.quality.total))
    out.push({ key: "calidad", text: `La mejor calidad-precio de tus ${n} opciones: ${dec(b.quality.total)}/10${b.quality.ejemplo ? `, ${b.quality.ejemplo}` : ""}` });
  return out;
}

/** Lo que destaca respecto a lo que pidió (o a lo que se busca para su tipo de Roodador) */
function priorityPros(r: Scored, c: Ctx): Tagged[] {
  const out: { w: number; t: Tagged }[] = [];
  const pr = effectivePriorities(c.a);
  const push = (key: string, w: number, text: string | null) => {
    if (text) out.push({ w, t: { key, text } });
  };
  for (const [key, w] of pr) {
    const v = r.parts[key];
    if (v === null || v === undefined) continue;
    const s = r.bike.specs;
    // Lo que el usuario eligió va por delante de lo implícito
    const weight = w * (chose(c.a, key) ? 2 : 1) * Math.max(v, 0.1);
    switch (key) {
      case "ligereza":
        push("ligereza", weight, weightPro(r, c));
        break;
      case "componentes":
        push("componentes", weight, v >= 0.5 ? groupsetPro(r, c) : null);
        break;
      case "comodidad":
        push("postura", weight, posturePro(r, c, false));
        break;
      case "rendimiento":
        push("postura", weight, posturePro(r, c, true));
        break;
      case "ahorro": {
        const margin = c.a.presupuesto * 100 - r.bike.priceCents;
        push("precio", weight, margin >= 10000 ? asked(c.a, "ahorro", `Te deja ${eur(margin)} de margen en tu presupuesto`) : null);
        break;
      }
      case "versatilidad": {
        const bits = [
          s.tyreWidthMm ? `cubiertas de ${s.tyreWidthMm} mm` : null,
          s.maxTyreWidthMm ? `admite hasta ${s.maxTyreWidthMm} mm` : null,
          s.tubeless ? "tubeless" : null,
        ].filter(Boolean) as string[];
        push("versatilidad", weight, v >= 0.6 && bits.length ? asked(c.a, "versatilidad", capitalize(bits.join(", "))) : null);
        break;
      }
      case "autonomia":
        push(
          "autonomia",
          weight,
          v >= 0.6 && s.batteryWh
            ? asked(c.a, "autonomia", `Batería de ${s.batteryWh} Wh${s.rangeKm ? ` (hasta ${s.rangeKm} km según ${r.bike.brand})` : ""}, de las grandes de su tipo`)
            : null,
        );
        break;
      case "ciudad": {
        const kit = ciudadKit(r.bike).filter(([has]) => has).map(([, n]) => n);
        push("ciudad", weight, kit.length >= 2 ? asked(c.a, "ciudad", `Viene con ${listJoin(kit)} de serie`) : null);
        break;
      }
      case "aero":
        push("aero", weight, v === 1 ? say(c.a, {
          novato: "Bici aero: pensada para ir rápido en llano",
          curioso: "Bici aero: pensada para ir rápido en llano",
          avanzado: "Cuadro aero: para rodar rápido en llano, como pediste",
          experto: `Plataforma ${r.bike.specs.discipline === "triatlon" ? "de triatlón" : "aero"}: para llano y velocidad sostenida`,
        }) : null);
        break;
      case "alcance": {
        const km = s.rangeKm;
        push("alcance", weight * 2, km !== null && c.a.salida && v >= 0.6 ? `Según ${r.bike.brand}, hasta ${km} km: ${v === 1 ? "de sobra" : "justo"} para tus ${c.a.salida} km por salida` : null);
        break;
      }
      case "par":
        push("par", weight, v >= 0.6 && s.motorTorqueNm ? say(c.a, {
          novato: `Motor de ${s.motorTorqueNm} Nm: sube las cuestas sin esfuerzo`,
          curioso: `Motor de ${s.motorTorqueNm} Nm: sube las cuestas sin esfuerzo`,
          avanzado: `Motor de ${s.motorTorqueNm} Nm de par: de los fuertes para cuestas`,
          experto: `${s.motorBrand ? `${s.motorBrand}, ` : ""}${s.motorTorqueNm} Nm de par`,
        }) : null);
        break;
      case "plegable":
        push("plegable", weight, v === 1 ? "Plegable: la subes por las escaleras o la metes en el tren sin problema" : null);
        break;
      case "recorrido": {
        const t = travelOf(s);
        const pide = recorridoFor(c.a);
        push("recorrido", weight, v >= 0.8 && t && pide ? `${t} mm de suspensión: lo que pide «${pide.label}»` : null);
        break;
      }
      case "telescopica":
        push("telescopica", weight, v === 1 ? say(c.a, {
          novato: "Tija telescópica: bajas el sillín con un botón para las bajadas",
          curioso: "Tija telescópica: bajas el sillín con un botón para las bajadas",
          avanzado: "Tija telescópica de serie",
          experto: "Tija telescópica de serie",
        }) : null);
        break;
      case "cargo":
        push("cargo", weight * 2, v === 1 ? "Bici de carga: para la compra o para llevar a los niños" : null);
        break;
      case "alforjas":
        push("alforjas", weight, v === 1 ? "Portabultos de serie: lista para las alforjas" : null);
        break;
      case "cargable":
        push("cargable", weight, v >= 0.7 ? `Pesa ${kgB(r.bike)}: fácil de subir en brazos al tren o por escaleras` : null);
        break;
      case "desarrollo":
        push("desarrollo", weight, v >= 0.75 ? say(c.a, {
          novato: "Marchas fáciles para subir puertos",
          curioso: "Marchas fáciles para subir puertos",
          avanzado: `Desarrollo fácil para subir: ${desarrollo(r.bike)}`,
          experto: `Desarrollo fácil para subir: ${desarrollo(r.bike)}`,
        }) : null);
        break;
      case "presupuesto":
        break; // no es un mérito que contar: solo ordena
      case "geometria":
        break; // va en mineLines
      case "potencia":
        push(
          "potencia",
          weight,
          v === 1
            ? say(c.a, {
                novato: "Trae potenciómetro: mide la fuerza que haces al pedalear",
                curioso: POTENCIOMETRO,
                avanzado: POTENCIOMETRO,
                experto: POTENCIOMETRO,
              })
            : null,
        );
        break;
    }
  }
  return out.sort((x, y) => y.w - x.w).map((x) => x.t);
}

/** El primer «a favor»: lo que justifica su papel en la lista */
function rolePros(r: Scored, role: RoleKey, c: Ctx): Tagged[] {
  const margin = c.a.presupuesto * 100 - r.bike.priceCents;
  switch (role) {
    case "ahorro":
      return [{ key: "precio", text: `Te deja ${eur(margin)} de margen: ${eur(c.top.bike.priceCents - r.bike.priceCents)} menos que la n.º 1` }];
    case "comoda": {
      const t = posturePro(r, c, false);
      return t ? [{ key: "postura", text: t }] : [];
    }
    case "deportiva": {
      const t = posturePro(r, c, true);
      return t ? [{ key: "postura", text: t }] : [];
    }
    default:
      return [];
  }
}

/** Frente a su bici actual (o al stack y reach que nos dio): lo que gana y lo que pierde */
function mineLines(r: Scored, c: Ctx): { pros: Tagged[]; cons: Tagged[] } {
  const pros: Tagged[] = [];
  const cons: Tagged[] = [];
  const m = c.mine;
  const b = r.bike;
  const tu = m.label ? `tu ${m.label}` : "la tuya";
  const bw = weightOf(b);
  if (bw !== null && m.weightG !== null) {
    const d = m.weightG - bw;
    if (d >= 200) pros.push({ key: "ligereza", text: `${kg(d)} menos que ${tu} (${kgB(b)} frente a ${kg(m.weightG)})` });
    else if (d <= -300) cons.push({ key: "ligereza", text: `Pesa ${kg(-d)} más que ${tu}` });
  }
  if (b.tier !== null && m.tier !== null) {
    if (b.tier > m.tier) pros.push({ key: "componentes", text: `Subes de gama ${tierName(m.tier)} a ${tierName(b.tier)} respecto a ${tu}` });
    else if (b.tier < m.tier) cons.push({ key: "componentes", text: `Grupo de gama más baja que ${tu} (${tierName(b.tier)} frente a ${tierName(m.tier)})` });
  }
  if (b.specs.shifting === "electronico" && m.electronic === false) pros.push({ key: "cambio", text: `Pasas a cambio electrónico (${tu} lo lleva mecánico)` });
  if (b.specs.shifting === "mecanico" && m.electronic === true) cons.push({ key: "cambio", text: `Cambio mecánico: ${tu} lo lleva electrónico` });
  if (b.specs.powerMeter && m.powerMeter === false && sportBike(b)) pros.push({ key: "potencia", text: `Potenciómetro de serie, que ${tu} no tiene` });
  const d = geometryDistance(r.sizeFit.size, m.ref);
  if (d !== null && m.ref) {
    const ds = r.sizeFit.size.stackMm! - m.ref.stackMm!;
    const dr = r.sizeFit.size.reachMm! - m.ref.reachMm!;
    const mm = (n: number) => `${n > 0 ? "+" : ""}${Math.round(n)} mm`;
    if (d <= 15) pros.push({ key: "geometria", text: `Geometría casi igual que ${tu}: stack ${mm(ds)}, reach ${mm(dr)} en la ${talla(r.sizeFit.size.label)}` });
    else if (d >= 30)
      cons.push({
        key: "geometria",
        text: `Geometría distinta de ${tu}: stack ${mm(ds)}, reach ${mm(dr)} en la ${talla(r.sizeFit.size.label)}${ds <= 0 && dr >= 0 ? " (irás más estirado)" : ds >= 0 && dr <= 0 ? " (irás más erguido)" : ""}`,
      });
  }
  return { pros, cons };
}

function buildPros(r: Scored, role: RoleKey, c: Ctx): string[] {
  const list: Tagged[] = [...rolePros(r, role, c)];
  // Frente a su bici actual va por delante: es su referencia
  list.push(...mineLines(r, c).pros);
  const platos = platoFor(c.a);
  if (platos && hasPlatos(r.bike, platos)) {
    const medida = r.bike.specs.chainrings;
    list.push({ key: "platos", text: `${platos === "uno" || platos === "dos" ? `${PLATOS[platos].label}${medida ? ` (${medida})` : ""}` : `Platos ${platos}`}, como pediste` });
  }
  // Pidió un grupo y esta lleva uno superior de la misma marca: se dice, para que no parezca un error
  const pedidos = grupoFor(c.a).filter((k) => superior(k) && hasGrupo(r.bike, k)).map((k) => GRUPOS[k]);
  const g = r.bike.specs.groupset;
  if (g && pedidos.length && !pedidos.some((p) => p.label.includes(g.replace(/^SRAM /, ""))))
    list.push({ key: "componentes", text: `${g}: superior al ${pedidos[0].label} que pediste` });
  if (r === c.top) list.push(...topUniquePros(c));
  else list.push(...vsTopPros(r, c));
  list.push(...priorityPros(r, c).filter((t) => !(role === "deportiva" && t.key === "postura")));
  if (r.bike.specs.powerMeter && sportBike(r.bike)) list.push({ key: "potencia", text: POTENCIOMETRO });
  // El grupo, aunque no lo pidiera, si es de gama media o más
  const gs = groupsetPro(r, c);
  if (gs) list.push({ key: "componentes", text: gs });
  if (r.bike.category !== "bici-infantil" && r.bike.quality.total >= 7)
    list.push({ key: "calidad", text: `Calidad-precio ${dec(r.bike.quality.total)}/10: ${r.bike.quality.ejemplo ?? "trae más de lo normal a su precio"}` });
  const size = sizePro(r, c);
  if (size) list.push({ key: "talla", text: size });
  const out: Tagged[] = [];
  // Si hay que subirla en brazos, su peso de verdad ya lo dice «cargable»: fuera la comparación de ligereza
  const sinRepetir = list.some((t) => t.key === "cargable") ? list.filter((t) => t.key !== "ligereza") : list;
  for (const t of sinRepetir) if (!out.some((x) => x.key === t.key)) out.push(t);
  return out.slice(0, PROS.max).map((t) => t.text);
}

// ───────────────────────────── En contra ─────────────────────────────

/** Lo que hay que saber de la bici en sí, sin compararla. */
function absoluteCons(r: Scored, a: Answers): Tagged[] {
  const { bike, sizeFit } = r;
  const s = bike.specs;
  const cons: Tagged[] = [];
  if (r.falta?.length) cons.push({ key: "falta", text: `No cumple todo lo que pediste: ${listJoin(r.falta)}` });
  if (r.overBudget) cons.push({ key: "precio", text: `${eur(bike.priceCents - a.presupuesto * 100)} por encima de tu presupuesto` });
  if (r.clearanceMm !== null && r.clearanceMm < 0) {
    cons.push({ key: "talla", text: `Con tu entrepierna no pasas por encima del tubo en la ${talla(sizeFit.size.label)}` });
  } else if (r.clearanceMm !== null && r.clearanceMm < STANDOVER_MARGIN_MM) {
    cons.push({ key: "talla", text: `Holgura justa sobre el tubo (${Math.round(r.clearanceMm / 10)} cm)` });
  }
  if (sizeFit.fit === "entre") {
    cons.push({
      key: "talla",
      text: sizeFit.alternative
        ? `Estás entre la talla ${sizeFit.size.label} y la ${sizeFit.alternative.label}: pruébala antes de comprar`
        : `Tu altura queda justo en el límite de la ${talla(sizeFit.size.label)}: pruébala antes de comprar`,
    });
  }
  if (sizeFit.fit === "estimada") cons.push({ key: "talla", text: `${bike.brand} no publica tabla de tallas: la talla es estimada` });
  if (sizeFit.fit === "unica") cons.push({ key: "talla", text: `Talla única: ${bike.brand} no publica para qué alturas; pruébala antes de comprar` });
  const pr = effectivePriorities(a);
  if (pr.has("alcance") && bike.electric && s.rangeKm === null)
    cons.push({ key: "alcance", text: `${bike.brand} no publica la autonomía${s.batteryWh ? `: con ${s.batteryWh} Wh, compruébala para tus ${a.salida} km` : ""}` });
  if (!usoCiudad(a.uso) && a.uso !== "infantil") {
    if (s.brakes === "llanta") cons.push({ key: "frenos", text: "Frenos de llanta: frenan peor con lluvia que los de disco" });
    if (s.brakes === "disco_mecanico") cons.push({ key: "frenos", text: "Frenos de disco mecánicos: menos potentes que los hidráulicos" });
  }
  if (usoCiudad(a.uso)) {
    const missing = ciudadKit(bike).filter(([has]) => !has).map(([, n]) => n);
    if (missing.length) cons.push({ key: "ciudad", text: asked(a, "ciudad", `Sin ${listJoin(missing)} de serie`) });
  }
  if ((pr.has("ligereza") || pr.has("cargable")) && weightOf(bike) === null)
    cons.push({ key: "ligereza", text: chose(a, "ligereza") ? `Pediste ligereza, pero ${bike.brand} no publica el peso` : `${bike.brand} no publica el peso` });
  if (pr.has("autonomia") && bike.electric && s.batteryWh === null) cons.push({ key: "autonomia", text: `${bike.brand} no publica la batería` });
  if (pr.has("componentes") && s.groupset === null) cons.push({ key: "componentes", text: `${bike.brand} no publica el grupo de transmisión` });
  return cons;
}

/** Lo que pidió y esta bici no cumple bien */
function unmetCons(r: Scored, c: Ctx): Tagged[] {
  const out: Tagged[] = [];
  const b = r.bike;
  const t = c.top.bike;
  for (const key of effectivePriorities(c.a).keys()) {
    const v = r.parts[key];
    if (v === null || v === undefined || v > 0.4) continue;
    switch (key) {
      case "ligereza": {
        const bw = weightOf(b);
        const tw = weightOf(t);
        if (bw === null || b.pct.weightAny === null) break;
        out.push({
          key: "ligereza",
          text: asked(
            c.a,
            "ligereza",
            r !== c.top && tw !== null && bw > tw
              ? `Pesa ${kgB(b)}: ${kg(bw - tw)} más que la n.º 1`
              : `Pesa ${kgB(b)}: ${cuantas(b.pct.weightAny, DE_SU_TIPO)} pesan menos`,
          ),
        });
        break;
      }
      case "cargable":
        if (weightOf(b) !== null) out.push({ key: "cargable", text: `Pesa ${kgB(b)}: pesada para subirla en brazos al tren o por escaleras` });
        break;
      case "desarrollo":
        out.push({ key: "desarrollo", text: words(c.a) ? "Marchas duras para subir puertos" : `Desarrollo duro para puertos: ${desarrollo(b)}` });
        break;
      case "presupuesto":
        break; // no es un defecto: sale en «La que te ahorra dinero»
      case "componentes":
        if (b.tier !== null && b.specs.groupset) out.push({ key: "componentes", text: asked(c.a, "componentes", `${b.specs.groupset}, gama ${tierName(b.tier)}`) });
        break;
      case "comodidad":
        out.push({ key: "postura", text: asked(c.a, "comodidad", say(c.a, {
          novato: "Postura estirada: al principio puede cargar la espalda",
          curioso: "Postura estirada: al principio puede cargar la espalda",
          avanzado: `Postura estirada: vas más agachado que en ${cuantas(1 - r.uprightPct!, TUYAS)}`,
          experto: `Geometría baja y larga: más estirada que ${cuantas(1 - r.uprightPct!, TUYAS)}`,
        })) });
        break;
      case "ahorro":
        // Solo si de verdad apura el presupuesto (más del 90 %)
        if (b.priceCents >= c.a.presupuesto * 90) out.push({ key: "precio", text: asked(c.a, "ahorro", "Apura casi todo tu presupuesto") });
        break;
      case "versatilidad":
        if (b.specs.maxTyreWidthMm) out.push({ key: "versatilidad", text: asked(c.a, "versatilidad", `Admite cubiertas de hasta ${b.specs.maxTyreWidthMm} mm, de las más estrechas de su tipo`) });
        break;
      case "autonomia":
        if (b.specs.batteryWh) out.push({ key: "autonomia", text: asked(c.a, "autonomia", `Batería de ${b.specs.batteryWh} Wh, de las pequeñas de su tipo`) });
        break;
      case "ciudad":
        break; // ya lo dice absoluteCons («Sin luces…»)
      case "alcance":
        if (b.specs.rangeKm !== null && c.a.salida)
          out.push({ key: "alcance", text: `Según ${b.brand}, hasta ${b.specs.rangeKm} km: menos de los ${c.a.salida} km que quieres hacer por salida` });
        break;
      case "aero":
        if (v === 0) out.push({ key: "aero", text: "No es una bici aero: en llano rápido, las aero van mejor" });
        break;
      case "par":
        if (b.specs.motorTorqueNm) out.push({ key: "par", text: `Motor de ${b.specs.motorTorqueNm} Nm: justo para cuestas fuertes` });
        break;
      case "plegable":
        if (v === 0) out.push({ key: "plegable", text: "No es plegable: tendrás que subirla entera" });
        break;
      case "recorrido": {
        const t = travelOf(b.specs);
        const pide = recorridoFor(c.a);
        if (t && pide) {
          const { range, label: terreno } = pide;
          out.push({ key: "recorrido", text: `${t} mm de suspensión: ${t < range[0] ? "corta" : "mucha"} para «${terreno}» (lo habitual, ${range[0]}–${range[1]} mm)` });
        }
        break;
      }
      case "telescopica":
        out.push({ key: "telescopica", text: "Sin tija telescópica de serie: para bajar tendrás que parar a bajar el sillín" });
        break;
      case "cargo":
        out.push({ key: "cargo", text: "No es una bici de carga: para llevar niños o mucho peso necesitarás añadir sillas o cajón" });
        break;
      case "alforjas":
        out.push({ key: "alforjas", text: "Sin portabultos de serie: tendrás que añadirlo para llevar alforjas" });
        break;
      case "geometria":
      case "rendimiento":
      case "potencia":
        break; // la geometría va en mineLines; la postura y el potenciómetro, en sus propias reglas
    }
  }
  return out;
}

/** Lo que pierde frente a la n.º 1 */
function vsTopCons(r: Scored, c: Ctx): Tagged[] {
  if (r === c.top) return [];
  const out: Tagged[] = [];
  const b = r.bike;
  const t = c.top.bike;
  const cheaperBy = t.priceCents - b.priceCents;
  const worseShift = b.specs.shifting === "mecanico" && t.specs.shifting === "electronico";
  const worseTier = b.tier !== null && t.tier !== null && b.tier < t.tier;
  // Casi el mismo precio y peor equipada: el dato más útil
  if ((worseShift || worseTier) && Math.abs(cheaperBy) <= t.priceCents * 0.03) {
    const what = worseShift ? "cambio mecánico en vez de electrónico" : `un grupo de gama ${tierName(b.tier!)} en vez de ${tierName(t.tier!)}`;
    out.push({
      key: "componentes",
      text: `Cuesta casi lo mismo que la n.º 1 (${cheaperBy >= 0 ? `${eur(cheaperBy)} menos` : `${eur(-cheaperBy)} más`}), pero con ${what}`,
    });
  } else if (worseTier && b.specs.groupset) {
    out.push({ key: "componentes", text: `Frente a la n.º 1: grupo de gama más baja (${b.specs.groupset}, gama ${tierName(b.tier!)})` });
  } else if (worseShift) {
    out.push({ key: "cambio", text: "Cambio mecánico; la n.º 1 lo lleva electrónico" });
  }
  if (t.specs.powerMeter && !b.specs.powerMeter && sportBike(b)) out.push({ key: "potencia", text: "Sin potenciómetro; la n.º 1 lo trae de serie" });
  const bw = weightOf(b);
  const tw = weightOf(t);
  if (bw !== null && tw !== null && bw - tw >= 300)
    out.push({ key: "ligereza", text: asked(c.a, "ligereza", `Pesa ${kgB(b)}: ${kg(bw - tw)} más que la n.º 1`) });
  if (!r.overBudget && -cheaperBy >= 10000) out.push({ key: "precio", text: `${eur(-cheaperBy)} más cara que la n.º 1` });
  return out;
}

/** La postura que choca con su nivel o con lo que busca */
function postureCons(r: Scored, c: Ctx): Tagged[] {
  const u = r.uprightPct;
  if (u === null) return [];
  const sporty = wantsSpeed(c.a);
  if (!sporty && u <= 0.25 && c.a.uso !== "infantil")
    return [{ key: "postura", text: say(c.a, {
      novato: "Postura estirada: al principio puede cargar la espalda",
      curioso: "Postura estirada: al principio puede cargar la espalda y el cuello",
      avanzado: `Postura de competición: vas más agachado que en ${cuantas(1 - u, TUYAS)}`,
      experto: `Geometría racing: más baja y larga que ${cuantas(1 - u, TUYAS)}`,
    }) }];
  if (sporty && u >= 0.75)
    return [{ key: "postura", text: say(c.a, {
      novato: "Postura alta: más cómoda, pero menos rápida",
      curioso: "Postura alta: más cómoda, pero menos rápida",
      avanzado: `Postura alta para competir: vas más erguido que en ${cuantas(u, TUYAS)}`,
      experto: `Geometría relajada para competir: más alta que ${cuantas(u, TUYAS)}`,
    }) }];
  return [];
}

/** Si no hay nada que decir en contra, su punto más flojo (siempre hay al menos uno) */
function weakestCon(r: Scored, c: Ctx): Tagged {
  const b = r.bike;
  const cands: { v: number; t: Tagged }[] = [];
  if (b.category !== "bici-infantil") cands.push({ v: b.quality.total / 10, t: { key: "calidad", text: `Su punto menos fuerte: calidad-precio ${dec(b.quality.total)}/10 frente a las de su tipo y precio` } });
  if (b.pct.weightAny !== null && weightOf(b) !== null)
    cands.push({ v: 1 - b.pct.weightAny, t: { key: "ligereza", text: `Su punto menos fuerte: pesa ${kgB(b)}, más que ${cuantas(b.pct.weightAny, DE_SU_TIPO)}` } });
  if (weightOf(b) === null) cands.push({ v: 0.45, t: { key: "ligereza", text: `${b.brand} no publica el peso` } });
  if (b.tier !== null && b.specs.groupset) cands.push({ v: (b.tier - 1) / 4, t: { key: "componentes", text: `Su punto menos fuerte: grupo ${b.specs.groupset}, gama ${tierName(b.tier)}` } });
  const others = c.group.filter((o) => o !== r);
  if (others.length && others.every((o) => o.bike.priceCents < b.priceCents)) cands.push({ v: 0.3, t: { key: "precio", text: `La más cara de tus ${c.group.length} opciones` } });
  cands.sort((x, y) => x.v - y.v);
  return cands[0]?.t ?? { key: "nada", text: "No vemos ningún punto débil claro en los datos que publica la marca" };
}

function buildCons(r: Scored, c: Ctx): string[] {
  const list: Tagged[] = [...absoluteCons(r, c.a), ...mineLines(r, c).cons, ...unmetCons(r, c), ...vsTopCons(r, c), ...postureCons(r, c)];
  const out: Tagged[] = [];
  for (const t of list) if (!out.some((x) => x.key === t.key)) out.push(t);
  if (out.length < CONS.min) out.push(weakestCon(r, c));
  return out.slice(0, CONS.max).map((t) => t.text);
}

// ───────────────────────────── Papel y explicación larga ─────────────────────────────

const PRIORITY_NAME: Partial<Record<ScoreKey, string>> = {
  comodidad: "comodidad", ligereza: "ligereza", componentes: "componentes", ahorro: "precio", versatilidad: "versatilidad",
  autonomia: "autonomía", ciudad: "equipamiento urbano", rendimiento: "postura deportiva", potencia: "potenciómetro",
  aero: "aerodinámica", geometria: "geometría parecida a la tuya", alcance: "autonomía para tus km", par: "motor para cuestas",
  plegable: "que sea plegable", cargable: "poco peso para subirla en brazos", presupuesto: "aprovechar tu presupuesto",
  recorrido: "la suspensión que pide tu terreno", telescopica: "tija telescópica", cargo: "que sea de carga",
  alforjas: "portabultos para alforjas", desarrollo: "desarrollo para subir",
};

function whyLine(r: Scored, role: RoleKey, c: Ctx): string {
  const b = r.bike;
  switch (role) {
    case "encaja": {
      // Solo se nombra lo que de verdad se ha podido medir en esta bici
      const all = c.a.prioridades.length ? c.a.prioridades : [...effectivePriorities(c.a).keys()];
      const keys = all.filter((k) => k !== "presupuesto" && r.parts[k] !== null && r.parts[k] !== undefined && r.parts[k]! >= 0.5).slice(0, 2);
      if (!keys.length) return "La que más encaja con lo que nos has contado.";
      return c.a.prioridades.length
        ? `La que mejor cumple lo que pediste: ${listJoin(keys.map((k) => PRIORITY_NAME[k] ?? k))}.`
        : `La que mejor encaja con un ${LEVELS[c.a.nivel].label}: ${listJoin(keys.map((k) => PRIORITY_NAME[k] ?? k))}.`;
    }
    case "estira": {
      const over = b.priceCents - c.a.presupuesto * 100;
      const gains = vsTopPros(r, c).filter((g) => g.key !== "precio").map((g) => g.key);
      const what = [
        gains.includes("componentes") ? "un grupo de más gama" : null,
        gains.includes("cambio") ? "cambio electrónico" : null,
        b.specs.powerMeter && !c.top.bike.specs.powerMeter ? "potenciómetro" : null,
        gains.includes("ligereza") ? "menos peso" : null,
        gains.includes("autonomia") ? "más batería" : null,
      ].filter(Boolean) as string[];
      return `Por ${eur(over)} más que tu presupuesto${what.length ? `: ${listJoin(what)}` : ""}.`;
    }
    case "comoda":
      return words(c.a) ? "Si prefieres ir más erguido y cómodo." : "Si prefieres una postura más erguida para salidas largas.";
    case "deportiva":
      return words(c.a) ? "Si quieres ir más rápido, con una postura más estirada." : "Si quieres una postura más rápida sin salirte de lo que pediste.";
    case "ahorro":
      return `Cuesta ${eur(b.priceCents)} y te deja ${eur(c.a.presupuesto * 100 - b.priceCents)} de tu presupuesto.`;
    case "otra":
      return "Otra opción que encaja con lo que nos has contado.";
    case "casi":
      return `Te encajaría si aceptas ${listJoin(r.falta ?? [])}. Cuesta ${eur(b.priceCents)}, dentro de tu presupuesto.`;
  }
}

/** Explicación larga: talla, lo que pediste, frente a la n.º 1, calidad-precio y lo que debes saber. */
function story(r: Scored, role: RoleKey, c: Ctx, pros: string[], cons: string[]): string[] {
  const { a } = c;
  const { bike, sizeFit } = r;
  const s = bike.specs;
  const out: string[] = [];

  // Talla
  const range = sizeFit.size.heightMin && sizeFit.size.heightMax ? ` (de ${sizeFit.size.heightMin} a ${sizeFit.size.heightMax} cm)` : "";
  let tallaTxt =
    sizeFit.fit === "oficial"
      ? `Para ${metres(a.altura)} te corresponde la ${talla(sizeFit.size.label)}${range}, según la tabla de tallas de ${bike.brand}.`
      : sizeFit.fit === "estimada"
        ? `Para ${metres(a.altura)} te corresponde la ${talla(sizeFit.size.label)}${range}. ${bike.brand} no publica tabla de tallas, así que la estimamos a partir de su geometría.`
        : sizeFit.fit === "unica"
          ? `Es de talla única y ${bike.brand} no publica para qué alturas. Si puedes, pruébala antes de comprar.`
          : `Para ${metres(a.altura)} estás entre la talla ${sizeFit.size.label}${sizeFit.alternative ? ` y la ${sizeFit.alternative.label}` : ""}. Te proponemos la ${sizeFit.size.label}; la de más stack te llevará más erguido y la de más reach, más estirado. Si puedes, pruébalas.`;
  if (r.clearanceMm !== null) {
    tallaTxt +=
      r.clearanceMm >= 0
        ? ` Con tu entrepierna de ${a.entrepierna} cm te ${r.clearanceMm < 15 ? "queda apenas 1 cm" : `quedan unos ${Math.round(r.clearanceMm / 10)} cm`} de holgura sobre el tubo.`
        : ` Ojo: con tu entrepierna de ${a.entrepierna} cm el tubo queda ${Math.round(-r.clearanceMm / 10)} cm por encima; no podrías apoyar los pies con comodidad.`;
  }
  out.push(tallaTxt);

  // Por qué está en la lista
  out.push(`${ROLE_SENTENCE[role]}. ${whyLine(r, role, c)}`);

  // Lo que pediste
  const keys = [...effectivePriorities(a).keys()].filter((k): k is PriorityKey => k in PRIORITIES);
  const intro = a.prioridades.length
    ? `Nos dijiste que te importa ${listJoin(a.prioridades.map((k) => PRIORITIES[k].label.toLowerCase()))}.`
    : `Como ${LEVELS[a.nivel].label}, buscamos ante todo ${listJoin(keys.map((k) => PRIORITIES[k].label.toLowerCase()))}.`;
  const facts: string[] = [];
  for (const key of effectivePriorities(a).keys()) {
    const v = r.parts[key];
    if (v === null || v === undefined) {
      const what: Partial<Record<ScoreKey, string>> = { ligereza: "el peso", comodidad: "la geometría", rendimiento: "la geometría", autonomia: "la batería", componentes: "el grupo" };
      if (what[key]) facts.push(`${bike.brand} no publica ${what[key]}, así que en eso no suma ni resta.`);
      continue;
    }
    if (key === "comodidad") facts.push(`Vas más erguido que en ${cuantas(v, TUYAS)}.`);
    if (key === "rendimiento") facts.push(`Vas más agachado, en postura deportiva, que en ${cuantas(v, TUYAS)}.`);
    if (key === "ligereza" && weightOf(bike)) facts.push(`Pesa ${kgB(bike)}: más ligera que ${cuantas(v, DE_SU_TIPO)}.`);
    if (key === "cargable" && weightOf(bike)) facts.push(`Pesa ${kgB(bike)}: ${v >= 0.8 ? "fácil" : v >= 0.4 ? "se puede" : "pesada"} de subir en brazos.`);
    if (key === "componentes" && s.groupset)
      facts.push(
        `Monta ${s.groupset}${bike.tier ? `, gama ${TIER_LABELS[bike.tier]}` : ""}${s.shifting === "electronico" ? ", con cambio electrónico" : ""}${s.brakes ? `, y frenos de ${label(s.brakes)!.toLowerCase()}` : ""}.`,
      );
    if (key === "ahorro") facts.push(`Cuesta ${eur(bike.priceCents)}${a.presupuesto * 100 > bike.priceCents ? `: te deja ${eur(a.presupuesto * 100 - bike.priceCents)} para lo demás` : ""}.`);
    if (key === "autonomia" && s.batteryWh) facts.push(`Su batería de ${s.batteryWh} Wh es más grande que la de ${cuantas(v, "eléctricas de su tipo")}.`);
    if (key === "potencia" && v === 1) facts.push("Trae potenciómetro de serie.");
  }
  out.push([intro, ...facts].join(" "));

  // A favor y en contra, en frase
  if (pros.length) out.push(`A favor: ${listJoin(pros.map((t) => uncap(t, bike.brand)))}.`);
  if (cons.length) out.push(`En contra: ${listJoin(cons.map((t) => uncap(t, bike.brand)))}.`);

  // Calidad-precio y encaje
  out.push(
    bike.category !== "bici-infantil"
      ? `Su nota calidad-precio es ${dec(bike.quality.total)}/10 (6 es lo normal): compara lo que trae con lo que suelen traer las ${bike.electric ? "eléctricas" : "bicis"} de su tipo por ese precio.${r.falta ? "" : ` En total, encaja un ${r.score} % con lo que nos has contado.`}`
      : `En total, encaja un ${r.score} % con lo que nos has contado.`,
  );
  return out;
}

const ROLE_SENTENCE: Record<RoleKey, string> = {
  encaja: "Es la que más encaja contigo",
  estira: "Es la opción si estiras un poco el presupuesto",
  comoda: "Es la más cómoda de tus opciones",
  deportiva: "Es la más deportiva de tus opciones",
  ahorro: "Es la que te ahorra dinero",
  otra: "También encaja contigo",
  casi: "No cumple todo lo que pediste, pero se queda cerca",
};

/** Explica cada bici de la lista según su papel. La primera es la n.º 1, la referencia de las demás. */
export function explainAll<T extends Scored>(
  group: T[],
  roles: RoleKey[],
  a: Answers,
  mine: Mine = NO_MINE,
): (T & Explanation & { role: RoleKey })[] {
  if (!group.length) return [];
  const weights = group.map((r) => weightOf(r.bike)).filter((w): w is number => w !== null);
  const ctx: Ctx = { a, group, top: group[0], avgWeightG: avg(weights), mine };
  return group.map((r, i) => {
    const role = roles[i] ?? "otra";
    const pros = buildPros(r, role, ctx);
    const cons = buildCons(r, ctx);
    return { ...r, role, why: whyLine(r, role, ctx), pros, cons, story: story(r, role, ctx, pros, cons) };
  });
}
