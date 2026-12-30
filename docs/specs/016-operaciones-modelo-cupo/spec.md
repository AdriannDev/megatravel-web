# Spec 016 · Operaciones: modelo, reglas y cupo

Estado: **aprobada** por el responsable (2026-12-11)
Diseño de origen: `docs/superpowers/specs/2026-12-11-prototipo-fidelidad-y-operaciones-design.md` (§4 a §7, §13).
Referencia: `prototipos-mega-web` @ `7ab149e` — `operaciones-next/lib/operations.ts`, `lib/cms-operations.ts`, `components/{editors,departure-detail,consolidated,operations-views,operations-notices}.tsx`.
Depende de: spec 015 (migración `0009`). ADR: **ADR-008 (almacenamiento privado de adjuntos) propuesto con esta spec**. Plan: `docs/superpowers/plans/2026-12-11-016-operaciones-modelo-cupo.md`. Sin dependencias npm nuevas.

## 1. Problema y objetivo

Reservas controla en un Excel los bloqueos, cupos, reservas, pasajeros y plazos. El diseño aprobado lo traslada a Operaciones (`/admin/operaciones`) y le da el control del cupo que muestra la web. Esta spec construye **solo el modelo, las reglas y su integración con el CMS** (sin las pantallas de Operaciones, que llegan con la spec 019):

- Tablas de Operaciones y su lógica en `src/lib/operations/`.
- El cupo que ve la web pasa a calcularse desde Operaciones.
- El CMS deja de editar el cupo directamente: pide el cupo inicial al crear salidas y registra los cambios como movimientos.
- Cerrar o anular en Operaciones retira la salida de la web; reabrir la republica.

## 2. Modelo

Migración `drizzle/0010_operaciones.sql` (tras la `0009` de la spec 015). Todas las tablas nuevas con `audit()` y FK a `departures.id` `ON DELETE RESTRICT`.

| Tabla | Columnas | Notas |
|---|---|---|
| `departure_operations` | PK/FK `departure_id`; `type` enum `bloqueo`/`tarifa_publicada`; `op_state` enum `abierta`/`reduccion`/`cerrada`/`anulada`; `state_reason` (obligatorio si cerrada o anulada); `initial_quota` int `0..9999`; `last_seats_threshold` int `>= 0` default `3`; `internal_price` numeric(10,2) nulo; `air_lead_days`, `pt_lead_days` int `>= 0` nulos; `pt` y `pt_qty` texto libre nulo, hasta 80 caracteres (`pt_qty` era int hasta la migración 0022); `version` | 1 fila por salida, creada en la misma transacción que la salida. |
| `quota_movements` | `departure_id`; `kind` enum `ampliacion`/`devuelto`/`no_devuelto`; `delta` int (`ampliacion > 0`, `devuelto < 0`, `no_devuelto = 0`); `reason` ≤ 380 obligatorio; `origin` enum `operaciones`/`cms` | Solo inserción. |
| `operation_deadlines` | `departure_id`; `label` ≤ 80; `due_on` date; `resolution` ≤ 550; `closed_at`, `closed_by`; `version` | Plazos adicionales. El T/L aéreo no se guarda: se calcula. Las acciones sobre el T/L aéreo se guardan como fila con `label = 'T/L aéreo'` y `due_on` calculado. |
| `bookings` | `departure_id`; `advisor`, `agency` (obligatorio), `agency_city` ≤ 80; `external_id` ≤ 50; `booked_on` date; `status` enum `activa`/`anulada`; `reservation_status` ≤ 500; `cancel_reason`, `cancelled_at`, `cancelled_by`; `version` | Nunca se borra. |
| `passengers` | `booking_id`; `name` ≤ 100 obligatorio; `title` enum `MR`/`MRS`/`CHD`/`INF`; `birth_date`; `passport` ≤ 35; `passport_expires`; `passport_status` enum `pendiente`/`ok`/`vencido`; `room` ≤ 80; `assist_card` enum `pendiente`/`emitida`; `document`; `observations`; `advisor`; `status` enum `activo`/`anulado`; `cancel_reason`, `cancelled_at`, `cancelled_by`; `version` | Anulación por pasajero; nunca se borra. |
| `operation_notes` | `departure_id`; `body` ≤ 1500; autor = `created_by` | |
| `operation_attachments` | `departure_id`; `storage_key` (privado); `name`; `mime` (`image/jpeg`); `bytes`; `width`, `height` | Imágenes por salida (como el prototipo). |
| `operation_audit` | `entity` (`booking`/`passenger`/`movement`/`deadline`/`note`/`attachment`/`operation`); `entity_id`; `action` (`alta`/`cambio`/`anulacion`/`cierre`); `actor`; `at`; `before`, `after` jsonb | Una fila por cambio, en la misma transacción. |
| `alert_reads` | PK (`user_id`, `alert_key`); `read_at` | Avisos leídos por usuario. |

Cambios en tablas existentes:
- `quota_source` y `state_change_source` añaden `operaciones`.
- `departures.quota` pasa a `NOT NULL` (derivado, ver §3).
- Se borran `departures.last_seats_threshold` (pasa a Operaciones), `departures.quota_reviewed_at` y `settings.quota_validity_hours` (se elimina la revisión de cupos).
- `departures.last_seats` se mantiene como **forzado manual** de «Últimos cupos».
- Datos actuales ficticios: la migración crea una fila de `departure_operations` por salida con `initial_quota = coalesce(quota, 0)`, tipo `bloqueo`, estado `abierta`.

## 3. Reglas

| Regla | Definición |
|---|---|
| Vendidos | Pasajeros `activo` de reservas `activa` (1 pasajero = 1 PAX). |
| Garantizadas | `initial_quota + Σ quota_movements.delta` (cupo inicial asignado por Producto más movimientos). |
| Disponibles | `max(0, garantizadas − vendidas)`; se muestran en cada fecha de salida. Se escribe en `departures.quota` en la misma transacción de cualquier cambio que lo afecte, con `version + 1`, fila en `quota_history` (`source = 'operaciones'`) e invalidación de `PUBLIC_CATALOG_TAG`. |
| Validaciones de cupo | El vigente nunca queda por debajo de lo vendido (rechazo `validation`). No se añaden pasajeros activos si superan el disponible ni si la salida está `cerrada`/`anulada`. Cupo máximo 9999. |
| Últimos cupos | Se muestra si `last_seats` (forzado) o `0 < disponible <= last_seats_threshold`. |
| Agotada | Disponible 0 → la salida no se muestra en la web. **El cron no retira el programa** por salidas agotadas: solo cuenta salidas futuras publicadas; si Operaciones libera cupo, la salida vuelve a verse. |
| Estado operativo | Cerrar o anular exige motivo y **retira la salida** de la web (`state = retirado`, `state_changes` con `source = 'operaciones'`). Reabrir (`abierta`/`reduccion`) la **republica** si su fecha de retiro no pasó. Mientras esté `cerrada`/`anulada`, el CMS no puede publicarla (`conflict` con mensaje). |
| Estatus derivado | `cerrada`/`anulada` manda; luego vigente ≤ 0 → «Sin cupo»; luego disponible 0 → «Vendido»; si no, el estado operativo. En operación = no cerrada ni anulada y fecha ≥ hoy. |
| T/L | `fecha de salida − N días calendario` (`air_lead_days`, `pt_lead_days`). |
| Alertas | Solo salidas `bloqueo` en operación con disponible > 0. Por días al T/L aéreo o a un plazo adicional abierto: negra < 0, roja 0–20, ámbar 21–60, gris 61–120, fuera > 120; atendida si el plazo está cerrado; «sin fecha límite» si no hay T/L aéreo. Clave de aviso = salida + plazo + nivel (un cambio de nivel vuelve a avisar). |
| Hoy | Fecha actual en `settings.timezone` (America/Lima). |
| Imágenes | JPG, PNG o WebP ≤ 5 MB; se reescalan a 1280 px y se guardan como JPEG calidad 0,83 en almacenamiento privado (ADR-008); se sirven con URL firmada de ≤ 300 s solo a roles con `bookings.view`. |

## 4. Permisos (se añaden a `PERMISSIONS`)

| Acción | Roles |
|---|---|
| `operations.view` | todos |
| `operations.write` (tipo, cupo inicial, umbral, tarifa, T/L, PT, plazos adicionales) | `producto`, `administrador` |
| `operations.movements` | `producto`, `reservas`, `administrador` |
| `operations.state` (cerrar, anular, reabrir) | `producto`, `administrador` |
| `bookings.view` (reservas, pasajeros, notas, imágenes) | `producto`, `reservas`, `ventas`, `administrador` |
| `bookings.write` (reservas, pasajeros, anulaciones, notas, imágenes, acciones sobre plazos) | `reservas`, `administrador` |
| `operations.alerts.read` | todos |

`quotas.write` desaparece (sustituida por `operations.movements` y `operations.write`).

## 5. Requisitos

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| R1 | La migración `0010` **deberá** crear el modelo de §2 y convertir los datos, sin tocar `0000`–`0009`. | `db:migrate` en BD vacía y sobre `0009` sin error; `db:generate` sin diff; `schema.test.ts` cubre enums, checks (`delta` por tipo, rangos, longitudes), FKs `RESTRICT` y la conversión. |
| R2 | `src/lib/operations/` **deberá** implementar las reglas de §3 como funciones puras (estatus, disponible, alertas, T/L) y operaciones transaccionales (datos internos, movimientos, reservas, pasajeros, anulaciones, plazos, notas, adjuntos, avisos leídos) con `version` (ADR-005), permisos de §4 y una fila de `operation_audit` por cambio. | Tests unitarios de reglas con fechas fijas en `America/Lima`; tests de integración por operación y rol (`forbidden` para Marketing en reservas, Producto solo lectura en reservas, Reservas sin `operations.write`); `version` obsoleta → `conflict`; auditoría con `before`/`after`. |
| R3 | Cada cambio que afecte el disponible **deberá** recalcular `departures.quota` en la misma transacción, subir `version`, escribir `quota_history` (`operaciones`) e invalidar la caché pública. | Test: reserva con 2 pasajeros en salida de cupo 10 → `departures.quota = 8`, historial y caché invalidada; anular 1 pasajero → 9; devolución que dejaría el vigente bajo lo vendido → `validation` sin cambios. |
| R4 | El CMS **deberá**: pedir cupo inicial obligatorio al crear salidas (alta manual, alta rápida, duplicar copia el inicial), registrar «Asignar cupo» y la edición de cupo como movimiento con motivo (`origin = 'cms'`), quitar «Confirmar cupos», la pestaña «Cupos por revisar» y el umbral de últimos cupos de sus formularios, conservar `quotaVisible` y el forzado `last_seats`, y rechazar publicar una salida cerrada o anulada en Operaciones. | Tests de `salidas/actions`, `programas/actions`, `batch.ts`, `departures.ts` y de las pantallas de Inicio y editor; grep sin `reviewQuota` ni `quotaReviewedAt` en `src/`. |
| R5 | El cron `retire-departures` **deberá** retirar programas solo cuando no les quedan salidas futuras publicadas (sin contar el cupo), y las salidas retiradas por cierre de Operaciones solo se republican desde Operaciones. | `scripts/retire-departures.test.ts`: programa con todas sus salidas agotadas sigue publicado; programa sin salidas futuras se retira. |
| R6 | Eliminar una salida con reservas **deberá** rechazarse (`conflict`), también en el borrado en cascada de un programa; clonar un programa **deberá** crear `departure_operations` para cada salida copiada con su cupo inicial, sin reservas, movimientos ni plazos. | Tests de `delete.ts` y `clone.ts`. |
| R7 | Los adjuntos **deberán** guardarse en almacenamiento privado según ADR-008 y servirse con URL firmada de ≤ 300 s solo a roles con `bookings.view`; nunca en el bucket público de medios. | Tests de `src/lib/operations/attachments.ts` con el cliente S3 simulado: clave privada, tipo y tamaño validados, URL firmada con caducidad, `forbidden` para Marketing. |

## 6. No debe cambiar

- El aspecto del CMS y de la web pública (salvo los controles de cupo indicados en R4).
- La matriz de la spec 014 salvo lo que añade y retira §4.
- Las pantallas de Operaciones (spec 019).

## 7. Decisiones de esta spec

- **D1 · Umbral de últimos cupos** por defecto 3 y comparación `<=` (prototipo y web actual).
- **D2 · Acciones sobre el T/L aéreo** se guardan como un plazo más (`label = 'T/L aéreo'`), en lugar de un mapa aparte como en el prototipo.
- **D3 · Sillas garantizadas, vendidas y disponibles** (definición del responsable, 2026-12-11). **Garantizadas** = las sillas que Producto asigna primero a la salida (el cupo inicial), ajustadas por los movimientos que Producto o Reservas registren cuando la aerolínea amplía o se devuelven sillas. **Vendidas** = las que registra Operaciones (pasajeros activos). **Disponibles** = garantizadas − vendidas; es el número que se muestra en cada fecha de salida en la web y en Operaciones. En todas las vistas, «Garantizadas» usa este valor (el prototipo a veces muestra solo el inicial).

## 8. Requisito previo del responsable

Crear en Cloudflare un bucket R2 **privado** para adjuntos de Operaciones (sin dominio público ni acceso `r2.dev`) y credenciales de lectura y escritura solo para ese bucket, y pasar los **nombres** de las variables (por ejemplo `R2_PRIVATE_BUCKET`, `R2_PRIVATE_ACCESS_KEY_ID`, `R2_PRIVATE_SECRET_ACCESS_KEY`) para añadirlos a `.env.example` y a Railway `develop`.
