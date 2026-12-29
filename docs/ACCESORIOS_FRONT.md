# Accesorios en el front: lo que hay que tener en cuenta (para Iván y su Claude)

Decisiones de Edgar sobre cómo enseñar los accesorios (GPS y luces con y sin radar). Los datos los carga el proyecto de datos
(`proyecto_comparador_ciclismo`; cuaderno `CONTINUAR.md`, backlog B31–B36). Todo está **sin publicar** (`is_published=false`).
Actualizado: 7 dic 2026.

## Qué hay en la base (7 dic 2026)

- **Luces** (categoría `accesorio-luces`): 659 de 30 marcas (388 delanteras, 267 traseras, 4 combos radar + faro), 27 con radar.
  **Todo lo de luces (datos, etiquetas, avisos, marcas especiales): `docs/LUCES_FRONT.md`.**
- **Ciclocomputadores** (categoría `electronica-ciclocomputadores`).
- **Relojes** (categoría `electronica-relojes`): todo en `docs/RELOJES_FRONT.md` (⭐ tamaño de esfera bien diferenciado, cada uno con su precio).
- `getAccesorios()` (`src/lib/accesorios/load.ts`), lo que usa la guía: ciclocomputadores y todas las luces, sacados de `getProductos` (21-12-2026).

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
  con su ⓘ, y el perfil también en «De un vistazo». `trail_junction_alerts` es solo del comparador. **Comparador (T8-T10 y T13): hecho el 21-12-2026.**

## Guía de accesorios (`/guia` → Accesorios; reglas de Edgar del 22-12-2026)

- Qué recomienda: ciclocomputador, luz delantera, trasera y trasera con radar (las dos traseras se excluyen). Rodillo (29-12-2026): se busca solo, y sale «Pronto» mientras no haya ninguno publicado. Relojes, no.
- Código: `src/lib/accesorios/recomendar.ts` (preguntas, pesos y resultado), `src/components/GuiaAccesorios.tsx` y pruebas en `guiaAccesorios.test.ts`.
- **Preguntas según el Roodador** (los 4 de bicis). GPS: «¿Qué le pides?» solo a novato y curioso (avanzado y experto quieren mapas: no se pregunta), pantalla y presupuesto. Luz: por dónde vas, energía, cuánto rato (al novato no) y presupuesto. Radar: qué llevas en el manillar (si no busca también GPS), cuánto duran las salidas y presupuesto. Solo salen presupuestos que dan algún resultado.
- **Resultado en tres**, siempre dentro del presupuesto: el más completo; el equilibrado, más barato y, si cabe, con otro producto (GPS + radar, delantera + trasera, radar + delantera); el listo, con el 80 % o más de lo que cumple el primero y claramente más barato. Dice qué se pierde. Como mucho dos de la misma marca. El experto tira a lo caro y, en GPS, a `tier_interno = avanzado`. Para velocidad, km o cadencia, a igualdad gana el más barato.
- **GPS y radar, misma marca primero**; otra, solo si ahorra un 20 %, si el radar de la marca no cumple o si no cabe. Siempre con aviso (`AVISO_GARMIN`, `AVISO_MEZCLA`). Igual con el GPS que ya lleva.
- Una cifra sin publicar vale la media de los demás; con menos de 2/3 de los datos, detrás. En sí o no, lo no publicado no suma y se dice «no consta que tenga…», nunca «sin…».
- Luces: cuentan los lúmenes de la luz fija y las horas con luz útil (`modes_table`), no los del destello; en radares, las horas con el radar encendido. Mínimo 400 lm en carretera y 800 en caminos.
- Fuera: luces de casco, sin batería (`alimentacion: "externa"`), radares sin `connectivity`, sin precio y las que la bici no puede alimentar. El pack radar + faro no va con otra delantera. El GPS con sensores en la caja, solo si pide cadencia.
- **Los pesos son el punto de partida de Claude: Edgar los corrige viendo productos** (`necesidades` y `GASTA`).
- Al navegador solo van las claves de `SPECS_GUIA` (`specsGuia`): si se usa una nueva, añadirla ahí.
- **Siempre tres opciones** (Edgar, 22-12: «al menos 3 posibilidades»). Si falta el equilibrado o el listo, se rellena con «Otra opción», aflojando por orden: otra marca que cumpla el 80 %; dos de la misma marca; radar de otra marca aunque no ahorre el 20 % (con aviso, nunca la primera); tres de la misma marca; si busca varias cosas, repetir un producto con otra compañía; y, al final, los que publican pocos datos. Nunca se pasa del presupuesto.
- **«Por qué es tu mejor opción»** en la primera (`motivoDe`): qué cumple y, frente a cada una de las otras, cuánto cuesta de más o de menos y qué se pierde. Con varios productos compara los totales de lo que pidió, sin el añadido.
- **Resultados con la misma ficha que las bicis** (Edgar, 22-12: «salían gigantes»): tres columnas, foto, datos y a favor / en contra, y la primera en color. Si hay varios productos, comparten la columna de la foto. Si se cambia la de bicis (`guia/resultados/page.tsx`, `Pick`), cambiar también `Propuesta` en `GuiaAccesorios.tsx`.

## Comparador de ciclocomputadores (21-12-2026): `/comparativa/ciclocomputadores?gps=slug,slug`

- Mockup aprobado el 12-12: `docs/mockups/ciclos/mockup_comparador_ciclos_v1.html` (repo de datos). Reglas en `src/lib/productos/comparar.ts`; selector y tabla, comunes con las luces: `HuecosComparar` y `Comparativa`.
- Con y sin GPS se pueden mezclar, pero solo gana uno entre los del mismo tipo (`positioning_type`). El magnético lleva su etiqueta y un aviso encima de la tabla.
- Gana (en amarillo y con ●) el menor precio y peso, y lo mayor en agua, garantía, pantalla, campos por página, autonomía, capacidad, memoria y RAM.
- «Avisos de cruces de senderos» (`trail_junction_alerts`) solo sale aquí. Con pila, «No aplica» en autonomía y carga; sin GPS, «Sin GPS» en satélites y multibanda.
- Una lista en otro orden («ANT+, Bluetooth») no cuenta como diferencia.
- **Orden de accesorios (Edgar, 28-12-2026):** Luces (Luces delanteras, Luces traseras, Luces con radar) · Ciclocomputadores (con GPS, sin GPS) · Smartwatches deportivos (con GPS, sin GPS; `SECCIONES` en `familias.ts`, por `has_gps`; el que no publica el dato no va en ninguna). Sin «Electrónica» (`/accesorios/electronica` redirige a `/accesorios`). Sale igual en el menú, las migas, el índice y los filtros (`menuAccesorios`). El índice y Luces enseñan cada familia en su bloque, también al filtrar: nunca se mezclan. Tipo y Subtipo cambian de página al elegirlos.
- **Barra de filtros** en todos los listados (Edgar, 28-12-2026, como la del comparador de bicis): Tipo (cambia de página), Marca, Presupuesto, Orden, Buscar y los propios de cada familia. Lógica y pruebas en `src/lib/productos/filtros.ts` (`filtrosDe`): focos → lúmenes, autonomía y energía; traseras → lúmenes, energía y luz de freno; radar → lúmenes, alcance, autonomía y luz de freno; Luces (todas) → lúmenes, con los mismos tramos en las cuatro páginas; ciclocomputadores → navegación, pantalla y autonomía; relojes → esfera, navegación y autonomía. Quien no publica el dato no sale al filtrar por él y se dice cuántos son. 24 por página; con filtros, `noindex`. **Si añades un filtro, añádelo en `FILTROS_ACCESORIOS` (`next.config.ts`).**
- **Listados** `/accesorios`, `/accesorios/luces`, `/accesorios/luces/{delanteras,traseras,con-radar}`,
  `/accesorios/ciclocomputadores`, `/accesorios/smartwatches[/con-gps|/sin-gps]` (la antigua `/accesorios/relojes-gps` redirige): destino de las migas. Sin productos publicados no se indexan.
- **Salida** por `/ir/<slug>` como las bicis (clic apuntado, afiliado solo para personas). Solo PVP sin tienda: a la web de la marca.
- **Precios con céntimos** (`eurExacto`): «99,95 €», nunca «100 €».
- **`data_notes` no se enseña** (lleva notas internas de captura, p. ej. lo de las condiciones de Garmin). Lo que haya que avisar
  en la ficha va como clave propia (`alimentacion`, `availability_note`, `precio_nota_i`…) y sale en «Antes de comprar» o en el ⓘ.
- `noindex` mientras `is_published = false`; al publicar, la ficha entra sola en el sitemap y se indexa.

## Rodillos (29-12-2026): `/accesorios/rodillos` y `/comparativa/rodillos?rodillos=slug,slug`

- Familia `rodillo` (categoría `entrenamiento-rodillos`), con tres secciones por `trainer_type`: transmisión directa, de rueda y de rulos. Filas y textos de los ⓘ: `src/lib/productos/rodillo.ts`. **App nueva en los datos: añadirla en `APPS_RODILLO`.**
- Filtros: directa → tu cambio, qué trae, app y precisión; rueda → interactivo, app y plegable; rulos → plegable y resistencia. «Tu cambio» solo cuenta `drivetrains`, no lo que pide otro núcleo (`drivetrains_optional`).
- Comparador: solo gana uno entre los del mismo tipo. Gana lo menor en precio, peso, precisión y ruido (solo medido a 25 km/h), y lo mayor en potencia, pendiente, peso del ciclista y garantía. **Sin «Cuál elegir»** hasta que Edgar decida qué pesa.
- La ficha enlaza las otras versiones del modelo (casete / Zwift Cog), y las alternativas son del mismo tipo.
- **En la guía (29-12-2026):** Roodador, para qué (apps / casa / equilibrio), cambio, eje, casete de sobra (solo con apps) y presupuesto. Apps → interactivos directos o de rueda; casa → los no interactivos; equilibrio → rulos. Cambio y eje descartan (`drivetrains`, `axles`); «No lo sé» no descarta, pero avisa. Avisos: falta casete, Zwift Cog (marchas en la app), Shimano 12 de montaña, SRAM 12/13 con casete XD/XDR (otro núcleo) y apps sin publicar. **Pesos de Claude, sin afinar** (`necesidadesRodillo` en `accesorios/recomendar.ts`): Edgar los corrige viendo productos.
- **«Compara accesorios dato a dato»** (Edgar, 29-12-2026): la casilla del menú lleva a `/comparativa/accesorios`, donde se elige qué comparar. Los cuatro comparadores llevan arriba los mismos botones (`TiposComparar`).

## «Cuál elegir» en los tres comparadores (idea de Edgar, 22-12-2026)

- Al final de la tabla, encima de «Tienda»: una caja por producto y, en amarillo, la mejor calidad-precio **entre los elegidos**. Código: `src/lib/productos/elegir.ts`, textos por reglas, sin IA.
- Sale de las filas del comparador. Nota = criterios de cada familia (`CRITERIOS`, con pesos y topes) entre el precio elevado a 0,35. 
- **Luces: criterios de Edgar (22-12).** Puntúan lúmenes (3), autonomía (2), agua (1) y tiempo de carga (0,5: tardar más resta un poco), todo entre el precio. En traseras, el radar vale 10: gana casi siempre a una sin radar (99 % de las parejas). Alcance, peso, luz de freno y distancia del radar se cuentan, pero no puntúan. Los números los puso Claude a partir de sus criterios.
- Los lúmenes se comparan con todas las demás y en lenguaje natural («el doble que», «un 33 % más que»): `relacion`.
- «Tiempo de carga» también compite en la tabla (●, gana el menor). `horasDeCarga` lee los textos de las marcas; con varios cargadores usa el más rápido.
- Todos se comparan solo entre los elegidos, también los GPS. **Sin Garmin de referencia** (Edgar, 22-12): lo de «todo se compara con Garmin» era cómo se habla en el mundillo, no una regla.
- **GPS y relojes: pesos de Claude, sin afinar.** Edgar aún no los tiene cerrados; alinearlos con la guía.
- Lo no publicado cuenta como la media de los demás y se dice («Garmin lo confirma; Suunto no lo publica»). Con menos del 60 % de los criterios publicados no se puede ganar.
- No compiten: sin stock, sin precio comparable (paquetes de varias unidades) y los de otro tipo. Con menos de un 3 % de ventaja, «Muy parejos» (o «parejas») y sin ganador.
- Pendiente antes de publicar accesorios: contarlo en `/transparencia`. Bicis: aparte, y avisando a Merino.

## Ver en local lo no publicado

`ACCESORIOS_SIN_PUBLICAR=1` en `.env.local` (no tocar `is_published`: la base es la de producción).
