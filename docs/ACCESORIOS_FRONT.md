# Accesorios en el front: lo que hay que tener en cuenta (para Iván y su Claude)

Decisiones de Edgar sobre cómo enseñar los accesorios (GPS y luces con y sin radar). Los datos los carga el proyecto de datos
(`proyecto_comparador_ciclismo`; cuaderno `CONTINUAR.md`, backlog B31–B36). Todo está **sin publicar** (`is_published=false`).
Actualizado: 7 dic 2026.

## Qué hay en la base (7 dic 2026)

- **Luces** (categoría `accesorio-luces`): 659 de 30 marcas (388 delanteras, 267 traseras, 4 combos radar + faro), 27 con radar.
  **Todo lo de luces (datos, etiquetas, avisos, marcas especiales): `docs/LUCES_FRONT.md`.**
- **Ciclocomputadores** (categoría `electronica-ciclocomputadores`).
- **Relojes** (categoría `electronica-relojes`): todo en `docs/RELOJES_FRONT.md` (⭐ tamaño de esfera bien diferenciado, cada uno con su precio).
- Hoy `getAccesorios()` (`src/lib/accesorios/load.ts`) **solo trae luces con radar**: hay que abrirlo a las luces sin radar.

## Precio (un solo criterio de «a la venta» en toda la web: `aLaVenta`)

Hay tres casos, y la web los distingue así:

1. **Con oferta** (`offers`): precio de la tienda. Tiendas de luces: `knog-oficial`, `lupine-oficial`, `seesense-oficial`,
   `magicshine-oficial-es`, `trek-oficial-es`, `giant-oficial-es`, `specialized-oficial-es`, `ravemen-oficial`, `cycplus-oficial` (en USD).
2. **Solo PVP de la marca** (`variants.msrp_cents`, sin oferta): Sigma, Busch & Müller, Bryton, Lezyne, Magene. Texto: «Precio oficial de la marca;
   se vende en tiendas». El motivo concreto está en `variants.data_notes` (p. ej. «Sigma no vende a España…»).
3. **Sin precio**: BBB (no vende ni publica PVP). No se enseña precio; sí la ficha.

Avisos del precio (todos dentro del **ⓘ**):

- **Precio convertido** (marcas/tiendas en $ o £): «Desde X €» y en el ⓘ: «El precio de este producto está convertido a euros porque el proveedor
  vende en dólares (… $). El tipo de cambio puede haber variado en el momento de la consulta.» Datos: ofertas → `offers.original_currency`,
  `original_price_minor`, `fx_rate`, `fx_date`; solo PVP → `variants.specs.precio_convertido` {moneda, original_minor, fx_rate, fx_date}.
  Lezyne (USD) y Magene van así.
- **Precio de otra tienda de la marca (Edgar, 7 dic; primero Rockbros):** si `variants.specs.precio_nota_i` existe, enseñarlo en el ⓘ del precio.
  Rockbros: precio de la tienda global rockbros.com (USD, convertido a € con el ⓘ de convertido) y enlace de compra a la tienda española (rockbros.es):
  «El precio proviene de la tienda global. Sin embargo, el link de compra es de la tienda española. El precio puede variar ligeramente.»
  Envío: la tienda española envía desde Polonia/Alemania (`stores.shipping_note`).
  En datos: oferta de `rockbros-es-oficial` SIN precio (su `url` es la búsqueda por referencia en rockbros.es = enlace de compra) y el precio en
  `variants.msrp_cents` (€ convertido) + `specs.precio_convertido` + `specs.precio_nota_i`. Mostrar «Desde X €» con los dos avisos en el ⓘ y el botón a rockbros.es.
  Hasta que haya afiliación, el enlace va a la tienda española (Edgar, 7 dic).
- **Envío (B36)**: `stores.shipping_note` (texto, p. ej. «Envío a España 11,90 €; gratis desde 199 € (lupinelights.com).»). En el ⓘ del precio, con la
  forma «la web avisa: …». **Nunca** se suma ni se muestra como precio final. Hoy lo tienen Knog, Lupine, See.Sense y Ravemen; el resto, null (no mostrar nada).

## Luces: etiquetas, datos y erratas

Movido a `docs/LUCES_FRONT.md` (7 dic 2026).

## Pendiente de revisar cuando el front esté montado

- **B35**: luces con pocos datos técnicos (la ficha oficial no los da en texto): Lupine SL Nano/SL F/SL X/Piko/Blika sin lúmenes; StVZO y e-bike de
  Lezyne sin lúmenes ni autonomía; muchas de las marcas que vende Trek (solo viñetas). Revisarlo con Edgar.
- **B33**: packs (delantera + trasera) fuera por ahora; decidir si se enseñan.
- **B31**: bicis que se customizan (Avenger, Elves, Winspace): aviso en el peso (hecho en bicis).
- ~~Clics a tienda por `/ir` y FAQs en la ficha de accesorio~~: hechos (8-12-2026, ver abajo).

## Ficha y listados (Iván, 8-12-2026)

- **Ficha** `/accesorio/<slug>` para todo lo que no es bici (luces delanteras, traseras y con radar, ciclocomputadores y relojes),
  con el diseño de la de Edgar. Código en `src/lib/productos/`: `familias.ts` (familias, nombres y rutas: si llega una familia nueva,
  va ahí y en `familiaDe`), `load.ts` (`getProductos`, `getFichaProducto`), `precio.ts` (los tres casos de precio, el ⓘ y la tienda
  de salida), `specs.ts` (filas por familia según LUCES_FRONT y RELOJES_FRONT), `relacionados.ts` (tamaños de esfera, otros de la
  marca y alternativas a ±30 %) y `seo.ts` (título, Product, preguntas). Tests: `src/lib/__tests__/productos.test.ts`.
- **Ficha de ciclocomputadores** (18-12-2026, mockup `mockup_ficha_ciclos_v2.html` aprobado por Edgar el 12-12; tickets T1-T7 y
  T11-T13 del handoff del 14-12): filas en `src/lib/accesorios/ficha.ts` (`FILAS.gps`). Lee las claves nuevas del schema y, si
  faltan, las antiguas. Sin dato no hay fila, salvo «Idioma español». En el ⓘ van `specs.notas_campo` y, si no hay nota, la
  diferencia entre web y ficha técnica (`specs_raw.ficha_v2.discrepancias`; manda la ficha técnica). Magnéticos: aviso en «Antes de
  comprar» y «Sin GPS (magnético)» en «De un vistazo». Perfil de altura y asistente de subidas son datos distintos: dos filas, cada una
  con su ⓘ, y el perfil también en «De un vistazo». `trail_junction_alerts` es solo del comparador. **Comparador (T8-T10): pendiente.**
- **Listados** `/accesorios`, `/accesorios/luces`, `/accesorios/luces/{delanteras,traseras,con-radar}`, `/accesorios/electronica`,
  `/accesorios/ciclocomputadores`, `/accesorios/relojes-gps`: destino de las migas. Sin productos publicados no se indexan.
- **Salida** por `/ir/<slug>` como las bicis (clic apuntado, afiliado solo para personas). Solo PVP sin tienda: a la web de la marca.
- **Precios con céntimos** (`eurExacto`): «99,95 €», nunca «100 €».
- **`data_notes` no se enseña** (lleva notas internas de captura, p. ej. lo de las condiciones de Garmin). Lo que haya que avisar
  en la ficha va como clave propia (`alimentacion`, `availability_note`, `precio_nota_i`…) y sale en «Antes de comprar» o en el ⓘ.
- `noindex` mientras `is_published = false`; al publicar, la ficha entra sola en el sitemap y se indexa.

## Ver en local lo no publicado

`ACCESORIOS_SIN_PUBLICAR=1` en `.env.local` (no tocar `is_published`: la base es la de producción).
