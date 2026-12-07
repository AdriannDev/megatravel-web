# API · Spec 013 · Rediseño de la home pública y adaptación del CMS

Estado: **borrador (pendiente de aprobación del Board)** · 2026-12-07 · Fuente única: este archivo; tipos compartidos en `src/lib/content/{export,public-catalog-params}.ts` y `src/lib/media/banners.ts`.

<!-- Cambios aditivos y retrocompatibles sobre los contratos de 002, 003 y 005. -->

## 1. Endpoint público: `GET /api/programas/[codigo]` (`ProgramJson`)

- **Propósito:** devolver el JSON tipado de un programa publicado con salidas disponibles (002 R15), extendido con los datos nuevos de la home.
- **Autenticación y permisos:** público (sin sesión); solo programas `publicado`.
- **Compatibilidad:** **Retrocompatible (aditivo)**.

### Campos añadidos a `ProgramJson` (`src/lib/content/export.ts`)

```ts
export type PromotionStyle = "estandar" | "flash_sale" | "cinta";

export type ProgramJson = {
  // ...todos los campos vigentes de 002 sin cambios...
  cruiseLine: string | null;
  /** Solo no nulo mientras `new_badge_enabled = true` y `today <= new_badge_ends_on` (en settings.timezone). */
  newBadge: { label: string; endsOn: string | null } | null;
  /** Entero >= 1 (1 = mayor prioridad en «Destacados»), o null si no es destacado. */
  featuredPriority: number | null;
  /** Condicional a Gate D1(b): si D1(a), se reutiliza `cafeUrl` existente. */
  // descriptiveUrl?: string | null;
  departures: {
    // ...campos vigentes...
    promotion: { label: string; color: string; style: PromotionStyle } | null;
  }[];
};
```

- Todos los textos pasan por `plain()`. Nunca se exponen `origin`, borradores, retirados ni UUIDs internos.

---

## 2. Contrato de URL y cargador de catálogo (`src/lib/content/public-catalog*.ts`)

- **Propósito:** parsear `searchParams` de `/`, construir URLs canónicas y devolver la página del catálogo filtrado, ordenado y paginado desde el snapshot cacheado (`"use cache"`, `PUBLIC_CATALOG_TAG`, `stale: 30, revalidate: 60, expire: 60`).
- **Autenticación y permisos:** público (Server Component `src/app/page.tsx`; sin endpoint HTTP nuevo).
- **Compatibilidad:** **Retrocompatible** con las URLs de la spec 003 (`?pais=Turqu%C3%ADa`, `?mes=2027-01`, `?crucero=1`, etc. siguen parseando correctamente).

### Parámetros de URL en `/` (`parseCatalogParams` / `buildCatalogHref`)

| Parámetro | Tipo | Ejemplo | Regla de validación en servidor |
|---|---|---|---|
| `q` | `string` | `?q=estambul+5*` | `trim()`, `toWellFormed()`, máx. 120 caracteres |
| `desde` | `string \| null` | `?desde=2027-05-01` | Fecha real `YYYY-MM-DD` (`addDays(v, 0) === v`); inválida → `null` |
| `hasta` | `string \| null` | `?hasta=2027-05-31` | Fecha real `YYYY-MM-DD`; si `desde > hasta`, devuelve `items: [], total: 0` y la UI muestra alerta inline |
| `pais` | `string[]` | `?pais=Italia&pais=Francia` | Repetible, valores únicos válidos (`isCatalogValue`, máx. 20) |
| `zona` | `string[]` | `?zona=Europa` | Repetible, `isCatalogValue`, máx. 20 |
| `categoria` | `string[]` | `?categoria=Superior` | Repetible, filtra sobre `program.hotels[].category` (categoría de hoteles) |
| `aerolinea` | `string[]` | `?aerolinea=Iberia` | Repetible, filtra sobre `program.airlines` |
| `promocion` | `string[]` | `?promocion=nuevo&promocion=Flash+Sale` | Repetible: `"nuevo"` («Nuevo producto»), `"activas"` (retrocompatible) o etiqueta exacta de promoción vigente |
| `mes` | `string[]` | `?mes=2027-05` | Repetible, regex `/^\d{4}-(0[1-9]|1[0-2])$/` |
| `duracion` | `CatalogDurationRange[]` | `?duracion=8-14` | Repetible, lista blanca `1-7 \| 8-14 \| 15+` |
| `naviera` | `string[]` | `?naviera=MSC` | Repetible, filtra sobre `program.cruiseLine` |
| `destino` | `string[]` | `?destino=Roma&destino=Par%C3%ADs` | Repetible, filtra sobre `program.cities` |
| `crucero` | `boolean` | `?crucero=1` | Solo retrocompatibilidad URL con 003; no se muestra control propio en la UI |
| `orden` | `CatalogSort` | `?orden=precio_asc` | `destacados` *(defecto)* \| `proxima` \| `precio_asc` \| `precio_desc` \| `duracion_asc` |
| `vista` | `CatalogView` | `?vista=lista` | `tarjetas` *(defecto)* \| `lista` (cambiar `vista` no reinicia `pagina`) |
| `pagina` | `number` | `?pagina=2` | Entero `>= 1`, acotado a `totalPages` (`CATALOG_PAGE_SIZE = 12`) |

### Tipo `CatalogFacetOptions` y `CatalogPageResult`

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

- `ProgramCardProps` (`src/components/programs/program-card.tsx`): mantiene `program`, `departuresHref`, `detailHref`, `image?`, `preload?` y añade `view?: CatalogView` (defecto `"tarjetas"`).

---

## 3. Server Actions CMS · Programas (`src/app/admin/programas/actions.ts`)

- **Propósito:** permitir a Producto y Administrador guardar distintivo «Nuevo», prioridad «Destacados» y enlace descriptivo con control optimista de `version` (ADR-005).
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
| `descriptiveUrl` *(solo si D1 = b)* | `string \| null` | no | URL `https://` válida sin credenciales o `null` |

---

## 4. Server Actions CMS · Promociones (`src/app/admin/promociones/actions.ts`)

- **Propósito:** guardar el estilo visual de cada promoción sin depender de su nombre.
- **Permisos:** `promotions.write` (`marketing`, `producto`, `administrador`).
- **Caché:** envuelto en `invalidateOnSuccess` (`PUBLIC_CATALOG_TAG`).
- **Compatibilidad:** **Retrocompatible (aditivo)**.

### Campo añadido a `upsertPromotion(id, data)` (`parsePromotionInput`)

| Campo | Tipo | Requerido | Reglas |
|---|---|---|---|
| `style` | `"estandar" \| "flash_sale" \| "cinta"` | no (defecto `"estandar"`) | Lista blanca del enum `promotion_style`; cualquier otro valor → `{ error: "validation" }` |

---

## 5. Server Actions y lecturas · Banners y Popups (`src/app/admin/banners/actions.ts` y `src/lib/media/banners.ts`)

- **Propósito:** soportar arte móvil, campos editoriales y contador en `inicio_grilla`, y los 3 formatos de popup (`texto`, `solo_imagen`, `carrusel` de 3 diapositivas) con frecuencia y espera.
- **Permisos:** `banners.write` (`marketing`, `administrador`). Producto → `{ error: "forbidden" }`.
- **Caché:** envuelto en `invalidateOnSuccess` (`PUBLIC_CATALOG_TAG`). Lectura pública: `getPublicActiveBanners()` (`"use cache"`, `PUBLIC_CATALOG_TAG`, `30/60/60`).
- **Compatibilidad:** **Retrocompatible** con llamadas existentes que omitan los campos nuevos (reciben valores por defecto).

### Campos añadidos / actualizados en `createBannerAction` y `updateBannerAction`

| Campo | Tipo | Aplica a | Reglas |
|---|---|---|---|
| `mediaAssetId` | `uuid \| null` | Todos | Obligatorio en `hero`, `rompetrafico`, `inicio_grilla` y `popup` con `popupFormat = "solo_imagen"`; opcional en `popup` con `popupFormat = "texto"`; `null` en `carrusel`. Acepta imagen optimizada o video (según D2) |
| `mobileMediaAssetId` | `uuid \| null` | Todos (salvo `carrusel`) | Opcional; si se envía, debe existir en `media_assets` con `kind = "image"` |
| `eyebrow` | `string \| null` | `inicio_grilla`, `popup` (`texto`) | Recortado, máx. 60 caracteres; fuera de esos slots → `validation` si no es nulo |
| `buttonLabel` | `string \| null` | `inicio_grilla`, `popup` (`texto`) | Recortado, máx. 40 caracteres |
| `countdownEnabled` | `boolean` | `inicio_grilla`, `popup` (`texto` + `promocion`) | Defecto `false`; si es `true` en `inicio_grilla` sin `countdownEndsAt` ni `endsOn` → `validation` |
| `popupFormat` | `"texto" \| "solo_imagen" \| "carrusel"` | `popup` | Defecto `"texto"` en `popup`; en otros slots debe ser `null` / omitido |
| `popupKind` | `"promocion" \| "noticia"` | `popup` (`texto`) | Defecto `"promocion"` en `popup` con `texto` |
| `popupFrequency` | `"sesion" \| "diaria"` | `popup` | Defecto `"sesion"` en `popup` |
| `popupDelaySeconds` | `integer` | `popup` | `0..60`, defecto `2` |
| `slides` | `PopupSlideInput[]` | `popup` (`carrusel`) | **Exactamente 3 elementos** `{ mediaAssetId (image), eyebrow? (≤ 60), title? (≤ 160), message? (≤ 240), linkUrl? (safeLinkUrl), buttonLabel? (≤ 40) }`; vacío/omitido en otros formatos |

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
  /** En `inicio_grilla` o `popup` de promoción con `countdownEnabled`: instante ISO de fin (o fin de día de `endsOn` en `settings.timezone`). */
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

- Límites por ubicación en `visibleBanners`: `hero: Infinity`, `rompetrafico: Infinity`, `inicio_grilla: 2`, `popup: 1`.
- Si un popup `carrusel` no puede resolver las 3 URLs de sus diapositivas, se descarta por completo sin devolver carruseles rotos.

### Eliminación segura (`src/lib/content/delete.ts`)

- `previewDelete("mediaAsset", id)` y `confirmDelete("mediaAsset", id, ...)` verifican también referencias en `banners.mobile_media_asset_id` y `banner_slides.media_asset_id`; si existen, devuelven `{ error: "conflict" }`.

## Cambios

| Fecha | Endpoint / Contrato | Cambio | Compatibilidad |
|---|---|---|---|
| 2026-12-07 | Spec 013 (borrador inicial) | Extensiones aditivas en `ProgramJson`, `public-catalog*`, `programas/actions.ts`, `promociones/actions.ts`, `banners/actions.ts`, `getPublicActiveBanners` y `delete.ts` | Retrocompatible |
