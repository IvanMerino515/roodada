import { describe, expect, it } from "vitest";

import { cualElegir, relacion } from "../productos/elegir";
import { comparar, horasDeCarga, etiquetaDe, seleccion, seleccionDe } from "../productos/comparar";
import { familiaDe, listadoDe, migas } from "../productos/familias";
import { aLaVentaProducto, avisosPrecio, precioDe, precioTexto, type OfertaBruta } from "../productos/precio";
import { cambios } from "../productos/rodillo";
import { sistemasPropios } from "../productos/reloj";
import { alternativas, deLaMarca, hermanos, otrasVersiones } from "../productos/relacionados";
import { preguntasProducto, productoJsonLd } from "../productos/seo";
import { apartados, autonomiaLuz, avisos, vistazo } from "../productos/specs";
import type { Producto } from "../productos/tipos";

const oferta = (o: Partial<OfertaBruta>): OfertaBruta => ({
  id: 1, final_price_cents: 4995, in_stock: true, url: "https://tienda.example/x", affiliate_url: null,
  original_currency: null, original_price_minor: null, tienda: "Knog (tienda oficial)", envio: null, ...o,
});

const producto = (p: Partial<Producto>): Producto => ({
  id: 1, slug: "knog-blinder", nombre: "Blinder", modelo: "Blinder", modeloId: 1, marca: "Knog", marcaSlug: "knog",
  familia: "luz-trasera", tipo: null, precio: 4995, origen: "tienda", convertido: null, enStock: true,
  salida: { ofertaId: 1, tienda: "Knog (tienda oficial)", url: "https://tienda.example/x", afiliado: null, envio: null },
  foto: null, peso: 40, colores: [], talla: null, publicado: true, descripcion: null, destacados: [], specs: {}, discrepancias: [], ...p,
});

describe("familias", () => {
  it("clasifica por categoría, radar y posición", () => {
    expect(familiaDe("electronica-ciclocomputadores", {})).toBe("ciclocomputador");
    expect(familiaDe("electronica-relojes", {})).toBe("reloj");
    expect(familiaDe("accesorio-luces", { radar: true, position: "trasera" })).toBe("luz-radar");
    expect(familiaDe("accesorio-luces", { radar: false, position: "combo" })).toBe("luz-radar");
    expect(familiaDe("accesorio-luces", { radar: false, position: "delantera" })).toBe("luz-delantera");
    expect(familiaDe("accesorio-luces", { radar: false, position: "trasera" })).toBe("luz-trasera");
    expect(familiaDe("bici-carretera", {})).toBeNull();
  });
  it("las migas y los listados usan las mismas rutas", () => {
    const m = migas("luz-radar");
    expect(m.map((x) => x.ruta)).toEqual(["/accesorios", "/accesorios/luces", "/accesorios/luces/con-radar"]);
    expect(listadoDe(["luces", "con-radar"])).toEqual({ clase: "familia", familia: "luz-radar" });
    expect(listadoDe(["luces"])).toEqual({ clase: "grupo", grupo: "luces" });
    expect(listadoDe([])).toEqual({ clase: "indice" });
    expect(listadoDe(["no-existe"])).toBeNull();
    expect(migas("reloj", { has_gps: true }).map((x) => x.ruta)).toEqual(["/accesorios", "/accesorios/smartwatches", "/accesorios/smartwatches/con-gps"]);
    expect(listadoDe(["smartwatches", "con-gps"])).toMatchObject({ familia: "reloj", seccion: { ruta: "con-gps" } });
  });
});

describe("precio (ACCESORIOS_FRONT.md)", () => {
  it("1. tienda: la oferta en stock más barata", () => {
    const r = precioDe([oferta({ id: 1, final_price_cents: 5995 }), oferta({ id: 2, final_price_cents: 4995 }), oferta({ id: 3, final_price_cents: 3995, in_stock: false })], null, {}, null);
    expect(r).toMatchObject({ precio: 4995, origen: "tienda", enStock: true, salida: { ofertaId: 2 } });
  });
  it("2. sin stock en ninguna: la más barata, marcada sin stock", () => {
    const r = precioDe([oferta({ final_price_cents: 3995, in_stock: false })], null, {}, null);
    expect(r).toMatchObject({ precio: 3995, origen: "tienda", enStock: false });
  });
  it("3. Rockbros: oferta sin precio + PVP convertido + nota; se sale por la tienda española", () => {
    const specs = { precio_convertido: { moneda: "USD", original_minor: 1999 }, precio_nota_i: "El precio proviene de la tienda global." };
    const r = precioDe([oferta({ final_price_cents: null, url: "https://rockbros.es/search?q=1", tienda: "Rockbros España (tienda oficial)", envio: "Envía desde Polonia." })], 1851, specs, null);
    expect(r).toMatchObject({ precio: 1851, origen: "pvp", enStock: null, convertido: { moneda: "USD", original: 1999 }, salida: { url: "https://rockbros.es/search?q=1" } });
    const p = producto({ ...r, marca: "Rockbros", specs });
    expect(precioTexto(p)).toMatch(/^Desde 18,51/);
    const ayuda = avisosPrecio(p);
    expect(ayuda[0]).toContain("dólares");
    expect(ayuda[1]).toBe("El precio proviene de la tienda global.");
    expect(ayuda[2]).toBe("Envío: la web avisa: Envía desde Polonia.");
  });
  it("solo PVP sin tienda: se sale por la web de la marca y lo dice el ⓘ", () => {
    const r = precioDe([], 9995, {}, "https://sigma.bike/rox");
    expect(r).toMatchObject({ precio: 9995, origen: "pvp", salida: { ofertaId: null, url: "https://sigma.bike/rox" } });
    const p = producto({ ...r, marca: "Sigma" });
    expect(precioTexto(p)).toMatch(/^PVP 99,95/);
    expect(avisosPrecio(p)).toEqual(["Precio oficial de Sigma; se vende en tiendas y cada una puede variarlo."]);
  });
  it("4. sin precio (BBB): ni precio ni ⓘ, y no está «a la venta»", () => {
    const r = precioDe([], null, {}, "https://bbb.example");
    const p = producto({ ...r });
    expect(p.origen).toBe("sin_precio");
    expect(precioTexto(p)).toBe("Precio no publicado");
    expect(avisosPrecio(p)).toEqual([]);
    expect(aLaVentaProducto(p)).toBe(false);
  });
  it("el envío nunca se suma al precio", () => {
    const r = precioDe([oferta({ final_price_cents: 10000, envio: "Envío 11,90 €" })], null, {}, null);
    expect(r.precio).toBe(10000);
  });
});

describe("relacionados", () => {
  const reloj = (id: number, talla: string, precio: number, edicion = "fēnix 9 Pro") =>
    producto({ id, slug: `r${id}`, modeloId: id, familia: "reloj", marca: "Garmin", marcaSlug: "garmin", talla, precio, specs: { edicion } });
  it("hermanos: mismo reloj en otros tamaños, de menor a mayor", () => {
    const todos = [reloj(1, "51 mm", 129999), reloj(2, "43 mm", 119999), reloj(3, "47 mm", 119999), reloj(4, "47 mm", 99999, "Forerunner")];
    expect(hermanos(todos[0], todos).map((x) => x.talla)).toEqual(["43 mm", "47 mm", "51 mm"]);
    expect(hermanos(todos[3], todos)).toEqual([]);
  });
  it("alternativas: otras marcas, ±30 % y la más cercana primero; de la marca: otro modelo", () => {
    const p = producto({ id: 1, precio: 10000 });
    const todos = [
      p,
      producto({ id: 2, modeloId: 2, marca: "Lezyne", marcaSlug: "lezyne", precio: 12500 }),
      producto({ id: 3, modeloId: 3, marca: "Lezyne", marcaSlug: "lezyne", precio: 9000 }),
      producto({ id: 4, modeloId: 4, marca: "Lezyne", marcaSlug: "lezyne", precio: 20000 }),
      producto({ id: 5, modeloId: 5, marca: "Sigma", marcaSlug: "sigma", precio: 9500, enStock: false }),
      producto({ id: 6, modeloId: 6, precio: 3000 }),
    ];
    expect(alternativas(p, todos).map((x) => x.id)).toEqual([3, 2]);
    expect(deLaMarca(p, todos).map((x) => x.id)).toEqual([6]);
  });
});

describe("datos de la ficha", () => {
  it("lúmenes estimados desde lux llevan su ⓘ; la autonomía de Knog Blinder es a máxima potencia", () => {
    const p = producto({ specs: { lumens_max: 1000, lumens_estimado: { nota_i: "La información original la da en lux." }, battery_hours: { alta: 2 } } });
    const filas = apartados(p).flatMap((g) => g.filas);
    expect(filas.find((f) => f.label === "Lúmenes máximos")).toMatchObject({ valor: "1.000 lm", info: "La información original la da en lux." });
    expect(autonomiaLuz({ alta: 2 })).toBe("2 h a máxima potencia");
    expect(autonomiaLuz({ max: 270 })).toBe("Hasta 270 h");
  });
  it("nunca enseña claves internas de la marca", () => {
    const p = producto({ specs: { tipo_lezyne: "x", shopify_variant: 1, sku: "1", marca_trek: "y" } });
    const texto = JSON.stringify(apartados(p));
    expect(texto).not.toMatch(/lezyne|shopify|trek/i);
  });
  it("avisos: dinamo y varias unidades; nunca data_notes", () => {
    expect(avisos(producto({ specs: { alimentacion: "dinamo", unidades: 2 } }))).toEqual([
      "Luz de dinamo: funciona solo con un buje dinamo en la bici (no lleva batería).",
      "El precio es por 2 unidades (no es un pack de delantera y trasera).",
    ]);
  });
  it("de un vistazo en una luz con radar", () => {
    expect(vistazo(producto({ familia: "luz-radar", peso: null, specs: { radar_range_m: 140, lumens_max: 65, battery_hours: { max: 16 } } }))).toEqual([
      "140 m de radar",
      "65 lm",
      "hasta 16 h",
    ]);
  });
});

describe("ficha de ciclocomputador (tickets T1-T13)", () => {
  const gps = (specs: Record<string, unknown>, p: Partial<Producto> = {}) => producto({ familia: "ciclocomputador", tipo: "gps", specs, ...p });
  const fila = (p: Producto, label: string) => apartados(p).flatMap((g) => g.filas).find((f) => f.label.startsWith(label));

  it("sin dato no hay fila, salvo el idioma; un «false» sale como «No»", () => {
    const p = gps({ has_gps: false, maps: false }, { peso: null });
    expect(apartados(p).flatMap((g) => g.filas).map((f) => [f.label, f.valor])).toEqual([
      ["Tipo", "Ciclocomputador sin GPS"],
      ["Mapas", "No"],
      ["Idioma español", "No especificado por el fabricante"],
    ]);
    expect(fila(p, "Idioma")?.info).toBeTruthy();
  });
  it("lee las claves nuevas y, si faltan, las antiguas", () => {
    const nuevo = gps({ screen_type: "monocromo", screen_size_in: 2.4, battery_hours: { min: 9, max: 20 }, charging: "usb-c", screen: { color: true, size_in: 9 }, battery: { hours: { max: 99 } } });
    expect([fila(nuevo, "Color")?.valor, fila(nuevo, "Tamaño")?.valor, fila(nuevo, "Autonomía")?.valor, fila(nuevo, "Carga")?.valor]).toEqual(["Monocromo", "2,4″", "De 9 a 20 h", "USB-C"]);
    const viejo = gps({ screen: { color: true, size_in: 3.5 }, battery: { hours: { max: 35 }, charging: "usb-c" } });
    expect([fila(viejo, "Color")?.valor, fila(viejo, "Tamaño")?.valor, fila(viejo, "Autonomía")?.valor, fila(viejo, "Carga")?.valor]).toEqual(["Color", "3,5″", "Hasta 35 h", "USB-C"]);
  });
  it("nota y discrepancia van al ⓘ; la nota manda y «no indica» no es discrepancia", () => {
    const d = { campo: "water_rating", web: "IP67", tecnica: "IPX7" };
    expect(fila(gps({ water_rating: "IPX7" }, { discrepancias: [d] }), "Resistencia")?.info).toContain("El dato de la web oficial es IP67, sin embargo en su ficha técnica especifica IPX7.");
    const conNota = gps({ language_es: true, notas_campo: { language_es: "Puede requerir actualizar el sistema." } }, { discrepancias: [{ campo: "language_es", web: "a", tecnica: "b" }] });
    expect(fila(conNota, "Idioma")).toMatchObject({ valor: "Sí", info: "Puede requerir actualizar el sistema." });
    expect(fila(gps({ charging: "usb-c" }, { discrepancias: [{ campo: "charging", web: "(no indica)", tecnica: "USB-C" }] }), "Carga")?.info).toBeUndefined();
  });
  it("perfil de altura y asistente de subidas son datos distintos", () => {
    const soloPerfil = gps({ elevation_graph: true, climb_profile: false });
    expect([fila(soloPerfil, "Perfil")?.valor, fila(soloPerfil, "Asistente")?.valor]).toEqual(["Sí", "No"]);
    expect(vistazo(soloPerfil)).toContain("perfil de altura");
    const soloAsistente = gps({ climb_profile: true, climb_profile_name: "ClimbPro" });
    expect([fila(soloAsistente, "Perfil"), fila(soloAsistente, "Asistente")?.valor]).toEqual([undefined, "Sí · ClimbPro"]);
    expect(vistazo(soloAsistente)).not.toContain("perfil de altura");
  });
  it("capacidad y carga solar; el idioma no enseña discrepancia", () => {
    const p = gps({ battery_mah: 1200, battery_solar: true, language_es: true }, { discrepancias: [{ campo: "language_es", web: "sí", tecnica: "no" }] });
    expect([fila(p, "Capacidad")?.valor, fila(p, "Carga solar")?.valor, fila(p, "Idioma")?.info]).toEqual(["1.200 mAh", "Sí", undefined]);
  });
  it("toda fila de Navegación lleva su explicación, distinta si es «Sí» o «No»", () => {
    const campos = ["multiband", "maps", "turn_by_turn", "rerouting", "on_device_routing", "climb_profile", "elevation_graph", "barometric_altimeter"];
    const nav = (v: boolean) => apartados(gps({ gnss: ["gps"], ...Object.fromEntries(campos.map((c) => [c, v])) })).find((g) => g.titulo === "Navegación")!.filas;
    const [si, no] = [nav(true), nav(false)];
    expect(si).toHaveLength(9);
    si.forEach((f, i) => {
      expect(f.info).toBeTruthy();
      if (f.label !== "Satélites") expect(f.info).not.toBe(no[i].info);
    });
    expect(fila(gps({ multiband: false, notas_campo: { multiband: "Nota." } }), "GPS multibanda")?.info).toMatch(/^Usa una sola.* Nota\.$/);
  });
  it("magnético: aviso y de un vistazo", () => {
    const p = gps({ has_gps: false, positioning_type: "magnetico", battery_kind: "pila", battery_model: "CR 2032, 3V", screen_size_in: 2 }, { peso: 62 });
    expect(avisos(p)).toEqual(["Tecnología magnética: no GPS."]);
    expect(vistazo(p)).toEqual(["sin GPS (magnético)", "pila CR 2032", "62 g"]);
    expect(fila(p, "Asistente")).toBeUndefined();
    expect(fila(gps({ has_gps: false, rerouting: false }), "Recalcula")?.info).toMatch(/^No tiene GPS/);
  });
});

describe("ficha de reloj (mockup M1, tickets T18-T23)", () => {
  const reloj = (specs: Producto["specs"], x: Partial<Producto> = {}) => producto({ familia: "reloj", marca: "Garmin", marcaSlug: "garmin", nombre: "fēnix", talla: "47 mm", peso: 80, specs, ...x });
  const fila = (p: Producto, l: string) => apartados(p).flatMap((g) => g.filas).find((f) => f.label === l);

  it("sin dato no hay fila, salvo el idioma; un «false» sale como «No»", () => {
    const p = reloj({ has_ecg: false });
    expect(fila(p, "ECG")?.valor).toBe("No");
    expect(fila(p, "SpO2")).toBeUndefined();
    expect(fila(p, "Idioma español")?.valor).toBe("No especificado por el fabricante");
    expect(fila(p, "Diámetro de la esfera")?.valor).toBe("47 mm");
    expect(fila(reloj({}, { talla: "S/M" }), "Talla de la correa")?.valor).toBe("S/M");
  });
  it("batería por modos: horas a días; las notas internas no salen", () => {
    const p = reloj({ battery_hours_smartwatch: 384, battery_hours_gps: 47, battery_hours_gps_music: 7, notas_campo: { battery_hours_gps_music: "7,5 h según el manual; se guarda 7 h (entero, redondeo a la baja por decisión de Edgar)." } });
    expect(fila(p, "Modo reloj")?.valor).toBe("Hasta 16 días");
    expect(fila(p, "Con GPS")?.valor).toBe("Hasta 47 h");
    expect(fila(p, "Con GPS y música")?.info).toBe("7,5 h según el manual.");
    expect(fila(reloj({ battery_hours_gps: 81, battery_hours_nota: "Manual: 54/81 h. Se guarda la cifra con carga solar (regla de Edgar)." }), "Con GPS")?.info).toBe("Manual: 54/81 h.");
    expect(fila(reloj({ battery_smartwatch_days: 6.5 }), "Modo reloj")?.valor).toBe("Hasta 6,5 días");
  });
  it("perfil de altura y asistente de subidas, por separado; recuperación con el nombre de la marca", () => {
    const p = reloj({ elevation_graph: true, has_training_load: true, training_load_system: "Training Load" });
    expect(fila(p, "Perfil de altura de la ruta")?.valor).toBe("Sí");
    expect(apartados(p).flatMap((g) => g.filas).some((f) => f.label.startsWith("Asistente de subidas"))).toBe(false);
    expect(vistazo(p)).toContain("perfil de altura");
    expect(fila(p, "Carga de entrenamiento")?.valor).toBe("Sí (Training Load)");
    expect(sistemasPropios(p.specs)).toMatchObject([{ nombre: "Training Load", info: expect.stringMatching(/^Carga de entrenamiento\. /) }]);
  });
  it("agua: ATM y metros; el ⓘ solo cuenta su nivel y no contradice a un reloj de buceo", () => {
    const agua = fila(reloj({ water_rating_atm: 10, water_rating: "WR100" }), "ATM");
    expect(agua).toMatchObject({ valor: "10 ATM · 100 m", info: "¿Qué aguanta? Natación y snorkel. No sirve para bucear." });
    expect(fila(reloj({ water_rating_atm: 10, water_rating: "Buceo (100 metros)" }), "ATM")?.info).toContain("hecho para bucear");
    expect(fila(reloj({}), "ATM")).toBeUndefined();
  });
  it("GPS en una sola fila", () => {
    const gps = (s: Producto["specs"]) => { const p = reloj(s); expect(fila(p, "GPS multibanda")).toBeUndefined(); return fila(p, "GPS"); };
    expect(gps({ has_gps: true, multiband_gnss: true })?.valor).toBe("Sí, multibanda");
    expect(gps({ has_gps: true, multiband_gnss: false })).toMatchObject({ valor: "Sí", info: expect.stringContaining("una sola frecuencia") });
    expect(gps({ has_gps: false, multiband_gnss: false })?.valor).toBe("No");
  });
  it("otras versiones: mismo modelo y otra edición; los tamaños van en el selector", () => {
    const v = (id: number, edicion: string, modeloId = 1) => reloj({ edicion }, { id, modeloId });
    const todos = [v(1, "Race Acero"), v(2, "Race Titanio"), v(3, "Race Acero"), v(4, "Ocean", 2)];
    expect(otrasVersiones(todos[0], todos).map((x) => x.id)).toEqual([2]);
  });
});

describe("comparador de luces", () => {
  const luz = (slug: string, specs: Producto["specs"], p: Partial<Producto> = {}) => producto({ id: slug.length, slug, familia: "luz-delantera", specs: { position: "delantera", ...specs }, ...p });
  const fila = (ps: Producto[], label: string) => comparar(ps).flatMap((g) => g.filas).find((f) => f.label === label);
  const gana = (ps: Producto[], label: string) => fila(ps, label)?.celdas.map((c) => c.gana);

  it("nunca mezcla delanteras y traseras, sin repetir y cuatro como mucho", () => {
    const t = { position: "trasera" };
    const todos = [luz("a", {}), luz("b", {}), luz("c", t), luz("d", {}), luz("e", {}), luz("f", {}), luz("r", {}, { familia: "reloj" })];
    const ver = (tipo: string | undefined, s: string) => { const r = seleccion(tipo, [...s], todos); return [r.pos, r.luces.map((p) => p.slug).join("")]; };
    expect(ver("delanteras", "abcdefa")).toEqual(["delantera", "abde"]);
    expect(ver("traseras", "abc")).toEqual(["trasera", "c"]);
    expect(ver(undefined, "ca")).toEqual(["trasera", "c"]);
    expect(ver("zzz", "xr")).toEqual(["delantera", ""]);
  });
  it("gana la mejor: menos precio y peso, más lúmenes; con empate total o un solo dato, ninguna", () => {
    const a = luz("a", { lumens_max: 800, water_rating: "IPX7", beam_range_m: 90 }, { precio: 5000, peso: 100 });
    const b = luz("b", { lumens_max: 1200, water_rating: "IP67" }, { precio: 9000, peso: 150 });
    expect([gana([a, b], "Precio"), gana([a, b], "Peso"), gana([a, b], "Lúmenes máximos")]).toEqual([[true, false], [true, false], [false, true]]);
    expect(gana([a, b], "Resistencia al agua")).toEqual([false, false]);
    expect(fila([a, b], "Alcance del haz")).toMatchObject({ cambia: true, celdas: [{ gana: false }, { valor: null, noAplica: undefined }] });
    expect(fila([a, b], "Cámara")).toBeUndefined();
  });
  it("los lúmenes estimados no ganan, ni una dinamo compite con una de batería", () => {
    const a = luz("a", { lumens_max: 800, battery_hours: { max: 10 }, charging: "Type-C" });
    const est = luz("b", { lumens_max: 1200, lumens_estimado: { nota_i: "x" } });
    const din = luz("c", { lumens_max: 1200, alimentacion: "dinamo" }, { peso: 20 });
    expect(gana([a, est], "Lúmenes máximos")).toEqual([false, false]);
    expect(gana([a, din], "Peso")).toEqual([false, false]);
    expect(fila([a, din], "Autonomía")?.celdas[1].noAplica).toContain("dinamo");
    expect(fila([a, din], "Tipo de carga")?.celdas[0].valor).toBe("USB-C");
  });
  it("una trasera sin radar dice «Sin radar», no «No publicado»", () => {
    const r = luz("a", { position: "trasera", radar: true, radar_range_m: 150 }, { familia: "luz-radar" });
    const s = luz("b", { position: "trasera", connectivity: ["ant+"] }, { familia: "luz-trasera" });
    expect(fila([r, s], "Detecta coches a")?.celdas[1]).toMatchObject({ valor: null, noAplica: "Sin radar" });
    expect(fila([r, s], "Conectividad")?.celdas.map((c) => c.valor)).toEqual([null, "ANT+"]);
  });
});

describe("comparador de ciclocomputadores", () => {
  const gps = (slug: string, specs: Producto["specs"], p: Partial<Producto> = {}) => producto({ slug, familia: "ciclocomputador", tipo: "gps", specs: { has_gps: true, positioning_type: "gps", ...specs }, ...p });
  const magnetico = gps("m", { has_gps: false, positioning_type: "magnetico", battery_kind: "pila", battery_model: "CR 2032", maps: false, screen_size_in: 9 }, { peso: 10 });
  const fila = (ps: Producto[], titulo: string, label: string) => comparar(ps).find((g) => g.titulo === titulo)?.filas.find((f) => f.label === label);

  it("solo ciclocomputadores, sin repetir y cuatro como mucho", () => {
    const todos = [..."abcde"].map((s) => gps(s, {}));
    expect(seleccionDe("ciclocomputador", [..."zabacde"], [...todos, producto({ slug: "z" })]).map((p) => p.slug).join("")).toBe("abcd");
  });
  it("gana más pantalla, memoria y autonomía, con las claves nuevas o las antiguas", () => {
    const a = gps("a", { screen_size_in: 3.5, storage_gb: 32, battery_hours: { max: 20 } });
    const b = gps("b", { screen: { size_in: 2.4 }, battery: { hours: { max: 35 } }, trail_junction_alerts: true });
    expect(fila([a, b], "Pantalla", "Tamaño")?.celdas.map((c) => c.gana)).toEqual([true, false]);
    expect(fila([a, b], "Batería", "Autonomía")?.celdas.map((c) => c.gana)).toEqual([false, true]);
    expect(fila([a, b], "Extras", "Memoria")?.celdas).toMatchObject([{ valor: "32 GB", gana: false }, { valor: null, gana: false }]);
    expect(fila([a, b], "Navegación", "Avisos de cruces de senderos")?.celdas.map((c) => c.valor)).toEqual([null, "Sí"]);
  });
  it("la misma lista en otro orden no es una diferencia", () => {
    const [a, b] = [gps("a", { gnss: ["gps", "galileo"] }), gps("b", { gnss: ["galileo", "gps"] })];
    expect(fila([a, b], "Navegación", "Satélites")?.cambia).toBe(false);
  });
  it("un magnético no compite con los GPS y no confunde «Tipo» de aparato con «Tipo» de batería", () => {
    const a = gps("a", { screen_size_in: 3.5, battery_kind: "recargable", gnss: ["gps"], maps: true, battery_hours: { max: 20 } });
    expect(fila([a, magnetico], "General", "Peso")?.celdas.some((c) => c.gana)).toBe(false);
    expect(fila([a, magnetico], "General", "Tipo")?.celdas[1].valor).toBe("Ciclocomputador sin GPS");
    expect(fila([a, magnetico], "Batería", "Tipo")?.celdas[1].valor).toBe("Pila · CR 2032");
    expect(fila([a, magnetico], "Navegación", "Mapas")?.celdas[1].valor).toBe("No");
    expect(fila([a, magnetico], "Navegación", "Satélites")?.celdas[1].noAplica).toBe("Sin GPS");
    expect(fila([a, magnetico], "Batería", "Autonomía")?.celdas[1].noAplica).toContain("pila");
    expect([etiquetaDe(a), etiquetaDe(magnetico)]).toEqual([null, "Magnético · sin GPS"]);
  });
});

describe("comparador de relojes", () => {
  const reloj = (slug: string, specs: Producto["specs"], p: Partial<Producto> = {}) => producto({ slug, familia: "reloj", tipo: null, talla: "47 mm", specs: { has_gps: true, positioning_type: "gps", ...specs }, ...p });
  const a = reloj("a", { battery_hours_smartwatch: 240, battery_hours_gps: 30, water_rating_atm: 10, has_training_load: true, training_load_system: "Training Load", battery_mah: 500, climb_profile: true, climb_profile_name: "ClimbPro" });
  const b = reloj("b", { battery_smartwatch_days: 12, battery_hours_gps: 20, water_rating_atm: 5, has_training_load: true, training_load_system: "Cardio Load", battery_mah: 300, climb_profile: true, climb_profile_name: "Hill Splitter" }, { talla: "43 mm" });
  const pulsera = reloj("c", { has_gps: false, positioning_type: "sin_gps", water_rating_atm: 20 }, { talla: "S/M", peso: 10 });
  const fila = (ps: Producto[], titulo: string, label: string) => comparar(ps).find((g) => g.titulo === titulo)?.filas.find((f) => f.label.startsWith(label));

  it("el precio va el primero y la esfera, justo debajo", () => {
    expect(comparar([a, b])[0].filas[0].label).toBe("Precio");
    expect(comparar([a, b])[0].filas[1]).toMatchObject({ label: "Diámetro de la esfera", cambia: true, celdas: [{ valor: "47 mm" }, { valor: "43 mm" }] });
  });
  it("cada modo de batería compite por separado, y los mAh no compiten", () => {
    expect(fila([a, b], "Batería", "Modo reloj")?.celdas.map((c) => c.gana)).toEqual([false, true]);
    expect(fila([a, b], "Batería", "Con GPS")?.celdas.map((c) => c.gana)).toEqual([true, false]);
    expect(fila([a, b], "Batería", "Capacidad")?.celdas.map((c) => c.gana)).toEqual([false, false]);
  });
  it("el nombre que le pone cada marca no es una diferencia", () => {
    expect(fila([a, b], "Recuperación", "Carga de entrenamiento")).toMatchObject({ cambia: false, celdas: [{ valor: "Sí" }, { valor: "Sí" }] });
    expect(fila([a, b], "Navegación", "Asistente de subidas")).toMatchObject({ cambia: false, celdas: [{ valor: "Sí" }, { valor: "Sí" }] });
  });
  it("uno sin GPS no compite con los que lo llevan", () => {
    expect(fila([a, b, pulsera], "Resistencia al agua", "ATM")?.celdas.map((c) => c.gana)).toEqual([true, false, false]);
    expect(fila([a, b, pulsera], "Batería", "Con GPS")?.celdas[2].noAplica).toBe("Sin GPS");
    expect(fila([a, b, pulsera], "General", "Diámetro")?.celdas[2].noAplica).toContain("talla");
    expect(etiquetaDe(pulsera)).toBe("Sin GPS");
  });
});

describe("SEO", () => {
  it("Product: oferta solo con precio de tienda, nunca con el PVP", () => {
    expect(productoJsonLd(producto({}), []).offers).toMatchObject({ price: "49.95", priceCurrency: "EUR", availability: "https://schema.org/InStock" });
    expect(productoJsonLd(producto({ origen: "pvp" }), []).offers).toBeUndefined();
  });
  it("GTIN solo si es un código válido", () => {
    expect(productoJsonLd(producto({ specs: { ean: "4250450721234" } }), [])).toMatchObject({ gtin: "4250450721234" });
    expect(productoJsonLd(producto({ specs: { ean: "abc" } }), [])).not.toHaveProperty("gtin");
  });
  it("preguntas: solo las que tienen dato", () => {
    const qs = preguntasProducto(producto({ specs: { lumens_max: 100, water_rating: "IPX7" } }), { comprobado: null, hermanos: [] });
    expect(qs.map((q) => q.q)).toEqual([
      "¿Cuánto cuesta la Knog Blinder?",
      "¿Cuántos lúmenes tiene la Knog Blinder?",
      "¿La Knog Blinder es resistente al agua?",
    ]);
    expect(preguntasProducto(producto({ precio: null, origen: "sin_precio" }), { comprobado: null, hermanos: [] })).toEqual([]);
  });
});

describe("rodillos", () => {
  const rodillo = (slug: string, specs: Producto["specs"], p: Partial<Producto> = {}) =>
    producto({ slug, familia: "rodillo", specs: { trainer_type: "directo", smart: true, ...specs }, ...p });
  it("junta las velocidades seguidas de cada marca", () => {
    expect(cambios(["shimano-10", "shimano-8", "shimano-9", "sram-11", "campagnolo-9", "campagnolo-11"]))
      .toBe("Shimano de 8 a 10 velocidades · SRAM de 11 velocidades · Campagnolo de 9 y 11 velocidades");
    expect(cambios(["cualquiera"])).toBe("Cualquiera");
    expect(cambios(undefined)).toBeNull();
  });
  it("gana la precisión más baja, y solo entre los del mismo tipo", () => {
    const g = comparar([rodillo("a", { accuracy_pct: 1, max_power_w: 1800 }), rodillo("b", { accuracy_pct: 2, max_power_w: 2200 }), rodillo("c", { trainer_type: "rodillo_libre", smart: false, max_power_w: 9000 })]);
    const fila = (l: string) => g.flatMap((x) => x.filas).find((f) => f.label === l)!.celdas;
    expect(fila("Precisión").map((c) => c.gana)).toEqual([true, false, false]);
    expect(fila("Precisión")[2].noAplica).toBe("No es interactivo");
    expect(fila("Potencia máxima").map((c) => c.gana)).toEqual([false, true, false]);
  });
  it("las alternativas son del mismo tipo y las otras versiones se enlazan", () => {
    const a = rodillo("a", {}, { id: 1, modeloId: 1 });
    const cog = rodillo("cog", {}, { id: 2, modeloId: 1 });
    const otro = rodillo("otro", {}, { id: 3, modeloId: 3, marcaSlug: "elite" });
    const rulos = rodillo("rulos", { trainer_type: "rodillo_libre" }, { id: 4, modeloId: 4, marcaSlug: "tacx" });
    const xs = [a, cog, otro, rulos];
    expect(alternativas(a, xs).map((x) => x.slug)).toEqual(["otro"]);
    expect(otrasVersiones(a, xs).map((x) => x.slug)).toEqual(["cog"]);
  });
});

describe("menuAccesorios", () => {
  it("Luces con las suyas dentro y lo demás suelto, sin nada vacío", async () => {
    const { menuAccesorios } = await import("../productos/familias");
    expect(menuAccesorios([])).toEqual([]);
    const m = menuAccesorios([{ familia: "luz-radar", specs: {} }, { familia: "luz-radar", specs: {} }, { familia: "reloj", specs: { has_gps: false } }, { familia: "reloj", specs: {} }]);
    expect(m.map((g) => [g.nombre, g.n])).toEqual([["Luces", 2], ["Smartwatches deportivos", 2]]);
    expect(m[0].familias).toEqual([{ titulo: "Luces con radar", path: "/accesorios/luces/con-radar", n: 2 }]);
    // El que no dice si lleva GPS no se mete en ninguna sección
    expect(m[1].familias).toEqual([{ titulo: "Smartwatches sin GPS", path: "/accesorios/smartwatches/sin-gps", n: 1 }]);
  });
});

describe("cuál elegir", () => {
  const reloj = (slug: string, precio: number | null, specs: Producto["specs"], p: Partial<Producto> = {}) =>
    producto({ slug, nombre: slug, familia: "reloj", tipo: null, talla: "47 mm", precio, enStock: true, specs: { has_gps: true, positioning_type: "gps", has_maps: true, water_rating_atm: 5, ...specs }, ...p });
  const barato = reloj("barato", 20000, { battery_hours_gps: 40, battery_hours_smartwatch: 240 });
  const caro = reloj("caro", 60000, { battery_hours_gps: 30, battery_hours_smartwatch: 480 });

  it("a igualdad de lo demás gana el que compensa, y dice en qué gana cada uno", () => {
    const [x, y] = cualElegir([barato, caro])!;
    expect(x).toMatchObject({ gana: true, lema: "Mejor calidad-precio" });
    expect(x.texto).toContain("40 h frente a 30 h");
    expect(y.gana).toBe(false);
    expect(y.texto).toContain("20 días frente a 10 días");
  });
  it("sin stock o sin GPS no gana ni compite", () => {
    expect(cualElegir([{ ...barato, enStock: false }, caro])!.some((e) => e.gana)).toBe(false);
    const pulsera = reloj("pulsera", 1000, { has_gps: false, positioning_type: "sin_gps" });
    const e = cualElegir([pulsera, barato, caro])!;
    expect(e.map((x) => x.gana)).toEqual([false, true, false]);
    expect(e[0].texto).toMatch(/^No lleva GPS/);
    expect(cualElegir([pulsera, barato])!.some((x) => x.gana)).toBe(false);
  });
  it("lo no publicado nunca se presenta como que no lo tiene", () => {
    const con = { ...caro, specs: { ...caro.specs, payment_nfc: true } };
    expect(cualElegir([barato, con])![1].texto).toContain("no lo publica");
  });
  it("dos iguales quedan parejos y con uno no hay sección", () => {
    expect(cualElegir([barato, { ...barato, id: 999, slug: "z" }])!.map((e) => e.gana)).toEqual([false, false]);
    expect(cualElegir([barato])).toBeNull();
  });
});

describe("cuál elegir: luces (criterios de Edgar, 22-12-2026)", () => {
  const luz = (slug: string, precio: number, specs: Producto["specs"]) =>
    producto({ slug, nombre: slug, familia: "luz-trasera", tipo: null, precio, enStock: true, specs: { position: "trasera", water_rating: "IPX6", lumens_max: 100, battery_hours: { max: 20 }, ...specs } });
  it("el tiempo de carga se entiende en todas sus formas", () => {
    expect(["2:30 hrs", "2-4 h", "3 h con adaptador de CA; 5 h con ordenador", "2 h 15 min", "2,5 h (5V 2.4A)", "60-70 min (5V, 0.3-1A)", "(2A: 2:30 hrs / 0.5A: 5:30hrs", "3 h (la primera carga, 10 h)", "80 % en 1,5 h", null].map((x) => horasDeCarga(x)?.toFixed(2)))
      .toEqual(["2.50", "4.00", "3.00", "2.25", "2.50", "1.17", "2.50", "3.00", undefined, undefined]);
  });
  it("los lúmenes se comparan como lo diría una persona", () => {
    expect([relacion(1600, 800), relacion(800, 1600), relacion(1200, 800), relacion(300, 30), relacion(100, 99)]).toEqual(["el doble", "la mitad", "un 50 % más", "unas 10 veces más", "casi lo mismo"]);
  });
  it("a igualdad de precio, cargar más rápido desempata; el radar gana aunque cueste bastante más", () => {
    expect(cualElegir([luz("lenta", 5000, { charge_time_text: "6 h" }), luz("rapida", 5000, { charge_time_text: "1 h" })])!.map((e) => e.gana)).toEqual([false, true]);
    expect(cualElegir([luz("sin", 3000, {}), luz("con", 9000, { radar: true })])!.map((e) => e.gana)).toEqual([false, true]);
  });
});
