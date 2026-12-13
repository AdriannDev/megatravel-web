# Spec 018 · Análisis de brechas: CMS actual frente al prototipo

> Anexo de la spec 018. Las preguntas del §7 quedan resueltas en `spec.md` §6 y el reparto del §6 en el plan; donde este informe difiera, mandan la spec y el plan.

Fecha: 2026-12-12 · Rama: `feat/018-cms-prototipo` (base `c60b890`) · Prototipo: `prototipos-mega-web` @ `7ab149e`.
Abreviaturas: **P/** = `prototipos-mega-web/cms-prototipo/src/` · **A/** = `megatravel-web-final/src/app/admin/` · **L/** = `megatravel-web-final/src/lib/`.
Fuera de alcance (solo se señala dónde aparece): Operaciones (019), Biblioteca y Mega Blog (010), Administración (008), Documentos (006), importar Word/CSV (011).

---

## 0. Resumen

- **Se puede montar casi todo sobre el backend actual.** Después de 015–017 el dominio cubre salidas, cupo como movimiento, lotes, promociones, banners, catálogos, clonado y borrado en dos pasos. Las brechas de backend son **6 y pequeñas** (§1.9) y no requieren migraciones.
- **El grueso del trabajo es visual y de interacción:** tabla «estilo Excel» con edición en celda, barra flotante de lote, tarjetas de programas, editor por pestañas con 3 grupos y estado de 3 niveles, cajón lateral de banners, catálogos en pestañas con contador.
- **Dependencias npm:** el CMS del prototipo solo usa `lucide-react` (ya cubierto por ADR-007) y fuentes `@fontsource` (sustituidas por `next/font`). No hacen falta ADR nuevos.
- **Conflictos principales** (§4): «Cupos por revisar» y «Confirmar cupos» (se quitan), el cupo como movimiento con motivo, el origen por salida (se quita), PEN (se quita), la edición del código MTPE, el paso a «Borrador», el retiro sin motivo y la accesibilidad del prototipo (contraste, celdas que se pulsan sin ser botones, objetivos táctiles).
- **3 preguntas para el responsable** (§7): salidas agotadas, alcance del selector de medios y bloques 3/8, y dónde editar prioridad, condición de precio y días de retiro.

---

## 1. Inventario de pantallas

Montaje del prototipo: `operaciones-next/app/admin/page.tsx:7-17` y `admin-client.tsx:46-61` montan la SPA (`P/App.tsx:20-54`) con `?programa=`, `?seccion=programas|salidas` y `?accion=nuevo`. **Hoy** se usan rutas reales (`/admin`, `/admin/programas`, `/admin/programas/[id]`, `/admin/banners`, `/admin/promociones`, `/admin/catalogos/[tipo]`), y se mantienen. La pestaña del editor pasa a `?seccion=<clave>` (decisión rutinaria; hoy se usa `#bloque-2`).

### 1.1 Salidas y cupos (Inicio)

| | Prototipo | Actual |
|---|---|---|
| Archivo | `P/components/dashboard/DashboardSalidasView.tsx:40-1344` (+ `GroupRows` 1346-1405) | `A/page.tsx:14-94`, `A/_inicio/controles.tsx:19-145`, `salidas.tsx:26-146`, `edicion.tsx:23-237` (InlineEdit), `alta.tsx:16-93` (QuickAdd), `alta.tsx:95-112` (Duplicar), `lote.tsx:11-124` (BatchDialog) |
| Datos | `L/content/board.ts:15-33` (`BoardRow`), `:86-109` (`listDepartures`), `:112-116` (`indicators`) | — |

**Diferencias visibles**
- **Cabecera** (`:526-557`): antetítulo «Panel Operativo · Bloqueos Aéreos», h1 «Salidas y cupos», descripción y botones «Importar / Exportar CSV» (secundario) y «Añadir salida rápida» (naranja). Hoy: h1 «Inicio» sin descripción, y QuickAdd dentro del panel.
- **4 tarjetas KPI que se pueden pulsar** (`:560-669`): «Programas (MTPE)» (enlace a Programas, con «N publicados»), «Salidas publicadas» («N borrador(es) · N retirada(s)»), «Próximas a retirarse» (naranja, «en ≤ 7 días») y «Cupos por revisar» (**se quita**, §4). Hoy hay 3 tarjetas sin iconos ni subtítulos (`controles.tsx:39-51`).
- **Pestañas con contador en pastilla** (`:676-708`): Publicadas, Próximas, Cupos por revisar (se quita), Borradores, Retiradas y Todas. Hoy son pestañas sin contador.
- **Conmutador segmentado** «Vista plana (Excel)» / «Agrupada por MTPE» con iconos (`:712-733`). Hoy son 2 botones en el formulario de filtros.
- **Fila de filtros** sobre `bg-mt-canvas` (`:737-807`): búsqueda con icono que **filtra al escribir**, Destino, Promoción y Mes, «Limpiar filtros» que solo aparece si hay alguno activo, y la ayuda «Edición inline activa…». Hoy hay un botón «Buscar» explícito y el filtro es por **zona**, no por **destino**.
- **Tabla Excel** (`:810-871`, `P/excel-grid.css`): 12 columnas (casilla, MTPE como chip azul, Programa + destino + «12D / 11N», Salida + «Reg.» con la fecha de regreso, Precio ✎, Anterior ✎, Cupos ✎, Últ. cupos con interruptor de llama, Promoción con un `select` en la celda, Retiro auto. con la fecha y una insignia «Nd»/«Hoy», Estado con un `select` de color, y Acciones con iconos Editar y Duplicar +14 d). Encabezado fijo con separadores verticales y desplazamiento horizontal en `role=region`. **Hoy** la tabla es apilada en móvil y de 10 columnas en `xl`, con botones «Editar …» de texto. Incluye además Condición de precio, Prioridad y Días de retiro, que no están en el prototipo (Pregunta 3).
- **Agrupada** (`GroupRows`): fila de grupo azul suave con chevrón para plegar, chip MTPE, nombre, destino, «N salidas · desde $X» y «Editar ficha completa →». Hoy es un `<details>` sencillo.
- **Barra de lote flotante** (`:875-933`): oscura, fija abajo y centrada, con contador naranja y las acciones Asignar cupos, Confirmar cupos (**se quita**), Aplicar promoción, Retirar, Eliminar y ✕. Hoy es una barra en línea con botones de texto, más «Quitar promoción» como acción aparte; el prototipo lo hace con la opción «Quitar promoción» dentro del `select`.
- **Modales de lote** (`:944-1084`), cabecera con ✕:
  - Cupos: «Nueva cantidad de cupos (N salidas)» y la casilla «Activar también etiqueta Últimos cupos».
  - Promoción: `select` «nombre (etiqueta)» con la opción «Quitar promoción».
  - Retiro: los motivos fijos.

  El actual añade el **motivo del cambio de cupo** (obligatorio, 016) y la vista previa en cascada al eliminar: se conservan.
- **Alta rápida** (`:1087-1253`), modal ancho:
  - Programa (`select` «MTPE · nombre») y Origen base (**se quita**).
  - **Una fila por fecha** con fecha, precio USD, anterior, cupos y promoción, «+ Añadir otra fecha» y «Retirar con anticipación (días)».
  - Botones «Guardar borrador» y «Publicar N salida(s)».

  Hoy el MTPE se escribe con búsqueda, y precio, anterior, cupo, condición, prioridad y días son **comunes a todas las fechas** (`alta.tsx:66-84`).
- **CSV** (`:1256-1341`): importar (simulado, **011**) y «Exportar vista actual (.csv)» (`:214-239`, en cliente). Hoy no existe.
- **Vacío**: «No hay salidas que coincidan con esta vista y filtros.» Hoy: «No hay salidas en esta vista».
- **Mensajes**: el prototipo usa toasts (`CMSContext.tsx:357, 377, 388, 404, 426`); hoy son textos `role=status` en línea.
- **Salidas agotadas**: el prototipo **las saca de la tabla y de los contadores** (`:102-107`). Hoy se muestran como «0 · oculta en la web» (Pregunta 1).

**Interacciones:** clic en la celda abre un input y se confirma con Enter o al salir del campo; Escape cancela. El estado y la promoción cambian al momento. Duplicar crea una salida en borrador a +14 días. Hoy se abre un mini formulario con «Guardar» y «Cancelar», y el estado pide motivo.

**Datos y acciones disponibles:** `updateDeparture`, `updateQuota` (movimiento `origin=cms`, `A/programas/actions.ts:99`), `assignPromotionAction`, `setDepartureStateAction`, `retireDeparturesAction`, `updateQuotasAction`, `createDeparturesAction`, `preview/deleteDeparturesAction` (`A/salidas/actions.ts:27-91`) y `L/content/batch.ts:37-153`.
**Faltan (backend):** B1 (destino, días y noches, estado operativo, «últimos cupos» automático y contadores por pestaña en `BoardRow`/`indicators`) y B2 (alta rápida con valores por fila). Exportar CSV se hace en cliente.

### 1.2 Programas (lista en tarjetas)

| | Prototipo | Actual |
|---|---|---|
| Archivo | `P/components/programs/ProgramsListView.tsx:19-288` | `A/programas/page.tsx:15-77`, `_programas/new.tsx` (alta y clonar), `_programas/delete.tsx` |
| Datos | — | `L/content/editor.ts:71-121` (`listPrograms`), `:131` (`searchPrograms`), `L/content/completeness.ts:25-39` |

**Diferencias**
- **Cabecera**: antetítulo «Catálogo Maestro por Código Único», h1 «Programas (MTPE)», descripción, «Importar desde Word (.docx)» (**011**: no se muestra) y «Nuevo Programa». Hoy «Nuevo programa» está **también en la barra superior** (014 D1) y la búsqueda global también; el prototipo los pone aquí.
- **Barra de filtros**: búsqueda «Buscar por MTPE, nombre o ciudad...» que filtra al escribir, y segmentado «Todos (N) / Borradores / Publicados». Falta «Retirados»: se añade como 4.ª opción (decisión rutinaria). Hoy la búsqueda es un formulario con botón.
- **Tarjeta horizontal** (`:139-275`):
  - Miniatura de 176 px con chips «MTPE» y «12D / 11N».
  - Título que enlaza, y pastilla de estado.
  - Países con bandera y «· N ciudades».
  - Promociones destacadas de la tarjeta.
  - «N salidas activas» y «Desde $X».
  - **Barra de completitud** «X/9 secciones completas · %».
  - Pie con «Editar ficha» (primario), «Word» (**011**), «Clonar» y «Eliminar».

  Hoy la tarjeta solo tiene texto.
- **Vacío**: «No hay programas que coincidan con la búsqueda y el estado elegido.»

**Interacciones:** «Nuevo Programa» y «Clonar» crean el programa directamente con un código automático (`CMSContext.tsx:200-301`). **Hoy** se abre un diálogo con MTPE, título, días y noches, y clonar pide el MTPE nuevo (`A/programas/actions.ts:65`). Se mantiene el diálogo (§4).

**Faltan (backend, B3):** días y noches, países con `iso2` (la bandera sale de `iso2`, como en `components/programs/program-detail.tsx:65`), imagen de tarjeta (ya existe `getProgramCardImages`, `L/media/program-media.ts:90`) y promociones de tarjeta (id, etiqueta y color) en `ProgramListItem`. **B4**: completitud en 3 niveles con porcentaje.

### 1.3 Editor de programa (9 secciones)

| | Prototipo | Actual |
|---|---|---|
| Marco | `P/components/programs/ProgramEditorView.tsx:292-444` (cabecera fija y menú agrupado), `:43-59` (grupos), `:177-205` (guardar) | `A/programas/[id]/page.tsx:21-77`, `_editor/editor.tsx:19-20` (títulos), `:58-101` (`saveEditor`), `:103-269` |
| Secciones 5–9 | `P/components/programs/ProgramEditorRichSections.tsx:43-1043` | `_editor/block-4.tsx` … `block-9.tsx`, `general.tsx`, `departures.tsx` |

**Marco**
- **Cabecera fija** (`top-16`): volver, chip MTPE, h1, pastilla de estado, barra de progreso «X/9 secciones completas» y «Cambios sin guardar». A la derecha: «Ver ficha pública» (solo si está publicado), «Importar Word» (**011**), «Clonar», «Eliminar programa», «Guardar borrador» (solo en borrador) y «Publicar programa» o «Guardar cambios». Hoy hay una cabecera de texto con los mismos botones guardar, publicar, clonar y eliminar, sin «Ver ficha pública».
- **Navegación**: menú lateral de 3 columnas en `lg` con **3 grupos** (Datos comerciales: 1, 2 y 6 · Contenido del viaje: 3, 4, 5 y 7 · Contenido complementario: 8 y 9), icono por sección y estado **completa / parcial / pendiente** (✓, punto naranja, círculo). En móvil es un `select` con `optgroup`. **Se ve una sola sección a la vez.** Hoy los 9 bloques están apilados con un índice de anclas «Listo/Incompleto».
- **Guardado**: un solo borrador del programa. El actual ya guarda en secuencia los grupos modificados con `version` (`editor.tsx:58-101`), así que la UX equivale y solo cambia el aspecto.

**Secciones**

| # | Prototipo | Actual | Brecha |
|---|---|---|---|
| 1 Datos, ruta y vuelo | `:449-818`: nombre, **MTPE editable**, destino, días, noches, categoría («Automática · …»), naviera, zonas (casillas), países (fichas con bandera), ciudades (fichas + Enter + «Sugeridas» de las ciudades de los países), vuelo y aerolíneas (catálogo visual con logo), etiqueta de vuelo, ruta aérea, **«Tarjeta de la portada»** (imagen de la Biblioteca, **010**, y promociones destacadas), enlaces Reservar y Ver descriptivo, distintivo destacado | `general.tsx` (campos equivalentes, ciudades como texto, origen del programa) | Aspecto: fichas y sugerencias de ciudades (las ciudades ya están en `countries.cities`). El MTPE es de solo lectura (§4). Imagen de tarjeta: **010** (marcador). Origen: se queda en el programa (excepción). |
| 2 Salidas y cupos | `:819-1042`: alta rápida en línea (fecha, origen, precio, anterior, cupos, promoción y días) y tabla Excel editable (fecha y regreso, origen, precio, cupos, últ. cupos, retiro, estado y quitar) | `departures.tsx:10-39` (lista de tarjetas con InlineEdit + QuickAdd) | Tabla Excel. Sin origen. Quitar solo para el Administrador. Prioridad, condición y días: Pregunta 3. |
| 3 Galería, video y archivos | `ProgramEditorView.tsx:1043-1239`: imagen principal y galería (Biblioteca), **URL y texto del reel**, recursos Word/PDF/redes (auto, subir o enlace) | Marcador «Llega con la Biblioteca Visual» (`editor.tsx:260-261`). El reel está en `general.tsx:15` | Imágenes: **010**. Recursos: **006**. **El reel pasa a esta sección** (no necesita backend). |
| 4 Incluye y no incluye | `:1240-1398`: dos listas con contador, pegar varias líneas y sugerencias, y el recurso vertical `InclusionsMediaField` (imagen, video o red) | `block-4.tsx` (listas, requisitos, recurso visual `embedUrl` y **condiciones**) | Las **condiciones pasan a la 9**. Recurso de tipo imagen: **010**; video y red ya existen. |
| 5 Itinerario | `RichSections:133-360`: tarjetas por día que se reordenan, modal «Pegado inteligente» y **fotos del itinerario** (Biblioteca) | `block-5.tsx` (pegar y dividir, días) | Aspecto y modal. Fotos: **010**. |
| 6 Hoteles, tarifas y suplementos | `:374-670`: tablas con «Pegar desde Excel», «Fila» y notas «Ten en cuenta» con **«Restaurar plantilla global»** | `block-6.tsx` (equivalente, sin restaurar) | Restaurar: la página debe pasar las notas por defecto de `getContentSettings()` (`L/content/settings.ts:13`). No hace falta backend nuevo. |
| 7 Tours opcionales | `:695-830`: buscador del catálogo, tarjetas con imagen, «Crear opcional reutilizable» (título, ciudad, precio, descripción e imagen) y «Guardar y vincular» | `block-7.tsx` (compartidos y propios) | Crear desde el editor = `upsertCatalogItem("tour")` + `linkOptionalTour` (`L/content/blocks.ts:145`): existe. Imagen: selector **010**. Solo USD. |
| 8 Experiencias de pasajeros | `:835-910`: fotos de la Biblioteca (Pasajeros) | Marcador (`block-8.tsx`) | **010**. |
| 9 Relacionados y condiciones | `:925-1043`: Automático por destino / Selección manual (MTPE), subtítulo, **condiciones** («Usar plantilla global de Megatravel») y **aviso legal** | `block-9.tsx` (relacionados). Condiciones en `block-4.tsx`, y «usar globales» y aviso legal en `general.tsx` | Reubicar. El modo se deduce de que haya filas en `program_related` (sin backend). Comprobar que el automático es **por destino** (el comentario de `program_related` dice «por zona»). |

**Faltan (backend):** B4 (completitud en 3 niveles). El resto ya está en el dominio. Hay un backend de medios por programa (`saveProgramMediaAction`, `A/medios/actions.ts:48`; ranuras `hero`, `card`, `gallery`, `visual`, `itinerary` y `passenger`), pero su interfaz es de la **010** (Pregunta 2).

### 1.4 Banners y popups

| | Prototipo | Actual |
|---|---|---|
| Archivo | `P/components/secondary/BannersView.tsx:17-396` | `A/banners/page.tsx`, `_banners/banners-manager.tsx`, `_banners/banner-form.tsx` |
| Datos | — | `L/media/banners.ts:129-187` (crear, actualizar, estado y orden), `:238` (`listBannersForAdmin`, con URL del medio), `:241` (opciones de medio con URL) |

**Diferencias**
- Cabecera con antetítulo «bloqueosmegatravel.pe», h1 «Banners y popups de portada», descripción y «Nuevo Banner».
- **Píldoras de ubicación** (Todos, Banner hero, Banner de catálogo, Banner con contador, Rompetráfico y Popup), con ayuda para las ubicaciones de catálogo.
- **Tarjetas en 2 columnas** (consulta de contenedor) con miniatura, ubicación, «Contador activo», nombre, «Orden #n», desde y hasta, interruptor **Publicado/Oculto** y Editar / Eliminar.
- **Cajón lateral derecho** «Configurar Banner» (`:165-380`) con nombre, ubicación, **orden numérico**, contador («hora de Lima»), formato de popup, título, mensaje, imagen y móvil «Elegir de Biblioteca» (**010**), enlace HTTPS, vigencia y «Mostrar en la ubicación seleccionada».
- Vacío: «Aún no hay banners en esta ubicación.»

Hoy hay secciones por ubicación, una lista de texto, un `select` de 3 estados, subir/bajar y un formulario en línea con `select` de medios y subida de archivos.

**Brechas:**
- El estado de 3 valores se muestra como un interruptor de 2: publicado ↔ retirado, y borrador y retirado se ven como «Oculto» (decisión rutinaria).
- El orden numérico se guarda con `reorderBanners` y `updateBanner`.
- El contador en hora de Lima es el backend **B6**: hoy la etiqueta dice «(UTC)», en `banner-form.tsx:140`.
- La miniatura sale de `media.url`, que ya está disponible.
- Selector de imagen: Pregunta 2.

### 1.5 Promociones

| | Prototipo | Actual |
|---|---|---|
| Archivo | `P/components/secondary/PromotionsView.tsx:18-183` | `A/promociones/page.tsx`, `_promociones/editor.tsx` |
| Datos | — | `L/content/promotions.ts:43` (`upsertPromotion`), `:53` (`listPromotions`) |

**Diferencias**
- Cabecera con antetítulo «Campañas Comerciales» y descripción.
- **Formulario fijo arriba** («Nueva promoción» o «Editar promoción») en una fila: nombre interno, etiqueta pública (**en mayúsculas**), desde, hasta, **selector de color** y Crear o Guardar. Ayuda: «Las fechas son opcionales…». Error en línea y «Cancelar edición».
- **Tarjetas en 2 columnas** con chip de color e icono Tag, nombre, fechas («Desde…», «Hasta…» o «Sin vigencia definida») y **«N salidas vinculadas»**, más los iconos Editar y Eliminar.

Hoy el formulario es un diálogo, el color se escribe como texto `#RRGGBB` y existe además **Estilo** (estándar, flash sale o cinta), que se conserva (§4).

**Falta (backend):** **B5**, el contador de salidas vinculadas en `listPromotions`.

### 1.6 Catálogos maestros

| | Prototipo | Actual |
|---|---|---|
| Archivo | `P/components/secondary/CatalogsView.tsx:15-430` (pestañas `:119-126`) | `A/catalogos/[tipo]/page.tsx:12-67` (10 rutas), `_catalogos/editor.tsx:134-275`, `_catalogos/settings.tsx` |
| Datos | — | `L/content/catalogs.ts:35-45` (KINDS), `:76`, `:108` |

**Diferencias:** antetítulo «Datos Reutilizables del CMS», h1 «Catálogos Maestros» y descripción. **6 pestañas con icono y contador**: Países y Ciudades, Aerolíneas, Tours Opcionales, Destinos y Zonas (2 listas lado a lado), Orígenes y Navieras. Cada una tiene un formulario en línea arriba y una lista o tarjetas. Ciudades: fichas por país con añadir y quitar (`CityCatalog :456`). Listas simples con fichas «nombre ×» (`SimpleCatalogList :475`). Tours: tarjetas con imagen y buscador. Borrado con `ConfirmDeleteDialog`.

| Catálogo | Prototipo | Actual | Brecha |
|---|---|---|---|
| Países y ciudades | Bandera **emoji** editable, nombre, ISO y ciudades en fichas | nombre, ISO, ciudades en `textarea` y `flagKey` (imagen, sin interfaz) | Emoji calculado del ISO (sin campo). Imagen de bandera: **010**. Ciudades en fichas guardadas con `cities` (existe). |
| Aerolíneas | nombre, IATA, color de marca, logo y fondo | nombre, IATA, color, fondo y `logoKey` | Logo: **010**. Aspecto. |
| Tours opcionales | título, ciudad, precio, **moneda USD/PEN**, descripción e imagen | nombre, cuerpo, importe, ciudad e imagen (`select`) | Solo USD. Imagen: Pregunta 2. |
| Destinos y zonas | 2 listas en una pestaña | 2 rutas | Unir en una sola vista con dos listas (las rutas pueden seguir). |
| Orígenes / Navieras | lista simple | lista | Aspecto. |
| Categorías de hotel, Categorías | **no están** | rutas propias | Se mantienen como pestañas extra (las usan la web y el editor). |
| Configuración | Está en **Administración** (`AdminSettingsView.tsx:33-136`, **008**): enlace de contacto, vigencia de cupos (**se quita**), plantillas y aviso legal | ruta `configuracion` dentro de Catálogos | Se reestiliza aquí hasta la **008**. Sin «Vigencia de cupos». |

**Backend:** no falta nada.

### 1.7 Automatizaciones

No existe en el prototipo (014 D2). Se reestiliza con el kit (`A/automatizaciones/page.tsx`) y se mantiene hasta la **008**.

### 1.8 Marcadores de lo que queda fuera

| Elemento del prototipo | Dónde aparece | En la 018 |
|---|---|---|
| Importar Word | `ProgramsListView.tsx:69-84, 251-259`, `ProgramEditorView.tsx:351-358`, `WordImportModal.tsx` | No se muestra (**011**) |
| Importar CSV | `DashboardSalidasView.tsx:1256-1341` | Solo «Exportar CSV» (**011** añade importar) |
| Biblioteca y selector de medios | `MediaPickerModal.tsx`: editor 1 (tarjeta), 3, 4 (imagen), 5 (fotos), 7 y 8, Banners y Tours | Pregunta 2 |
| Documentos Word/PDF/redes | Editor 3 «Recursos descargables del Hero» | Marcador (**006**) |
| Mega Blog | `MegaBlogView.tsx` | Fuera (**010**) |
| Administración (usuarios, historial, correos) | `AdminSettingsView.tsx` | Fuera (**008**; correos: 012) |
| Operaciones y campana | `Sidebar.tsx:183`, `admin-client.tsx:47` (avisos) | Fuera (**019**) |

### 1.9 Brechas de backend (para el worker de Codex)

| ID | Módulo | Cambio | Para |
|---|---|---|---|
| B1 | `L/content/board.ts` | `BoardRow.program` + `destination {id, name}`, `days`, `nights`; filtro `destinationId` (como en el prototipo; se puede conservar `zoneId`); `opState` de `departure_operations` (para mostrar «Cerrada en Operaciones» y desactivar Publicar); `showsLastSeats` (`L/operations/rules.ts:98`, umbral de Operaciones); `indicators()` con un contador por pestaña y `publishedPrograms`; tratamiento de agotadas según la Pregunta 1 | Salidas y editor |
| B2 | `L/content/batch.ts:122-153` + `A/salidas/actions.ts:48` | Alta rápida con **valores por fila**: cada elemento de `dates` puede ser `"YYYY-MM-DD"` o `{date, priceDouble?, pricePrevious?, quota?, promotionId?}` sobre `common` (compatible con los llamadores actuales). Con `promotionId` exige también `promotions.assign`. Todo o nada | Alta rápida |
| B3 | `L/content/editor.ts:71-121` | `ProgramListItem` + `days`, `nights`, `countries [{name, iso2}]`, `cardImage` (`getProgramCardImages`), `cardPromotions [{id, label, color}]` | Tarjetas |
| B4 | `L/content/completeness.ts` | Estado por sección `complete \| partial \| empty` y porcentaje con los umbrales del prototipo (`P/utils/programHelpers.ts:43-86`), conservando `ready` (= completas). Las secciones 3 y 8 quedan en `empty` hasta la 010 | Tarjetas y editor |
| B5 | `L/content/promotions.ts:53` | `linkedDepartures` (recuento de salidas con esa promoción) | Promociones |
| B6 | `L/media/banners.ts:60` | `countdownEndsAt` se recibe y se devuelve en hora local de `settings.timezone` (Lima), no en UTC | Banners |

Ninguna necesita migración. Todas llevan tests de dominio y de acción por rol.

---

## 2. Componentes de interfaz compartidos

| Pieza del prototipo | Usos en el prototipo | Hoy | Propuesta (regla del tercer uso) |
|---|---|---|---|
| Tabla Excel (`excel-grid.css`, `.excel-cell-editable`) | Salidas, editor 2, editor 6 (3 tablas) | No existe (014 la anunciaba) | **CSS compartido** en `globals.css`: `.mt-excel-grid*` y 6 tokens de rejilla. Sin componente |
| Celda editable | Salidas (5 columnas) y editor 2 | `InlineEdit` (`A/_inicio/edicion.tsx:23`), ya usado en 2 sitios | **Reestilizar `InlineEdit`** en su sitio (botón accesible con aspecto de celda y popover de motivo para el cupo) |
| Modal (`fixed inset-0`, cabecera con ✕) | Lote (×3), alta rápida, CSV, pegar itinerario, pegar Excel | `<dialog>` con la clase `modal` (`edicion.tsx:12`) en 6 sitios | **`AdminDialog`** (`<dialog>` nativo: título, ✕, cuerpo y pie) |
| `ConfirmDeleteDialog` (`P/components/ui/ConfirmDeleteDialog.tsx`) | Salidas, programas, editor, banners, promociones y catálogos | 4 implementaciones de vista previa y confirmación con `CascadeCounts` | **`ConfirmDelete`** con el aspecto del prototipo y los 2 pasos actuales (recuento en cascada y token) |
| Toast (`ToastContainer.tsx`) | Todas las pantallas | `role=status` en línea | **`Toaster` + `useToast()`** en `_shell` (`aria-live=polite`, error con `role=alert`). Los errores de formulario siguen en línea |
| Pastilla de estado | Salidas, tarjetas, cabecera del editor, banners y promociones | Texto | **`StatePill`** (Publicado, Borrador, Retirado y Oculto, con icono además del color) |
| Cabecera de página (antetítulo, h1, descripción y acciones) | Las 6 pantallas | h1 suelto | **`PageHeader`** |
| `SafeImage` | Tarjetas, banners y tours | — | **`SafeImage`** (sustituto con texto si falla) |
| Segmentado y pastillas | Salidas (2), programas, banners y pestañas de catálogos | — | **Solo constantes de clase** (la semántica cambia: `tablist`, `aria-pressed` o enlaces). Sin componente |
| Cajón lateral | Solo banners | — | Local en banners |
| Tarjeta KPI y barra de lote flotante | Solo Salidas | — | Locales |
| Barra de completitud | Tarjeta y cabecera del editor (2) | — | Marcado repetido; sin componente |
| Interruptores (llama, Publicado/Oculto, casillas) | 2 o 3 variantes distintas | — | Locales |
| Fechas | `input type=date` nativo en todo el prototipo | Igual | Se mantiene nativo (sin dependencia) |
| Subida de archivos | Banners (biblioteca) | Campo `file` en `banner-form.tsx:126` | Se mantiene. El selector depende de la Pregunta 2 |

Kit mínimo: `A/_ui/` con `styles.ts` (clases de botón primario, secundario y naranja, campo, pastilla y segmentado), `page-header.tsx`, `dialog.tsx`, `confirm-delete.tsx`, `state-pill.tsx`, `safe-image.tsx` y `toast.tsx`, más el CSS de rejilla.

---

## 3. Tokens, fuentes, iconos y dependencias

- **Fuentes:** DM Sans y Manrope con `next/font` (`A/layout.tsx:13-14`). Hecho en la 014.
- **Iconos:** `lucide-react@0.511.0` (ADR-007). Todos los iconos del CMS del prototipo salen de ahí.
- **Tokens `mt-*`:** los 15 de color (y las 2 fuentes) están en `globals.css:190-207`. **Faltan 6:** `--color-mt-grid-divider #c1cfe2`, `-grid-heading-divider #adbfd8`, `-grid-frozen-divider #8fa8ca`, `-grid-row #e0e7ef`, `-grid-hover #edf3fa` y `-grid-header #f3f7fb` (`P/theme.css`). También faltan las reglas de `P/excel-grid.css` y `.excel-cell-editable`. Se añaden sin borrar nada.
- **Colores sueltos del prototipo:** `#94a3b8`, `#f1f5f9`, `#c2410c`, `#176747`, `#fdba74`, `#fed7aa`, `#1e4b85` y las paletas emerald, amber, rose y slate de Tailwind (disponibles en v4). Se cambian por clases de la paleta o por `mt-*`. **`#94a3b8` sobre blanco tiene un contraste de 2,6:1**: para texto se usa `mt-muted` (#64748b, 4,8:1).
- **`--color-cms-*`:** 014 R8 los mantiene hasta la 018. Hoy se usan en 28 archivos de `A/`, y todos se reestilizan en la 018. **Se borran al final** si el grep queda vacío (`/admin/login` no los usa).
- **Dependencias:** el CMS del prototipo solo importa `react`, `react-dom` y `lucide-react` (más `@fontsource`, sustituido). **No hay gráficos, librerías de fechas ni arrastrar y soltar.** El orden se cambia con flechas o con un número. Las clases `animate-in`/`fade-in` del prototipo vienen de un plugin que no está instalado y no hacen nada: se ignoran (no se añade ninguna dependencia). **No hace falta ningún ADR.**

---

## 4. Conflictos con las decisiones del proyecto

| # | Prototipo | Decisión | Qué hacer |
|---|---|---|---|
| C1 | Tarjeta KPI, pestaña y columna «Cupos por revisar», botón «Revisar» y «Confirmar cupos» (`:413-427, 642-668, 680, 891-901`) | 016 R4 los quita | Se eliminan. La 4.ª tarjeta KPI depende de la Pregunta 1 |
| C2 | Cupo editable a mano en la celda y en lote, sin motivo | 016: el cupo es un movimiento con motivo | La celda abre un popover «Cupos disponibles + Motivo (≤ 380)» que llama a `updateQuota`. El lote incluye el motivo. Se muestra «Garantizadas: N» como ayuda (016 D3) |
| C3 | «Últimos cupos» automático si cupos ≤ 5 al crear (`:254`) | 016: umbral de Operaciones y forzado manual en `last_seats` | La llama es el forzado. Se marca «auto» cuando `showsLastSeats` lo activa por el umbral (B1). El color de «cupos» sigue el umbral, no el 5 |
| C4 | Origen por salida (alta rápida, tabla del editor) | El origen es del programa | Se quitan las columnas y los campos de origen. El origen se edita en la sección 1 |
| C5 | Moneda USD/PEN en salidas y tours | Solo USD | Sin selector. Formato `formatUsd` |
| C6 | MTPE editable y código automático al crear o clonar | El MTPE identifica la URL pública y la API (`/programas/[codigo]`) | Se mantiene el diálogo con el MTPE al crear y clonar. En el editor, el MTPE es un chip de solo lectura |
| C7 | El `select` de estado permite volver a «Borrador» y retirar **sin motivo** | `MANUAL_STATES` = publicado/retirado y `state_changes` con motivo (009 R7) | El `select` ofrece Publicado y Retirado (Borrador solo si ya lo es). Retirar abre un modal con los motivos fijos. Publicar algo cerrado en Operaciones da el mensaje de 016 y se marca con un chip |
| C8 | Cualquiera elimina | Solo el Administrador (§4 del diseño) | Eliminar (fila, lote, tarjeta, editor, banner, promoción, catálogo) solo con `role === "administrador"`, con la vista previa en cascada. Una salida con reservas da `conflict` (016 R6) |
| C9 | Las salidas agotadas desaparecen del CMS (`:102-107`) | 016: agotada = oculta en la web sin retirar; Operaciones manda | Pregunta 1 |
| C10 | Promoción sin «estilo» | 013/015 mantienen `style` (estándar, flash sale, cinta) y la web lo usa | Se mantiene un `select` «Estilo» compacto en el formulario |
| C11 | Banner con estado activo/inactivo (2 valores) | 3 estados con `version` | Interruptor Publicado/Oculto (Oculto = borrador o retirado). Al activar se publica y al desactivar se retira |
| C12 | Configuración dentro de Administración; «Vigencia de cupos» | 008 pendiente; 016 la elimina | Queda en Catálogos con el nuevo aspecto y sin vigencia. Se mueve con la 008 |
| C13 | Sin búsqueda en la barra superior; «Nuevo programa» en Programas | 014 D1 lo dejó para la 018 | Se quitan la búsqueda y el botón de la barra (`A/_shell/top-bar.tsx:5-16`, `search.tsx`). La búsqueda de Programas usa `searchPrograms` (MTPE, título, zona y ciudades) |
| C14 | Accesibilidad: celdas `td/div` con `onClick` sin teclado, casillas sin etiqueta, `title` como único nombre, iconos de unos 26 px, texto de 10,5–11 px en `#94a3b8`, estado indicado solo con color | Antiobjetivo §3 del diseño y 014 R9 (44 px, foco, AA) | Mismo aspecto con botones reales, `aria-label`, objetivos de 44 px (relleno o área táctil), texto ≥ 12 px en `mt-muted`, icono o texto además del color. La tabla tiene desplazamiento horizontal en `role=region` con `tabIndex=0` (como el prototipo) |
| C15 | Concurrencia: el prototipo escribe sin `version` | `version` solo en programas, salidas, promociones y banners | Cada edición en celda o en lote envía la `version` de la fila. Un `conflict` muestra un toast y se refresca. Los catálogos y la configuración siguen sin `version` |
| C16 | Ventas y Reservas sin restricciones | 014/016: solo lectura, salvo los movimientos de cupo de Reservas | §5 |

---

## 5. Interfaz según el rol (matriz 014/016, `L/content/permissions.ts:5-28`)

Leyenda: **E** = edita · **V** = solo ve · Eliminar solo Administrador.

| Pantalla / control | Administrador | Producto | Marketing | Reservas | Ventas |
|---|---|---|---|---|---|
| Salidas: KPI, pestañas, filtros, vista agrupada, exportar CSV | V | V | V | V | V |
| Salidas: precio, anterior, estado, retiro, duplicar, alta rápida (`departures.write`/`.state`) | E | E | — | — | — |
| Salidas: cupo en celda y lote «Asignar cupos» (`operations.movements`) | E | E | — | **E** (casillas y barra de lote solo con esta acción) | — |
| Salidas: promoción en celda y en lote (`promotions.assign`) | E | E | — | — | — |
| Salidas: eliminar (lote) | E | — | — | — | — |
| Programas: Nuevo, Clonar (`programs.write`) | E | E | — | — | — |
| Programas: botón de la tarjeta | «Editar ficha» | «Editar ficha» | «Ver ficha» | «Ver ficha» | «Ver ficha» |
| Programas y editor: Eliminar | E | — | — | — | — |
| Editor: secciones 1, 2, 4–7, 9 y publicar o retirar (`programs.write`/`.state`, `rates.write`) | E | E | V | V | V |
| Editor 1: promociones destacadas de la tarjeta (`promotions.assign`) | E | E | V | V | V |
| Editor 2: cupo de la salida | E | E | V | E | V |
| Editor 3 y 8 (medios, `program_media.write`) | Pregunta 2 | Pregunta 2 | Pregunta 2 (con la 010: E) | V | V |
| Banners: crear, editar, orden, Publicado/Oculto | E | E | E | V | V |
| Banners: eliminar | E | — | — | — | — |
| Promociones: formulario crear y editar (`promotions.write`) | E | V (sin formulario) | E | V | V |
| Promociones: eliminar | E | — | — | — | — |
| Catálogos (`taxonomies.write`) | E | E | V | V | V |
| Catálogos: eliminar | E | — | — | — | — |
| Configuración (`settings.write`) | E | V | V | V | V (como hoy hasta la 008) |

«Solo lectura»: pastilla en el `PageHeader` cuando el rol no puede escribir. Ni los formularios ni las casillas se muestran: no se desactivan, se ocultan.

---

## 6. Reparto en tareas

| Tarea | Agente | Archivos (exclusivos) | Depende de | Ola |
|---|---|---|---|---|
| **T1 · Brechas de backend B1–B6** | Codex | `L/content/{board,batch,editor,completeness,promotions}.ts` y sus `*.test.ts`, `L/media/banners.ts` y su test, `A/salidas/actions.ts` (+test) | Respuestas a P1 (agotadas en `board.ts`) | 1 |
| **T2 · Kit de interfaz y tokens** | Claude | `A/_ui/**` (nuevo), `src/app/globals.css` (tokens de rejilla y CSS Excel), `A/_shell/shell.tsx` (montar el `Toaster`) | — | 1 |
| **T3 · Salidas y cupos** | Claude | `A/page.tsx`, `A/page.test.tsx`, `A/_inicio/**` (incluidos `InlineEdit` y `QuickAdd`, compartidos con el editor) | T1 (B1, B2), T2 | 2 |
| **T4 · Programas (tarjetas) y barra superior** | Claude | `A/programas/page.tsx`, `page.test.tsx`, `A/programas/_programas/**`, `A/_shell/{top-bar,search}.tsx`, `A/_shell/shell.test.tsx` | T1 (B3, B4), T2 | 2 |
| **T5 · Banners, Promociones, Catálogos y Automatizaciones** | Claude | `A/banners/**`, `A/promociones/**`, `A/catalogos/**`, `A/automatizaciones/**` (sin tocar sus `actions.ts` salvo los tests) | T1 (B5, B6), T2 | 2 |
| **T6 · Editor de 9 secciones** | Claude | `A/programas/[id]/**` (page y `_editor/*`). Al final, borra los `--color-cms-*` de `globals.css` si `grep` queda vacío (única excepción de propiedad, en el último merge) | T1 (B4), T2, **T3** (`InlineEdit` y `QuickAdd` reestilizados) | 3 |

Notas:
- T1 y T2 van en paralelo. T3, T4 y T5 también, en sus propios worktrees. T6 entra cuando T3 se haya fusionado.
- Si T6 no cabe en una sesión (unas 1 500 líneas en total): **T6a** marco del editor (cabecera, menú agrupado, pestañas, `?seccion=`, secciones 1–3 y el traslado del reel, de «usar globales» y del aviso legal) y **T6b** secciones 4–9 (`block-4..9.tsx`). Contrato: T6a renderiza `<ContentBlock section=…>`, y T6b recibe en la sección 9 los campos de condiciones como `ReactNode` de T6a.
- Cada tarea entrega sus tests de página por rol (los 5 roles), `npm run lint && npm run typecheck && npm run dup && npm run knip` y capturas a 360, 768 y 1280 px junto al prototipo.
- B2 es compatible hacia atrás: T1 no toca `A/_inicio/alta.tsx`, porque `dates: string[]` sigue funcionando.

---

## 7. Preguntas para el responsable

**P1 · Salidas agotadas (disponible 0) en «Salidas y cupos».** El prototipo las quita de la tabla y de los contadores (`DashboardSalidasView.tsx:102-107`). Con la 016 la disponibilidad la decide Operaciones, y una salida puede volver a tener cupo.
- A) Como el prototipo: no se ven en el CMS. La 4.ª tarjeta KPI se suprime (quedan 3).
- B) **Se ven con el chip «Agotada · oculta en la web»** y con la pestaña y la 4.ª tarjeta KPI «Agotadas» (en lugar de «Cupos por revisar»).
- C) Se ven en «Todas» y en «Agotadas», y se excluyen de «Publicadas».
- **Recomiendo B**: Producto necesita verlas para pedir ampliaciones, y la tarjeta ocupa el hueco de «Cupos por revisar» sin inventar nada.

**P2 · Selector de imágenes y bloques 3/8 del editor.** El prototipo elige todas las imágenes desde la Biblioteca (`MediaPickerModal`): banners, tours, tarjeta, galería, itinerario y pasajeros. El diseño asigna a la 010 la Biblioteca **y** los bloques 3 y 8. El backend de medios por programa ya existe (`saveProgramMediaAction`, ranuras `hero`, `card`, `gallery`, `visual`, `itinerary` y `passenger`).
- A) La 018 crea un **selector modal mínimo** (rejilla de los medios existentes y subida) y lo usa en Banners, Tours, **y en los bloques 3 y 8, la imagen de tarjeta y las fotos del itinerario**. Marketing pasa a editar esas secciones. La 010 añadiría solo la pantalla Biblioteca.
- B) **La 018 crea el selector solo para Banners y Tours** (sustituye a los `select` actuales). Los bloques 3 y 8, la imagen de tarjeta y las fotos del itinerario quedan como marcador hasta la 010.
- C) Sin selector: se mantienen los `select` y el campo de archivo actuales hasta la 010.
- **Recomiendo B**: da fidelidad donde ya hay pantalla, respeta el reparto de fases y deja el editor en solo lectura para Marketing hasta la 010.

**P3 · Prioridad en «Destacados», condición de precio y días de retiro por salida.** La 015 los añadió por salida, pero el prototipo no los muestra en ninguna tabla. Solo aparecen los días en el alta (`DashboardSalidasView.tsx:1222-1228`) y como fecha de retiro.
- A) **Columnas extra solo en la tabla de salidas del editor** (sección 2): «Condición», «Prioridad» y «Días ret.». Salidas y cupos queda igual que el prototipo, y el alta rápida incluye los tres campos (los días ya están).
- B) Columnas extra también en Salidas y cupos (15 columnas, se aleja del prototipo).
- C) Sin interfaz: valores por defecto («Por persona en habitación doble», sin prioridad, 30 días) que solo se cambian al crear.
- **Recomiendo A**: conserva la tabla principal del prototipo y deja editable el orden de «Destacados» de la portada.

Decisiones rutinarias que se toman sin preguntar y se anotan en la spec:
- Rutas reales y `?seccion=` para el editor.
- Exportar CSV en el cliente (importar en la 011).
- Filtro por **destino** en lugar de zona.
- Pastilla «Retirados» en Programas.
- Mayúsculas en la etiqueta de las promociones.
- Bandera calculada del ISO.
- Configuración y Automatizaciones se quedan donde están hasta la 008.
