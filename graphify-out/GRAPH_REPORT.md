# Graph Report - s013-fid3  (2026-12-08)

## Corpus Check
- 269 files · ~278,156 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: (none) 7, .toml 1, .example 1)

## Summary
- 2219 nodes · 5877 edges · 127 communities (114 shown, 13 thin omitted)
- Extraction: 88% EXTRACTED · 12% INFERRED · 0% AMBIGUOUS · INFERRED: 695 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `fc1e6e8a`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- _common.py
- vitest
- Constitución
- Brief
- Megatravel web
- 00 · Proyecto
- Spec 001 · Fundaciones
- Arquitectura
- ADR-002 · Herramientas de desarrollo, CI y sensores
- Funcionales
- blog.test.ts
- Mapa de código
- CLAUDE.md
- ADR-001 · Stack del proyecto
- program-card.tsx
- blocks.ts
- compilerOptions
- banners.ts
- ci.yml
- catalog.ts
- home-hero-banner.tsx
- Estado del proyecto
- banners.test.ts
- backup.sh
- diseno/README.md
- [id]/page.tsx
- catalogs.ts
- schema.ts
- delete.test.ts
- programas/actions.ts
- delete.ts
- public-catalog.ts
- verifySession
- getProgramMedia
- public-catalog-params.ts
- programs.ts
- Spec 002 · Modelo de contenido y API
- ADR-005 · Concurrencia optimista en el contenido del CMS
- session.ts
- Endpoint: `GET /api/programas/[codigo]`
- proxy.ts
- listPublishedCatalog
- batch.ts
- UX · Gestión de programas y salidas
- content/rules.ts
- shell.test.tsx
- _editor/editor.tsx
- scripts
- banners/actions.test.ts
- ADR-004 · Proceso diario de retirada (cron en Railway)
- getAgencyConfig
- validate.ts
- block-5.tsx
- board.ts
- devDependencies
- media.ts
- _catalogos/editor.tsx
- catalog-filters.tsx
- board.ts
- blog-html.ts
- storage.ts
- public-detail.ts
- block-6.tsx
- app/page.test.tsx
- board.test.ts
- formatMtpe
- home-demo.ts
- format.ts
- getPublicActiveBanners
- login/actions.test.ts
- medios/actions.ts
- verifySession
- departures.ts
- UX · Detalle del programa
- banners-manager.tsx
- [codigo]/page.tsx
- parseCatalogParams
- dependencies
- programId
- react-dom
- media/rules.ts
- batch.test.ts
- clone.ts
- retire-departures.ts
- ADR-006 · Dependencias para optimización y subida de medios
- login/page.test.tsx
- export.test.ts
- ADR-003 · Sesiones y hash de contraseñas del CMS
- admin-create.ts
- formatMtpe
- departures.test.ts
- package.json
- sync-mega-blog.ts
- assets.ts
- validateSessionToken
- Parte 2 · Ruta pública del detalle
- login/actions.ts
- visualResource
- listBannerMediaOptions
- Spec 009 · CMS: gestión de programas
- disponibles/[codigo]/route.test.ts
- API · Spec 009 · CMS: gestión de programas
- blog.ts
- backup-media.sh
- API · Spec 005 · Medios, banners y Mega Blog
- Spec 005 · Medios y promoción
- drizzle-kit
- next
- 2. Requisitos
- promotions.ts
- program-media.ts
- 6. Diseño
- loadPublishedCatalogSnapshot
- @types/react@^19
- Spec 013 · Rediseño de la home pública y adaptación del CMS
- schema.test.ts
- ProgramJson
- assets.test.ts
- typescript
- UX · Rediseño de la home pública (`/`) y adaptación del CMS
- overrides

## God Nodes (most connected - your core abstractions)
1. `getDb()` - 129 edges
2. `vitest` - 75 edges
3. `react` - 73 edges
4. `next` - 60 edges
5. `drizzle-orm` - 52 edges
6. `redactDbErrors()` - 48 edges
7. `ProgramJson` - 45 edges
8. `invalidateOnSuccess()` - 42 edges
9. `verifySession()` - 40 edges
10. `requireRole()` - 39 edges

## Surprising Connections (you probably didn't know these)
- `Mapa de código` --references--> `ProgramJson`  [INFERRED]
  docs/specs/003-web-listado-programas/spec.md → src/lib/content/export.ts
- `3. No debe cambiar` --references--> `ProgramJson`  [INFERRED]
  docs/specs/009-cms-gestion-programas/spec.md → src/lib/content/export.ts
- `7. Complejidad justificada` --references--> `visualResource()`  [INFERRED]
  docs/specs/004-web-detalle-programa/spec.md → src/lib/content/embed.ts
- `5. Inventario de reutilización` --references--> `verifySession()`  [INFERRED]
  docs/specs/001b-datos-acceso-cms/spec.md → src/lib/auth/dal.ts
- `Permisos` --references--> `verifySession()`  [INFERRED]
  docs/specs/003-web-listado-programas/spec.md → src/lib/auth/dal.ts

## Import Cycles
- 2-file cycle: `src/db/schema/catalog.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts`
- 3-file cycle: `src/db/schema.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts -> src/db/schema.ts`

## Communities (127 total, 13 thin omitted)

### Community 0 - "_common.py"
Cohesion: 0.16
Nodes (5): block(), load_config(), normalize(), ok(), read_event()

### Community 1 - "vitest"
Cohesion: 0.08
Nodes (23): drizzle-orm, vitest, registerTestSchema(), EXPECTED, FIXTURE, ids, NOW, program (+15 more)

### Community 2 - "Constitución"
Cohesion: 0.20
Nodes (9): Constitución, I. Simplicidad, II. Anti-abstracción, III. Reutilización, IV. Calidad, V. Seguridad, VI. Proceso, VII. Experiencia de usuario (si hay UI) (+1 more)

### Community 3 - "Brief"
Cohesion: 0.20
Nodes (9): Alcance, Brief, Datos, Métricas de éxito, Objetivo de la primera versión, Preguntas abiertas, Problema, Restricciones (+1 more)

### Community 4 - "Megatravel web"
Cohesion: 0.05
Nodes (38): Comandos, Contexto (semáforo), Continuidad en Orca, Convenciones, Cron de Mega Blog y backup de medios en Railway, Cron de retirada en Railway, Cómo respondes, Cómo se trabaja (siempre) (+30 more)

### Community 5 - "00 · Proyecto"
Cohesion: 0.25
Nodes (7): 00 · Proyecto, Cambios de perfil, Equipo activo (según el perfil, ver `docs/07` del marco), Ficha, Justificación del perfil (tabla de `docs/07` del marco), Límites, Ramas

### Community 6 - "Spec 001 · Fundaciones"
Cohesion: 0.17
Nodes (11): 10. Tareas, 1. Problema y objetivo, 2. Requisitos, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada (+3 more)

### Community 7 - "Arquitectura"
Cohesion: 0.29
Nodes (6): Arquitectura, Capas y dependencias permitidas, Datos, Decisiones, Entornos, Vista general

### Community 8 - "ADR-002 · Herramientas de desarrollo, CI y sensores"
Cohesion: 0.29
Nodes (6): ADR-002 · Herramientas de desarrollo, CI y sensores, Alternativas descartadas, Consecuencias, Contexto, Decisión, Fuentes (consultadas el 2026-11-27)

### Community 9 - "Funcionales"
Cohesion: 0.09
Nodes (21): 1. Navegación global y barra superior, 2. Inicio / Salidas (Operación diaria tipo Excel), 3. Programas (MTPE) y Editor de Ficha (9 Bloques), 4. Vista Previa Pública (Card del Catálogo y Página de Detalle), 5. Módulos Complementarios, 6. Índice de capturas (`capturas/`), CMS Megatravel · Guía Funcional del Prototipo para Desarrollo, Estructura del entregable (+13 more)

### Community 10 - "blog.test.ts"
Cohesion: 0.13
Nodes (19): Server Action · `src/app/admin/mega-blog/actions.ts`, 6. Caché e invalidación (`src/lib/content/cache.ts`, `src/lib/content/cache.test.ts`), 2. Requisitos, Caché y rendimiento, syncMegaBlogAction(), invalidatePublicCatalog(), PUBLIC_CATALOG_TAG, TARGETS (+11 more)

### Community 13 - "ADR-001 · Stack del proyecto"
Cohesion: 0.33
Nodes (5): ADR-001 · Stack del proyecto, Alternativas descartadas, Consecuencias, Contexto, Decisión

### Community 14 - "program-card.tsx"
Cohesion: 0.15
Nodes (21): 5. Inventario de reutilización, 3. No debe cambiar, 10. Tareas, Gotchas, CatalogIcon(), paths, CornerRibbon(), Departure (+13 more)

### Community 20 - "blocks.ts"
Cohesion: 0.07
Nodes (25): BAD, Block, blockAction(), BLOCKS, bridge(), CONFLICT, Field, id() (+17 more)

### Community 21 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib (+11 more)

### Community 22 - "banners.ts"
Cohesion: 0.12
Nodes (22): BannerMedia, CONFLICT, instant(), isBannerSlot(), isBannerState(), isDate(), isPosition(), MediaRow (+14 more)

### Community 23 - "ci.yml"
Cohesion: 0.07
Nodes (29): runs-on, services, steps, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, TEST_DATABASE_URL, jobs (+21 more)

### Community 24 - "catalog.ts"
Cohesion: 0.07
Nodes (36): Datos (migración `drizzle/0003_*`, aditiva), Modelo de datos (`drizzle/0007_home_redesign.sql`, aditiva), audit(), contentState, itineraryDays, listItemKind, money(), optionalTours (+28 more)

### Community 25 - "home-hero-banner.tsx"
Cohesion: 0.13
Nodes (30): 10. Tareas, CatalogPage(), HomePageProps, metadata, ArtworkBanner(), HeroSlide(), HomeHeroBanner(), PromoCard() (+22 more)

### Community 26 - "Estado del proyecto"
Cohesion: 0.40
Nodes (4): Estado del proyecto, Producción, Siguiente paso, Specs

### Community 27 - "banners.test.ts"
Cohesion: 0.15
Nodes (19): Módulos, Transacción atómica y rollback (`createBanner` y `updateBanner`), bump(), createBanner(), current(), insertSlides(), PublicActiveBanners, reorderBanners() (+11 more)

### Community 28 - "backup.sh"
Cohesion: 0.50
Nodes (3): BACKUP_ARCHIVE, PGCONNECT_TIMEOUT, backup.sh script

### Community 30 - "[id]/page.tsx"
Cohesion: 0.18
Nodes (14): QuickAdd(), submit(), date, Departures(), formatDate(), price, states, EditorPage() (+6 more)

### Community 31 - "catalogs.ts"
Cohesion: 0.08
Nodes (26): Lecturas de servidor (RSC), upsertCatalogItemAction(), saveCatalog(), BaseItem, CatalogInput, CatalogKind, CatalogRow, color() (+18 more)

### Community 32 - "schema.ts"
Cohesion: 0.10
Nodes (16): adminCreate(), { db, url }, { db, url }, departure(), fixedClock, NODE_OPTIONS, NOW, retireDepartures() (+8 more)

### Community 33 - "delete.test.ts"
Cohesion: 0.18
Nodes (9): NEW_LEAVES, PROGRAM_CASCADE, [program, departure, country, promotion], q(), ROLE_X_LEAF, sizes(), team, ADR-0005 (+1 more)

### Community 34 - "programas/actions.ts"
Cohesion: 0.16
Nodes (42): Cambios, 8. API (esbozo · Server Actions, nada público nuevo), 4. Permisos y Server Actions CMS · Promociones (`src/lib/content/permissions.ts`, `src/lib/content/promotions.ts`, `src/app/admin/promociones/actions.ts`), InlineEdit(), cancel(), close(), submit(), validate() (+34 more)

### Community 35 - "delete.ts"
Cohesion: 0.14
Nodes (23): Eliminación segura en dos pasos (`src/app/admin/programas/actions.ts`, `src/lib/content/delete.ts`, 002 R8 / RF-58), batchCascade(), batchKey(), Cascade, cascade(), confirmDelete(), confirmDeleteDepartures(), CONFLICT (+15 more)

### Community 36 - "public-catalog.ts"
Cohesion: 0.10
Nodes (24): GET(), get(), ProgramSearchResult, Departure, getPublishedProgramJson(), ListKind, now(), Priced (+16 more)

### Community 37 - "verifySession"
Cohesion: 0.16
Nodes (16): API · Spec 001b · Sesiones, login y logout del CMS, Cambios, DAL (solo servidor): `src/lib/auth/dal.ts`, Errores y mensajes exactos, Server Action: `login(prevState, formData)`, Server Action: `logout()`, 2. Requisitos, country (+8 more)

### Community 38 - "getProgramMedia"
Cohesion: 0.16
Nodes (18): Roadmap, Ruta corta, Specs, 11.1 Problema y alcance, 11.2 Diseño por pieza, 11.4 Requisitos y criterios UX del anexo, 11.5 Tareas, presupuesto M y orden de ejecución, 11.6 Riesgos y gotchas (+10 more)

### Community 39 - "public-catalog-params.ts"
Cohesion: 0.13
Nodes (16): 2. Contrato de URL y cargador de catálogo (`src/lib/content/public-catalog*.ts`), Parámetros de URL en `/` (`parseCatalogParams` / `buildCatalogHref`), Tipo `CatalogFacetOptions`, `CatalogPageResult` y `ProgramCardProps`, ACTIVE_PROMOTIONS, CATALOG_DURATIONS, CATALOG_LISTS, CatalogFacetOptions, CatalogPageResult (+8 more)

### Community 40 - "programs.ts"
Cohesion: 0.10
Nodes (15): CONFLICT, CREATE_FIELDS, DbTx, DUPLICATE_CODE, Editable, FIELDS, integer(), INVALID (+7 more)

### Community 41 - "Spec 002 · Modelo de contenido y API"
Cohesion: 0.12
Nodes (15): 10. Tareas, 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 8. API (esbozo) (+7 more)

### Community 42 - "ADR-005 · Concurrencia optimista en el contenido del CMS"
Cohesion: 0.29
Nodes (6): ADR-005 · Concurrencia optimista en el contenido del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 43 - "session.ts"
Cohesion: 0.13
Nodes (28): FORBIDDEN, instant, allowed(), FORBIDDEN, allowed(), can(), folderActor(), FORBIDDEN (+20 more)

### Community 44 - "Endpoint: `GET /api/programas/[codigo]`"
Cohesion: 0.29
Nodes (6): API · Spec 002 · Programa publicado, Cambios, Ejemplo, Endpoint: `GET /api/programas/[codigo]`, Entrada, Errores

### Community 45 - "proxy.ts"
Cohesion: 0.15
Nodes (7): parsePublicProgramCode(), checkProgram(), config, NO_STORE, proxy(), fetchMock, unavailable()

### Community 46 - "listPublishedCatalog"
Cohesion: 0.15
Nodes (16): 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance y dependencias, 6. Diseño, 7. Complejidad justificada, 8. Contrato HTTP / URL (sin endpoint JSON nuevo), 9. UX, Contrato de datos y parámetros de URL (+8 more)

### Community 47 - "batch.ts"
Cohesion: 0.18
Nodes (17): quotaHistory, bump(), CONFLICT, createDeparturesByCode(), lock(), parseQuickDepartures(), quickAdd(), retireDepartures() (+9 more)

### Community 48 - "UX · Gestión de programas y salidas"
Cohesion: 0.14
Nodes (13): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Editor (08–16, T16–T18) (+5 more)

### Community 49 - "content/rules.ts"
Cohesion: 0.19
Nodes (24): Respuesta correcta (`200`), 2. Requisitos, Módulos, 10. Tareas, 5. Inventario de reutilización, Contrato de datos, amount(), newBadgeOf() (+16 more)

### Community 50 - "shell.test.tsx"
Cohesion: 0.22
Nodes (12): AdminLayout(), SessionShell(), ProgramSearch(), Results, SearchResults(), CmsShell(), focusContent(), navigation (+4 more)

### Community 51 - "_editor/editor.tsx"
Cohesion: 0.08
Nodes (34): Content, DraftGroup, Drafts, Editor(), errors, GeneralGroup, Group, groups (+26 more)

### Community 52 - "scripts"
Cohesion: 0.13
Nodes (15): scripts, admin:create, build, check, db:generate, db:migrate, dev, dup (+7 more)

### Community 53 - "banners/actions.test.ts"
Cohesion: 0.22
Nodes (21): Server Actions · `src/app/admin/banners/actions.ts`, 8. API (esbozo; detalle en `api.md`), Campos añadidos / actualizados en `createBannerAction` y `updateBannerAction`, 8. API y contratos (esbozo; detalle en `api.md`), actor(), createBannerAction(), reorderBannersAction(), setBannerStateAction() (+13 more)

### Community 54 - "ADR-004 · Proceso diario de retirada (cron en Railway)"
Cohesion: 0.29
Nodes (6): ADR-004 · Proceso diario de retirada (cron en Railway), Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 55 - "getAgencyConfig"
Cohesion: 0.62
Nodes (7): 2. Requisitos, Prerrequisitos y decisiones abiertas para el Board, email(), getAgencyConfig(), phone(), siteUrl(), text()

### Community 56 - "validate.ts"
Cohesion: 0.15
Nodes (20): ascii(), BLOCKED_V4, ebmlDocType(), ftypBrand(), GLOBAL_V6, ImageMime, ipv6Groups(), isMp4() (+12 more)

### Community 57 - "block-5.tsx"
Cohesion: 0.10
Nodes (30): searchProgramsAction(), Block4(), groups, IncludesData, ListKind, Mode, modes, Preview() (+22 more)

### Community 58 - "board.ts"
Cohesion: 0.10
Nodes (24): BoardControls(), BoardRetry(), BoardTabs(), labels, monthLabel, tabs, AdminPage(), Board() (+16 more)

### Community 59 - "devDependencies"
Cohesion: 0.17
Nodes (12): devDependencies, eslint@^9, eslint-config-next@16.4.6, jscpd@^5, knip@^6, @types/react-dom@^19, vitest@^5, eslint (+4 more)

### Community 60 - "media.ts"
Cohesion: 0.10
Nodes (19): banners, bannerSlides, bannerSlot, blogPosts, blogSyncRuns, contentState, mediaAssetId(), mediaAssets (+11 more)

### Community 61 - "_catalogos/editor.tsx"
Cohesion: 0.21
Nodes (17): CatalogAlert(), CatalogEditor(), close(), fail(), open(), remove(), requestPreview(), submit() (+9 more)

### Community 62 - "catalog-filters.tsx"
Cohesion: 0.21
Nodes (11): CatalogFilters(), follow(), navigate(), submit(), cityKey(), durations, Option, sorts (+3 more)

### Community 63 - "board.ts"
Cohesion: 0.11
Nodes (29): AutomationHistory(), AutomationsPage(), date, headings, instant, departure, earlierQuota, earlierRetirement (+21 more)

### Community 64 - "blog-html.ts"
Cohesion: 0.17
Nodes (21): ADR-0006, clean(), decodeEntities(), divContent(), Draft, elementText(), extractMegaBlogPosts(), finish() (+13 more)

### Community 65 - "storage.ts"
Cohesion: 0.20
Nodes (14): assertKey(), connection(), createVideoUploadUrl(), httpsBase(), publicMediaUrl(), putMediaObject(), required(), SniffedObject (+6 more)

### Community 66 - "public-detail.ts"
Cohesion: 0.16
Nodes (7): programTag(), CatalogEntry, getProgramDetailRecord(), ProgramDetailRecord, PublicAgencyConfig, ENV, NOW

### Community 67 - "block-6.tsx"
Cohesion: 0.11
Nodes (26): Block5(), moveDay(), PasteDialog(), PasteRows, reviewItinerary(), validDay(), Block6(), Hotel (+18 more)

### Community 68 - "app/page.test.tsx"
Cohesion: 0.12
Nodes (19): HomePage(), activeBanners, cardImage, filters, heroBanner, posts, render(), snapshot (+11 more)

### Community 69 - "board.test.ts"
Cohesion: 0.14
Nodes (9): FLASH, staff, whoami, conn(), lookup, people, SUMMER, trip() (+1 more)

### Community 70 - "formatMtpe"
Cohesion: 0.14
Nodes (21): DuplicateDeparture(), Program, control, errors, Field, modal, reasons, secondary (+13 more)

### Community 71 - "home-demo.ts"
Cohesion: 0.15
Nodes (12): PromotionStyle, cruise, flashSale, holyWeek, HOME_DEMO_HREF, homeDemoBanners, nationalHoliday, program() (+4 more)

### Community 72 - "format.ts"
Cohesion: 0.08
Nodes (31): 10. Tareas, 6. Diseño, Mapa de código, Módulos, Permisos, Prerrequisitos (decisiones del Board aprobadas el 2026-12-05 · `task_059881548a11`, `gate_b1930816f89a`), Tests, Módulos (+23 more)

### Community 73 - "getPublicActiveBanners"
Cohesion: 0.36
Nodes (8): Cambios, 1. Portada `/` (`src/app/page.tsx`), 5. Server Actions y lecturas · Banners y Popups (`src/app/admin/banners/actions.ts`, `src/lib/media/banners.ts`, `src/lib/media/rules.ts`), API · Spec 013 · Rediseño de la home pública y adaptación del CMS, Cambios, Forma devuelta por `getActiveBanners()` / `getPublicActiveBanners()`, getActiveBanners(), getPublicActiveBanners()

### Community 74 - "login/actions.test.ts"
Cohesion: 0.18
Nodes (12): login(), attempt(), failedAttempts(), form(), jar, LOGIN_FAILED, revokeAllSessionsAsAdmin(), sessionCount() (+4 more)

### Community 75 - "medios/actions.ts"
Cohesion: 0.36
Nodes (10): Server Actions · `src/app/admin/medios/actions.ts`, 11.3 Caché (`"use cache"` y tags existentes), Almacenamiento R2, optimización y seguridad, Permisos, confirmVideoUploadAction(), createExternalVideoAction(), requestVideoUploadAction(), saveProgramMediaAction() (+2 more)

### Community 76 - "verifySession"
Cohesion: 0.18
Nodes (11): 10. Tareas, 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 7. Complejidad justificada, 8. API (esbozo), 9. UX (+3 more)

### Community 77 - "departures.ts"
Cohesion: 0.09
Nodes (25): db(), GET(), getDb(), conn(), BAD, CONFLICT, countOrNull(), createDeparture() (+17 more)

### Community 78 - "UX · Detalle del programa"
Cohesion: 0.20
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, UX · Detalle del programa

### Community 79 - "banners-manager.tsx"
Cohesion: 0.15
Nodes (18): Banner, BannerFields, BannerForm(), submit(), control, MediaOption, MediaSelect(), slots (+10 more)

### Community 80 - "[codigo]/page.tsx"
Cohesion: 0.12
Nodes (25): react, DetailFocus(), heading(), mount(), ProgramError(), ProgramNotFound(), metadata, ProgramPage() (+17 more)

### Community 81 - "parseCatalogParams"
Cohesion: 0.26
Nodes (10): 2. Requisitos, Tests, facets, raw, render(), buildCatalogHref(), isDate(), parseCatalogParams() (+2 more)

### Community 82 - "dependencies"
Cohesion: 0.18
Nodes (11): dependencies, @aws-sdk/client-s3@3.1185.0, @aws-sdk/s3-request-presigner@3.1185.0, drizzle-orm@0.45.4, next@16.4.6, pg@8.23.1, react@19.3.0, react-dom@19.3.0 (+3 more)

### Community 83 - "programId"
Cohesion: 0.29
Nodes (8): Ejemplo, Entrada, Errores, Respuesta correcta, Server action: `saveBlockAction(programId, version, block, rows)`, programId(), day(), departure()

### Community 84 - "react-dom"
Cohesion: 0.20
Nodes (6): react-dom, button(), Control, MegaBlogPost, MegaBlogSection(), posts

### Community 85 - "media/rules.ts"
Cohesion: 0.12
Nodes (17): Lecturas para Server Components (sin endpoint HTTP público adicional), sharp@0.35.6, sharp, OptimizedImage, optimizeImage(), BannerRuleInput, BannerSlot, byPosition() (+9 more)

### Community 86 - "batch.test.ts"
Cohesion: 0.15
Nodes (12): QUICK_ADD_REASON, all(), COMMON, Created, pg(), Preview, quotaLog(), ROLES (+4 more)

### Community 87 - "clone.ts"
Cohesion: 0.11
Nodes (22): 10. Tareas, 3. Server Actions CMS · Programas (`src/app/admin/programas/actions.ts`), Campos añadidos a `createProgram` y `updateProgram` (`parseProgramInput`), cloneProgramAction(), createProgram(), fields, NewProgram(), submitProgram() (+14 more)

### Community 88 - "retire-departures.ts"
Cohesion: 0.17
Nodes (11): ADR-0004, Entity, errorCode(), LOCK_KEY, main(), retire(), ADR-0005, Tx (+3 more)

### Community 89 - "ADR-006 · Dependencias para optimización y subida de medios"
Cohesion: 0.29
Nodes (6): ADR-006 · Dependencias para optimización y subida de medios, Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-05), Impacto por agente, Motivo y trade-offs

### Community 90 - "login/page.test.tsx"
Cohesion: 0.29
Nodes (8): metadata, errorMessages, LoginForm(), instant, LoginPage(), getCookie, useLoginActionState, SESSION_COOKIE

### Community 91 - "export.test.ts"
Cohesion: 0.25
Nodes (4): ProgramRows, clock, HomeFields, rows

### Community 92 - "ADR-003 · Sesiones y hash de contraseñas del CMS"
Cohesion: 0.29
Nodes (6): ADR-003 · Sesiones y hash de contraseñas del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-11-28), Impacto por agente, Motivo y trade-offs

### Community 93 - "admin-create.ts"
Cohesion: 0.31
Nodes (6): AdminCreateError, causeCode(), Code, createAdmin(), LOCK_KEY, main()

### Community 94 - "formatMtpe"
Cohesion: 0.11
Nodes (28): 2. Requisitos, Módulos (servidor, `src/lib/content`, solo servidor salvo `paste.ts` y `completeness`), price, ProgramList(), ProgramsPage(), ProgramsView(), Props, states (+20 more)

### Community 95 - "departures.test.ts"
Cohesion: 0.28
Nodes (6): db(), history(), MARCH, rows(), users_, validate

### Community 96 - "package.json"
Cohesion: 0.17
Nodes (11): tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3, @types/node@^24, engines, node, name, private, version (+3 more)

### Community 98 - "assets.ts"
Cohesion: 0.15
Nodes (31): 1. Prevención de reconfirmación: subida pendiente de un solo uso, 2. Cero conexiones ni bloqueos durante R2 y manejo de fallos/lentitud, 3. Presupuesto para implementación de Backend (sobre `675cc97`), 4. Pruebas que deben fallar hoy sobre `675cc97`, Borrado de medios y confirmación de vídeo, objectKey(), Asset, confirmVideoUpload() (+23 more)

### Community 99 - "validateSessionToken"
Cohesion: 0.27
Nodes (10): can(), cappedBody(), fail(), field(), POST(), as(), cookie, post() (+2 more)

### Community 100 - "Parte 2 · Ruta pública del detalle"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Parte 2 · Ruta pública del detalle

### Community 101 - "login/actions.ts"
Cohesion: 0.21
Nodes (14): 6. Diseño, authenticate(), COOKIE, LoginState, LOGIN_PATH, b64(), derive(), hashPassword() (+6 more)

### Community 102 - "visualResource"
Cohesion: 0.13
Nodes (27): 10. Tareas, 5. Inventario de reutilización, ProgramActionBar(), ProgramActionBarProps, ProgramCardImage, AgencyContact, PassengerPhoto, ProgramDetail() (+19 more)

### Community 103 - "listBannerMediaOptions"
Cohesion: 0.48
Nodes (7): BannersPage(), page(), listBannerMediaOptions(), listBannersForAdmin(), mediaColumns(), readBanners(), resolveMedia()

### Community 104 - "Spec 009 · CMS: gestión de programas"
Cohesion: 0.14
Nodes (13): 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 9. UX, Fuentes (consultadas el 2026-12-02) (+5 more)

### Community 105 - "disponibles/[codigo]/route.test.ts"
Cohesion: 0.38
Nodes (4): HEAD(), probe(), head(), snapshot

### Community 106 - "API · Spec 009 · CMS: gestión de programas"
Cohesion: 0.08
Nodes (25): API · Spec 009 · CMS: gestión de programas, Ejemplo, Ejemplo, Ejemplo, Entrada, Entrada, Entrada, Entrada (+17 more)

### Community 107 - "blog.ts"
Cohesion: 0.22
Nodes (14): download(), getMegaBlogStatus(), latestRun(), LOCK_KEY, mediaEnv(), pinnedGet(), publicAddress(), readLimited() (+6 more)

### Community 108 - "backup-media.sh"
Cohesion: 0.62
Nodes (6): bucket_url(), fail(), LC_ALL, list_source_keys(), request(), backup-media.sh script

### Community 109 - "API · Spec 005 · Medios, banners y Mega Blog"
Cohesion: 0.33
Nodes (6): API · Spec 005 · Medios, banners y Mega Blog, Eliminación en dos pasos · `src/lib/content/delete.ts`, Endpoint: `POST /api/admin/medios/imagen`, Entrada (`multipart/form-data`), Errores, Respuesta correcta (`201`)

### Community 110 - "Spec 005 · Medios y promoción"
Cohesion: 0.22
Nodes (6): 1. Problema y objetivo, 4. Fuera de alcance, 7. Complejidad justificada, 9. UX, Fuentes (consultadas el 2026-12-05), Spec 005 · Medios y promoción

### Community 112 - "next"
Cohesion: 0.18
Nodes (6): nextConfig, r2PublicBaseUrl, next, inter, metadata, register()

### Community 113 - "2. Requisitos"
Cohesion: 0.33
Nodes (4): 2. Requisitos, card(), fixture, ftyp()

### Community 114 - "promotions.ts"
Cohesion: 0.07
Nodes (43): ADR-0005, Contrato de `upsertPromotion(id, data, version?)` (`parsePromotionInput` + ADR-005), remove(), removeCatalogItem(), previewDelete(), created(), upsertPromotion(), userIdOrNull() (+35 more)

### Community 115 - "program-media.ts"
Cohesion: 0.12
Nodes (19): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Decisiones del Board aprobadas (2026-12-05, `gate_a83aaa1018d1`) (+11 more)

### Community 116 - "6. Diseño"
Cohesion: 0.40
Nodes (5): 6. Diseño, Datos (migración `drizzle/0005_*`, aditiva), Mapa de código, Prerrequisitos y decisiones del Board (aprobadas el 2026-12-05 · `gate_a83aaa1018d1`), Tests

### Community 117 - "loadPublishedCatalogSnapshot"
Cohesion: 0.12
Nodes (27): 10. Tareas, 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance y dependencias, 6. Diseño, 7. Complejidad justificada, 8. Contrato de ruta (sin endpoint JSON nuevo), 9. UX (+19 more)

### Community 119 - "Spec 013 · Rediseño de la home pública y adaptación del CMS"
Cohesion: 0.07
Nodes (27): 1. Objetivo y flujo, 1. Objetivo y flujo, 2. Componentes y tokens, 2. Componentes y tokens, 3. Responsive, 3. Responsive, 4. Estados y casos extremos, 4. Estados y casos extremos (+19 more)

### Community 120 - "schema.test.ts"
Cohesion: 0.07
Nodes (16): { db, url }, dir, fixture, htmlFile, NODE_OPTIONS, preload, AUDIT_COLUMNS, CATALOG_COLUMNS (+8 more)

### Community 121 - "ProgramJson"
Cohesion: 0.09
Nodes (29): 1. Problema y objetivo, 2. Requisitos, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 7. Complejidad justificada, 8. Contrato de componente (sin endpoints nuevos), 9. UX (+21 more)

### Community 122 - "assets.test.ts"
Cohesion: 0.25
Nodes (6): confirmVideo(), count(), MP4_OK, S3, video(), whoami

### Community 126 - "UX · Rediseño de la home pública (`/`) y adaptación del CMS"
Cohesion: 0.22
Nodes (9): 1. Objetivo, flujo e inventario por sección, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 6. Microcopy exacto, 7. Criterios de aceptación UX, Inventario en el orden exacto del diseño, Pantallas CMS incluidas en la 013 (D3(b)) (+1 more)

### Community 152 - "overrides"
Cohesion: 0.67
Nodes (3): esbuild, overrides, @esbuild-kit/core-utils

## Knowledge Gaps
- **23 isolated node(s):** `ADR-0003`, `LC_ALL`, `ADR-0005`, `ADR-0005`, `ADR-0005` (+18 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 938 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **13 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `getDb()` connect `departures.ts` to `vitest`, `blog.test.ts`, `blocks.ts`, `banners.ts`, `banners.test.ts`, `[id]/page.tsx`, `catalogs.ts`, `delete.test.ts`, `programas/actions.ts`, `delete.ts`, `public-catalog.ts`, `verifySession`, `getProgramMedia`, `programs.ts`, `session.ts`, `batch.ts`, `getAgencyConfig`, `board.ts`, `board.ts`, `public-detail.ts`, `board.test.ts`, `getPublicActiveBanners`, `login/actions.test.ts`, `medios/actions.ts`, `batch.test.ts`, `clone.ts`, `retire-departures.ts`, `admin-create.ts`, `formatMtpe`, `departures.test.ts`, `sync-mega-blog.ts`, `assets.ts`, `validateSessionToken`, `login/actions.ts`, `listBannerMediaOptions`, `blog.ts`, `promotions.ts`, `program-media.ts`, `loadPublishedCatalogSnapshot`, `schema.test.ts`, `assets.test.ts`?**
  _High betweenness centrality (0.110) - this node is a cross-community bridge._
- **What connects `ADR-0003`, `LC_ALL`, `ADR-0005` to the rest of the system?**
  _23 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `vitest` be split into smaller, more focused modules?**
  _Cohesion score 0.08333333333333333 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `vitest` to `blog.test.ts`, `program-card.tsx`, `blocks.ts`, `home-hero-banner.tsx`, `banners.test.ts`, `catalogs.ts`, `schema.ts`, `delete.test.ts`, `public-catalog.ts`, `verifySession`, `session.ts`, `proxy.ts`, `content/rules.ts`, `shell.test.tsx`, `_editor/editor.tsx`, `banners/actions.test.ts`, `validate.ts`, `block-5.tsx`, `board.ts`, `devDependencies`, `board.ts`, `storage.ts`, `public-detail.ts`, `block-6.tsx`, `app/page.test.tsx`, `board.test.ts`, `format.ts`, `login/actions.test.ts`, `departures.ts`, `banners-manager.tsx`, `[codigo]/page.tsx`, `parseCatalogParams`, `react-dom`, `media/rules.ts`, `batch.test.ts`, `login/page.test.tsx`, `export.test.ts`, `formatMtpe`, `departures.test.ts`, `package.json`, `validateSessionToken`, `login/actions.ts`, `visualResource`, `disponibles/[codigo]/route.test.ts`, `next`, `2. Requisitos`, `promotions.ts`, `schema.test.ts`, `assets.test.ts`?**
  _High betweenness centrality (0.090) - this node is a cross-community bridge._
- **Should `Megatravel web` be split into smaller, more focused modules?**
  _Cohesion score 0.04878048780487805 - nodes in this community are weakly interconnected._
- **Why does `react` connect `[codigo]/page.tsx` to `program-card.tsx`, `home-hero-banner.tsx`, `[id]/page.tsx`, `verifySession`, `shell.test.tsx`, `_editor/editor.tsx`, `block-5.tsx`, `board.ts`, `_catalogos/editor.tsx`, `catalog-filters.tsx`, `board.ts`, `block-6.tsx`, `app/page.test.tsx`, `formatMtpe`, `format.ts`, `banners-manager.tsx`, `parseCatalogParams`, `dependencies`, `react-dom`, `clone.ts`, `login/page.test.tsx`, `formatMtpe`, `package.json`, `visualResource`, `next`, `promotions.ts`?**
  _High betweenness centrality (0.060) - this node is a cross-community bridge._
- **Should `Funcionales` be split into smaller, more focused modules?**
  _Cohesion score 0.08695652173913043 - nodes in this community are weakly interconnected._