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

- Límite de frecuencia manual: 60 s entre ejecuciones. Serializado con `pg_advisory_xact_lock`. Si falla la descarga/extracción HTML de `MEGA_BLOG_URL` o devuelve 0 artículos válidos, `blog_posts` no se modifica y se registra una fila `error` en `blog_sync_runs`.

---

## Eliminación en dos pasos · `src/lib/content/delete.ts`
Solo rol `administrador` (RF-58). Extiende `previewDelete(entity, id, actor)` y `confirmDelete(entity, id, confirmation, actor)`:
- `entity = "mediaAsset"`: si `id` está referenciado en `program_media`, `banners`, `countries.flag_key` o `airlines.logo_key` → `{ error: "conflict" }`. Si está libre → `counts: { media_assets: 1 }`; tras `confirmDelete` elimina la fila y borra `object_key` en R2 (cuando `source === "r2"`).
- `entity = "banner"`: `counts: { banners: 1 }`; elimina la fila de `banners` conservando el activo en `media_assets`.

---

## Lecturas para Server Components (sin endpoint HTTP público adicional)
Siguiendo el patrón de Next.js App Router (ADR-001, constitución art. 4), las páginas públicas y la vista previa importan directamente desde `src/lib/media/*`:
- `getActiveBanners(now?)`: devuelve `{ hero, rompetrafico, inicio_grilla, popup }` (claves de `banner_slot`) con los banners `publicado` que `isBannerActive` da por vigentes en `settings.timezone`, ordenados por `position` y cortados por UX R5/R10 A (`visibleBanners`: 2 por franja, 1 popup, hero sin límite). Cada uno: `{ id, slot, title, subtitle, linkUrl, countdownEndsAt (null fuera de inicio_grilla), startsOn, endsOn, position, state, updatedAt, media: { kind, url, alt, width, height } }`; `url` es `publicMediaUrl(objectKey)` o la URL externa del video, y se omiten los banners sin URL resoluble.
- `getMegaBlogPosts()`: devuelve hasta 6 artículos ordenados por `position` con URL pública de miniatura resuelta (o `null`).
- `getProgramMedia(programId)`: devuelve `{ cardImage: ProgramCardImage | null, media: ProgramDetailMedia, passengerPhotos: PassengerPhoto[] }`.
- `getProgramCardImages(programIds)`: devuelve `Map<string, ProgramCardImage>` en una consulta para la grilla pública (003 Parte 2).

## Cambios
| Fecha | Endpoint / Acción | Cambio | Compatibilidad |
|---|---|---|---|
| 2026-12-05 | Contrato inicial de Spec 005 | Borrador inicial para revisión del Board y T8–T10 | Nuevo |
| 2026-12-05 | `syncMegaBlogAction` | Enmienda: sincronización leyendo HTML de `MEGA_BLOG_URL` en lugar de RSS | Sin cambio de contrato |
| 2026-12-06 | `banners/actions.ts`, `getActiveBanners` | T9: entrada de un solo objeto, `update` sustituye todos los campos, reglas de validación detalladas y claves por `slot` (`inicio_grilla`) con límites UX A | Nuevo (sin consumidores previos) |
| 2026-12-06 | `requestVideoUploadAction` | T8: `requiredHeaders` incluye `If-None-Match: *` y añade `alreadyExistsStatus: 412` | Aditivo |
