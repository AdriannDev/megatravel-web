# Spec 010 · Biblioteca multimedia, Mega Blog y medios del editor

Estado: **aprobada** por el responsable (2026-12-14; P1 y P2 resueltas en D15 y D16)
Diseño de origen: `docs/superpowers/specs/2026-12-11-prototipo-fidelidad-y-operaciones-design.md` (§2 regla de prioridad, §4 roles, §9 fase 5: «Biblioteca multimedia y Mega Blog con el diseño del prototipo; bloques 3 y 8 del editor»). Reescribe la fila 010 de `docs/roadmap.md` (RF-37, RF-40, RF-68 y la interfaz de RF-70).
Referencia: `prototipos-mega-web` @ `7ab149e` — `cms-prototipo/src/components/media/MediaLibraryView.tsx`, `MediaPickerModal.tsx`, `components/secondary/MegaBlogView.tsx`, `components/programs/ProgramEditorView.tsx:718-745` (imagen de tarjeta) y `:1042-1237` (sección 3), `ProgramEditorRichSections.tsx:829-906` (sección 8), `utils/programHelpers.ts:67-103` (completitud), `types/cms.ts` (`MediaItem`, `ProgramResource`), `components/layout/Sidebar.tsx:29-30`.
UX: `ux.md`. Plan: `docs/superpowers/plans/2026-12-14-010-medios-blog.md`.
Depende de: 018 (kit `_ui`, editor de 9 secciones, selector de imágenes) y 005 (medios, R2, Mega Blog). Una migración (`program_downloads`, D1). Sin dependencias npm nuevas: ADR-006 sigue vigente (los documentos se guardan sin transformar, sin `sharp`).

## 1. Problema y objetivo

La spec 005 dejó el modelo y las escrituras de medios (subida de imágenes optimizadas a R2, `program_media` por ranura, sincronización del Mega Blog) y la 018 un selector mínimo para Banners y Tours, pero no hay Biblioteca, ni pantalla del Mega Blog, y las secciones 3 y 8 del editor y la imagen de tarjeta son marcadores. Al terminar esta spec, Marketing y Producto gestionan desde el CMS las imágenes reutilizables por carpeta, la imagen principal, la tarjeta, la galería ordenada, los recursos descargables y las fotos de pasajeros de cada programa, y ven y sincronizan el Mega Blog; todo con permisos comprobados en el servidor y reflejado en la web pública.

Uso interno y solo escritorio (D2).

## 2. Pantallas

| Pantalla | Ruta | Qué muestra |
|---|---|---|
| Biblioteca Visual | `/admin/medios` | Antetítulo «Activos Reutilizables Ordenados», título y texto del prototipo; selector «Carpeta: …» de destino y «Subir imágenes» (varias, una petición por archivo); columna «Carpetas (6)» con «Todas las carpetas» y las 6 carpetas fijas con su contador; buscador «Buscar imagen por título o etiqueta...» y «N archivo(s)»; rejilla de tarjetas (imagen 4:3, carpeta, dimensiones, fecha, 2 etiquetas, «Usada en N»); «Editar datos» (título, texto alternativo, etiquetas) y «Eliminar recurso» con confirmación (D5). |
| Mega Blog | `/admin/mega-blog` | Antetítulo «Contenido de portada», título y texto del prototipo sin la frase de simulación; «Sincronizar ahora» real; franja con «Última sincronización: …» (último `ok`), aviso si la última ejecución falló y «N artículos»; 6 tarjetas (imagen 16:9, categoría, fecha, título, «Leer artículo»). Sin curaduría (D7). |
| Editor · sección 3 | `/admin/programas/[id]?seccion=media-resources` | «Galería, video y archivos»: «Imagen principal del detalle» con «Seleccionar de Biblioteca Visual»; «Galería secundaria (N fotos)» con «Añadir fotos», «Elegir», quitar y flechas de orden (D6); reel (sin cambios, 018); «Recursos descargables»: 3 tarjetas «Descriptivo Word (.docx)» y «Descriptivo PDF» con segmentado «Subir» / «Enlace», y «Contenido para redes» solo con «Enlace» (D15); en Word y PDF, «Auto CMS» visible y desactivado con «Disponible con la spec 006» (D1). |
| Editor · sección 8 | `?seccion=passengers` | «Experiencias de pasajeros (N fotos)», «Añadir desde Biblioteca (Pasajeros)», tarjetas con foto, pie editable, quitar y flechas de orden; vacío «Aún no hay fotos de pasajeros asignadas. Haz clic en «Añadir desde Biblioteca».». |
| Editor · sección 1 | `?seccion=general` | «Tarjeta de la portada»: «Seleccionar imagen de la tarjeta» sustituye al marcador de la 018 (D9). |
| Selector de medios | diálogo | «Seleccionar de la Biblioteca Visual» (o el título del contexto), carpeta inicial, carpetas, buscador «Buscar por nombre o etiqueta (ej. capadocia, opcional, dubái)...», «Subir imagen»; en modo múltiple, pie «N imagen(es) seleccionada(s)», «Cancelar» y «Añadir seleccionadas». Banners y Tours siguen en modo simple. |
| Menú | lateral del CMS | «Blog de portada» (icono `Newspaper`) tras «Promociones» en «Contenido público»; «Biblioteca multimedia» (icono `Image`) primera en «Recursos y configuración» (prototipo `Sidebar.tsx:29-30`, `:66-75`). |

## 3. Backend

En `src/lib/media/` y `src/app/admin/**/actions.ts`, con tests sobre la base de pruebas.

| ID | Cambio |
|---|---|
| B1 | Listado de la Biblioteca: imágenes por carpeta (o todas) con búsqueda parcial por título o etiqueta, más recientes primero, paginado (48, «Cargar más»); contador por carpeta y total; por recurso, número de usos. |
| B2 | Usos y borrado: usos de un recurso en `program_media` (programa, MTPE, ranura), `banners` (imagen y móvil), `banner_slides` y `tour_catalog`; `deleteMediaAsset` en transacción que rechaza con `in_use` y la lista de usos si hay alguno; borra la fila y después el objeto de R2 (`removeR2Object`). Permiso nuevo `media.delete` = `administrador` (diseño §4). |
| B3 | Medios del programa por ranura: lectura para el editor con id de recurso, URL, alt, pie y posición de `hero`, `card`, `gallery` y `passenger`; guardado de **una ranura** (`hero`, `card`, `gallery` o `passenger`) que sustituye solo sus filas, comprueba `programs.version` (ADR-005) y la sube; solo imágenes; `visual` e `itinerary` no se tocan. |
| B4 | Selector: contextos nuevos `programas` (carpeta `programas`) y `pasajeros` (`experiencias_pasajeros`), ambos con `program_media.write`; filtro de búsqueda como B1. |
| B5 | Descargables (D1): tabla `program_downloads` (programa, tipo `word`·`pdf`·`social`, modo `upload`·`link` (`social` solo `link`, D15), clave R2 o URL, nombre, MIME, bytes, auditoría; única por programa y tipo), migración `0012`; subida por Route Handler con cuerpo acotado (D4) a `{env}/descargables/{programId}/{uuid}.{docx|pdf}` en el bucket público con `Content-Disposition: attachment`; enlace HTTPS; quitar; cada escritura sube `programs.version`; el objeto sustituido se borra tras el commit. Lectura pública `{ wordUrl, pdfUrl, socialContentUrl }` para `ProgramActionBar`. |
| B6 | Completitud (`completeness.ts`) con los umbrales del prototipo: sección 3 completa con imagen principal y ≥ 2 fotos de galería, parcial con imagen principal o reel; sección 8 completa con ≥ 2 fotos, parcial con 1. |
| B7 | Server actions sobre B2–B5 con `requireRole` literal (`guard.test.ts`), `version`, mensajes de conflicto e invalidación del catálogo público (`invalidateOnSuccess`). El Mega Blog reutiliza `syncMegaBlogAction` y `getMegaBlogStatus`/`getMegaBlogPosts` sin cambios. |

## 4. Requisitos

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| R1 | Las pantallas de §2 **deberán** seguir al prototipo en estructura, componentes, textos e interacciones, salvo las excepciones de §6. | Capturas lado a lado a 1280 y 1440 px en `qa/`; `qa.md` sin P0 ni P1. |
| R2 | Cada control **deberá** respetar la matriz (diseño §4): Administrador, Producto y Marketing suben, editan y sincronizan; Ventas y Reservas solo ven; solo Administrador elimina. Las acciones se comprueban en el servidor. | Tests de página y de acción por los 5 roles; `guard.test.ts` en verde. |
| R3 | Eliminar un recurso en uso **deberá** rechazarse y mostrar dónde se usa (programas con MTPE, banners, tours) con enlace; uno sin uso se elimina tras confirmar, fila y objeto. | Tests de B2 (en uso, sin uso, rol no administrador, fallo de R2 tras el commit registrado como huérfano). |
| R4 | La imagen principal, la de tarjeta, la galería (en su orden) y las fotos de pasajeros con su pie **deberán** guardarse por ranura con `version` y verse en la ficha y la tarjeta públicas tras guardar. | Tests de B3 (ranuras ajenas intactas, versión obsoleta → `conflict`); comprobación en QA. |
| R5 | El selector **deberá** permitir elegir varias imágenes en la galería y en pasajeros, buscar, filtrar por carpeta y subir a la carpeta del contexto; lo subido queda en la Biblioteca (RF-68). | Tests del selector y de B4. |
| R6 | Word y PDF **deberán** aceptar «Subir» (tipos y límites de D4, comprobados por contenido, no por extensión) y «Enlace» (solo HTTPS); «Contenido para redes» solo «Enlace» HTTPS (D15); todos y mostrarse en la barra de acciones de la ficha pública solo cuando existen. | Tests de B5 (archivo disfrazado, `.doc` antiguo, exceso de tamaño en flujo, enlace `http:`, subida de `social` rechazada), test de página pública. |
| R7 | «Sincronizar ahora» **deberá** ejecutar la sincronización real, mostrar la fecha de la última correcta y un aviso comprensible si falla o se repite antes de 60 s. | Tests de página con `ok`, `rate_limited` y `sync_failed`. |
| R8 | La completitud de las secciones 3 y 8 **deberá** calcularse con los umbrales de B6 en las tarjetas de Programas y en la cabecera del editor. | Tests de `completeness`. |
| R9 | Accesibilidad AA: objetivos ≥ 44 px, foco visible, acciones de tarjeta visibles con teclado (no solo al pasar el ratón), texto ≥ 12 px con contraste AA, imágenes con `alt`, diálogos con foco atrapado y devuelto, flechas de orden con nombre accesible. | axe sin hallazgos y prueba de teclado en `qa.md`. |

## 5. No debe cambiar

- Las carpetas (`media_folder`), la optimización de imágenes (`optimize.ts`, `FOLDER_PROFILES`) y la subida de videos de la 005.
- Las ranuras `visual` e `itinerary` y sus datos; el reel y `descriptionUrl` del programa.
- La sincronización del Mega Blog (cron, guarda de 120 h, límite de 60 s) y su lectura pública.
- La web pública salvo la barra de descargas; Operaciones; la matriz de permisos salvo `media.delete`.

## 6. Decisiones

- **D1 · Recursos descargables** (responsable, 2026-12-14): «Descriptivo Word (.docx)», «Descriptivo PDF» y «Contenido para redes» con los modos «Subir» y «Enlace» desde ahora (modelo nuevo y migración; «Contenido para redes» solo «Enlace», D15), mostrados en la ficha pública; «Auto CMS» visible y desactivado con «Disponible con la spec 006» en Word y PDF (en «Contenido para redes» el prototipo no lo ofrece).
- **D2 · Solo escritorio** (responsable, 2026-12-14): aceptación a 1280 px (mínimo) y 1440 px sin desbordamiento horizontal de la página; 360 y 768 px no son criterio.
- **D3 · Carpetas fijas** (responsable, 2026-12-14): las 6 del enum `media_folder`, iguales a las del prototipo; no se crean ni renombran carpetas.
- **D4 · Archivos descargables** (diseñador): Word solo `.docx` (ZIP `PK\x03\x04` con `word/document.xml` en el directorio central; `.doc` antiguo rechazado) y PDF (`%PDF-` en el primer KB), ambos ≤ 20 MB; el MIME se guarda desde el contenido, no del navegador; nombre saneado en `Content-Disposition`. Bucket público con prefijo `descargables/` (ADR-008 es solo para datos de Operaciones; estos archivos son públicos por diseño). Lo mayor va por «Enlace».
- **D5 · Eliminar** (responsable, 2026-12-14): con confirmación, rechazado si el recurso está en uso (se muestra dónde), solo Administrador (`media.delete`).
- **D6 · Orden** (responsable, 2026-12-14): la galería se ordena con flechas y ese orden se ve en la ficha pública. Las fotos de pasajeros también llevan flechas (diseñador: su orden también se ve en la web).
- **D7 · Mega Blog** (responsable, 2026-12-14): «Sincronizar ahora» real con `syncMegaBlogAction` y la fecha de la última sincronización; sin curaduría de artículos.
- **D8 · Experiencias** (responsable, 2026-12-14): foto y pie, como el prototipo; el pie por defecto es el título del recurso (diseñador), máximo 160 caracteres.
- **D9 · Imagen de tarjeta** (diseñador): se activa en la sección 1 con el selector de una imagen, porque su marcador de la 018 remite a esta spec; misma escritura por ranura (B3).
- **D10 · Datos del recurso** (diseñador): «Editar datos» (título, texto alternativo, etiquetas) en un `AdminDialog` sobre `updateMediaAssetAction`; al subir, título = nombre del archivo sin extensión y alt = título, editables después (la web necesita `alt`).
- **D11 · Alcance de la Biblioteca** (diseñador): lista solo imágenes, como el prototipo; los videos de la 005 siguen solo por API. Paginación de 48 con «Cargar más» (el prototipo no pagina; la 005 limita listados).
- **D12 · Selector** (diseñador): en modo múltiple, las imágenes ya añadidas a la ranura se marcan «Ya añadida» y no se pueden volver a elegir.
- **D13 · Guardado del editor** (diseñador): imagen principal, tarjeta, galería y pasajeros se guardan con el botón «Guardar» de su grupo (patrón de la 018); los descargables se guardan al subir o al confirmar el enlace, cada uno con su `version`.
- **D14 · Construcción** (responsable, 2026-12-14): por capas en un PR: T1 backend (Codex), luego las tareas de interfaz (Claude) en paralelo y QA final.

- **D15 · «Contenido para redes»** (responsable, 2026-12-14, P1): solo «Enlace» HTTPS que redirige a una página externa, como dice RF-40; sin «Subir» ni «Auto CMS». RF-40 no cambia.
- **D16 · Permiso de los descargables** (responsable, 2026-12-14, P2): `program_media.write` (Administrador, Producto y Marketing), igual que el resto de la sección 3.

## 7. Preguntas abiertas

Ninguna: P1 y P2 resueltas en D15 y D16.
