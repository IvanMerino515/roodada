import { describe, expect, it } from "vitest";

import { buscar, indexar, norm, type Entrada } from "../buscar";

const e = (p: Partial<Entrada> & Pick<Entrada, "tipo" | "titulo">): Entrada => ({ href: `/${norm(p.titulo).replace(/ /g, "-")}`, texto: p.titulo, ...p });
const ind = indexar([
  e({ tipo: "marca", titulo: "Garmin", texto: "Garmin garmin", peso: 150 }),
  e({ tipo: "marca", titulo: "Cervélo", texto: "Cervélo cervelo", peso: 40 }),
  e({ tipo: "seccion", titulo: "Luces con radar", texto: "Luces con radar luz radar varia", peso: 27 }),
  e({ tipo: "bici", titulo: "Specialized Tarmac SL8 Expert", texto: "Specialized Tarmac SL8 Expert Tarmac SL8 Carretera", grupo: "m1", venta: true }),
  e({ tipo: "bici", titulo: "Specialized Tarmac SL8 Pro", texto: "Specialized Tarmac SL8 Pro Tarmac SL8 Carretera", grupo: "m1", venta: true }),
  e({ tipo: "bici", titulo: "Specialized Tarmac SL7 Comp", texto: "Specialized Tarmac SL7 Comp Tarmac SL7 Carretera", grupo: "m2", venta: false }),
  e({ tipo: "accesorio", titulo: "Garmin Varia RCT715", texto: "Garmin Varia RCT715 Luces con radar luz radar", grupo: "p1", venta: true }),
  e({ tipo: "accesorio", titulo: "Garmin Edge 1050", texto: "Garmin Edge 1050 Ciclocomputadores GPS", grupo: "p2", venta: true }),
]);

describe("buscador", () => {
  it("normaliza tildes, mayúsculas y signos", () => {
    expect(norm("Cervélo S5 — Dura-Ace")).toBe("cervelo s5 dura ace");
  });

  it("menos de 2 letras no busca", () => {
    expect(buscar(ind, "g", { marca: 5 })).toEqual([]);
  });

  it("agrupa por tipo en orden: marca, sección, bici, accesorio", () => {
    const g = buscar(ind, "garmin", { marca: 3, accesorio: 5 });
    expect(g.map((x) => x.tipo)).toEqual(["marca", "accesorio"]);
    expect(g[1].items.map((r) => r.titulo)).toEqual(["Garmin Edge 1050", "Garmin Varia RCT715"]);
  });

  it("todas las palabras, como inicio de palabra y sin tildes", () => {
    expect(buscar(ind, "cervelo", { marca: 3 })[0].items[0].titulo).toBe("Cervélo");
    expect(buscar(ind, "tarm sl8", { bici: 9 })[0].total).toBe(2);
    expect(buscar(ind, "armin", { marca: 3 })).toEqual([]);
  });

  it("sinónimos de la sección: «radar» llega a la sección y a la luz", () => {
    const g = buscar(ind, "radar", { seccion: 3, accesorio: 3 });
    expect(g.map((x) => [x.tipo, x.items[0].titulo])).toEqual([["seccion", "Luces con radar"], ["accesorio", "Garmin Varia RCT715"]]);
  });

  it("en sugerencias, una bici por modelo; a la venta delante", () => {
    const g = buscar(ind, "tarmac", { bici: 5 }, true);
    expect(g[0].items.map((r) => r.titulo)).toEqual(["Specialized Tarmac SL8 Expert", "Specialized Tarmac SL7 Comp"]);
    expect(g[0].total).toBe(3);
  });
});
