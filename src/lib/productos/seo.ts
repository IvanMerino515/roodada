// Lo que la ficha de un producto (no bici) le dice a Google y a los buscadores de IA (8-12-2026): título, descripción,
// Product y FAQPage de schema.org, y las preguntas frecuentes calculadas con sus datos. Funciones puras.
import { day } from "../format";
import { abs } from "../seo";
import { AVISO_COMPAT } from "../accesorios/ficha";
import { FAMILIAS, GRUPOS } from "./familias";
import { precioTexto } from "./precio";
import { dias, horasReloj } from "./reloj";
import { APPS_RODILLO, cambios } from "./rodillo";
import { autonomiaLuz, cifra, vistazo } from "./specs";
import type { Producto } from "./tipos";

export const nombreProducto = (p: Pick<Producto, "marca" | "nombre">) => `${p.marca} ${p.nombre}`;

/** «Garmin Edge 1050: precio y características». La plantilla del layout añade « · Roodada». */
export const tituloProducto = (p: Producto) => `${nombreProducto(p)}: precio y características`;

/** «Luz trasera Knog Blinder: 49,95 €, 100 lm, hasta 10 h, IP67. Ficha completa…» (cabe en el resultado de Google) */
export function descripcionProducto(p: Producto) {
  const datos = [p.precio !== null ? precioTexto(p) : null, ...vistazo(p).slice(0, 3)].filter(Boolean).join(", ");
  return `${FAMILIAS[p.familia].singular} ${nombreProducto(p)}${datos ? `: ${datos}` : ""}. Ficha con los datos oficiales de la marca, precio comprobado y alternativas parecidas.`;
}

const GTIN = /^\d{8}$|^\d{12,14}$/;

/**
 * Product de schema.org. Solo lleva oferta con precio de una tienda (no con el PVP de la marca: nadie lo vende a ese precio
 * en Roodada). Como en las bicis, el precio convertido también vale (Edgar, 2-12-2026).
 */
export function productoJsonLd(p: Producto, fotos: { url: string }[]) {
  const url = abs(`/accesorio/${p.slug}`);
  const ean = typeof p.specs.ean === "string" ? p.specs.ean : typeof p.specs.gtin === "string" ? p.specs.gtin : null;
  const sku = typeof p.specs.sku === "string" ? p.specs.sku : null;
  const f = FAMILIAS[p.familia];
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: nombreProducto(p),
    url,
    image: [...new Set([p.foto, ...fotos.map((x) => x.url)].filter((x): x is string => !!x))].slice(0, 5).map(abs),
    brand: { "@type": "Brand", name: p.marca },
    model: p.modelo,
    category: `Accesorios de ciclismo > ${f.grupo ? `${GRUPOS[f.grupo].nombre} > ` : ""}${f.plural}`,
    ...(sku ? { sku } : {}),
    ...(ean && GTIN.test(ean) ? { gtin: ean } : {}),
    ...(p.peso ? { weight: { "@type": "QuantitativeValue", value: p.peso, unitCode: "GRM" } } : {}),
    ...(p.colores.length ? { color: p.colores.join(", ") } : {}),
    offers:
      p.origen === "tienda" && p.precio !== null
        ? {
            "@type": "Offer",
            url,
            price: (p.precio / 100).toFixed(2),
            priceCurrency: "EUR",
            availability: p.enStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
            itemCondition: "https://schema.org/NewCondition",
            ...(p.salida?.tienda ? { seller: { "@type": "Organization", name: p.salida.tienda.split(" (")[0] } } : {}),
          }
        : undefined,
  };
}

export type Pregunta = { q: string; a: string };

/** «la» para las luces, «el» para ciclocomputadores y relojes */
const art = (p: Producto) => (p.familia.startsWith("luz-") ? "la" : "el");

/** Preguntas frecuentes con respuesta calculada: solo las que tienen dato (nunca «no lo sabemos») */
export function preguntasProducto(p: Producto, extra: { comprobado: string | null; hermanos: Producto[] }): Pregunta[] {
  const s = p.specs;
  const n = nombreProducto(p);
  const out: Pregunta[] = [];
  if (p.precio !== null) {
    const precio = precioTexto(p).replace(/^Desde /, "desde ").replace(/^PVP /, "");
    out.push({
      q: `¿Cuánto cuesta ${art(p)} ${n}?`,
      a:
        p.origen === "tienda"
          ? `${precio[0].toUpperCase()}${precio.slice(1)} en ${p.salida?.tienda?.split(" (")[0] ?? "la tienda oficial"}${extra.comprobado ? `, comprobado el ${day(extra.comprobado)}` : ""}.${p.enStock === false ? " Ahora mismo no hay stock." : ""}`
          : `Su precio oficial es ${precio}. ${p.marca} no lo vende directamente en España: se compra en tiendas, que pueden variarlo.`,
    });
  }
  if (extra.hermanos.length > 1) {
    const tams = extra.hermanos.map((h) => `${h.talla ?? cifra(h.specs.case_size_mm, " mm")} (${precioTexto(h)})`).join(", ");
    out.push({ q: `¿En qué tamaños de esfera se vende el ${p.marca} ${String(s.edicion)}?`, a: `En ${extra.hermanos.length}: ${tams}. Cada tamaño tiene su precio.` });
  }
  if (p.familia.startsWith("luz-")) {
    const lm = cifra(s.lumens_max, " lúmenes");
    if (lm) out.push({ q: `¿Cuántos lúmenes tiene la ${n}?`, a: `${lm} como máximo, según ${p.marca}.${s.lumens_estimado ? " La marca lo da en lux; la conversión a lúmenes es nuestra." : ""}` });
    const auto = autonomiaLuz(s.battery_hours);
    if (auto) out.push({ q: `¿Cuánto dura la batería de la ${n}?`, a: `${auto} según ${p.marca}. Suele ser la cifra en destello o en el modo más bajo: a máxima potencia dura menos.` });
    if (p.familia === "luz-radar") out.push({ q: `¿La ${n} funciona con ciclocomputadores de otras marcas?`, a: AVISO_COMPAT });
    if (s.stvzo === true) out.push({ q: `¿La ${n} está homologada?`, a: "Sí, cumple la norma alemana StVZO, que regula el haz para no deslumbrar." });
  }
  if (p.familia === "ciclocomputador") {
    if (typeof s.maps === "boolean") out.push({ q: `¿El ${n} tiene mapas?`, a: s.maps ? "Sí, enseña mapas en la pantalla." : s.has_gps === false ? "No: no tiene GPS ni navegación." : s.turn_by_turn !== true ? "No, según la ficha oficial." : "No: puede seguir rutas, pero sin mapa en la pantalla." });
    const h = ((s.battery_hours ?? (s.battery as { hours?: unknown } | undefined)?.hours) as { max?: number } | undefined)?.max;
    if (typeof h === "number") out.push({ q: `¿Cuánto dura la batería del ${n}?`, a: `Hasta ${h} horas según ${p.marca}.` });
    if (typeof s.controls_radar === "boolean") out.push({ q: `¿El ${n} es compatible con radar?`, a: s.controls_radar ? "Sí, enseña los avisos de un radar trasero." : "No, según la ficha oficial." });
  }
  if (p.familia === "reloj") {
    const d = dias(horasReloj(s));
    if (d) out.push({ q: `¿Cuánto dura la batería del ${n}?`, a: `${d} en modo reloj, según ${p.marca}.${s.has_gps === false ? "" : " Con el GPS en marcha dura bastante menos."}` });
    const multi = s.multiband_gnss ?? s.multiband;
    if (typeof multi === "boolean" && s.has_gps !== false) out.push({ q: `¿El ${n} tiene GPS multibanda?`, a: multi ? "Sí: es más preciso entre edificios altos y en bosques cerrados." : "No, usa GPS de una banda." });
  }
  if (p.familia === "rodillo") {
    const apps = Array.isArray(s.apps) ? s.apps.map((x) => APPS_RODILLO[String(x)] ?? x) : [];
    if (apps.length) out.push({ q: `¿Con qué apps funciona el ${n}?`, a: `${p.marca} nombra estas: ${apps.join(", ")}.${s.smart === false ? " Leen tus datos, pero no cambian la resistencia." : ""}` });
    if (s.comes_with === "casete" || s.comes_with === "nada" || s.comes_with === "zwift_cog")
      out.push({ q: `¿El ${n} trae casete?`, a: s.comes_with === "casete" ? `Sí${s.cassette_included ? `: ${s.cassette_included}` : ""}.` : s.comes_with === "nada" ? "No: hay que comprar aparte uno como el de tu bici." : "No: trae un Zwift Cog, un solo piñón que sirve para casi cualquier cambio. Las marchas se cambian en la app." });
    const c = cambios(s.drivetrains);
    if (c && c !== "Cualquiera") out.push({ q: `¿Con qué cambios es compatible el ${n}?`, a: `${c}.` });
    if (typeof s.needs_power_outlet === "boolean") out.push({ q: `¿Hay que enchufar el ${n}?`, a: s.needs_power_outlet ? "Sí, necesita corriente." : "No, funciona sin enchufe." });
  }
  const agua = p.familia === "reloj" && typeof s.water_rating_atm === "number" ? `${s.water_rating_atm} ATM` : s.water_rating;
  if (typeof agua === "string") out.push({ q: `¿${art(p) === "la" ? "La" : "El"} ${n} es resistente al agua?`, a: `Sí: ${agua}, según ${p.marca}.` });
  return out;
}

export function faqJsonLd(preguntas: Pregunta[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: preguntas.map((p) => ({ "@type": "Question", name: p.q, acceptedAnswer: { "@type": "Answer", text: p.a } })),
  };
}
