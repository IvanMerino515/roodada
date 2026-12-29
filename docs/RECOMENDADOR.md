# Cómo decide Roodada

Documento vivo. Si cambias la lógica de `src/lib/recommender/`, actualízalo. Origen de cada decisión: `docs/data/ANALISIS.md`.

## Rutas del MVP

| IA de Office | Ruta | Render |
|---|---|---|
| Roodada Inicio | `/` | estático (cifras del catálogo en caché) |
| Formulario | `/guia` | estático + `/api/contador` para el contador en vivo |
| Catálogo personalizado | `/guia/resultados?nivel=…&electrica=…&presupuesto=…&uso=…&altura=…[&entrepierna=…][&prioridades=…]` | dinámico, sin indexar |
| Comparador | `/comparador?categoria=…&marca=…&orden=…&pagina=…` | dinámico |
| Comparativa | `/comparativa?bicis=slug1,slug2` (2–4) | dinámico, sin indexar |
| Ficha de bici | `/bici/[slug]` (desde la guía, con las respuestas: añade «Por qué es para ti») | estática, las 1.636 en el build; la explicación se rellena aparte |
| — | `/ir/[slug]` | redirección 302 a la tienda (fase 2: afiliación) |
| — | `/sitemap.xml`, `/robots.txt` | |

## Datos

`getCatalog()` (`src/lib/catalog/load.ts`) carga `variant_listing` + `variant_sizes` + `score_formulas` una vez, con caché de horas (`cacheTag("catalogo")`), y `buildCatalog()` calcula percentiles por cohorte (categoría + eléctrica o no) y la nota calidad-precio (`getCatalogStats()` guarda lo mismo, ya calculado, para las fichas sueltas). Todo lo demás (guía, comparador, comparativa) trabaja sobre esa copia en memoria. `getBikeDetail(id)` trae solo para la ficha la geometría, los componentes, las fotos y la oferta.

Fotos: se sirven desde la web de cada marca a través del optimizador de imágenes de Next (WebP/AVIF, caché de 31 días). Si una marca empieza a bloquearlas, se copian a Supabase Storage (`media.storage_path`).

## Nota calidad-precio (0–10)

Cerrada con Edgar el 28-12-2026. `src/lib/recommender/calidad.ts` (nota y explicación) y `src/lib/catalog/piezas.ts` (ruedas y suspensión, leídas de `variant_components`). **El precio no puntúa: es la vara de medir.**

`nota = 6 + (lo que trae − lo normal a su precio) / 10`, entre 0 y 10. Un 6 es lo normal.

| Lo que trae (0–100) | Puntos |
|---|---|
| Carretera y gravel | grupo 35 · cuadro 20 · ruedas 20 · peso 15 · frenos 5 · potenciómetro 10 (Edgar, 28-12-2026: sube la nota 1 punto, porque añadirlo luego es caro; aquí el total es 105) |
| Montaña | suspensión 30 · grupo 25 · cuadro 15 · ruedas 10 · peso 10 · frenos 5 · tija telescópica 5 |
| Ciudad | grupo 30 · luces, guardabarros y portabultos 25 · cuadro 15 · peso 15 · frenos 15 |
| Eléctricas | motor y batería 40; los otros 60, repartidos como en su tipo |

- **Lo normal a su precio:** curva (cuadrática en el logaritmo del precio) con las bicis a la venta de su categoría, eléctrica o no, y subtipo; en montaña, rígidas y dobles aparte. Subtipos con menos de 60 bicis se juntan en «resto».
- **Dato que falta:** la mitad de los puntos y baja la cobertura. Peso estimado: a media fuerza.
- **Ruedas:** carbono 1, aluminio 0,4. Si la ficha no dice el material, solo cuentan los modelos comprobados en la web (`MODELOS_CARBONO`, `MODELOS_ALUMINIO`); **para añadir uno, comprobarlo antes**.
- **Suspensión:** gama del modelo por palabras clave (`SUSPENSION`), no recorrido.
- **Etiquetas (ficha):** «Muy buena compra» 8 o más · «Buena compra» 7–7,9 · «Precio justo» 5,5–6,9 · «Las hay mejor equipadas» menos de 5,5.
- **«Lo que suma» y «Lo que resta» (ficha):** hasta 3 y 3, frente a las de su grupo que cuestan ±10 %; si no llegan a 5, el margen se amplía poco a poco hasta ±30 % (Edgar, 29-12-2026), y si ni así, no se enseña. Las frases cuentan qué llevan las otras en porcentaje («Peso de 18,9 kg: el 80 % de las bicis parecidas pesan más»), nunca «mejor que en 4 de 5», que parecía un puesto. También sale en las fichas con configurador, avisando de que es la nota del precio base. Los datos que faltan no se mencionan.
- **Tarjetas de la guía:** con un 7 o más, la nota lleva el ejemplo que más le suma (`ejemploNota`: solo si supera al menos a la mitad de las de su precio). Las comparaciones se dicen como «7 de cada 10 bicis de su tipo», no en porcentajes.
- Sin precio no hay nota. En infantil no se enseña; por dentro usa la fórmula antigua (`quality.ts`, `score_formulas`).

## Preguntas (`questions.ts`)

Orden: **tipo de Roodador → ¿eléctrica? → presupuesto (solo la bici) → uso → altura → terreno → tu bici → prioridades → qué pesa más → imprescindibles** (`STEPS` en `Guide.tsx`). Tu bici, prioridades e imprescindibles, solo avanzado y experto; en infantil no hay terreno ni qué pesa más.

**¿Qué pesa más para ti?** (`MANDA`, Edgar, 28-12-2026; opcional): todo por igual, mi terreno, lo que yo priorizo (solo avanzado y experto) o gastar lo justo. Sustituye a la prioridad «Gastar lo menos posible»; los enlaces antiguos con `prioridades=ahorro` valen como `manda=bolsillo`.

**Dos usos o dos terrenos** (Edgar, 26-12-2026; todos los niveles):

- **Uso** (`USOS_DOBLES`, `pulsarUso`): carretera rápida + larga y cómoda = `carretera`; montaña suave + técnica = `montana`; ciudad + paseos = `ciudad-paseo`. Entran las bicis de los dos. En la URL es un solo `uso`.
- **Terreno** (`terreno` y `terreno2`, `terrenosCompatibles`): suma lo que pide cada uno. «Un poco de todo» va solo; en montaña, solo los vecinos (XC + trail, trail + enduro, enduro + descenso) y vale la que cumpla cualquiera de los dos; tren y carga, solo con trayectos cortos o ir a trabajar.

**Grupo y platos** (Edgar, 26-12-2026; paso de imprescindibles, avanzado y experto):

- **Grupo** (`GRUPOS`, `gruposFor`): obligatorio, y vale **ese o uno superior de su marca** si entra en el presupuesto (Ultegra → Ultegra y Dura-Ace). Carretera: 105, Ultegra, Dura-Ace, Rival, Force, Red. Gravel: GRX (sin serie), Apex, Rival, Force, Red. Montaña: Deore, SLX, XT, XTR, Eagle 70, GX o Eagle 90, X0, XX. En ciudad y paseo, solo la marca, como antes.
- **Platos** (`PLATOS`, `platosFor`, `hasPlatos`): obligatorios y de medida exacta (Edgar, 26-12-2026); si la marca no publica la medida, la bici no sale. Una sola opción. Carretera: 50/34, 52/36, 54/40 y las de SRAM 46/33, 48/35, 50/37 (desarrollo parecido, porque sus cassettes empiezan en 10 dientes, pero no se mezclan). Gravel: monoplato o dos (manda la medida; si falta, 1x/2x). En montaña no se pregunta: casi todo es monoplato.
- El número de cada imprescindible, grupo y platos dice cuántas quedarían al marcarlo, contando la altura y lo demás ya marcado (Edgar, 28-12-2026; `/api/bicis?marcas=1`).
- Un grupo o unos platos que no son de su uso no cuentan (`grupoFor`, `platoFor`).

| Roodador | Usos | Entrepierna | Prioridades |
|---|---|---|---|
| Novato, curioso | amplios: carretera, montaña, gravel, ciudad, paseo, infantil | no | no se preguntan |
| Avanzado, experto | detallados: carretera rápida / cómoda, montaña suave / técnica… | opcional | hasta 2 |

En infantil no se aplica el filtro de eléctrica ni se preguntan prioridades.

## Recomendador

1. **Filtros duros** (`filters.ts`): uso → categoría + disciplinas (paseo: trekking y urbana), eléctrica, presupuesto (hasta el 100 %; solo «Si estiras un poco» puede pasarse un 10 % o 500 €, lo menor), en stock, talla que encaje, imprescindibles, grupo (ese o superior), marcas descartadas y su propia bici.
2. **Requisitos del terreno** (`requisitos.ts`, auditoría del 30-11-2026): lo que define la respuesta no se compensa con lo demás. Tren o metro, o «hay que subirla por escaleras» → plegable (si hay menos de 3 en el presupuesto, también bicis de 13 kg o menos); carga o niños → de carga; cada tipo de montaña → su recorrido (XC 70–130 mm, trail 110–160, enduro 140–190, descenso 170 o más); viajar con alforjas → portabultos. Si alguna del presupuesto lo cumple, solo entran esas; si ninguna, entran todas y la página avisa desde cuánto hay y, si la quería eléctrica, cuántas sin motor sí lo cumplen.
3. **Talla** (`sizing.ts`): oficial · estimada · entre dos tallas (solape, o hueco entre dos tallas de la tabla: BH deja huecos de hasta 16 cm) · talla única sin alturas publicadas (muchas plegables y de carga: solo en la guía, solo de 1,50 a 1,95 m y siempre con «pruébala»). Por encima o por debajo de toda la tabla, solo a ≤ 3 cm; si no, la bici queda fuera. Con entrepierna: holgura = entrepierna − standover. Entre dos tallas, si la elegida deja menos de 2 cm y la otra no, se cambia. La talla no da puntos (Edgar, 28-12-2026): decide si sale y qué aviso lleva.
4. **Puntuación** (`score.ts`, pesos en `weights.ts`; Edgar, 28-12-2026): 70 puntos por lo que dice la persona + 30 por la nota calidad-precio, × 0,85 si supera el presupuesto. Los 70 se reparten según «¿Qué pesa más para ti?» (`REPARTO`):

   | | Terreno y uso | Lo que elige | Presupuesto |
   |---|---|---|---|
   | Todo por igual (o sin contestar) | 30 | 30 | 10 |
   | Mi terreno | 45 | 20 | 5 |
   | Lo que yo priorizo | 20 | 45 | 5 |
   | Gastar lo justo | 25 | 25 | 20 |

   - Terreno y uso: lo que sale de sus respuestas (terreno, cuestas, dónde la guarda, km por salida, su bici). Si no sale nada, ese bloque no puntúa y se reparte entre los demás.
   - Lo que elige; si no elige, lo de su nivel (`LEVEL_PRIORITIES`). Novato: comodidad. Curioso: comodidad y componentes. Avanzado: componentes y ligereza. Experto: postura deportiva y ligereza. El potenciómetro suma siempre en experto.
   - Presupuesto: aprovecharlo (del 80 % para arriba = 1). Con «Gastar lo justo», al revés: 60 % o menos = 1, entero = 0. En infantil no cuenta.
   - Grupeta y competición quitan la comodidad que da el nivel; «un poco de todo» quita la postura deportiva.
   - Puertos (carretera y gravel): mitad ligereza, mitad desarrollo (plato pequeño ÷ piñón grande: 1 o menos = 1; 1,4 = 0; sin dato, neutro).
   - Ligereza = percentil de peso en su cohorte, con el peso estimado si la marca no publica el oficial (los textos dicen «estimado»). Para subirla en brazos (tren, escaleras) cuenta el peso de verdad: 11 kg o menos = 1, 20 kg o más = 0.
   - Comodidad = percentil de stack/reach de su talla frente a las demás candidatas.
5. **Papeles** (`index.ts`): la que más encaja, si estiras un poco, la más cómoda (o la más deportiva), la que te ahorra dinero y, hasta 3 como mínimo, «También encaja». Una versión por modelo; pasada la 3.ª, solo las que no se quedan a más de 10 puntos de la 1.ª.
   - **Si encajan menos de 3 modelos** (Edgar, 26-12-2026, `completar`): se añade la más barata de las que cumplen todo y se pasan hasta un 15 % (sin tope de 500 €) y, hasta 4 en total, una o dos «Te encajaría si…»: del presupuesto, las que incumplen menos imprescindibles (equipamiento, grupo o platos), diciendo cuáles (`faltaDe`). No enseñan nota. Las marcas descartadas y lo que exige el terreno no se aflojan.
   - **Ver todas las que encajan** (Edgar, 28-12-2026, `resto`): al final, «¿Te has quedado con ganas de más?» abre en la misma página las demás que encajan y caben en el presupuesto (todas las versiones, sin repetir las de arriba), de más a menos encaje, de 24 en 24 (`&ver=24` en la dirección). Se filtra por marca y se ordena por encaje, calidad-precio (no en infantil) o precio (`&marca=`, `&orden=`), y se puede cerrar.
6. **A favor y en contra** (`explain.ts`): hasta 5 a favor y de 1 a 3 en contra, cada uno diciendo respecto a qué (lo que pidió, la n.º 1, su bici, las de su tipo), con lenguaje distinto por nivel.
7. **Compra**: botón a la web oficial de la marca (`/ir/[slug]`) y, si hay, otras tiendas.

Auditoría con el catálogo real (30-11-2026, 368 perfiles: todos los usos y terrenos, con y sin motor, de 1.000 a 6.000 €, novato y avanzado): perfiles en los que había bicis que cumplen lo que pidió pero la lista no las daba, de 65 a 24. Lo que queda: carretera de grupeta o competición con poco presupuesto y vías verdes (cubiertas).

Pruebas: `npm test` usa una muestra real del catálogo (`__tests__/fixtures/catalogo.json`; regenerar con `npx tsx --env-file=.env.local scripts/analysis/fixture.mts`).
