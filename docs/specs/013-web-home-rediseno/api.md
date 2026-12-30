# API · Spec 013 · Rediseño de la home pública y adaptación del CMS

Estado: **aprobada, pendiente de construcción (Board, 2026-12-07: D1–D5, ampliación D4 y cierre de hallazgos Auditor rondas 1–2)** · 2026-12-07 · Fuente única: este archivo; tipos compartidos en `src/lib/content/{export,public-catalog-params,permissions}.ts` y `src/lib/media/banners.ts`.

<!-- Cambios aditivos y retrocompatibles sobre los contratos de 002, 003 y 005. -->

## 1. Endpoint público: `GET /api/programas/[codigo]` (`ProgramJson`)

- **Propósito:** devolver el JSON tipado de un programa publicado con salidas disponibles (002 R15), extendido con los datos nuevos de la home.
- **Autenticación y permisos:** público (sin sesión); solo programas `publicado`.
- **Compatibilidad:** **Retrocompatible (aditivo)**. Se reutiliza `cafeUrl` existente para «Ver descriptivo» (D1(a)); no se añade columna nueva.

### Campos añadidos a `ProgramJson` (`src/lib/content/export.ts`)

```ts
export type PromotionStyle = "estandar" | "flash_sale" | "cinta";

export type ProgramJson = {
  // ...todos los campos vigentes de 002 sin cambios (incluido `cafeUrl`)...
  cruiseLine: string | null;
  /** Solo no nulo mientras `new_badge_enabled = true` y `today <= new_badge_ends_on` (en settings.timezone). */
  newBadge: { label: string; endsOn: string | null } | null;
  /** Entero >= 1 (1 = mayor prioridad en «Destacados»), o null si no es destacado. */
  featuredPriority: number | null;
  departures: {
    // ...campos vigentes...
    promotion: { label: string; color: string; style: PromotionStyle } | null;
  }[];
};
```

- Todos los textos pasan por `plain()`. Nunca se exponen `origin`, borradores, retirados ni UUIDs internos.
- El test tipado `src/app/api/programas/[codigo]/route.test.ts` (T4) se actualiza para validar los campos nuevos con `toStrictEqual`.

---

## 2. Contrato de URL y cargador de catálogo (`src/lib/content/public-catalog*.ts`)

- **Propósito:** parsear `searchParams` de `/`, construir URLs canónicas y devolver la página del catálogo filtrado, ordenado y paginado desde el snapshot cacheado (`"use cache"`, `PUBLIC_CATALOG_TAG`, `stale: 30, revalidate: 60, expire: 60`).
- **Autenticación y permisos:** público (Server Component `src/app/page.tsx`; sin endpoint HTTP nuevo).
- **Compatibilidad:** **100 % retrocompatible** con las URLs de la spec 003 (`?pais=Turqu%C3%ADa`, `?categoria=Grandes+Viajes`, `?mes=2027-01`, `?crucero=1`, `?promocion=activas`, `?orden=proxima`, etc. conservan exactamente su semántica).

### Parámetros de URL en `/` (`parseCatalogParams` / `buildCatalogHref`)

| Parámetro | Tipo | Ejemplo | Regla de validación en servidor |
|---|---|---|---|
| `q` | `string` | `?q=estambul+5*` | `trim()`, `toWellFormed()`, máx. 120 caracteres |
| `desde` | `string \| null` | `?desde=2027-05-01` | Fecha real `YYYY-MM-DD` (`addDays(v, 0) === v`); inválida → `null` |
| `hasta` | `string \| null` | `?hasta=2027-05-31` | Fecha real `YYYY-MM-DD`; si `desde > hasta`, devuelve `items: [], total: 0` y la UI muestra alerta inline |
| `pais` | `string[]` | `?pais=Italia&pais=Francia` | Repetible, valores únicos válidos (`isCatalogValue`, máx. 20) |
| `zona` | `string[]` | `?zona=Europa` | Repetible, `isCatalogValue`, máx. 20 |
| `categoria_hotel` | `string[]` | `?categoria_hotel=Superior` | Repetible, filtra sobre `program.hotels[].category` (categoría de hoteles; separado de `categoria` de 003) |
| `aerolinea` | `string[]` | `?aerolinea=Iberia` | Repetible, filtra sobre `program.airlines` |
| `promocion` | `string[]` | `?promocion=nuevo&promocion=Flash+Sale` | Repetible: `"nuevo"` («Nuevo producto»), `"activas"` (retrocompatible) o etiqueta exacta de promoción vigente |
| `mes` | `string[]` | `?mes=2027-05` | Repetible, regex `/^\d{4}-(0[1-9]\|1[0-2])$/` |
| `duracion` | `CatalogDurationRange[]` | `?duracion=8-14` | Repetible, lista blanca `1-7 \| 8-14 \| 15+` |
| `naviera` | `string[]` | `?naviera=MSC` | Repetible, filtra sobre `program.cruiseLine` |
| `destino` | `string[]` | `?destino=Roma&destino=Par%C3%ADs` | Repetible, filtra sobre `program.cities` |
| `categoria` | `string[]` | `?categoria=Grandes+Viajes` | **Solo retrocompatibilidad URL con 003:** filtra sobre `program.categories`; no se muestra grupo propio en el panel lateral, pero aparece como chip removible si viene en URL |
| `crucero` | `boolean` | `?crucero=1` | **Solo retrocompatibilidad URL con 003:** filtra `program.isCruise`; no se muestra control propio en el panel lateral, pero aparece como chip removible si viene en URL |
| `orden` | `CatalogSort` | `?orden=precio_asc` | `destacados` *(defecto)* \| `proxima` \| `precio_asc` \| `precio_desc` \| `duracion_asc` |
| `vista` | `CatalogView` | `?vista=lista` | `tarjetas` *(defecto)* \| `lista` (cambiar `vista` no reinicia `pagina`) |
| `pagina` | `number` | `?pagina=2` | Entero `>= 1`, acotado a `totalPages` (`CATALOG_PAGE_SIZE = 12`) |

### Tipo `CatalogFacetOptions`, `CatalogPageResult` y `ProgramCardProps`

```ts
export type CatalogView = "tarjetas" | "lista";
export type CatalogSort = "destacados" | "proxima" | "precio_asc" | "precio_desc" | "duracion_asc";

export type CatalogFacetOptions = {
  countries: string[];
  zones: { name: string; count: number }[];
  hotelCategories: string[];
  airlines: string[];
  /** Incluye `{ value: "nuevo", label: "Nuevo producto", style: "nuevo" }` primero si existe >= 1 programa con `newBadge` vigente. */
  promotions: { value: string; label: string; style: PromotionStyle | "nuevo" }[];
  months: string[];
  durations: CatalogDurationRange[];
  cruiseLines: string[];
  /** Ciudades únicas ordenadas alfabéticamente en español. */
  destinations: string[];
};
```

- `ProgramCardProps` (`src/components/programs/program-card.tsx`): mantiene `program`, `departuresHref`, `detailHref`, `image?`, `preload?` y añade:
  - `variant?: "default" | "home"` (defecto `"default"`, para no alterar `/programas/[codigo]` en «Programas relacionados»);
  - `view?: CatalogView` (defecto `"tarjetas"`, aplicado en `variant="home"`).

---

## 3. Server Actions CMS · Programas (`src/app/admin/programas/actions.ts`)

- **Propósito:** permitir a Producto y Administrador guardar distintivo «Nuevo» y prioridad «Destacados» con control optimista de `version` (ADR-005). «Ver descriptivo» reutiliza `cafeUrl` ya existente (D1(a)).
- **Permisos:** `programs.write` (`producto`, `administrador`). Marketing → `{ error: "forbidden" }`.
- **Caché:** envuelto en `invalidateOnSuccess` (`PUBLIC_CATALOG_TAG`).
- **Compatibilidad:** **Retrocompatible (aditivo)**.

### Campos añadidos a `createProgram` y `updateProgram` (`parseProgramInput`)

| Campo | Tipo | Requerido | Reglas |
|---|---|---|---|
| `newBadgeEnabled` | `boolean` | no (defecto `false`) | Booleano estricto |
| `newBadgeLabel` | `string \| null` | no | Recortado; vacío → `null`; máx. 30 caracteres |
| `newBadgeEndsOn` | `string \| null` | no | Fecha real `YYYY-MM-DD` o `null` |
| `featuredPriority` | `number \| null` | no | Entero `>= 1` y `<= 2_147_483_647`, o `null` |

---

## 4. Permisos y Server Actions CMS · Promociones (`src/lib/content/permissions.ts`, `src/lib/content/promotions.ts`, `src/app/admin/promociones/actions.ts`)

- **Matriz de permisos (`src/lib/content/permissions.ts`, alineada con 002 R8 / RF-25 / RF-58):**
  - Crear y editar promociones (`"promotions.write": ["marketing", "administrador"]`): Marketing y Administrador; Producto → `{ error: "forbidden" }`.
  - Leer y asignar promociones a salidas: Producto lee `/admin/promociones` en solo lectura y asigna promociones a salidas vía `assignPromotion` / `src/app/admin/salidas/actions.ts` (`assignPromotionAction` con `departures.write`, Producto y Administrador).
  - **Eliminar promociones (solo Administrador, 002 R8):** reutiliza `previewDelete("promotion", id)` y `confirmDelete("promotion", id, confirmation)` en `src/app/admin/programas/actions.ts` con guard literal `requireRole("administrador")` (verificado por `guard.test.ts`). Marketing y Producto → `{ error: "forbidden" }`.
- **Guards en `src/app/admin/promociones/actions.ts` y `src/app/admin/programas/actions.ts`:**
  - `upsertPromotion(id, data, version?)` comprueba literalmente `requireRole(...PERMISSIONS["promotions.write"])` antes de tocar la BD (verificable por `guard.test.ts`). Producto → `{ error: "forbidden" }`; sin sesión → redirección a `/admin/login`.
  - `assignPromotion(targets, promotionId)` conserva `requireRole("marketing", "producto", "administrador")` para no romper 002/009 (y `src/app/admin/salidas/actions.ts` mantiene `departures.write` para Producto y Administrador).
  - `previewDelete("promotion", id)` y `confirmDelete("promotion", id, confirmation)` (reutilizadas desde `src/app/admin/programas/actions.ts`, igual que `_catalogos/editor.tsx`) comprueban literalmente `requireRole("administrador")` antes de tocar la BD; devuelven `{ error: "conflict" }` si la promoción está asignada a alguna salida (`departures.promotion_id = id`) o si el token/recuento no coincide.
- **Caché:** `upsertPromotion`, `assignPromotion` y `confirmDelete` están envueltos en `invalidateOnSuccess` (`PUBLIC_CATALOG_TAG`).
- **Lectura para `/admin/promociones`:** `listPromotions()` en `src/lib/content/promotions.ts` devuelve todas las promociones (`id`, `label`, `color`, `style`, `startsOn`, `endsOn`, `version`, `updatedAt`) ordenadas por `startsOn DESC, label ASC`. `/admin/promociones/page.tsx` invoca `verifySession()` y pasa `canWrite` (`marketing` o `administrador`) y `canDelete` (`administrador`) al cliente.

### Contrato de `upsertPromotion(id, data, version?)` (`parsePromotionInput` + ADR-005)

- **Crear (`id === null`):** `version` se omite o es `undefined`; inserta con `version = 1` y devuelve `{ id, version: 1 }`.
- **Editar (`id !== null`):** exige `isId(id)` e `isVersion(version)` (entero `>= 1`); si falta `version` o no es válida → `{ error: "validation" }`. Ejecuta `UPDATE promotions SET ..., version = version + 1, updated_by = actor WHERE id = $id AND version = $version RETURNING id, version`. Si no existe la fila o `version` está obsoleta → `{ error: "conflict" }` sin modificar nada.
- **Campo añadido en `data`:**

| Campo | Tipo | Requerido | Reglas |
|---|---|---|---|
| `style` | `"estandar" \| "flash_sale" \| "cinta"` | no (defecto `"estandar"`) | Lista blanca del enum `promotion_style`; cualquier otro valor → `{ error: "validation" }` |

---

## 5. Server Actions y lecturas · Banners y Popups (`src/app/admin/banners/actions.ts`, `src/lib/media/banners.ts`, `src/lib/media/rules.ts`)

- **Propósito:** soportar optimización sin recorte hasta 1600 px (`FOLDER_PROFILES.banners = { maxWidth: 1600, crop: null }`, D2(a)), arte móvil, campos editoriales y contador en `inicio_grilla`, y los 3 formatos de popup (`texto`, `solo_imagen`, `carrusel` de 3 diapositivas) con escritura atómica, frecuencia y espera.
- **Permisos (alineados con 002 R8 / RF-25 / RF-58):**
  - Crear, editar y reordenar (`banners.write`) y cambiar estado (`banners.state`): Marketing y Administrador (`requireRole(...PERMISSIONS[action])`); Producto → `{ error: "forbidden" }`.
  - **Eliminar banners y popups (solo Administrador, 002 R8):** reutiliza `previewDelete("banner", id)` y `confirmDelete("banner", id, confirmation)` en `src/app/admin/programas/actions.ts` con guard literal `requireRole("administrador")` (verificado por `guard.test.ts`). Marketing y Producto → `{ error: "forbidden" }`.
  - `/admin/banners/page.tsx` invoca `verifySession()` y pasa `canWrite` (`marketing` o `administrador`) y `canDelete` (`administrador`) al cliente.
- **Caché:** acciones de escritura y `confirmDelete` envueltas en `invalidateOnSuccess` (`PUBLIC_CATALOG_TAG`). Lectura pública: `getPublicActiveBanners()` (`"use cache"`, `PUBLIC_CATALOG_TAG`, `30/60/60`).
- **Compatibilidad con 005:** llamadas previas que omitan `countdownEnabled` toman por defecto `countdownEnabled = countdownEndsAt !== null`, conservando la semántica anterior de `inicio_grilla`. La migración `0007` aplica backfill `countdown_enabled = true` a toda fila existente con `countdown_ends_at IS NOT NULL`.
- **Lecturas para `/admin/banners`:** `listBannersForAdmin()` (todos los banners con `media`, `mobileMedia`, `slides` y `version`, ordenados por `slot, position`) y `listBannerMediaOptions()` (medios disponibles de `media_assets` con URL pública resuelta, `kind`, `folder`, `alt`, `width`, `height`).

### Campos añadidos / actualizados en `createBannerAction` y `updateBannerAction`

| Campo | Tipo | Aplica a | Reglas |
|---|---|---|---|
| `mediaAssetId` | `uuid \| null` | Todos | Obligatorio en `hero`, `rompetrafico`, `inicio_grilla` y `popup` (`solo_imagen`); opcional en `popup` (`texto`); debe ser `null` en `popup` (`carrusel`). Acepta `kind = "image"` (cualquier imagen optimizada, sin exigir 1200×675 por D2(a)) o `kind = "video"` en `hero`/`rompetrafico`/`inicio_grilla`/`popup` (`texto`), y **estrictamente `kind = "image"`** en `popup` (`solo_imagen`) (video → `{ error: "validation" }`) |
| `mobileMediaAssetId` | `uuid \| null` | Todos (salvo `carrusel`) | Opcional; si se envía, debe existir en `media_assets` con **`kind = "image"`** (video → `{ error: "validation" }`); en `carrusel` debe ser `null` |
| `eyebrow` | `string \| null` | `inicio_grilla`, `popup` (`texto`) | Recortado, máx. 60 caracteres; fuera de esos slots → `validation` si no es nulo |
| `buttonLabel` | `string \| null` | `inicio_grilla`, `popup` (`texto`) | Recortado, máx. 40 caracteres |
| `countdownEnabled` | `boolean` | `inicio_grilla`, `popup` (`texto` + `promocion`) | Si se omite: `countdownEndsAt !== null` (retrocompatibilidad 005). Si es `true` sin `countdownEndsAt` ni `endsOn` → `validation`. Fuera de `inicio_grilla` y `popup` (`texto`+`promocion`), `countdownEnabled = true` o `countdownEndsAt !== null` → `validation` |
| `popupFormat` | `"texto" \| "solo_imagen" \| "carrusel"` | `popup` | Defecto `"texto"` en `popup`; en otros slots debe ser `null` / omitido |
| `popupKind` | `"promocion" \| "noticia"` | `popup` (`texto`) | Defecto `"promocion"` en `popup` con `texto` |
| `popupFrequency` | `"sesion" \| "diaria"` | `popup` | Defecto `"sesion"` en `popup` |
| `popupDelaySeconds` | `integer` | `popup` | `0..60`, defecto `2` |
| `slides` | `PopupSlideInput[]` | `popup` (`carrusel`) | **Exactamente 3 elementos** (posiciones 1, 2, 3) `{ mediaAssetId (kind="image" obligatorio, nunca video), eyebrow? (≤ 60), title? (≤ 160), message? (≤ 240), linkUrl? (safeLinkUrl), buttonLabel? (≤ 40) }`; vacío/omitido en otros formatos (si se envía en otros formatos → `validation`) |

### Transacción atómica y rollback (`createBanner` y `updateBanner`)

1. En `updateBanner`, bloquea primero la fila de `banners` con `SELECT ... FOR UPDATE` verificando `(id, version)`; si falta o la versión está obsoleta, devuelve `{ error: "conflict" }` sin tocar `banner_slides`.
2. Reúne todos los UUIDs de `media_assets` referenciados (`mediaAssetId`, `mobileMediaAssetId` y los 3 `slides[].mediaAssetId`), los ordena de forma determinista y los bloquea con `SELECT ... FOR KEY SHARE`, validando existencia y `kind` permitido (`"image"` estricto en `solo_imagen`, `mobileMediaAssetId` y `slides`). Si cualquiera falla, aborta la transacción y devuelve `{ error: "validation" }` sin escribir ni en `banners` ni en `banner_slides`.
3. Inserta o actualiza `banners` (incrementando `version` en actualización).
4. En `updateBanner`, elimina las filas previas de `banner_slides` del banner (`DELETE FROM banner_slides WHERE banner_id = $id`), garantizando limpieza automática si cambia de `carrusel` a `texto`/`solo_imagen`.
5. Si `popupFormat === "carrusel"`, inserta las 3 diapositivas en `banner_slides` (`position` 1, 2, 3) dentro de la **misma transacción**. Cualquier error revierte toda la transacción (todo o nada).

### Forma devuelta por `getActiveBanners()` / `getPublicActiveBanners()`

```ts
export type PublicBannerMedia = {
  kind: "image" | "video";
  url: string;
  alt: string;
  width: number | null;
  height: number | null;
};

export type PublicPopupSlide = {
  position: 1 | 2 | 3;
  media: PublicBannerMedia;
  eyebrow: string | null;
  title: string | null;
  message: string | null;
  linkUrl: string | null;
  buttonLabel: string | null;
};

export type PublicBanner = {
  id: string;
  slot: "hero" | "rompetrafico" | "inicio_grilla" | "popup";
  title: string;
  subtitle: string | null;
  eyebrow: string | null;
  buttonLabel: string | null;
  linkUrl: string | null;
  countdownEnabled: boolean;
  /** Si `countdownEnabled` es `true` en `inicio_grilla` o `popup` (`texto`+`promocion`): `countdownEndsAt` o `endOfDayIn(endsOn, settings.timezone)` de `time.ts`; si `countdownEnabled` es `false`: `null`. */
  countdownEndsAt: Date | null;
  startsOn: string | null;
  endsOn: string | null;
  position: number;
  updatedAt: Date;
  media: PublicBannerMedia | null;
  mobileMedia: PublicBannerMedia | null;
  popupFormat: "texto" | "solo_imagen" | "carrusel" | null;
  popupKind: "promocion" | "noticia" | null;
  popupFrequency: "sesion" | "diaria" | null;
  popupDelaySeconds: number | null;
  slides: PublicPopupSlide[];
};
```

- Límites por ubicación en `visibleBanners` (`SLOT_LIMITS` en `src/lib/media/rules.ts`): **`hero: Infinity`, `rompetrafico: 2` (Board 2026-12-07), `inicio_grilla: 2`, `popup: 1`**.
- Si un popup `carrusel` no puede resolver las 3 URLs de sus diapositivas, se descarta por completo sin devolver carruseles rotos.

### Eliminación segura en dos pasos (`src/app/admin/programas/actions.ts`, `src/lib/content/delete.ts`, 002 R8 / RF-58)

- **Guard único en servidor:** `previewDelete(entity, id)` y `confirmDelete(entity, id, confirmation)` en `src/app/admin/programas/actions.ts` ejecutan `requireRole("administrador")` antes de consultar la BD (verificado por `guard.test.ts`). Cualquier llamada de `marketing` o `producto` devuelve `{ error: "forbidden" }` sin filtrar existencia ni recuentos; sin sesión redirige a `/admin/login`.
- **Flujo en dos pasos:**
  1. `previewDelete(entity, id)` calcula `cascade()` en transacción de lectura sin borrar nada y devuelve `{ counts, token }` (HMAC ligado a `actor + entity + id + counts`), o `{ error: "conflict" }` si el registro no existe o está en uso.
  2. `confirmDelete(entity, id, confirmation)` valida el token HMAC del mismo Administrador, bloquea la fila raíz con `SELECT ... FOR UPDATE`, recalcula `cascade()`, verifica igualdad exacta de `counts` (si el elemento pasó a estar en uso o cambió su cascada entre preview y confirm → `{ error: "conflict" }` sin borrar), ejecuta el `DELETE` e invalida `PUBLIC_CATALOG_TAG` vía `invalidateOnSuccess`.
- **Reglas por entidad:**
  - **`promotion`:** en `LEAVES.promotion`, si existe ≥ 1 salida en `departures` con `promotion_id = id` (FK `ON DELETE RESTRICT`), tanto `previewDelete("promotion", id)` como `confirmDelete("promotion", id, confirmation)` (incluyendo asignación concurrente entre ambos pasos) devuelven `{ error: "conflict" }` sin borrar. Si está libre, devuelve `{ counts: { promotions: 1 }, token }` y borra al confirmar.
  - **`banner`:** en `cascade()` para `entity === "banner"`, bloquea la fila con `FOR UPDATE` al confirmar e incluye `{ banners: 1, banner_slides: N }` con el recuento exacto de diapositivas hijas que caen por `ON DELETE CASCADE` (RF-58). Conserva todos los `media_assets` en BD y R2 (005 R7). Si el banner desaparece o cambia su número de `banner_slides` entre preview y confirm, devuelve `{ error: "conflict" }` sin borrar.
  - **`mediaAsset`:** `previewDelete("mediaAsset", id)` y `confirmDelete("mediaAsset", id, confirmation, actor)` comprueban dentro de `cascade()` referencias en `program_media.media_asset_id`, `banners.media_asset_id`, **`banners.mobile_media_asset_id`**, **`banner_slides.media_asset_id`**, `countries.flag_key` y `airlines.logo_key`; si existe cualquiera, devuelven `{ error: "conflict" }`. **Doble comprobación obligatoria (`delete.test.ts`):** si un `mediaAsset` estaba libre durante `previewDelete` (token válido emitido) y antes de `confirmDelete` pasa a ser referenciado en `banners.mobile_media_asset_id` o en `banner_slides.media_asset_id`, `confirmDelete` (con `FOR UPDATE` + nuevo `cascade`) devuelve `{ error: "conflict" }` y no borra ni la fila ni el objeto en R2.

---

## 6. Caché e invalidación (`src/lib/content/cache.ts`, `src/lib/content/cache.test.ts`)

- Cargadores públicos con `"use cache"`, `cacheTag(PUBLIC_CATALOG_TAG)` y `cacheLife({ stale: 30, revalidate: 60, expire: 60 })`: `loadPublishedCatalogSnapshot()`, `getPublicActiveBanners()`, `getPublicMegaBlogPosts()` y `getAgencyConfig()`.
- Invalidación inmediata de `PUBLIC_CATALOG_TAG`:
  - `invalidateOnSuccess`: Server Actions de `programas`, `salidas`, `promociones`, `banners` y `medios`.
  - `invalidatePublicCatalog()` directo: `syncMegaBlogAction` en `src/app/admin/mega-blog/actions.ts` exclusivamente cuando `result.status === "ok"`.
- `src/lib/content/cache.test.ts` (T3b) cubre las 6 zonas de escritura (`programas`, `salidas`, `promociones`, `banners`, `medios` y `mega-blog`).

## Cambios

| Fecha | Endpoint / Contrato | Cambio | Compatibilidad |
|---|---|---|---|
| 2026-12-07 | Spec 013 (borrador inicial) | Extensiones aditivas en `ProgramJson`, `public-catalog*`, `programas/actions.ts`, `promociones/actions.ts`, `banners/actions.ts`, `getPublicActiveBanners` y `delete.ts` | Retrocompatible |
| 2026-12-07 | Spec 013 (ronda 1 · Board D1–D5 + Auditor) | Separación de `categoria_hotel` respecto a `categoria` (003), backfill y default retrocompatible de `countdownEnabled`, `promotions.write` + `version` en `upsertPromotion`, escritura atómica de `banner_slides` + prohibición de video en `solo_imagen`, `rompetrafico: 2`, `variant` en `ProgramCardProps` y doble comprobación en `confirmDelete` | Retrocompatible (con cambio autorizado de rol en `upsertPromotion` por D3(b)/RF-25) |
| 2026-12-07 | Spec 013 (cierre · ronda 2 Auditor + aprobación Board) | Alineación de borrado en `/admin/promociones` y `/admin/banners` con 002 R8: solo Administrador elimina vía `previewDelete`/`confirmDelete` (`requireRole("administrador")`), Marketing y Administrador crean/editan, Producto solo lee promociones y las asigna a salidas; detalle de confirmación en dos pasos y `conflict` si está en uso o cambia antes de confirmar | Retrocompatible (reutiliza `previewDelete`/`confirmDelete` de 002/009) |
