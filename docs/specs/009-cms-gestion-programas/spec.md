# Spec 009 · CMS: gestión de programas

Estado: **aprobada** por el Board ([MEG-94](/MEG/issues/MEG-94)) · SHA aprobado: a98f797 · 2026-12-03 · P1 a P3 decididos según la recomendación (§6); P4 queda en manos del Orquestador.
Autor: Arquitecto · Requisitos que cubre: RF-31, RF-32, RF-34, RF-48, RF-59, RF-61, RF-62, RF-64 a RF-67, y la interfaz de RF-58 y RF-63 · ADR: ADR-001 a ADR-005 (aceptados). No hace falta un ADR nuevo: no entra ninguna dependencia (§7).

## 1. Problema y objetivo
La 002 dejó el modelo, las reglas y las Server Actions de programas, salidas, cupos, promociones y eliminación. El CMS solo tiene login y una portada vacía. Producto no puede operar la oferta: ver qué salidas se retiran pronto, renovar cupos, cargar un programa completo o clonarlo.

Al terminar esta spec:
- **Inicio / Salidas** es una tabla de trabajo diario. Tiene 4 indicadores, pestañas, filtros, vista plana o agrupada por MTPE, edición en línea, acciones en lote y alta rápida de salidas.
- **Programas** tiene un listado con su completitud y un editor de 9 bloques. Desde ahí se puede ver la vista previa privada, clonar y eliminar con confirmación.
- La barra superior tiene una búsqueda global. Los catálogos maestros se mantienen en el CMS. Un panel muestra lo que hicieron las automatizaciones.
- Todo usa el modelo y las reglas de la 002. Lo que falta en el servidor (§6) se añade sin cambiar las firmas que ya existen.

## 2. Requisitos
| ID | Requisito (EARS) | Criterio de aceptación |
|---|---|---|
| R1 | **Cuando** un usuario del CMS abra Inicio, el sistema **deberá** mostrar 4 indicadores (programas, salidas publicadas, próximas a retirarse y cupos por revisar) y las pestañas Publicadas, Próximas a retirarse, Cupos por revisar, Borradores, Retiradas y Todas. También **deberá** ofrecer filtros por destino, promoción y mes, y vista plana o agrupada por MTPE con el precio mínimo de cada grupo. «Próximas a retirarse» significa que la fecha de retiro cae en ≤ 7 días, en `settings.timezone` (RF-61). | Tests de `board.ts` con reloj fijo: cada salida cae en su pestaña y los recuentos coinciden con las filas. Test de componente: un clic en un indicador activa su pestaña. Evidencia: capturas a 360 px y a escritorio en el PR. |
| R2 | El sistema **no deberá** mostrar en el CMS el estado «programado», la etiqueta «Agotado», bloques libres ni la columna o el filtro de origen (descartado en MEG-56). | `grep -rniE "programado\|agotado\|bloques? libres?" src/app/admin docs/specs/009-cms-gestion-programas/ux.md` sin resultados. Test: la tabla de Inicio no tiene la columna ni el filtro de origen. |
| R3 | **Cuando** se edite en línea el precio, el precio anterior, el cupo, «Últimas plazas», la promoción o el estado de una salida, el sistema **deberá** guardar ese campo con la versión que se mostró. `Enter` guarda y `Esc` cancela. **Si** la versión ya cambió, **entonces** el sistema **deberá** avisar del conflicto sin escribir nada y recargar la fila (RF-62, ADR-005). | Tests de componente: Enter llama a la acción con `id`, `version` y el campo; Esc no la llama; si la acción devuelve `conflict`, aparece el mensaje de `ux.md` y la fila se recarga. |
| R4 | **Cuando** el cupo de una salida pase a 0, el sistema **deberá** mostrarla como «oculta en la web» (nunca «Agotado») y desactivar el control «Últimas plazas» (RF-21, RF-62). | Test de componente con cupo 0: texto de `ux.md`, control desactivado y ninguna aparición de «Agotado». |
| R5 | **Mientras** el cupo de una salida esté «por revisar», según `quotaReviewStatus`, el sistema **deberá** marcarlo en la fila y ofrecer «Revisar». **Cuando** se pulse, **deberá** renovar la vigencia sin cambiar el cupo (interfaz de RF-63). | Test de componente: el botón aparece solo con `por_revisar` y llama a `reviewQuota` con la versión. Test de `board.ts`: la pestaña «Cupos por revisar» usa `quotaReviewStatus`. |
| R6 | **Cuando** se marquen varias salidas y se elija una acción en lote (asignar cupo, con «Últimas plazas» opcional; confirmar cupos; aplicar o quitar promoción; retirar; eliminar), el sistema **deberá** aplicarla a todas en una sola transacción o a ninguna. **Si** alguna versión cambió, **entonces** **deberá** devolver `conflict` sin escribir nada (RF-64). | Tests de `batch.ts` sobre BD de test: lote correcto; lote con una versión vieja (nada cambia); cada cupo deja su fila en `quota_history`. |
| R7 | **Cuando** se retiren salidas, en lote o en línea, el sistema **deberá** pedir un motivo: «Sin stock», «Solicitud del área», «Cambio de precio» u «Otro» con texto libre. Cada cambio queda en `state_changes` como `manual` (RF-64, R6 de 002). | Test de `batch.ts`: sin motivo → `validation` y nada cambia; con motivo → una fila de `state_changes` por salida. |
| R8 | **Cuando** se use «Añadir salida rápida» con un MTPE y una o varias fechas, el sistema **deberá** mostrar la fecha de retiro de cada una («fecha − días de anticipación») y crearlas todas en borrador o publicadas en una sola transacción. **Cuando** se use «Duplicar» en una fila, el sistema **deberá** crear una copia en borrador con la fecha + 14 días (RF-65). | Tests de `batch.ts`: varias fechas, una fecha inválida (nada creado) y alta publicada (filas en `state_changes`). Test de componente: la fecha de retiro mostrada es igual a `retirementDate`. |
| R9 | **Cuando** se abra el editor de un programa, el sistema **deberá** mostrar los 9 bloques de RF-31 y la completitud «X/9» según las reglas de §6, y permitir «Guardar borrador» y «Publicar». Publicar usa `setProgramState` con el motivo fijo de `ux.md` (RF-31). | Tests de `completeness` (función pura), un caso por bloque. Test de componente: el número X/9 coincide con la función y «Publicar» llama a `setProgramState('publicado')`. |
| R10 | **Cuando** se guarde un bloque con filas hijas (tarifas, suplementos, hoteles, itinerario, listas, tours, países, categorías, aerolíneas, relacionados), el sistema **deberá** sustituir todas sus filas en una transacción, comprobando y subiendo la `version` del programa. **Si** la versión cambió, **entonces** **deberá** devolver `conflict` sin escribir nada (ADR-005). | Tests de `blocks.ts`: sustitución completa, entrada inválida (`validation`, nada cambia), versión vieja (`conflict`). Tabla rol × bloque en el mismo test. |
| R11 | **Cuando** un usuario con sesión del CMS abra la vista previa de un programa en cualquier estado, el sistema **deberá** mostrar la card y el detalle tal como los pintará la web: las salidas en borrador cuentan como publicadas y las retiradas no aparecen. Sin sesión, la vista previa no es accesible y `GET /api/programas/[codigo]` sigue respondiendo 404 para un borrador (RF-32). | Test de `previewProgram`: borrador con salidas en borrador → JSON con esas salidas. Test de la ruta `/admin/programas/[id]/vista-previa` sin sesión → redirección al login. El test de la ruta pública de la 002 sigue en verde. |
| R12 | **Cuando** se clone un programa, el sistema **deberá** crear en una transacción un borrador con el siguiente código MTPE, todos sus bloques, taxonomías y relacionados, y sus salidas en borrador sin historial de cupos (RF-34). | Test de `clone.ts`: código nuevo, mismo contenido salvo `id`, `mtpe_code`, `state`, `version` y auditoría; el original no cambia. |
| R13 | **Si** quien intenta eliminar no es Administrador, **entonces** el sistema **deberá** ocultar «Eliminar» en el CMS, y el servidor lo rechaza igualmente. **Cuando** sea Administrador, el sistema **deberá** mostrar un modal con el recuento en cascada de `previewDelete` y borrar solo al confirmarlo (interfaz de RF-58). | Test de componente: con rol Producto no hay botón; con Administrador, el modal muestra los recuentos y la confirmación envía `{counts, token}`. Siguen en verde los tests de `delete.ts` de la 002. |
| R14 | **Cuando** se escriba en la búsqueda global, el sistema **deberá** devolver programas por código MTPE, nombre, destino o ciudad, y abrir el editor al elegir uno. La barra superior **deberá** tener «Nuevo programa», «Importar Word» y «Ver catálogo público» (https://bloqueosmegatravel.pe/, en una pestaña nueva) (RF-59). | Tests de `searchPrograms`, un caso por campo, sin distinguir mayúsculas ni tildes. Test de componente de la barra: 3 accesos y el enlace con `target="_blank"` y `rel="noopener"`. |
| R15 | **Cuando** se pegue texto en el itinerario, el sistema **deberá** dividirlo en días por los encabezados «Día N». **Cuando** se pegue una tabla de Excel en tarifas u hoteles, separada por tabuladores, `;` o `,`, el sistema **deberá** convertirla en filas editables antes de guardar. Una línea que no se entienda se señala y no se guarda (RF-66). | Tests de `paste.ts` con ejemplos de cada separador, encabezados «Día 1»/«DÍA 2:» y líneas inválidas. |
| R16 | El sistema **deberá** permitir crear, renombrar y eliminar países (código ISO de 2 letras), aerolíneas (código IATA y color de respaldo), categorías de hotel, tours opcionales, destinos, orígenes y navieras. Las banderas y los logos solo usan copias propias o una insignia con el código; no hay ninguna URL de terceros (RF-67). | Tests de `catalogs.ts`: alta, duplicado (`validation`), en uso al borrar (`conflict`), rol sin permiso. `grep -rniE "flagcdn\|kiwi\.com" src` sin resultados. |
| R17 | **Cuando** se añada un tour opcional en el editor, el sistema **deberá** permitir elegirlo del catálogo o crearlo allí mismo; al crearlo, se guarda también en el catálogo (RF-67). | Test de `blocks.ts`: tour nuevo → fila en `tour_catalog` y en `optional_tours` en la misma transacción. |
| R18 | El sistema **deberá** ofrecer un panel de automatizaciones con el historial de cupos de cada salida (origen, autor o proceso, antes y después) y las retiradas automáticas recientes. El menú **deberá** mostrar una insignia con las salidas que se retiran en ≤ 7 días (RF-48). | Tests de `board.ts`: el recuento de la insignia coincide con la pestaña «Próximas a retirarse»; el panel lista `state_changes` con origen `automatico` en orden descendente. |
| R19 | **Si** el rol es Marketing, **entonces** el sistema **deberá** mostrar Inicio, Programas y catálogos en modo lectura, y el servidor **deberá** rechazar cualquier escritura de esta spec con `forbidden` (RF-25 a RF-27). | Tabla de tests rol × acción para cada action nueva. `src/app/admin/guard.test.ts` en verde. |
| R20 | Todas las pantallas de esta spec **deberán** poder usarse solo con teclado, ser usables desde 360 px de ancho y tomar todos los valores visuales de los tokens (constitución, arts. 17 y siguientes). | Evidencia en el PR: recorrido con teclado y capturas a 360 px. `npm run lint` en verde. La revisión de UX/UI no encuentra valores sueltos. |

## 3. No debe cambiar
- El esquema, las reglas (`rules.ts`, `time.ts`) y las firmas exportadas de la 002, salvo lo que añade la migración `0003` (§6). Las funciones nuevas son **aditivas**; ninguna firma existente cambia.
- El contrato público `GET /api/programas/[codigo]` (`docs/specs/002-modelo-contenido/api.md`): `ProgramJson` no gana campos en esta spec.
- Login, sesiones y `guard.test.ts` (001b).
- `docs/diseno/**` y `docs/producto/**`.

## 4. Fuera de alcance
| Fuera | Va en |
|---|---|
| Importar y exportar CSV; flujo «Importar Word» (aquí solo el acceso) | 011 |
| Subida de medios, galería, Biblioteca Visual, imagen principal, fotos del itinerario, experiencias de pasajeros, modo «Imagen» del recurso visual, subir bandera o logo propio | 005 (servidor) y 010 (interfaz) |
| Documentos descargables Word, PDF y contenido para redes del bloque 3 | 006 |
| Plantillas globales, vigencia de cupos, usuarios y auditoría | 008 |
| Pantalla de promociones (aquí solo se asignan) | 010 |
| Card y detalle públicos (aquí se reutilizan en la vista previa) | 003 y 004 |

## 5. Inventario de reutilización
| Necesidad | Búsqueda | Existe | Ruta | Decisión |
|---|---|---|---|---|
| Acciones de programa, salida, cupo y estado | `graphify query "clonar programa"` | Sí | `src/app/admin/programas/actions.ts`, `src/lib/content/{programs,departures}.ts` | Reutilizar en la edición en línea y en el editor |
| Disponibilidad, fecha de retiro, vigencia de cupos, «Últimas plazas» | `graphify query "listado salidas tabla admin"` | Sí | `src/lib/content/rules.ts`, `time.ts` | Reutilizar; las pestañas se calculan con estas funciones |
| Asignación de promociones en lote | `graphify query "listado salidas tabla admin"` | Sí | `src/lib/content/promotions.ts` (`assignPromotion`) | Reutilizar en la acción en lote |
| Eliminación con recuento | `graphify query "clonar programa"` | Sí | `src/lib/content/delete.ts` | Reutilizar; se añaden las entidades nuevas |
| Serializar un programa | `graphify query "vista previa programa borrador"` | Sí | `src/lib/content/export.ts` (`serializeProgram`) | Reutilizar en la vista previa con otra carga de filas |
| Card y detalle públicos | `graphify query "vista previa programa borrador"` | No (003/004 pendientes) | — | La vista previa espera a 003 y 004 (P4) |
| Búsqueda global | `graphify query "busqueda global programas"` | No | — | Nueva `searchPrograms` con `ILIKE` y `unaccent` no confirmado (§6) |
| Catálogos con bandera y logo | `graphify query "catalogo paises aerolineas bandera logo"` | Parcial: tablas sin ISO, IATA ni imagen | `src/db/schema/taxonomy.ts` | Migración `0003` |
| Tabla, editor enriquecido, componentes | revisión de `package.json` | No | — | HTML nativo + Tailwind; sin dependencia nueva |

## 6. Diseño

### Prerrequisitos
| ID | Qué | Dueño | Ola |
|---|---|---|---|
| P1 | Dividir o no la spec (20 R, 19 tareas). **Decidido (Board, 2026-12-03):** no dividir y entregar por olas, como en la 002 | Board | antes de la 1 |
| P2 | Banderas y logos sin hotlinking. **Decidido (Board, 2026-12-03):** en la 009, código ISO/IATA + insignia con el código y color de respaldo; la imagen propia (`flag_key`, `logo_key` en R2) se sube con 005/010. Descartado: set de banderas SVG en el repo | Board | 1 |
| P3 | Bloques que dependen de medios (3 galería, 8 pasajeros, fotos del itinerario, modo «Imagen»). **Decidido (Board, 2026-12-03):** se ven con el aviso «Llega con la Biblioteca Visual» y cuentan como incompletos en X/9 hasta 005/010. «Destinos» del catálogo = tabla `zones` | Board | 1 |
| P4 | Card y detalle de 003 y 004 integrados en `develop` antes de la tarea de vista previa (T19) | Orquestador | 5 |

### Datos (migración `drizzle/0003_*`, aditiva)
- `countries` gana `iso2 char(2)`, único y nulable, y `flag_key text` nulable, que 005/010 rellenan.
- `airlines` gana `iata varchar(3)`, único y nulable, `color text` (hex, nulable) y `logo_key text` nulable.
- Tablas nuevas con la forma de `taxonomy()` (id, `name` único y auditoría):
  - `origins`. El editor sugiere sus nombres y guarda el texto en `programs.origin`, que no cambia.
  - `cruise_lines`.
- `tour_catalog`: `name` único, `body` y `amount numeric(10,2)` nulable. Al elegir un tour se **copia** a `optional_tours`; así el export no cambia y editar el catálogo no altera programas ya publicados.
- `programs` gana `cruise_line_id uuid` nulable, con FK RESTRICT a `cruise_lines`.
- `program_related`: `program_id` y `related_id`, ambos con FK CASCADE a `programs`, más `position`. La PK es el par. Si no hay filas, el modo es «Automático por destino».
- **Destinos = `zones`** (P3). Las ciudades no tienen catálogo: el editor sugiere las ciudades usadas en otros programas con los mismos países (`SELECT DISTINCT unnest(cities)`).
- El recurso visual del bloque 4 no gana columna: `embed_url` nulo es «Ocultar»; si no, el proveedor se deduce de la URL (Instagram, TikTok, Facebook, YouTube, Vimeo, MP4).

### Módulos (servidor, `src/lib/content`, solo servidor salvo `paste.ts` y `completeness`)
- `board.ts`:
  - `listDepartures({tab, zoneId, promotionId, month, q, group})` hace una consulta con su programa, zona y promoción. Las pestañas se calculan con `rules.ts` y el reloj de `time.ts`.
  - También están `indicators()`, `retiringSoonCount()` y `automationLog({days})`, que lee `quota_history` y `state_changes` (RF-48).
  - Volumen previsto: unos 70 programas y menos de 2.000 salidas (no confirmado). No hay paginación en el servidor; si se superan 2.000 filas, se revisa.
- `batch.ts`, todo en una transacción y todo o nada:
  - `updateQuotas(targets, quota, lastSeats?)` y `reviewQuotas(targets)`.
  - `retireDepartures(targets, reason)`.
  - `createDepartures(programId, dates[], common, publish)`. Si publica, escribe `state_changes` con el motivo «Alta rápida».
  - Cada cupo escribe `quota_history`, como en `updateQuota`. Se reutilizan `parseTargets` de `promotions.ts` y los parsers de `departures.ts`.
- `editor.ts`:
  - `getProgramForEditor(id)` devuelve el programa con todas las filas hijas, taxonomías, relacionados y su `version`.
  - `listPrograms()` devuelve completitud, salidas activas y precio mínimo. `searchPrograms(q)` busca con `ILIKE`; si `unaccent` no está disponible en Railway, se normaliza en JS (no confirmado).
  - `previewProgram(id)` carga las filas como `getPublishedProgramJson`, cuenta las salidas en borrador como publicadas y llama a `serializeProgram`.
  - `completeness(program)` es pura. Un bloque está listo si:
    1. Tiene título, días, noches, destino, al menos un país y una ciudad.
    2. Tiene al menos una salida no retirada.
    3. Tiene medios: nunca listo hasta 005/010 (P3).
    4. Tiene al menos un «incluye».
    5. Tiene al menos un día de itinerario.
    6. Tiene al menos una tarifa.
    7. Tiene al menos un tour o está marcado «sin tours» en `ux.md` (no confirmado: si no hay marca, cuenta como listo con 0 tours).
    8. Tiene medios: nunca listo hasta 005/010 (P3).
    9. Tiene las condiciones no vacías.
- `blocks.ts`: `saveBlock(programId, version, block, rows, actor)` sustituye las filas de un bloque y sube la `version` del programa. Bloques: `rates`, `supplements`, `hotels`, `itinerary`, `lists`, `tours`, `countries`, `categories`, `airlines`, `related`. Valida a mano, como `programs.ts`. Los tours nuevos se insertan antes en `tour_catalog` (R17).
- `clone.ts`: `cloneProgram(id, actor)` en una transacción. Usa `createProgram` y copia los hijos de `PROGRAM_PARTS` y `program_related`; las salidas pasan a borrador y no se copia el historial.
- `catalogs.ts`: `upsertCatalogItem(kind, id|null, data)` para `country | airline | hotelCategory | zone | category | origin | cruiseLine | tour`. El borrado sigue en `delete.ts`, con las entidades nuevas en `LEAVES`, y se cuentan las filas de `program_related` por los dos lados.
- `paste.ts`, puro y usable en el cliente: `splitItinerary(text)` y `parseTable(text)` (tabulador, `;` o `,`).

### Permisos
Las acciones nuevas usan las claves de `PERMISSIONS`:
- `programs.write`: bloques, clonar y relacionados.
- `rates.write`: tarifas, suplementos y hoteles.
- `departures.write` y `departures.state`: alta rápida y retirada.
- `quotas.write`: cupos en lote y confirmar.
- `taxonomies.write`: catálogos.

Leer exige sesión del CMS con cualquier rol. No hay claves nuevas.

### Tests
Vitest sobre la BD de test, como en la 002, para los módulos de servidor. Los componentes se prueban con los mismos tests de componente que `src/app/admin/page.test.tsx`. Cada tarea deja `npm run check` en verde.

### Mapa de código
`src/db/schema/*` → `src/lib/content/*` → `src/app/admin/**/actions.ts` → páginas en `src/app/admin/**`. `src/app` no importa `src/db`.
Rutas:
- `/admin`: Inicio.
- `/admin/programas`: listado.
- `/admin/programas/[id]`: editor.
- `/admin/programas/[id]/vista-previa`: vista previa.
- `/admin/catalogos/[tipo]`: catálogos.
- `/admin/automatizaciones`: panel RF-48.

## 7. Complejidad justificada
- **Sin dependencias nuevas.** La tabla es `<table>` con estado React. El texto largo usa `<textarea>`, porque el export ya es texto plano (R15 de 002). Los componentes salen de HTML + Tailwind + tokens. Si UX/UI pide una librería, va con un ADR aparte.
- **5 tablas o columnas nuevas** (`origins`, `cruise_lines`, `tour_catalog`, `program_related` y las columnas ISO/IATA): cada una la pide RF-67 o RF-31 (bloque 9), y ninguna tabla existente las cubre.
- **Sustituir filas por bloque** en vez de un CRUD por fila: un solo control de versión (el del programa) y una acción por bloque. Menos código y la misma garantía de ADR-005.

## 8. API (esbozo · Server Actions, nada público nuevo)
| Acción | Propósito | Permisos | Nuevo/cambia |
|---|---|---|---|
| `salidas/actions.ts`: `updateQuotasAction`, `reviewQuotasAction`, `retireDeparturesAction`, `createDeparturesAction` | Lote y alta rápida (R6–R8) | quotas.write · departures.state · departures.write | Nuevo |
| `programas/actions.ts`: `saveBlockAction`, `cloneProgramAction` | Editor y clonar (R10, R12, R17) | programs.write · rates.write | Nuevo (se añade al archivo) |
| `catalogos/actions.ts`: `upsertCatalogItemAction` | Catálogos (R16) | taxonomies.write | Nuevo |
| `delete.ts`: entidades `origin`, `cruiseLine`, `tour` | Borrar catálogos nuevos (R13, R16) | administrador | Aditivo |
| Lecturas (`board.ts`, `editor.ts`) | Server Components | sesión del CMS | Nuevo |
Los errores siguen siendo `conflict | forbidden | validation`; sus textos están en `ux.md`.

## 9. UX
La tarea T1 entrega `docs/specs/009-cms-gestion-programas/ux.md` con:
- Las vistas de las capturas 01–03, 05, 07–20 y 26–29, y sus estados: vacío, cargando, error, conflicto y solo lectura para Marketing.
- Los textos de los errores, de «oculta en la web» y del motivo fijo de «Publicar».
- El aviso de los bloques de medios.
- La navegación con teclado.

La tarea T2 fija los tokens en `src/app/globals.css` (`@theme` de Tailwind v4) y su ruta en `AGENTS.md`. El Arquitecto revisa las dos tareas.

## 10. Tareas
Perfil M: ≤ 8 ficheros y ≤ 400 líneas de diff por tarea (`drizzle/meta/*` no cuenta). El Auditor revisa todas las tareas de Backend; el Arquitecto revisa las de UX/UI y Frontend. Tamaño: S ≤ 150 líneas, M ≤ 400.

| ID | Tarea | Dueño | Tipo | Criterios | Archivos previstos | Verificación | Ola | Tamaño | Sensible |
|---|---|---|---|---|---|---|---|---|---|
| T1 | `ux.md` de la 009: vistas, estados, textos y teclado | UX/UI | ux | R2, R4, R9, R20 (textos) | `docs/specs/009-cms-gestion-programas/ux.md` | Revisión del Arquitecto; grep de R2 | 1 | M | No |
| T2 | Tokens de diseño del CMS y su ruta | UX/UI | ux | R20 | `src/app/globals.css`, `AGENTS.md` | `npm run check`; revisión del Arquitecto | 1 | S | No |
| T3 | Migración `0003`: ISO/IATA y claves de imagen, `origins`, `cruise_lines`, `tour_catalog`, `program_related`, `programs.cruise_line_id` | Backend | tarea | R12 (datos), R16, R17 (datos) | `src/db/schema/taxonomy.ts`, `src/db/schema/catalog.ts`, `src/db/schema.ts`, `src/db/schema.test.ts`, `drizzle/0003_*.sql`, `drizzle/meta/*` | `npm run db:migrate`; `npm run db:generate` sin diff; `npm test` | 1 | M | No |
| T4 | Lecturas de Inicio y del panel: `board.ts` | Backend | tarea | R1, R5, R18 | `src/lib/content/board.ts`, `board.test.ts` | `npm test` con `TZ=UTC` y `TZ=America/Lima` | 1 | M | No |
| T5 | Lote y alta rápida: `batch.ts` y `salidas/actions.ts` | Backend | tarea | R6, R7, R8, R19 | `src/lib/content/batch.ts`, `batch.test.ts`, `src/app/admin/salidas/actions.ts` | `npm test`; `guard.test.ts` en verde | 1 | M | Sí |
| T6 | Catálogos: `catalogs.ts`, entidades nuevas en `delete.ts` y `catalogos/actions.ts` | Backend | tarea | R16, R19 | `src/lib/content/catalogs.ts`, `catalogs.test.ts`, `delete.ts`, `delete.test.ts`, `src/app/admin/catalogos/actions.ts` | `npm test`; grep de R16 | 2 | M | Sí |
| T7 | Editor (lectura): `editor.ts` con listado, búsqueda, completitud y vista previa | Backend | tarea | R9 (regla), R11, R14 | `src/lib/content/editor.ts`, `editor.test.ts` | `npm test` | 2 | M | No |
| T8 | Bloques y pegado: `blocks.ts`, `paste.ts` y `saveBlockAction` | Backend | tarea | R10, R15, R17, R19 | `src/lib/content/blocks.ts`, `blocks.test.ts`, `paste.ts`, `paste.test.ts`, `src/app/admin/programas/actions.ts` | `npm test` | 2 | M | Sí |
| T9 | Shell: menú con insignia ≤ 7 días, barra superior con accesos | Frontend | tarea | R14 (accesos), R18 (insignia), R20 | `src/app/admin/layout.tsx`, `src/app/admin/_shell/*` (≤ 4), test | `npm run check`; capturas a 360 px | 2 | M | No |
| T10 | Inicio (lectura): indicadores, pestañas, filtros, vista plana o agrupada | Frontend | tarea | R1, R2, R19, R20 | `src/app/admin/page.tsx`, `page.test.tsx`, `src/app/admin/_inicio/*` (≤ 5) | `npm run check`; capturas | 2 | M | No |
| T11 | Clonar: `clone.ts` y `cloneProgramAction` | Backend | tarea | R12 | `src/lib/content/clone.ts`, `clone.test.ts`, `src/app/admin/programas/actions.ts` | `npm test` | 3 | S | No |
| T12 | Inicio: edición en línea, «Revisar» y cupo 0 | Frontend | tarea | R3, R4, R5 | `src/app/admin/_inicio/*` (celdas, ≤ 6), test | `npm run check` | 3 | M | No |
| T13 | Catálogos (interfaz) | Frontend | tarea | R16, R19, R20 | `src/app/admin/catalogos/[tipo]/page.tsx`, `_catalogos/*` (≤ 5), test | `npm run check`; capturas 26–29 | 3 | M | No |
| T14 | Listado de programas, búsqueda global y modal de eliminar | Frontend | tarea | R9 (X/9), R13, R14 | `src/app/admin/programas/page.tsx`, `_programas/*` (≤ 4), `src/app/admin/_shell/search.tsx`, test | `npm run check` | 3 | M | No |
| T15 | Inicio: barra de lote, retirar con motivo, alta rápida y duplicar | Frontend | tarea | R6, R7, R8 | `src/app/admin/_inicio/*` (lote y alta, ≤ 6), test | `npm run check` | 4 | M | No |
| T16 | Editor: cabecera, completitud, guardar y publicar, clonar y eliminar; bloques 1–3 (los demás quedan como stubs) | Frontend | tarea | R9, R13, R20 | `src/app/admin/programas/[id]/page.tsx`, `_editor/*` (≤ 6), test | `npm run check`; capturas 08–10 | 4 | M | No |
| T17 | Editor: bloques 4–6 con pegado de itinerario y de Excel | Frontend | tarea | R10, R15 | `_editor/block-4.tsx` a `block-6.tsx`, test | `npm run check`; capturas 11–13 | 5 | M | No |
| T18 | Editor: bloques 7–9 (tours del catálogo o nuevos, pasajeros con aviso, relacionados y condiciones) y panel de automatizaciones | Frontend | tarea | R10, R17, R18 | `_editor/block-7.tsx` a `block-9.tsx`, `src/app/admin/automatizaciones/page.tsx`, test | `npm run check`; capturas 14–16 | 5 | M | No |
| T19 | Vista previa con la card y el detalle de 003/004 | Frontend | tarea | R11 | `src/app/admin/programas/[id]/vista-previa/page.tsx`, test | `npm run check`; capturas 17–20 | 5 | S | No |

**Orden:**
1. **Ola 1 (en paralelo):**
   - UX/UI: T1 y T2.
   - Backend: T3, T4 y T5. No comparten ficheros.
   - Necesita P1, P2 y P3.
2. **Ola 2:**
   - Backend: T6 y T7 (necesitan T3) y T8 (necesita T3).
   - Frontend: T9 y T10 (necesitan T1, T2 y T4).
3. **Ola 3:**
   - T11, que va después de T8 porque comparte `programas/actions.ts`.
   - T12 y T13 (necesita T6).
   - T14 (necesita T7). Toca `_shell/search.tsx`, que es nuevo, y no el resto de `_shell`.
4. **Ola 4:**
   - T15, después de T12 porque comparte `_inicio`, y con T5.
   - T16, que necesita T7, T8 y T11.
5. **Ola 5:**
   - T17 y T18, sobre los stubs de T16, sin ficheros comunes.
   - T19, que necesita P4.

**Gotchas:**
- Publicar desde el editor o en línea pasa por `setProgramState`/`setDepartureState`, que exigen motivo: el motivo fijo está en `ux.md`. No se vuelve a «borrador» desde publicado; el selector en línea solo ofrece los cambios que la 002 permite.
- Una salida con cupo 0 no se puede reservar y desaparece de la web: en el CMS se ve como «oculta», nunca como «Agotado».
- `program_related` referencia programas por los dos lados: el recuento de `previewDelete` de un programa debe contar ambos lados, o la confirmación no coincidirá.
- Clonar consume un código MTPE aunque luego se borre el borrador (huecos aceptados, P3 de 002).
- «Hoy» y «≤ 7 días» se calculan en `settings.timezone`, nunca con la hora del navegador.

## Fuentes (consultadas el 2026-12-02)
- Requisitos: `docs/producto/requisitos.md` (RF citados y lista de descartes de MEG-56).
- Prototipo: `docs/diseno/cms/README.md`, §1 a §5, y capturas 01–03, 05, 07–20 y 26–29.
- Spec 002 y su contrato: `docs/specs/002-modelo-contenido/spec.md` y `api.md`. Código en `src/lib/content/*` y `src/app/admin/**/actions.ts` en `1c8bba6`.
- PostgreSQL 18, «unaccent»: https://www.postgresql.org/docs/18/unaccent.html. Es una extensión contrib; que Railway la permita está **no confirmado**, y por eso existe la alternativa en JS.
