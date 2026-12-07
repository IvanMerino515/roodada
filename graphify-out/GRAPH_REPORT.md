# Graph Report - roodada  (2026-12-07)

## Corpus Check
- 214 files · ~276,609 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 48 file(s) not represented in the graph (top: .csv 39, .css 3, .example 1)

## Summary
- 1732 nodes · 4198 edges · 98 communities (71 shown, 27 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 144 edges (avg confidence: 0.91)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `a2c5cc1e`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- react/index.ts
- comparador/page.tsx
- validate_data.py
- design_system.py
- test_design_system_mode.py
- recomendar.ts
- explain.ts
- Roodada · Documentación técnica
- DesignSystemGenerator
- Guide.tsx
- format.ts
- core.py
- landings.ts
- eventos.ts
- Análisis bruto de la base · 2026-10-11
- search
- bici/[slug]/page.tsx
- search_stack
- test_data_contracts.py
- quality.ts
- recommender/index.ts
- accesorio/[slug]/page.tsx
- filters.ts
- BM25
- Consentimiento.tsx
- catalog/load.ts
- seo.ts
- comparativa/page.tsx
- build.ts
- accesorios/load.ts
- sizing.ts
- questions.ts
- format_ascii_box
- talla-bicicleta/page.tsx
- layout.tsx
- score.ts
- compilerOptions
- UI/UX Pro Max - Design Intelligence
- package.json
- getCatalog
- privacidad/page.tsx
- resultados/page.tsx
- CatalogRefreshTest
- Arquitectura de la información · Roodada
- next
- BikeCard.tsx
- detect_domain
- run.ts
- Pre-Delivery Checklist (canonical — the only one)
- Quick Reference
- Roodada
- devDependencies
- guia/page.tsx
- Análisis de datos · Roodada
- pg
- fotosPermitidas.ts
- _normalize
- indexnow/route.ts
- app/page.tsx
- requisitos.ts
- 002_eventos.sql
- muestra-revision.mts
- tiers.ts
- scripts
- enlaces/page.tsx
- [tipo]/page.tsx
- TestThresholdGate
- test_skill_script_paths.py
- dependencies
- comprobar-catalogo.mts
- GuideMotion.tsx
- _row_identities
- CatalogSummaryLineEndingsTest
- TestGeneratedCatalogContract
- cookies/page.tsx
- vercel.json
- TestStackFlagWithDesignSystem
- TestMetricMath
- TestTextLayoutDataContracts
- TestFixtureValidation
- 003_origen_y_talla.sql
- public.registrar_clic
- setup.sh
- AGENTS.md
- design-system/README.md
- cloudflare.sh
- deploy.sh
- estado.sh
- https.sh
- logs.sh
- refrescar.sh
- remote-cloudflare.sh
- remote-deploy.sh
- remote-setup.sh
- servicio.sh
- volver.sh

## God Nodes (most connected - your core abstractions)
1. `getCatalog()` - 48 edges
2. `next` - 47 edges
3. `react` - 47 edges
4. `search()` - 44 edges
5. `DesignSystemGenerator` - 38 edges
6. `cx()` - 38 edges
7. `Guide()` - 38 edges
8. `search_stack()` - 35 edges
9. `BikePage()` - 32 edges
10. `Análisis bruto de la base · 2026-10-11` - 32 edges

## Surprising Connections (you probably didn't know these)
- `Líneas e iconografía` --references--> `search()`  [INFERRED]
  design-system/DESIGN.md → .agents/skills/ui-ux-pro-max/scripts/core.py
- `Interaction (App)` --references--> `Button()`  [INFERRED]
  .agents/skills/ui-ux-pro-max/references/pro-rules.md → design-system/react/Button.tsx
- `Sistema de diseño` --references--> `Icon()`  [INFERRED]
  CLAUDE.md → design-system/react/Icon.tsx
- `5. Datos (Supabase)` --references--> `mapSpecs()`  [INFERRED]
  docs/TECNICA.md → src/lib/catalog/build.ts
- `Precio (un solo criterio de «a la venta» en toda la web: `aLaVenta`)` --references--> `aLaVenta()`  [INFERRED]
  docs/ACCESORIOS_FRONT.md → src/lib/landings.ts

## Import Cycles
- None detected.

## Communities (98 total, 27 thin omitted)

### Community 0 - "react/index.ts"
Cohesion: 0.07
Nodes (59): Ficheros, Reglas clave, Sistema de diseño de Roodada, Color, Componentes básicos, Espacio, forma y layout, Instalación, Layout (+51 more)

### Community 1 - "comparador/page.tsx"
Cohesion: 0.06
Nodes (63): Icon(), Catalog(), ComparatorPage(), featureTiles(), metadata, PRICE_STEPS, FeatureTile(), CompareContext (+55 more)

### Community 2 - "validate_data.py"
Cohesion: 0.07
Nodes (42): read_rows(), TestAccessibilityGuidance, TestChartsTypographyAndIcons, TestCurrentReactGuidance, TestSemanticColors, _catalog_date(), _check_app_interface_contract(), _check_catalog_contract() (+34 more)

### Community 3 - "design_system.py"
Cohesion: 0.07
Nodes (11): _detect_page_type(), format_page_override_md(), generate_design_system(), _generate_intelligent_overrides(), persist_design_system(), safe_slug(), _write_persisted_file(), format_output() (+3 more)

### Community 4 - "test_design_system_mode.py"
Cohesion: 0.06
Nodes (16): _button_outline_text_color(), _contrast_ratio(), _derive_dark_palette(), _filter_anti_patterns_for_mode(), format_master_md(), _palette_is_dark(), _query_wants_dark(), _relative_luminance() (+8 more)

### Community 5 - "recomendar.ts"
Cohesion: 0.07
Nodes (48): Ficha(), Fila(), Filas(), GuiaAccesorios(), pad(), Paso, resumen(), TITULOS (+40 more)

### Community 6 - "explain.ts"
Cohesion: 0.14
Nodes (47): absoluteCons(), ASKED, avg(), buildCons(), buildPros(), capitalize(), chose(), ciudadKit() (+39 more)

### Community 7 - "Roodada · Documentación técnica"
Cohesion: 0.05
Nodes (41): 1. Chuleta, 2. Trabajar en local, 3. Ramas y revisión, 4. Publicar, 5. Revisar el servidor, 6. Tareas habituales, 7. Qué hacer si…, 8. Tareas periódicas (+33 more)

### Community 8 - "DesignSystemGenerator"
Cohesion: 0.10
Nodes (5): DesignSystemGenerator, _resolve_dial(), TestReasoningMatch, read_rows(), TestReasoningContract

### Community 9 - "Guide.tsx"
Cohesion: 0.11
Nodes (38): BrandsOut(), BudgetInput(), Counts, CurrentBike(), Disp, eur(), FinishButton(), GeometryInputs() (+30 more)

### Community 10 - "format.ts"
Cohesion: 0.09
Nodes (24): autonomia, autonomiaTexto(), Calibracion, CALIBRACION_AUTONOMIA, redondea(), TIPO, Category, Discipline (+16 more)

### Community 11 - "core.py"
Cohesion: 0.09
Nodes (17): _contains_phrase(), _domain_keywords(), _exact_stack_identifier(), _file_signature(), _load_csv(), _load_csv_snapshot(), _load_product_keywords(), _load_rows_or_empty() (+9 more)

### Community 12 - "landings.ts"
Cohesion: 0.16
Nodes (31): Protección frente al scraping (24-11-2026), generateMetadata(), generateStaticParams(), LandingPage(), load(), eur(), int(), priceLabel() (+23 more)

### Community 13 - "eventos.ts"
Cohesion: 0.13
Nodes (24): Registro de actividad y afiliación, esPropia(), POST(), ActivityTracker(), m(), Reparto(), TallaCalculator(), Tipo (+16 more)

### Community 14 - "Análisis bruto de la base · 2026-10-11"
Cohesion: 0.06
Nodes (32): Análisis bruto de la base · 2026-10-11, assistant_messages (tabla) · 0 filas, assistant_sessions (tabla) · 0 filas, brand_categories (tabla) · 1205 filas, brand_sources (tabla) · 821 filas, brands (tabla) · 711 filas, categories (tabla) · 34 filas, category_spec_schemas (tabla) · 2 filas (+24 more)

### Community 15 - "search"
Cohesion: 0.10
Nodes (5): search(), TestDiagnosticsContracts, TestSearchDomains, TestStyleTaxonomy, TestTextLayoutRetrieval

### Community 16 - "bici/[slug]/page.tsx"
Cohesion: 0.13
Nodes (23): BikePage(), Cheapest(), COMPONENT_LABEL, eurCents(), generateStaticParams(), money(), Gallery(), Photo (+15 more)

### Community 17 - "search_stack"
Cohesion: 0.12
Nodes (5): search_stack(), _rows(), TestNativeDesktopStackFreshness, _rows(), TestWebStackFreshness

### Community 18 - "test_data_contracts.py"
Cohesion: 0.10
Nodes (9): apply_decision_rules(), _object_without_duplicates(), parse_decision_rules(), _validate_action(), split_values(), style_identities(), TestLandingAndStackContract, TestStyleIdentityContract (+1 more)

### Community 19 - "quality.ts"
Cohesion: 0.13
Nodes (19): vitest, ListingRow, SizeRow, catalog, dist, listing, sizes, bikes (+11 more)

### Community 20 - "recommender/index.ts"
Cohesion: 0.15
Nodes (22): WhyForYou(), Bike, QualityScore, Specs, byScore(), recommend(), RecommendResult, ROLE_LABELS (+14 more)

### Community 21 - "accesorio/[slug]/page.tsx"
Cohesion: 0.15
Nodes (20): AccesorioPage(), TIPO, SpecRow(), fotoAcc(), precioAcc(), TarjetaAccesorio(), Apartado, apartados() (+12 more)

### Community 22 - "filters.ts"
Cohesion: 0.15
Nodes (22): GET(), norm(), schema, GET(), LISTS, listsSchema, budgetLimit(), Candidate (+14 more)

### Community 23 - "BM25"
Cohesion: 0.14
Nodes (5): BM25, _get_bm25(), _suggest_identities(), TestBm25CoreBehavior, TestTokenizer

### Community 24 - "Consentimiento.tsx"
Cohesion: 0.17
Nodes (21): Consentimiento(), GoogleAnalytics(), Gtag, limpia(), Skimlinks(), Window, abrirPreferencias(), borrarCookiesGA() (+13 more)

### Community 25 - "catalog/load.ts"
Cohesion: 0.19
Nodes (24): brandPriceOverrides(), byRank(), convertedCurrencies(), getAlternatives(), getBikeDetail(), getCohortStats(), getFormula(), getPreviousPrices() (+16 more)

### Community 26 - "seo.ts"
Cohesion: 0.18
Nodes (19): generateMetadata(), BicisIndex(), metadata, MarcasIndex(), metadata, JsonLd(), LandingView(), Section() (+11 more)

### Community 27 - "comparativa/page.tsx"
Cohesion: 0.15
Nodes (20): Comparison(), ComparisonPage(), metadata, Row(), GEOMETRY_INFO, GEOMETRY_LABELS, GeometryTable(), Info (+12 more)

### Community 28 - "build.ts"
Cohesion: 0.14
Nodes (22): BaseBike, buildBike(), buildCatalog(), cohortDistributions(), cohortKey(), cohortRow, compareSizes(), Distributions (+14 more)

### Community 29 - "accesorios/load.ts"
Cohesion: 0.13
Nodes (16): Accesorios en el front: lo que hay que tener en cuenta (para Iván y su Claude), Erratas oficiales conocidas (ya corregidas en los datos, por si alguien compara con la web de la marca), Luces: etiquetas y datos, Pendiente de revisar cuando el front esté montado, Precio (un solo criterio de «a la venta» en toda la web: `aLaVenta`), Qué hay en la base (6 dic 2026), Ver en local lo no publicado, generateMetadata() (+8 more)

### Community 30 - "sizing.ts"
Cohesion: 0.17
Nodes (17): Result(), SizeFinder(), Size, percentile(), sortedValues(), HEIGHT, scoreCandidates(), center() (+9 more)

### Community 31 - "questions.ts"
Cohesion: 0.10
Nodes (19): CuestasKey, GuardarKey, INSEAM, KmDiaKey, LevelKey, MAX_PRIORITIES, MI_PESO, Parsed (+11 more)

### Community 32 - "format_ascii_box"
Cohesion: 0.13
Nodes (9): ansi_ljust(), format_ascii_box(), add_wrapped(), wrap_text(), format_markdown(), hex_to_ansi(), _mode_support_labels(), section_header() (+1 more)

### Community 33 - "talla-bicicleta/page.tsx"
Cohesion: 0.15
Nodes (17): zod, GET(), schema, m(), metadata, TABLAS, TallaPage(), CATEGORY_SLUG (+9 more)

### Community 34 - "layout.tsx"
Cohesion: 0.19
Nodes (14): HeaderWithMenu(), metadata, poppins, RootLayout(), clearCompare(), PreferenciasCookies(), NAV_START, NavProgress() (+6 more)

### Community 35 - "score.ts"
Cohesion: 0.17
Nodes (17): componentsScore(), avg(), geometryDistance(), geometryScore(), partScore(), Scored, ScoreKey, TRAVEL (+9 more)

### Community 36 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 37 - "UI/UX Pro Max - Design Intelligence"
Cohesion: 0.11
Nodes (17): Before Delivering App UI, Example Workflow, If a search returns 0 results, Output Formats, Query Contract, Rule Categories by Priority, Running the search tool, Step 1: Analyze User Requirements (+9 more)

### Community 38 - "package.json"
Cohesion: 0.12
Nodes (16): eslintConfig, name, private, version, eslint, eslint-config-next, react-dom, tailwindcss (+8 more)

### Community 39 - "getCatalog"
Cohesion: 0.26
Nodes (15): 6. Cómo se cargan y se guardan en caché los datos, generateMetadata(), generateStaticParams(), load(), MarcaPage(), marcas(), generateStaticParams(), site (+7 more)

### Community 40 - "privacidad/page.tsx"
Cohesion: 0.26
Nodes (12): LegalNoticePage(), metadata, metadata, PrivacyPage(), metadata, TransparencyPage(), LegalPage(), AFFILIATE_NOTICE (+4 more)

### Community 41 - "resultados/page.tsx"
Cohesion: 0.15
Nodes (16): metadata, MOBILE_ELECTRIC, RequisitoAviso(), Results(), ResultsPage(), Summary(), presupuestoTramo(), Recommendation (+8 more)

### Community 43 - "Arquitectura de la información · Roodada"
Cohesion: 0.13
Nodes (14): 3 Ficha de bici · `/bici`, 4 Roodada Inicio · `hola`, 5 Formulario · `/formulario`, 6 Cátalogo Personalizado · `/pagina`, Arquitectura de la información · Roodada, Avisos pendientes, Clic en formulario, Flujo 1 · desde Roodada Inicio (+6 more)

### Community 44 - "next"
Cohesion: 0.16
Nodes (9): afiliacion, csp, FILTROS_COMPARADOR, google, nextConfig, seguridad, vercel, next (+1 more)

### Community 45 - "BikeCard.tsx"
Cohesion: 0.24
Nodes (11): Pick(), BikeCard(), Props, avisadas, avisar(), FotoBici(), Props, LinkPending() (+3 more)

### Community 47 - "run.ts"
Cohesion: 0.27
Nodes (12): analyseJson(), client, Column, columns(), describeValues(), ident(), line(), main() (+4 more)

### Community 48 - "Pre-Delivery Checklist (canonical — the only one)"
Cohesion: 0.15
Nodes (12): Accessibility, Common Rules for Professional UI + Pre-Delivery Checklist, Icons & Visual Elements, Interaction, Interaction (App), Layout, Layout & Spacing, Light/Dark Mode (+4 more)

### Community 49 - "Quick Reference"
Cohesion: 0.15
Nodes (12): 10. Charts & Data (LOW), 1. Accessibility (CRITICAL), 2. Touch & Interaction (CRITICAL), 3. Performance (HIGH), 4. Style Selection (HIGH), 5. Layout & Responsive (HIGH), 6. Typography & Color (MEDIUM), 7. Animation (MEDIUM) (+4 more)

### Community 50 - "Roodada"
Cohesion: 0.21
Nodes (12): IndexNow (25-11-2026), Legal y cookies (25-11-2026), Movimiento, Roodada, Seguridad (auditoría del 25-11-2026), Sistema de diseño, VPS (desde el 26-11-2026, plan B: Vercel pausaba la cuenta por exceso de CPU), 11. Afiliación (+4 more)

### Community 51 - "devDependencies"
Cohesion: 0.15
Nodes (13): devDependencies, eslint, eslint-config-next, pg, tailwindcss, @tailwindcss/turbopack, tsx, @types/node (+5 more)

### Community 52 - "guia/page.tsx"
Cohesion: 0.24
Nodes (10): Páginas de entrada (SEO), GuidePage(), metadata, n(), BienvenidaGuia(), visto(), esFotoDeBici(), Landing (+2 more)

### Community 53 - "Análisis de datos · Roodada"
Cohesion: 0.18
Nodes (10): 1. Qué hay, 2. Cobertura de los campos que importan para recomendar, 3. Precio: lo que hay en cada presupuesto, 4. Gamas de grupo (para valorar componentes), 5. Tallas: la parte delicada, 6. Propuesta de preguntas (6, una por pantalla), 7. Propuesta de puntuación (0–100), 8. Riesgos y avisos de calidad (+2 more)

### Community 54 - "pg"
Cohesion: 0.18
Nodes (5): pg, c, c, c, c

### Community 55 - "fotosPermitidas.ts"
Cohesion: 0.27
Nodes (8): @supabase/supabase-js, db, faltan, urls, fotoPermitida(), FOTOS, remotePatterns, WebFotos

### Community 56 - "_normalize"
Cohesion: 0.22
Nodes (5): _exact_match_diagnostic(), _legacy_successor_guidance(), _normalize(), _stack_query_requests_legacy(), _stack_row_filter()

### Community 57 - "indexnow/route.ts"
Cohesion: 0.36
Nodes (7): cambiadas(), GET(), PRINCIPALES, INDEXNOW_ENDPOINT, INDEXNOW_KEY, INDEXNOW_MAX, indexNowPayloads()

### Community 58 - "app/page.tsx"
Cohesion: 0.33
Nodes (8): bestDeals(), bestPerCategory(), HomePage(), metadata, n(), STEPS, Intro(), siteJsonLd()

### Community 59 - "requisitos.ts"
Cohesion: 0.33
Nodes (9): terrenoFor(), usoCiudad(), CARRY_MAX_G, ligeraParaCargar(), plegable(), Requisito, requisitoFor(), travelIn() (+1 more)

### Community 60 - "002_eventos.sql"
Cohesion: 0.33
Nodes (7): eventos_creado_idx, eventos_nombre_creado_idx, eventos_visita_idx, public.eventos, public.v_bicis_actividad, public.v_embudo_guia, public.v_eventos_dia

### Community 61 - "muestra-revision.mts"
Cohesion: 0.25
Nodes (6): c, KEEP, c, cell(), head, lines

### Community 62 - "tiers.ts"
Cohesion: 0.28
Nodes (7): c, missing, answersSchema, GROUPSETS, groupsetTier(), TIER_LABELS, TIERS

### Community 63 - "scripts"
Cohesion: 0.25
Nodes (8): scripts, analysis, build, dev, lint, start, test, typecheck

### Community 64 - "enlaces/page.tsx"
Cohesion: 0.39
Nodes (6): EnlacesPage(), Lista(), metadata, DESTACADOS, Enlace, FIJOS

### Community 65 - "[tipo]/page.tsx"
Cohesion: 0.54
Nodes (7): generateMetadata(), load(), MarcaTipoPage(), nombreDe(), tipoNombre(), introMarcaTipo(), modalidad()

### Community 67 - "test_skill_script_paths.py"
Cohesion: 0.38
Nodes (3): resolve(), shipped_invocations(), SkillScriptPathsTest

### Community 68 - "dependencies"
Cohesion: 0.29
Nodes (7): dependencies, next, react, react-dom, @supabase/supabase-js, @vercel/analytics, zod

### Community 69 - "comprobar-catalogo.mts"
Cohesion: 0.29
Nodes (5): bikes, db, rows, sizes, t0

### Community 70 - "GuideMotion.tsx"
Cohesion: 0.52
Nodes (6): AnimatedCount(), fmt(), funnelSteps(), reduced(), SearchFunnel(), Step

### Community 71 - "_row_identities"
Cohesion: 0.33
Nodes (3): _exact_row_identity(), _row_identities(), _style_identity()

### Community 74 - "cookies/page.tsx"
Cohesion: 0.40
Nodes (5): ANALITICA, CookiesPage(), metadata, Tabla(), TECNICAS

### Community 75 - "vercel.json"
Cohesion: 0.33
Nodes (5): crons, dependabot/**, git, deploymentEnabled, $schema

## Knowledge Gaps
- **9 isolated node(s):** `react-dom`, `@tailwindcss/turbopack`, `@types/node`, `@types/pg`, `@types/react` (+4 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 565 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **27 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `search()` connect `search` to `react/index.ts`, `validate_data.py`, `design_system.py`, `_row_identities`, `DesignSystemGenerator`, `core.py`, `detect_domain`, `BM25`, `_normalize`?**
  _High betweenness centrality (0.365) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `getCatalog()` (e.g. with `Roodada` and `Datos`) actually correct?**
  _`getCatalog()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **What connects `react-dom`, `@tailwindcss/turbopack`, `@types/node` to the rest of the system?**
  _9 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `react/index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07441688263606072 - nodes in this community are weakly interconnected._
- **Why does `Líneas e iconografía` connect `react/index.ts` to `search`?**
  _High betweenness centrality (0.356) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `DesignSystemGenerator` (e.g. with `TestReasoningMatch` and `TestReasoningContract`) actually correct?**
  _`DesignSystemGenerator` has 4 INFERRED edges - model-reasoned connections that need verification._
- **Should `comparador/page.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.05593607305936073 - nodes in this community are weakly interconnected._