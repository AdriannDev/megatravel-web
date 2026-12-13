# QA · Spec 018 · CMS contra el prototipo

Fecha: 2026-12-13 · Rama `AdriannDev/s018-editor2` @ `ffeaf91` (spec 018 integrada) · Prototipo `prototipos-mega-web/operaciones-next` @7ab149e (`/admin`).

## Entorno

- App: `next dev -p 3204` sobre la base de QA desechable. Programa de prueba MTPE 90017, «Turquía y Grecia Clásica», con relacionados 90019–90023. Las salidas de la tarea 3 usan MTPE 18301–18303. Usuarios `qa-editor-<rol>@example.test` y `qa-salidas-*`.
- R2 no está disponible en QA. Por eso las imágenes de tours, programas y banners se ven con el marcador «Sin imagen».
- Herramientas: Playwright con Chromium headless y axe-core 4 (`wcag2a`, `wcag2aa`, `wcag21aa`, `best-practice`) sobre `main`, o sobre el documento cuando la página no tiene `main`. Los scripts quedan fuera del repo y no añaden dependencias.
- Fuentes: los informes de las tareas 1, 2, 3 y 6b, y la QA de esta tarea (7). Los commits de integración de `feat/018-cms-prototipo` no tienen cuerpo. No hay informes escritos de las tareas 4, 5 y 6a. Sus pantallas se revisaron de nuevo aquí con axe, el desbordamiento y el tamaño de los objetivos.

## Capturas (`qa/`)

| Pantalla | Prototipo | App | Otras |
|---|---|---|---|
| Salidas y cupos | `salidas-{360,768,1280}-proto.png` | `salidas-{360,768,1280}-app.png` | `salidas-1280-app-{celda-guardada,conflicto,cupos,lote}.png` |
| Programas | `programas-{360,768,1280}-proto.png` | `programas-{360,768,1280}-app.png` | `programas-dialog-app.png` |
| Editor · marco y 1 Datos | `editor-{360,768,1280}-proto.png` | `editor-{360,768,1280}-app.png` | — |
| Editor · 2 Salidas | `editor-salidas-1280-proto.png` | `editor-salidas-1280-app.png` | `editor-salidas-1280-app-{marketing,reservas}.png` |
| Editor · 3 Medios | `editor-medios-1280-proto.png` | `editor-medios-1280-app.png` | — |
| Editor · 4 Incluye | `editor-incluye-1280-proto.png` | `editor-incluye-{1280,360}-app.png` | `editor-incluye-1280-app-marketing.png` |
| Editor · 5 Itinerario | `editor-itinerario-1280-proto.png` | `editor-itinerario-1280-app.png` | `editor-itinerario-dialog-1280-app.png`, `editor-itinerario-1280-app-marketing.png` |
| Editor · 6 Tablas | `editor-tablas-1280-proto.png` | `editor-tablas-{1280,360}-app.png` | `editor-tablas-1280-app-marketing.png` |
| Editor · 7 Opcionales | `editor-opcionales-1280-proto.png` | `editor-opcionales-1280-app.png` | `editor-opcionales-1280-app-marketing.png` |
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
| Editor 2 | Desde el menú lateral, Enter y Atrás (T6a). | OK, según el script de T6a. T6a no dejó el resultado escrito y aquí se volvió a comprobar en las secciones 4–9. |

## axe

| Pantalla | 1280 | 360 |
|---|---|---|
| Salidas y cupos (`/admin`) | `color-contrast` en 2 nodos: contador de la pestaña activa, blanco sobre `#336dfd`, 4,42:1 (S-01) | Igual |
| Programas | 0 | 0 |
| Editor 1 · Datos | 0 | 0 |
| Editor 2 · Salidas | 0 | 0 |
| Editor 3 · Medios | 0 | 0 |
| Editor 4 · Incluye | 0 | 0 |
| Editor 5 · Itinerario (más el diálogo abierto) | 0 · diálogo 0 | — |
| Editor 6 · Tablas | 0 | 0 |
| Editor 7 · Opcionales (más el diálogo abierto) | `color-contrast` en 2 nodos y `role-img-alt` en 2 nodos (E-02) · diálogo 0 | — |
| Editor 7 · Marketing | `color-contrast` en 2 nodos, «por persona» (E-02) | — |
| Editor 8 y 9 | 0 | — |
| Banners | Sin `main`: `landmark-one-main`, `landmark-no-duplicate-banner`, `landmark-unique` y `region` (G-01) | Igual |
| Promociones | Igual que Banners (G-01) | Igual |
| Catálogos | `landmark-one-main` y `region` (G-01) | Igual |
| Automatizaciones | `landmark-one-main`, `landmark-no-duplicate-banner` y `landmark-unique` (G-01) | Igual |

## Hallazgos

| ID | Pantalla | Sev. | Hallazgo | Estado |
|---|---|---|---|---|
| E-01 | Editor 4 | **P1** | Las listas «El viaje incluye» y «No incluye» quedan en 2 columnas de ~130 px dentro de una columna que ya comparte espacio con «Recurso visual» (`block-4.tsx:142-144`). Cada elemento se edita en un campo de unos 36 px y solo se leen 2–3 letras («Bo», «10», «Tra»). El campo para añadir mide 35 px. Ocurre a 1280 y a 360 px. En solo lectura el texto sí se lee completo. Incumple R1 y UX1. | Abierto |
| E-02 | Editor 7 | **P1** | En «Tours del catálogo vinculados», la línea de ciudad y precio usa `text-mt-muted` sobre `mt-canvas` con 4,47:1 (`block-7.tsx:163`). Lo mismo ocurre con «por persona» en solo lectura (`:34`). La miniatura usa `SafeImage alt=""` como marcador `role="img"` con `aria-label` vacío (`block-7.tsx:161`). Incumple R9 (axe con hallazgos). | Abierto |
| S-01 | Salidas y cupos | **P1** | El contador de la pestaña activa usa `bg-white/20 text-white` sobre el azul de la pestaña, con 4,42:1 (`_inicio/controles.tsx:99`). Catálogos por tipo usa el mismo patrón (`catalogos/[tipo]/page.tsx:63`). Incumple R9. | Abierto |
| G-01 | Banners, Promociones, Catálogos y Automatizaciones | P2 | Las páginas no tienen `<main>`. axe marca `landmark-one-main`, `region` y una cabecera fija duplicada como `banner`. Programas, Salidas y el editor sí tienen `main`. | Abierto (issue de ajustes) |
| G-02 | Salidas y cupos, Editor 2 y Editor 6 | P2 | La página desborda en horizontal porque la rejilla no queda contenida en su marco. En `/admin` desborda 41 px a 1280 (el `thead` llega a 1847 px) y 771 px a 360. En el editor desborda 374 px en la sección 2 y 239 px en la sección 6, ambos a 360 px. El prototipo también desborda en Salidas a 360 (450 px). La página sigue siendo usable con desplazamiento. | Abierto |
| G-03 | Salidas y Programas | P2 | Los títulos de programa enlazados miden 20–21 px de alto (R9 pide objetivos de 44 px). Hay alternativas de 44 px: «Editar» y «Editar ficha». | Abierto |
| E-03 | Editor 4 | P2 | El control segmentado de «Recurso visual» (Video, Red social, Imagen, Ocultar) se parte en 2 filas a 1280 y a 360 px. | Abierto |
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

Recuento abierto: **P0 0 · P1 3 · P2 4 · P3 7**. Hay 1 P2 corregido. No se cuentan las excepciones de la spec ni los puntos resueltos.

## No verificado

- Medios de R2 en QA: imágenes de tours, programas, banners y del selector (`media-picker`). Solo se vieron los marcadores. La comparación visual queda pendiente para la preview de `develop`.
- Ciclos de guardado en vivo en el editor 4–9 (Guardar cambios, publicar, retirar, eliminar y clonar), y «Crear opcional reutilizable» con subida a R2. Se vieron por tests de página y de acción, no en navegador. En Salidas sí se verificaron en vivo la edición en celda y el conflicto (T3).
- axe dentro de los diálogos abiertos de Salidas (cupo, retiro, lote y alta rápida), Programas, Banners, Promociones y Catálogos. El kit T2 tiene tests de los diálogos. Esta QA solo pasó axe en «Pegado inteligente» y «Crear opcional», con 0 hallazgos cada uno.
- Capturas por rol de Producto, Reservas y Ventas en las secciones 4–9. Se verificó con los tests SSR de los 5 roles y visualmente con Marketing.
- Capturas a 768 de las secciones 4–9 y a 360 de las secciones 5, 7 y 9.

## Veredicto

**CAMBIOS REQUERIDOS**: hay 3 P1 abiertos (E-01, E-02, S-01). Esta tarea no los corrige porque su alcance es de solo QA. El arreglo y la repetición de axe y de las capturas de las secciones 4 y 7 corresponden a una tarea siguiente.
