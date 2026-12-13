# QA · Spec 018 · CMS contra el prototipo

Fecha: 2026-12-13 · Rama `AdriannDev/s018-editor2` @ `ffeaf91` (spec 018 integrada) · Prototipo `prototipos-mega-web/operaciones-next` @7ab149e (`/admin`).
Re-verificación (tarea 8): rama `AdriannDev/s018-fixes`, correcciones en `8f1d42d`.

> **D5 · Solo escritorio** (responsable, 2026-12-13): el CMS se acepta a 1280 px (mínimo) y 1440 px, sin desbordamiento horizontal de la página. Las capturas a 360 y 768 px se conservan solo como referencia y sus hallazgos no bloquean.

## Entorno

- App: `next dev -p 3204` sobre la base de QA desechable. Programa de prueba MTPE 90017, «Turquía y Grecia Clásica», con relacionados 90019–90023. Las salidas de la tarea 3 usan MTPE 18301–18303. Usuarios `qa-editor-<rol>@example.test` y `qa-salidas-*`.
- R2 no está disponible en QA. Por eso las imágenes de tours, programas y banners se ven con el marcador «Sin imagen».
- Herramientas: Playwright con Chromium headless y axe-core 4 (`wcag2a`, `wcag2aa`, `wcag21aa`, `best-practice`) sobre `main`, o sobre el documento cuando la página no tiene `main`. Los scripts quedan fuera del repo y no añaden dependencias.
- Fuentes: los informes de las tareas 1, 2, 3 y 6b, y la QA de esta tarea (7). Los commits de integración de `feat/018-cms-prototipo` no tienen cuerpo. No hay informes escritos de las tareas 4, 5 y 6a. Sus pantallas se revisaron de nuevo aquí con axe, el desbordamiento y el tamaño de los objetivos.

## Capturas (`qa/`)

| Pantalla | Prototipo | App | Otras |
|---|---|---|---|
| Salidas y cupos | `salidas-{360,768,1280}-proto.png` | `salidas-{1280,1440}-app.png` (T8) · `salidas-{360,768}-app.png` (referencia) | `salidas-1280-app-{celda-guardada,conflicto,cupos,lote}.png` |
| Programas | `programas-{360,768,1280}-proto.png` | `programas-{360,768,1280}-app.png` | `programas-dialog-app.png` |
| Editor · marco y 1 Datos | `editor-{360,768,1280}-proto.png` | `editor-{360,768,1280}-app.png` | — |
| Editor · 2 Salidas | `editor-salidas-1280-proto.png` | `editor-salidas-1280-app.png` | `editor-salidas-1280-app-{marketing,reservas}.png` |
| Editor · 3 Medios | `editor-medios-1280-proto.png` | `editor-medios-1280-app.png` | — |
| Editor · 4 Incluye | `editor-incluye-1280-proto.png` | `editor-incluye-{1280,1440}-app.png` (T8) · `editor-incluye-360-app.png` (referencia) | `editor-incluye-1280-app-marketing.png` |
| Editor · 5 Itinerario | `editor-itinerario-1280-proto.png` | `editor-itinerario-1280-app.png` | `editor-itinerario-dialog-1280-app.png`, `editor-itinerario-1280-app-marketing.png` |
| Editor · 6 Tablas | `editor-tablas-1280-proto.png` | `editor-tablas-{1280,360}-app.png` | `editor-tablas-1280-app-marketing.png` |
| Editor · 7 Opcionales | `editor-opcionales-1280-proto.png` | `editor-opcionales-1280-app.png` (T8) | `editor-opcionales-1280-app-marketing.png` |
| Editor · 8 Pasajeros | — | — | Marcador de la spec 010 (sin captura) |
| Editor · 9 Relacionados | `editor-relacionados-1280-proto.png` | `editor-relacionados-1280-app.png` | `editor-relacionados-1280-app-marketing.png` |
| Banners | `banners-{360,768,1280}-proto.png` | `banners-{360,768,1280}-app.png` | `banners-panel-1280-app.png` |
| Promociones | `promociones-{360,768,1280}-proto.png` | `promociones-{360,768,1280}-app.png` | — |
| Catálogos | `catalogos-{360,768,1280}-proto.png` | `catalogos-{360,768,1280}-app.png` | — |
| Automatizaciones | — (no está en el prototipo) | `automatizaciones-{360,768,1280}-app.png` | — |

## Teclado

| Pantalla | Comprobación | Resultado |
|---|---|---|
| Salidas y cupos (T3) | El foco va a la celda de precio. Enter abre el campo y Enter guarda, de v1 a v2, con el aviso «Cambios guardados». El foco vuelve a la celda. Escape cancela. Con una versión obsoleta aparece el aviso de conflicto y la vista se refresca. Las pestañas usan las flechas y Home/End. | OK |
| Salidas y cupos | Las casillas miden 16 px dentro de una etiqueta de 52 × 44 px. | OK |
| Editor 4–9 (Administrador) | En el menú lateral, Enter carga `?seccion=<clave>` y pone el foco en el H2 de la sección. Atrás restaura la sección anterior. Los objetivos miden 44 px y el foco se ve con un anillo de 2 px. | OK en las 6 secciones |
| Editor 4 | En una lista, escribir y pulsar Enter añade el elemento (de 10 a 11) y el foco sigue en el campo. | OK (sin guardar) |
| Editor 5 · «Pegado inteligente» | Se abre con Enter y el foco pasa al textarea. Escape lo cierra y el foco vuelve a «Pegar y dividir por días». Con el campo vacío, el Tab va de «Cancelar» a `body` porque «Dividir» está desactivado. El contenido detrás queda inerte (modal nativo). | OK, ver E-07 |
| Editor 7 · «Crear opcional reutilizable» | Se abre con Enter y el foco pasa a «Cerrar». Escape lo cierra y el foco vuelve al disparador. | OK |
| Editor 6 | La tabla desplazable es enfocable: el Tab llega a «Tabla de hoteles previstos» y luego a las celdas. | OK |
| Editor 4–9 (Marketing) | No hay controles editables: `controls=0` en las 6 secciones. Aparece la etiqueta «Solo lectura» y solo queda «Ver ficha pública». Las 3 tablas siguen siendo enfocables. | OK (R2) |
| Editor 4 (T8) | En un elemento de la lista, Enter no inserta saltos de línea y el campo crece con el texto. Tab llega a «Quitar». En «Recurso visual», Enter sobre «Video» lo marca (`aria-pressed`) y muestra el campo de URL. | OK |
| Salidas y cupos (T8) | Las flechas mueven el foco entre pestañas. El título del programa recibe el foco con un anillo de 2 px y Enter abre la ficha. | OK |
| Banners, Promociones, Catálogos y Automatizaciones (T8) | Hay un solo `main` con el H1 dentro, y el primer Tab llega a «Saltar al contenido». | OK |
| Editor 2 | Desde el menú lateral, Enter y Atrás (T6a). | OK, según el script de T6a. T6a no dejó el resultado escrito y aquí se volvió a comprobar en las secciones 4–9. |

## axe y desbordamiento (tarea 8)

axe-core 4 (`wcag2a`, `wcag2aa`, `wcag21aa`, `best-practice`) sobre el documento completo a 1280 px como Administrador. El desbordamiento es `scrollWidth − clientWidth` del documento, a 1280 y a 1440 px.

| Pantalla | axe 1280 | Desbordamiento 1280 / 1440 |
|---|---|---|
| Salidas y cupos (`/admin`) | 0 | 0 / 0 |
| Programas | 0 | 0 / 0 |
| Editor 1 · Datos | 0 | 0 / 0 |
| Editor 2 · Salidas | 0 | 0 / 0 |
| Editor 3 · Medios | 0 | 0 / 0 |
| Editor 4 · Incluye | 0 | 0 / 0 |
| Editor 5 · Itinerario | 0 | 0 / 0 |
| Editor 6 · Tablas | 0 | 0 / 0 |
| Editor 7 · Opcionales | 0 | 0 / 0 |
| Editor 8 · Pasajeros | 0 | 0 / 0 |
| Editor 9 · Relacionados | 0 | 0 / 0 |
| Banners | 0 | 0 / 0 |
| Promociones | 0 | 0 / 0 |
| Catálogos (Países y Tours opcionales) | 0 | 0 / 0 |
| Automatizaciones | 0 | 0 / 0 |

Antes de la tarea 8 había `color-contrast` en Salidas (S-01, también en el contador inactivo de «Todas», 4,34:1) y en Editor 7 (E-02), `role-img-alt` en Editor 7 (E-02), y faltaban landmarks en Banners, Promociones, Catálogos y Automatizaciones (G-01). Salidas desbordaba 41 px a 1280 (G-02).

Objetivos: con `elementFromPoint` se midió el área de clic real. Los títulos enlazados de Salidas y Programas pasan de 20–21 px a 44 px o más (G-03).

## Hallazgos

| ID | Pantalla | Sev. | Hallazgo | Estado |
|---|---|---|---|---|
| E-01 | Editor 4 | **P1** | Las listas «El viaje incluye» y «No incluye» quedan en 2 columnas de ~130 px dentro de una columna que ya comparte espacio con «Recurso visual» (`block-4.tsx:142-144`). Cada elemento se edita en un campo de unos 36 px y solo se leen 2–3 letras («Bo», «10», «Tra»). El campo para añadir mide 35 px. Ocurre a 1280 y a 360 px. En solo lectura el texto sí se lee completo. Incumple R1 y UX1. | Corregido en `8f1d42d`: las listas se apilan a ancho completo, como en el prototipo, junto a una columna de 20rem para el recurso (consulta de contenedor). Cada elemento es un campo de una línea que crece con el texto. A 1280 el campo para añadir mide 192 px; a 1440, 312 px. |
| E-02 | Editor 7 | **P1** | En «Tours del catálogo vinculados», la línea de ciudad y precio usa `text-mt-muted` sobre `mt-canvas` con 4,47:1 (`block-7.tsx:163`). Lo mismo ocurre con «por persona» en solo lectura (`:34`). La miniatura usa `SafeImage alt=""` como marcador `role="img"` con `aria-label` vacío (`block-7.tsx:161`). Incumple R9 (axe con hallazgos). | Corregido en `8f1d42d`: el texto pasa a `text-mt-secondary`. Con `alt` vacío, `SafeImage` oculta el marcador (`aria-hidden`) en lugar de exponer un `img` sin nombre, lo que también corrige el logo de aerolínea (`general.tsx`) y el selector de medios. |
| S-01 | Salidas y cupos | **P1** | El contador de la pestaña activa usa `bg-white/20 text-white` sobre el azul de la pestaña, con 4,42:1 (`_inicio/controles.tsx:99`). Catálogos por tipo usa el mismo patrón (`catalogos/[tipo]/page.tsx:63`). Incumple R9. | Corregido en `8f1d42d`: el contador activo usa `bg-mt-blue-dark text-white` y el inactivo `text-mt-secondary`. Catálogos usa el mismo patrón. |
| G-01 | Banners, Promociones, Catálogos y Automatizaciones | P2 | Las páginas no tienen `<main>`. axe marca `landmark-one-main`, `region` y una cabecera fija duplicada como `banner`. Programas, Salidas y el editor sí tienen `main`. | Corregido en `8f1d42d`: las cuatro páginas usan el mismo `<main>` que Programas. |
| G-02 | Salidas y cupos, Editor 2 y Editor 6 | P2 | La página desborda en horizontal porque la rejilla no queda contenida en su marco. En `/admin` desborda 41 px a 1280 (el `thead` llega a 1847 px) y 771 px a 360. En el editor desborda 374 px en la sección 2 y 239 px en la sección 6, ambos a 360 px. El prototipo también desborda en Salidas a 360 (450 px). La página sigue siendo usable con desplazamiento. | Escritorio corregido en `8f1d42d`. La causa eran dos ayudas `sr-only` de celdas que se posicionaban fuera del marco. Ahora el marco de cada rejilla es `relative` (Salidas, Editor 2 y Editor 6) y el desbordamiento es 0 a 1280 y a 1440. La parte a 360 px queda **Fuera de criterio (D5)**. |
| G-03 | Salidas y Programas | P2 | Los títulos de programa enlazados miden 20–21 px de alto (R9 pide objetivos de 44 px). Hay alternativas de 44 px: «Editar» y «Editar ficha». | Corregido en `8f1d42d`: un pseudoelemento amplía el área de clic a 44 px o más sin cambiar el aspecto. |
| E-03 | Editor 4 | P2 | El control segmentado de «Recurso visual» (Video, Red social, Imagen, Ocultar) se parte en 2 filas a 1280 y a 360 px. | Corregido en `8f1d42d`: las cuatro opciones caben en una fila de 278 px a 1280 y a 1440. |
| T3-P2 | Kit · PageHeader | P2 | El antetítulo y la descripción usaban `text-mt-muted` sobre `mt-canvas` (4,47:1). | Corregido en `a9faaed` (`text-mt-secondary`) |
| T3-1 | Salidas | P3 | El cupo se edita en un `AdminDialog` y no en un popover anclado, para evitar el recorte de la rejilla. | Decisión de T3 |
| T3-2 | Salidas | P3 | El alta rápida pide el MTPE con `datalist` en lugar del `select` del prototipo. | Decisión de T3 |
| T3-3 | Salidas | P3 | Tras guardar, el valor llega con el refresco (~1 s), sin actualización optimista. | Abierto (backlog) |
| T3-4 | Salidas | P3 | «Importar CSV» no se muestra porque pertenece a la spec 011. | Fuera de alcance |
| T3-5 | Salidas | P3 | El badge de retiro «Nd/Hoy» usa America/Lima y no `settings.timezone`. | Abierto (backlog) |
| T3-6 | Salidas | — | El enlace Editar a `?seccion=departures#salida-{id}` necesitaba la clave de T6. | Resuelto: la clave existe y se comprobó en el editor |
| E-04 | Editor 4 | P3 | Faltan las sugerencias del prototipo («+ Boleto aéreo…») porque no tienen fuente de datos. | Abierto (backlog) |
| E-05 | Editor 6 | P3 | La disposición difiere del prototipo: tres paneles apilados en vez de hoteles arriba y tarifas y suplementos en 2 columnas, y un «Guardar cambios» por panel. Con el catálogo de QA vacío aparece «No hay categorías de hotel en el catálogo» aunque los selects muestran la categoría guardada. | Abierto (backlog) |
| E-06 | Editor 7 | P3 | El prototipo usa tarjetas seleccionables. La app usa una lista ordenable de vinculados, más tarjetas con «Vincular» y un panel de «Tours propios». | Aceptado (funcionalidad existente) |
| E-07 | Editor 5 | P3 | Con el textarea vacío, el Tab sale del diálogo «Pegado inteligente» hacia `body`. Es el comportamiento del modal nativo y no llega a la página detrás. | Aceptado |
| E-08 | Editor 3, 4, 5 y 8 | — | El recurso de imagen, el carrusel de fotos del itinerario y Experiencias de pasajeros son marcadores de la spec 010. | Excepción de la spec (§1) |

Recuento abierto tras la tarea 8: **P0 0 · P1 0 · P2 0 · P3 7**. Están corregidos 3 P1 (E-01, E-02 y S-01) y 5 P2 (G-01, G-02 en escritorio, G-03, E-03 y T3-P2). La parte de G-02 a 360 px queda fuera de criterio por D5. No se cuentan las excepciones de la spec ni los puntos resueltos.

## No verificado

- Medios de R2 en QA: imágenes de tours, programas, banners y del selector (`media-picker`). Solo se vieron los marcadores. La comparación visual queda pendiente para la preview de `develop`.
- Ciclos de guardado en vivo en el editor 4–9 (Guardar cambios, publicar, retirar, eliminar y clonar), y «Crear opcional reutilizable» con subida a R2. Se vieron por tests de página y de acción, no en navegador. En Salidas sí se verificaron en vivo la edición en celda y el conflicto (T3).
- axe dentro de los diálogos abiertos de Salidas (cupo, retiro, lote y alta rápida), Programas, Banners, Promociones y Catálogos. El kit T2 tiene tests de los diálogos. Esta QA solo pasó axe en «Pegado inteligente» y «Crear opcional», con 0 hallazgos cada uno.
- Capturas por rol de Producto, Reservas y Ventas en las secciones 4–9. Se verificó con los tests SSR de los 5 roles y visualmente con Marketing.
- Capturas a 768 de las secciones 4–9 y a 360 de las secciones 5, 7 y 9. Quedan fuera de criterio por D5.
- Las capturas de Banners, Promociones, Catálogos y Automatizaciones son anteriores a la tarea 8. Desde `8f1d42d` su contenido lleva el mismo margen interior que Programas (`p-4 sm:p-6` del `main`). Se comprobaron con axe y con el desbordamiento, pero no se volvieron a capturar.

## Veredicto

**APROBADO CON NOTAS**: no quedan P0, P1 ni P2 abiertos. Los 7 P3 siguen en el backlog o están aceptados (T3-1 a T3-5 y E-04 a E-07). Re-verificado en `8f1d42d` con axe a 0 y desbordamiento a 0 en todas las pantallas a 1280 y 1440 px.
