import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { indexar, type Entrada, type Indice } from "./buscar";
import { getCatalog } from "./catalog/load";
import { POSTS } from "./cuaderno";
import { CATEGORY_LABEL, priceLabel } from "./format";
import { aLaVenta, allLandings } from "./landings";
import { FAMILIAS, listadoDe, menuAccesorios } from "./productos/familias";
import { getProductos } from "./productos/load";
import { aLaVentaProducto, precioTexto } from "./productos/precio";

const int = (v: number) => v.toLocaleString("es-ES", { useGrouping: "always" });

/** Páginas que no salen del catálogo: herramientas y comparadores */
const FIJAS: Entrada[] = [
  { tipo: "seccion", titulo: "Recomendador", sub: "Te decimos qué bici o accesorio te encaja", href: "/guia", texto: "recomendador guia recomiendame ayuda elegir que bici comprar test" },
  { tipo: "seccion", titulo: "Comparador de bicis", sub: "Todas las bicis con filtros", href: "/comparador", texto: "comparador comparar bicis catalogo filtros" },
  { tipo: "seccion", titulo: "Calculadora de talla", sub: "Tu talla en cada marca", href: "/talla-bicicleta", texto: "talla calculadora altura medida cuadro tu talla" },
  { tipo: "seccion", titulo: "Cuaderno de ruta", sub: "Guías, historias y datos", href: "/cuaderno", texto: "cuaderno de ruta blog guias historias articulos posts" },
  { tipo: "seccion", titulo: "Comparador de luces", sub: "Compara luces dato a dato", href: "/comparativa/luces", texto: "comparador comparar luces focos radar" },
  { tipo: "seccion", titulo: "Comparador de ciclocomputadores", sub: "Compara ciclocomputadores dato a dato", href: "/comparativa/ciclocomputadores", texto: "comparador comparar ciclocomputadores gps cuentakilometros" },
  { tipo: "seccion", titulo: "Comparador de smartwatches", sub: "Compara smartwatches dato a dato", href: "/comparativa/relojes", texto: "comparador comparar smartwatches relojes gps" },
  { tipo: "seccion", titulo: "Comparador de rodillos", sub: "Compara rodillos dato a dato", href: "/comparativa/rodillos", texto: "comparador comparar rodillos entrenamiento" },
];

/** Más formas de llamar a lo mismo, para que «radar» o «cuentakilómetros» lleguen a su sección */
const SINONIMOS: Partial<Record<string, string>> = {
  "luz-delantera": "luz luces delantera delanteras foco focos faro",
  "luz-trasera": "luz luces trasera traseras piloto",
  "luz-radar": "luz luces radar varia",
  ciclocomputador: "ciclocomputador ciclocomputadores gps cuentakilometros cuenta kilometros edge",
  reloj: "reloj relojes gps smartwatch",
  rodillo: "rodillo rodillos rulos entrenamiento entrenar en casa indoor smart trainer zwift",
};

/**
 * Índice del buscador: se construye una vez al día con lo que la web ya tiene en caché (catálogo sin tallas y productos).
 * Solo bicis y productos que se enseñan en la web; los nombres y rutas, nunca precios de origen ni notas internas.
 */
export async function getIndiceBusqueda(): Promise<Indice> {
  "use cache";
  cacheLife("days");
  cacheTag("catalogo", "productos");
  const [bicis, productos] = await Promise.all([getCatalog({ sizes: false }), getProductos().catch(() => [])]);
  const venta = aLaVenta(bicis);
  const out: Entrada[] = [...FIJAS];

  // Marcas: con página si tienen bicis; si solo tienen accesorios, a sus resultados
  const marcas = new Map<string, { nombre: string; bicis: number; acc: number }>();
  for (const b of venta) {
    const m = marcas.get(b.brandSlug) ?? { nombre: b.brand, bicis: 0, acc: 0 };
    m.bicis++;
    marcas.set(b.brandSlug, m);
  }
  for (const p of productos) {
    const m = marcas.get(p.marcaSlug) ?? { nombre: p.marca, bicis: 0, acc: 0 };
    m.acc++;
    marcas.set(p.marcaSlug, m);
  }
  for (const [slug, m] of marcas) {
    const sub = [m.bicis && `${int(m.bicis)} ${m.bicis === 1 ? "bici" : "bicis"}`, m.acc && `${int(m.acc)} ${m.acc === 1 ? "accesorio" : "accesorios"}`].filter(Boolean).join(" · ");
    out.push({ tipo: "marca", titulo: m.nombre, sub, href: m.bicis ? `/marcas/${slug}` : `/buscar?q=${encodeURIComponent(m.nombre)}`, texto: `${m.nombre} ${slug}`, peso: m.bicis + m.acc });
  }

  // Secciones: tipos y subtipos de bici (no las de precio) y familias de accesorios con algo publicado
  for (const l of allLandings(bicis)) {
    if (l.clase === "precio") continue;
    out.push({ tipo: "seccion", titulo: l.titulo, sub: `${int(venta.filter(l.filtro).length)} bicis`, href: `/bicis/${l.ruta.join("/")}`, texto: `${l.titulo} ${l.ruta.join(" ")}`, peso: venta.filter(l.filtro).length });
  }
  for (const g of menuAccesorios(productos)) {
    for (const x of [{ titulo: g.nombre, path: g.path, n: g.n }, ...g.familias]) {
      const l = listadoDe(x.path.split("/").slice(2));
      const f = l?.clase === "familia" ? l.familia : null;
      out.push({ tipo: "seccion", titulo: x.titulo, sub: `${int(x.n)} productos`, href: x.path, texto: `${x.titulo} ${f ? `${FAMILIAS[f].singular} ${SINONIMOS[f] ?? ""}` : "accesorios"}`, peso: x.n });
    }
  }

  // Bicis (todas las que tienen ficha; a la venta, delante)
  for (const b of bicis) {
    const tipo = b.electric ? `${CATEGORY_LABEL[b.category]} eléctrica` : CATEGORY_LABEL[b.category];
    out.push({
      tipo: "bici",
      titulo: `${b.brand} ${b.name}`,
      sub: `${tipo} · ${priceLabel(b)}`,
      href: `/bici/${b.slug}`,
      texto: `${b.brand} ${b.name} ${b.modelName} ${tipo} ${b.electric ? "ebike e bike electrica" : ""} ${b.modelYear ?? ""}`,
      // Una sugerencia por versión, no por modelo: Specialized mete las 14 Tarmac en el modelo «Tarmac». La versión es el
      // nombre antes del montaje («Tarmac SL9 Comp: SRAM Rival AXS», «Orca M30 - 105», «eULTRA ~ GRX»)
      grupo: `${b.brandSlug}:${b.name.split(/\s*[:~|]\s*|\s+-\s+/)[0].toLowerCase()}`,
      venta: b.inStock,
    });
  }

  // Accesorios
  for (const p of productos) {
    out.push({
      tipo: "accesorio",
      titulo: `${p.marca} ${p.nombre}`,
      sub: `${FAMILIAS[p.familia].singular} · ${precioTexto(p)}`,
      href: `/accesorio/${p.slug}`,
      texto: `${p.marca} ${p.nombre} ${p.modelo} ${FAMILIAS[p.familia].plural} ${SINONIMOS[p.familia] ?? ""}`,
      grupo: `p${p.modeloId}`,
      venta: aLaVentaProducto(p),
    });
  }

  for (const post of POSTS) {
    out.push({ tipo: "post", titulo: post.titulo, sub: post.tema, href: `/cuaderno/${post.slug}`, texto: `${post.titulo} ${post.rotulo} ${post.tema} ${post.descripcion}` });
  }
  return indexar(out);
}
