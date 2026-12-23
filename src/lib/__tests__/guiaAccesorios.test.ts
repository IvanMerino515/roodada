import { describe, expect, it } from "vitest";

import { alternar, AVISO_GARMIN, AVISO_MEZCLA, energiaDe, pasos, recomendar, recortarModos, specsGuia, tramos, type RespuestasAcc } from "../accesorios/recomendar";
import type { Accesorio, TipoAcc } from "../accesorios/tipos";

let id = 1000;
const acc = (tipo: TipoAcc, precio: number, specs: Accesorio["specs"] = {}, marca = `m${id}`): Accesorio => {
  id++;
  return { id, slug: `s${id}`, nombre: `N${id}`, modelo: "", modeloId: id, marca, marcaSlug: marca, tipo, precio: precio * 100, origen: "tienda", convertido: null, foto: null, peso: null, specs: specsGuia(specs) };
};
const principales = (todos: Accesorio[], r: Partial<RespuestasAcc>) => recomendar(todos, { tipos: ["delantera"], energia: "bateria", roodador: "curioso", ...r }).map((o) => o.items[0].a);
const mapas = { maps: true, turn_by_turn: true, rerouting: true, screen_type: "color", screen_size_in: 3, controls_radar: true, battery_hours: { max: 30 } };
const radar = { radar_range_m: 190, lumens_max: 150, connectivity: ["ant+"], brake_light: true, daylight_visible_km: 2, water_rating: "IPX7", modes_table: [{ modo: "Alto", lm: 50, horas: 12 }] };

describe("guía de accesorios: preguntas", () => {
  it("cinco como mucho además de qué busca si es una sola cosa; a avanzado y experto no se les pregunta por los mapas", () => {
    expect(pasos({ tipos: ["gps"], roodador: "novato" })).toEqual(["tipos", "roodador", "pide", "pantalla", "presupuesto"]);
    expect(pasos({ tipos: ["gps"], roodador: "experto" })).toEqual(["tipos", "roodador", "pantalla", "presupuesto"]);
    expect(pasos({ tipos: ["trasera"], roodador: "novato" })).toEqual(["tipos", "roodador", "donde", "energia", "presupuesto"]);
    expect(pasos({ tipos: ["trasera"], roodador: "avanzado" })).toContain("rato");
    expect(pasos({ tipos: ["radar"], roodador: "curioso" })).toEqual(["tipos", "roodador", "llevas", "salidas", "presupuesto"]);
    expect(pasos({ tipos: ["gps", "radar"], roodador: "curioso" })).not.toContain("llevas");
  });
  it("trasera con y sin radar se excluyen", () => {
    expect(alternar(["delantera", "trasera"], "radar")).toEqual(["delantera", "radar"]);
    expect(alternar(["radar"], "gps")).toEqual(["gps", "radar"]);
  });
  it("solo ofrece presupuestos que dan para algo", () => {
    expect(tramos([acc("gps", 120, mapas)], { tipos: ["gps"], roodador: "experto" })).toEqual([150, 300, 500, null]);
  });
});

describe("guía de accesorios: datos de las luces", () => {
  it("cuenta la luz fija, no el destello, y las horas con luz útil", () => {
    const destello = acc("delantera", 60, { lumens_max: 900, modes_table: [{ modo: "Alto", lm: 300, horas: 2 }, { modo: "Destello", lm: 900, horas: 200 }] });
    const fija = acc("delantera", 60, { lumens_max: 800, modes_table: [{ modo: "Alto", lm: 800, horas: 3 }] });
    expect(principales([destello, fija], { donde: "carretera", rato: "medio" })).toEqual([fija]);
  });
  it("con radar valen las horas con el radar encendido, y «solo radar» no es un modo de luz", () => {
    expect(recortarModos([{ modo: "Destello", lm: "0-100", horas: 20, horas_texto: "20 h con el radar desactivado · 11 h con el radar activado" }, { modo: "Solo radar", horas: 40 }])).toEqual([{ modo: "Destello", lm: 100, horas: 11 }]);
  });
  it("solo luces que esa bici puede alimentar; nunca de casco ni sin batería", () => {
    const [pila, ebike, dinamo] = [acc("delantera", 30), acc("delantera", 30, { ebike: true }), acc("delantera", 30, { alimentacion: "dinamo" })];
    const todos = [pila, ebike, dinamo, acc("delantera", 30, { montaje: "casco" }), acc("delantera", 30, { alimentacion: "externa" })];
    expect(principales(todos, {})).toEqual([pila]);
    expect(principales(todos, { energia: "e-bike" })).toEqual([ebike]);
    expect(principales(todos, { energia: "dinamo" })).toEqual([dinamo]);
    expect(energiaDe({ ebike_powered: true })).toBe("e-bike");
  });
  it("fuera los radares sin conexión publicada", () => {
    const [con, sin] = [acc("radar", 90, radar), acc("radar", 50, { ...radar, connectivity: undefined })];
    expect(principales([con, sin], { tipos: ["radar"] })).toEqual([con]);
  });
});

describe("guía de accesorios: resultado en tres", () => {
  it("lo no publicado cuenta como la media: no gana ni pierde por eso", () => {
    const [a, b] = [acc("gps", 100, mapas), acc("gps", 100, { ...mapas, battery_hours: undefined })];
    const o = recomendar([a, b], { tipos: ["gps"], roodador: "curioso", pide: "rutas" });
    expect(o[0].items[0].cumple).toBe(1);
  });
  it("completo, equilibrado con radar de la misma marca y listo, dentro del presupuesto y sin repetir", () => {
    const todos = [acc("gps", 450, mapas, "garmin"), acc("gps", 250, mapas, "igpsport"), acc("gps", 90, { ...mapas, screen_size_in: 2.4 }, "magene"), acc("radar", 120, radar, "igpsport"), acc("radar", 110, radar, "coospo")];
    const o = recomendar(todos, { tipos: ["gps"], roodador: "avanzado", presupuesto: 500 });
    expect(o.map((x) => [x.papel, ...x.items.map((y) => y.a.marca)])).toEqual([["completo", "garmin"], ["equilibrado", "igpsport", "igpsport"], ["listo", "magene"]]);
    expect(o[1].aviso).toBeNull();
    expect(o[2].pierde).toContain("pantalla más pequeña (2,4″)");
  });
  it("otra marca de radar si ahorra un 20 % o para llegar a tres, y con aviso", () => {
    const r: RespuestasAcc = { tipos: ["radar"], roodador: "curioso", llevas: "garmin", presupuesto: 200 };
    const suyo = acc("radar", 150, radar, "garmin");
    // Si no ahorra, solo entra para llegar a tres opciones (Edgar, 22-12), y nunca la primera
    expect(recomendar([suyo, acc("radar", 130, radar, "coospo")], r).map((x) => [x.papel, x.items[0].a.marca, x.aviso])).toEqual([["completo", "garmin", null], ["otra", "coospo", AVISO_GARMIN]]);
    const o = recomendar([suyo, acc("radar", 80, radar, "coospo")], r);
    expect(o.map((x) => [x.items[0].a.marca, x.aviso])).toEqual([["garmin", null], ["coospo", AVISO_GARMIN]]);
    expect(recomendar([acc("radar", 80, radar, "coospo")], { ...r, llevas: "wahoo" })[0].aviso).toBe(AVISO_MEZCLA);
  });
  it("nunca dice que no lo tiene si la marca no lo publica", () => {
    const o = recomendar([acc("gps", 400, mapas), acc("gps", 90, { ...mapas, rerouting: undefined })], { tipos: ["gps"], roodador: "curioso", pide: "rutas" });
    expect(o.at(-1)!.pierde.join()).toContain("no consta que tenga recálculo");
  });
  it("con poco dinero y solo velocidad, el magnético vale", () => {
    const iman = acc("gps", 25, { positioning_type: "magnetico", screen_size_in: 1.7, maps: false });
    const o = recomendar([iman, acc("gps", 45, { screen_type: "color", screen_size_in: 3, battery_hours: { max: 30 }, maps: false })], { tipos: ["gps"], roodador: "novato", pide: "velocidad", presupuesto: 50 });
    expect(o.at(-1)!.items[0].a).toBe(iman);
  });
  it("tres opciones siempre que haya tres modelos, y la primera dice por qué lo es", () => {
    const todos = [400, 390, 380, 370].map((p, i) => acc("gps", p, { ...mapas, battery_hours: { max: 30 - i * 8 } }));
    const o = recomendar(todos, { tipos: ["gps"], roodador: "curioso", pide: "rutas", presupuesto: 500 });
    expect(new Set(o.map((x) => x.items[0].a.modeloId)).size).toBe(3);
    expect(o[0].motivo).toContain("Es la opción que más cumple de lo que has pedido: ");
    expect(o[0].motivo).toMatch(/cuesta .+ menos, a cambio de esto: menos batería/);
    expect(o.slice(1).every((x) => x.motivo === null)).toBe(true);
  });
});
