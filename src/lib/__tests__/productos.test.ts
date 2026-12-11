import { describe, expect, it } from "vitest";

import { familiaDe, listadoDe, migas } from "../productos/familias";
import { aLaVentaProducto, avisosPrecio, precioDe, precioTexto, type OfertaBruta } from "../productos/precio";
import { alternativas, deLaMarca, hermanos } from "../productos/relacionados";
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
  foto: null, peso: 40, colores: [], talla: null, publicado: true, descripcion: null, destacados: [], specs: {}, ...p,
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
