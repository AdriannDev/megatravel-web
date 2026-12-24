# Spec 002 · Modelo de contenido y API

Estado: **aprobada** (Board, [MEG-66](/MEG/issues/MEG-66), 2026-12-01: decisiones P1 a P5)
Autor: Arquitecto · Requisitos que cubre: RF-11, RF-18, RF-20 a RF-23, RF-25 a RF-27, RF-30, RF-33, RF-35, RF-46, RF-47, RF-51 (Could), RF-57, el modelo de RF-58, RF-63, RF-69, RNF-04 y RNF-14 · ADR: ADR-001, ADR-002 y ADR-003 (aceptados), ADR-004 (aceptado: cron de retirada) y ADR-005 (aceptado: concurrencia optimista)

## 1. Problema y objetivo
La 001b dejó una base de datos que solo tiene usuarios y sesiones. Ninguna pantalla de la web (003, 004) ni del CMS (008, 009) puede avanzar sin un modelo de programas y salidas, sin reglas de disponibilidad y sin permisos sobre ese contenido.

Al terminar esta spec:
- Postgres guarda los programas con sus salidas, tarifas, suplementos, bloques tipados, taxonomías, promociones, el historial de cupos y la configuración global.
- Una sola función pura decide si una salida está disponible. El precio «desde», la retirada por anticipación, el cupo 0 y la retirada automática del programa usan esa función.
- Cada escritura pasa por una Server Action que comprueba el rol en el servidor. Solo el Administrador elimina, y antes ve qué se borra en cascada.
- Un segundo guardado sobre datos viejos falla con aviso; no pisa el primero.
- Un proceso diario retira lo que toca y deja constancia.
- Un programa publicado se exporta a JSON tipado, sin HTML.

No hay pantallas nuevas: la interfaz va en 008 y 009.

## 2. Requisitos
| ID | Requisito (EARS) | Criterio de aceptación |
|---|---|---|
| R1 | El sistema **deberá** guardar programas, salidas, tarifas por habitación, suplementos, bloques tipados (itinerario por días, incluye y no incluye, hoteles, tours opcionales, requisitos y condiciones), taxonomías, promociones, historial de cupos, cambios de estado y configuración global en tablas creadas por migraciones `drizzle/0001_*` y `drizzle/0002_*`, sin tocar `users` ni `sessions` (RF-30, RF-35). | `npm run db:migrate` sobre una BD vacía termina sin error; `npm run db:generate` no produce diff; `git diff main -- drizzle/0000_*` vacío; `src/db/schema.test.ts` comprueba tablas y columnas. |
| R2 | El sistema **deberá** usar solo los estados `borrador`, `publicado` y `retirado` en programas y salidas (RF-18). | Test: el enum vale exactamente esos 3 valores; ni «programado» ni «agotado» aparecen en `src/` (`grep -rniE "programado\|agotado" src/` sin resultados). |
| R3 | **Mientras** una salida esté `publicado`, su cupo sea nulo o mayor que 0 y la fecha de hoy en la zona de la agencia sea anterior a «fecha de salida − días de anticipación del programa», el sistema **deberá** considerarla disponible; en cualquier otro caso, no disponible (RF-20, RF-21). | Tests de `isDepartureAvailable` con la zona fija: día anterior al corte, día del corte, cupo 0, cupo nulo, salida retirada. |
| R4 | El sistema **deberá** calcular el precio «desde» de un programa como el menor precio en doble de sus salidas disponibles, y devolver nulo si no hay ninguna (RF-11). | Test de `fromPrice` con salidas mezcladas (disponibles, retiradas, cupo 0). |
| R5 | **Cuando** se ejecute el proceso de retirada, el sistema **deberá** pasar a `retirado` las salidas publicadas que ya no estén disponibles por fecha, y los programas publicados sin ninguna salida disponible, conservando todos sus datos y registrando cada cambio con origen `automatico` (RF-20, RF-22). | Test de `scripts/retire-departures.test.ts` sobre BD de test: estados finales, filas en `state_changes`, ninguna fila borrada. Ejecutarlo 2 veces seguidas da el mismo resultado. |
| R6 | **Cuando** Producto o el Administrador retire o republique a mano un programa o una salida, el sistema **deberá** exigir un motivo no vacío y registrar el cambio con origen `manual` y su autor (RF-23). | Test de la Server Action: sin motivo, error de validación y nada cambia; con motivo, fila en `state_changes`. |
| R7 | **Si** el rol de la sesión no tiene permiso para una acción, **entonces** el sistema **deberá** rechazarla en el servidor sin escribir nada: Marketing no escribe programas, salidas, tarifas, cupos ni taxonomías; Producto sí; el Administrador todo (RF-25, RF-26, RF-27). | Tabla de tests rol × acción en `src/lib/content/permissions.test.ts`; `src/app/admin/guard.test.ts` sigue en verde. |
| R8 | **Si** quien elimina un programa, salida, promoción o término de taxonomía no es Administrador, **entonces** el sistema **deberá** rechazarlo; **cuando** sea Administrador, el sistema **deberá** devolver primero el recuento de lo que se borra en cascada y borrar solo con una confirmación que repita ese recuento (modelo de RF-58). | Tests: Producto → rechazo; Administrador sin confirmación → solo recuento; con confirmación que no coincide → rechazo; con confirmación correcta → borrado. |
| R9 | **Cuando** dos guardados partan de la misma versión de un programa o una salida, el sistema **deberá** aceptar el primero y rechazar el segundo con un error de conflicto que no modifica nada (RF-33, ADR-005). | Test con dos escrituras sobre la misma `version`: la segunda devuelve `conflict` y la fila conserva los datos de la primera. |
| R10 | **Cuando** cambie el cupo de una salida, por edición manual o por la fuente externa, el sistema **deberá** guardar en la misma transacción una fila de historial con cupo anterior, cupo nuevo, fecha y hora, origen (`manual` o `drive`) y autor o proceso (RF-46, RF-47). | Test: un cambio de cupo crea exactamente 1 fila; si la escritura falla, no queda ni el cupo ni la fila. |
| R11 | **Mientras** hayan pasado más horas que la vigencia configurada (48 por defecto) desde la última revisión del cupo de una salida publicada, el sistema **deberá** marcarla como «cupo por revisar»; **cuando** se pulse «Revisar», **deberá** renovar la fecha de revisión sin cambiar el cupo (RF-63). | Tests de `quotaReviewStatus` en el límite de 48 h y de la acción `reviewQuota`. |
| R12 | El sistema **deberá** marcar «Últimas plazas» por salida a mano; **donde** la salida tenga un umbral, **deberá** marcarlo también cuando el cupo sea mayor que 0 y no supere ese umbral; nunca mostrará «Agotado» (RF-13, RF-51 Could). | Tests de `showsLastSeats`: manual, umbral, cupo 0 (no disponible, sin etiqueta). |
| R13 | **Cuando** se cree un programa, el sistema **deberá** exigir el código MTPE como entero positivo y único, y copiar las plantillas globales vigentes en sus campos de notas (RF-57). | Tests de `createProgram`: con código válido se guarda ese código; sin código, con 0, negativo, decimal o texto → `validation` y no se escribe nada; con un código ya usado → `DUPLICATE_CODE` y no se escribe nada; el texto inicial de las notas coincide con `settings`. |
| R14 | El sistema **deberá** guardar promociones con etiqueta, color y rango de fechas, y permitir asignarlas a una salida o a varias en una sola acción; **mientras** hoy, en la zona de la agencia, esté fuera del rango, la promoción no se mostrará (RF-69). | Tests: asignación individual y en lote (todo o nada), y `isPromotionActive` en los bordes del rango. |
| R15 | **Cuando** se pida un programa publicado por su código MTPE en `GET /api/programas/[codigo]`, el sistema **deberá** devolver JSON con campos tipados (texto plano, listas, números y fechas ISO), sin HTML, y solo con salidas disponibles; un programa no publicado responde 404 (RNF-04). | Test de la ruta: forma validada con el tipo exportado; ningún valor contiene `<`; borrador → 404. |
| R16 | El sistema **deberá** calcular toda fecha de corte (retirada, vigencia de cupos, vigencia de promociones) con una única zona horaria guardada en `settings.timezone` (RNF-14). | Los tests de R3, R11 y R14 corren con `TZ=UTC` y con la zona de la agencia, y dan el mismo resultado; `grep -rn "new Date()" src/lib/content` solo aparece en `time.ts`. |
| R17 | El sistema **deberá** calcular la fecha de regreso como «fecha de salida + (días del programa − 1)», sin guardarla (RF-30). | Test de `returnDate` con un programa de 14 días. |

## 3. No debe cambiar
- Tablas `users` y `sessions`, el enum `user_role` y `drizzle/0000_users_sessions.sql`. Si hiciera falta tocarlos, irá en una migración nueva con motivo en el PR.
- `src/lib/auth/**` (DAL, sesiones, contraseñas): solo se usa.
- `docs/diseno/**` y `docs/producto/**`.
- Las rutas y la sesión de `/admin` y `/login` de la 001b.

## 4. Fuera de alcance
| Fuera | Va en |
|---|---|
| Pantallas del CMS: Inicio, editor de 9 bloques, clonar, eliminar (interfaz), catálogos maestros, vigencia de cupos (interfaz), panel de automatizaciones (RF-48) | 009 |
| Usuarios, configuración global (interfaz de RF-60) y auditoría | 008 |
| Lectura del Drive de cupos: aquí solo existe el origen `drive` en el historial | spec de integración (no asignada; pendiente en roadmap) |
| Fotos, videos, galería y subidas (RF-56 medios); aquí solo se guarda la URL del embed | 005 |
| Adjuntos y documentos descargables | 006 |
| Listado y detalle públicos que consumen el JSON | 003 y 004 |
| Sensor de capas con dependency-cruiser (ADR-002 lo dejó para 001b o 002): la 001b ya importa `src/db` desde `src/app/admin/login/actions.ts`, y aplicarlo obliga a mover auth, que no debe cambiar | ADR propio al cerrar 002 (Arquitecto) |
| Estado «programado», bloques libres y «Agotado» | Descartados por el Board |

## 5. Inventario de reutilización
Sin grafo de código; búsqueda con `grep -rn` en `src/` y `scripts/` (2026-12-01).
| Necesidad | Búsqueda | Existe | Ruta | Decisión |
|---|---|---|---|---|
| Sesión y rol en el servidor | `requireRole` | Sí | `src/lib/auth/dal.ts` | Reutilizar en cada Server Action |
| Cliente de BD | `drizzle(` | Sí | `src/db/` | Reutilizar |
| Esquema y migraciones | `pgTable` | Sí | `src/db/schema.ts`, `drizzle/` | Ampliar con un fichero por dominio |
| Sensor de guardas en el CMS | `guard.test` | Sí | `src/app/admin/guard.test.ts` | Reutilizar; cubre las acciones nuevas |
| Script ejecutable con BD | `scripts/` | Sí | `scripts/admin-create.ts` | Mismo patrón para el cron |
| Zona horaria y fechas | `Intl`, `Temporal` | No | — | `Intl.DateTimeFormat` nativo en `time.ts`; sin librería |
| Validación de entrada | `zod`, `VALIDATION_ERROR` | Sí, a mano | `src/app/admin/login/actions.ts` | Mismo patrón: comprobación a mano y error tipado. Sin dependencia nueva |

## 6. Diseño

### Prerrequisitos
| ID | Qué | Dueño | Ola |
|---|---|---|---|
| P1 | ~~Decidir si la spec se divide~~ **Resuelto:** no se divide; se entrega por olas | Board | antes de la 1 |
| P2 | ~~Zona horaria de la agencia~~ **Resuelto:** `America/Lima` | Board | 1 |
| P3 | ~~Primer código MTPE~~ **Sustituida** por la decisión del Board en MEG-93 (comentario 2adccc04): los códigos MTPE ya existen y los asigna la empresa (formato `MTPE-10038`, número `10038`). El CMS no los genera; `createProgram` recibe el código como dato obligatorio (R13, migración `0004`) | Board | 2 |
| P4 | ~~Aprobar ADR-005~~ **Resuelto:** aceptado | Board | 2 |
| P5 | ~~Aprobar ADR-004~~ **Resuelto:** aceptado; el Board pide implementar el cron (T7 y T8) | Board | 3 |
| P6 | Crear el servicio cron en `develop` y `production`, con `DATABASE_URL` referenciada | DevOps (acceso a Railway) | 3 |

### Datos
Ficheros: `src/db/schema.ts` reexporta `src/db/schema/catalog.ts` (programas y salidas) y `src/db/schema/taxonomy.ts` (taxonomías y promociones). Todas las tablas llevan `created_at`, `updated_at`, `created_by` y `updated_by` (FK a `users`, `ON DELETE SET NULL`).

- `programs`: `id`; `mtpe_code` int obligatorio y único, sin valor por defecto: lo asigna la empresa (R13, P3); `state` (`content_state`); `title`; `days`, `nights`; `retirement_lead_days` int ≥ 0; `zone_id`; `cities` text[] ordenado; `is_cruise`; `flight_label`, `air_route`; `meganet_url`, `cafe_url`; `featured_label`; `origin` (no se muestra en el CMS principal); `notes_keep_in_mind`, `notes_conditions` (copiadas de plantillas, R13); `embed_url`; `version` int.
- `departures`: `id`; `program_id` (FK, cascada); `date` (date, sin hora); `quota` int nulo = no informado; `quota_visible`; `last_seats` bool; `last_seats_threshold` int nulo (RF-51); `price_double` numeric(10,2) (precio de referencia de RF-11); `price_previous` numeric nulo; `state`; `promotion_id` nulo; `quota_reviewed_at` timestamptz; `version` int.
- `program_rates` (etiqueta libre de habitación, importe, posición) y `supplements` (etiqueta, importe, posición). La etiqueta es texto libre, como en la captura 13, para no fijar tipos de habitación.
- Bloques tipados: `itinerary_days` (día, título, texto plano), `program_list_items` (tipo `incluye`/`no_incluye`/`requisito`/`condicion`, texto, posición), `program_hotels` (país, ciudad, hotel, categoría de hotel), `optional_tours` (nombre, texto, importe nulo).
- Taxonomías: `zones`, `countries`, `categories`, `airlines`, `hotel_categories`; puentes `program_countries`, `program_categories`, `program_airlines`.
- `promotions`: etiqueta, color hex, `starts_on`, `ends_on` (date).
- `quota_history`: `departure_id`, `old_quota`, `new_quota`, `changed_at`, `source` (`manual`/`drive`), `actor` (usuario o nombre del proceso).
- `state_changes`: entidad (`program`/`departure`), id, estado anterior y nuevo, `reason`, `source` (`manual`/`automatico`), `actor`, `changed_at`. Es el registro que leerá el panel de RF-48 en 009.
- `settings`: fila única (`id = 1` con check): `timezone`, `quota_validity_hours` (48), plantillas globales de notas, WhatsApp y aviso legal.

**Reversión de `0004`** (runbook, «Migraciones»). Un build anterior a `0004` crea programas sin código y falla con `23502` tras `0004`. Para volver a él:
1. Ejecuta `drizzle/rollback/0004_mtpe_code_assigned.down.sql` en una transacción, **antes** del rollback de la app. Bloquea `programs` hasta el commit, así que un alta en curso termina antes o espera. Restaura un valor por defecto que sigue tras el mayor `mtpe_code`, salta los códigos ya usados y los reservados por altas en curso (bloqueo transaccional por código) y, al llegar a 2 147 483 647, vuelve al menor libre. No toca ningún programa y borra el registro de `0004` en `drizzle.__drizzle_migrations`. Mientras tanto, el build nuevo sigue funcionando porque siempre envía el código, y el anterior no repite ni colisiona con los códigos que este cree.
2. Haz el rollback de la app en Railway.
3. El siguiente despliegue con `0004` la vuelve a aplicar en el pre-deploy y limpia la secuencia, funciones y trigger de reversión.

`schema.test.ts` prueba los tres pasos en una base aparte, también con el código máximo, con un alta concurrente durante la reversión y con un alta explícita sin confirmar tras revertir.

### Módulos
- `src/lib/content/time.ts`: `todayIn(tz)` y `hoursSince` con `Intl.DateTimeFormat`. Es el único sitio que lee el reloj, y recibe `now` inyectable para tests.
- `src/lib/content/rules.ts` (puras, sin BD): `isDepartureAvailable`, `retirementDate`, `returnDate`, `fromPrice`, `showsLastSeats`, `quotaReviewStatus`, `isPromotionActive`.
- `src/lib/content/permissions.ts`: mapa acción → roles y `assertCan(action)`, que llama a `requireRole`.
- `src/lib/content/programs.ts`, `departures.ts`, `promotions.ts`, `delete.ts`: acceso a datos. Toda escritura con `version` hace `UPDATE … WHERE id = $1 AND version = $2` y devuelve `conflict` si afecta 0 filas (ADR-005).
- `src/lib/content/export.ts`: tipo `ProgramJson` y serializador.
- Server Actions en `src/app/admin/programas/actions.ts` y `src/app/admin/promociones/actions.ts`; la ruta pública `src/app/api/programas/[codigo]/route.ts`.
- `scripts/retire-departures.ts`: el proceso de ADR-004. Abre la BD, retira en una transacción y termina con código 0, o 1 si hay error.

### Tests
Vitest. Las reglas puras, sin BD. Acceso a datos y script contra el Postgres de test de la 001b. Fechas con `now` inyectado y zona fija.

### Mapa de código
`src/db/schema/*` → `src/lib/content/*` → `src/app/admin/**/actions.ts`, `src/app/api/**` y `scripts/*`. El código nuevo de `src/app` importa `src/lib/content`, no `src/db`; no hay sensor que lo obligue (§4).

## 7. Complejidad justificada
| Excepción | Motivo | Alternativa descartada | ADR |
|---|---|---|---|
| Servicio cron nuevo en Railway | RF-22 cambia estado sin que nadie entre al CMS y RF-48 necesita registro de lo retirado | Calcular solo al leer: cubre RF-20 pero no deja estado ni registro; cron externo: otra credencial | ADR-004 |
| Columna `version` en programas y salidas | RF-33 pide avisar del segundo guardado | Bloqueo al abrir el editor: deja bloqueos huérfanos; «último gana»: incumple RF-33 | ADR-005 |

## 8. API (esbozo)
| Método y ruta | Propósito | Permisos | Nuevo/cambia |
|---|---|---|---|
| Action `createProgram`, `updateProgram(id, version, datos)` | Alta (código MTPE obligatorio; repetido → `DUPLICATE_CODE`; plantillas) y edición con versión | producto, administrador | Nuevo |
| Action `setProgramState`, `setDepartureState(id, estado, motivo)` | Retirar o republicar a mano | producto, administrador | Nuevo |
| Action `upsertDeparture`, `updateQuota`, `reviewQuota` | Salidas, cupo con historial y revisión | producto, administrador | Nuevo |
| Action `upsertPromotion`, `assignPromotion(ids[], promoId)` | Promociones, una o en lote | marketing, producto, administrador (no confirmado: RF-25 da promociones a Marketing y RF-69 las asigna a salidas) | Nuevo |
| Action `previewDelete(entidad, id)`, `confirmDelete(entidad, id, recuento)` | Recuento de cascada y borrado | administrador | Nuevo |
| `GET /api/programas/[codigo]` | JSON tipado de un programa publicado | público | Nuevo |

El contrato se documenta en `docs/specs/002-modelo-contenido/api.md` (T9).

## 9. UX
Sin pantallas. Los errores de las acciones (`conflict`, `forbidden`, `validation` y, en el alta, `DUPLICATE_CODE`) son valores tipados que 008 y 009 traducen a mensajes.

## 10. Tareas
Perfil M: ≤ 8 ficheros y ≤ 400 líneas de diff por tarea. Los ficheros generados por `drizzle-kit` (`drizzle/meta/*`) no cuentan en las líneas. El Auditor revisa todas las tareas de Backend; el Arquitecto revisa DevOps.

| ID | Tarea | Dueño | Tipo | Criterios | Archivos previstos | Verificación | Ola | Sensible |
|---|---|---|---|---|---|---|---|---|
| T1 | Esquema de catálogo: `programs`, `departures`, tarifas, suplementos, bloques tipados, `quota_history`, `state_changes`, `settings`, secuencia MTPE y migración `0001` | Backend | tarea | R1, R2, R17 (tipos) | `src/db/schema.ts`, `src/db/schema/catalog.ts`, `src/db/schema.test.ts`, `drizzle/0001_*.sql`, `drizzle/meta/*` | `npm run db:migrate`, `npm run db:generate` sin diff, `npm test` | 1 | No |
| T2 | Reglas puras y tiempo: `time.ts` y `rules.ts` con sus tests | Backend | tarea | R3, R4, R11, R12, R14 (regla), R16, R17 | `src/lib/content/time.ts`, `time.test.ts`, `rules.ts`, `rules.test.ts` | `npm test` con `TZ=UTC` y con `TZ=America/Lima` | 1 | No |
| T3 | Esquema de taxonomías y promociones, puentes y migración `0002`, que añade las FK `programs.zone_id` y `departures.promotion_id` (T1 deja esas columnas sin FK) | Backend | tarea | R1, R14 (datos) | `src/db/schema.ts`, `src/db/schema/taxonomy.ts`, `src/db/schema.test.ts`, `drizzle/0002_*.sql`, `drizzle/meta/*` | Igual que T1 | 2 | No |
| T4 | Permisos y programas: `permissions.ts`, `programs.ts` (alta con MTPE y plantillas, edición con versión, estado manual con motivo) y sus actions | Backend | tarea | R6, R7, R9, R13 | `src/lib/content/permissions.ts`, `permissions.test.ts`, `programs.ts`, `programs.test.ts`, `src/app/admin/programas/actions.ts` | `npm test`; `guard.test.ts` en verde | 2 | Sí |
| T5 | Salidas y cupos: alta y edición con versión, `updateQuota` con historial en transacción, `reviewQuota`, «Últimas plazas» | Backend | tarea | R9, R10, R11, R12 | `src/lib/content/departures.ts`, `departures.test.ts`, `src/app/admin/programas/actions.ts` | `npm test` | 3 | Sí |
| T6 | Promociones y eliminación: `promotions.ts` (asignación en lote todo o nada) y `delete.ts` (recuento y confirmación) | Backend | tarea | R8, R14 | `src/lib/content/promotions.ts`, `promotions.test.ts`, `delete.ts`, `delete.test.ts`, `src/app/admin/promociones/actions.ts`, `src/app/admin/programas/actions.ts` | `npm test` | 3 | Sí |
| T7 | Proceso de retirada `scripts/retire-departures.ts`, idempotente y con registro | Backend | tarea | R5 | `scripts/retire-departures.ts`, `scripts/retire-departures.test.ts`, `package.json` | `npm test`; ejecución local 2 veces | 3 | No |
| T8 | Servicio cron en Railway según ADR-004 (`develop` y `production`), con alerta si falla | DevOps | tarea | R5 en entorno | `railway.cron.json` o configuración en Railway (no confirmado), `AGENTS.md` | Ejecución manual en `develop` y fila en `state_changes` | 4 | No |
| T9 | Exportación JSON y contrato | Backend | tarea | R15 | `src/lib/content/export.ts`, `export.test.ts`, `src/app/api/programas/[codigo]/route.ts`, `route.test.ts`, `docs/specs/002-modelo-contenido/api.md` | `npm test`; `curl` a la preview: 200 publicado y 404 borrador | 4 | No |

**Orden:**
1. Ola 1 (en paralelo): T1 y T2. P1 y P2 ya están resueltos.
2. Ola 2: T3 y T4. Necesitan T1; T4 además T2, P3 y P4. T4 y T3 no comparten ficheros salvo `schema.ts`, que T4 no toca.
3. Ola 3: T5 y T6 (comparten `src/app/admin/programas/actions.ts`: T6 empieza después de integrar T5), y T7 en paralelo.
4. Ola 4: T8 (tras T7; P5 resuelto) y T9. DevOps puede preparar P6 desde la ola 1.

**Gotchas:**
- La fecha de salida es `date`, sin hora. El corte se compara con «hoy en la zona de la agencia», nunca con `now()` del servidor (que corre en UTC).
- El cron corre en UTC y puede saltarse una ejecución si la anterior sigue en marcha. Por eso la web filtra siempre con `isDepartureAvailable` al leer, y el cron solo persiste el estado y el registro.
- `drizzle/meta/*` lo genera `drizzle-kit`: no se edita a mano.
- Cupo nulo significa «no informado» y la salida sigue disponible; cupo 0 la oculta (RF-21).

## Fuentes (consultadas el 2026-12-01)
- Railway, «Cron Jobs»: https://docs.railway.com/reference/cron-jobs. Horario en UTC, mínimo 5 minutos entre ejecuciones, el servicio debe terminar al acabar y se salta la ejecución si la anterior sigue en marcha. Requisitos de plan o precio: no confirmado.
- Requisitos: `docs/producto/requisitos.md` (RF y RNF citados). Capturas 05 y 13 del prototipo (`docs/diseno/`).
