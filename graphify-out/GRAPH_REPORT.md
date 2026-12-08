# Graph Report - s013-t10  (2026-12-07)

## Corpus Check
- 267 files · ~274,227 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: (none) 7, .toml 1, .example 1)

## Summary
- 2191 nodes · 5808 edges · 127 communities (114 shown, 13 thin omitted)
- Extraction: 88% EXTRACTED · 12% INFERRED · 0% AMBIGUOUS · INFERRED: 695 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `3491dbf4`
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
- [codigo]/page.tsx
- backup.sh
- diseno/README.md
- react-dom
- catalogs.ts
- schema.ts
- delete.test.ts
- programas/actions.ts
- delete.ts
- public-catalog.ts
- formatMtpe
- getProgramMedia
- public-catalog.ts
- programs.ts
- Spec 002 · Modelo de contenido y API
- ADR-005 · Concurrencia optimista en el contenido del CMS
- session.ts
- Endpoint: `GET /api/programas/[codigo]`
- validateSessionToken
- Parte 2 · Página pública de listado, buscador y filtros
- batch.ts
- UX · Gestión de programas y salidas
- content/rules.ts
- next
- _editor/editor.tsx
- scripts
- banners/actions.test.ts
- ADR-004 · Proceso diario de retirada (cron en Railway)
- UX · Card del programa
- validate.ts
- block-4.tsx
- board.ts
- package.json
- media.ts
- automatizaciones/page.test.tsx
- blog.test.ts
- board.ts
- blog-html.ts
- storage.ts
- block-5.tsx
- block-6.tsx
- app/page.test.tsx
- board.test.ts
- formatMtpe
- public-catalog.ts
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
- batch.test.ts
- ProgramActionBar
- retire-departures.ts
- catalogs.test.ts
- media/rules.ts
- UX · Detalle del programa
- ADR-003 · Sesiones y hash de contraseñas del CMS
- programas/actions.ts
- formatMtpe
- board.test.ts
- package.json
- sync-mega-blog.ts
- assets.ts
- validateSessionToken
- clone.test.ts
- admin-create.ts
- visualResource
- verifySession
- Spec 009 · CMS: gestión de programas
- program-media.test.ts
- API · Spec 009 · CMS: gestión de programas
- blog.ts
- backup-media.sh
- Server action: `deleteDeparturesAction(targets, confirmation)`
- 6. Diseño
- drizzle-kit
- app/layout.tsx
- Server action: `createDeparturesAction(mtpeCode, dates, data, publish)`
- promotions.ts
- UX · Medios y promoción
- departures-calendar.tsx
- public-detail.ts
- Spec 013 · Rediseño de la home pública y adaptación del CMS
- schema.test.ts
- ProgramJson
- assets.test.ts
- blocks-7-9.test.tsx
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
- `5. Interacciones y validaciones` --references--> `Tab`  [INFERRED]
  docs/specs/013-web-home-rediseno/ux.md → src/lib/content/board.ts
- `1. Problema y objetivo` --references--> `ProgramJson`  [INFERRED]
  docs/specs/003-web-listado-programas/spec.md → src/lib/content/export.ts
- `7. Complejidad justificada` --references--> `ProgramJson`  [INFERRED]
  docs/specs/003-web-listado-programas/spec.md → src/lib/content/export.ts
- `8. Contrato de componente (sin endpoints nuevos)` --references--> `ProgramJson`  [INFERRED]
  docs/specs/003-web-listado-programas/spec.md → src/lib/content/export.ts
- `Mapa de código` --references--> `ProgramJson`  [INFERRED]
  docs/specs/003-web-listado-programas/spec.md → src/lib/content/export.ts

## Import Cycles
- 2-file cycle: `src/db/schema/catalog.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts`
- 3-file cycle: `src/db/schema.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts -> src/db/schema.ts`

## Communities (127 total, 13 thin omitted)

### Community 0 - "_common.py"
Cohesion: 0.16
Nodes (5): block(), load_config(), normalize(), ok(), read_event()

### Community 1 - "getDb"
Cohesion: 0.20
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
Cohesion: 0.13
Nodes (8): vitest, { db, url }, dir, fixture, htmlFile, NODE_OPTIONS, preload, register()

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
Nodes (22): BannerMedia, CONFLICT, instant(), isBannerSlot(), isBannerState(), isDate(), isPosition(), MediaRow (+14 more)

### Community 23 - "ci.yml"
Cohesion: 0.07
Nodes (29): runs-on, services, steps, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, TEST_DATABASE_URL, jobs (+21 more)

### Community 24 - "catalog.ts"
Cohesion: 0.07
Nodes (36): Datos (migración `drizzle/0003_*`, aditiva), Modelo de datos (`drizzle/0007_home_redesign.sql`, aditiva), audit(), contentState, itineraryDays, listItemKind, money(), optionalTours (+28 more)

### Community 25 - "home-hero-banner.tsx"
Cohesion: 0.16
Nodes (21): 10. Tareas, 10. Tareas, HomeHeroBanner(), PromoCard(), PromoBannerStrip(), StripBanner, Media, PopupBanner (+13 more)

### Community 26 - "Estado del proyecto"
Cohesion: 0.40
Nodes (4): Estado del proyecto, Producción, Siguiente paso, Specs

### Community 27 - "[codigo]/page.tsx"
Cohesion: 0.18
Nodes (12): DetailFocus(), heading(), mount(), metadata, ProgramPage(), Props, PublishedProgram(), html() (+4 more)

### Community 28 - "backup.sh"
Cohesion: 0.50
Nodes (3): BACKUP_ARCHIVE, PGCONNECT_TIMEOUT, backup.sh script

### Community 30 - "react-dom"
Cohesion: 0.18
Nodes (7): react-dom, departure, program, render(), MegaBlogPost, MegaBlogSection(), posts

### Community 31 - "catalogs.ts"
Cohesion: 0.07
Nodes (45): Lecturas de servidor (RSC), upsertCatalogItemAction(), CatalogAlert(), CatalogEditor(), close(), fail(), open(), remove() (+37 more)

### Community 32 - "schema.ts"
Cohesion: 0.12
Nodes (13): adminCreate(), { db, url }, { db, url }, departure(), fixedClock, NODE_OPTIONS, NOW, retireDepartures() (+5 more)

### Community 33 - "delete.test.ts"
Cohesion: 0.15
Nodes (11): NEW_LEAVES, Preview, preview(), PROGRAM_CASCADE, [program, departure, country, promotion], q(), ROLE_X_LEAF, sizes() (+3 more)

### Community 34 - "programas/actions.ts"
Cohesion: 0.26
Nodes (23): 10. Tareas, 3. Server Actions CMS · Programas (`src/app/admin/programas/actions.ts`), Campos añadidos a `createProgram` y `updateProgram` (`parseProgramInput`), submit(), validate(), actor(), cloneProgramAction(), createDeparture() (+15 more)

### Community 35 - "delete.ts"
Cohesion: 0.14
Nodes (24): Eliminación segura en dos pasos (`src/app/admin/programas/actions.ts`, `src/lib/content/delete.ts`, 002 R8 / RF-58), batchCascade(), batchKey(), Cascade, cascade(), confirmDelete(), confirmDeleteDepartures(), CONFLICT (+16 more)

### Community 36 - "public-catalog.ts"
Cohesion: 0.08
Nodes (22): drizzle-orm, GET(), ADR-0003, userRole, ProgramSearchResult, NOW, Departure, ListKind (+14 more)

### Community 37 - "formatMtpe"
Cohesion: 0.19
Nodes (16): Módulos (servidor, `src/lib/content`, solo servidor salvo `paste.ts` y `completeness`), QuickAdd(), submit(), searchProgramsAction(), Block9(), Program, date, Departures() (+8 more)

### Community 38 - "getProgramMedia"
Cohesion: 0.14
Nodes (21): Roadmap, Ruta corta, Specs, 11.1 Problema y alcance, 11.4 Requisitos y criterios UX del anexo, 11.5 Tareas, presupuesto M y orden de ejecución, 11.6 Riesgos y gotchas, 11. Anexo · Montaje en la web pública y retirada de la vista previa del CMS (+13 more)

### Community 39 - "public-catalog.ts"
Cohesion: 0.08
Nodes (45): 2. Requisitos, 4. Fuera de alcance y dependencias, Módulos, Tests, Parámetros de URL en `/` (`parseCatalogParams` / `buildCatalogHref`), Tipo `CatalogFacetOptions`, `CatalogPageResult` y `ProgramCardProps`, CatalogPage(), HomePageProps (+37 more)

### Community 40 - "programs.ts"
Cohesion: 0.07
Nodes (26): CHILD_META, ChildTable, CLONE_PARTS, cloneProgram(), DEPARTURE_META, isMtpeCode(), omit(), PROGRAM_META (+18 more)

### Community 41 - "Spec 002 · Modelo de contenido y API"
Cohesion: 0.12
Nodes (15): 10. Tareas, 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 8. API (esbozo) (+7 more)

### Community 42 - "ADR-005 · Concurrencia optimista en el contenido del CMS"
Cohesion: 0.29
Nodes (6): ADR-005 · Concurrencia optimista en el contenido del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 43 - "session.ts"
Cohesion: 0.14
Nodes (29): Server Action · `src/app/admin/mega-blog/actions.ts`, Caché y rendimiento, FORBIDDEN, allowed(), FORBIDDEN, FORBIDDEN, syncMegaBlogAction(), FORBIDDEN (+21 more)

### Community 44 - "Endpoint: `GET /api/programas/[codigo]`"
Cohesion: 0.29
Nodes (6): API · Spec 002 · Programa publicado, Cambios, Ejemplo, Endpoint: `GET /api/programas/[codigo]`, Entrada, Errores

### Community 45 - "validateSessionToken"
Cohesion: 0.12
Nodes (19): Endpoint: `POST /api/admin/medios/imagen`, Entrada (`multipart/form-data`), Errores, Respuesta correcta (`201`), login(), errorMessages, LoginForm(), instant (+11 more)

### Community 46 - "Parte 2 · Página pública de listado, buscador y filtros"
Cohesion: 0.18
Nodes (11): 1. Problema y objetivo, 6. Diseño, 7. Complejidad justificada, 9. UX, Contrato de datos y parámetros de URL, Fuentes (consultadas el 2026-12-05), Mapa de código, Parte 2 · Página pública de listado, buscador y filtros (+3 more)

### Community 47 - "batch.ts"
Cohesion: 0.19
Nodes (17): bump(), CONFLICT, createDepartures(), createDeparturesByCode(), lock(), parseQuickDepartures(), quickAdd(), retireDepartures() (+9 more)

### Community 48 - "UX · Gestión de programas y salidas"
Cohesion: 0.14
Nodes (13): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Editor (08–16, T16–T18) (+5 more)

### Community 49 - "content/rules.ts"
Cohesion: 0.21
Nodes (19): Respuesta correcta (`200`), 2. Requisitos, Módulos, 10. Tareas, 5. Inventario de reutilización, Contrato de datos, clock(), listPrograms() (+11 more)

### Community 50 - "next"
Cohesion: 0.18
Nodes (13): nextConfig, r2PublicBaseUrl, next, AdminLayout(), metadata, SessionShell(), CmsShell(), focusContent() (+5 more)

### Community 51 - "_editor/editor.tsx"
Cohesion: 0.08
Nodes (33): Block8(), RelatedData, Content, ContentBlock(), DraftGroup, Drafts, Editor(), errors (+25 more)

### Community 52 - "scripts"
Cohesion: 0.13
Nodes (15): scripts, admin:create, build, check, db:generate, db:migrate, dev, dup (+7 more)

### Community 53 - "banners/actions.test.ts"
Cohesion: 0.21
Nodes (21): Server Actions · `src/app/admin/banners/actions.ts`, 5. Server Actions y lecturas · Banners y Popups (`src/app/admin/banners/actions.ts`, `src/lib/media/banners.ts`, `src/lib/media/rules.ts`), Campos añadidos / actualizados en `createBannerAction` y `updateBannerAction`, 8. API y contratos (esbozo; detalle en `api.md`), actor(), createBannerAction(), reorderBannersAction(), setBannerStateAction() (+13 more)

### Community 54 - "ADR-004 · Proceso diario de retirada (cron en Railway)"
Cohesion: 0.29
Nodes (6): ADR-004 · Proceso diario de retirada (cron en Railway), Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 55 - "UX · Card del programa"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, UX · Card del programa

### Community 56 - "validate.ts"
Cohesion: 0.14
Nodes (19): ascii(), BLOCKED_V4, ebmlDocType(), ftypBrand(), GLOBAL_V6, ImageMime, ipv6Groups(), isMp4() (+11 more)

### Community 57 - "block-4.tsx"
Cohesion: 0.24
Nodes (9): Block4(), groups, IncludesData, ListKind, Mode, modes, Preview(), ResourceEditor() (+1 more)

### Community 58 - "board.ts"
Cohesion: 0.09
Nodes (29): BoardControls(), BoardRetry(), BoardTabs(), labels, monthLabel, tabs, InlineEdit(), cancel() (+21 more)

### Community 59 - "package.json"
Cohesion: 0.14
Nodes (14): devDependencies, jscpd@^5, knip@^6, tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3, @types/react-dom@^19, typescript@^5, vitest@^5 (+6 more)

### Community 60 - "media.ts"
Cohesion: 0.11
Nodes (18): banners, bannerSlides, bannerSlot, blogPosts, blogSyncRuns, contentState, mediaAssetId(), mediaFolder (+10 more)

### Community 61 - "automatizaciones/page.test.tsx"
Cohesion: 0.24
Nodes (9): AutomationsPage(), departure, earlierQuota, earlierRetirement, html(), Log, newestQuota, newestRetirement (+1 more)

### Community 62 - "blog.test.ts"
Cohesion: 0.16
Nodes (8): auto, db(), fetchMock, fixture, requestMock, Route, rows(), runs()

### Community 63 - "board.ts"
Cohesion: 0.17
Nodes (22): 2. Requisitos, AutomationHistory(), date, headings, instant, timestamp, automationLog(), BoardGroup (+14 more)

### Community 64 - "blog-html.ts"
Cohesion: 0.07
Nodes (34): ADR-0006, ADR-006 · Dependencias para optimización y subida de medios, Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-05), Impacto por agente, Motivo y trade-offs, plain() (+26 more)

### Community 65 - "storage.ts"
Cohesion: 0.16
Nodes (26): 1. Prevención de reconfirmación: subida pendiente de un solo uso, 2. Cero conexiones ni bloqueos durante R2 y manejo de fallos/lentitud, 3. Presupuesto para implementación de Backend (sobre `675cc97`), 4. Pruebas que deben fallar hoy sobre `675cc97`, Borrado de medios y confirmación de vídeo, Módulos, objectKey(), confirmVideoUpload() (+18 more)

### Community 66 - "block-5.tsx"
Cohesion: 0.25
Nodes (6): editorForm(), FormProps, hotels, itinerary, rates, refresh

### Community 67 - "block-6.tsx"
Cohesion: 0.16
Nodes (17): BlockField(), blockInput, PasteRows, Block6(), Hotel, hotelFields, Price, priceAmount() (+9 more)

### Community 68 - "app/page.test.tsx"
Cohesion: 0.24
Nodes (9): HomePage(), activeBanners, cardImage, filters, heroBanner, posts, render(), snapshot (+1 more)

### Community 69 - "board.test.ts"
Cohesion: 0.22
Nodes (7): conn(), lookup, people, promotion(), SUMMER, trip(), trips

### Community 70 - "formatMtpe"
Cohesion: 0.16
Nodes (20): DuplicateDeparture(), Program, control, errors, Field, modal, reasons, secondary (+12 more)

### Community 71 - "public-catalog.ts"
Cohesion: 0.16
Nodes (19): PromotionFields(), validate(), anyOf(), byProgram(), compareKeys(), DEPARTURE_COLUMNS, facetsOf(), filterCatalogSnapshot() (+11 more)

### Community 72 - "safeHttpsUrl"
Cohesion: 0.09
Nodes (46): 10. Tareas, 1. Problema y objetivo, 2. Requisitos, 3. No debe cambiar, 4. Fuera de alcance, 6. Diseño, 7. Complejidad justificada, 8. Contrato de componente (sin endpoints nuevos) (+38 more)

### Community 73 - "loadPublishedCatalogSnapshot"
Cohesion: 0.19
Nodes (25): API · Spec 005 · Medios, banners y Mega Blog, Cambios, Eliminación en dos pasos · `src/lib/content/delete.ts`, Lecturas para Server Components (sin endpoint HTTP público adicional), Server Actions · `src/app/admin/medios/actions.ts`, 11.3 Caché (`"use cache"` y tags existentes), 1. Portada `/` (`src/app/page.tsx`), 8. API (esbozo; detalle en `api.md`) (+17 more)

### Community 74 - "banners.test.ts"
Cohesion: 0.15
Nodes (18): Transacción atómica y rollback (`createBanner` y `updateBanner`), bump(), createBanner(), current(), insertSlides(), PublicActiveBanners, reorderBanners(), setBannerState() (+10 more)

### Community 75 - "Parte 2 · Catálogo público"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Parte 2 · Catálogo público

### Community 76 - "verifySession"
Cohesion: 0.10
Nodes (26): API · Spec 001b · Sesiones, login y logout del CMS, Cambios, DAL (solo servidor): `src/lib/auth/dal.ts`, Errores y mensajes exactos, Server Action: `login(prevState, formData)`, Server Action: `logout()`, 10. Tareas, 1. Problema y objetivo (+18 more)

### Community 77 - "departures.ts"
Cohesion: 0.10
Nodes (19): BAD, CONFLICT, countOrNull(), createDeparture(), DepartureInput, Editable, isCount(), isoDate() (+11 more)

### Community 78 - "Parte 2 · Ruta pública del detalle"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Parte 2 · Ruta pública del detalle

### Community 79 - "banners-manager.tsx"
Cohesion: 0.19
Nodes (14): Banner, BannerFields, BannerForm(), submit(), control, MediaOption, MediaSelect(), slots (+6 more)

### Community 80 - "[codigo]/page.tsx"
Cohesion: 0.20
Nodes (15): Gotchas, react, ProgramError(), ProgramNotFound(), NotFoundStatus(), UnavailableProgramPage(), HeroBenefits(), Brand() (+7 more)

### Community 81 - "program-media.ts"
Cohesion: 0.18
Nodes (12): programs, mediaAssets, programMedia, programMediaSlot, CONFLICT, isSlot(), parseProgramMediaItems(), ProgramMediaItem (+4 more)

### Community 82 - "dependencies"
Cohesion: 0.15
Nodes (13): dependencies, @aws-sdk/client-s3@3.1185.0, @aws-sdk/s3-request-presigner@3.1185.0, drizzle-orm@0.45.4, next@16.4.6, pg@8.23.1, react@19.3.0, react-dom@19.3.0 (+5 more)

### Community 83 - "programId"
Cohesion: 0.29
Nodes (8): Ejemplo, Entrada, Errores, Respuesta correcta, Server action: `saveBlockAction(programId, version, block, rows)`, programId(), day(), departure()

### Community 84 - "paste.ts"
Cohesion: 0.26
Nodes (11): Block5(), moveDay(), PasteDialog(), reviewItinerary(), validDay(), reviewTable(), InvalidLine, lines() (+3 more)

### Community 85 - "departures.test.ts"
Cohesion: 0.28
Nodes (6): db(), history(), MARCH, rows(), users_, validate

### Community 86 - "batch.test.ts"
Cohesion: 0.15
Nodes (12): QUICK_ADD_REASON, all(), COMMON, Created, pg(), Preview, quotaLog(), ROLES (+4 more)

### Community 87 - "ProgramActionBar"
Cohesion: 0.29
Nodes (4): ProgramActionBar(), ProgramActionBarProps, button(), Control

### Community 88 - "retire-departures.ts"
Cohesion: 0.14
Nodes (15): ADR-0004, Entity, errorCode(), LOCK_KEY, main(), retire(), ADR-0005, Tx (+7 more)

### Community 89 - "catalogs.test.ts"
Cohesion: 0.29
Nodes (6): db(), lookup, NEW, sizes(), staff, TABLES

### Community 90 - "media/rules.ts"
Cohesion: 0.23
Nodes (11): BannerRuleInput, BannerSlot, byPosition(), FOLDER_PROFILES, isBannerActive(), isCountdownActive(), isMediaFolder(), MEDIA_FOLDERS (+3 more)

### Community 91 - "UX · Detalle del programa"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, UX · Detalle del programa

### Community 92 - "ADR-003 · Sesiones y hash de contraseñas del CMS"
Cohesion: 0.29
Nodes (6): ADR-003 · Sesiones y hash de contraseñas del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-11-28), Impacto por agente, Motivo y trade-offs

### Community 93 - "programas/actions.ts"
Cohesion: 0.25
Nodes (21): Cambios, 8. API (esbozo · Server Actions, nada público nuevo), BatchDialog(), reload(), submit(), admitted(), allowed(), assignPromotionAction() (+13 more)

### Community 94 - "formatMtpe"
Cohesion: 0.12
Nodes (22): price, ProgramList(), ProgramsPage(), ProgramsView(), Props, states, ButtonProps, buttons() (+14 more)

### Community 95 - "board.test.ts"
Cohesion: 0.11
Nodes (13): TABS, conn(), EXPECTED, FIXTURE, ids, NOW, program, allPrograms() (+5 more)

### Community 96 - "package.json"
Cohesion: 0.20
Nodes (9): @types/node@^24, @types/react@^19, engines, node, name, private, version, @types/node (+1 more)

### Community 98 - "assets.ts"
Cohesion: 0.13
Nodes (22): Asset, createExternalVideo(), Db, insert(), isFolder(), isVideoMime(), listMediaAssets(), mediaEnv() (+14 more)

### Community 99 - "validateSessionToken"
Cohesion: 0.26
Nodes (9): can(), cappedBody(), fail(), field(), POST(), as(), cookie, post() (+1 more)

### Community 100 - "clone.test.ts"
Cohesion: 0.29
Nodes (6): ids, pg(), REVIEWED_AT, sessionOf, snapshot(), staff

### Community 101 - "admin-create.ts"
Cohesion: 0.13
Nodes (21): 6. Diseño, AdminCreateError, causeCode(), Code, createAdmin(), LOCK_KEY, main(), authenticate() (+13 more)

### Community 102 - "visualResource"
Cohesion: 0.10
Nodes (26): 10. Tareas, 1. Problema y objetivo, 2. Requisitos, 3. No debe cambiar, 4. Fuera de alcance, 6. Diseño, 7. Complejidad justificada, 8. Contrato de componente (sin endpoints nuevos) (+18 more)

### Community 103 - "verifySession"
Cohesion: 0.25
Nodes (12): BannersPage(), instant, banner, elements(), fields, page(), refresh, listBannerMediaOptions() (+4 more)

### Community 104 - "Spec 009 · CMS: gestión de programas"
Cohesion: 0.14
Nodes (13): 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 9. UX, Fuentes (consultadas el 2026-12-02) (+5 more)

### Community 105 - "program-media.test.ts"
Cohesion: 0.33
Nodes (3): asset, db(), version()

### Community 106 - "API · Spec 009 · CMS: gestión de programas"
Cohesion: 0.13
Nodes (14): API · Spec 009 · CMS: gestión de programas, Ejemplo, Entrada, Entrada, Errores, Errores, Respuesta correcta, Respuesta correcta (+6 more)

### Community 107 - "blog.ts"
Cohesion: 0.20
Nodes (17): download(), getMegaBlogStatus(), latestRun(), LOCK_KEY, mediaEnv(), pinnedGet(), publicAddress(), readLimited() (+9 more)

### Community 108 - "backup-media.sh"
Cohesion: 0.62
Nodes (6): bucket_url(), fail(), LC_ALL, list_source_keys(), request(), backup-media.sh script

### Community 109 - "Server action: `deleteDeparturesAction(targets, confirmation)`"
Cohesion: 0.40
Nodes (5): Ejemplo, Entrada, Errores, Respuesta correcta, Server action: `deleteDeparturesAction(targets, confirmation)`

### Community 110 - "6. Diseño"
Cohesion: 0.40
Nodes (5): 6. Diseño, Datos (migración `drizzle/0005_*`, aditiva), Mapa de código, Prerrequisitos y decisiones del Board (aprobadas el 2026-12-05 · `gate_a83aaa1018d1`), Tests

### Community 113 - "Server action: `createDeparturesAction(mtpeCode, dates, data, publish)`"
Cohesion: 0.40
Nodes (5): Ejemplo, Entrada, Errores, Respuesta correcta, Server action: `createDeparturesAction(mtpeCode, dates, data, publish)`

### Community 114 - "promotions.ts"
Cohesion: 0.07
Nodes (45): ADR-0005, Contrato de `upsertPromotion(id, data, version?)` (`parsePromotionInput` + ADR-005), remove(), removeCatalogItem(), administrador(), confirmDelete(), previewDelete(), load() (+37 more)

### Community 115 - "UX · Medios y promoción"
Cohesion: 0.17
Nodes (9): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Decisiones del Board aprobadas (2026-12-05, `gate_a83aaa1018d1`) (+1 more)

### Community 116 - "departures-calendar.tsx"
Cohesion: 0.12
Nodes (14): countLabel(), Departure, DeparturesCalendar(), fullDate, Props, button(), ButtonProps, Departure (+6 more)

### Community 117 - "public-detail.ts"
Cohesion: 0.09
Nodes (46): 10. Tareas, 2. Requisitos, 3. No debe cambiar, 4. Fuera de alcance y dependencias, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 8. Contrato de ruta (sin endpoint JSON nuevo) (+38 more)

### Community 119 - "Spec 013 · Rediseño de la home pública y adaptación del CMS"
Cohesion: 0.18
Nodes (11): 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 6. Diseño, 7. Complejidad y excepciones justificadas, 9. UX, Decisiones cerradas del Board (2026-12-07), Fuentes (consultadas el 2026-12-07) (+3 more)

### Community 120 - "schema.test.ts"
Cohesion: 0.11
Nodes (12): sessions, AUDIT_COLUMNS, CATALOG_COLUMNS, ColumnRow, EXTERNAL_VIDEO, insertUser(), INVALID_PHC_HASHES, ownSchema() (+4 more)

### Community 121 - "ProgramJson"
Cohesion: 0.12
Nodes (20): 3. No debe cambiar, 5. Inventario de reutilización, 8. Contrato HTTP / URL (sin endpoint JSON nuevo), 1. Problema y objetivo, 5. Inventario de reutilización, 1. Endpoint público: `GET /api/programas/[codigo]` (`ProgramJson`), 2. Contrato de URL y cargador de catálogo (`src/lib/content/public-catalog*.ts`), API · Spec 013 · Rediseño de la home pública y adaptación del CMS (+12 more)

### Community 122 - "assets.test.ts"
Cohesion: 0.25
Nodes (6): confirmVideo(), count(), MP4_OK, S3, video(), whoami

### Community 124 - "blocks-7-9.test.tsx"
Cohesion: 0.28
Nodes (8): Control, edit(), elements(), general, related, tours, BlockEditing, saveEditor()

### Community 126 - "UX · Rediseño de la home pública (`/`) y adaptación del CMS"
Cohesion: 0.22
Nodes (9): 1. Objetivo, flujo e inventario por sección, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Pantallas CMS incluidas en la 013 (D3(b)) (+1 more)

### Community 152 - "overrides"
Cohesion: 0.67
Nodes (3): esbuild, overrides, @esbuild-kit/core-utils

## Knowledge Gaps
- **23 isolated node(s):** `ADR-0003`, `LC_ALL`, `ADR-0005`, `ADR-0005`, `ADR-0005` (+18 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 927 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **13 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `getDb()` connect `getDb` to `blocks.ts`, `banners.ts`, `catalogs.ts`, `delete.test.ts`, `delete.ts`, `public-catalog.ts`, `getProgramMedia`, `programs.ts`, `session.ts`, `validateSessionToken`, `batch.ts`, `content/rules.ts`, `board.ts`, `blog.test.ts`, `board.ts`, `storage.ts`, `board.test.ts`, `public-catalog.ts`, `loadPublishedCatalogSnapshot`, `banners.test.ts`, `verifySession`, `departures.ts`, `program-media.ts`, `departures.test.ts`, `batch.test.ts`, `retire-departures.ts`, `catalogs.test.ts`, `programas/actions.ts`, `formatMtpe`, `board.test.ts`, `sync-mega-blog.ts`, `assets.ts`, `clone.test.ts`, `admin-create.ts`, `verifySession`, `program-media.test.ts`, `blog.ts`, `promotions.ts`, `public-detail.ts`, `schema.test.ts`, `ProgramJson`, `assets.test.ts`?**
  _High betweenness centrality (0.108) - this node is a cross-community bridge._
- **What connects `ADR-0003`, `LC_ALL`, `ADR-0005` to the rest of the system?**
  _23 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Megatravel web` be split into smaller, more focused modules?**
  _Cohesion score 0.04878048780487805 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `vitest` to `getDb`, `blocks.ts`, `home-hero-banner.tsx`, `[codigo]/page.tsx`, `react-dom`, `catalogs.ts`, `schema.ts`, `delete.test.ts`, `public-catalog.ts`, `formatMtpe`, `public-catalog.ts`, `session.ts`, `validateSessionToken`, `content/rules.ts`, `next`, `_editor/editor.tsx`, `banners/actions.test.ts`, `validate.ts`, `board.ts`, `package.json`, `automatizaciones/page.test.tsx`, `blog.test.ts`, `blog-html.ts`, `storage.ts`, `block-5.tsx`, `app/page.test.tsx`, `board.test.ts`, `safeHttpsUrl`, `banners.test.ts`, `[codigo]/page.tsx`, `paste.ts`, `departures.test.ts`, `batch.test.ts`, `ProgramActionBar`, `retire-departures.ts`, `catalogs.test.ts`, `media/rules.ts`, `formatMtpe`, `board.test.ts`, `package.json`, `assets.ts`, `validateSessionToken`, `clone.test.ts`, `admin-create.ts`, `visualResource`, `verifySession`, `program-media.test.ts`, `promotions.ts`, `departures-calendar.tsx`, `public-detail.ts`, `schema.test.ts`, `ProgramJson`, `assets.test.ts`, `blocks-7-9.test.tsx`?**
  _High betweenness centrality (0.093) - this node is a cross-community bridge._
- **Should `Funcionales` be split into smaller, more focused modules?**
  _Cohesion score 0.08695652173913043 - nodes in this community are weakly interconnected._
- **Why does `drizzle-orm` connect `public-catalog.ts` to `getDb`, `vitest`, `blocks.ts`, `banners.ts`, `catalog.ts`, `catalogs.ts`, `schema.ts`, `delete.test.ts`, `delete.ts`, `programs.ts`, `session.ts`, `batch.ts`, `media.ts`, `blog.test.ts`, `board.ts`, `board.test.ts`, `public-catalog.ts`, `banners.test.ts`, `departures.ts`, `program-media.ts`, `dependencies`, `departures.test.ts`, `batch.test.ts`, `retire-departures.ts`, `catalogs.test.ts`, `board.test.ts`, `package.json`, `assets.ts`, `clone.test.ts`, `admin-create.ts`, `program-media.test.ts`, `blog.ts`, `promotions.ts`, `public-detail.ts`, `schema.test.ts`, `assets.test.ts`?**
  _High betweenness centrality (0.057) - this node is a cross-community bridge._
- **Should `vitest` be split into smaller, more focused modules?**
  _Cohesion score 0.12631578947368421 - nodes in this community are weakly interconnected._