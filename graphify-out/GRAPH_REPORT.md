# Graph Report - Megatravel-Windows  (2026-12-07)

## Corpus Check
- 249 files · ~236,348 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: (none) 7, .toml 1, .example 1)

## Summary
- 2044 nodes · 5206 edges · 129 communities (116 shown, 13 thin omitted)
- Extraction: 90% EXTRACTED · 10% INFERRED · 0% AMBIGUOUS · INFERRED: 526 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `9614cd2a`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- _common.py
- 10. Tareas
- Constitución
- Brief
- Megatravel web
- 00 · Proyecto
- Spec 001 · Fundaciones
- Arquitectura
- ADR-002 · Herramientas de desarrollo, CI y sensores
- Funcionales
- Roadmap
- Mapa de código
- CLAUDE.md
- ADR-001 · Stack del proyecto
- devDependencies
- blocks.ts
- compilerOptions
- API · Spec 009 · CMS: gestión de programas
- ci.yml
- verifySession
- safeHttpsUrl
- Estado del proyecto
- retire-departures.test.ts
- backup.sh
- diseno/README.md
- departures.ts
- catalogs.ts
- assets.ts
- delete.test.ts
- programas/actions.ts
- delete.ts
- assets.test.ts
- getDb
- programas/page.test.tsx
- app/page.tsx
- programs.ts
- Spec 002 · Modelo de contenido y API
- ADR-005 · Concurrencia optimista en el contenido del CMS
- blocks-7-9.test.tsx
- Endpoint: `GET /api/programas/[codigo]`
- Spec 009 · CMS: gestión de programas
- editor.ts
- batch.ts
- UX · Gestión de programas y salidas
- guard.test.ts
- visualResource
- _editor/editor.tsx
- scripts
- block-5.tsx
- ADR-004 · Proceso diario de retirada (cron en Railway)
- UX · Detalle del programa
- validate.ts
- retire-departures.ts
- admin/page.test.tsx
- package.json
- schema.test.ts
- automatizaciones/page.test.tsx
- promotions.ts
- blog.test.ts
- blog-html.ts
- storage.ts
- listPublishedCatalog
- drizzle-kit
- overrides
- shell.test.tsx
- formatMtpe
- banners.ts
- safeHttpsUrl
- programs.test.ts
- banners/actions.test.ts
- content/rules.ts
- catalog.ts
- assets.test.ts
- sync-mega-blog.test.ts
- ProgramJson
- react
- programs
- dependencies
- session.ts
- public-detail.ts
- promotions.ts
- UX · Card del programa
- vitest
- _catalogos/editor.tsx
- public-catalog.ts
- public-detail.test.ts
- admin-create.test.ts
- ADR-003 · Sesiones y hash de contraseñas del CMS
- salidas/actions.ts
- Specs 003 y 004 · Parte 2 · Ola 3 integrada en Windows
- board.ts
- CatalogEditor
- program-media.ts
- departures-calendar.tsx
- Specs 003 y 004 · Parte 1 · Ola 2 integrada en Windows
- catalogs.test.ts
- next
- ADR-006 · Dependencias para optimización y subida de medios
- Parte 2 · Ruta pública del detalle, cargadores y ajuste P2 de la card
- validateSessionToken
- Spec 009 · Ola 5 · T19 integrada en Windows
- validateSessionToken
- blog.ts
- backup-media.sh
- Ajustes P2 integrados en Windows
- Specs 003 y 004 · Parte 2 · Ola 1 integrada en Windows
- Spec 005 · Ola 1 integrada en Windows
- Specs 003 y 004 · Parte 2 · Ola 2 integrada en Windows
- Spec 009 · Ola 4 integrada en Windows
- Spec 009 · Ola 5 · T17 y T18 integradas en Windows
- Server action: `saveBlockAction(programId, version, block, rows)`
- Spec 005 · Ola 2 integrada en Windows
- Spec 005 · Ola 4 integrada en Windows
- eslint
- 6. Diseño
- parsePublicProgramCode
- board.test.ts
- Specs 003 y 004 · Parte 1 integrada en Windows
- Spec 009 · Ola 2 integrada en Windows
- blocks-4-6.test.tsx
- Spec 009 · Ola 3 integrada en Windows
- Spec 009 · Ajustes P2 de la Ola 3 integrados en Windows
- Specs 003 y 004 · Parte 1 · Ola 1 integrada en Windows
- Spec 005 · Ola 3 integrada en Windows

## God Nodes (most connected - your core abstractions)
1. `getDb()` - 124 edges
2. `vitest` - 71 edges
3. `react` - 63 edges
4. `next` - 56 edges
5. `drizzle-orm` - 51 edges
6. `redactDbErrors()` - 49 edges
7. `ProgramJson` - 38 edges
8. `isId()` - 38 edges
9. `formatMtpe()` - 37 edges
10. `requireRole()` - 37 edges

## Surprising Connections (you probably didn't know these)
- `10. Tareas` --references--> `banner()`  [INFERRED]
  docs/specs/005-medios-promocion/spec.md → src/lib/media/rules.test.ts
- `Cómo revertir` --references--> `createVideoUploadUrl()`  [INFERRED]
  docs/arquitectura/adr/ADR-006-dependencias-medios.md → src/lib/media/storage.ts
- `Evidencia local del 6 de diciembre de 2026` --references--> `getPublishedProgramDetail()`  [INFERRED]
  docs/estado.md → src/lib/content/public-detail.ts
- `Pendientes de las olas siguientes` --references--> `getProgramMedia()`  [INFERRED]
  docs/estado.md → src/lib/media/program-media.ts
- `Pendientes de las olas siguientes` --references--> `getProgramMedia()`  [INFERRED]
  docs/estado.md → src/lib/media/program-media.ts

## Import Cycles
- 2-file cycle: `src/db/schema/catalog.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts`
- 3-file cycle: `src/db/schema.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts -> src/db/schema.ts`

## Communities (129 total, 13 thin omitted)

### Community 0 - "_common.py"
Cohesion: 0.16
Nodes (5): block(), load_config(), normalize(), ok(), read_event()

### Community 1 - "10. Tareas"
Cohesion: 0.10
Nodes (19): 10. Tareas, 1. Problema y objetivo, 4. Fuera de alcance, 6. Diseño, 7. Complejidad justificada, 9. UX, Fuentes (consultadas el 2026-12-05), Mapa de código (+11 more)

### Community 2 - "Constitución"
Cohesion: 0.20
Nodes (9): Constitución, I. Simplicidad, II. Anti-abstracción, III. Reutilización, IV. Calidad, V. Seguridad, VI. Proceso, VII. Experiencia de usuario (si hay UI) (+1 more)

### Community 3 - "Brief"
Cohesion: 0.20
Nodes (9): Alcance, Brief, Datos, Métricas de éxito, Objetivo de la primera versión, Preguntas abiertas, Problema, Restricciones (+1 more)

### Community 4 - "Megatravel web"
Cohesion: 0.04
Nodes (40): Comandos, Contexto (semáforo), Continuidad en Orca, Convenciones, Cron de Mega Blog y backup de medios en Railway, Cron de retirada en Railway, Cómo respondes, Cómo se trabaja (siempre) (+32 more)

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

### Community 10 - "Roadmap"
Cohesion: 0.50
Nodes (3): Roadmap, Ruta corta, Specs

### Community 13 - "ADR-001 · Stack del proyecto"
Cohesion: 0.33
Nodes (5): ADR-001 · Stack del proyecto, Alternativas descartadas, Consecuencias, Contexto, Decisión

### Community 14 - "devDependencies"
Cohesion: 0.14
Nodes (14): devDependencies, knip@^6, tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3, @types/node@^24, @types/react@^19, typescript@^5, vitest@^5 (+6 more)

### Community 20 - "blocks.ts"
Cohesion: 0.07
Nodes (26): BAD, Block, blockAction(), BLOCKS, bridge(), CONFLICT, Field, id() (+18 more)

### Community 21 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib (+11 more)

### Community 22 - "API · Spec 009 · CMS: gestión de programas"
Cohesion: 0.13
Nodes (14): API · Spec 009 · CMS: gestión de programas, Ejemplo, Entrada, Entrada, Errores, Errores, Respuesta correcta, Respuesta correcta (+6 more)

### Community 23 - "ci.yml"
Cohesion: 0.07
Nodes (29): runs-on, services, steps, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, TEST_DATABASE_URL, jobs (+21 more)

### Community 24 - "verifySession"
Cohesion: 0.09
Nodes (26): API · Spec 001b · Sesiones, login y logout del CMS, Cambios, DAL (solo servidor): `src/lib/auth/dal.ts`, Errores y mensajes exactos, Server Action: `login(prevState, formData)`, Server Action: `logout()`, 10. Tareas, 1. Problema y objetivo (+18 more)

### Community 25 - "safeHttpsUrl"
Cohesion: 0.21
Nodes (13): HomeHeroBanner(), PromoCard(), PromoBannerStrip(), StripBanner, PopupBanner, PopupDialog(), PromoBanner, PromoCarousel() (+5 more)

### Community 26 - "Estado del proyecto"
Cohesion: 0.12
Nodes (16): Estado del proyecto, Evidencia local del 4 de diciembre de 2026, Siguiente paso · Decisión del Board sobre la spec 002, Spec 001b · Corrección R7 integrada, Spec 001b · Ola 1 integrada, Spec 001b · Ola 2 integrada, Spec 001b · Ola 3 integrada, Spec 001b · Ola 4 integrada (+8 more)

### Community 27 - "retire-departures.test.ts"
Cohesion: 0.13
Nodes (10): db, dbUrl, departure(), fixedClock, NODE_OPTIONS, NOW, Run, server (+2 more)

### Community 28 - "backup.sh"
Cohesion: 0.50
Nodes (3): BACKUP_ARCHIVE, PGCONNECT_TIMEOUT, backup.sh script

### Community 30 - "departures.ts"
Cohesion: 0.07
Nodes (27): programId(), BAD, CONFLICT, countOrNull(), createDeparture(), DepartureInput, Editable, isCount() (+19 more)

### Community 31 - "catalogs.ts"
Cohesion: 0.10
Nodes (18): Lecturas de servidor (RSC), submit(), BaseItem, CatalogInput, CatalogRow, code(), color(), COLUMNS (+10 more)

### Community 32 - "assets.ts"
Cohesion: 0.15
Nodes (29): 1. Prevención de reconfirmación: subida pendiente de un solo uso, 2. Cero conexiones ni bloqueos durante R2 y manejo de fallos/lentitud, 3. Presupuesto para implementación de Backend (sobre `675cc97`), 4. Pruebas que deben fallar hoy sobre `675cc97`, Borrado de medios y confirmación de vídeo, objectKey(), Asset, confirmVideoUpload() (+21 more)

### Community 33 - "delete.test.ts"
Cohesion: 0.20
Nodes (9): maintenance, NEW_LEAVES, PROGRAM_CASCADE, [program, departure, country, promotion], q(), ROLE_X_LEAF, sizes(), team (+1 more)

### Community 34 - "programas/actions.ts"
Cohesion: 0.23
Nodes (27): 10. Tareas, upsertCatalogItemAction(), InlineEdit(), cancel(), close(), submit(), validate(), actor() (+19 more)

### Community 35 - "delete.ts"
Cohesion: 0.15
Nodes (21): batchCascade(), batchKey(), Cascade, cascade(), confirmDelete(), confirmDeleteDepartures(), CONFLICT, ENTITIES (+13 more)

### Community 36 - "assets.test.ts"
Cohesion: 0.25
Nodes (4): sharp@0.35.6, sharp, OptimizedImage, MediaFolder

### Community 37 - "getDb"
Cohesion: 0.20
Nodes (14): drizzle-orm, attempt(), failedAttempts(), form(), jar, LOGIN_FAILED, maintenance, revokeAllSessionsAsAdmin() (+6 more)

### Community 38 - "programas/page.test.tsx"
Cohesion: 0.11
Nodes (25): price, ProgramList(), ProgramsPage(), ProgramsView(), Props, states, ButtonProps, buttons() (+17 more)

### Community 39 - "app/page.tsx"
Cohesion: 0.11
Nodes (30): CatalogLoading(), CatalogPage(), HomePage(), HomePageProps, metadata, filters, render(), CatalogFilters() (+22 more)

### Community 40 - "programs.ts"
Cohesion: 0.06
Nodes (33): CHILD_META, ChildTable, CLONE_PARTS, cloneProgram(), DEPARTURE_META, isMtpeCode(), omit(), parseMtpeCode() (+25 more)

### Community 41 - "Spec 002 · Modelo de contenido y API"
Cohesion: 0.12
Nodes (15): 10. Tareas, 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 8. API (esbozo) (+7 more)

### Community 42 - "ADR-005 · Concurrencia optimista en el contenido del CMS"
Cohesion: 0.29
Nodes (6): ADR-005 · Concurrencia optimista en el contenido del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 43 - "blocks-7-9.test.tsx"
Cohesion: 0.32
Nodes (7): Control, edit(), elements(), general, related, tours, saveEditor()

### Community 44 - "Endpoint: `GET /api/programas/[codigo]`"
Cohesion: 0.29
Nodes (6): API · Spec 002 · Programa publicado, Cambios, Ejemplo, Endpoint: `GET /api/programas/[codigo]`, Entrada, Errores

### Community 45 - "Spec 009 · CMS: gestión de programas"
Cohesion: 0.14
Nodes (13): 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 9. UX, Fuentes (consultadas el 2026-12-02) (+5 more)

### Community 46 - "editor.ts"
Cohesion: 0.16
Nodes (20): EditorPage(), ProgramEditor(), Props, itineraryDays, programListItems, countries, Completeness, completeness() (+12 more)

### Community 47 - "batch.ts"
Cohesion: 0.10
Nodes (28): Ejemplo, Ejemplo, Entrada, Entrada, Errores, Errores, Respuesta correcta, Respuesta correcta (+20 more)

### Community 48 - "UX · Gestión de programas y salidas"
Cohesion: 0.14
Nodes (13): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Editor (08–16, T16–T18) (+5 more)

### Community 49 - "guard.test.ts"
Cohesion: 0.23
Nodes (6): checkProgram(), config, NO_STORE, proxy(), fetchMock, unavailable()

### Community 50 - "visualResource"
Cohesion: 0.42
Nodes (6): VisualResource(), VisualResourceProps, EmbedProvider, embedProvider(), providers, VisualResource

### Community 51 - "_editor/editor.tsx"
Cohesion: 0.09
Nodes (30): ToursData, RelatedData, Content, DraftGroup, Drafts, Editor(), errors, GeneralGroup (+22 more)

### Community 52 - "scripts"
Cohesion: 0.13
Nodes (15): scripts, admin:create, build, check, db:generate, db:migrate, dev, dup (+7 more)

### Community 53 - "block-5.tsx"
Cohesion: 0.14
Nodes (21): blockInput, PasteRows, requiredText, reviewItinerary(), Hotel, hotelFields, Price, priceFields (+13 more)

### Community 54 - "ADR-004 · Proceso diario de retirada (cron en Railway)"
Cohesion: 0.29
Nodes (6): ADR-004 · Proceso diario de retirada (cron en Railway), Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 55 - "UX · Detalle del programa"
Cohesion: 0.12
Nodes (16): 1. Objetivo y flujo, 1. Objetivo y flujo, 2. Componentes y tokens, 2. Componentes y tokens, 3. Responsive, 3. Responsive, 4. Estados y casos extremos, 4. Estados y casos extremos (+8 more)

### Community 56 - "validate.ts"
Cohesion: 0.13
Nodes (21): Backlog P3, ascii(), BLOCKED_V4, ebmlDocType(), ftypBrand(), GLOBAL_V6, ImageMime, ipv6Groups() (+13 more)

### Community 57 - "retire-departures.ts"
Cohesion: 0.13
Nodes (10): ADR-0004, Entity, errorCode(), LOCK_KEY, main(), retire(), ADR-0005, Tx (+2 more)

### Community 58 - "admin/page.test.tsx"
Cohesion: 0.09
Nodes (30): BoardControls(), BoardRetry(), BoardTabs(), labels, monthLabel, tabs, DepartureList(), AdminPage() (+22 more)

### Community 59 - "package.json"
Cohesion: 0.20
Nodes (9): jscpd@^5, @types/react-dom@^19, engines, node, name, private, version, jscpd (+1 more)

### Community 60 - "schema.test.ts"
Cohesion: 0.07
Nodes (28): banners, bannerSlot, contentState, mediaAssetId(), mediaAssets, mediaFolder, mediaKind, mediaSource (+20 more)

### Community 61 - "automatizaciones/page.test.tsx"
Cohesion: 0.24
Nodes (9): AutomationsPage(), departure, earlierQuota, earlierRetirement, html(), Log, newestQuota, newestRetirement (+1 more)

### Community 62 - "promotions.ts"
Cohesion: 0.17
Nodes (15): actor(), assignPromotion(), FORBIDDEN, upsertPromotion(), PUBLIC_CATALOG_TAG, TARGETS, zones, ContentError (+7 more)

### Community 63 - "blog.test.ts"
Cohesion: 0.15
Nodes (11): blogPosts, blogSyncRuns, auto, db(), fetchMock, fixture, requestMock, Route (+3 more)

### Community 64 - "blog-html.ts"
Cohesion: 0.14
Nodes (23): ADR-0006, clean(), decodeEntities(), divContent(), Draft, elementText(), extractMegaBlogPosts(), finish() (+15 more)

### Community 65 - "storage.ts"
Cohesion: 0.17
Nodes (19): Módulos, @aws-sdk/client-s3@3.1185.0, @aws-sdk/client-s3, getMegaBlogPosts(), assertKey(), connection(), createVideoUploadUrl(), deleteMediaObject() (+11 more)

### Community 66 - "listPublishedCatalog"
Cohesion: 0.14
Nodes (19): 1. Problema y objetivo, 2. Requisitos, 4. Fuera de alcance y dependencias, 6. Diseño, 7. Complejidad justificada, 8. Contrato HTTP / URL (sin endpoint JSON nuevo), 9. UX, Contrato de datos y parámetros de URL (+11 more)

### Community 68 - "overrides"
Cohesion: 0.67
Nodes (3): esbuild, overrides, @esbuild-kit/core-utils

### Community 69 - "shell.test.tsx"
Cohesion: 0.22
Nodes (13): AdminLayout(), metadata, SessionShell(), ProgramSearch(), Results, SearchResults(), CmsShell(), focusContent() (+5 more)

### Community 70 - "formatMtpe"
Cohesion: 0.11
Nodes (24): Módulos (servidor, `src/lib/content`, solo servidor salvo `paste.ts` y `completeness`), DuplicateDeparture(), Program, QuickAdd(), BatchAction, batchActions, columns, date (+16 more)

### Community 71 - "banners.ts"
Cohesion: 0.07
Nodes (36): ADR-0005, Lecturas para Server Components (sin endpoint HTTP público adicional), BannerInput, bump(), CONFLICT, createBanner(), current(), instant() (+28 more)

### Community 72 - "safeHttpsUrl"
Cohesion: 0.14
Nodes (32): 10. Tareas, Tests, 10. Tareas, 2. Requisitos, 5. Inventario de reutilización, 2. Requisitos, 5. Inventario de reutilización, ProgramActionBar() (+24 more)

### Community 73 - "programs.test.ts"
Cohesion: 0.20
Nodes (9): settings, cruiseLines, admin, allPrograms(), created(), db(), ids, PERU (+1 more)

### Community 74 - "banners/actions.test.ts"
Cohesion: 0.17
Nodes (23): Endpoint: `POST /api/admin/medios/imagen`, Entrada (`multipart/form-data`), Errores, Respuesta correcta (`201`), Server Actions · `src/app/admin/banners/actions.ts`, actor(), createBannerAction(), FORBIDDEN (+15 more)

### Community 75 - "content/rules.ts"
Cohesion: 0.17
Nodes (24): Respuesta correcta (`200`), 2. Requisitos, Módulos, 10. Tareas, 5. Inventario de reutilización, Contrato de datos, 2. Requisitos, plain() (+16 more)

### Community 76 - "catalog.ts"
Cohesion: 0.18
Nodes (11): Spec 002 · Ajustes P2 integrados, contentState, listItemKind, money(), pricedLines(), quotaSource, stateChangeEntity, stateChangeSource (+3 more)

### Community 77 - "assets.test.ts"
Cohesion: 0.22
Nodes (8): confirmVideo(), count(), MP4_OK, S3, server, signVideo(), video(), whoami

### Community 78 - "sync-mega-blog.test.ts"
Cohesion: 0.12
Nodes (9): db, dbUrl, dir, fixture, htmlFile, NODE_OPTIONS, preload, Run (+1 more)

### Community 79 - "ProgramJson"
Cohesion: 0.14
Nodes (25): 1. Problema y objetivo, 2. Requisitos, 3. No debe cambiar, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 7. Complejidad justificada, 8. Contrato de componente (sin endpoints nuevos) (+17 more)

### Community 80 - "react"
Cohesion: 0.14
Nodes (18): react, DetailFocus(), heading(), mount(), ProgramError(), ProgramNotFound(), metadata, ProgramPage() (+10 more)

### Community 81 - "programs"
Cohesion: 0.38
Nodes (5): GET(), get(), server, programRates, programs

### Community 82 - "dependencies"
Cohesion: 0.22
Nodes (9): dependencies, @aws-sdk/s3-request-presigner@3.1185.0, drizzle-orm@0.45.4, next@16.4.6, pg@8.23.1, react@19.3.0, react-dom@19.3.0, @aws-sdk/s3-request-presigner (+1 more)

### Community 83 - "session.ts"
Cohesion: 0.11
Nodes (39): API · Spec 005 · Medios, banners y Mega Blog, Cambios, Eliminación en dos pasos · `src/lib/content/delete.ts`, Server Action · `src/app/admin/mega-blog/actions.ts`, Server Actions · `src/app/admin/medios/actions.ts`, 8. API (esbozo; detalle en `api.md`), Almacenamiento R2, optimización y seguridad, Permisos (+31 more)

### Community 84 - "public-detail.ts"
Cohesion: 0.17
Nodes (23): 2. Requisitos, 6. Diseño, Contrato de datos, Mapa de código, Módulos, Permisos, Prerrequisitos y decisiones abiertas para el Board, Refresco de contenido publicado (RNF-07) y rendimiento (RNF-08) (+15 more)

### Community 85 - "promotions.ts"
Cohesion: 0.18
Nodes (9): departures, conn(), lookup, people, promotion(), root, SUMMER, trip() (+1 more)

### Community 86 - "UX · Card del programa"
Cohesion: 0.12
Nodes (16): 1. Objetivo y flujo, 1. Objetivo y flujo, 2. Componentes y tokens, 2. Componentes y tokens, 3. Responsive, 3. Responsive, 4. Estados y casos extremos, 4. Estados y casos extremos (+8 more)

### Community 87 - "vitest"
Cohesion: 0.14
Nodes (13): react-dom, vitest, button(), Control, departure, program, render(), ProgramDownloads (+5 more)

### Community 88 - "_catalogos/editor.tsx"
Cohesion: 0.12
Nodes (22): CatalogAlert(), CatalogError, errors, Item, Operation, RemovalResult, removeCatalogItem(), saveCatalog() (+14 more)

### Community 89 - "public-catalog.ts"
Cohesion: 0.07
Nodes (44): Datos (migración `drizzle/0005_*`, aditiva), Datos (migración `drizzle/0003_*`, aditiva), snapshot, useSnapshot(), audit(), optionalTours, programHotels, airlines (+36 more)

### Community 90 - "public-detail.test.ts"
Cohesion: 0.20
Nodes (7): programRelated, zones, codesOf(), conn(), ENV, NOW, server

### Community 91 - "admin-create.test.ts"
Cohesion: 0.12
Nodes (17): 6. Diseño, AdminCreateError, causeCode(), Code, createAdmin(), LOCK_KEY, main(), db (+9 more)

### Community 92 - "ADR-003 · Sesiones y hash de contraseñas del CMS"
Cohesion: 0.29
Nodes (6): ADR-003 · Sesiones y hash de contraseñas del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-11-28), Impacto por agente, Motivo y trade-offs

### Community 93 - "salidas/actions.ts"
Cohesion: 0.10
Nodes (40): Cambios, 8. API (esbozo · Server Actions, nada público nuevo), control, errors, Field, modal, reasons, secondary (+32 more)

### Community 94 - "Specs 003 y 004 · Parte 2 · Ola 3 integrada en Windows"
Cohesion: 0.50
Nodes (4): Decisiones del Board, Evidencia local del 6 de diciembre de 2026, QA pendiente, Specs 003 y 004 · Parte 2 · Ola 3 integrada en Windows

### Community 95 - "board.ts"
Cohesion: 0.24
Nodes (14): AutomationHistory(), date, headings, instant, timestamp, automationLog(), load(), money() (+6 more)

### Community 96 - "CatalogEditor"
Cohesion: 0.38
Nodes (11): CatalogEditor(), close(), fail(), open(), remove(), requestPreview(), submit(), CatalogEntries() (+3 more)

### Community 97 - "program-media.ts"
Cohesion: 0.10
Nodes (27): 3. No debe cambiar, 7. Criterios de aceptación UX, CataloguePreview(), instant, PreviewData, PreviewPage(), ProgramPreview(), Props (+19 more)

### Community 98 - "departures-calendar.tsx"
Cohesion: 0.12
Nodes (15): countLabel(), Departure, DepartureRow(), DeparturesCalendar(), fullDate, Props, button(), ButtonProps (+7 more)

### Community 99 - "Specs 003 y 004 · Parte 1 · Ola 2 integrada en Windows"
Cohesion: 0.67
Nodes (3): Ajustes de revisión, Evidencia local del 5 de diciembre de 2026, Specs 003 y 004 · Parte 1 · Ola 2 integrada en Windows

### Community 100 - "catalogs.test.ts"
Cohesion: 0.25
Nodes (7): db(), lookup, NEW, server, sizes(), staff, TABLES

### Community 101 - "next"
Cohesion: 0.19
Nodes (5): nextConfig, r2PublicBaseUrl, next, metadata, register()

### Community 102 - "ADR-006 · Dependencias para optimización y subida de medios"
Cohesion: 0.29
Nodes (6): ADR-006 · Dependencias para optimización y subida de medios, Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-05), Impacto por agente, Motivo y trade-offs

### Community 103 - "Parte 2 · Ruta pública del detalle, cargadores y ajuste P2 de la card"
Cohesion: 0.21
Nodes (8): 10. Tareas, 1. Problema y objetivo, 7. Complejidad justificada, 8. Contrato de ruta (sin endpoint JSON nuevo), 9. UX, Fuentes (consultadas el 2026-12-05), Parte 2 · Ruta pública del detalle, cargadores y ajuste P2 de la card, notFound()

### Community 104 - "validateSessionToken"
Cohesion: 0.26
Nodes (9): can(), cappedBody(), fail(), field(), POST(), as(), cookie, post() (+1 more)

### Community 105 - "Spec 009 · Ola 5 · T19 integrada en Windows"
Cohesion: 0.67
Nodes (3): Ajustes de revisión de T19, Evidencia local del 5 de diciembre de 2026, Spec 009 · Ola 5 · T19 integrada en Windows

### Community 106 - "validateSessionToken"
Cohesion: 0.21
Nodes (13): authenticate(), COOKIE, login(), LoginState, errorMessages, LoginForm(), instant, LoginPage() (+5 more)

### Community 107 - "blog.ts"
Cohesion: 0.21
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

### Community 115 - "Server action: `saveBlockAction(programId, version, block, rows)`"
Cohesion: 0.33
Nodes (6): Ejemplo, Entrada, Errores, Respuesta correcta, Server action: `saveBlockAction(programId, version, block, rows)`, day()

### Community 116 - "Spec 005 · Ola 2 integrada en Windows"
Cohesion: 0.50
Nodes (4): Ajustes P2 y backlog, Evidencia local del 6 de diciembre de 2026, Pendientes de las olas siguientes, Spec 005 · Ola 2 integrada en Windows

### Community 117 - "Spec 005 · Ola 4 integrada en Windows"
Cohesion: 0.33
Nodes (6): Corrección del P1 de R2_ENDPOINT, Decisión del Board, Evidencia de T13 en `develop` del 7 de diciembre de 2026, Evidencia local del 6 de diciembre de 2026, Pendientes para cerrar la spec 005, Spec 005 · Ola 4 integrada en Windows

### Community 118 - "eslint"
Cohesion: 0.40
Nodes (4): eslint@^9, eslint-config-next@16.4.6, eslint, eslint-config-next

### Community 119 - "6. Diseño"
Cohesion: 0.40
Nodes (5): 6. Diseño, Mapa de código, Módulos, Permisos, Prerrequisitos (decisiones del Board aprobadas el 2026-12-05 · `task_059881548a11`, `gate_b1930816f89a`)

### Community 120 - "parsePublicProgramCode"
Cohesion: 0.27
Nodes (8): HEAD(), probe(), head(), snapshot, byProgram(), loadPublishedCatalogSnapshot(), now(), parsePublicProgramCode()

### Community 121 - "board.test.ts"
Cohesion: 0.18
Nodes (8): quotaHistory, conn(), EXPECTED, FIXTURE, ids, NOW, program, root

### Community 122 - "Specs 003 y 004 · Parte 1 integrada en Windows"
Cohesion: 0.67
Nodes (3): Ajustes de revisión de 004 T5, Evidencia local del 5 de diciembre de 2026, Specs 003 y 004 · Parte 1 integrada en Windows

### Community 124 - "blocks-4-6.test.tsx"
Cohesion: 0.10
Nodes (26): Block4(), groups, IncludesData, ListKind, Mode, modes, Preview(), ResourceEditor() (+18 more)

### Community 129 - "Spec 005 · Ola 3 integrada en Windows"
Cohesion: 0.40
Nodes (5): Ajustes P2 y backlog, Decisiones del Board, Evidencia local del 6 de diciembre de 2026, Pendientes de las olas siguientes, Spec 005 · Ola 3 integrada en Windows

## Knowledge Gaps
- **20 isolated node(s):** `ADR-0005`, `LC_ALL`, `ADR-0005`, `BACKUP_ARCHIVE`, `PGCONNECT_TIMEOUT` (+15 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 901 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **13 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `getDb()` connect `getDb` to `blocks.ts`, `departures.ts`, `catalogs.ts`, `assets.ts`, `delete.test.ts`, `delete.ts`, `programas/page.test.tsx`, `programs.ts`, `editor.ts`, `batch.ts`, `retire-departures.ts`, `admin/page.test.tsx`, `schema.test.ts`, `promotions.ts`, `blog.test.ts`, `storage.ts`, `banners.ts`, `programs.test.ts`, `assets.test.ts`, `ProgramJson`, `programs`, `session.ts`, `public-detail.ts`, `promotions.ts`, `_catalogos/editor.tsx`, `public-catalog.ts`, `public-detail.test.ts`, `admin-create.test.ts`, `salidas/actions.ts`, `board.ts`, `program-media.ts`, `catalogs.test.ts`, `validateSessionToken`, `blog.ts`, `parsePublicProgramCode`, `board.test.ts`?**
  _High betweenness centrality (0.108) - this node is a cross-community bridge._
- **What connects `ADR-0005`, `LC_ALL`, `ADR-0005` to the rest of the system?**
  _20 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `10. Tareas` be split into smaller, more focused modules?**
  _Cohesion score 0.09523809523809523 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `vitest` to `devDependencies`, `blocks.ts`, `safeHttpsUrl`, `retire-departures.test.ts`, `departures.ts`, `delete.test.ts`, `assets.test.ts`, `getDb`, `programas/page.test.tsx`, `app/page.tsx`, `programs.ts`, `blocks-7-9.test.tsx`, `editor.ts`, `guard.test.ts`, `visualResource`, `_editor/editor.tsx`, `block-5.tsx`, `validate.ts`, `admin/page.test.tsx`, `package.json`, `schema.test.ts`, `automatizaciones/page.test.tsx`, `promotions.ts`, `blog.test.ts`, `blog-html.ts`, `storage.ts`, `shell.test.tsx`, `banners.ts`, `safeHttpsUrl`, `programs.test.ts`, `banners/actions.test.ts`, `content/rules.ts`, `assets.test.ts`, `sync-mega-blog.test.ts`, `react`, `programs`, `session.ts`, `promotions.ts`, `_catalogos/editor.tsx`, `public-catalog.ts`, `public-detail.test.ts`, `admin-create.test.ts`, `salidas/actions.ts`, `board.ts`, `program-media.ts`, `departures-calendar.tsx`, `catalogs.test.ts`, `next`, `validateSessionToken`, `validateSessionToken`, `parsePublicProgramCode`, `board.test.ts`, `blocks-4-6.test.tsx`?**
  _High betweenness centrality (0.083) - this node is a cross-community bridge._
- **Should `Megatravel web` be split into smaller, more focused modules?**
  _Cohesion score 0.043478260869565216 - nodes in this community are weakly interconnected._
- **Why does `Estado del proyecto` connect `Estado del proyecto` to `Spec 005 · Ola 3 integrada en Windows`, `Megatravel web`, `catalog.ts`, `Specs 003 y 004 · Parte 2 · Ola 3 integrada en Windows`, `Specs 003 y 004 · Parte 1 · Ola 2 integrada en Windows`, `Spec 009 · Ola 5 · T19 integrada en Windows`, `Ajustes P2 integrados en Windows`, `Specs 003 y 004 · Parte 2 · Ola 1 integrada en Windows`, `Spec 005 · Ola 1 integrada en Windows`, `Specs 003 y 004 · Parte 2 · Ola 2 integrada en Windows`, `Spec 009 · Ola 4 integrada en Windows`, `Spec 009 · Ola 5 · T17 y T18 integradas en Windows`, `Spec 005 · Ola 2 integrada en Windows`, `Spec 005 · Ola 4 integrada en Windows`, `Specs 003 y 004 · Parte 1 integrada en Windows`, `Spec 009 · Ola 2 integrada en Windows`, `Spec 009 · Ola 3 integrada en Windows`, `Spec 009 · Ajustes P2 de la Ola 3 integrados en Windows`, `Specs 003 y 004 · Parte 1 · Ola 1 integrada en Windows`?**
  _High betweenness centrality (0.078) - this node is a cross-community bridge._
- **Should `Funcionales` be split into smaller, more focused modules?**
  _Cohesion score 0.08695652173913043 - nodes in this community are weakly interconnected._