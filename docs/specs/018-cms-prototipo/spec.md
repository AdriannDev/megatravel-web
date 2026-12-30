# Spec 018 · CMS como el prototipo

Estado: **aprobada** por el responsable (2026-12-12)
Diseño de origen: `docs/superpowers/specs/2026-12-11-prototipo-fidelidad-y-operaciones-design.md` (§2 regla de prioridad, §4 roles, §9 fase 3).
Referencia: `prototipos-mega-web` @ `7ab149e` — `cms-prototipo/src/` (vistas, componentes, `theme.css`, `excel-grid.css`), montado por `operaciones-next/app/admin/`.
Anexo con archivo y línea de cada diferencia: `brechas.md`. UX: `ux.md`. Plan: `docs/superpowers/plans/2026-12-12-018-cms-prototipo.md`.
Depende de: specs 014, 015, 016 y 017. Sin dependencias npm nuevas ni migraciones.

## 1. Problema y objetivo

El CMS ya usa el marco del prototipo (menú lateral y barra superior, spec 014) y el modelo nuevo (015, 016), pero sus pantallas conservan el aspecto de las specs 005 y 009. Al terminar esta spec, Salidas y cupos, Programas, el editor de programa, Banners, Promociones, Catálogos y Automatizaciones se ven y se comportan como el prototipo, con permisos por rol comprobados en el servidor.

Excepciones aprobadas al prototipo: solo USD; origen y aerolínea del programa; el cupo cambia siempre como movimiento de Operaciones con motivo; sin «Confirmar cupos»; eliminar es solo del Administrador; el código MTPE no se edita tras crear; retirar pide motivo; accesibilidad AA, foco visible y objetivos de 44 px (corrige al prototipo, `brechas.md` §4 C14).

## 2. Pantallas

| Pantalla | Qué cambia (detalle en `brechas.md` §1) |
|---|---|
| Salidas y cupos (`/admin`) | 4 tarjetas KPI (la 4.ª «Agotadas», D1), pestañas con contador, filtros (destino, mes, estado), tabla «estilo Excel» con columnas congeladas y edición en celda (precio, anterior, cupo con motivo, promoción, estado), vista agrupada, barra flotante de lote (asignar cupos con motivo, promoción, publicar, retirar, eliminar), alta rápida por fechas con valores por fila, exportar CSV en el cliente. Chips «Agotada · oculta en la web» y «Cerrada en Operaciones». |
| Programas (`/admin/programas`) | Tarjetas con imagen, días y noches, países con bandera, promociones de tarjeta, estado y barra de completitud de 3 niveles; búsqueda (MTPE, título, zona, ciudades), filtros y pastilla «Retirados»; Nuevo y Clonar con el código MTPE. |
| Editor (`/admin/programas/[id]`) | Cabecera con estado y completitud, menú de 9 secciones en 3 grupos, pestaña por `?seccion=`. Sección 2 (salidas) con la tabla Excel, más las columnas «Condición», «Prioridad» y «Días ret.» (D3). Secciones 3 y 8 (medios) quedan como marcador con enlace hasta la 010 (D2). |
| Banners | Tarjetas por ubicación (portada, rompetráfico, fin de catálogo, contador, popup), panel lateral de edición, orden con flechas, interruptor Publicado/Oculto, contador en hora de Lima, **selector de imágenes** (D2). |
| Promociones | Lista con nombre interno, etiqueta, estilo, fechas opcionales y número de salidas vinculadas; formulario en diálogo. |
| Catálogos | 6 pestañas con contador (zonas, destinos, países con ciudades, aerolíneas con logo y fondo, navieras, tours) y Configuración (sin «vigencia de cupos»). Tours con **selector de imágenes** (D2). |
| Automatizaciones | Mismo contenido con el nuevo aspecto. |
| Barra superior | Se quitan la búsqueda y «Nuevo programa» (014 D1); la búsqueda vive en Programas. |

## 3. Backend (sin migraciones)

| ID | Cambio |
|---|---|
| B1 | Tablero: destino, días y noches, estado de Operaciones, «Últimos cupos» por umbral o forzado, contador por pestaña, agotadas visibles con su pestaña e indicador (D1). |
| B2 | Alta rápida con valores por fecha (`precio`, `anterior`, `cupo`, `promoción`, `condición`, `prioridad`, `días de retiro`), compatible con las llamadas actuales; todo o nada; con promoción exige `promotions.assign`. |
| B3 | Lista de programas con días y noches, países `{name, iso2}`, imagen de tarjeta y promociones de tarjeta. |
| B4 | Completitud por sección `complete | partial | empty` y porcentaje (umbrales del prototipo); 3 y 8 en `empty` hasta la 010. |
| B5 | Promociones con número de salidas vinculadas. |
| B6 | Fin del contador de banners en hora de `settings.timezone`. |
| B7 | Selector de imágenes: listado paginado de medios existentes por carpeta y subida, reutilizando `src/lib/media` (sin pantalla Biblioteca). |

## 4. Requisitos

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| R1 | Las pantallas de §2 **deberán** seguir al prototipo en estructura, componentes, textos e interacciones, salvo las excepciones de §1. | Capturas lado a lado a 1280 y 1440 px en `qa/` (D5); `qa.md` sin P0 ni P1. |
| R2 | Cada control **deberá** mostrarse u ocultarse según el rol (matriz `brechas.md` §5) y cada acción comprobarse en el servidor. | Tests de página por los 5 roles; test de guardas existente en verde. |
| R3 | Editar el cupo (celda, lote, editor) **deberá** pedir motivo y registrarse como movimiento de Operaciones (`origin = 'cms'`). | Tests de acción: movimiento creado, `quota` recalculado, motivo obligatorio. |
| R4 | Las ediciones en celda y en lote **deberán** enviar la `version` de la fila y mostrar un aviso y refrescar ante `conflict`. | Tests con versión obsoleta. |
| R5 | Las salidas agotadas **deberán** verse con el chip «Agotada · oculta en la web», su pestaña y la tarjeta KPI «Agotadas»; las cerradas en Operaciones con su chip y sin poder publicarse. | Tests de `board` y de la página. |
| R6 | El alta rápida **deberá** aceptar valores distintos por fecha y crear todo o nada. | Tests de `batch` y de la acción. |
| R7 | El selector de imágenes **deberá** listar medios existentes y subir nuevos en Banners y Tours, con los tipos y límites de `src/lib/media`. | Tests del selector y de las acciones. |
| R8 | Las tarjetas de programa y la cabecera del editor **deberán** mostrar la completitud de 3 niveles. | Tests de `completeness`. |
| R9 | Accesibilidad: celdas editables como botones reales, etiquetas, objetivos ≥ 44 px, texto ≥ 12 px con contraste AA, estado con icono o texto además del color, tabla desplazable enfocable. | axe sin hallazgos y prueba de teclado en `qa.md`. |
| R10 | Al final, `--color-cms-*` **deberá** desaparecer de `globals.css` sin que ningún archivo lo use. | `grep -rn "color-cms-\|cms-" src/app` sin usos de esos tokens. |

## 5. No debe cambiar

- La web pública, el API público y Operaciones.
- El modelo de datos (sin migraciones).
- La matriz de permisos de las specs 014 y 016.

## 6. Decisiones

- **D1 · Agotadas** (responsable, 2026-12-12): visibles en el CMS con el chip «Agotada · oculta en la web», pestaña propia y 4.ª tarjeta KPI «Agotadas» en el lugar de «Cupos por revisar».
- **D2 · Imágenes** (responsable, 2026-12-12): selector mínimo (medios existentes y subida) solo en Banners y Tours; las secciones de fotos del editor quedan como marcador hasta la spec 010.
- **D3 · Campos por salida** (responsable, 2026-12-12): condición de precio, prioridad y días de retiro se editan en la tabla de salidas del editor y en el alta rápida; «Salidas y cupos» queda como el prototipo.
- **D5 · Solo escritorio** (responsable, 2026-12-13): el CMS es de uso interno y 100 % en escritorio. La aceptación visual y de UX se mide a 1280 px (mínimo) y 1440 px, sin desbordamiento horizontal de la página a esos anchos. 360 y 768 px dejan de ser criterio: sus capturas en `qa/` quedan como referencia y sus hallazgos no bloquean.
- **D4** · Rutinarias: rutas reales y `?seccion=` en el editor; exportar CSV en el cliente (importar llega con la 011); filtro por destino en lugar de zona; pastilla «Retirados» en Programas; bandera calculada desde el ISO; Configuración y Automatizaciones siguen en su sitio hasta la 008; las promociones conservan «Estilo».
