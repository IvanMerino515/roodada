// Lo que la nota calidad-precio lee del texto de las piezas (variant_components): material de las ruedas y gama de la
// suspensión. Si el texto no permite saberlo, null: cuenta como neutro, nunca se supone.

export type Piezas = { ruedas: number | null; suspension: number | null };
export const SIN_PIEZAS: Piezas = { ruedas: null, suspension: null };

export type PiezaRow = { variant_id: number; role: string; description: string | null };
const RUEDAS = ["wheels", "rims", "wheel_front", "wheel_rear"];
export const ROLES_PIEZAS = [...RUEDAS, "fork", "rear_shock"];

export const CARBONO = 1;
export const ALUMINIO = 0.4;
/**
 * Modelos cuya marca no dice el material en la ficha de la bici. Comprobados uno a uno el 28-12-2026 en la web del
 * fabricante o en tiendas. Para añadir uno, compruébalo antes; si no se confirma, no se pone.
 */
const MODELOS_CARBONO =
  /newmen (streem|phase)|reserve (34|42)\b|reserve (34|42)ta|roval (terra clx|rapide clx|alpinist cl)|dt ?swiss (arc|erc|crc|grc) ?1[14]00|zipp (303 xplr|101 xplr|3zero moto)|syncros (capital|silverton) 1\.0|cadex max 40|giant slr [01] 40|vision sc ?(45|60)|fulcrum (sharq|soniq 42)|oquo .*(rp(45|50)(ltd|team)|rc30team|mp30team)|3t discus 45|forza skiron cr50/i;
const MODELOS_ALUMINIO =
  /race ?face (ar|arc|aeffect)\b|newmen (beskar|performance|evolution sl)|bontrager (line comp|kovee comp)|dt ?swiss (h ?1900|g ?1800)|vision team ?3[05]|shimano (wh-?)?(rs ?17[01]|rx ?180)|mavic (e-crossride|allroad sl)|oquo .*(rc25pro|mc32)|alex ?rims md(25|30)|roval alpinist slx/i;

/** El material del buje o de las cabecillas no es el de la llanta */
const NO_ES_LLANTA = /buje de aluminio|alumini?um hub|hubs?: aluminium|alloy (disc )?hubs?|alloy nipples|remachada en aluminio/gi;

export function materialRuedas(todo: string): number | null {
  const texto = todo.replace(NO_ES_LLANTA, "");
  if (/carbon/i.test(texto) || MODELOS_CARBONO.test(texto)) return CARBONO;
  if (/alu|alloy|aleaci|606\d|\bal\b/i.test(texto) || MODELOS_ALUMINIO.test(texto)) return ALUMINIO;
  return null;
}

/** De arriba abajo: la primera que coincide manda («Fox Performance Elite» antes que «Fox Performance») */
const SUSPENSION: [RegExp, number][] = [
  [/factory|ultimate|[öo]hlins|world cup|flight attendant|kashima/i, 1],
  [/performance elite|select ?\+|\bsid\b|\bselect\b|pike|lyrik|zeb|boxxer|dt ?swiss/i, 0.75],
  [/performance|rhythm|reba|35 gold|psylo|sektor|revelation|yari|domain|marzocchi|bomber|\bz[12]\b|aion|auron|axon|mattoc|durolux|float|deluxe|vivid/i, 0.55],
  [/recon|judy|35 silver|epixon|raidon|zeron|markhor|x-?fusion|edge/i, 0.3],
  [/xcr|xct|xcm|xce|\bnex|nvx|mobie|paragon|xc ?3[02]|m30|muelle|coil|suntour/i, 0.1],
];
export const gamaSuspension = (texto: string): number | null => SUSPENSION.find(([r]) => r.test(texto))?.[1] ?? null;

/** Las piezas de cada bici, leídas de sus textos. `doble`: solo entonces cuenta el amortiguador */
export function leerPiezas(rows: PiezaRow[]): Map<number, { ruedas: string; horquilla: string; amortiguador: string }> {
  const out = new Map<number, { ruedas: string; horquilla: string; amortiguador: string }>();
  for (const r of rows) {
    if (!r.description) continue;
    const t = out.get(r.variant_id) ?? { ruedas: "", horquilla: "", amortiguador: "" };
    const k = r.role === "fork" ? "horquilla" : r.role === "rear_shock" ? "amortiguador" : "ruedas";
    t[k] = `${t[k]} ${r.description}`.trim();
    out.set(r.variant_id, t);
  }
  return out;
}

export function puntuarPiezas(t: { ruedas: string; horquilla: string; amortiguador: string } | undefined, doble: boolean): Piezas {
  if (!t) return SIN_PIEZAS;
  const f = gamaSuspension(t.horquilla);
  const r = doble ? gamaSuspension(t.amortiguador) : null;
  return { ruedas: materialRuedas(t.ruedas), suspension: f === null ? r : r === null ? f : (f + r) / 2 };
}
