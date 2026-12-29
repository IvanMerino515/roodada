// Nota calidad-precio: lo que trae frente a lo normal a su precio.
import { describe, expect, it } from "vitest";

import { buildCatalog, type ListingRow } from "../../catalog/build";
import { materialRuedas, puntuarPiezas, type Piezas } from "../../catalog/piezas";
import type { Bike } from "../../catalog/types";
import { calcularCurvas, etiquetaNota, explicarNota, notaCalidad, pesosDe, tieneNota, type BiciNota } from "../calidad";
import { DEFAULT_FORMULA } from "../quality";
import fixture from "./fixtures/catalogo.json";

const bikes = buildCatalog(fixture.listing as ListingRow[], [], DEFAULT_FORMULA);
const piezas: Piezas = { ruedas: null, suspension: null };
const curvas = calcularCurvas(bikes.map((bici) => ({ bici: bici as BiciNota, piezas })));
const nota = (b: Bike, p = piezas) => notaCalidad(b, p, curvas).total;
const road = bikes.find((b) => b.category === "bici-carretera" && !b.electric && b.inStock && b.tier === 3 && b.quality.total > 3 && b.quality.total < 7)!;

describe("nota calidad-precio", () => {
  it("los pesos suman 100; donde cuenta el potenciómetro, 5 más (3 en eléctricas)", () => {
    for (const category of ["bici-carretera", "bici-gravel", "bici-mtb", "bici-urbana"] as const)
      for (const electric of [true, false]) {
        const p = pesosDe({ category, electric });
        expect(Object.values(p).reduce((x, y) => x + y, 0)).toBeCloseTo(!p.potenciometro ? 100 : electric ? 103 : 105);
      }
  });
  it("lo normal es un 6: la media de cada grupo está ahí", () => {
    const notas = bikes.filter(tieneNota).map((b) => b.quality.total);
    expect(notas.reduce((x, y) => x + y, 0) / notas.length).toBeCloseTo(6, 0);
  });
  it("mejor grupo o ruedas de carbono al mismo precio, mejor nota; sin saber las ruedas, neutro", () => {
    expect(nota({ ...road, tier: 5 })).toBeGreaterThan(nota(road));
    expect(nota(road, { ruedas: 1, suspension: null })).toBeGreaterThan(nota(road));
    expect(nota(road, { ruedas: 0.4, suspension: null })).toBeLessThanOrEqual(nota(road));
  });
  it("traer potenciómetro sube la nota 1 punto", () => {
    const con = (powerMeter: boolean) => nota({ ...road, specs: { ...road.specs, powerMeter } });
    expect(con(true) - con(false)).toBeCloseTo(1);
  });
  it("lo mismo más barato, mejor nota", () => {
    expect(nota({ ...road, priceCents: road.priceCents * 0.7 })).toBeGreaterThan(nota(road));
  });
  it("sin precio no hay nota", () => {
    expect(tieneNota({ ...road, quality: notaCalidad({ ...road, priceCents: 0, inStock: false }, piezas, curvas) })).toBe(false);
  });
  it("etiquetas de Edgar", () => {
    expect([8, 7, 5.5, 5.4].map(etiquetaNota)).toEqual(["Muy buena compra", "Buena compra", "Precio justo", "Las hay mejor equipadas"]);
  });
  it("la explicación no trae datos rotos y nunca pasa de 3 y 3", () => {
    const e = bikes.map((b) => explicarNota(b, curvas)).filter((v) => v !== null);
    expect(e.length).toBeGreaterThan(bikes.length / 3);
    for (const v of e) {
      expect([...v.suma, ...v.resta, v.con].join(" ")).not.toMatch(/undefined|null|NaN|Infinity/);
      expect(Math.max(v.suma.length, v.resta.length)).toBeLessThanOrEqual(3);
      for (const l of [...v.suma, ...v.resta]) expect(l).toMatch(/: (el [1-9]\d? % de|todas|ninguna de) las bicis parecidas /);
    }
  });
});

describe("piezas", () => {
  it("material de las ruedas: lo que dice la ficha, los modelos comprobados y, si no, sin dato", () => {
    expect(materialRuedas("Newmen Streem A.49/A.54")).toBe(1);
    expect(materialRuedas("Reserve 42TA, DT Swiss 350, alloy nipples")).toBe(1);
    expect(materialRuedas("Race Face ARC 30")).toBe(0.4);
    expect(materialRuedas("Alloy double wall")).toBe(0.4);
    expect(materialRuedas("Ruedas de la casa")).toBeNull();
    expect(materialRuedas("Llanta ligera, buje de aluminio con rodamientos sellados")).toBeNull();
  });
  it("el amortiguador solo cuenta en las de doble suspensión", () => {
    const t = { ruedas: "", horquilla: "Fox 36 Factory", amortiguador: "Suntour Edge" };
    expect(puntuarPiezas(t, false).suspension).toBe(1);
    expect(puntuarPiezas(t, true).suspension).toBeLessThan(1);
  });

  it("si no hay 5 a ±10 % de su precio, amplía el margen; más allá de ±30 % no compara", () => {
    const clave = Object.keys(curvas).find((k) => curvas[k].filas.some((f) => f[0] === road.id))!;
    const con = (factor: number) => {
      const filas = Array.from({ length: 5 }, (_, i) => [-1 - i, Math.round(road.priceCents * factor), 0, 0, ...Array(10).fill(0)]) as (typeof curvas)[string]["filas"];
      return explicarNota(road, { [clave]: { ...curvas[clave], filas } });
    };
    expect(con(1.05)).not.toBeNull();
    expect(con(1.28)).not.toBeNull();
    expect(con(1.4)).toBeNull();
  });
});
