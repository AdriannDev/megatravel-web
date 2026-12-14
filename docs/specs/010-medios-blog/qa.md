# Spec 010 · QA de Biblioteca multimedia, selector, editor (secciones 1, 3 y 8) y Mega Blog

Fecha: 2026-12-14 · Rama `AdriannDev/s010-qa` sobre `feat/010-medios-blog` @ `2334a46` (T1 `772576c`, T4 `5d3e23c`, T2 `e52a0cd`, T3 `2334a46`) · Sin cambios en `src/`, `package.json`, lockfile ni migraciones · **Veredicto: APROBADO CON NOTAS** (P0 0 · P1 0 · P2 3 · P3 4).

## Entorno

| Elemento | Valor |
|---|---|
| App | `next dev -p 3231` (Next.js 16, Turbopack) sobre la BD desechable de QA (`megatravel_qa`, PostgreSQL 18, Railway `develop`), migrada con `npm run db:migrate` (incluye `0012_descargables`); Node 24.22.1 |
| Prototipo | `prototipos-mega-web/cms-prototipo` (Vite, puerto 3230), datos de ejemplo del prototipo |
| Navegador | Chromium headless shell 1234 (Playwright), viewport 1280×900 y 1440×900 |
| axe | axe-core del repo, `runOnly: wcag2a, wcag2aa, wcag21aa, best-practice`, documento completo |
| Usuarios | `qa-010-<rol>@example.test` para los 5 roles, solo en la BD de QA |
| Programas | Capturas: `cd2f6377…` (MTPE-90017, Turquía y Grecia Clásica, todas las ranuras con datos). Round trip: `7eee931d…` (MTPE-18301, Europa clásica con Praga, publicado), con las ranuras `hero`/`card`/`gallery`/`passenger` y los descargables vaciados antes de empezar, y una fila `visual` y otra `itinerary` sembradas como testigo |
| R2 | No hay R2 en local: los recursos tienen `url: null`, así que la app y la ficha pública muestran el marcador `SafeImage` en vez de la foto |

## Capturas (`qa/`)

Página completa, salvo los selectores (viewport). `proto` = prototipo, `app` = esta rama.

| Pantalla | 1280 proto | 1280 app | 1440 proto | 1440 app |
|---|---|---|---|---|
| Biblioteca Visual | `biblioteca-1280-proto.png` | `biblioteca-1280-app.png` | `biblioteca-1440-proto.png` | `biblioteca-1440-app.png` |
| Mega Blog | `mega-blog-1280-proto.png` | `mega-blog-1280-app.png` | `mega-blog-1440-proto.png` | `mega-blog-1440-app.png` |
| Editor · sección 1 | `editor-s1-1280-proto.png` | `editor-s1-1280-app.png` | `editor-s1-1440-proto.png` | `editor-s1-1440-app.png` |
| Editor · sección 3 | `editor-s3-1280-proto.png` | `editor-s3-1280-app.png` | `editor-s3-1440-proto.png` | `editor-s3-1440-app.png` |
| Editor · sección 8 | `editor-s8-1280-proto.png` | `editor-s8-1280-app.png` | `editor-s8-1440-proto.png` | `editor-s8-1440-app.png` |
| Selector simple (imagen principal) | `selector-simple-1280-proto.png` | `selector-simple-1280-app.png` | `selector-simple-1440-proto.png` | `selector-simple-1440-app.png` |
| Selector múltiple (galería, 2 elegidas) | `selector-multiple-1280-proto.png` | `selector-multiple-1280-app.png` | `selector-multiple-1440-proto.png` | `selector-multiple-1440-app.png` |

Extra: `roundtrip-s3-1280-app.png`, `roundtrip-s8-1280-app.png`, `eliminar-en-uso-1280-app.png`, `eliminar-sin-uso-1280-app.png` y `publica-18301-1280-app.png`. Se conservan las capturas `editor-seccion-*` de T3.

Revisión lado a lado: la estructura, los componentes, los textos y los iconos coinciden con el prototipo. Hay diferencias de datos, porque se usa la BD real frente a los datos de ejemplo y no hay fotos sin R2. Diferencias intencionadas:
- DM Sans/Manrope.
- «Sincronizar ahora» y «Última sincronización» sin la frase de simulación (UX9), más el aviso de fallo.
- «Contenido para redes» solo con «Enlace» (D15).
- «Auto CMS» desactivado con «Auto CMS: Disponible con la spec 006» (D1).
- «Usada en N» en las tarjetas de la Biblioteca.
- Título «Recursos descargables» sin «(híbrido: autogenerar…)».

**Desbordamiento horizontal** (`scrollWidth − clientWidth`): **0** en las 7 pantallas de la app y del prototipo a 1280 y 1440 px, y en las 5 pantallas de la app con cada uno de los 5 roles a ambos anchos (50 mediciones).

## Teclado (administrador, 1280 px)

| Zona | Resultado |
|---|---|
| Biblioteca | Las 7 carpetas son botones de 44 px con `aria-pressed`. «Editar datos de {título}» y «Eliminar {título}» miden 44×44 y se ven al enfocarlas: el contenedor `opacity-0 … group-focus-within:opacity-100` pasa a opacidad 1 en menos de 200 ms. El foco es visible (2 px). |
| «Editar datos» | El foco empieza en «Cerrar». Es un `<dialog>` modal nativo: Tab recorre los 3 campos, «Cancelar» y «Guardar datos», sale solo a la interfaz del navegador y no llega a la página. Escape devuelve el foco a «Editar datos de …». axe: 0. |
| «¿Eliminar recurso?» | El foco empieza en «Cancelar», pero se **pierde al `body`** en unos 750 ms, cuando llega la comprobación de usos (**Q1**). Tab vuelve a entrar en el diálogo y Escape devuelve el foco a «Eliminar …». axe: 0. |
| Selector múltiple | Enter en «Añadir fotos» abre el diálogo con el foco en «Cerrar». En 45 pulsaciones de Tab el foco no llega a la página. Escape devuelve el foco a «Añadir fotos». axe: **1** (color-contrast, **Q2**). |
| Selector simple | axe: 0. Elegir cierra el diálogo. |
| Galería y pasajeros | Nombres «Subir foto n», «Bajar foto n» y «Quitar foto n». Las flechas de los extremos no aparecen. En la foto central de la galería los 3 botones miden **33×44 px** (**Q3**); en el resto, 44×44. |
| Descargables | «Auto CMS», «Subir» y «Enlace» miden 44 px de alto. «Auto CMS» está desactivado en Word y PDF. |
| Mega Blog | «Sincronizar ahora» mide 156×44 y «Leer artículo» 92×44, ambos con foco visible. No hay texto de menos de 12 px (tampoco en la Biblioteca). |

## axe

| Alcance | Ejecuciones | Violaciones |
|---|---|---|
| 5 pantallas × 5 roles × 2 anchos | 50 | 0 |
| Diálogos «Editar datos» y «¿Eliminar recurso?», y selector simple (administrador) | 3 | 0 |
| Selector múltiple (administrador) | 1 | **1** (Q2) |
| **Total** | **54** | **1** |

## Matriz de roles (R2, UX5)

Se comprobó en el navegador con cada rol. En la sección 3 el programa sirve de prueba. La columna «campos» cuenta los `input` y `textarea` activos del editor.

| Pantalla | administrador | producto | marketing | reservas | ventas |
|---|---|---|---|---|---|
| Menú | «Blog de portada» tras «Promociones»; «Biblioteca multimedia» primera en «Recursos y configuración» | igual | igual | igual | igual |
| Biblioteca | «Subir imágenes», «Editar datos», «Eliminar» | sin «Eliminar» | sin «Eliminar» | solo ve | solo ve |
| Mega Blog | «Sincronizar ahora» | sí | sí | oculto | oculto |
| Sección 1 | «Seleccionar imagen de la tarjeta» | sí | sí (5 campos: solo medios) | sin controles, 0 campos | sin controles, 0 campos |
| Sección 3 | selector, «Añadir fotos», flechas, «Quitar», «Guardar galería», descargables | igual | igual | solo «Auto CMS» desactivado (excepción D1) | igual que reservas |
| Sección 8 | «Añadir desde Biblioteca (Pasajeros)», flechas, «Quitar» | igual | igual | sin controles | sin controles |
| API como reservas o ventas | — | — | — | `POST …/descargables` 403 `FORBIDDEN`; `POST /api/admin/medios/imagen` 403 | igual |

Anónimo en `POST …/descargables` → 401. Que Marketing no pueda eliminar en el servidor, y el resto de acciones por rol, lo cubren los tests de acción de T1 y `guard.test.ts` (no se repitió aquí).

## Round trip en la BD de QA (administrador, por la UI)

| Paso | Resultado |
|---|---|
| Imagen principal (selector simple) | El título es «Elegir imagen principal del programa». La carpeta inicial es «Programas (12)». El buscador usa el placeholder del prototipo. Elegir «hero» cierra el diálogo y «Guardar imagen principal» guarda. |
| Galería (selector múltiple) | «Añadir seleccionadas» está desactivado con 0. Con g1, g2 y g3 aparece «3 imagen(es) seleccionada(s)». «Subir foto 3» y «Guardar galería» dejan el orden **g1, g3, g2** en BD. Al reabrir el selector, las 3 aparecen como «Ya añadida» y no se pueden elegir (D12). Al buscar «g2» queda solo «g2 · ya añadida», también en «Todas las carpetas». |
| Versión obsoleta (R4) | La pestaña B quita una foto y guarda. La A quita otra y guarda: aviso «Los datos cambiaron. Revisa la versión actual antes de guardar» y en BD quedan las 2 fotos de B, sin nada de A. Se restauró g1, g3, g2. |
| Ranuras ajenas (R4) | Las filas `visual` e `itinerary` conservan `updated_at` 14:25:35 tras guardar `hero`, `gallery`, `passenger` y `card`. |
| Pasajeros | El vacío dice «Aún no hay fotos de pasajeros asignadas…». La carpeta inicial es «Experiencias de Pasajeros (3)». Con pax1 y pax2 los pies por defecto son «pax1» y «pax2», el título del recurso (D8). Después de editarlos y pulsar «Bajar foto 1», BD guarda pax2 con «Segunda foto QA» y pax1 con «Primera foto QA». |
| Tarjeta (sección 1, D9) | «Seleccionar imagen de la tarjeta», g4 y «Guardar imagen» dejan en BD `card` = g4. |
| Descargables | Enlace de redes `http://…` y `javascript:…`: «Introduce un enlace que empiece por https://», sin escritura. Con `https://…` se guarda, y lo mismo el PDF por enlace. Word con un `.exe` renombrado: «El archivo no es un Word (.docx) válido.». PDF válido: «No pudimos guardar el archivo. Inténtalo de nuevo.» (502, sin R2); en BD solo quedan los 2 enlaces. `programs.version` 7 → 15. |
| Ficha pública | `/programas/18301` muestra solo «PDF» → `https://example.com/descriptivo.pdf` y «Contenido para redes» → `https://example.com/redes`, sin Word. `/programas/90017` no tiene descargables y no muestra ninguno (R6). |
| Biblioteca · eliminar en uso (R3) | «Eliminar g1»: «Este recurso no se puede eliminar mientras esté en uso…», «Usado en», «MTPE-18301 · Europa clásica con Praga · Galería» y «MTPE-90017 · Turquía y Grecia Clásica · Galería», con enlaces a `?seccion=media-resources` y sin botón «Eliminar» (UX3). |
| Biblioteca · eliminar sin uso | En «qa-sin-uso», «Eliminar» muestra «Recurso eliminado de la Biblioteca Visual.». La fila desaparece de BD y el log registra `media_r2_delete_orphan key=qa/programas/sin-uso.webp`: el borrado en R2 falla tras el commit y queda como huérfano. |
| Biblioteca · subir (Marketing) | Carpeta «Experiencias de Pasajeros», con 1 PNG y 1 PDF a la vez. Aparece «Preparando imágenes…» y un aviso por archivo: «ok.png. No se pudo subir la imagen…» (sin R2) y «ok.pdf. El archivo no es una imagen válida (JPG, PNG, WebP o AVIF).» (UX7). |
| Mega Blog | Al pulsar, «Sincronizando…» con el botón desactivado. Después, «No se pudo leer el blog. Se mantienen los artículos anteriores.» (`sync_failed`: la fuente no es accesible desde local). Un segundo intento antes de 60 s muestra «Espera un minuto antes de volver a sincronizar». La franja conserva «Última sincronización: 14 dic 2026, 03:18 a. m.» (último `ok`) y añade el aviso de fallo. Hay 6 tarjetas. |

### Ruta de descargables (Review Focus 3, administrador)

| Envío | Respuesta |
|---|---|
| `social` con archivo (D15) | 400 `VALIDATION_ERROR` |
| `.exe` renombrado a `.pdf` | 400 `VALIDATION_ERROR` |
| `.doc` antiguo (OLE) | 400 `VALIDATION_ERROR` |
| ZIP sin `word/document.xml` como Word | 400 `VALIDATION_ERROR` |
| PDF de 26 MB | 413 `PAYLOAD_TOO_LARGE` |
| PDF válido con `version` actual o con una obsoleta | 502 `STORAGE_ERROR` (sin R2: la subida va antes de la comprobación de versión) |

En todos los casos `program_downloads` y `programs.version` (15) quedan igual.

## Hallazgos

| ID | Nivel | Pantalla | Pasos | Esperado | Real | Evidencia |
|---|---|---|---|---|---|---|
| Q1 | P2 | Biblioteca · «¿Eliminar recurso?» | Enfocar «Eliminar g1» con Tab y pulsar Enter | El foco se queda en «Cancelar» (UX3, R9) | El foco está en «Cancelar» de 250 a 500 ms y pasa a `body` en unos 750 ms, cuando llegan los usos. Tab vuelve a entrar en el diálogo. Causa probable: `disabled={busy && usage !== null}` desactiva «Cancelar» un render mientras `busy` sigue a `true` (`_biblioteca/dialogs.tsx:60`). | Traza de foco cada 250 ms (sección «Teclado») |
| Q2 | P2 | Selector múltiple | Abrir «Añadir fotos» y ejecutar axe | 0 violaciones (R9) | `color-contrast` serious: el contador «21» de «Todas las carpetas» (`text-mt-muted` #64748b sobre #f6f8fb) da 4,47:1, por debajo de 4,5:1 | axe del selector múltiple; `_picker/media-picker.tsx:156` |
| Q3 | P2 | Editor · sección 3 (galería) | Con 3 o más fotos a 1280 px, medir los botones de la foto central | Objetivos ≥ 44 px (R9) | «Subir foto 2», «Bajar foto 2» y «Quitar foto 2» miden 33×44 px; en los extremos, 44×44 | Medición de teclado; `_editor/media-slots.tsx` `PhotoControls` |
| Q4 | P3 | Biblioteca | Ver la rejilla a 1280 px | Metadatos en una línea, como el prototipo | «1200 × 800 px» y «12 dic. 2026» ocupan 2 líneas cada uno, y las etiquetas de carpeta largas se cortan («EXPERIENCIAS DE P…») | `biblioteca-1280-app.png` frente a `-proto` |
| Q5 | P3 | Editor · sección 3 | Un recurso asignado a `hero` sin URL pública (o que no carga) | Marcador con el título del recurso, como en la galería («Foto g1») | Muestra «Sin imagen principal» aunque hay imagen asignada (`fallbackLabel` fijo en `media-slots.tsx:35`) | `editor-s3-1280-app.png` |
| Q6 | P3 | Mega Blog | Fallo de sincronización | «… 09:29 a. m. Se mantienen…» | «… 09:29 a. m.. Se mantienen…» (doble punto tras «a. m.») | `mega-blog-1280-app.png`; `mega-blog/page.tsx:49` |
| Q7 | P3 | Sección 3 y selector | Comparar con el prototipo a 1280 px | — | «Auto CMS» se parte en 2 líneas en el segmentado. «Subir imagen» del selector está junto al buscador, no en la cabecera. El fondo del selector oscurece menos que el del prototipo. | `editor-s3-1280-*`, `selector-multiple-1280-*` |

Sin P0 ni P1. Los P2 van al issue de ajustes de la spec y los P3 al backlog.

## No verificado

- **Subida a R2** (Biblioteca en cada carpeta, descargables Word/PDF, «Reemplazar» con borrado del objeto anterior tras el commit, `Content-Disposition: attachment` con nombre saneado). No se verificó porque no hay R2; las rutas de error sí se comprobaron y están limpias (mensajes en español y nada escrito en BD). Lo cubren `downloads.test.ts` y el test de la ruta (T1).
- **Conflicto de versión en la subida de descargables (409)**. No se verificó porque no hay R2: el 502 llega antes que la comprobación de versión. El conflicto en ranuras sí se verificó en vivo.
- **Borrado del objeto en R2 de un recurso sin uso**. No se verificó porque no hay R2: la fila se borra y queda el huérfano en el log, como pide R3.
- **Fotos en la ficha pública y la tarjeta** (orden de galería, pies de pasajeros, imagen de tarjeta). No se verificó porque sin URL pública de R2 los recursos tienen `url: null` y la web no pinta las imágenes. El orden y los pies se comprobaron en BD; la lectura pública la cubren los tests de T1.
- **Sincronización correcta del Mega Blog** (`ok` y «Se sincronizaron N artículos»). La fuente no es accesible desde local; se verificaron `sync_failed` y `rate_limited`.
- **Stream de más de 20 MB sin `Content-Length`**. Playwright siempre envía la cabecera; se verificaron 26 MB con cabecera (413). Lo cubre el test de la ruta.
- «Cargar más» (página 49+): la BD de QA tiene 21 imágenes.

## Correcciones tras el QA

| ID | Estado | Commit | Evidencia |
|---|---|---|---|
| Q1 | Corregido | `fc8e673` | «Cancelar» queda con `aria-disabled` en vez de `disabled` durante el borrado y conserva el foco; test de regresión en `medios/page.test.tsx`. |
| Q2 | Corregido | `fc8e673` | El contador hereda el color del botón: 7,12:1 medido con Playwright; test en `_picker/media-picker.test.tsx`. |
| Q3 | Corregido | `fc8e673` | 19 controles de foto ≥ 44×44 px a 1280 y 1440 sin solapes; `editor-s3-{1280,1440}-app.png` rehechas; test en `blocks-3-8.test.tsx`. |
| Q6 | Corregido | `fc8e673` | Sin doble punto tras «a. m.»; test en `mega-blog/page.test.tsx`. |
| Q4, Q5, Q7 | Abiertos (P3) | — | Backlog. |

Tras las correcciones: tests de medios, selector, editor y Mega Blog 118/118; lint, typecheck, dup y knip 0. Suite completa antes de las correcciones 2056/2056 (126 archivos) y build 0. Lo marcado «no verificado (sin R2)» se comprueba en la preview de develop tras el merge.
