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

`getCatalog()` (`src/lib/catalog/load.ts`) carga `variant_listing` + `variant_sizes` + `score_formulas` una vez, con caché de horas (`cacheTag("catalogo")`), y `buildCatalog()` calcula percentiles por cohorte (categoría + eléctrica o no) y la nota calidad-precio. Todo lo demás (guía, comparador, comparativa) trabaja sobre esa copia en memoria. `getBikeDetail(id)` trae solo para la ficha la geometría, los componentes, las fotos y la oferta.

Fotos: se sirven desde la web de cada marca a través del optimizador de imágenes de Next (WebP/AVIF, caché de 31 días). Si una marca empieza a bloquearlas, se copian a Supabase Storage (`media.storage_path`).

## Nota calidad-precio (0–10)

`src/lib/recommender/quality.ts`. Usa los pesos de `score_formulas` en Supabase (v1: componentes 0,30 · precio 0,25 · cuadro 0,20 · peso 0,15 · posventa 0,10), así que se pueden cambiar sin desplegar.

- **Componentes:** gama del grupo 1–5 (`tiers.ts`) más extras por cambio electrónico y frenos hidráulicos. En eléctricas, la media con el percentil de batería.
- **Precio:** lo barata que es frente a su cohorte.
- **Cuadro:** carbono/titanio 1 · aluminio 0,5 · acero 0,4.
- **Peso:** lo ligera que es frente a su cohorte.
- **Posventa:** aún sin datos. No cuenta, y su peso se reparte entre los demás.
- Un dato ausente vale 0,5 y baja la cobertura, que se muestra en la ficha.
- En infantil no se muestra: gama y material no reflejan la calidad de una bici infantil.

## Preguntas (`questions.ts`)

Orden: **tipo de Roodador → ¿eléctrica? → presupuesto (solo la bici) → uso → altura → terreno → tu bici → prioridades → imprescindibles** (`STEPS` en `Guide.tsx`). Los tres últimos, solo avanzado y experto; en infantil no hay terreno.

**Dos usos o dos terrenos** (Edgar, 26-12-2026; todos los niveles):

- **Uso** (`USOS_DOBLES`, `pulsarUso`): carretera rápida + larga y cómoda = `carretera`; montaña suave + técnica = `montana`; ciudad + paseos = `ciudad-paseo`. Entran las bicis de los dos. En la URL es un solo `uso`.
- **Terreno** (`terreno` y `terreno2`, `terrenosCompatibles`): suma lo que pide cada uno. «Un poco de todo» va solo; en montaña, solo los vecinos (XC + trail, trail + enduro, enduro + descenso) y vale la que cumpla cualquiera de los dos; tren y carga, solo con trayectos cortos o ir a trabajar.

**Grupo y platos** (Edgar, 26-12-2026; paso de imprescindibles, avanzado y experto):

- **Grupo** (`GRUPOS`, `gruposFor`): obligatorio, y vale **ese o uno superior de su marca** si entra en el presupuesto (Ultegra → Ultegra y Dura-Ace). Carretera: 105, Ultegra, Dura-Ace, Rival, Force, Red. Gravel: GRX (sin serie), Apex, Rival, Force, Red. Montaña: Deore, SLX, XT, XTR, Eagle 70, GX o Eagle 90, X0, XX. En ciudad y paseo, solo la marca, como antes.
- **Platos** (`PLATOS`, `platosFor`, `hasPlatos`): obligatorios y de medida exacta (Edgar, 26-12-2026); si la marca no publica la medida, la bici no sale. Una sola opción. Carretera: 50/34, 52/36, 54/40 y las de SRAM 46/33, 48/35, 50/37 (desarrollo parecido, porque sus cassettes empiezan en 10 dientes, pero no se mezclan). Gravel: monoplato o dos (manda la medida; si falta, 1x/2x). En montaña no se pregunta: casi todo es monoplato.
- Un grupo o unos platos que no son de su uso no cuentan (`grupoFor`, `platoFor`).

| Roodador | Usos | Entrepierna | Prioridades |
|---|---|---|---|
| Novato, curioso | amplios: carretera, montaña, gravel, ciudad, paseo, infantil | no | no se preguntan |
| Avanzado, experto | detallados: carretera rápida / cómoda, montaña suave / técnica… | opcional | hasta 2 |

En infantil no se aplica el filtro de eléctrica ni se preguntan prioridades.

## Recomendador

1. **Filtros duros** (`filters.ts`): uso → categoría + disciplinas (paseo: trekking y urbana), eléctrica, presupuesto (hasta el 100 %; solo «Si estiras un poco» puede pasarse un 10 % o 500 €, lo menor), en stock, talla que encaje, imprescindibles, grupo (ese o superior), marcas descartadas y su propia bici.
2. **Requisitos del terreno** (`requisitos.ts`, auditoría del 30-11-2026): lo que define la respuesta no se compensa con lo demás. Tren o metro, o «hay que subirla por escaleras» → plegable (si hay menos de 3 en el presupuesto, también bicis de 13 kg o menos); carga o niños → de carga; cada tipo de montaña → su recorrido (XC 70–130 mm, trail 110–160, enduro 140–190, descenso 170 o más); viajar con alforjas → portabultos. Si alguna del presupuesto lo cumple, solo entran esas; si ninguna, entran todas y la página avisa desde cuánto hay y, si la quería eléctrica, cuántas sin motor sí lo cumplen.
3. **Talla** (`sizing.ts`): oficial · estimada · entre dos tallas (solape, o hueco entre dos tallas de la tabla: BH deja huecos de hasta 16 cm) · talla única sin alturas publicadas (muchas plegables y de carga: solo en la guía, solo de 1,50 a 1,95 m y siempre con «pruébala»). Por encima o por debajo de toda la tabla, solo a ≤ 3 cm; si no, la bici queda fuera. Con entrepierna: holgura = entrepierna − standover. Entre dos tallas, si la elegida deja menos de 2 cm y la otra no, se cambia; si no pasa por encima del tubo, la talla puntúa la mitad.
4. **Puntuación** (`score.ts`, pesos en `weights.ts`): `100 · (0,25 talla + 0,20 calidad-precio + 0,55 prioridades)`, × 0,85 si supera el presupuesto.
   - Prioridades según el Roodador (`LEVEL_PRIORITIES`). Si no elige (novato y curioso nunca eligen), cuentan las de base con peso 1; las implícitas suman con peso 0,5.
     - Novato: comodidad. Curioso: comodidad y componentes. Avanzado: componentes y ligereza. Experto: componentes y ligereza + postura deportiva y potenciómetro (implícitas).
     - Para todos menos infantil, si no ha pedido gastar poco: aprovechar el presupuesto (implícita; del 80 % para arriba = 1), porque el presupuesto dice qué gama busca. La opción barata la da el papel «La que te ahorra dinero».
   - Lo que sale de sus respuestas (terreno, cuestas, dónde la guarda, km por salida, su bici) pesa como lo elegido. Grupeta y competición quitan la comodidad que da el nivel; «un poco de todo» quita la postura deportiva.
   - Ligereza = percentil de peso en su cohorte, con el peso estimado si la marca no publica el oficial (los textos dicen «estimado»). Para subirla en brazos (tren, escaleras) cuenta el peso de verdad: 11 kg o menos = 1, 20 kg o más = 0.
   - Comodidad = percentil de stack/reach de su talla frente a las demás candidatas.
5. **Papeles** (`index.ts`): la que más encaja, si estiras un poco, la más cómoda (o la más deportiva), la que te ahorra dinero y, hasta 3 como mínimo, «También encaja». Una versión por modelo; pasada la 3.ª, solo las que no se quedan a más de 10 puntos de la 1.ª.
   - **Si encajan menos de 3 modelos** (Edgar, 26-12-2026, `completar`): se añade la más barata de las que cumplen todo y se pasan hasta un 15 % (sin tope de 500 €) y, hasta 4 en total, una o dos «Te encajaría si…»: del presupuesto, las que incumplen menos imprescindibles (equipamiento, grupo o platos), diciendo cuáles (`faltaDe`). No enseñan nota. Las marcas descartadas y lo que exige el terreno no se aflojan.
   - **Ver todas las que encajan** (Edgar, 28-12-2026, `resto`): al final, «¿Te has quedado con ganas de más?» abre en la misma página las demás que encajan y caben en el presupuesto (todas las versiones, sin repetir las de arriba), de más a menos encaje, de 24 en 24 (`&ver=24` en la dirección). Se filtra por marca y se ordena por encaje, calidad-precio (no en infantil) o precio (`&marca=`, `&orden=`), y se puede cerrar.
6. **A favor y en contra** (`explain.ts`): hasta 5 a favor y de 1 a 3 en contra, cada uno diciendo respecto a qué (lo que pidió, la n.º 1, su bici, las de su tipo), con lenguaje distinto por nivel.
7. **Compra**: botón a la web oficial de la marca (`/ir/[slug]`) y, si hay, otras tiendas.

Auditoría con el catálogo real (30-11-2026, 368 perfiles: todos los usos y terrenos, con y sin motor, de 1.000 a 6.000 €, novato y avanzado): perfiles en los que había bicis que cumplen lo que pidió pero la lista no las daba, de 65 a 24. Lo que queda: carretera de grupeta o competición con poco presupuesto y vías verdes (cubiertas).

Pruebas: `npm test` usa una muestra real del catálogo (`__tests__/fixtures/catalogo.json`; regenerar con `npx tsx --env-file=.env.local scripts/analysis/fixture.mts`).
