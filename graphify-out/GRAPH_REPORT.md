# Graph Report - s013-t3b  (2026-12-07)

## Corpus Check
- 255 files · ~268,804 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: (none) 7, .toml 1, .example 1)

## Summary
- 2147 nodes · 5513 edges · 133 communities (115 shown, 18 thin omitted)
- Extraction: 88% EXTRACTED · 12% INFERRED · 0% AMBIGUOUS · INFERRED: 682 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `ea12d299`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- _common.py
- Constitución
- Brief
- Megatravel web
- 00 · Proyecto
- Spec 001 · Fundaciones
- Arquitectura
- ADR-002 · Herramientas de desarrollo, CI y sensores
- Funcionales
- parseCatalogParams
- Mapa de código
- CLAUDE.md
- ADR-001 · Stack del proyecto
- devDependencies
- blocks.ts
- compilerOptions
- banners.ts
- ci.yml
- verifySession
- home-hero-banner.tsx
- Estado del proyecto
- retire-departures.test.ts
- backup.sh
- diseno/README.md
- departures.ts
- program-detail.tsx
- assets.ts
- delete.test.ts
- programas/actions.ts
- delete.ts
- app/page.test.tsx
- next
- schema.ts
- public-catalog.ts
- programs.ts
- Spec 002 · Modelo de contenido y API
- ADR-005 · Concurrencia optimista en el contenido del CMS
- blocks-7-9.test.tsx
- Endpoint: `GET /api/programas/[codigo]`
- validateSessionToken
- formatMtpe
- batch.ts
- UX · Gestión de programas y salidas
- board.ts
- API · Spec 009 · CMS: gestión de programas
- _editor/editor.tsx
- scripts
- [id]/page.tsx
- ADR-004 · Proceso diario de retirada (cron en Railway)
- UX · Card del programa
- validate.ts
- retire-departures.ts
- admin/page.test.tsx
- package.json
- program-media.ts
- automatizaciones/page.test.tsx
- login/page.test.tsx
- media/rules.ts
- blog-html.ts
- storage.ts
- block-5.tsx
- drizzle-kit
- admin-create.ts
- promotions.test.ts
- formatMtpe
- write
- format.ts
- editor.ts
- blocks-4-6.test.tsx
- Server action: `createDeparturesAction(mtpeCode, dates, data, publish)`
- promotions.ts
- optimize.ts
- automatizaciones/page.test.tsx
- safeHttpsUrl
- vitest
- programas/page.test.tsx
- dependencies
- session.ts
- public-detail.ts
- UX · Medios y promoción
- batch.test.ts
- visualResource
- assets.test.ts
- export.ts
- Spec 005 · Ola 4 integrada en Windows
- sync-mega-blog.ts
- medios/actions.ts
- salidas/actions.ts
- Specs 003 y 004 · Parte 2 · Ola 3 integrada en Windows
- Server action: `deleteDeparturesAction(targets, confirmation)`
- Spec 009 · Ajustes P2 de la Ola 3 integrados en Windows
- sync-mega-blog.test.ts
- embed.ts
- Specs 003 y 004 · Parte 1 · Ola 2 integrada en Windows
- getPublicActiveBanners
- getDb
- app/layout.tsx
- Spec 009 · Ola 5 · Fix QA-O4-01 integrado en Windows
- Spec 009 · CMS: gestión de programas
- Spec 009 · Ola 5 · T19 integrada en Windows
- blog.ts
- backup-media.sh
- Ajustes P2 integrados en Windows
- Specs 003 y 004 · Parte 2 · Ola 1 integrada en Windows
- Spec 005 · Ola 1 integrada en Windows
- Specs 003 y 004 · Parte 2 · Ola 2 integrada en Windows
- Spec 009 · Ola 4 integrada en Windows
- Spec 009 · Ola 5 · T17 y T18 integradas en Windows
- Spec 005 · Ola 2 integrada en Windows
- eslint
- Spec 013 · Rediseño de la home pública y adaptación del CMS
- schema.test.ts
- board.test.ts
- Specs 003 y 004 · Parte 1 integrada en Windows
- Spec 009 · Ola 2 integrada en Windows
- block-4.tsx
- Spec 009 · Ola 3 integrada en Windows
- UX · Rediseño de la home pública (`/`) y adaptación del CMS
- Spec 005 · Ola 3 integrada en Windows
- Spec 005 · Ajustes P2 integrados
- Parte 2 · Catálogo público
- UX · Detalle del programa
- Parte 2 · Ruta pública del detalle
- programas/actions.ts
- programId
- overrides

## God Nodes (most connected - your core abstractions)
1. `getDb()` - 126 edges
2. `vitest` - 71 edges
3. `react` - 62 edges
4. `next` - 59 edges
5. `drizzle-orm` - 51 edges
6. `redactDbErrors()` - 48 edges
7. `ProgramJson` - 43 edges
8. `invalidateOnSuccess()` - 42 edges
9. `isId()` - 38 edges
10. `safeHttpsUrl()` - 38 edges

## Surprising Connections (you probably didn't know these)
- `Evidencia local del 6 de diciembre de 2026` --references--> `getPublishedProgramDetail()`  [INFERRED]
  docs/estado.md → src/lib/content/public-detail.ts
- `Pendientes de las olas siguientes` --references--> `getProgramMedia()`  [INFERRED]
  docs/estado.md → src/lib/media/program-media.ts
- `Pendientes de las olas siguientes` --references--> `getProgramMedia()`  [INFERRED]
  docs/estado.md → src/lib/media/program-media.ts
- `Backlog P3` --references--> `safeLinkUrl()`  [INFERRED]
  docs/estado.md → src/lib/media/validate.ts
- `5. Interacciones y validaciones` --references--> `Tab`  [INFERRED]
  docs/specs/013-web-home-rediseno/ux.md → src/lib/content/board.ts

## Import Cycles
- 2-file cycle: `src/db/schema/catalog.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts`
- 3-file cycle: `src/db/schema.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts -> src/db/schema.ts`

## Communities (133 total, 18 thin omitted)

### Community 0 - "_common.py"
Cohesion: 0.16
Nodes (5): block(), load_config(), normalize(), ok(), read_event()

### Community 2 - "Constitución"
Cohesion: 0.20
Nodes (9): Constitución, I. Simplicidad, II. Anti-abstracción, III. Reutilización, IV. Calidad, V. Seguridad, VI. Proceso, VII. Experiencia de usuario (si hay UI) (+1 more)

### Community 3 - "Brief"
Cohesion: 0.20
Nodes (9): Alcance, Brief, Datos, Métricas de éxito, Objetivo de la primera versión, Preguntas abiertas, Problema, Restricciones (+1 more)

### Community 4 - "Megatravel web"
Cohesion: 0.04
Nodes (41): Comandos, Contexto (semáforo), Continuidad en Orca, Convenciones, Cron de Mega Blog y backup de medios en Railway, Cron de retirada en Railway, Cómo respondes, Cómo se trabaja (siempre) (+33 more)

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

### Community 10 - "parseCatalogParams"
Cohesion: 0.14
Nodes (14): 1. Problema y objetivo, 4. Fuera de alcance y dependencias, 6. Diseño, 7. Complejidad justificada, 8. Contrato HTTP / URL (sin endpoint JSON nuevo), 9. UX, Contrato de datos y parámetros de URL, Fuentes (consultadas el 2026-12-05) (+6 more)

### Community 13 - "ADR-001 · Stack del proyecto"
Cohesion: 0.33
Nodes (5): ADR-001 · Stack del proyecto, Alternativas descartadas, Consecuencias, Contexto, Decisión

### Community 14 - "devDependencies"
Cohesion: 0.14
Nodes (14): devDependencies, knip@^6, tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3, @types/node@^24, @types/react@^19, typescript@^5, vitest@^5 (+6 more)

### Community 20 - "blocks.ts"
Cohesion: 0.06
Nodes (31): Ejemplo, Entrada, Errores, Respuesta correcta, Server action: `saveBlockAction(programId, version, block, rows)`, BAD, Block, blockAction() (+23 more)

### Community 21 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib (+11 more)

### Community 22 - "banners.ts"
Cohesion: 0.07
Nodes (47): 6. Diseño, Datos (migración `drizzle/0005_*`, aditiva), Mapa de código, Módulos, Prerrequisitos y decisiones del Board (aprobadas el 2026-12-05 · `gate_a83aaa1018d1`), Tests, BannerInput, BannerMedia (+39 more)

### Community 23 - "ci.yml"
Cohesion: 0.07
Nodes (29): runs-on, services, steps, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, TEST_DATABASE_URL, jobs (+21 more)

### Community 24 - "verifySession"
Cohesion: 0.09
Nodes (25): ADR-003 · Sesiones y hash de contraseñas del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-11-28), Impacto por agente, Motivo y trade-offs, API · Spec 001b · Sesiones, login y logout del CMS, Cambios (+17 more)

### Community 25 - "home-hero-banner.tsx"
Cohesion: 0.14
Nodes (22): 10. Tareas, Gotchas, CatalogLoading(), CatalogPage(), HomePage(), HomePageProps, metadata, HomeHeroBanner() (+14 more)

### Community 26 - "Estado del proyecto"
Cohesion: 0.12
Nodes (17): Estado del proyecto, Evidencia local del 5 de diciembre de 2026, Siguiente paso · Decisión del Board sobre la spec 002, Spec 001b · Corrección R7 integrada, Spec 001b · Ola 1 integrada, Spec 001b · Ola 2 integrada, Spec 001b · Ola 3 integrada, Spec 001b · Ola 4 integrada (+9 more)

### Community 27 - "retire-departures.test.ts"
Cohesion: 0.10
Nodes (13): { db, url }, departure(), fixedClock, NODE_OPTIONS, NOW, State, TODAY, allPrograms() (+5 more)

### Community 28 - "backup.sh"
Cohesion: 0.50
Nodes (3): BACKUP_ARCHIVE, PGCONNECT_TIMEOUT, backup.sh script

### Community 30 - "departures.ts"
Cohesion: 0.11
Nodes (18): BAD, CONFLICT, countOrNull(), DepartureInput, Editable, isCount(), isoDate(), isQuota() (+10 more)

### Community 31 - "program-detail.tsx"
Cohesion: 0.15
Nodes (12): ProgramActionBar(), ProgramActionBarProps, button(), Control, AgencyContact, PassengerPhoto, ProgramDetailMedia, ProgramDownloads (+4 more)

### Community 32 - "assets.ts"
Cohesion: 0.15
Nodes (32): 1. Prevención de reconfirmación: subida pendiente de un solo uso, 2. Cero conexiones ni bloqueos durante R2 y manejo de fallos/lentitud, 3. Presupuesto para implementación de Backend (sobre `675cc97`), 4. Pruebas que deben fallar hoy sobre `675cc97`, Borrado de medios y confirmación de vídeo, objectKey(), Asset, confirmVideoUpload() (+24 more)

### Community 33 - "delete.test.ts"
Cohesion: 0.18
Nodes (9): NEW_LEAVES, PROGRAM_CASCADE, [program, departure, country, promotion], q(), ROLE_X_LEAF, sizes(), team, ADR-0005 (+1 more)

### Community 34 - "programas/actions.ts"
Cohesion: 0.21
Nodes (22): InlineEdit(), cancel(), close(), submit(), validate(), actor(), createDeparture(), reviewQuota() (+14 more)

### Community 35 - "delete.ts"
Cohesion: 0.15
Nodes (22): Eliminación segura en dos pasos (`src/app/admin/programas/actions.ts`, `src/lib/content/delete.ts`, 002 R8 / RF-58), batchCascade(), batchKey(), Cascade, cascade(), confirmDelete(), confirmDeleteDepartures(), CONFLICT (+14 more)

### Community 36 - "app/page.test.tsx"
Cohesion: 0.20
Nodes (10): 2. Catálogo y cards relacionadas (`getProgramCardImages`), activeBanners, cardImage, filters, heroBanner, posts, render(), snapshot (+2 more)

### Community 37 - "next"
Cohesion: 0.20
Nodes (12): nextConfig, r2PublicBaseUrl, next, AdminLayout(), SessionShell(), CmsShell(), focusContent(), navigation (+4 more)

### Community 38 - "schema.ts"
Cohesion: 0.17
Nodes (9): sessions, ADR-0003, userRole, ids, pg(), REVIEWED_AT, sessionOf, snapshot() (+1 more)

### Community 39 - "public-catalog.ts"
Cohesion: 0.08
Nodes (47): 2. Requisitos, Módulos, Parámetros de URL en `/` (`parseCatalogParams` / `buildCatalogHref`), Tipo `CatalogFacetOptions`, `CatalogPageResult` y `ProgramCardProps`, Inventario en el orden exacto del diseño, useSnapshot(), CatalogFilters(), follow() (+39 more)

### Community 40 - "programs.ts"
Cohesion: 0.06
Nodes (32): 10. Tareas, 3. Server Actions CMS · Programas (`src/app/admin/programas/actions.ts`), Campos añadidos a `createProgram` y `updateProgram` (`parseProgramInput`), cloneProgramAction(), createProgram(), CHILD_META, ChildTable, CLONE_PARTS (+24 more)

### Community 41 - "Spec 002 · Modelo de contenido y API"
Cohesion: 0.12
Nodes (15): 10. Tareas, 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 8. API (esbozo) (+7 more)

### Community 42 - "ADR-005 · Concurrencia optimista en el contenido del CMS"
Cohesion: 0.29
Nodes (6): ADR-005 · Concurrencia optimista en el contenido del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 43 - "blocks-7-9.test.tsx"
Cohesion: 0.15
Nodes (15): blockInput, requiredText, priceAmount(), Block7(), DraftTour, Tour, ToursData, Control (+7 more)

### Community 44 - "Endpoint: `GET /api/programas/[codigo]`"
Cohesion: 0.29
Nodes (6): API · Spec 002 · Programa publicado, Cambios, Ejemplo, Endpoint: `GET /api/programas/[codigo]`, Entrada, Errores

### Community 45 - "validateSessionToken"
Cohesion: 0.18
Nodes (14): Endpoint: `POST /api/admin/medios/imagen`, Entrada (`multipart/form-data`), Errores, Respuesta correcta (`201`), can(), cappedBody(), fail(), field() (+6 more)

### Community 46 - "formatMtpe"
Cohesion: 0.18
Nodes (17): QuickAdd(), submit(), searchProgramsAction(), Block9(), Program, date, Departures(), formatDate() (+9 more)

### Community 47 - "batch.ts"
Cohesion: 0.21
Nodes (14): quotaHistory, bump(), CONFLICT, lock(), retireDepartures(), returned, reviewQuotas(), selected (+6 more)

### Community 48 - "UX · Gestión de programas y salidas"
Cohesion: 0.14
Nodes (13): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Editor (08–16, T16–T18) (+5 more)

### Community 49 - "board.ts"
Cohesion: 0.26
Nodes (17): Respuesta correcta (`200`), 2. Requisitos, Módulos, 10. Tareas, 5. Inventario de reutilización, Contrato de datos, Módulos (servidor, `src/lib/content`, solo servidor salvo `paste.ts` y `completeness`), listPrograms() (+9 more)

### Community 50 - "API · Spec 009 · CMS: gestión de programas"
Cohesion: 0.14
Nodes (13): API · Spec 009 · CMS: gestión de programas, Ejemplo, Entrada, Entrada, Errores, Respuesta correcta, Respuesta correcta, Server action: `assignPromotionAction(targets, promotionId)` (+5 more)

### Community 51 - "_editor/editor.tsx"
Cohesion: 0.09
Nodes (29): RelatedData, Content, DraftGroup, Drafts, Editor(), errors, GeneralGroup, Group (+21 more)

### Community 52 - "scripts"
Cohesion: 0.13
Nodes (15): scripts, admin:create, build, check, db:generate, db:migrate, dev, dup (+7 more)

### Community 53 - "[id]/page.tsx"
Cohesion: 0.25
Nodes (11): 5. Inventario de reutilización, EditorPage(), ProgramEditor(), Props, listPromotions(), Completeness, completeness(), CompletenessInput (+3 more)

### Community 54 - "ADR-004 · Proceso diario de retirada (cron en Railway)"
Cohesion: 0.29
Nodes (6): ADR-004 · Proceso diario de retirada (cron en Railway), Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 55 - "UX · Card del programa"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, UX · Card del programa

### Community 56 - "validate.ts"
Cohesion: 0.15
Nodes (22): ascii(), BLOCKED_V4, ebmlDocType(), ftypBrand(), GLOBAL_V6, ImageMime, ipv6Groups(), isFolderObjectKey() (+14 more)

### Community 57 - "retire-departures.ts"
Cohesion: 0.17
Nodes (11): ADR-0004, Entity, errorCode(), LOCK_KEY, main(), retire(), ADR-0005, Tx (+3 more)

### Community 58 - "admin/page.test.tsx"
Cohesion: 0.09
Nodes (26): BoardControls(), BoardRetry(), BoardTabs(), labels, monthLabel, tabs, DepartureList(), metadata (+18 more)

### Community 59 - "package.json"
Cohesion: 0.20
Nodes (9): jscpd@^5, @types/react-dom@^19, engines, node, name, private, version, jscpd (+1 more)

### Community 60 - "program-media.ts"
Cohesion: 0.07
Nodes (29): Transacción atómica y rollback (`createBanner` y `updateBanner`), banners, bannerSlides, bannerSlot, blogPosts, blogSyncRuns, contentState, mediaAssetId() (+21 more)

### Community 61 - "automatizaciones/page.test.tsx"
Cohesion: 0.15
Nodes (25): Spec 013 · Ola 1 integrada, 2. Requisitos, AutomationHistory(), date, headings, instant, timestamp, automationLog() (+17 more)

### Community 62 - "login/page.test.tsx"
Cohesion: 0.11
Nodes (14): login(), errorMessages, LoginForm(), instant, LoginPage(), getCookie, useLoginActionState, SESSION_COOKIE (+6 more)

### Community 63 - "media/rules.ts"
Cohesion: 0.23
Nodes (11): BannerRuleInput, BannerSlot, byPosition(), FOLDER_PROFILES, isBannerActive(), isCountdownActive(), isMediaFolder(), MEDIA_FOLDERS (+3 more)

### Community 64 - "blog-html.ts"
Cohesion: 0.12
Nodes (24): ADR-0006, register(), clean(), decodeEntities(), divContent(), Draft, elementText(), extractMegaBlogPosts() (+16 more)

### Community 65 - "storage.ts"
Cohesion: 0.11
Nodes (18): ADR-006 · Dependencias para optimización y subida de medios, Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-05), Impacto por agente, Motivo y trade-offs, @aws-sdk/client-s3@3.1185.0, @aws-sdk/client-s3 (+10 more)

### Community 66 - "block-5.tsx"
Cohesion: 0.16
Nodes (19): Block5(), moveDay(), PasteDialog(), PasteRows, reviewItinerary(), validDay(), Hotel, hotelFields (+11 more)

### Community 68 - "admin-create.ts"
Cohesion: 0.13
Nodes (21): 6. Diseño, AdminCreateError, causeCode(), Code, createAdmin(), LOCK_KEY, main(), authenticate() (+13 more)

### Community 69 - "promotions.test.ts"
Cohesion: 0.20
Nodes (7): conn(), lookup, people, promotion(), SUMMER, trip(), trips

### Community 70 - "formatMtpe"
Cohesion: 0.15
Nodes (21): DuplicateDeparture(), Program, control, errors, Field, modal, reasons, secondary (+13 more)

### Community 71 - "write"
Cohesion: 0.26
Nodes (17): Server Actions · `src/app/admin/banners/actions.ts`, 8. API (esbozo; detalle en `api.md`), Campos añadidos / actualizados en `createBannerAction` y `updateBannerAction`, 8. API y contratos (esbozo; detalle en `api.md`), actor(), createBannerAction(), FORBIDDEN, reorderBannersAction() (+9 more)

### Community 72 - "format.ts"
Cohesion: 0.08
Nodes (29): 6. Diseño, Contrato de datos, Mapa de código, Módulos, Permisos, Prerrequisitos (decisiones del Board aprobadas el 2026-12-05 · `task_059881548a11`, `gate_b1930816f89a`), Tests, 5. Inventario de reutilización (+21 more)

### Community 73 - "editor.ts"
Cohesion: 0.13
Nodes (9): GET(), get(), clock(), fold(), now(), ProgramSearchResult, searchPrograms(), conn() (+1 more)

### Community 74 - "blocks-4-6.test.tsx"
Cohesion: 0.25
Nodes (6): editorForm(), FormProps, hotels, itinerary, rates, refresh

### Community 75 - "Server action: `createDeparturesAction(mtpeCode, dates, data, publish)`"
Cohesion: 0.22
Nodes (10): Ejemplo, Entrada, Errores, Errores, Respuesta correcta, Server action: `createDeparturesAction(mtpeCode, dates, data, publish)`, createDepartures(), createDeparturesByCode() (+2 more)

### Community 76 - "promotions.ts"
Cohesion: 0.17
Nodes (14): Contrato de `upsertPromotion(id, data, version?)` (`parsePromotionInput` + ADR-005), actor(), FORBIDDEN, upsertPromotion(), departures, ContentError, VALIDATION, CONFLICT (+6 more)

### Community 77 - "optimize.ts"
Cohesion: 0.22
Nodes (4): sharp@0.35.6, sharp, OptimizedImage, MediaFolder

### Community 78 - "automatizaciones/page.test.tsx"
Cohesion: 0.24
Nodes (9): AutomationsPage(), departure, earlierQuota, earlierRetirement, html(), Log, newestQuota, newestRetirement (+1 more)

### Community 79 - "safeHttpsUrl"
Cohesion: 0.19
Nodes (19): 10. Tareas, 2. Requisitos, Tests, 10. Tareas, 5. Inventario de reutilización, ProgramCard(), ProgramCardImage, departure (+11 more)

### Community 80 - "vitest"
Cohesion: 0.13
Nodes (21): react, react-dom, vitest, DetailFocus(), heading(), mount(), ProgramError(), ProgramNotFound() (+13 more)

### Community 81 - "programas/page.test.tsx"
Cohesion: 0.11
Nodes (23): price, ProgramList(), ProgramsPage(), ProgramsView(), Props, states, ButtonProps, buttons() (+15 more)

### Community 82 - "dependencies"
Cohesion: 0.22
Nodes (9): dependencies, @aws-sdk/s3-request-presigner@3.1185.0, drizzle-orm@0.45.4, next@16.4.6, pg@8.23.1, react@19.3.0, react-dom@19.3.0, @aws-sdk/s3-request-presigner (+1 more)

### Community 83 - "session.ts"
Cohesion: 0.11
Nodes (30): allowed(), FORBIDDEN, upsertCatalogItemAction(), administrador(), confirmDelete(), FORBIDDEN, ForbiddenError, requireRole() (+22 more)

### Community 84 - "public-detail.ts"
Cohesion: 0.10
Nodes (43): 3. No debe cambiar, 10. Tareas, 1. Problema y objetivo, 2. Requisitos, 3. No debe cambiar, 4. Fuera de alcance y dependencias, 6. Diseño, 7. Complejidad justificada (+35 more)

### Community 85 - "UX · Medios y promoción"
Cohesion: 0.22
Nodes (9): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Decisiones del Board aprobadas (2026-12-05, `gate_a83aaa1018d1`) (+1 more)

### Community 86 - "batch.test.ts"
Cohesion: 0.10
Nodes (18): QUICK_ADD_REASON, all(), COMMON, Created, pg(), Preview, quotaLog(), ROLES (+10 more)

### Community 87 - "visualResource"
Cohesion: 0.09
Nodes (34): 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 6. Diseño, 7. Complejidad justificada, 8. Contrato de componente (sin endpoints nuevos), 9. UX, Fuentes (consultadas el 2026-12-05) (+26 more)

### Community 88 - "assets.test.ts"
Cohesion: 0.25
Nodes (6): confirmVideo(), count(), MP4_OK, S3, video(), whoami

### Community 89 - "export.ts"
Cohesion: 0.07
Nodes (38): contentState, itineraryDays, listItemKind, optionalTours, programHotels, programListItems, programRates, programRelated (+30 more)

### Community 90 - "Spec 005 · Ola 4 integrada en Windows"
Cohesion: 0.29
Nodes (7): Backlog P3, Corrección del P1 de R2_ENDPOINT, Decisión del Board, Evidencia de T13 en `develop` del 7 de diciembre de 2026, Evidencia local del 6 de diciembre de 2026, Pendientes para cerrar la spec 005, Spec 005 · Ola 4 integrada en Windows

### Community 92 - "medios/actions.ts"
Cohesion: 0.33
Nodes (15): Server Actions · `src/app/admin/medios/actions.ts`, Almacenamiento R2, optimización y seguridad, Permisos, allowed(), can(), confirmVideoUploadAction(), createExternalVideoAction(), folderActor() (+7 more)

### Community 93 - "salidas/actions.ts"
Cohesion: 0.27
Nodes (20): Cambios, 8. API (esbozo · Server Actions, nada público nuevo), 4. Permisos y Server Actions CMS · Promociones (`src/lib/content/permissions.ts`, `src/lib/content/promotions.ts`, `src/app/admin/promociones/actions.ts`), BatchDialog(), reload(), submit(), assignPromotion(), admitted() (+12 more)

### Community 94 - "Specs 003 y 004 · Parte 2 · Ola 3 integrada en Windows"
Cohesion: 0.50
Nodes (4): Decisiones del Board, Evidencia local del 6 de diciembre de 2026, QA pendiente, Specs 003 y 004 · Parte 2 · Ola 3 integrada en Windows

### Community 95 - "Server action: `deleteDeparturesAction(targets, confirmation)`"
Cohesion: 0.40
Nodes (5): Ejemplo, Entrada, Errores, Respuesta correcta, Server action: `deleteDeparturesAction(targets, confirmation)`

### Community 97 - "sync-mega-blog.test.ts"
Cohesion: 0.12
Nodes (12): adminCreate(), { db, url }, retireDepartures(), Run, runNpmScript(), { db, url }, dir, fixture (+4 more)

### Community 98 - "embed.ts"
Cohesion: 0.53
Nodes (4): EmbedProvider, embedProvider(), providers, VisualResource

### Community 99 - "Specs 003 y 004 · Parte 1 · Ola 2 integrada en Windows"
Cohesion: 0.67
Nodes (3): Ajustes de revisión, Evidencia local del 5 de diciembre de 2026, Specs 003 y 004 · Parte 1 · Ola 2 integrada en Windows

### Community 100 - "getPublicActiveBanners"
Cohesion: 0.08
Nodes (46): Roadmap, Ruta corta, Specs, API · Spec 005 · Medios, banners y Mega Blog, Cambios, Eliminación en dos pasos · `src/lib/content/delete.ts`, Lecturas para Server Components (sin endpoint HTTP público adicional), Server Action · `src/app/admin/mega-blog/actions.ts` (+38 more)

### Community 101 - "getDb"
Cohesion: 0.14
Nodes (16): drizzle-orm, attempt(), failedAttempts(), form(), jar, LOGIN_FAILED, revokeAllSessionsAsAdmin(), sessionCount() (+8 more)

### Community 104 - "Spec 009 · CMS: gestión de programas"
Cohesion: 0.14
Nodes (13): 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 9. UX, Fuentes (consultadas el 2026-12-02) (+5 more)

### Community 105 - "Spec 009 · Ola 5 · T19 integrada en Windows"
Cohesion: 0.67
Nodes (3): Ajustes de revisión de T19, Evidencia local del 5 de diciembre de 2026, Spec 009 · Ola 5 · T19 integrada en Windows

### Community 107 - "blog.ts"
Cohesion: 0.11
Nodes (24): download(), getMegaBlogStatus(), latestRun(), LOCK_KEY, mediaEnv(), pinnedGet(), publicAddress(), readLimited() (+16 more)

### Community 108 - "backup-media.sh"
Cohesion: 0.62
Nodes (6): bucket_url(), fail(), LC_ALL, list_source_keys(), request(), backup-media.sh script

### Community 109 - "Ajustes P2 integrados en Windows"
Cohesion: 0.67
Nodes (3): Ajustes P2 integrados en Windows, Backlog, Evidencia local del 5 de diciembre de 2026

### Community 110 - "Specs 003 y 004 · Parte 2 · Ola 1 integrada en Windows"
Cohesion: 0.67
Nodes (3): Ajustes P2/P3, Evidencia local del 5 de diciembre de 2026, Specs 003 y 004 · Parte 2 · Ola 1 integrada en Windows

### Community 111 - "Spec 005 · Ola 1 integrada en Windows"
Cohesion: 0.67
Nodes (3): Ajustes P2/P3, Evidencia local del 6 de diciembre de 2026, Spec 005 · Ola 1 integrada en Windows

### Community 112 - "Specs 003 y 004 · Parte 2 · Ola 2 integrada en Windows"
Cohesion: 0.67
Nodes (3): Ajustes P2/P3, Evidencia local del 6 de diciembre de 2026, Specs 003 y 004 · Parte 2 · Ola 2 integrada en Windows

### Community 113 - "Spec 009 · Ola 4 integrada en Windows"
Cohesion: 0.67
Nodes (3): Ajustes P2 y P3 pendientes de la Ola 4, Evidencia local del 4 de diciembre de 2026, Spec 009 · Ola 4 integrada en Windows

### Community 114 - "Spec 009 · Ola 5 · T17 y T18 integradas en Windows"
Cohesion: 0.67
Nodes (3): Ajustes P2 y P3 pendientes de la Ola 5, Evidencia local del 5 de diciembre de 2026, Spec 009 · Ola 5 · T17 y T18 integradas en Windows

### Community 116 - "Spec 005 · Ola 2 integrada en Windows"
Cohesion: 0.50
Nodes (4): Ajustes P2 y backlog, Evidencia local del 6 de diciembre de 2026, Pendientes de las olas siguientes, Spec 005 · Ola 2 integrada en Windows

### Community 118 - "eslint"
Cohesion: 0.40
Nodes (4): eslint@^9, eslint-config-next@16.4.6, eslint, eslint-config-next

### Community 119 - "Spec 013 · Rediseño de la home pública y adaptación del CMS"
Cohesion: 0.20
Nodes (7): 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 7. Complejidad y excepciones justificadas, 9. UX, Fuentes (consultadas el 2026-12-07), Spec 013 · Rediseño de la home pública y adaptación del CMS

### Community 120 - "schema.test.ts"
Cohesion: 0.08
Nodes (15): AUDIT_COLUMNS, CATALOG_COLUMNS, ColumnRow, EXTERNAL_VIDEO, insertUser(), INVALID_PHC_HASHES, ownSchema(), PROMOTION (+7 more)

### Community 121 - "board.test.ts"
Cohesion: 0.20
Nodes (7): TABS, conn(), EXPECTED, FIXTURE, ids, NOW, program

### Community 122 - "Specs 003 y 004 · Parte 1 integrada en Windows"
Cohesion: 0.67
Nodes (3): Ajustes de revisión de 004 T5, Evidencia local del 5 de diciembre de 2026, Specs 003 y 004 · Parte 1 integrada en Windows

### Community 124 - "block-4.tsx"
Cohesion: 0.20
Nodes (12): Block4(), groups, IncludesData, ListKind, Mode, modes, Preview(), ResourceEditor() (+4 more)

### Community 126 - "UX · Rediseño de la home pública (`/`) y adaptación del CMS"
Cohesion: 0.22
Nodes (9): 1. Objetivo, flujo e inventario por sección, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Pantallas CMS incluidas en la 013 (D3(b)) (+1 more)

### Community 129 - "Spec 005 · Ola 3 integrada en Windows"
Cohesion: 0.40
Nodes (5): Ajustes P2 y backlog, Decisiones del Board, Evidencia local del 6 de diciembre de 2026, Pendientes de las olas siguientes, Spec 005 · Ola 3 integrada en Windows

### Community 133 - "Parte 2 · Catálogo público"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Parte 2 · Catálogo público

### Community 134 - "UX · Detalle del programa"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, UX · Detalle del programa

### Community 135 - "Parte 2 · Ruta pública del detalle"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Parte 2 · Ruta pública del detalle

### Community 136 - "programas/actions.ts"
Cohesion: 0.06
Nodes (49): Lecturas de servidor (RSC), CatalogAlert(), CatalogEditor(), close(), fail(), open(), remove(), requestPreview() (+41 more)

### Community 145 - "programId"
Cohesion: 0.14
Nodes (14): Spec 002 · Ajustes P2 integrados, Datos (migración `drizzle/0003_*`, aditiva), 6. Diseño, Decisiones cerradas del Board (2026-12-07), Mapeo de tokens en `src/app/globals.css`, Modelo de datos (`drizzle/0007_home_redesign.sql`, aditiva), Reglas de negocio de tarjeta, promociones, filtros y banners, audit() (+6 more)

### Community 152 - "overrides"
Cohesion: 0.67
Nodes (3): esbuild, overrides, @esbuild-kit/core-utils

## Knowledge Gaps
- **22 isolated node(s):** `ADR-0005`, `ADR-0005`, `ADR-0005`, `LC_ALL`, `ADR-0005` (+17 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 921 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **18 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `getDb()` connect `getDb` to `programas/actions.ts`, `blocks.ts`, `banners.ts`, `retire-departures.test.ts`, `departures.ts`, `assets.ts`, `delete.test.ts`, `programas/actions.ts`, `delete.ts`, `schema.ts`, `public-catalog.ts`, `programs.ts`, `validateSessionToken`, `batch.ts`, `board.ts`, `[id]/page.tsx`, `retire-departures.ts`, `admin/page.test.tsx`, `program-media.ts`, `automatizaciones/page.test.tsx`, `admin-create.ts`, `promotions.test.ts`, `editor.ts`, `Server action: `createDeparturesAction(mtpeCode, dates, data, publish)``, `promotions.ts`, `session.ts`, `public-detail.ts`, `batch.test.ts`, `assets.test.ts`, `export.ts`, `sync-mega-blog.ts`, `medios/actions.ts`, `salidas/actions.ts`, `getPublicActiveBanners`, `blog.ts`, `schema.test.ts`, `board.test.ts`?**
  _High betweenness centrality (0.110) - this node is a cross-community bridge._
- **What connects `ADR-0005`, `ADR-0005`, `ADR-0005` to the rest of the system?**
  _22 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Megatravel web` be split into smaller, more focused modules?**
  _Cohesion score 0.044444444444444446 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `vitest` to `programas/actions.ts`, `devDependencies`, `blocks.ts`, `banners.ts`, `home-hero-banner.tsx`, `retire-departures.test.ts`, `program-detail.tsx`, `delete.test.ts`, `app/page.test.tsx`, `next`, `schema.ts`, `public-catalog.ts`, `blocks-7-9.test.tsx`, `validateSessionToken`, `formatMtpe`, `board.ts`, `_editor/editor.tsx`, `[id]/page.tsx`, `validate.ts`, `admin/page.test.tsx`, `package.json`, `automatizaciones/page.test.tsx`, `login/page.test.tsx`, `media/rules.ts`, `blog-html.ts`, `storage.ts`, `block-5.tsx`, `admin-create.ts`, `promotions.test.ts`, `write`, `format.ts`, `editor.ts`, `blocks-4-6.test.tsx`, `optimize.ts`, `automatizaciones/page.test.tsx`, `safeHttpsUrl`, `programas/page.test.tsx`, `session.ts`, `public-detail.ts`, `batch.test.ts`, `assets.test.ts`, `export.ts`, `sync-mega-blog.test.ts`, `embed.ts`, `getDb`, `blog.ts`, `schema.test.ts`, `board.test.ts`?**
  _High betweenness centrality (0.105) - this node is a cross-community bridge._
- **Should `Funcionales` be split into smaller, more focused modules?**
  _Cohesion score 0.08695652173913043 - nodes in this community are weakly interconnected._
- **Why does `Estado del proyecto` connect `Estado del proyecto` to `runbook.md`, `Spec 005 · Ajustes P2 integrados`, `Spec 005 · Ola 3 integrada en Windows`, `programId`, `automatizaciones/page.test.tsx`, `Spec 005 · Ola 4 integrada en Windows`, `Specs 003 y 004 · Parte 2 · Ola 3 integrada en Windows`, `Spec 009 · Ajustes P2 de la Ola 3 integrados en Windows`, `Specs 003 y 004 · Parte 1 · Ola 2 integrada en Windows`, `Spec 009 · Ola 5 · Fix QA-O4-01 integrado en Windows`, `Spec 009 · Ola 5 · T19 integrada en Windows`, `Ajustes P2 integrados en Windows`, `Specs 003 y 004 · Parte 2 · Ola 1 integrada en Windows`, `Spec 005 · Ola 1 integrada en Windows`, `Specs 003 y 004 · Parte 2 · Ola 2 integrada en Windows`, `Spec 009 · Ola 4 integrada en Windows`, `Spec 009 · Ola 5 · T17 y T18 integradas en Windows`, `Spec 005 · Ola 2 integrada en Windows`, `Specs 003 y 004 · Parte 1 integrada en Windows`, `Spec 009 · Ola 2 integrada en Windows`, `Spec 009 · Ola 3 integrada en Windows`?**
  _High betweenness centrality (0.074) - this node is a cross-community bridge._
- **Should `parseCatalogParams` be split into smaller, more focused modules?**
  _Cohesion score 0.14285714285714285 - nodes in this community are weakly interconnected._