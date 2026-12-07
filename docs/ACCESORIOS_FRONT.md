# Accesorios en el front: lo que hay que tener en cuenta (para Iván y su Claude)

Decisiones de Edgar sobre cómo enseñar los accesorios (GPS y luces con y sin radar). Los datos los carga el proyecto de datos
(`proyecto_comparador_ciclismo`; cuaderno `CONTINUAR.md`, backlog B31–B36). Todo está **sin publicar** (`is_published=false`).
Actualizado: 6 dic 2026 (tarde).

## Qué hay en la base (6 dic 2026)

- **Luces** (categoría `accesorio-luces`): 440, de las que 25 llevan radar (más Ravemen, 40, pendiente de ejecutar). Marcas: Garmin, Wahoo, Bryton, iGPSPORT, Coospo, Magene,
  Lezyne, Sigma, BBB, Magicshine, Cycplus, Trek, Giant, Knog, Lupine, Busch & Müller, See.Sense, Specialized, Ravemen, y las que vende la tienda de Trek
  (Supernova, Spanninga, Herrmans, AXA, Trelock, Electra, Diamant).
- **Ciclocomputadores** (categoría `electronica-ciclocomputadores`).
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

## Luces: etiquetas y datos

- **«Con radar» / «Sin radar»**: `specs.radar` (true/false). Las delanteras se llaman también **«Focos»** (`specs.position = 'delantera'`; traseras `'trasera'`).
- `specs.montaje = 'casco'` → «Para casco».
- `specs.ebike = true` → «Para e-bike» (se alimenta de la batería de la e-bike). `specs.s_pedelec = true` → «Para S-Pedelec».
- `specs.alimentacion` (cuando existe): `bateria` / `dinamo` / `e-bike` / `pilas`. **Las de dinamo llevan nota** en `data_notes`:
  «LUZ DE DINAMO: funciona solo con un buje dinamo en la bici (no lleva batería).» → enseñarla en la ficha.
- `specs.stvzo = true` → homologada en Alemania (StVZO). Lupine vende versiones StVZO e internacionales «(Int)» como productos distintos.
- `specs.tambien_trasera = true` (Specialized Stix Switch): una sola luz que sirve delante o detrás.
- `specs.camera = true` (Magicshine Seemee DV): luz trasera con cámara.
- `specs.indicator = true` (BBB …i Indicator): faro con intermitentes.
- **Peculiaridad en el ⓘ** (Edgar, 6 dic): `specs.peculiaridad_i` (texto) → se enseña en un ⓘ junto al nombre. P. ej. luz trasera con candado
  Bluetooth, luz con bocina/claxon, luz con líneas láser (Rockbros). La luz se clasifica como luz normal (delantera/trasera).
- `specs.unidades = 2`: se venden 2 unidades por ese precio (no es un pack de delantera+trasera; Edgar, 6 dic). Enseñar «2 unidades».
- `specs.montaje = 'casco'` también en traseras (Rockbros TT30).
- **Lúmenes estimados desde lux** (Edgar, 4 dic): si existe `specs.lumens_estimado`, `lumens_max` es una conversión nuestra.
  En el ⓘ de los lúmenes: **«La información original la da en lux y no en lúmenes. Nosotros realizamos la conversión.»**
  (texto en `specs.lumens_estimado.nota_i`; lux original en `.lux`). Afecta a Sigma AURA, Busch & Müller (delanteras) y una Spanninga.
  Busch & Müller conserva además `lux_low_beam` / `lux_high_beam`.
- Autonomía: `specs.battery_hours.max` (la mayor cifra oficial; suele ser el modo más económico/destello). Si solo hay `battery_hours.alta`
  (Knog Blinder 600/900/1300), es la autonomía a máxima potencia: no compararla como «máxima».
- **Vacíos = vacíos**: si la ficha oficial no da un dato, no hay dato. Nunca rellenar ni inventar.
- Aviso de compatibilidad de radares (ya hecho): ⓘ en «Avisa en» («Se entienden con ciclocomputadores de otras marcas…»).

## Erratas oficiales conocidas (ya corregidas en los datos, por si alguien compara con la web de la marca)

- Giant RECON+ HL 1400: su tabla dice «2000 lumens» → 1400 (manda el nombre).
- Magicshine Ray 1600B: su atributo dice «2600 Lúmenes» → 1600 (manda el nombre).

## Pendiente de revisar cuando el front esté montado

- **B35**: luces con pocos datos técnicos (la ficha oficial no los da en texto): Lupine SL Nano/SL F/SL X/Piko/Blika sin lúmenes; StVZO y e-bike de
  Lezyne sin lúmenes ni autonomía; muchas de las marcas que vende Trek (solo viñetas). Revisarlo con Edgar.
- **B33**: packs (delantera + trasera) fuera por ahora; decidir si se enseñan.
- **B31**: bicis que se customizan (Avenger, Elves, Winspace): aviso en el peso (hecho en bicis).
- Clics a tienda por `/ir` y FAQs en la ficha de accesorio.

## Ver en local lo no publicado

`ACCESORIOS_SIN_PUBLICAR=1` en `.env.local` (no tocar `is_published`: la base es la de producción).
