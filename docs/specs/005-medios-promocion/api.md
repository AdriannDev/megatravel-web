# API · Spec 005 · Medios, banners y Mega Blog

Estado: **implementado** (T9 cerró el contrato con el código, 2026-12-06) · Fuente única: este archivo; tipos de servidor en `src/lib/media/*`

<!-- Contrato para Backend (005), Frontend público (005 / 003 Parte 2 / 004 Parte 2) y CMS (010). -->

## Endpoint: `POST /api/admin/medios/imagen`
- **Propósito:** subir una imagen a la Biblioteca Visual, validarla en servidor (magic bytes y límites), optimizarla a WebP sin EXIF en Cloudflare R2 y crear su fila en `media_assets` (R2, RF-36, RF-38).
- **Autenticación y permisos:** cookie de sesión válida (`validateSessionToken`). Carpetas `programas`, `tours_opcionales`, `experiencias_pasajeros`, `aerolineas`, `paises_banderas`: roles `marketing`, `producto`, `administrador` (`media.write`). Carpeta `banners`: solo `marketing`, `administrador` (`banners.write`).
- **Idempotencia / rate limit:** no idempotente (cada subida genera clave UUID nueva). Límite de cuerpo: 10 MB.
- **Compatibilidad:** Nuevo.

### Entrada (`multipart/form-data`)
| Dónde | Campo | Tipo | Requerido | Reglas |
|---|---|---|---|---|
| form | `file` | File | sí | JPEG, PNG, WebP o AVIF reales (validados por magic bytes); ≤ 10 MB; ≤ 40 MP; SVG prohibido |
| form | `folder` | enum string | sí | `programas` \| `tours_opcionales` \| `experiencias_pasajeros` \| `aerolineas` \| `paises_banderas` \| `banners` |
| form | `title` | string | sí | 1–160 caracteres (recortado) |
| form | `alt` | string | no | 0–240 caracteres (por defecto `""`) |
| form | `tags` | string (JSON array o CSV) | no | Máx. 15 etiquetas, 1–40 caracteres cada una, normalizadas en minúsculas |

### Respuesta correcta (`201`)
```json
{
  "data": {
    "id": "uuid",
    "folder": "programas",
    "kind": "image",
    "source": "r2",
    "objectKey": "develop/programas/550e8400-e29b-41d4-a716-446655440000.webp",
    "url": "https://media.bloqueosmegatravel.pe/develop/programas/550e8400-e29b-41d4-a716-446655440000.webp",
    "mimeType": "image/webp",
    "bytes": 84210,
    "width": 1200,
    "height": 800,
    "title": "Santorini y Crucero Egeo",
    "alt": "Vista de casas blancas en Santorini",
    "tags": ["grecia", "santorini"]
  }
}
```
- En la carpeta `banners`, el servidor recorta y redimensiona a **1200 × 675 px** (16:9, RF-39).

### Errores
| HTTP | `code` | Cuándo |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Carpeta desconocida, MIME/magic bytes no permitidos, imagen corrupta, SVG, píxeles > 40 MP o metadatos inválidos |
| 401 | `UNAUTHENTICATED` | Sin cookie de sesión o sesión expirada |
| 403 | `FORBIDDEN` | Rol sin permiso sobre la carpeta indicada (p. ej. Producto en carpeta `banners`) |
| 413 | `PAYLOAD_TOO_LARGE` | Archivo superior a 10 MB |
| 502 | `STORAGE_ERROR` | Fallo de escritura en R2 (sin escribir fila en BD ni exponer credenciales) |

Forma común: `{ "error": { "code": "…", "details": [] } }`.

---

## Server Actions · `src/app/admin/medios/actions.ts`
Todas comprueban sesión con `requireRole(...)` (compatible con `src/app/admin/guard.test.ts`) y devuelven datos o `{ error: "forbidden" | "validation" | "conflict" }`.

| Acción | Entrada principal | Respuesta correcta | Permisos |
|---|---|---|---|
| `requestVideoUploadAction` | `{ folder, mimeType: "video/mp4" \| "video/webm", bytes: 1..104857600 }` | `{ objectKey, uploadUrl, expiresInSeconds: 300, requiredHeaders: { "Content-Type", "Content-Length", "If-None-Match": "*" }, alreadyExistsStatus: 412 }` (R2 responde `412` si la clave ya existe) | `media.write` (`banners.write` si `folder === "banners"`) |
| `confirmVideoUploadAction` | `{ objectKey, folder, title, alt?, tags? }` | `{ id, objectKey, url, mimeType, bytes, kind: "video" }` (verifica `HeadObject` + magic bytes; si falla, borra el objeto en R2 y devuelve `validation`) | Igual que `requestVideoUploadAction` |
| `createExternalVideoAction` | `{ folder, externalUrl, title, alt?, tags? }` | `{ id, externalUrl, provider: "YouTube" \| "Vimeo", kind: "video", source: "external" }` | Igual que `requestVideoUploadAction` |
| `updateMediaAssetAction` | `{ id, title?, alt?, tags? }` | `{ id }` | `media.write` (`banners.write` si el activo está en `banners`) |
| `saveProgramMediaAction` | `{ programId, version, items: [{ mediaAssetId, slot, position, caption? }] }` | `{ version }` (sustituye `program_media` en transacción subiendo `programs.version`; versión vieja → `conflict`) | `program_media.write` (`marketing`, `producto`, `administrador`) |

---

## Server Actions · `src/app/admin/banners/actions.ts`
Cada acción recibe un solo objeto y llama a `requireRole(...PERMISSIONS[…])` antes de leer la entrada o la BD: sin sesión → redirect a `/admin/login`; `producto` → `{ error: "forbidden" }`. Errores tipados: `{ error: "forbidden" | "validation" | "conflict" }`. Permisos: `marketing` y `administrador` (`banners.write`; `setBannerStateAction` usa `banners.state`). Una escritura correcta invalida la caché pública (`invalidateOnSuccess`).

| Acción | Entrada principal | Respuesta correcta | Reglas clave |
|---|---|---|---|
| `createBannerAction` | `{ slot, title, subtitle?, mediaAssetId, linkUrl?, countdownEndsAt?, startsOn?, endsOn?, position? }` | `{ id, version: 1 }` | `mediaAssetId` existente: imagen de 1200 × 675 o `kind = "video"` (si no, `validation`); `linkUrl` `https://` sin credenciales o `/...` (nunca `//`, `http:` ni `javascript:`); fechas `YYYY-MM-DD` con `startsOn <= endsOn`; `countdownEndsAt` ISO 8601 `YYYY-MM-DDThh:mm[:ss[.sss]]` con fecha real y zona (`Z` o `±hh:mm` hasta `±14:00`), solo en `inicio_grilla`; `title` 1–160, `subtitle` ≤ 240, `position` ≥ 1 (por defecto 1); un campo desconocido es `validation`; nace en `borrador` |
| `updateBannerAction` | `{ id, version, ...campos de create }` | `{ id, version }` | Sustituye todos los campos editables (los omitidos vuelven a su valor por defecto) con las reglas de create; concurrencia optimista (ADR-005): versión distinta o banner inexistente → `conflict`, comprobado antes que `mediaAssetId` |
| `setBannerStateAction` | `{ id, version, state: "borrador" \| "publicado" \| "retirado" }` | `{ id, state, version }` | Concurrencia optimista; `banners.state`; no escribe en `state_changes` |
| `reorderBannersAction` | `{ slot, items: [{ id, version, position }] }` | `{ updated: number }` | Transacción todo o nada; ids distintos; banner inexistente, de otro `slot` o con versión vieja → `conflict`; cada fila sube `version`; bloquea las filas en orden de `id` (sin interbloqueos) |

---

## Server Action · `src/app/admin/mega-blog/actions.ts`
| Acción | Entrada | Respuesta correcta / Errores | Permisos |
|---|---|---|---|
| `syncMegaBlogAction` | (ninguna) | `{ status: "ok", itemsCount, syncedAt }` · Errores: `{ error: "forbidden" \| "rate_limited" \| "sync_failed" }` | `blog.sync` (`marketing`, `administrador`) |

- Límite de frecuencia manual: 60 s entre ejecuciones. Serializado con `pg_advisory_xact_lock`. Si falla la descarga/extracción HTML de `MEGA_BLOG_URL` o devuelve 0 artículos válidos, `blog_posts` no se modifica y se registra una fila `error` en `blog_sync_runs`. Cuando responde `status: "ok"`, invalida `PUBLIC_CATALOG_TAG` (`invalidatePublicCatalog()`, §11 T14a).

---

## Eliminación en dos pasos · `src/lib/content/delete.ts`
Solo rol `administrador` (RF-58). Extiende `previewDelete(entity, id, actor)` y `confirmDelete(entity, id, confirmation, actor)`:
- `entity = "mediaAsset"`: si `id` está referenciado en `program_media`, `banners`, `countries.flag_key` o `airlines.logo_key` → `{ error: "conflict" }`. Si está libre → `counts: { media_assets: 1 }`; tras `confirmDelete` elimina la fila en una transacción SQL corta y, **ya fuera de BD**, borra `object_key` en R2 (cuando `source === "r2"`).
- `entity = "banner"`: `counts: { banners: 1 }`; elimina la fila de `banners` conservando el activo en `media_assets`.

---

## Borrado de medios y confirmación de vídeo

Diseño adoptado para eliminar el agotamiento del pool (P1) y la carrera entre timeout de `DeleteObject` y `confirmVideoUpload` (P0) sin colas, workers, dependencias nuevas ni ADR adicional (`AGENTS.md` 4–5).

### 1. Prevención de reconfirmación: subida pendiente de un solo uso
En lugar de bloqueos de sesión (`pg_advisory_lock`) o lápidas permanentes, `requestVideoUpload` registra cada clave firmada en una tabla nueva y `confirmVideoUpload` la consume atómicamente una sola vez:

- **Tabla nueva (`src/db/schema/media.ts`):** `media_video_uploads`
  - `object_key text PRIMARY KEY`
  - `folder media_folder NOT NULL`
  - `mime_type text NOT NULL` (`CHECK (mime_type IN ('video/mp4', 'video/webm'))`)
  - `bytes integer NOT NULL` (`CHECK (bytes BETWEEN 1 AND 104857600)`)
  - `expires_at timestamptz NOT NULL` (**30 min** desde la firma, superior a los 300 s de la URL prefirmada `PUT` para cubrir subidas lentas de hasta 100 MB)
  - `created_by uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE`
  - `created_at timestamptz NOT NULL DEFAULT now()`
  - Índice `media_video_uploads_expires_at_idx` sobre `(expires_at)`.
- **Migración:** nueva migración estrictamente aditiva **`drizzle/0006_media_video_uploads.sql`** (generada con `npm run db:generate`), sin tocar `drizzle/0000_*`–`0005_*` (`0005_media.sql` ya está integrada en `windows/continuidad` y aplicada en bases locales; `0006` mantiene compatibilidad total con rollback de la app).
- **Flujo de consumo único:**
  1. `requestVideoUpload(raw, actor)` purga filas vencidas (`DELETE FROM media_video_uploads WHERE expires_at <= now()`), genera `${env}/${folder}/${randomUUID()}.{mp4|webm}`, firma el `PUT` con `If-None-Match: *` e inserta la fila en `media_video_uploads`.
  2. `confirmVideoUpload(raw, actor)` consulta primero (lectura corta en BD, sin bloqueo ni R2) si existe fila vigente en `media_video_uploads` para `(object_key, folder, created_by)` con `expires_at > now()`. Si no existe → `{ error: "validation" }` sin llamar a R2.
  3. **Fuera de BD**, verifica `headAndSniffObject(objectKey)`. Si el objeto no existe (404) → `{ error: "validation" }` conservando el ticket para reintento hasta `expires_at`. Si `mime`, `contentType` o `bytes` no coinciden con el ticket → borra primero el ticket en BD (impidiendo reutilizar la URL prefirmada de 300 s sobre esa clave), luego ejecuta `deleteMediaObject(objectKey)` fuera de BD y devuelve `{ error: "validation" }`.
  4. En una **transacción SQL corta** (sin llamadas a R2), ejecuta `DELETE FROM media_video_uploads WHERE object_key = $1 AND folder = $2 AND created_by = $3 AND expires_at > now() RETURNING object_key`. Solo si devuelve 1 fila inserta en `media_assets`; si devuelve 0 filas (otra confirmación concurrente ya la consumió o expiró), devuelve `{ error: "validation" }` sin borrar de R2.
- **Invariante P0:** toda fila existente en `media_assets` ya no tiene ticket en `media_video_uploads`. Tras `confirmDelete` —incluso si `DeleteObject` sigue en vuelo o excedió su timeout—, ninguna llamada a `confirmVideoUpload` puede volver a crear la fila. Se eliminan por completo `pg_advisory_lock`, `pg_advisory_xact_lock` y `objectKeyLockId`.
- **Objeto ausente en HEAD o GET:** un `404` o `NoSuchKey` de `HeadObject` o del `GetObject` de 64 bytes (el objeto desaparece entre ambas llamadas) cuenta como objeto ausente: `headAndSniffObject` devuelve `null` y `confirmVideoUpload` responde `{ error: "validation" }` conservando el ticket.
- **Límite conocido (P2, decisión del Board del 2026-12-06):** tras rechazar un vídeo inválido (paso 3), el `PUT` prefirmado sigue vigente hasta 300 s; una nueva subida del mismo editor con el tipo y el tamaño firmados puede dejar en R2 un objeto huérfano sin fila en `media_assets` ni ticket. No se corrige en código: lo limpiará el barrido de claves sin fila de T13.

### 2. Cero conexiones ni bloqueos durante R2 y manejo de fallos/lentitud
- **Sin conexión ni bloqueo en R2:** `confirmDelete("mediaAsset", ...)` elimina `getDb().$client.connect()` y los bloqueos consultivos; ejecuta una sola transacción SQL corta (`cascade(..., true)` + `DELETE FROM media_assets WHERE id = $1 RETURNING object_key`) que libera la conexión al pool antes de llamar a R2. Tampoco `confirmVideoUpload` mantiene transacciones ni conexiones abiertas durante `headAndSniffObject` o `deleteMediaObject`.
- **Acotado, reintento y huérfano registrado:** las llamadas a R2 (`deleteMediaObject`, `headAndSniffObject`) se acotan a **10 s** mediante `AbortController`/`AbortSignal` (limpiando el temporizador en `finally` y pasando `abortSignal` a `client.send` en `storage.ts`); los reintentos transitorios estándar de `@aws-sdk/client-s3` operan solo dentro de esa ventana de 10 s. Si `deleteMediaObject` falla o supera los 10 s tras confirmar el `DELETE` SQL:
  - **No se revierte** y `confirmDelete` devuelve `{ deleted: counts }` (sin referencias rotas y sin posibilidad de reconfirmación).
  - Se registra el **huérfano** en `stderr` con formato estable y sanitizado: `media_r2_delete_orphan key=<objectKey> error=<ErrorName>` (sin credenciales ni volcados crudos; `objectKey` es una ruta pública no sensible) para auditoría/limpieza operativa posterior. El mismo registro aplica si falla el `deleteMediaObject` de limpieza en `confirmVideoUpload`.

### 3. Presupuesto para implementación de Backend (sobre `675cc97`)
No requiere ADR ni dependencias nuevas. Estimación para fijar presupuesto del Board (**10 archivos** + `drizzle/meta/*` generados excluidos del cómputo de líneas según `spec.md` §10; **~240–290 líneas**, techo sugerido **≤ 320 líneas**):

| Archivo permitido | Cambio previsto | Líneas aprox. |
|---|---|---|
| `src/db/schema/media.ts` | Tabla `mediaVideoUploads` (`media_video_uploads`), checks, FK `users(id) ON DELETE CASCADE` e índice `expires_at` | ~20 |
| `drizzle/0006_media_video_uploads.sql` | Migración aditiva generada con `db:generate` (más `drizzle/meta/*` generados) | ~18 |
| `src/db/schema.test.ts` | Pruebas de PK, checks, índice y cascada de `media_video_uploads` | ~20 |
| `src/lib/media/storage.ts` | Parámetro opcional `signal?: AbortSignal` (defecto 10 s) en `deleteMediaObject` y `headAndSniffObject` | ~8 |
| `src/lib/media/storage.test.ts` | Verificación de `abortSignal` pasado a `S3Client.send` | ~10 |
| `src/lib/media/assets.ts` | Ticket en `requestVideoUpload(raw, actor)`; consumo único y R2 fuera de BD en `confirmVideoUpload`; retirar `objectKeyLockId` | ~55 |
| `src/lib/media/assets.test.ts` | Flujo real firmar → confirmar, consumo único concurrente, clave no registrada rechazada sin R2 y R2 fuera de BD | ~40 |
| `src/app/admin/medios/actions.ts` | Pasar `userId` a `requestVideoUpload` envuelto en `redactDbErrors` | ~6 |
| `src/lib/content/delete.ts` | Retirar conexión dedicada y `pg_advisory_lock`; `DELETE ... RETURNING object_key` corto, R2 acotado a 10 s fuera de BD y registro de huérfano | ~45 |
| `src/lib/content/delete.test.ts` | Pruebas de regresión P0 (timeout + confirmación) y P1 (> pool con R2 lento) | ~60 |

*Alternativa estricta ≤ 8 archivos (Perfil M sin ampliación):* omitir `storage.ts` y `storage.test.ts` (~220–270 líneas), acotando el timeout solo en `delete.ts`/`assets.ts`; se recomienda incluirlos para cancelar el socket HTTP real contra R2.

### 4. Pruebas que deben fallar hoy sobre `675cc97`
1. **Carrera de timeout con confirmación (`delete.test.ts`, P0):** con un vídeo en `media_assets` (y/o creado vía `requestVideoUpload` + `confirmVideoUpload`) e `inR2 = true`, mockear `deleteMediaObject` para que permanezca pendiente más allá del timeout de 10 s hasta resolver una promesa diferida `finishR2`. Al vencer el timeout, `confirmDelete` devuelve `{ deleted: { media_assets: 1 } }` con `inR2 = true`; acto seguido (antes de `finishR2`) se invoca `confirmVideoUpload` con la misma `objectKey` y después se resuelve `finishR2` (`inR2 = false`).
   - *Fallo hoy en `675cc97`:* al vencer el timeout se libera `pg_advisory_lock` mientras `DeleteObject` sigue en vuelo; `confirmVideoUpload` recrea la fila (`media_assets = 1`) y `finishR2` borra su objeto en R2.
   - *Resultado esperado:* `confirmVideoUpload` responde `{ error: "validation" }` sin llamar a `headAndSniffObject`, `media_assets` queda en `0` y `stderr` registra `media_r2_delete_orphan`.
2. **Más borrados concurrentes que conexiones del pool con R2 lento (`delete.test.ts`, P1):** insertar `N = 12` (o `14`, > pool de 10 conexiones con `connectionTimeoutMillis: 3_000`) activos R2 y lanzar `confirmDelete` en paralelo con `deleteMediaObject` retenido en una barrera hasta que las `N` llamadas entren simultáneamente (tope de seguridad > 3 s, p. ej. 4 s) mientras se ejecuta una consulta SQL concurrente (`SELECT 1`).
   - *Fallo hoy en `675cc97`:* solo 10 borrados adquieren conexión y entran en `deleteMediaObject`; los restantes y `SELECT 1` fallan a los 3 s con timeout de conexión (el test actual de 200 ms no alcanza los 3 s).
   - *Resultado esperado:* las `N` llamadas entran en paralelo a `deleteMediaObject`, `SELECT 1` completa sin espera y todos los borrados devuelven `{ deleted: { media_assets: 1 } }` con `media_assets = 0`.

---

## Lecturas para Server Components (sin endpoint HTTP público adicional)
Siguiendo el patrón de Next.js App Router (ADR-001, constitución art. 4), las páginas públicas importan directamente desde `src/lib/media/*` (o a través de `public-catalog.ts` / `public-detail.ts`; la vista previa del CMS se retira en §11 por decisión del Board del 2026-12-07):
- `getActiveBanners(now?)` y su wrapper cacheado `getPublicActiveBanners()` (`"use cache"`, `PUBLIC_CATALOG_TAG`, ≤ 60 s, §11 T14a): devuelven `{ hero, rompetrafico, inicio_grilla, popup }` (claves de `banner_slot`) con los banners `publicado` que `isBannerActive` da por vigentes en `settings.timezone`, ordenados por `position` y cortados por UX R5/R10 A (`visibleBanners`: 2 por franja, 1 popup, hero sin límite). Cada uno: `{ id, slot, title, subtitle, linkUrl, countdownEndsAt (null fuera de inicio_grilla), startsOn, endsOn, position, state, updatedAt, media: { kind, url, alt, width, height } }`; `url` es `publicMediaUrl(objectKey)` o la URL externa del video, y se omiten los banners sin URL resoluble.
- `getMegaBlogPosts()` y su wrapper cacheado `getPublicMegaBlogPosts()` (`"use cache"`, `PUBLIC_CATALOG_TAG`, ≤ 60 s, §11 T14a): devuelven hasta 6 artículos ordenados por `position` con URL pública de miniatura resuelta (o `null`).
- `getProgramMedia(programId)`: devuelve `{ cardImage: ProgramCardImage | null, media: ProgramDetailMedia, passengerPhotos: PassengerPhoto[] }`. Mantiene su firma de 1 argumento sin filtro de estado para la spec 010; en `/programas/[codigo]` lo invoca `getProgramDetailRecord(code)` tras verificar `state = "publicado"` y salidas disponibles (§11 T14b).
- `getProgramCardImages(programIds)`: devuelve `Map<string, ProgramCardImage>` en una consulta para la grilla pública y los relacionados vía `loadPublishedCatalogSnapshot()` (§11 T14b).

## Cambios
| Fecha | Endpoint / Acción | Cambio | Compatibilidad |
|---|---|---|---|
| 2026-12-05 | Contrato inicial de Spec 005 | Borrador inicial para revisión del Board y T8–T10 | Nuevo |
| 2026-12-05 | `syncMegaBlogAction` | Enmienda: sincronización leyendo HTML de `MEGA_BLOG_URL` en lugar de RSS | Sin cambio de contrato |
| 2026-12-06 | `requestVideoUploadAction`, `confirmVideoUploadAction`, `confirmDelete("mediaAsset")` | Diseño de subida pendiente de un solo uso (`media_video_uploads`, `0006`) y borrado/confirmación sin conexiones ni bloqueos de BD durante R2 | Compatible (exige clave firmada por `requestVideoUploadAction`) |
| 2026-12-06 | `banners/actions.ts`, `getActiveBanners` | T9: entrada de un solo objeto, `update` sustituye todos los campos, reglas de validación detalladas y claves por `slot` (`inicio_grilla`) con límites UX A | Nuevo (sin consumidores previos) |
| 2026-12-06 | `requestVideoUploadAction` | T8: `requiredHeaders` incluye `If-None-Match: *` y añade `alreadyExistsStatus: 412` | Aditivo |
| 2026-12-07 | `getPublicActiveBanners`, `getPublicMegaBlogPosts`, `syncMegaBlogAction` | Anexo §11 (pendiente de aprobación del Board): wrappers cacheados de portada (`PUBLIC_CATALOG_TAG`, ≤ 60 s), invalidación en sincronización manual del Mega Blog y conexión de `getProgramMedia`/`getProgramCardImages` en rutas públicas | Aditivo |
