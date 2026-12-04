# Accesorios en el front: lo que hay que tener en cuenta (para Iván y su Claude)

Decisiones de Edgar sobre cómo enseñar los accesorios (GPS, luces con y sin radar…). Las vamos añadiendo según salen.
Los datos los carga el proyecto de datos (`proyecto_comparador_ciclismo`); su cuaderno es `CONTINUAR.md` (backlog B32–B36).
Actualizado: 4 dic 2026.

## Regla general de precio

- El precio que se enseña es siempre el de la oferta de la tienda o, si no hay oferta, el PVP de la marca (`variants.msrp_cents`). Un solo criterio de «a la venta» en toda la web (`aLaVenta`).
- **Envío (B36):** la columna `stores.shipping_note` (migración `20261204200000_stores_shipping_note.sql`) guarda el aviso de envío de la tienda («Envío a España 11,90 €; gratis desde 199 €»). Va **solo dentro del ⓘ del precio**, con la forma «la web avisa: …». **Nunca** se suma al precio ni se muestra como precio final.
- **Precio convertido** (tiendas o marcas que venden en $ o £): «Desde X €» y en el ⓘ: «El precio de este producto está convertido a euros porque el proveedor vende en dólares (… $). El tipo de cambio puede haber variado en el momento de la consulta.» Ofertas: `offers.original_currency`…; solo PVP: `specs.precio_convertido`.
- **Solo PVP, sin oferta** (Sigma, Bryton, Busch & Müller, Lezyne…): «Precio oficial de la marca; se vende en tiendas». El motivo concreto está en `variants.data_notes`.

## Luces

- Tag en la web: **«Con radar» / «Sin radar»**, de `specs.radar` (true/false). Hoy `getAccesorios()` (`src/lib/accesorios/load.ts`) solo trae luces con radar: hay que abrirlo a las de sin radar.
- Las luces delanteras se llaman también **«Focos»** (`specs.position = 'delantera'`); traseras `'trasera'`.
- `specs.montaje = 'casco'`: delantera para casco (enseñarlo como «Para casco»).
- `specs.ebike = true`: pensada para e-bike (se alimenta de la batería de la e-bike). `specs.s_pedelec = true`: para S-Pedelec.
- `specs.alimentacion` (Busch & Müller): `bateria` / `dinamo` / `e-bike`. **Las de dinamo llevan nota** en `data_notes` («LUZ DE DINAMO: funciona solo con un buje dinamo…»): enseñarla en la ficha.
- **Lúmenes estimados desde lux:** si `specs.lumens_estimado` existe (p. ej. Sigma AURA, que solo dan lux), el valor de `lumens_max` es una conversión nuestra. En el ⓘ de los lúmenes: **«La información original la da en lux y no en lúmenes. Nosotros realizamos la conversión.»** (el texto está en `specs.lumens_estimado.nota_i`; el lux original en `.lux`).
- Busch & Müller da **lux** (`lux_low_beam`, `lux_high_beam`); sus delanteras también llevan `lumens_estimado` (misma conversión y mismo ⓘ que Sigma).
- StVZO: `specs.stvzo = true` (homologada en Alemania). Lupine vende versiones StVZO e internacionales «(Int)» como productos distintos.
- Aviso de compatibilidad de radares (ya hecho): ⓘ en «Avisa en» («Se entienden con ciclocomputadores de otras marcas…»).

## Pendiente de revisar cuando el front esté montado

- **B35:** muchas luces tienen pocos datos técnicos (la ficha oficial no los da en texto: Lupine SL Nano/SL F/SL X/Piko/Blika sin lúmenes; StVZO y e-bike de Lezyne sin lúmenes ni autonomía). Los vacíos son vacíos: nunca inventar. Revisarlo con Edgar.
- **B33:** packs (delantera + trasera) fuera por ahora; decidir si se enseñan.
- **B31:** bicis que se customizan (Avenger, Elves, Winspace): aviso en el peso.

## Local

Para ver en local productos aún no publicados sin tocar `is_published` (la base es la de producción): `ACCESORIOS_SIN_PUBLICAR=1` en `.env.local`.
