// Su bici actual, para comparar con ella: la del catálogo si la eligió, o la que escribió él.
import type { Bike } from "../catalog/types";
import type { Answers } from "./questions";
import type { Reference } from "./score";
import { fitSize } from "./sizing";
import { groupsetTier } from "./tiers";

/**
 * Su bici actual: la del catálogo si la eligió, o la que escribió él (nombre, peso, grupo, cambio).
 * `ref`: su geometría de referencia (el stack y reach que dio, o los de su bici del catálogo en su talla).
 */
export type Mine = {
  label: string | null;
  modelId: number | null;
  weightG: number | null;
  tier: number | null;
  /** null = no lo sabemos */
  electronic: boolean | null;
  powerMeter: boolean | null;
  ref: Reference | null;
};

export const NO_MINE: Mine = { label: null, modelId: null, weightG: null, tier: null, electronic: null, powerMeter: null, ref: null };

export function mineFrom(bikes: Bike[], a: Answers): Mine {
  const given: Reference | null = a.stack && a.reach ? { stackMm: a.stack, reachMm: a.reach } : null;
  const bike = a.bici ? bikes.find((b) => b.slug === a.bici) : undefined;
  if (bike) {
    const size = fitSize(bike.sizes, a.altura, a.entrepierna)?.size;
    return {
      label: `${bike.brand} ${bike.modelName}`,
      modelId: bike.modelId,
      weightG: bike.weightG,
      tier: bike.tier,
      electronic: bike.specs.shifting ? bike.specs.shifting === "electronico" : null,
      powerMeter: bike.specs.powerMeter,
      // El stack y reach que nos dé mandan; si no, los de su bici en la talla que le toca
      ref: given ?? (size ? { stackMm: size.stackMm, reachMm: size.reachMm } : null),
    };
  }
  if (a.mibici) {
    return {
      label: a.mibici,
      modelId: null,
      weightG: a.mipeso ? Math.round(a.mipeso * 1000) : null,
      tier: a.migrupo ? groupsetTier(a.migrupo) : null,
      electronic: a.mielec === "si" ? true : a.migrupo ? false : null,
      powerMeter: null,
      ref: given,
    };
  }
  return { ...NO_MINE, ref: given };
}

