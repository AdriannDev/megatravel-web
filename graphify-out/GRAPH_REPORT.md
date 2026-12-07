# Graph Report - s013-t4  (2026-12-07)

## Corpus Check
- 256 files · ~268,579 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: (none) 7, .toml 1, .example 1)

## Summary
- 2142 nodes · 5494 edges · 142 communities (124 shown, 18 thin omitted)
- Extraction: 88% EXTRACTED · 12% INFERRED · 0% AMBIGUOUS · INFERRED: 679 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `b8535d00`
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
- app/page.test.tsx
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
- schema.ts
- backup.sh
- diseno/README.md
- departures.ts
- formatMtpe
- assets.ts
- delete.test.ts
- programas/actions.ts
- delete.ts
- _catalogos/editor.tsx
- app/layout.tsx
- media/rules.ts
- app/page.tsx
- programs.ts
- Spec 002 · Modelo de contenido y API
- ADR-005 · Concurrencia optimista en el contenido del CMS
- blocks-7-9.test.tsx
- Endpoint: `GET /api/programas/[codigo]`
- 6. Diseño
- catalogos.test.tsx
- batch.ts
- UX · Gestión de programas y salidas
- board.ts
- API · Spec 009 · CMS: gestión de programas
- _editor/editor.tsx
- scripts
- block-6.tsx
- ADR-004 · Proceso diario de retirada (cron en Railway)
- UX · Card del programa
- validate.ts
- retire-departures.ts
- admin/page.test.tsx
- package.json
- media.ts
- time.ts
- session.ts
- shell.test.tsx
- blog-html.ts
- storage.ts
- block-5.tsx
- drizzle-kit
- admin-create.ts
- verifySession
- formatMtpe
- write
- format.ts
- editor.ts
- blocks-4-6.test.tsx
- export.test.ts
- Spec 009 · CMS: gestión de programas
- assets.test.ts
- automatizaciones/page.test.tsx
- safeHttpsUrl
- vitest
- programas/actions.ts
- dependencies
- session.ts
- public-detail.ts
- taxonomy.ts
- promotions.test.ts
- visualResource
- Runbook
- catalog.ts
- 6. Diseño
- login/page.test.tsx
- medios/actions.ts
- salidas/actions.ts
- Specs 003 y 004 · Parte 2 · Ola 3 integrada en Windows
- eslint
- Spec 009 · Ajustes P2 de la Ola 3 integrados en Windows
- blog.test.ts
- visualResource
- Specs 003 y 004 · Parte 1 · Ola 2 integrada en Windows
- getPublicActiveBanners
- getDb
- ADR-006 · Dependencias para optimización y subida de medios
- imagen/route.ts
- audit
- Spec 009 · Ola 5 · T19 integrada en Windows
- program-media.ts
- blog.ts
- backup-media.sh
- Ajustes P2 integrados en Windows
- Specs 003 y 004 · Parte 2 · Ola 1 integrada en Windows
- Spec 005 · Ola 1 integrada en Windows
- Specs 003 y 004 · Parte 2 · Ola 2 integrada en Windows
- Spec 009 · Ola 4 integrada en Windows
- Spec 009 · Ola 5 · T17 y T18 integradas en Windows
- UX · Medios y promoción
- Spec 005 · Ola 2 integrada en Windows
- matchesFilters
- Spec 009 · Ola 5 · Fix QA-O4-01 integrado en Windows
- Spec 013 · Rediseño de la home pública y adaptación del CMS
- schema.test.ts
- board.test.ts
- Specs 003 y 004 · Parte 1 integrada en Windows
- Spec 009 · Ola 2 integrada en Windows
- block-4.tsx
- Spec 009 · Ola 3 integrada en Windows
- UX · Rediseño de la home pública (`/`) y adaptación del CMS
- drizzle-orm
- Spec 005 · Ola 3 integrada en Windows
- Spec 005 · Ajustes P2 integrados
- Orquestación de Megatravel en Orca
- Parte 2 · Catálogo público
- UX · Detalle del programa
- Parte 2 · Ruta pública del detalle
- catalogs.ts
- ADR-003 · Sesiones y hash de contraseñas del CMS
- Endpoint: `POST /api/admin/medios/imagen`
- Backup de medios (R11, P4)
- Specs 003 y 004 · Parte 1 · Ola 1 integrada en Windows
- departures-calendar.test.tsx
- overrides

## God Nodes (most connected - your core abstractions)
1. `getDb()` - 124 edges
2. `vitest` - 72 edges
3. `react` - 62 edges
4. `next` - 58 edges
5. `drizzle-orm` - 51 edges
6. `redactDbErrors()` - 48 edges
7. `ProgramJson` - 44 edges
8. `invalidateOnSuccess()` - 42 edges
9. `safeHttpsUrl()` - 38 edges
10. `isId()` - 38 edges

## Surprising Connections (you probably didn't know these)
- `3. No debe cambiar` --references--> `ProgramJson`  [INFERRED]
  docs/specs/009-cms-gestion-programas/spec.md → src/lib/content/export.ts
- `Decisión` --references--> `plain()`  [INFERRED]
  docs/arquitectura/adr/ADR-006-dependencias-medios.md → src/lib/content/export.ts
- `4. Fuera de alcance` --references--> `getPublishedProgramJson()`  [INFERRED]
  docs/specs/004-web-detalle-programa/spec.md → src/lib/content/export.ts
- `Pendientes de las olas siguientes` --references--> `getProgramMedia()`  [INFERRED]
  docs/estado.md → src/lib/media/program-media.ts
- `Pendientes de las olas siguientes` --references--> `getProgramMedia()`  [INFERRED]
  docs/estado.md → src/lib/media/program-media.ts

## Import Cycles
- 2-file cycle: `src/db/schema/catalog.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts`
- 3-file cycle: `src/db/schema.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts -> src/db/schema.ts`

## Communities (142 total, 18 thin omitted)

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
Cohesion: 0.13
Nodes (15): Comandos, Contexto (semáforo), Continuidad en Orca, Convenciones, Cron de Mega Blog y backup de medios en Railway, Cron de retirada en Railway, Cómo respondes, Cómo se trabaja (siempre) (+7 more)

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

### Community 10 - "app/page.test.tsx"
Cohesion: 0.09
Nodes (30): 1. Problema y objetivo, 2. Requisitos, 4. Fuera de alcance y dependencias, 6. Diseño, 7. Complejidad justificada, 8. Contrato HTTP / URL (sin endpoint JSON nuevo), 9. UX, Contrato de datos y parámetros de URL (+22 more)

### Community 13 - "ADR-001 · Stack del proyecto"
Cohesion: 0.33
Nodes (5): ADR-001 · Stack del proyecto, Alternativas descartadas, Consecuencias, Contexto, Decisión

### Community 14 - "devDependencies"
Cohesion: 0.14
Nodes (14): devDependencies, knip@^6, tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3, @types/react@^19, @types/react-dom@^19, typescript@^5, vitest@^5 (+6 more)

### Community 20 - "blocks.ts"
Cohesion: 0.08
Nodes (26): saveBlockAction(), BAD, Block, blockAction(), BLOCKS, bridge(), CONFLICT, Field (+18 more)

### Community 21 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib (+11 more)

### Community 22 - "banners.ts"
Cohesion: 0.09
Nodes (32): Backlog P3, Corrección del P1 de R2_ENDPOINT, Decisión del Board, Evidencia de T13 en `develop` del 7 de diciembre de 2026, Evidencia local del 6 de diciembre de 2026, Pendientes para cerrar la spec 005, Spec 005 · Ola 4 integrada en Windows, BannerInput (+24 more)

### Community 23 - "ci.yml"
Cohesion: 0.07
Nodes (29): runs-on, services, steps, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, TEST_DATABASE_URL, jobs (+21 more)

### Community 24 - "verifySession"
Cohesion: 0.11
Nodes (18): API · Spec 001b · Sesiones, login y logout del CMS, Cambios, DAL (solo servidor): `src/lib/auth/dal.ts`, Errores y mensajes exactos, Server Action: `login(prevState, formData)`, Server Action: `logout()`, 10. Tareas, 1. Problema y objetivo (+10 more)

### Community 25 - "home-hero-banner.tsx"
Cohesion: 0.17
Nodes (19): 10. Tareas, 10. Tareas, 5. Inventario de reutilización, Gotchas, CatalogLoading(), CatalogPage(), HomePageProps, metadata (+11 more)

### Community 26 - "Estado del proyecto"
Cohesion: 0.13
Nodes (15): Estado del proyecto, Siguiente paso · Decisión del Board sobre la spec 002, Spec 001b · Corrección R7 integrada, Spec 001b · Ola 1 integrada, Spec 001b · Ola 2 integrada, Spec 001b · Ola 3 integrada, Spec 001b · Ola 4 integrada, Spec 002 · Corrección A-01 integrada (+7 more)

### Community 27 - "schema.ts"
Cohesion: 0.09
Nodes (17): adminCreate(), { db, url }, { db, url }, departure(), fixedClock, NODE_OPTIONS, NOW, retireDepartures() (+9 more)

### Community 28 - "backup.sh"
Cohesion: 0.50
Nodes (3): BACKUP_ARCHIVE, PGCONNECT_TIMEOUT, backup.sh script

### Community 30 - "departures.ts"
Cohesion: 0.10
Nodes (18): BAD, CONFLICT, countOrNull(), createDeparture(), DepartureInput, Editable, isCount(), isoDate() (+10 more)

### Community 31 - "formatMtpe"
Cohesion: 0.14
Nodes (23): Módulos (servidor, `src/lib/content`, solo servidor salvo `paste.ts` y `completeness`), searchProgramsAction(), Block9(), Program, price, ProgramList(), ProgramsPage(), ProgramsView() (+15 more)

### Community 32 - "assets.ts"
Cohesion: 0.14
Nodes (35): 1. Prevención de reconfirmación: subida pendiente de un solo uso, 2. Cero conexiones ni bloqueos durante R2 y manejo de fallos/lentitud, 3. Presupuesto para implementación de Backend (sobre `675cc97`), 4. Pruebas que deben fallar hoy sobre `675cc97`, Borrado de medios y confirmación de vídeo, Módulos, objectKey(), Asset (+27 more)

### Community 33 - "delete.test.ts"
Cohesion: 0.18
Nodes (10): NEW_LEAVES, Preview, preview(), PROGRAM_CASCADE, [program, departure, country, promotion], q(), ROLE_X_LEAF, sizes() (+2 more)

### Community 34 - "programas/actions.ts"
Cohesion: 0.20
Nodes (21): InlineEdit(), cancel(), close(), submit(), validate(), actor(), createDeparture(), reviewQuota() (+13 more)

### Community 35 - "delete.ts"
Cohesion: 0.16
Nodes (20): batchCascade(), batchKey(), Cascade, cascade(), confirmDelete(), confirmDeleteDepartures(), CONFLICT, ENTITIES (+12 more)

### Community 36 - "_catalogos/editor.tsx"
Cohesion: 0.20
Nodes (17): CatalogEditor(), close(), fail(), open(), remove(), requestPreview(), submit(), CatalogEntries() (+9 more)

### Community 38 - "media/rules.ts"
Cohesion: 0.13
Nodes (16): sharp@0.35.6, sharp, OptimizedImage, optimizeImage(), BannerRuleInput, BannerSlot, byPosition(), FOLDER_PROFILES (+8 more)

### Community 39 - "app/page.tsx"
Cohesion: 0.10
Nodes (32): 2. Contrato de URL y cargador de catálogo (`src/lib/content/public-catalog*.ts`), Parámetros de URL en `/` (`parseCatalogParams` / `buildCatalogHref`), Tipo `CatalogFacetOptions`, `CatalogPageResult` y `ProgramCardProps`, CatalogFilters(), follow(), navigate(), submit(), durations (+24 more)

### Community 40 - "programs.ts"
Cohesion: 0.07
Nodes (28): 3. Server Actions CMS · Programas (`src/app/admin/programas/actions.ts`), API · Spec 013 · Rediseño de la home pública y adaptación del CMS, Campos añadidos a `createProgram` y `updateProgram` (`parseProgramInput`), CHILD_META, ChildTable, CLONE_PARTS, cloneProgram(), DEPARTURE_META (+20 more)

### Community 41 - "Spec 002 · Modelo de contenido y API"
Cohesion: 0.12
Nodes (15): 10. Tareas, 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 8. API (esbozo) (+7 more)

### Community 42 - "ADR-005 · Concurrencia optimista en el contenido del CMS"
Cohesion: 0.29
Nodes (6): ADR-005 · Concurrencia optimista en el contenido del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 43 - "blocks-7-9.test.tsx"
Cohesion: 0.16
Nodes (14): blockInput, priceAmount(), Block7(), DraftTour, Tour, ToursData, Control, edit() (+6 more)

### Community 44 - "Endpoint: `GET /api/programas/[codigo]`"
Cohesion: 0.29
Nodes (6): API · Spec 002 · Programa publicado, Cambios, Ejemplo, Endpoint: `GET /api/programas/[codigo]`, Entrada, Errores

### Community 45 - "6. Diseño"
Cohesion: 0.17
Nodes (12): 6. Diseño, Datos (migración `drizzle/0005_*`, aditiva), Mapa de código, Prerrequisitos y decisiones del Board (aprobadas el 2026-12-05 · `gate_a83aaa1018d1`), Tests, 6. Diseño, Decisiones cerradas del Board (2026-12-07), Mapeo de tokens en `src/app/globals.css` (+4 more)

### Community 46 - "catalogos.test.tsx"
Cohesion: 0.29
Nodes (9): CatalogAlert(), country, html(), page(), CatalogPage(), CatalogRows(), catalogs, instant (+1 more)

### Community 47 - "batch.ts"
Cohesion: 0.07
Nodes (36): Errores, departures, bump(), CONFLICT, createDepartures(), createDeparturesByCode(), lock(), parseQuickDepartures() (+28 more)

### Community 48 - "UX · Gestión de programas y salidas"
Cohesion: 0.14
Nodes (13): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Editor (08–16, T16–T18) (+5 more)

### Community 49 - "board.ts"
Cohesion: 0.18
Nodes (26): Respuesta correcta (`200`), 2. Requisitos, Módulos, 10. Tareas, 5. Inventario de reutilización, Contrato de datos, amount(), newBadgeOf() (+18 more)

### Community 50 - "API · Spec 009 · CMS: gestión de programas"
Cohesion: 0.07
Nodes (31): API · Spec 009 · CMS: gestión de programas, Ejemplo, Ejemplo, Ejemplo, Ejemplo, Entrada, Entrada, Entrada (+23 more)

### Community 51 - "_editor/editor.tsx"
Cohesion: 0.09
Nodes (28): Block8(), RelatedData, Content, ContentBlock(), DraftGroup, Drafts, Editor(), errors (+20 more)

### Community 52 - "scripts"
Cohesion: 0.13
Nodes (15): scripts, admin:create, build, check, db:generate, db:migrate, dev, dup (+7 more)

### Community 53 - "block-6.tsx"
Cohesion: 0.22
Nodes (10): PasteRows, Block6(), Hotel, hotelFields, Price, priceFields, PricesData, reviewTable() (+2 more)

### Community 54 - "ADR-004 · Proceso diario de retirada (cron en Railway)"
Cohesion: 0.29
Nodes (6): ADR-004 · Proceso diario de retirada (cron en Railway), Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 55 - "UX · Card del programa"
Cohesion: 0.18
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, UX · Card del programa

### Community 56 - "validate.ts"
Cohesion: 0.14
Nodes (20): ascii(), BLOCKED_V4, ebmlDocType(), ftypBrand(), GLOBAL_V6, ImageMime, ipv6Groups(), isFolderObjectKey() (+12 more)

### Community 57 - "retire-departures.ts"
Cohesion: 0.12
Nodes (11): ADR-0004, Entity, errorCode(), LOCK_KEY, main(), retire(), ADR-0005, Tx (+3 more)

### Community 58 - "admin/page.test.tsx"
Cohesion: 0.09
Nodes (26): BoardControls(), BoardRetry(), BoardTabs(), labels, monthLabel, tabs, DepartureList(), metadata (+18 more)

### Community 59 - "package.json"
Cohesion: 0.20
Nodes (9): jscpd@^5, @types/node@^24, engines, node, name, private, version, jscpd (+1 more)

### Community 60 - "media.ts"
Cohesion: 0.10
Nodes (19): Transacción atómica y rollback (`createBanner` y `updateBanner`), banners, bannerSlides, bannerSlot, blogPosts, blogSyncRuns, contentState, mediaAssetId() (+11 more)

### Community 61 - "time.ts"
Cohesion: 0.60
Nodes (3): Spec 013 · Ola 1 integrada, endOfDayIn(), offsetIn()

### Community 62 - "session.ts"
Cohesion: 0.15
Nodes (6): checkProgram(), config, NO_STORE, proxy(), fetchMock, unavailable()

### Community 63 - "shell.test.tsx"
Cohesion: 0.16
Nodes (13): nextConfig, r2PublicBaseUrl, next, AdminLayout(), SessionShell(), CmsShell(), focusContent(), navigation (+5 more)

### Community 64 - "blog-html.ts"
Cohesion: 0.14
Nodes (23): ADR-0006, clean(), decodeEntities(), divContent(), Draft, elementText(), extractMegaBlogPosts(), finish() (+15 more)

### Community 65 - "storage.ts"
Cohesion: 0.19
Nodes (10): @aws-sdk/client-s3, httpsBase(), publicMediaUrl(), required(), SniffedObject, MP4, send, VIDEO_EXTENSIONS (+2 more)

### Community 66 - "block-5.tsx"
Cohesion: 0.32
Nodes (9): Block5(), moveDay(), PasteDialog(), validDay(), InvalidLine, lines(), parseTable(), PastedDay (+1 more)

### Community 68 - "admin-create.ts"
Cohesion: 0.14
Nodes (19): 6. Diseño, AdminCreateError, causeCode(), Code, createAdmin(), LOCK_KEY, main(), authenticate() (+11 more)

### Community 69 - "verifySession"
Cohesion: 0.21
Nodes (14): 5. Inventario de reutilización, Departures(), formatDate(), EditorPage(), ProgramEditor(), Props, verifySession(), listPromotions() (+6 more)

### Community 70 - "formatMtpe"
Cohesion: 0.11
Nodes (28): 2. Requisitos, DuplicateDeparture(), Program, QuickAdd(), control, errors, Field, modal (+20 more)

### Community 71 - "write"
Cohesion: 0.25
Nodes (17): Server Actions · `src/app/admin/banners/actions.ts`, 8. API (esbozo; detalle en `api.md`), 5. Server Actions y lecturas · Banners y Popups (`src/app/admin/banners/actions.ts`, `src/lib/media/banners.ts`, `src/lib/media/rules.ts`), Campos añadidos / actualizados en `createBannerAction` y `updateBannerAction`, Eliminación segura en dos pasos (`src/app/admin/programas/actions.ts`, `src/lib/content/delete.ts`, 002 R8 / RF-58), 8. API y contratos (esbozo; detalle en `api.md`), actor(), createBannerAction() (+9 more)

### Community 72 - "format.ts"
Cohesion: 0.17
Nodes (19): 10. Tareas, Tests, 10. Tareas, 2. Requisitos, countLabel(), Departure, DepartureRow(), DeparturesCalendar() (+11 more)

### Community 73 - "editor.ts"
Cohesion: 0.10
Nodes (25): clock(), now(), ProgramSearchResult, NOW, Departure, ListKind, Priced, Program (+17 more)

### Community 74 - "blocks-4-6.test.tsx"
Cohesion: 0.22
Nodes (7): reviewItinerary(), editorForm(), FormProps, hotels, itinerary, rates, refresh

### Community 75 - "export.test.ts"
Cohesion: 0.29
Nodes (3): clock, HomeFields, rows

### Community 76 - "Spec 009 · CMS: gestión de programas"
Cohesion: 0.20
Nodes (9): 10. Tareas, 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 7. Complejidad justificada, 9. UX, Fuentes (consultadas el 2026-12-02) (+1 more)

### Community 77 - "assets.test.ts"
Cohesion: 0.25
Nodes (6): confirmVideo(), count(), MP4_OK, S3, video(), whoami

### Community 78 - "automatizaciones/page.test.tsx"
Cohesion: 0.14
Nodes (22): AutomationHistory(), AutomationsPage(), date, headings, instant, departure, earlierQuota, earlierRetirement (+14 more)

### Community 79 - "safeHttpsUrl"
Cohesion: 0.11
Nodes (26): 5. Inventario de reutilización, 1. Problema y objetivo, 2. Requisitos, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 7. Complejidad justificada, 9. UX (+18 more)

### Community 80 - "vitest"
Cohesion: 0.09
Nodes (25): react, react-dom, vitest, DetailFocus(), heading(), mount(), ProgramError(), ProgramNotFound() (+17 more)

### Community 81 - "programas/actions.ts"
Cohesion: 0.12
Nodes (23): removeCatalogItem(), administrador(), cloneProgramAction(), confirmDelete(), createProgram(), FORBIDDEN, previewDelete(), general (+15 more)

### Community 82 - "dependencies"
Cohesion: 0.20
Nodes (10): dependencies, @aws-sdk/client-s3@3.1185.0, @aws-sdk/s3-request-presigner@3.1185.0, drizzle-orm@0.45.4, next@16.4.6, pg@8.23.1, react@19.3.0, react-dom@19.3.0 (+2 more)

### Community 83 - "session.ts"
Cohesion: 0.14
Nodes (25): FORBIDDEN, allowed(), FORBIDDEN, actor(), FORBIDDEN, ForbiddenError, LOGIN_PATH, requireRole() (+17 more)

### Community 84 - "public-detail.ts"
Cohesion: 0.09
Nodes (45): 3. No debe cambiar, 10. Tareas, 1. Problema y objetivo, 2. Requisitos, 3. No debe cambiar, 4. Fuera de alcance y dependencias, 6. Diseño, 7. Complejidad justificada (+37 more)

### Community 85 - "taxonomy.ts"
Cohesion: 0.15
Nodes (14): airlines, categories, countries, cruiseLines, hexColor(), hotelCategories, origins, programAirlines (+6 more)

### Community 86 - "promotions.test.ts"
Cohesion: 0.22
Nodes (7): conn(), lookup, people, promotion(), SUMMER, trip(), trips

### Community 87 - "visualResource"
Cohesion: 0.10
Nodes (26): 1. Problema y objetivo, 2. Requisitos, 3. No debe cambiar, 4. Fuera de alcance, 6. Diseño, 7. Complejidad justificada, 8. Contrato de componente (sin endpoints nuevos), 9. UX (+18 more)

### Community 88 - "Runbook"
Cohesion: 0.15
Nodes (13): Backup diario de PostgreSQL (R14), Cron de Mega Blog (R6, P3), Desplegar, Entornos, Evidencia de `develop`, Evidencia de la publicación 005 en `develop`, Evidencia del cron y de la guarda en `develop`, Migraciones (+5 more)

### Community 89 - "catalog.ts"
Cohesion: 0.11
Nodes (18): Spec 002 · Ajustes P2 integrados, contentState, itineraryDays, listItemKind, money(), optionalTours, pricedLines(), programHotels (+10 more)

### Community 90 - "6. Diseño"
Cohesion: 0.29
Nodes (7): 6. Diseño, Contrato de datos, Mapa de código, Módulos, Permisos, Prerrequisitos (decisiones del Board aprobadas el 2026-12-05 · `task_059881548a11`, `gate_b1930816f89a`), Tests

### Community 91 - "login/page.test.tsx"
Cohesion: 0.33
Nodes (8): login(), errorMessages, LoginForm(), instant, LoginPage(), getCookie, useLoginActionState, SESSION_COOKIE

### Community 92 - "medios/actions.ts"
Cohesion: 0.27
Nodes (17): Server Actions · `src/app/admin/medios/actions.ts`, Almacenamiento R2, optimización y seguridad, Permisos, upsertCatalogItemAction(), saveCatalog(), allowed(), can(), confirmVideoUploadAction() (+9 more)

### Community 93 - "salidas/actions.ts"
Cohesion: 0.17
Nodes (29): Cambios, 8. API (esbozo · Server Actions, nada público nuevo), 4. Permisos y Server Actions CMS · Promociones (`src/lib/content/permissions.ts`, `src/lib/content/promotions.ts`, `src/app/admin/promociones/actions.ts`), Contrato de `upsertPromotion(id, data, version?)` (`parsePromotionInput` + ADR-005), BatchDialog(), reload(), submit(), assignPromotion() (+21 more)

### Community 94 - "Specs 003 y 004 · Parte 2 · Ola 3 integrada en Windows"
Cohesion: 0.50
Nodes (4): Decisiones del Board, Evidencia local del 6 de diciembre de 2026, QA pendiente, Specs 003 y 004 · Parte 2 · Ola 3 integrada en Windows

### Community 95 - "eslint"
Cohesion: 0.40
Nodes (4): eslint@^9, eslint-config-next@16.4.6, eslint, eslint-config-next

### Community 97 - "blog.test.ts"
Cohesion: 0.18
Nodes (8): auto, db(), fetchMock, fixture, requestMock, Route, rows(), runs()

### Community 98 - "visualResource"
Cohesion: 0.18
Nodes (18): DetailPhoto(), DetailSections(), DetailTable(), SectionProps, photo, VisualResource(), VisualResourceProps, PopupBanner (+10 more)

### Community 99 - "Specs 003 y 004 · Parte 1 · Ola 2 integrada en Windows"
Cohesion: 0.67
Nodes (3): Ajustes de revisión, Evidencia local del 5 de diciembre de 2026, Specs 003 y 004 · Parte 1 · Ola 2 integrada en Windows

### Community 100 - "getPublicActiveBanners"
Cohesion: 0.12
Nodes (34): Roadmap, Ruta corta, Specs, API · Spec 005 · Medios, banners y Mega Blog, Cambios, Eliminación en dos pasos · `src/lib/content/delete.ts`, Lecturas para Server Components (sin endpoint HTTP público adicional), Server Action · `src/app/admin/mega-blog/actions.ts` (+26 more)

### Community 101 - "getDb"
Cohesion: 0.13
Nodes (16): attempt(), failedAttempts(), form(), jar, LOGIN_FAILED, revokeAllSessionsAsAdmin(), sessionCount(), signIn() (+8 more)

### Community 102 - "ADR-006 · Dependencias para optimización y subida de medios"
Cohesion: 0.29
Nodes (6): ADR-006 · Dependencias para optimización y subida de medios, Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-05), Impacto por agente, Motivo y trade-offs

### Community 103 - "imagen/route.ts"
Cohesion: 0.27
Nodes (10): can(), cappedBody(), fail(), field(), POST(), as(), cookie, post() (+2 more)

### Community 104 - "audit"
Cohesion: 0.29
Nodes (7): 6. Diseño, Datos (migración `drizzle/0003_*`, aditiva), Mapa de código, Permisos, Prerrequisitos, Tests, taxonomy()

### Community 105 - "Spec 009 · Ola 5 · T19 integrada en Windows"
Cohesion: 0.67
Nodes (3): Ajustes de revisión de T19, Evidencia local del 5 de diciembre de 2026, Spec 009 · Ola 5 · T19 integrada en Windows

### Community 106 - "program-media.ts"
Cohesion: 0.18
Nodes (11): programs, mediaAssets, programMedia, programMediaSlot, CONFLICT, isSlot(), parseProgramMediaItems(), ProgramMediaItem (+3 more)

### Community 107 - "blog.ts"
Cohesion: 0.20
Nodes (18): download(), getMegaBlogStatus(), latestRun(), LOCK_KEY, mediaEnv(), pinnedGet(), publicAddress(), readLimited() (+10 more)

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

### Community 115 - "UX · Medios y promoción"
Cohesion: 0.22
Nodes (9): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Decisiones del Board aprobadas (2026-12-05, `gate_a83aaa1018d1`) (+1 more)

### Community 116 - "Spec 005 · Ola 2 integrada en Windows"
Cohesion: 0.50
Nodes (4): Ajustes P2 y backlog, Evidencia local del 6 de diciembre de 2026, Pendientes de las olas siguientes, Spec 005 · Ola 2 integrada en Windows

### Community 117 - "matchesFilters"
Cohesion: 0.50
Nodes (4): anyOf(), facetsOf(), inDuration(), matchesFilters()

### Community 119 - "Spec 013 · Rediseño de la home pública y adaptación del CMS"
Cohesion: 0.29
Nodes (7): 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 7. Complejidad y excepciones justificadas, 9. UX, Fuentes (consultadas el 2026-12-07), Spec 013 · Rediseño de la home pública y adaptación del CMS

### Community 120 - "schema.test.ts"
Cohesion: 0.06
Nodes (21): { db, url }, dir, fixture, htmlFile, NODE_OPTIONS, preload, AUDIT_COLUMNS, CATALOG_COLUMNS (+13 more)

### Community 121 - "board.test.ts"
Cohesion: 0.08
Nodes (19): TABS, conn(), EXPECTED, FIXTURE, ids, NOW, program, db() (+11 more)

### Community 122 - "Specs 003 y 004 · Parte 1 integrada en Windows"
Cohesion: 0.67
Nodes (3): Ajustes de revisión de 004 T5, Evidencia local del 5 de diciembre de 2026, Specs 003 y 004 · Parte 1 integrada en Windows

### Community 124 - "block-4.tsx"
Cohesion: 0.25
Nodes (10): Block4(), groups, IncludesData, ListKind, Mode, modes, Preview(), ResourceEditor() (+2 more)

### Community 126 - "UX · Rediseño de la home pública (`/`) y adaptación del CMS"
Cohesion: 0.18
Nodes (11): 1. Objetivo, flujo e inventario por sección, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Inventario en el orden exacto del diseño (+3 more)

### Community 127 - "drizzle-orm"
Cohesion: 0.12
Nodes (15): drizzle-orm, GET(), CatalogKind, db(), lookup, NEW, sizes(), staff (+7 more)

### Community 129 - "Spec 005 · Ola 3 integrada en Windows"
Cohesion: 0.40
Nodes (5): Ajustes P2 y backlog, Decisiones del Board, Evidencia local del 6 de diciembre de 2026, Pendientes de las olas siguientes, Spec 005 · Ola 3 integrada en Windows

### Community 132 - "Orquestación de Megatravel en Orca"
Cohesion: 0.22
Nodes (7): Board Técnico Megatravel, Decisión y continuación, Solicitud de cierre, Ejecutar y revisar, Equipo, GitHub y Railway, Orquestación de Megatravel en Orca

### Community 133 - "Parte 2 · Catálogo público"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Parte 2 · Catálogo público

### Community 134 - "UX · Detalle del programa"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, UX · Detalle del programa

### Community 135 - "Parte 2 · Ruta pública del detalle"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Parte 2 · Ruta pública del detalle

### Community 136 - "catalogs.ts"
Cohesion: 0.12
Nodes (16): Lecturas de servidor (RSC), submit(), BaseItem, CatalogInput, CatalogRow, code(), color(), COLUMNS (+8 more)

### Community 137 - "ADR-003 · Sesiones y hash de contraseñas del CMS"
Cohesion: 0.29
Nodes (6): ADR-003 · Sesiones y hash de contraseñas del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-11-28), Impacto por agente, Motivo y trade-offs

### Community 138 - "Endpoint: `POST /api/admin/medios/imagen`"
Cohesion: 0.50
Nodes (4): Endpoint: `POST /api/admin/medios/imagen`, Entrada (`multipart/form-data`), Errores, Respuesta correcta (`201`)

### Community 139 - "Backup de medios (R11, P4)"
Cohesion: 0.33
Nodes (6): Backup de medios (R11, P4), Corrección de R2_ENDPOINT en `develop`, Ejecutar manualmente en Railway, Evidencia de copia, informe y restauración en `develop`, Leer el informe de huérfanos, Limpieza de miniaturas huérfanas en `develop`

### Community 144 - "departures-calendar.test.tsx"
Cohesion: 0.22
Nodes (8): button(), ButtonProps, Departure, excluded, february, january, Props, props

### Community 152 - "overrides"
Cohesion: 0.67
Nodes (3): esbuild, overrides, @esbuild-kit/core-utils

## Knowledge Gaps
- **21 isolated node(s):** `ADR-0005`, `LC_ALL`, `ADR-0003`, `ADR-0005`, `ADR-0005` (+16 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 930 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **18 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `getDb()` connect `getDb` to `catalogs.ts`, `blocks.ts`, `banners.ts`, `departures.ts`, `formatMtpe`, `assets.ts`, `delete.test.ts`, `programas/actions.ts`, `delete.ts`, `programs.ts`, `catalogos.test.tsx`, `batch.ts`, `retire-departures.ts`, `admin/page.test.tsx`, `admin-create.ts`, `verifySession`, `editor.ts`, `assets.test.ts`, `automatizaciones/page.test.tsx`, `session.ts`, `public-detail.ts`, `promotions.test.ts`, `salidas/actions.ts`, `blog.test.ts`, `getPublicActiveBanners`, `imagen/route.ts`, `program-media.ts`, `blog.ts`, `schema.test.ts`, `board.test.ts`, `drizzle-orm`?**
  _High betweenness centrality (0.090) - this node is a cross-community bridge._
- **What connects `ADR-0005`, `LC_ALL`, `ADR-0003` to the rest of the system?**
  _21 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Megatravel web` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._
- **Why does `Estado del proyecto` connect `Estado del proyecto` to `runbook.md`, `Spec 005 · Ajustes P2 integrados`, `Spec 005 · Ola 3 integrada en Windows`, `Specs 003 y 004 · Parte 1 · Ola 1 integrada en Windows`, `banners.ts`, `time.ts`, `catalog.ts`, `Specs 003 y 004 · Parte 2 · Ola 3 integrada en Windows`, `Spec 009 · Ajustes P2 de la Ola 3 integrados en Windows`, `Specs 003 y 004 · Parte 1 · Ola 2 integrada en Windows`, `Spec 009 · Ola 5 · T19 integrada en Windows`, `Ajustes P2 integrados en Windows`, `Specs 003 y 004 · Parte 2 · Ola 1 integrada en Windows`, `Spec 005 · Ola 1 integrada en Windows`, `Specs 003 y 004 · Parte 2 · Ola 2 integrada en Windows`, `Spec 009 · Ola 4 integrada en Windows`, `Spec 009 · Ola 5 · T17 y T18 integradas en Windows`, `Spec 005 · Ola 2 integrada en Windows`, `Spec 009 · Ola 5 · Fix QA-O4-01 integrado en Windows`, `Specs 003 y 004 · Parte 1 integrada en Windows`, `Spec 009 · Ola 2 integrada en Windows`, `Spec 009 · Ola 3 integrada en Windows`?**
  _High betweenness centrality (0.086) - this node is a cross-community bridge._
- **Should `Funcionales` be split into smaller, more focused modules?**
  _Cohesion score 0.08695652173913043 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `vitest` to `app/page.test.tsx`, `devDependencies`, `departures-calendar.test.tsx`, `blocks.ts`, `banners.ts`, `home-hero-banner.tsx`, `schema.ts`, `formatMtpe`, `delete.test.ts`, `media/rules.ts`, `app/page.tsx`, `blocks-7-9.test.tsx`, `catalogos.test.tsx`, `batch.ts`, `board.ts`, `validate.ts`, `admin/page.test.tsx`, `package.json`, `time.ts`, `session.ts`, `shell.test.tsx`, `blog-html.ts`, `storage.ts`, `block-5.tsx`, `admin-create.ts`, `verifySession`, `write`, `format.ts`, `editor.ts`, `blocks-4-6.test.tsx`, `export.test.ts`, `assets.test.ts`, `automatizaciones/page.test.tsx`, `safeHttpsUrl`, `programas/actions.ts`, `session.ts`, `public-detail.ts`, `promotions.test.ts`, `login/page.test.tsx`, `blog.test.ts`, `visualResource`, `getDb`, `imagen/route.ts`, `schema.test.ts`, `board.test.ts`, `drizzle-orm`?**
  _High betweenness centrality (0.085) - this node is a cross-community bridge._
- **Should `app/page.test.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.08817204301075268 - nodes in this community are weakly interconnected._