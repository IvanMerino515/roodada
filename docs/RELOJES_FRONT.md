# Relojes GPS en el front (para Iván y su Claude)

Categoría `electronica-relojes`. Datos: proyecto `proyecto_comparador_ciclismo` (`CONTINUAR.md`). El precio se trata igual que en
`ACCESORIOS_FRONT.md` (tres casos, ⓘ, envío). **Nada publicado** (`is_published=false`). Actualizado: 20 dic 2026.

## Qué hay (en la BD desde el 7 dic, sin publicar)

- **Garmin:** 56 versiones en 22 modelos (fēnix 9 y E/8, Forerunner 970/570/170/70, Enduro 4, Instinct 3/E/Crossover, Venu 4/X1,
  vívoactive 6, vívosmart 5, Descent Mk3/G2, quatix 8). Tienda `garmin-oficial-es`.
- **Polar:** 9 (Street X, Vantage M3/V3, Grit X2 / X2 Pro / X2 Pro Titan, Ignite 3, Pacer / Pacer Pro). Tienda `polar-oficial-es`.
- **Suunto:** 21 versiones (Race 2 / Race / Race S / Race 3S, Run 2 / Run, Vertical 2 / Vertical, 9 Peak Pro, Ocean). Tienda `suunto-oficial-es`.
  Versión = familia + edición de Suunto (Acero / Titanio / Solar / 4 GB / 64 GB / tipo de correa). Las ediciones **UTMB World Series** (más baratas)
  son versiones aparte: no mezclar su precio con la normal. Capturado **con nota** (sus condiciones limitan la redistribución).
- Criterio de Edgar: solo relojes para correr, bici o nadar (triatlón).

## Ficha (20-12-2026): mockup `mockup_ficha_relojes_v1.html`, aprobado por Edgar el 14-12

- Filas en `src/lib/productos/reloj.ts`; las de «Navegación» se reutilizan de los ciclocomputadores (`filasGps`), con los mismos ⓘ.
- Lee las claves nuevas del schema (`battery_hours_*`, `water_rating_atm`, `gnss_systems`…) y, si faltan, las antiguas.
- Sin dato no hay fila; «false» sale como «No»; el idioma es la única que sale sin dato («No especificado por el fabricante»).
- **El selector «Tamaño de esfera» no se toca** (Edgar, 20-12: «está muy bien y es súper importante»). La fila del dato se llama «Diámetro de la esfera».
- Perfil de altura y asistente de subidas, siempre por separado (nunca se deduce uno del otro).
- Cambios de Edgar sobre el mockup (20-12):
  - **Agua:** sin tabla. «10 ATM · 100 m» y en el ⓘ solo lo que aguanta ese nivel. En los ordenadores de buceo de 10 ATM dice que sirven para bucear.
  - **GPS en una sola fila:** «Sí, multibanda», «Sí» o «No».
  - **«Además este dispositivo tiene…»:** el nombre del sistema (`*_system`, `climb_profile_name`) y en el ⓘ qué es. No se comparan entre marcas.
  - **«Otras versiones de este reloj»:** enlaces a nuestras fichas del mismo modelo con otra edición (Acero, Titanio, UTMB…; `otrasVersiones`). Los tamaños van en el selector.
  - `specs.opciones` son colores de la misma ficha, sin ficha propia: salen sin enlace como «Colores y acabados en la web de…».
- El ⓘ quita lo interno de las notas («se guarda…», «regla de Edgar»). `version_label` no se enseña: repite tamaño y correa.
- La ficha de anillo o pulsera (Oura, Whoop) está pendiente: aún no están en la base.

## Comparador de relojes (22-12-2026): `/comparativa/relojes?relojes=slug,slug`

- Boceto aprobado: `mockup_comparador_relojes_v1.html`. Reglas en `src/lib/productos/comparar.ts`; selector y tabla, comunes con luces y ciclocomputadores.
- El precio es siempre la primera fila (Edgar, 22-12) y el diámetro de la esfera, la segunda. Cada tamaño es un reloj distinto: se pueden comparar tamaños del mismo modelo.
- Gana (amarillo y ●) el menor precio y peso, y lo mayor en pantalla, ATM, garantía, memoria, RAM y en cada modo de batería por separado (reloj, con GPS, ahorro). Los mAh no compiten.
- Solo compiten los del mismo tipo (`positioning_type`): la vívosmart 5 lleva la etiqueta «Sin GPS».
- Los sistemas de cada marca (Body Battery, Nightly Recharge, ClimbPro…) van en «Además este dispositivo tiene…», con ⓘ y sin ganador. En la tabla solo sale «Sí» o «No».
- Falta la columna de anillo del boceto (Oura): aún no hay ninguno en la base.

## ⭐ Tamaño de esfera (decisión de Edgar, 7 dic): bien diferenciado, cada uno con su precio

Un mismo reloj se vende en varios tamaños de caja (fēnix 9: 43, 47 y 51 mm) y **cada tamaño tiene su precio**. Esto lía mucho al comprar, así que:

- **Cada tamaño es una versión distinta** (su ficha, su precio, su enlace). Nunca se mezcla el precio de un tamaño con otro.
- El tamaño está en `variant_sizes.size_label` («47 mm») y en el nombre de la versión («fēnix 9 Pro inReach 47 mm»).
  Si el reloj solo tiene un tamaño, no lleva talla: el diámetro de la caja está en `specs.case_size_mm`.
- **Tamaños hermanos** = misma `specs.edicion` (p. ej. todas las «fēnix 9 Pro inReach»). En la ficha, enseñar un selector o fila clara:
  **«Esfera de 43 mm · 1.199,99 €   |   Esfera de 47 mm · 1.199,99 €   |   Esfera de 51 mm · 1.299,99 €»**, con el tamaño elegido marcado,
  y en listados y tarjetas el tamaño siempre visible junto al nombre («Esfera de 47 mm»), nunca solo en la ficha.
- En el comparador, el tamaño de esfera es una fila propia y va arriba.
- vívosmart 5 (pulsera): la talla es de la pulsera («S/M», «L»), no de esfera: enseñarla como «Talla S/M».

## Colores y materiales

- `variants.colors`: los colores o acabados de esa versión. `specs.opciones`: cada color o material con su precio
  («Titanio con correa de cuero en marrón: 1.299,99 €»). El precio de la versión es el más barato (con stock si lo hay).
  Si los precios de `opciones` difieren, avisar «Desde X €» y enseñar la lista.

## Datos de cada reloj (`variants.specs`; vacío = no publicado)

| Dato | Clave | Cómo enseñarlo |
|---|---|---|
| Peso | `variants.weight_g` | Con correa (como se lleva). |
| Diámetro de caja | `case_size_mm` | «47 mm» (si no hay talla). |
| Caja / cristal / correa | `case_material`, `lens`, `strap` | Texto tal cual. |
| Pantalla | `screen.technology`, `size_in`, `resolution`, `touch`, `color` | «AMOLED 1,4″ táctil». |
| Autonomía | `battery_smartwatch_days`, `battery.hours` (`solo_gps` en Garmin; `alto_rendimiento` / `entrenamiento_eficiente` en Polar) | «Hasta 16 días (smartwatch) · 47 h solo GPS». No comparar modos de marcas distintas como si fueran el mismo. Texto completo en `battery_text` (Garmin). |
| Solar | `battery.solar` | Etiqueta «Solar». |
| GPS | `gnss`, `multiband` | «Multibanda» como etiqueta. |
| Resistencia al agua | `water_rating` | «10 ATM», «WR50». |
| Sensores | `sensors` | pulso óptico, ecg, spo2, barómetro, brújula… |
| Música / pagos / linterna / llamadas | `music`, `payments`, `flashlight`, `calls` | Etiquetas sí/no. |
| Mapas / memoria | `maps`, `storage_gb` | |
| Perfiles | `sport_profiles` | correr, ciclismo, natación, triatlón (Garmin; Polar no lo lista). |
| Aviso de envío | `availability_note` | Se enseña tal cual (sin stock inmediato). |
| Qué incluye | `in_box` | Lista. |

## Avisos

- Garmin está capturado **con nota** (sus condiciones prohíben la extracción; decisión de Edgar). Nota en `variants.data_notes`.
- Polar no publica precio anterior: no se enseña rebaja aunque el precio esté rebajado en su web.
