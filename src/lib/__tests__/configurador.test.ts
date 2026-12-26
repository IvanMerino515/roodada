import { describe, expect, it } from "vitest";

import { choca, disposicion, elegir, enlace, faltan, hayStock, llevaPotenciometro, montaje, normalizar, precio, resumir, suplemento, visibles, type Configurador } from "../configurador";

const base = { version: 2, url: "https://x.com/b", read_at: "2026-12-26T12:00:00Z", currency: "EUR", price_by: [], prices: [{ options: {}, price_minor: 100000 }] };
const g = (c: Configurador, code: string) => c.groups.find((x) => x.code === code)!;
const conf: Configurador = {
  ...base, price_by: ["grupo"], prices: [{ options: { grupo: "105" }, price_minor: 300000 }, { options: { grupo: "ult" }, price_minor: 400000 }],
  groups: [
    { code: "talla", name: "Talla", required: true, options: [{ code: "S", name: "S", default: true }, { code: "M", name: "M" }] },
    { code: "grupo", name: "Grupo", required: true, options: [{ code: "ult", name: "Ultegra" }, { code: "105", name: "105" }] },
    { code: "ruedas", name: "Ruedas", required: true, options: [{ code: "al", name: "Aluminio", default: true }, { code: "ca", name: "Carbono", extra_minor: 50000, not_with: ["man1"] }, { code: "ba", name: "Básicas", extra_minor: -10000 }] },
    { code: "manillar", name: "Manillar", required: true, options: [{ code: "man1", name: "Uno", default: true }, { code: "man2", name: "Dos" }] },
    { code: "pot", name: "Potenciómetro", show_if: [{ group: "grupo", options: ["ult"] }], required: true, options: [{ code: "si", name: "Sí", extra_minor: 20000 }, { code: "no", name: "No" }] },
  ],
};

describe("configurador", () => {
  it("sale con lo más barato, aunque no sea lo de serie; la talla la elige la persona", () => {
    const m = montaje(conf, {});
    expect(m).toEqual({ grupo: ["105"], ruedas: ["ba"], manillar: ["man1"] });
    expect(precio(conf, m)).toEqual({ minor: 290000, desde: false });
    expect(faltan(conf, m).map((x) => x.code)).toEqual(["talla"]);
  });
  it("suma suplementos, también negativos, y abre los grupos que tocan", () => {
    const e = elegir(conf, elegir(conf, {}, g(conf, "grupo"), ["ult"]), g(conf, "ruedas"), ["ba"]);
    const m = montaje(conf, e);
    expect(visibles(conf, m).map((x) => x.code)).toContain("pot");
    expect(precio(conf, m)!.minor).toBe(390000);
    expect(precio(conf, montaje(conf, elegir(conf, e, g(conf, "pot"), ["si"])))!.minor).toBe(410000);
  });
  it("lo último que se elige manda sobre lo que no se combina", () => {
    const e = elegir(conf, {}, g(conf, "ruedas"), ["ca"]);
    expect(montaje(conf, e).manillar).toEqual(["man2"]); // la de serie cede
    const f = elegir(conf, e, g(conf, "manillar"), ["man1"]);
    expect(montaje(conf, f)).toMatchObject({ manillar: ["man1"], ruedas: ["ba"] });
  });
  it("combinaciones que no se venden y reglas de color de Orbea", () => {
    const c: Configurador = { ...base, unavailable: [{ a: "1", b: "1" }], groups: ["a", "b"].map((code) => ({ code, name: code, options: [{ code: "1", name: "1" }, { code: "2", name: "2" }] })) };
    expect(choca(c, { a: ["1"] }, g(c, "b"), g(c, "b").options![0])?.code).toBe("a");
    expect(choca(c, { a: ["2"] }, g(c, "b"), g(c, "b").options![0])).toBeNull();
    const r: Configurador = { ...base, rules: [{ group: "L", when: { groups: ["C1", "C2"], same: true }, allow: ["L-9"], allow_same_as: "C1" }], groups: [{ code: "L", name: "Logo", options: ["L-1", "L-2", "L-9"].map((code) => ({ code, name: code })) }, { code: "C1", name: "C1" }, { code: "C2", name: "C2" }] };
    const vale = (sel: Record<string, string[]>) => g(r, "L").options!.filter((o) => !choca(r, sel, g(r, "L"), o)).map((o) => o.code);
    expect(vale({ C1: ["C1-1"], C2: ["C2-1"] })).toEqual(["L-1", "L-9"]);
    expect(vale({ C1: ["C1-1"], C2: ["C2-2"] })).toEqual(["L-1", "L-2", "L-9"]);
  });
  it("resume los nombres largos sin que dos se queden iguales", () => {
    const n = (...x: string[]) => [...resumir({ code: "g", name: "G", options: x.map((name) => ({ code: name, name })) }).values()].map((y) => y.corto);
    expect(n("Deda V2 y Deda DCR · Paquete de potencia, manillar", "FSA Energy · Juego de potencia, negro")).toEqual(["Deda V2 y Deda DCR", "FSA Energy"]);
    expect(n("Shimano Ultegra Potenciómetro · 50/34 dientes, 700 g", "Shimano Ultegra Potenciómetro · 52/36 dientes, 700 g")).toEqual(["Shimano Ultegra Potenciómetro · 50/34 dientes", "Shimano Ultegra Potenciómetro · 52/36 dientes"]);
    expect(n("504 Wh · hasta 120 km")).toEqual(["504 Wh · hasta 120 km"]);
    expect(["FC-R8100 52/36T 4iiii PWM LS", "Bosch PowerTube 600", "Metallic Power Pink", "Sin potenciómetro"].map(llevaPotenciometro)).toEqual([true, false, false, false]);
  });
  it("reparte la ficha según lo que ocupan las opciones y dice lo que suma cada una", () => {
    expect(disposicion({ ...base, groups: [conf.groups[0]] })).toBe("corta");
    expect(disposicion({ ...base, groups: Array.from({ length: 9 }, (_, i) => ({ ...conf.groups[0], code: `t${i}`, name: `G${i}` })) })).toBe("larga");
    const m = montaje(conf, { grupo: ["ult"], ruedas: ["al"] });
    expect(["grupo", "ruedas", "manillar"].map((x) => suplemento(conf, m, montaje(conf, {}), g(conf, x)))).toEqual([100000, 10000, 0]);
  });
  it("KDNS: precio en su formato, stock por color y talla, y enlace solo con opciones que existen", () => {
    const k = normalizar({
      version: 1, url: "https://kdnsbikes.com/p/", read_at: "2026-12-23T14:00:00Z", price_by: ["attribute_pa_color"], prices: [{ options: { attribute_pa_color: "grey" }, price_cents: 280000 }],
      groups: [{ code: "attribute_pa_color", name: "Color", options: [{ code: "grey", name: "Grey" }] }, { code: "attribute_pa_talla", name: "Talla", options: [{ code: "s", name: "S" }, { code: "l", name: "L" }] }],
      stock_by: ["attribute_pa_color", "attribute_pa_talla"], stock: { grey: { s: false, l: true } },
    })!;
    const m = montaje(k, { attribute_pa_talla: ["l"] });
    expect([precio(k, m)!.minor, hayStock(k, m), hayStock(k, montaje(k, {}))]).toEqual([280000, true, null]);
    expect(enlace(k, k.url, new URLSearchParams("attribute_pa_talla=l&attribute_pa_color=<x>&redir=https://malo.com"))).toBe("https://kdnsbikes.com/p/?attribute_pa_talla=l");
    expect(enlace(conf, conf.url, new URLSearchParams("talla=S"))).toBe(conf.url);
    expect(normalizar(null)).toBeNull();
  });
});
