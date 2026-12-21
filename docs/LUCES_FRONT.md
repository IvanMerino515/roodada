# Luces delanteras y traseras en el front (para Iván y su Claude)

> **11-12-2026:** la ficha sigue `docs/accesorios/CONTRATO_CAMPOS.md` (proyecto de datos): una fila sin dato no sale (nada de «No publicado» en la ficha individual), sin contador de campos ni pie, StVZO no se muestra, IP como «IPxx · Protección nivel», ⓘ de lúmenes por tramos. Si algo de abajo dice lo contrario, está superado.

Todo lo que el front necesita para enseñar luces: qué hay, qué significa cada dato y qué avisos lleva. El precio (los tres casos,
convertido, `precio_nota_i`, envío) está en `ACCESORIOS_FRONT.md` y vale igual para las luces. Datos: proyecto `proyecto_comparador_ciclismo`
(`CONTINUAR.md`). Actualizado: 7 dic 2026. **Nada publicado** (`is_published=false`); en local, `ACCESORIOS_SIN_PUBLICAR=1`.

## Qué hay en la base (7 dic 2026)

Categoría `accesorio-luces`: **659 luces de 30 marcas**, 27 con radar.
Con la 2.ª pasada de Moon (ejecutada el 7 dic): 674 luces, Moon 75.

| `specs.position` | Cuántas | Con radar | Con lúmenes | Con autonomía | Con IP | Con peso | Precio tienda | Solo PVP | Sin precio |
|---|---|---|---|---|---|---|---|---|---|
| `delantera` («Focos») | 388 | 0 | 343 | 249 | 300 | 248 | 207 | 165 | 16 |
| `trasera` | 267 | 23 | 146 | 157 | 212 | 148 | 126 | 133 | 8 |
| `combo` (radar + faro que se venden juntos) | 4 | 4 | 2 | 4 | 4 | 0 | 0 | 4 | 0 |

Marcas: axa 1, bbb 24, bryton 1, busch-muller 51, coospo 4, cycplus 1, diamant 3, electra 4, exposure 15, garmin 8, giant 19, herrmans 5,
igpsport 7, knog 38, lezyne 93, lupine 34, magene 4, magicshine 41, moon 60, niterider 45, ravemen 40, rockbros 59, see-sense 5, sigma 49,
spanninga 15, specialized 6, supernova 6, trek 19, trelock 1, wahoo 1.

Los `combo` son Lezyne Radar React System (y su versión StVZO) y Sigma Aura 120 / Aura 170 HB + Reco 80 Link: un radar trasero y un faro que se
avisan entre sí. Van con los radares y no con los focos sueltos.

**Para el código:** hoy `getAccesorios()` (`src/lib/accesorios/load.ts`) solo trae luces con radar. Para estas luces hay que abrirlo a
`specs.radar = false` y separar por `specs.position`.

## Cómo se llaman

- Delanteras: «Focos» o «Luz delantera». Traseras: «Luz trasera». Radar: «Con radar» / «Sin radar» (`specs.radar`, siempre true/false).
- Los textos de la web, en español. Los nombres de producto, tal cual los da la marca.

## Datos de cada luz (`variants.specs`, salvo que se diga otra cosa)

**Vacío = vacío.** Si la ficha oficial no da el dato, no existe la clave: en la ficha se pone «No publicado» y en el recomendador no suma ni resta.
Nunca se rellena ni se estima, salvo los lúmenes desde lux (abajo), que llevan su aviso.

| Dato | Clave | Cómo enseñarlo |
|---|---|---|
| Lúmenes máximos | `lumens_max` (número) | «1.000 lm». Si existe `lumens_estimado`: ⓘ con `lumens_estimado.nota_i` («La información original la da en lux y no en lúmenes. Nosotros realizamos la conversión.»); lux original en `.lux`. Afecta a Sigma AURA, Busch & Müller (delanteras) y una Spanninga. |
| Lux (StVZO) | `lux_low_beam`, `lux_high_beam` | Solo Busch & Müller y algunas StVZO: «70 lux». |
| Autonomía | `battery_hours.max` (horas) | «Hasta 270 h». Es la mayor cifra oficial, casi siempre en destello o en el modo más bajo. Si solo existe `battery_hours.alta` (Knog Blinder), es la autonomía a máxima potencia: «X h a máxima potencia», y no se compara como «hasta». |
| Batería | `battery_mah` | «2.200 mAh». |
| Resistencia al agua | `water_rating` | «IPX7». |
| Peso | `variants.weight_g` (columna, no specs) | «110 g». |
| Alcance del haz | `beam_range_m` | «150 m». |
| Se ve de día | `daylight_visible_km`, `daytime_running` | «Visible de día a 2 km». |
| Luz de freno | `brake_light = true` | Etiqueta «Luz de freno». |
| Alimentación | `alimentacion`: `bateria` / `dinamo` / `e-bike` / `pilas` / `externa` | Las de dinamo llevan en `variants.data_notes` «LUZ DE DINAMO: funciona solo con un buje dinamo en la bici (no lleva batería).»: enseñarlo en la ficha. `pilas`: «Funciona con pilas». `externa` (también `bateria_externa = true`; Moon Canopus): «Batería externa». |
| Para e-bike | `ebike = true`, `s_pedelec = true` | «Para e-bike» / «Para S-Pedelec» (se alimentan de la batería de la bici). |
| Homologada en Alemania | `stvzo = true` | «StVZO». Lupine vende versiones StVZO e «(Int)» como productos distintos. |
| Para casco | `montaje = 'casco'` | «Para casco» (15 delanteras y 2 traseras, p. ej. Rockbros TT30). |
| Sirve delante y detrás | `tambien_trasera = true` | Specialized Stix Switch. |
| Con cámara | `camera = true` | Magicshine Seemee DV. |
| Intermitentes | `indicator = true` | BBB «…i Indicator». |
| Peculiaridad | `peculiaridad_i` (texto) | ⓘ junto al nombre: candado Bluetooth, bocina o claxon, líneas láser… La luz se clasifica igualmente como delantera o trasera. |
| Unidades | `unidades = 2` | «2 unidades» por ese precio. No es un pack delantera + trasera. |
| Opciones de la ficha | `opciones` (lista de textos) | Cuando una ficha tiene versiones con precios distintos (p. ej. con o sin mando), se carga la más barata disponible y aquí van todas con su precio. Se pueden enseñar como «Otras versiones». |
| Colores | `variants.colors` | Si los hay. |
| Fuente de cada dato | tabla `variant_field_sources` (`field`, `evidence`) | Literal de la ficha oficial, por si hay que justificar una cifra. |

Las claves propias de una marca (`tipo_lezyne`, `tipo_knog`, `coleccion_lupine`, `categoria_sigma`, `marca_trek`, `shopify_variant`, `sku`, `ean`…)
son para nosotros (recaptura y control): no se enseñan.

Datos de radar, solo cuando `radar = true`: `radar_range_m`, `radar_beam_deg`, `radar_targets_max`, `alerts_on`, `radar_only_mode`. El aviso de
compatibilidad radar ↔ GPS ya está hecho (ⓘ de «Avisa en»).

## Marcas y tiendas con algo especial

| Marca | Lo que hay que saber |
|---|---|
| **Rockbros** (59) | Precio de la tienda global (USD → €): ⓘ de convertido + `precio_nota_i`. Botón a rockbros.es con la búsqueda por referencia (`offers.url`), que es la tienda española. Envía desde Polonia o Alemania. |
| **Moon** (60, 1 con radar: ARGUS) | Tienda oficial `moon-oficial` en EUR, de Hong Kong. Envía por mensajería y no manda baterías de litio sueltas (`shipping_note`). |
| **Exposure** (15) | Tienda oficial en EUR, de Reino Unido: envío y aduanas en `shipping_note`. RedEye MK3 es de dinamo. |
| **NiteRider** (45) | Solo PVP en USD convertido a € (ⓘ de convertido), sin tienda. Se vende sobre todo en Amazon: habrá otra pasada cuando haya afiliación. |
| **Ravemen** (40) | Tienda oficial de China en EUR, con envío en `shipping_note`. |
| **Knog, See.Sense, Lupine** | Tienda oficial con envío en `shipping_note` (Australia, Reino Unido, Alemania). |
| **Lezyne, Magene, NiteRider** | Solo PVP en USD convertido. |
| **Sigma, Busch & Müller, Bryton** | Solo PVP: «Precio oficial de la marca; se vende en tiendas». |
| **BBB** | Sin precio (no lo publica): ficha sin precio. |
| Olight, Darkbeam, Cygolite | **No están cargadas.** Esperan a la afiliación de Amazon. |

Envío: `stores.shipping_note` va siempre en el ⓘ del precio con la forma «la web avisa: …», nunca sumado al precio. Si es null, no se enseña nada.
Tiendas que lo tienen hoy: exposure, knog, lupine, moon, ravemen, rockbros-es, seesense.

## Erratas oficiales ya corregidas en los datos

- Giant RECON+ HL 1400: su tabla dice «2000 lumens» → 1400 (manda el nombre).
- Magicshine Ray 1600B: su atributo dice «2600 Lúmenes» → 1600 (manda el nombre).
- Ravemen NT201: 19 h; CL05: 30 lm (manda el texto de la ficha sobre su tabla; OK de Edgar).

## Lo que decide Edgar (no hacerlo por nuestra cuenta)

- Qué filtros lleva el listado de luces y en qué orden (los datos de arriba dicen cuáles se pueden llenar). Recomendador de luces: ver `RECOMENDADOR.md`
  y la sección de accesorios de `ACCESORIOS_FRONT.md`.
- **B33:** packs delantera + trasera (hoy fuera).
- **B35:** luces con pocos datos (Lupine SL Nano/SL F/SL X/Piko/Blika sin lúmenes; StVZO y e-bike de Lezyne; las marcas que vende Trek, que solo
  traen viñetas). Revisarlo con Edgar cuando el front esté montado.

## Tabla de modos y notas (9-12-2026)
- `specs.modes_table`: `[{modo, lm (número o texto «5+40»), horas (número), horas_texto («2:30»)}]` → apartado «Modos de luz» en la ficha (`tablaModos` en `src/lib/productos/specs.ts`, se pinta en `src/app/accesorio/[slug]/page.tsx`).
- `specs.modes_nota`: aclaraciones de la tabla (rangos VLS, modo inteligente, combinaciones de haces) → ⓘ de «Modos» y texto bajo la tabla.
- `specs.battery_hours_nota` (+ `battery_hours_hasta`): aviso cuando manual y web no cuadran (Coospo TR70) → ⓘ de «Autonomía».
- `specs.peso_nota` → ⓘ de «Peso» (p. ej. Knog Blinder X: luz + batería) · `specs.lumens_max_nota` → ⓘ de «Lúmenes máximos» (p. ej. Ravemen NT301: 25 fijo / 80 en destello). 9-12-2026.

## Comparador de luces (20-12-2026): `/comparativa/luces?tipo=delanteras&luces=slug,slug`

Boceto aprobado por Edgar: `docs/mockups/luces/mockup_comparador_luces_v1.html` (repo de datos). Reglas: `src/lib/productos/comparar.ts`; página: `src/app/comparativa/luces/`.

- Delanteras con delanteras y traseras con traseras (las de radar, con las traseras: «Sin radar» en las otras). Los 4 packs de radar con faro, solo entre ellos. Hasta 4 luces.
- **La ganadora de cada fila va en amarillo (`bg-surface`) y con ●** (Edgar, 20-12). Es una excepción a «amarillo = lo editorial» y solo está en este comparador, no en el de bicis.
- El ● solo entre luces con la misma alimentación (batería, dinamo, e-bike). No ganan los lúmenes estimados ni el precio de un paquete de varias unidades.
- Mismas filas que la ficha. «No publicado» (en rosa) si otra sí lo tiene; «No aplica» en batería y carga si va con dinamo o e-bike. «Conectividad» sale en todas.
- Selector (`HuecosComparar`, con la tabla en `Comparativa`; comunes con los ciclocomputadores): cuatro huecos con foto y un panel con buscador y marca. Edgar descartó la lista desplegable del boceto. La selección vive en la dirección.
- Se entra desde la ficha («Comparar con otras luces») y los listados de luces. No se indexa.
- Pendiente: apuntar su uso (los eventos `comparar_marcar` y `comparativa_abierta` son de bicis; uno nuevo exige cambiar `EVENTOS` y la función SQL).
