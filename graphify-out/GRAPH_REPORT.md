# Graph Report - s013-fid1  (2026-12-07)

## Corpus Check
- 267 files · ~274,733 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: (none) 7, .toml 1, .example 1)

## Summary
- 2192 nodes · 5811 edges · 126 communities (114 shown, 12 thin omitted)
- Extraction: 88% EXTRACTED · 12% INFERRED · 0% AMBIGUOUS · INFERRED: 695 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `d5fe01e9`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- _common.py
- getDb
- Constitución
- Brief
- Megatravel web
- 00 · Proyecto
- Spec 001 · Fundaciones
- Arquitectura
- ADR-002 · Herramientas de desarrollo, CI y sensores
- Funcionales
- vitest
- Mapa de código
- CLAUDE.md
- ADR-001 · Stack del proyecto
- eslint
- blocks.ts
- compilerOptions
- banners.ts
- ci.yml
- catalog.ts
- home-hero-banner.tsx
- Estado del proyecto
- public-detail.ts
- backup.sh
- diseno/README.md
- catalogs.ts
- _catalogos/editor.tsx
- export.ts
- delete.test.ts
- programas/actions.ts
- delete.ts
- public-catalog.ts
- departures.tsx
- getProgramMedia
- public-catalog.ts
- programs.ts
- Spec 002 · Modelo de contenido y API
- ADR-005 · Concurrencia optimista en el contenido del CMS
- session.ts
- Endpoint: `GET /api/programas/[codigo]`
- Endpoint: `POST /api/admin/medios/imagen`
- Parte 2 · Página pública de listado, buscador y filtros
- batch.ts
- UX · Gestión de programas y salidas
- board.ts
- program-detail-sections.tsx
- _editor/editor.tsx
- scripts
- banners/actions.test.ts
- ADR-004 · Proceso diario de retirada (cron en Railway)
- UX · Card del programa
- validate.ts
- block-4.tsx
- board.test.ts
- package.json
- media.ts
- automatizaciones/page.test.tsx
- blog.test.ts
- taxonomy.ts
- blog-html.ts
- storage.ts
- medios/actions.ts
- block-6.tsx
- app/page.test.tsx
- confirmDelete
- formatMtpe
- CatalogEditor
- safeHttpsUrl
- loadPublishedCatalogSnapshot
- banners.test.ts
- Parte 2 · Catálogo público
- verifySession
- departures.ts
- Parte 2 · Ruta pública del detalle
- banners-manager.tsx
- [codigo]/page.tsx
- program-media.ts
- dependencies
- programId
- paste.ts
- departures.test.ts
- promotions.ts
- ADR-006 · Dependencias para optimización y subida de medios
- retire-departures.ts
- drizzle-orm
- media/rules.ts
- UX · Detalle del programa
- ADR-003 · Sesiones y hash de contraseñas del CMS
- programas/actions.ts
- next
- 6. Diseño
- package.json
- 6. Diseño
- assets.ts
- validateSessionToken
- clone.test.ts
- admin-create.ts
- ProgramJson
- verifySession
- Spec 009 · CMS: gestión de programas
- Spec 005 · Medios y promoción
- API · Spec 009 · CMS: gestión de programas
- blog.ts
- backup-media.sh
- 6. Diseño
- drizzle-kit
- API · Spec 013 · Rediseño de la home pública y adaptación del CMS
- promociones/page.test.tsx
- UX · Medios y promoción
- vitest
- loadPublishedCatalogSnapshot
- Spec 013 · Rediseño de la home pública y adaptación del CMS
- schema.test.ts
- completeness.ts
- assets.test.ts
- editor.test.tsx
- UX · Rediseño de la home pública (`/`) y adaptación del CMS
- overrides

## God Nodes (most connected - your core abstractions)
1. `getDb()` - 129 edges
2. `vitest` - 75 edges
3. `react` - 72 edges
4. `next` - 60 edges
5. `drizzle-orm` - 52 edges
6. `redactDbErrors()` - 48 edges
7. `ProgramJson` - 44 edges
8. `invalidateOnSuccess()` - 42 edges
9. `verifySession()` - 40 edges
10. `requireRole()` - 39 edges

## Surprising Connections (you probably didn't know these)
- `3. No debe cambiar` --references--> `ProgramJson`  [INFERRED]
  docs/specs/009-cms-gestion-programas/spec.md → src/lib/content/export.ts
- `Contrato de `upsertPromotion(id, data, version?)` (`parsePromotionInput` + ADR-005)` --references--> `parsePromotionInput()`  [INFERRED]
  docs/specs/013-web-home-rediseno/api.md → src/lib/content/promotions.ts
- `1. Problema y objetivo` --references--> `getAgencyConfig()`  [INFERRED]
  docs/specs/013-web-home-rediseno/spec.md → src/lib/content/public-detail.ts
- `7. Criterios de aceptación UX` --references--> `getAgencyConfig()`  [INFERRED]
  docs/specs/013-web-home-rediseno/ux.md → src/lib/content/public-detail.ts
- `4. Fuera de alcance` --references--> `getPublishedProgramJson()`  [INFERRED]
  docs/specs/004-web-detalle-programa/spec.md → src/lib/content/export.ts

## Import Cycles
- 2-file cycle: `src/db/schema/catalog.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts`
- 3-file cycle: `src/db/schema.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts -> src/db/schema.ts`

## Communities (126 total, 12 thin omitted)

### Community 0 - "_common.py"
Cohesion: 0.16
Nodes (5): block(), load_config(), normalize(), ok(), read_event()

### Community 1 - "getDb"
Cohesion: 0.14
Nodes (13): attempt(), failedAttempts(), form(), jar, LOGIN_FAILED, revokeAllSessionsAsAdmin(), sessionCount(), signIn() (+5 more)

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

### Community 10 - "vitest"
Cohesion: 0.09
Nodes (13): adminCreate(), { db, url }, retireDepartures(), Run, runNpmScript(), { db, url }, dir, fixture (+5 more)

### Community 13 - "ADR-001 · Stack del proyecto"
Cohesion: 0.33
Nodes (5): ADR-001 · Stack del proyecto, Alternativas descartadas, Consecuencias, Contexto, Decisión

### Community 14 - "eslint"
Cohesion: 0.40
Nodes (4): eslint@^9, eslint-config-next@16.4.6, eslint, eslint-config-next

### Community 20 - "blocks.ts"
Cohesion: 0.07
Nodes (25): BAD, Block, blockAction(), BLOCKS, bridge(), CONFLICT, Field, id() (+17 more)

### Community 21 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib (+11 more)

### Community 22 - "banners.ts"
Cohesion: 0.11
Nodes (23): BannerMedia, CONFLICT, instant(), isBannerSlot(), isBannerState(), isDate(), isPosition(), MediaRow (+15 more)

### Community 23 - "ci.yml"
Cohesion: 0.07
Nodes (29): runs-on, services, steps, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, TEST_DATABASE_URL, jobs (+21 more)

### Community 24 - "catalog.ts"
Cohesion: 0.12
Nodes (17): contentState, itineraryDays, listItemKind, money(), optionalTours, pricedLines(), programHotels, programListItems (+9 more)

### Community 25 - "home-hero-banner.tsx"
Cohesion: 0.13
Nodes (26): 10. Tareas, 10. Tareas, Gotchas, CatalogPage(), HomePageProps, metadata, ProgramCard(), HomeHeroBanner() (+18 more)

### Community 26 - "Estado del proyecto"
Cohesion: 0.40
Nodes (4): Estado del proyecto, Producción, Siguiente paso, Specs

### Community 27 - "public-detail.ts"
Cohesion: 0.15
Nodes (19): 2. Requisitos, Prerrequisitos y decisiones abiertas para el Board, Tests, programTag(), email(), getAgencyConfig(), getProgramDetailRecord(), getPublishedProgramDetail() (+11 more)

### Community 28 - "backup.sh"
Cohesion: 0.50
Nodes (3): BACKUP_ARCHIVE, PGCONNECT_TIMEOUT, backup.sh script

### Community 30 - "catalogs.ts"
Cohesion: 0.13
Nodes (15): upsertCatalogItemAction(), BaseItem, CatalogInput, CatalogRow, COLUMNS, CONFLICT, Field, INVALID (+7 more)

### Community 31 - "_catalogos/editor.tsx"
Cohesion: 0.16
Nodes (15): CatalogAlert(), CatalogError, errors, Item, Operation, RemovalResult, saveCatalog(), country (+7 more)

### Community 32 - "export.ts"
Cohesion: 0.08
Nodes (21): 3. No debe cambiar, { db, url }, departure(), fixedClock, NODE_OPTIONS, NOW, State, TODAY (+13 more)

### Community 33 - "delete.test.ts"
Cohesion: 0.14
Nodes (12): NEW_LEAVES, Preview, preview(), PROGRAM_CASCADE, [program, departure, country, promotion], q(), ROLE_X_LEAF, sizes() (+4 more)

### Community 34 - "programas/actions.ts"
Cohesion: 0.22
Nodes (28): 10. Tareas, 3. Server Actions CMS · Programas (`src/app/admin/programas/actions.ts`), Campos añadidos a `createProgram` y `updateProgram` (`parseProgramInput`), InlineEdit(), cancel(), close(), submit(), validate() (+20 more)

### Community 35 - "delete.ts"
Cohesion: 0.14
Nodes (24): Eliminación segura en dos pasos (`src/app/admin/programas/actions.ts`, `src/lib/content/delete.ts`, 002 R8 / RF-58), batchCascade(), batchKey(), Cascade, cascade(), confirmDelete(), confirmDeleteDepartures(), CONFLICT (+16 more)

### Community 36 - "public-catalog.ts"
Cohesion: 0.08
Nodes (29): 2. Requisitos, PromotionFields(), validate(), clock(), fold(), now(), ProgramSearchResult, searchPrograms() (+21 more)

### Community 37 - "departures.tsx"
Cohesion: 0.40
Nodes (5): date, Departures(), formatDate(), price, states

### Community 38 - "getProgramMedia"
Cohesion: 0.16
Nodes (18): Roadmap, Ruta corta, Specs, 11.1 Problema y alcance, 11.2 Diseño por pieza, 11.4 Requisitos y criterios UX del anexo, 11.5 Tareas, presupuesto M y orden de ejecución, 11.6 Riesgos y gotchas (+10 more)

### Community 39 - "public-catalog.ts"
Cohesion: 0.08
Nodes (38): 2. Contrato de URL y cargador de catálogo (`src/lib/content/public-catalog*.ts`), Parámetros de URL en `/` (`parseCatalogParams` / `buildCatalogHref`), Tipo `CatalogFacetOptions`, `CatalogPageResult` y `ProgramCardProps`, CatalogFilters(), follow(), navigate(), submit(), cityKey() (+30 more)

### Community 40 - "programs.ts"
Cohesion: 0.07
Nodes (27): CHILD_META, ChildTable, CLONE_PARTS, cloneProgram(), DEPARTURE_META, isMtpeCode(), omit(), parseMtpeCode() (+19 more)

### Community 41 - "Spec 002 · Modelo de contenido y API"
Cohesion: 0.12
Nodes (15): 10. Tareas, 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 8. API (esbozo) (+7 more)

### Community 42 - "ADR-005 · Concurrencia optimista en el contenido del CMS"
Cohesion: 0.29
Nodes (6): ADR-005 · Concurrencia optimista en el contenido del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 43 - "session.ts"
Cohesion: 0.13
Nodes (27): FORBIDDEN, allowed(), FORBIDDEN, assignPromotion(), FORBIDDEN, ADR-0005, userIdOrNull(), ForbiddenError (+19 more)

### Community 44 - "Endpoint: `GET /api/programas/[codigo]`"
Cohesion: 0.29
Nodes (6): API · Spec 002 · Programa publicado, Cambios, Ejemplo, Endpoint: `GET /api/programas/[codigo]`, Entrada, Errores

### Community 45 - "Endpoint: `POST /api/admin/medios/imagen`"
Cohesion: 0.50
Nodes (4): Endpoint: `POST /api/admin/medios/imagen`, Entrada (`multipart/form-data`), Errores, Respuesta correcta (`201`)

### Community 46 - "Parte 2 · Página pública de listado, buscador y filtros"
Cohesion: 0.12
Nodes (21): 1. Problema y objetivo, 2. Requisitos, 3. No debe cambiar, 4. Fuera de alcance y dependencias, 6. Diseño, 7. Complejidad justificada, 8. Contrato HTTP / URL (sin endpoint JSON nuevo), 9. UX (+13 more)

### Community 47 - "batch.ts"
Cohesion: 0.07
Nodes (36): Ejemplo, Entrada, Errores, Errores, Respuesta correcta, Server action: `createDeparturesAction(mtpeCode, dates, data, publish)`, bump(), CONFLICT (+28 more)

### Community 48 - "UX · Gestión de programas y salidas"
Cohesion: 0.14
Nodes (13): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Editor (08–16, T16–T18) (+5 more)

### Community 49 - "board.ts"
Cohesion: 0.15
Nodes (35): Respuesta correcta (`200`), 2. Requisitos, Módulos, 10. Tareas, 5. Inventario de reutilización, Contrato de datos, Módulos (servidor, `src/lib/content`, solo servidor salvo `paste.ts` y `completeness`), load() (+27 more)

### Community 50 - "program-detail-sections.tsx"
Cohesion: 0.23
Nodes (12): detailLink, DetailPhoto(), DetailSections(), DetailTable(), SectionProps, photo, VisualResource(), VisualResourceProps (+4 more)

### Community 51 - "_editor/editor.tsx"
Cohesion: 0.11
Nodes (22): Content, DraftGroup, Drafts, GeneralGroup, Group, groups, positions, ProgramField (+14 more)

### Community 52 - "scripts"
Cohesion: 0.13
Nodes (15): scripts, admin:create, build, check, db:generate, db:migrate, dev, dup (+7 more)

### Community 53 - "banners/actions.test.ts"
Cohesion: 0.21
Nodes (22): Server Actions · `src/app/admin/banners/actions.ts`, 8. API (esbozo; detalle en `api.md`), 5. Server Actions y lecturas · Banners y Popups (`src/app/admin/banners/actions.ts`, `src/lib/media/banners.ts`, `src/lib/media/rules.ts`), Campos añadidos / actualizados en `createBannerAction` y `updateBannerAction`, 8. API y contratos (esbozo; detalle en `api.md`), actor(), createBannerAction(), reorderBannersAction() (+14 more)

### Community 54 - "ADR-004 · Proceso diario de retirada (cron en Railway)"
Cohesion: 0.29
Nodes (6): ADR-004 · Proceso diario de retirada (cron en Railway), Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 55 - "UX · Card del programa"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, UX · Card del programa

### Community 56 - "validate.ts"
Cohesion: 0.14
Nodes (21): ascii(), BLOCKED_V4, ebmlDocType(), ftypBrand(), GLOBAL_V6, ImageMime, ipv6Groups(), isFolderObjectKey() (+13 more)

### Community 57 - "block-4.tsx"
Cohesion: 0.15
Nodes (18): Block4(), groups, IncludesData, ListKind, Mode, modes, Preview(), ResourceEditor() (+10 more)

### Community 58 - "board.test.ts"
Cohesion: 0.09
Nodes (28): BoardControls(), BoardRetry(), BoardTabs(), labels, monthLabel, tabs, AdminPage(), Board() (+20 more)

### Community 59 - "package.json"
Cohesion: 0.14
Nodes (14): devDependencies, knip@^6, tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3, @types/node@^24, @types/react@^19, typescript@^5, vitest@^5 (+6 more)

### Community 60 - "media.ts"
Cohesion: 0.11
Nodes (18): banners, bannerSlides, bannerSlot, blogPosts, blogSyncRuns, contentState, mediaAssetId(), mediaFolder (+10 more)

### Community 61 - "automatizaciones/page.test.tsx"
Cohesion: 0.16
Nodes (15): AutomationHistory(), AutomationsPage(), date, headings, instant, departure, earlierQuota, earlierRetirement (+7 more)

### Community 62 - "blog.test.ts"
Cohesion: 0.19
Nodes (8): auto, db(), fetchMock, fixture, requestMock, Route, rows(), runs()

### Community 63 - "taxonomy.ts"
Cohesion: 0.15
Nodes (14): airlines, categories, countries, cruiseLines, hexColor(), hotelCategories, origins, programAirlines (+6 more)

### Community 64 - "blog-html.ts"
Cohesion: 0.14
Nodes (23): ADR-0006, clean(), decodeEntities(), divContent(), Draft, elementText(), extractMegaBlogPosts(), finish() (+15 more)

### Community 65 - "storage.ts"
Cohesion: 0.17
Nodes (11): @aws-sdk/client-s3@3.1185.0, @aws-sdk/client-s3, httpsBase(), publicMediaUrl(), required(), SniffedObject, MP4, send (+3 more)

### Community 66 - "medios/actions.ts"
Cohesion: 0.34
Nodes (13): Server Actions · `src/app/admin/medios/actions.ts`, Almacenamiento R2, optimización y seguridad, Permisos, allowed(), can(), confirmVideoUploadAction(), createExternalVideoAction(), folderActor() (+5 more)

### Community 67 - "block-6.tsx"
Cohesion: 0.15
Nodes (15): PasteRows, Block6(), Hotel, hotelFields, Price, priceAmount(), priceFields, PricesData (+7 more)

### Community 68 - "app/page.test.tsx"
Cohesion: 0.18
Nodes (12): 2. Catálogo y cards relacionadas (`getProgramCardImages`), HomePage(), activeBanners, cardImage, filters, heroBanner, posts, render() (+4 more)

### Community 69 - "confirmDelete"
Cohesion: 0.29
Nodes (10): remove(), removeCatalogItem(), administrador(), confirmDelete(), previewDelete(), labels, removeProgram(), Confirmation (+2 more)

### Community 70 - "formatMtpe"
Cohesion: 0.08
Nodes (38): DuplicateDeparture(), Program, QuickAdd(), submit(), control, errors, Field, modal (+30 more)

### Community 71 - "CatalogEditor"
Cohesion: 0.38
Nodes (11): CatalogEditor(), close(), fail(), open(), remove(), requestPreview(), submit(), CatalogEntries() (+3 more)

### Community 72 - "safeHttpsUrl"
Cohesion: 0.09
Nodes (40): 10. Tareas, Tests, 5. Inventario de reutilización, 3. No debe cambiar, 5. Inventario de reutilización, 3. No debe cambiar, 5. Inventario de reutilización, ProgramActionBar() (+32 more)

### Community 73 - "loadPublishedCatalogSnapshot"
Cohesion: 0.29
Nodes (17): API · Spec 005 · Medios, banners y Mega Blog, Cambios, Eliminación en dos pasos · `src/lib/content/delete.ts`, Lecturas para Server Components (sin endpoint HTTP público adicional), Server Action · `src/app/admin/mega-blog/actions.ts`, 11.3 Caché (`"use cache"` y tags existentes), 1. Portada `/` (`src/app/page.tsx`), 6. Caché e invalidación (`src/lib/content/cache.ts`, `src/lib/content/cache.test.ts`) (+9 more)

### Community 74 - "banners.test.ts"
Cohesion: 0.15
Nodes (18): Transacción atómica y rollback (`createBanner` y `updateBanner`), bump(), createBanner(), current(), insertSlides(), PublicActiveBanners, reorderBanners(), setBannerState() (+10 more)

### Community 75 - "Parte 2 · Catálogo público"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Parte 2 · Catálogo público

### Community 76 - "verifySession"
Cohesion: 0.11
Nodes (18): API · Spec 001b · Sesiones, login y logout del CMS, Cambios, DAL (solo servidor): `src/lib/auth/dal.ts`, Errores y mensajes exactos, Server Action: `login(prevState, formData)`, Server Action: `logout()`, 10. Tareas, 1. Problema y objetivo (+10 more)

### Community 77 - "departures.ts"
Cohesion: 0.11
Nodes (20): getDb(), BAD, CONFLICT, countOrNull(), createDeparture(), DepartureInput, Editable, isCount() (+12 more)

### Community 78 - "Parte 2 · Ruta pública del detalle"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Parte 2 · Ruta pública del detalle

### Community 79 - "banners-manager.tsx"
Cohesion: 0.19
Nodes (14): Banner, BannerFields, BannerForm(), submit(), control, MediaOption, MediaSelect(), slots (+6 more)

### Community 80 - "[codigo]/page.tsx"
Cohesion: 0.11
Nodes (27): react, DetailFocus(), heading(), mount(), ProgramError(), ProgramNotFound(), metadata, ProgramPage() (+19 more)

### Community 81 - "program-media.ts"
Cohesion: 0.18
Nodes (11): programs, mediaAssets, programMedia, programMediaSlot, CONFLICT, isSlot(), parseProgramMediaItems(), ProgramMediaItem (+3 more)

### Community 82 - "dependencies"
Cohesion: 0.22
Nodes (9): dependencies, @aws-sdk/s3-request-presigner@3.1185.0, drizzle-orm@0.45.4, next@16.4.6, pg@8.23.1, react@19.3.0, react-dom@19.3.0, @aws-sdk/s3-request-presigner (+1 more)

### Community 83 - "programId"
Cohesion: 0.29
Nodes (8): Ejemplo, Entrada, Errores, Respuesta correcta, Server action: `saveBlockAction(programId, version, block, rows)`, programId(), day(), departure()

### Community 84 - "paste.ts"
Cohesion: 0.16
Nodes (16): Block5(), moveDay(), PasteDialog(), reviewItinerary(), validDay(), editorForm(), FormProps, hotels (+8 more)

### Community 85 - "departures.test.ts"
Cohesion: 0.12
Nodes (13): users, db(), history(), MARCH, rows(), users_, validate, allPrograms() (+5 more)

### Community 86 - "promotions.ts"
Cohesion: 0.33
Nodes (5): ADR-0005, isDate(), CONFLICT, parsePromotionInput(), PromotionInput

### Community 87 - "ADR-006 · Dependencias para optimización y subida de medios"
Cohesion: 0.29
Nodes (6): ADR-006 · Dependencias para optimización y subida de medios, Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-05), Impacto por agente, Motivo y trade-offs

### Community 88 - "retire-departures.ts"
Cohesion: 0.12
Nodes (12): ADR-0004, Entity, errorCode(), LOCK_KEY, main(), retire(), ADR-0005, Tx (+4 more)

### Community 89 - "drizzle-orm"
Cohesion: 0.14
Nodes (11): drizzle-orm, GET(), db(), lookup, NEW, sizes(), staff, TABLES (+3 more)

### Community 90 - "media/rules.ts"
Cohesion: 0.13
Nodes (15): sharp@0.35.6, sharp, OptimizedImage, BannerRuleInput, BannerSlot, byPosition(), FOLDER_PROFILES, isBannerActive() (+7 more)

### Community 91 - "UX · Detalle del programa"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, UX · Detalle del programa

### Community 92 - "ADR-003 · Sesiones y hash de contraseñas del CMS"
Cohesion: 0.29
Nodes (6): ADR-003 · Sesiones y hash de contraseñas del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-11-28), Impacto por agente, Motivo y trade-offs

### Community 93 - "programas/actions.ts"
Cohesion: 0.27
Nodes (19): Cambios, 8. API (esbozo · Server Actions, nada público nuevo), BatchDialog(), reload(), submit(), admitted(), allowed(), assignPromotionAction() (+11 more)

### Community 94 - "next"
Cohesion: 0.05
Nodes (42): nextConfig, r2PublicBaseUrl, next, AdminLayout(), metadata, SessionShell(), price, ProgramList() (+34 more)

### Community 95 - "6. Diseño"
Cohesion: 0.29
Nodes (7): 6. Diseño, Contrato de datos, Mapa de código, Módulos, Permisos, Prerrequisitos (decisiones del Board aprobadas el 2026-12-05 · `task_059881548a11`, `gate_b1930816f89a`), Tests

### Community 96 - "package.json"
Cohesion: 0.20
Nodes (9): jscpd@^5, @types/react-dom@^19, engines, node, name, private, version, jscpd (+1 more)

### Community 97 - "6. Diseño"
Cohesion: 0.29
Nodes (7): 6. Diseño, Datos (migración `drizzle/0003_*`, aditiva), Mapa de código, Permisos, Prerrequisitos, Tests, taxonomy()

### Community 98 - "assets.ts"
Cohesion: 0.14
Nodes (35): 1. Prevención de reconfirmación: subida pendiente de un solo uso, 2. Cero conexiones ni bloqueos durante R2 y manejo de fallos/lentitud, 3. Presupuesto para implementación de Backend (sobre `675cc97`), 4. Pruebas que deben fallar hoy sobre `675cc97`, Borrado de medios y confirmación de vídeo, Módulos, objectKey(), Asset (+27 more)

### Community 99 - "validateSessionToken"
Cohesion: 0.27
Nodes (10): can(), cappedBody(), fail(), field(), POST(), as(), cookie, post() (+2 more)

### Community 100 - "clone.test.ts"
Cohesion: 0.29
Nodes (6): ids, pg(), REVIEWED_AT, sessionOf, snapshot(), staff

### Community 101 - "admin-create.ts"
Cohesion: 0.11
Nodes (26): 6. Diseño, AdminCreateError, causeCode(), Code, createAdmin(), LOCK_KEY, main(), authenticate() (+18 more)

### Community 102 - "ProgramJson"
Cohesion: 0.09
Nodes (33): 1. Problema y objetivo, 2. Requisitos, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 8. Contrato de componente (sin endpoints nuevos) (+25 more)

### Community 103 - "verifySession"
Cohesion: 0.26
Nodes (13): BannersPage(), instant, banner, elements(), fields, page(), refresh, verifySession() (+5 more)

### Community 104 - "Spec 009 · CMS: gestión de programas"
Cohesion: 0.22
Nodes (8): 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 7. Complejidad justificada, 9. UX, Fuentes (consultadas el 2026-12-02), Spec 009 · CMS: gestión de programas

### Community 105 - "Spec 005 · Medios y promoción"
Cohesion: 0.33
Nodes (6): 1. Problema y objetivo, 4. Fuera de alcance, 7. Complejidad justificada, 9. UX, Fuentes (consultadas el 2026-12-05), Spec 005 · Medios y promoción

### Community 106 - "API · Spec 009 · CMS: gestión de programas"
Cohesion: 0.09
Nodes (21): API · Spec 009 · CMS: gestión de programas, Ejemplo, Ejemplo, Entrada, Entrada, Entrada, Errores, Errores (+13 more)

### Community 107 - "blog.ts"
Cohesion: 0.19
Nodes (19): download(), getMegaBlogStatus(), latestRun(), LOCK_KEY, mediaEnv(), pinnedGet(), publicAddress(), readLimited() (+11 more)

### Community 108 - "backup-media.sh"
Cohesion: 0.62
Nodes (6): bucket_url(), fail(), LC_ALL, list_source_keys(), request(), backup-media.sh script

### Community 110 - "6. Diseño"
Cohesion: 0.25
Nodes (8): 6. Diseño, Datos (migración `drizzle/0005_*`, aditiva), Mapa de código, Prerrequisitos y decisiones del Board (aprobadas el 2026-12-05 · `gate_a83aaa1018d1`), Tests, Modelo de datos (`drizzle/0007_home_redesign.sql`, aditiva), audit(), bridge()

### Community 112 - "API · Spec 013 · Rediseño de la home pública y adaptación del CMS"
Cohesion: 0.50
Nodes (3): 4. Permisos y Server Actions CMS · Promociones (`src/lib/content/permissions.ts`, `src/lib/content/promotions.ts`, `src/app/admin/promociones/actions.ts`), API · Spec 013 · Rediseño de la home pública y adaptación del CMS, Contrato de `upsertPromotion(id, data, version?)` (`parsePromotionInput` + ADR-005)

### Community 114 - "promociones/page.test.tsx"
Cohesion: 0.13
Nodes (21): PromotionRows(), PromotionsPage(), confirmation, Control, controls(), promotion, refresh, runEditor() (+13 more)

### Community 115 - "UX · Medios y promoción"
Cohesion: 0.22
Nodes (9): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Decisiones del Board aprobadas (2026-12-05, `gate_a83aaa1018d1`) (+1 more)

### Community 116 - "vitest"
Cohesion: 0.12
Nodes (16): react-dom, vitest, button(), Control, button(), ButtonProps, Departure, excluded (+8 more)

### Community 117 - "loadPublishedCatalogSnapshot"
Cohesion: 0.11
Nodes (25): 10. Tareas, 1. Problema y objetivo, 4. Fuera de alcance y dependencias, 6. Diseño, 7. Complejidad justificada, 8. Contrato de ruta (sin endpoint JSON nuevo), 9. UX, Contrato de datos (+17 more)

### Community 119 - "Spec 013 · Rediseño de la home pública y adaptación del CMS"
Cohesion: 0.20
Nodes (10): 1. Problema y objetivo, 4. Fuera de alcance, 6. Diseño, 7. Complejidad y excepciones justificadas, 9. UX, Decisiones cerradas del Board (2026-12-07), Fuentes (consultadas el 2026-12-07), Mapeo de tokens en `src/app/globals.css` (+2 more)

### Community 120 - "schema.test.ts"
Cohesion: 0.06
Nodes (22): created(), db(), FLASH, staff, whoami, AUDIT_COLUMNS, CATALOG_COLUMNS, ColumnRow (+14 more)

### Community 121 - "completeness.ts"
Cohesion: 0.47
Nodes (4): Completeness, CompletenessInput, ListKind, full

### Community 122 - "assets.test.ts"
Cohesion: 0.25
Nodes (6): confirmVideo(), count(), MP4_OK, S3, video(), whoami

### Community 124 - "editor.test.tsx"
Cohesion: 0.16
Nodes (15): Control, edit(), elements(), general, related, tours, Editor(), errors (+7 more)

### Community 126 - "UX · Rediseño de la home pública (`/`) y adaptación del CMS"
Cohesion: 0.20
Nodes (10): 1. Objetivo, flujo e inventario por sección, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 6. Microcopy exacto, 7. Criterios de aceptación UX, Inventario en el orden exacto del diseño, Pantallas CMS incluidas en la 013 (D3(b)) (+2 more)

### Community 152 - "overrides"
Cohesion: 0.67
Nodes (3): esbuild, overrides, @esbuild-kit/core-utils

## Knowledge Gaps
- **23 isolated node(s):** `ADR-0003`, `LC_ALL`, `ADR-0005`, `ADR-0005`, `ADR-0005` (+18 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 927 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **12 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `getDb()` connect `departures.ts` to `getDb`, `blocks.ts`, `banners.ts`, `public-detail.ts`, `catalogs.ts`, `export.ts`, `delete.test.ts`, `delete.ts`, `public-catalog.ts`, `getProgramMedia`, `programs.ts`, `session.ts`, `batch.ts`, `board.ts`, `board.test.ts`, `automatizaciones/page.test.tsx`, `blog.test.ts`, `medios/actions.ts`, `loadPublishedCatalogSnapshot`, `banners.test.ts`, `program-media.ts`, `departures.test.ts`, `promotions.ts`, `retire-departures.ts`, `drizzle-orm`, `programas/actions.ts`, `assets.ts`, `validateSessionToken`, `clone.test.ts`, `admin-create.ts`, `verifySession`, `blog.ts`, `promociones/page.test.tsx`, `loadPublishedCatalogSnapshot`, `schema.test.ts`, `assets.test.ts`?**
  _High betweenness centrality (0.100) - this node is a cross-community bridge._
- **What connects `ADR-0003`, `LC_ALL`, `ADR-0005` to the rest of the system?**
  _23 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `getDb` be split into smaller, more focused modules?**
  _Cohesion score 0.14166666666666666 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `vitest` to `getDb`, `vitest`, `blocks.ts`, `home-hero-banner.tsx`, `public-detail.ts`, `_catalogos/editor.tsx`, `export.ts`, `delete.test.ts`, `public-catalog.ts`, `public-catalog.ts`, `session.ts`, `batch.ts`, `board.ts`, `program-detail-sections.tsx`, `banners/actions.test.ts`, `validate.ts`, `board.test.ts`, `package.json`, `automatizaciones/page.test.tsx`, `blog.test.ts`, `blog-html.ts`, `storage.ts`, `app/page.test.tsx`, `formatMtpe`, `safeHttpsUrl`, `banners.test.ts`, `[codigo]/page.tsx`, `paste.ts`, `departures.test.ts`, `drizzle-orm`, `media/rules.ts`, `next`, `package.json`, `validateSessionToken`, `clone.test.ts`, `admin-create.ts`, `verifySession`, `promociones/page.test.tsx`, `loadPublishedCatalogSnapshot`, `schema.test.ts`, `completeness.ts`, `assets.test.ts`, `editor.test.tsx`?**
  _High betweenness centrality (0.094) - this node is a cross-community bridge._
- **Should `Megatravel web` be split into smaller, more focused modules?**
  _Cohesion score 0.04878048780487805 - nodes in this community are weakly interconnected._
- **Why does `drizzle-orm` connect `drizzle-orm` to `getDb`, `vitest`, `blocks.ts`, `banners.ts`, `catalog.ts`, `public-detail.ts`, `catalogs.ts`, `export.ts`, `delete.test.ts`, `delete.ts`, `public-catalog.ts`, `programs.ts`, `session.ts`, `batch.ts`, `board.ts`, `board.test.ts`, `media.ts`, `blog.test.ts`, `taxonomy.ts`, `banners.test.ts`, `departures.ts`, `program-media.ts`, `dependencies`, `departures.test.ts`, `promotions.ts`, `retire-departures.ts`, `package.json`, `assets.ts`, `clone.test.ts`, `admin-create.ts`, `blog.ts`, `schema.test.ts`, `assets.test.ts`?**
  _High betweenness centrality (0.051) - this node is a cross-community bridge._
- **Should `Funcionales` be split into smaller, more focused modules?**
  _Cohesion score 0.08695652173913043 - nodes in this community are weakly interconnected._