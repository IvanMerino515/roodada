import { describe, expect, it } from "vitest";

import { aDireccion, filtrar, filtrosDe, leerFiltros, opcionesDe, SIN_FILTROS } from "../productos/filtros";
import { listadoDe, rutaElegida } from "../productos/familias";
import type { Producto } from "../productos/tipos";

const p = (id: number, marca: string, precio: number | null, specs: Record<string, unknown>, extra: Partial<Producto> = {}) =>
  ({ id, slug: `p${id}`, nombre: `Edge ${id}`, modelo: "Edge", marca, marcaSlug: marca.toLowerCase(), familia: "ciclocomputador", precio, enStock: true, peso: null, talla: null, specs, ...extra }) as unknown as Producto;
const gps = listadoDe(["ciclocomputadores", "con-gps"])!;
const xs = [
  p(1, "Garmin", 50000, { has_gps: true, maps: true, screen_size_in: 3.5, battery_hours: { max: 35 } }),
  p(2, "Garmin", 20000, { has_gps: true, maps: false, screen_size_in: 2.4, battery_hours: { max: 20 } }, { enStock: false }),
  p(3, "Sigma", 3000, { has_gps: false }),
  p(4, "Bryton", 10000, { has_gps: true, battery_hours: { max: 30 } }),
];
const ids = (sp: Record<string, string>, l = gps) => { const r = filtrar(xs, leerFiltros(sp, l, xs), l); return [r.lista.map((x) => x.id), r.sinDato]; };

describe("filtros de accesorios", () => {
  it("sin filtros: primero lo que se puede comprar y, luego, por precio", () => {
    expect(filtrar(xs, SIN_FILTROS, gps).lista.map((x) => x.id)).toEqual([3, 4, 1, 2]);
    expect(ids({ orden: "precio-desc" })[0]).toEqual([1, 4, 3, 2]);
  });
  it("combina marca, precio, texto y los filtros propios", () => {
    expect(ids({ marca: "Garmin", precioMax: "300" })[0]).toEqual([2]);
    expect(ids({ q: "GARMIN edge" })[0]).toEqual([1, 2]);
    expect(ids({ navegacion: "mapas", pantalla: "grande" })[0]).toEqual([1]);
    expect(ids({ navegacion: "sin-gps" })[0]).toEqual([3]);
  });
  it("quien no publica el dato no sale, y se cuenta", () => {
    expect(ids({ navegacion: "mapas" })).toEqual([[1], 1]); // Bryton no dice si lleva mapas
    expect(ids({ autonomia: "30" })).toEqual([[4, 1], 1]);
  });
  it("lo que no se entiende se ignora y la dirección va y vuelve igual", () => {
    expect(leerFiltros({ marca: "<x>", orden: "constructor", navegacion: "toString", pagina: "-2", lumenes: "ciudad", precioMin: "abc" }, gps, xs)).toEqual({ ...SIN_FILTROS, marca: undefined, precioMin: undefined, precioMax: undefined, q: undefined });
    const f = leerFiltros({ marca: "garmin", navegacion: "mapas", orden: "peso", pagina: "2", precioMax: "600" }, gps, xs);
    expect(leerFiltros(Object.fromEntries(new URLSearchParams(aDireccion(f))), gps, xs)).toEqual(f);
  });
  it("el subtipo solo cuenta si es del tipo elegido", () => {
    expect(rutaElegida("/accesorios/luces", "/accesorios/luces/traseras")).toBe("/accesorios/luces/traseras");
    expect(rutaElegida("/accesorios/smartwatches", "/accesorios/luces/traseras")).toBe("/accesorios/smartwatches");
    expect(rutaElegida("/accesorios/luces", null)).toBe("/accesorios/luces");
  });
  it("los lúmenes elegidos en Luces valen en sus tres secciones", () => {
    // Una clave de solo cifras se colaría la primera
    expect(Object.keys(filtrosDe(listadoDe(["luces"])!).lumenes.opciones).at(-1)).toBe("1501-");
    for (const r of [["luces"], ["luces", "delanteras"], ["luces", "traseras"], ["luces", "con-radar"]]) {
      expect(leerFiltros({ lumenes: "100-400" }, listadoDe(r)!, []).propios).toEqual({ lumenes: "100-400" });
    }
  });
  it("las opciones sin productos no salen", () => {
    expect(opcionesDe(filtrosDe(gps).pantalla, xs).map((o) => o.k)).toEqual(["compacta", "grande"]);
  });
  it("rodillos: apps y cambios son listas", () => {
    const l = listadoDe(["rodillos", "transmision-directa"])!;
    const r = [p(1, "Elite", 1, { apps: ["zwift", "rouvy"], drivetrains: ["sram-12"], accuracy_pct: 1 }), p(2, "Tacx", 2, { apps: ["rouvy"], drivetrains: ["shimano-12"] })];
    const va = (sp: Record<string, string>) => filtrar(r, leerFiltros(sp, l, r), l).lista.map((x) => x.id);
    expect(va({ app: "zwift" })).toEqual([1]);
    expect(va({ app: "rouvy", cambio: "shimano-12" })).toEqual([2]);
    expect(va({ precision: "2" })).toEqual([1]);
  });
});
