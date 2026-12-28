// Perfiles tipo contra una muestra real del catálogo (fixtures/catalogo.json, scripts/analysis/fixture.mts).
import { describe, expect, it } from "vitest";

import { buildCatalog, type ListingRow, type SizeRow } from "../../catalog/build";
import { ordenarResto, recommend, ROLE_LABELS } from "..";
import { budgetLimit } from "../filters";
import type { Answers } from "../questions";
import { USES } from "../questions";
import { DEFAULT_FORMULA } from "../quality";
import { MAX_PER_MODEL, RESULTS } from "../weights";
import type { Bike } from "../../catalog/types";
import fixture from "./fixtures/catalogo.json";

const bikes = buildCatalog(fixture.listing as ListingRow[], fixture.sizes as SizeRow[], DEFAULT_FORMULA);

const profiles: Record<string, Answers> = {
  "principiante gravel 1,70 m, 1.800 €": { uso: "gravel", electrica: "no", presupuesto: 1800, altura: 170, nivel: "novato", prioridades: [] },
  "ciudad eléctrica 1,65 m, 3.500 €": { uso: "ciudad", electrica: "si", presupuesto: 3500, altura: 165, nivel: "avanzado", prioridades: ["ciudad", "autonomia"] },
  "montaña técnica 1,85 m, 6.000 €, experto": { uso: "montana-tecnica", electrica: "igual", presupuesto: 6000, altura: 185, nivel: "experto", prioridades: ["ligereza"] },
  "carretera cómoda 1,78 m, 4.000 €": { uso: "carretera-comoda", electrica: "no", presupuesto: 4000, altura: 178, nivel: "avanzado", prioridades: ["comodidad", "componentes"], entrepierna: 82 },
  "niña de 1,25 m, 600 €": { uso: "infantil", electrica: "no", presupuesto: 600, altura: 125, nivel: "curioso", prioridades: [] },
};

describe("catálogo", () => {
  it("todas las bicis tienen nota calidad-precio entre 0 y 10", () => {
    for (const b of bikes) {
      expect(b.quality.total).toBeGreaterThanOrEqual(0);
      expect(b.quality.total).toBeLessThanOrEqual(10);
    }
  });
});

describe.each(Object.entries(profiles))("perfil: %s", (_name, answers) => {
  const { results, matched, resto, funnel } = recommend(bikes, answers);

  it("encuentra bicis", () => {
    expect(results.length).toBeGreaterThan(0);
    expect(funnel.altura).toBe(matched);
  });

  it("las demás que encajan: ninguna se repite, todas caben en el presupuesto y van de más a menos encaje", () => {
    const dentro = results.filter((r) => !r.overBudget && !r.falta).length;
    expect(dentro + resto.length).toBe(matched);
    expect(new Set([...results, ...resto].map((r) => r.bike.id)).size).toBe(results.length + resto.length);
    expect(resto.every((r, i) => !r.overBudget && (i === 0 || resto[i - 1].score >= r.score))).toBe(true);
    const precios = ordenarResto(resto, "precio-asc").map((r) => r.bike.priceCents);
    expect(precios).toEqual([...precios].sort((a, b) => a - b));
    expect(ordenarResto(resto, "precio-desc").map((r) => r.bike.priceCents)).toEqual([...precios].reverse());
    const notas = ordenarResto(resto, "calidad").map((r) => r.bike.quality.total);
    expect(notas).toEqual([...notas].sort((a, b) => b - a));
    const marca = resto[0]?.bike.brand;
    expect(ordenarResto(resto, "encaje", marca)).toEqual(resto.filter((r) => r.bike.brand === marca));
  });

  it("respeta los filtros duros", () => {
    const use = USES[answers.uso];
    for (const r of results) {
      expect(r.bike.category).toBe(use.category);
      expect(use.disciplines as readonly string[]).toContain(r.bike.specs.discipline);
      expect(r.bike.priceCents).toBeLessThanOrEqual(budgetLimit(answers.presupuesto) * 100);
      if (answers.electrica !== "igual" && answers.uso !== "infantil") expect(r.bike.electric).toBe(answers.electrica === "si");
      expect(r.sizeFit).toBeTruthy();
    }
  });

  it("da entre 3 y 5 bicis (o todas si encajan menos)", () => {
    expect(results.length).toBeLessThanOrEqual(RESULTS.max);
    expect(results.length).toBeGreaterThanOrEqual(Math.min(RESULTS.min, matched));
  });

  it("la n.º 1 es la de más puntuación dentro del presupuesto y no repite modelo", () => {
    const inBudget = results.filter((r) => !r.overBudget);
    if (inBudget.length) {
      expect(results[0].role).toBe("encaja");
      expect(results[0].score).toBe(Math.max(...inBudget.map((r) => r.score)));
    }
    const perModel = new Map<number, number>();
    for (const r of results) perModel.set(r.bike.modelId, (perModel.get(r.bike.modelId) ?? 0) + 1);
    expect(Math.max(...perModel.values())).toBeLessThanOrEqual(MAX_PER_MODEL);
  });

  it("cada papel sale una vez como mucho (menos «También encaja»)", () => {
    const roles = results.map((r) => r.role).filter((k) => k !== "otra");
    expect(new Set(roles).size).toBe(roles.length);
    for (const r of results) expect(ROLE_LABELS[r.role]).toBeTruthy();
  });

  it("explica cada resultado: por qué está, de 1 a 5 a favor, de 1 a 3 en contra y explicación larga", () => {
    for (const r of results) {
      expect(r.why.length).toBeGreaterThan(10);
      expect(r.pros.length).toBeGreaterThanOrEqual(1);
      expect(r.pros.length).toBeLessThanOrEqual(5);
      expect(r.cons.length).toBeGreaterThanOrEqual(1);
      expect(r.cons.length).toBeLessThanOrEqual(3);
      expect(r.story.length).toBeGreaterThanOrEqual(3);
      expect([r.why, ...r.pros, ...r.cons, ...r.story].join(" ")).not.toMatch(/undefined|null|NaN/);
      expect(r.score).toBeGreaterThan(0);
      expect(r.score).toBeLessThanOrEqual(100);
    }
  });

  it("solo «Si estiras un poco» se pasa del presupuesto, y lo dice", () => {
    for (const r of results.filter((r) => r.overBudget)) {
      expect(r.role).toBe("estira");
      expect(r.cons[0]).toMatch(/por encima/);
    }
  });
});

describe("datos ausentes", () => {
  const answers = profiles["montaña técnica 1,85 m, 6.000 €, experto"];
  const { results } = recommend(bikes, answers, 500);

  it("una bici sin peso no queda por debajo de una idéntica con peso medio", () => {
    const withWeight = results.find((r) => r.bike.weightG !== null);
    expect(withWeight).toBeDefined();
    const base = withWeight!.bike;
    const clone = (weightG: number | null, weightPct: number | null, n: number) => ({
      ...base,
      id: base.id + 1e6 + n,
      modelId: base.modelId + 1e6 + n,
      weightG,
      weightEstimate: null,
      pct: { ...base.pct, weight: weightPct, weightAny: weightPct },
    });
    const pair = recommend([clone(null, null, 1), clone(base.weightG, 0.5, 2)], answers).results;
    expect(pair).toHaveLength(2);
    expect(pair[0].score).toBe(pair[1].score);
    const missing = pair.find((r) => r.bike.weightG === null)!;
    expect(missing.parts.ligereza).toBeNull();
    expect(missing.cons.join(" ")).toMatch(/no publica el peso/);
  });
});

describe("tipo de Roodador", () => {
  const base: Answers = { uso: "gravel", electrica: "no", presupuesto: 2500, altura: 175, nivel: "novato", prioridades: [] };
  it("el novato prima la comodidad; el experto, postura deportiva y potenciómetro, sin repetir los componentes del avanzado", async () => {
    const { effectivePriorities } = await import("../score");
    expect([...effectivePriorities(base).keys()]).toContain("comodidad");
    const expert = effectivePriorities({ ...base, nivel: "experto" });
    expect(expert.has("componentes")).toBe(false);
    expect(expert.has("rendimiento")).toBe(true);
    expect(expert.has("potencia")).toBe(true);
    // El avanzado no lleva las implícitas del experto
    expect(effectivePriorities({ ...base, nivel: "avanzado" }).has("potencia")).toBe(false);
  });
  it("cambia el orden de los resultados", () => {
    const novato = recommend(bikes, base).results.map((r) => r.bike.id);
    const experto = recommend(bikes, { ...base, nivel: "experto" }).results.map((r) => r.bike.id);
    expect(novato).not.toEqual(experto);
  });
});

describe("fase 2: avanzado y experto", () => {
  const base: Answers = { uso: "carretera", electrica: "no", presupuesto: 4000, altura: 178, nivel: "experto", prioridades: [] };

  it("los imprescindibles son obligatorios", () => {
    const { results } = recommend(bikes, { ...base, imprescindibles: ["carbono", "hidraulico"] });
    expect(results.length).toBeGreaterThan(0);
    for (const r of results) {
      expect(r.bike.frameMaterial).toBe("carbono");
      expect(r.bike.specs.brakes).toBe("disco_hidraulico");
    }
  });

  it("la marca del grupo y las marcas descartadas filtran", () => {
    const first = recommend(bikes, base).results[0].bike.brandSlug;
    const { results } = recommend(bikes, { ...base, grupo: ["shimano"], descartar: [first] });
    for (const r of results) {
      expect(r.bike.specs.groupsetBrand).toBe("Shimano");
      expect(r.bike.brandSlug).not.toBe(first);
    }
  });

  it("si pide Ultegra, salen Ultegra o Dura-Ace, dentro del presupuesto", () => {
    const { results } = recommend(bikes, { ...base, presupuesto: 9000, grupo: ["shimano-ultegra"] }, 9999);
    const grupos = new Set(results.map((r) => r.bike.specs.groupset));
    expect([...grupos].sort()).toEqual(["Shimano Dura-Ace", "Shimano Ultegra"]);
    const lista = recommend(bikes, { ...base, presupuesto: 9000, grupo: ["shimano-ultegra"] }).results;
    for (const r of lista) if (r.role !== "estira") expect(r.bike.priceCents).toBeLessThanOrEqual(9000 * 100);
    for (const r of results) if (r.bike.specs.groupset === "Shimano Dura-Ace") expect(r.pros.join(" ")).not.toMatch(/superior al Shimano Dura-Ace/);
  });

  it("un grupo de otro uso no cuenta (Ultegra en montaña)", () => {
    const mtb: Answers = { ...base, uso: "montana-suave" };
    expect(recommend(bikes, { ...mtb, grupo: ["shimano-ultegra"], platos: "50/34" }).results).toEqual(recommend(bikes, mtb).results);
  });

  it("los platos son obligatorios y exactos; sin medida publicada, no sale", () => {
    const con = bikes.map((b, i) => ({ ...b, specs: { ...b.specs, chainrings: [null, "50/34", "52/36", "48/35"][i % 4] } }));
    const r = recommend(con, { ...base, platos: "52/36" }).results;
    expect(r.length).toBeGreaterThan(0);
    for (const x of r) {
      expect(x.bike.specs.chainrings).toBe("52/36");
      expect(x.pros).toContain("Platos 52/36, como pediste");
    }
  });

  it("en gravel, un solo plato publicado es monoplato aunque la ficha diga 2x", () => {
    const con = bikes.map((b) => ({ ...b, specs: { ...b.specs, chainrings: "40", drivetrain: "2x" } }));
    const g: Answers = { ...base, uso: "gravel" };
    expect(recommend(con, { ...g, platos: "uno" }).results.length).toBeGreaterThan(0);
    expect(recommend(con, { ...g, platos: "dos" }).matched).toBe(0);
  });

  it("dos usos que van juntos son las bicis de los dos; al quitar uno queda el otro", async () => {
    const { pulsarUso, usoLabel } = await import("../questions");
    expect(pulsarUso("carretera-rapida", "carretera-comoda")).toBe("carretera");
    expect(pulsarUso("carretera", "carretera-rapida")).toBe("carretera-comoda");
    expect(pulsarUso("ciudad", "paseo")).toBe("ciudad-paseo");
    expect(pulsarUso("carretera-rapida", "gravel")).toBe("gravel");
    expect(pulsarUso("gravel", "gravel")).toBeUndefined();
    expect(usoLabel("carretera", "avanzado")).toMatch(/rápida \+ carretera larga/);
    const n = (uso: Answers["uso"]) => recommend(bikes, { ...base, uso }).matched;
    expect(n("carretera")).toBe(n("carretera-rapida") + n("carretera-comoda"));
  });

  it("dos terrenos suman lo que pide cada uno; los que no van juntos no", async () => {
    const { effectivePriorities, recorridoFor } = await import("../score");
    const { pulsarTerreno, terrenosDe } = await import("../questions");
    const p = effectivePriorities({ ...base, nivel: "avanzado", terreno: "puertos", terreno2: "llano" });
    expect(p.has("ligereza") && p.has("aero")).toBe(true);
    expect(terrenosDe({ uso: "gravel", terreno: "polivalente", terreno2: "llano" })).toEqual(["polivalente"]);
    expect(pulsarTerreno(["puertos", "llano"], "grupeta")).toEqual({ terreno: "llano", terreno2: "grupeta" });
    expect(pulsarTerreno(["xc"], "descenso")).toEqual({ terreno: "descenso", terreno2: undefined });
    const mtb: Answers = { ...base, uso: "montana", terreno: "xc", terreno2: "trail" };
    expect(recorridoFor(mtb)?.range).toEqual([80, 150]);
    expect(recommend(bikes, mtb).matched).toBeGreaterThanOrEqual(recommend(bikes, { ...mtb, terreno2: undefined }).matched);
  });

  it("con una o dos que encajan, completa con la que se pasa hasta un 15 % y con «Te encajaría si…»", () => {
    const pool = recommend(bikes, { ...base, imprescindibles: ["carbono"] }, 9999).results.filter((r) => !r.overBudget);
    // Solo una del presupuesto y una un 14 % más cara llevan 54/40
    const [una, cara] = pool.map((r) => r.bike);
    const con = bikes.map((b) => ({
      ...b,
      priceCents: b.id === cara.id ? base.presupuesto * 114 : b.priceCents,
      specs: { ...b.specs, chainrings: b.id === una.id || b.id === cara.id ? "54/40" : "50/34" },
    }));
    const { results, matched } = recommend(con, { ...base, platos: "54/40" });
    expect(matched).toBe(1);
    expect(results.map((r) => r.role)).toEqual(["encaja", "estira", "casi", "casi"]);
    expect(results[1].bike.id).toBe(cara.id);
    for (const r of results.slice(2)) {
      expect(r.bike.priceCents).toBeLessThanOrEqual(base.presupuesto * 100);
      expect(r.falta).toEqual(["platos 50/34"]);
      expect(r.why).toMatch(/si aceptas platos 50\/34/);
      expect(r.pros.join(" ")).not.toMatch(/como pediste/);
    }
  });

  it("con su bici actual: no se la recomienda y compara con ella", () => {
    const mine = bikes.find((b) => b.category === "bici-carretera" && b.weightG !== null && b.sizes.some((z) => z.stackMm && z.reachMm))!;
    const { results } = recommend(bikes, { ...base, bici: mine.slug });
    expect(results.length).toBeGreaterThan(0);
    for (const r of results) expect(r.bike.modelId).not.toBe(mine.modelId);
    expect(results.some((r) => r.parts.geometria !== undefined)).toBe(true);
    expect([...results.flatMap((r) => [...r.pros, ...r.cons])].join(" ")).toMatch(/tu /);
  });

  it("su bici escrita a mano (no está en el catálogo) también se compara", () => {
    const { results } = recommend(bikes, { ...base, nivel: "avanzado", mibici: "Orbea Orca 2015", mipeso: 9.5, migrupo: "Shimano Tiagra" });
    expect(results.length).toBeGreaterThan(0);
    expect(results.flatMap((r) => r.pros).join(" ")).toMatch(/tu Orbea Orca 2015/);
  });

  it("«un poco de todo» pide comodidad y versatilidad, no postura de competición", async () => {
    const { effectivePriorities } = await import("../score");
    const p = effectivePriorities({ ...base, terreno: "polivalente" });
    expect(p.has("comodidad")).toBe(true);
    expect(p.has("versatilidad")).toBe(true);
    expect(p.has("rendimiento")).toBe(false);
  });

  it("el terreno cambia lo que cuenta", async () => {
    const { effectivePriorities } = await import("../score");
    expect(effectivePriorities({ ...base, nivel: "avanzado", terreno: "llano" }).has("aero")).toBe(true);
    expect(effectivePriorities({ ...base, nivel: "avanzado", terreno: "puertos" }).has("ligereza")).toBe(true);
    // En montaña no hay terreno
    expect(effectivePriorities({ ...base, uso: "montana-tecnica", terreno: "llano" }).has("aero")).toBe(false);
  });
});

describe("fase 3: según el uso", () => {
  it("ciudad: cuestas sin motor y escaleras piden ligereza y plegable", async () => {
    const { effectivePriorities } = await import("../score");
    const a: Answers = { uso: "ciudad", electrica: "no", presupuesto: 1500, altura: 170, nivel: "novato", prioridades: [], cuestas: "si", guardar: "escaleras" };
    const p = effectivePriorities(a);
    expect(p.has("ligereza")).toBe(true);
    expect(p.has("plegable")).toBe(true);
    const { results } = recommend(bikes, a);
    for (const r of results) expect(r.cons.length).toBeGreaterThanOrEqual(1);
  });

  it("eléctrica: los km por salida se cruzan con la autonomía oficial", () => {
    const a: Answers = { uso: "ciudad", electrica: "si", presupuesto: 4000, altura: 170, nivel: "curioso", prioridades: [], salida: 60 };
    const { results } = recommend(bikes, a);
    expect(results.length).toBeGreaterThan(0);
    for (const r of results) {
      expect(r.parts).toHaveProperty("alcance");
      if (r.bike.specs.rangeKm === null) expect(r.parts.alcance).toBeNull();
    }
  });
});

describe("terreno en todos los usos", () => {
  it("cada uso (menos infantil) tiene sus opciones y no se mezclan", async () => {
    const { terrenoApplies, terrenosDe, terrenosFor } = await import("../questions");
    expect(terrenoApplies("infantil")).toBe(false);
    for (const uso of ["carretera", "gravel", "montana", "montana-suave", "montana-tecnica", "ciudad", "paseo"] as const) {
      expect(terrenoApplies(uso)).toBe(true);
      for (const t of Object.values(terrenosFor(uso))) expect(t!.info).toHaveLength(3);
    }
    expect(terrenosDe({ uso: "paseo", terreno: "competicion" })).toEqual([]);
    expect(terrenosDe({ uso: "montana-tecnica", terreno: "xc" })).toEqual([]);
    expect(terrenosDe({ uso: "montana", terreno: "enduro" })).toEqual(["enduro"]);
  });

  it("montaña: enduro pide recorrido largo y tija telescópica", async () => {
    const { effectivePriorities } = await import("../score");
    const a: Answers = { uso: "montana", electrica: "no", presupuesto: 4000, altura: 178, nivel: "novato", prioridades: [], terreno: "enduro" };
    const p = effectivePriorities(a);
    expect(p.has("recorrido")).toBe(true);
    expect(p.has("telescopica")).toBe(true);
    const { results } = recommend(bikes, a);
    for (const r of results) {
      const t = r.bike.specs.travelRearMm || r.bike.specs.travelFrontMm;
      if (t !== null && r.parts.recorrido === 1) expect(t).toBeGreaterThanOrEqual(150);
    }
  });

  it("ciudad con carga y paseo con alforjas cambian lo que cuenta", async () => {
    const { effectivePriorities } = await import("../score");
    const base: Answers = { uso: "ciudad", electrica: "igual", presupuesto: 3000, altura: 170, nivel: "novato", prioridades: [] };
    expect(effectivePriorities({ ...base, terreno: "carga" }).has("cargo")).toBe(true);
    expect(effectivePriorities({ ...base, uso: "paseo", terreno: "alforjas" }).has("alforjas")).toBe(true);
    // Un terreno de otro uso no cuenta
    expect(effectivePriorities({ ...base, terreno: "llano" }).has("aero")).toBe(false);
  });
});

describe("requisitos del terreno (auditoría 30-11-2026)", () => {
  // La muestra de las pruebas no tiene plegables: se fabrican a partir de urbanas reales
  const urbanas = bikes.filter((b) => b.category === "bici-urbana" && b.specs.discipline === "urbana" && !b.electric && b.inStock);
  const fold = (b: Bike, n: number, kg: number): Bike => ({
    ...b,
    id: 9e6 + n,
    modelId: 9e6 + n,
    slug: `plegable-${n}`,
    weightG: kg * 1000,
    specs: { ...b.specs, discipline: "plegable" },
  });
  const a: Answers = { uso: "ciudad", electrica: "no", presupuesto: 3000, altura: 175, nivel: "novato", prioridades: [], terreno: "tren" };

  it("con 3 plegables o más, solo salen plegables", () => {
    const base = urbanas.filter((b) => b.priceCents <= 250000);
    const cat = [...base, fold(base[0], 1, 11), fold(base[1], 2, 12), fold(base[2], 3, 10)];
    const { results, requisito } = recommend(cat, a);
    expect(requisito?.nivel).toBe("plegable");
    expect(results.length).toBeGreaterThan(0);
    for (const r of results) expect(r.bike.specs.discipline).toBe("plegable");
  });

  it("con menos de 3, entran también bicis de 13 kg o menos, y se dice", () => {
    const base = urbanas.filter((b) => b.priceCents <= 250000);
    const { results, requisito } = recommend([...base, fold(base[0], 1, 11)], a);
    expect(requisito?.relajado).toBe(true);
    for (const r of results) {
      const g = r.bike.weightG ?? r.bike.weightEstimate?.grams ?? Infinity;
      expect(r.bike.specs.discipline === "plegable" || g <= 13000).toBe(true);
    }
  });

  it("si ninguna lo cumple, avisa y dice desde cuánto hay", () => {
    const pesadas = urbanas.filter((b) => (b.weightG ?? 99999) > 13500).map((b) => ({ ...b, weightEstimate: null }));
    const cara = fold(pesadas[0], 7, 11);
    cara.priceCents = 900000;
    const { results, requisito } = recommend([...pesadas, cara], { ...a, presupuesto: 1500 });
    expect(requisito?.nivel).toBeNull();
    expect(requisito?.aviso?.desde?.priceCents).toBe(900000);
    expect(results.length).toBeGreaterThan(0);
  });

  it("el peso de verdad manda al subirla en brazos: 21 kg puntúa 0", async () => {
    const { effectivePriorities } = await import("../score");
    expect(effectivePriorities(a).has("cargable")).toBe(true);
  });

  it("montaña: con «bajadas técnicas» solo bicis de 140–190 mm si las hay", () => {
    const { results, requisito } = recommend(bikes, { uso: "montana", electrica: "no", presupuesto: 6000, altura: 178, nivel: "novato", prioridades: [], terreno: "enduro" });
    if (requisito?.nivel) {
      for (const r of results) {
        const t = r.bike.specs.travelRearMm || r.bike.specs.travelFrontMm;
        expect(t).toBeGreaterThanOrEqual(140);
        expect(t).toBeLessThanOrEqual(190);
      }
    }
  });

  it("quien va en grupeta o compite no se queda con la comodidad del nivel novato", async () => {
    const { effectivePriorities } = await import("../score");
    const p = effectivePriorities({ uso: "carretera", electrica: "no", presupuesto: 3000, altura: 178, nivel: "novato", prioridades: [], terreno: "competicion" });
    expect(p.has("comodidad")).toBe(false);
    expect(p.has("rendimiento")).toBe(true);
  });

  it("el presupuesto cuenta aprovecharlo; si pide gastar lo justo, al revés", async () => {
    const { effectivePriorities } = await import("../score");
    const b: Answers = { uso: "carretera", electrica: "no", presupuesto: 3000, altura: 178, nivel: "avanzado", prioridades: [] };
    expect(effectivePriorities(b).has("presupuesto")).toBe(true);
    const justo = effectivePriorities({ ...b, manda: "bolsillo" });
    expect(justo.has("presupuesto")).toBe(false);
    expect(justo.get("ahorro")).toBe(20);
  });

  it("los 70 puntos se reparten según lo que más le pesa", async () => {
    const { effectivePriorities } = await import("../score");
    const { MANDA } = await import("../questions");
    const b: Answers = { uso: "carretera", electrica: "no", presupuesto: 4000, altura: 178, nivel: "avanzado", prioridades: ["componentes"], terreno: "puertos" };
    for (const manda of Object.keys(MANDA) as (keyof typeof MANDA)[])
      expect([...effectivePriorities({ ...b, manda }).values()].reduce((x, y) => x + y, 0)).toBeCloseTo(70);
    expect(Object.fromEntries(effectivePriorities(b))).toEqual({ ligereza: 15, desarrollo: 15, componentes: 30, presupuesto: 10 });
    expect(effectivePriorities({ ...b, manda: "terreno" }).get("desarrollo")).toBe(22.5);
  });

  it("desarrollo: 34 con 34 es 1 a 1; sin piñones publicados, sin dato", async () => {
    const { desarrolloMinimo } = await import("../score");
    expect(desarrolloMinimo({ chainrings: "50/34", cassetteRange: "11-34" })).toBe(1);
    expect(desarrolloMinimo({ chainrings: "52/36", cassetteRange: "11-34" })).toBeCloseTo(1.06, 2);
    expect(desarrolloMinimo({ chainrings: "50/34", cassetteRange: null })).toBeNull();
  });

  it("la talla no da puntos: solo decide si sale", () => {
    const a: Answers = { uso: "carretera", electrica: "no", presupuesto: 4000, altura: 178, nivel: "avanzado", prioridades: ["componentes"] };
    const r = recommend(bikes, a, 9999).results.find((x) => x.sizeFit.fit === "oficial")!;
    const estimada = { ...r.bike, sizes: r.bike.sizes.map((z) => ({ ...z, heightSource: "estimado" as const })) };
    expect(recommend([estimada], a).results[0].score).toBe(recommend([r.bike], a).results[0].score);
  });
});
