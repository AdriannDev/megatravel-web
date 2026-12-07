# Graph Report - Megatravel-Windows  (2026-12-07)

## Corpus Check
- 253 files · ~255,678 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: (none) 7, .toml 1, .example 1)

## Summary
- 2110 nodes · 5429 edges · 142 communities (123 shown, 19 thin omitted)
- Extraction: 88% EXTRACTED · 12% INFERRED · 0% AMBIGUOUS · INFERRED: 677 edges (avg confidence: 0.94)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `5d610b66`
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
- editor.test.tsx
- ci.yml
- verifySession
- app/page.tsx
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
- media/rules.ts
- sync-mega-blog.test.ts
- programas/page.test.tsx
- public-catalog.ts
- programs.ts
- Spec 002 · Modelo de contenido y API
- ADR-005 · Concurrencia optimista en el contenido del CMS
- blocks-7-9.test.tsx
- Endpoint: `GET /api/programas/[codigo]`
- getProgramMedia
- [id]/page.tsx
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
- schema.test.ts
- automatizaciones/page.test.tsx
- next
- blog.test.ts
- blog-html.ts
- storage.ts
- block-5.tsx
- drizzle-kit
- schema.ts
- UX · Medios y promoción
- formatMtpe
- banners.ts
- format.ts
- programs.test.ts
- blocks-4-6.test.tsx
- serializeProgram
- promotions.ts
- assets.test.ts
- admin/page.test.tsx
- vitest
- react
- editor.ts
- dependencies
- session.ts
- public-detail.ts
- promotions.ts
- batch.test.ts
- visualResource
- Runbook
- export.ts
- validateSessionToken
- login/actions.ts
- blocks.test.ts
- salidas/actions.ts
- Specs 003 y 004 · Parte 2 · Ola 3 integrada en Windows
- catalogos.test.tsx
- optimize.ts
- proxy.ts
- visualResource
- Specs 003 y 004 · Parte 1 · Ola 2 integrada en Windows
- getPublicActiveBanners
- getDb
- ADR-006 · Dependencias para optimización y subida de medios
- Spec 009 · Ola 5 · Fix QA-O4-01 integrado en Windows
- Spec 009 · CMS: gestión de programas
- Spec 009 · Ola 5 · T19 integrada en Windows
- app/page.test.tsx
- blog.ts
- backup-media.sh
- Ajustes P2 integrados en Windows
- Specs 003 y 004 · Parte 2 · Ola 1 integrada en Windows
- Spec 005 · Ola 1 integrada en Windows
- Specs 003 y 004 · Parte 2 · Ola 2 integrada en Windows
- Spec 009 · Ola 4 integrada en Windows
- Spec 009 · Ola 5 · T17 y T18 integradas en Windows
- _catalogos/editor.tsx
- Spec 005 · Ola 2 integrada en Windows
- Spec 005 · Ola 4 integrada en Windows
- eslint
- Spec 013 · Rediseño de la home pública y adaptación del CMS
- schema.test.ts
- board.test.ts
- Specs 003 y 004 · Parte 1 integrada en Windows
- Spec 009 · Ola 2 integrada en Windows
- block-4.tsx
- Spec 009 · Ola 3 integrada en Windows
- UX · Rediseño de la home pública (`/`) y adaptación del CMS
- CatalogEditor
- sync-mega-blog.ts
- Spec 005 · Ola 3 integrada en Windows
- Spec 005 · Ajustes P2 integrados
- Orquestación de Megatravel en Orca
- Parte 2 · Catálogo público
- UX · Detalle del programa
- Parte 2 · Ruta pública del detalle
- catalogs.test.ts
- ADR-003 · Sesiones y hash de contraseñas del CMS
- 6. Diseño
- Backup de medios (R11, P4)
- app/layout.tsx
- Specs 003 y 004 · Parte 1 · Ola 1 integrada en Windows

## God Nodes (most connected - your core abstractions)
1. `getDb()` - 126 edges
2. `vitest` - 71 edges
3. `react` - 62 edges
4. `next` - 58 edges
5. `drizzle-orm` - 51 edges
6. `redactDbErrors()` - 48 edges
7. `ProgramJson` - 43 edges
8. `invalidateOnSuccess()` - 42 edges
9. `safeHttpsUrl()` - 38 edges
10. `isId()` - 38 edges

## Surprising Connections (you probably didn't know these)
- `Prerrequisitos (decisiones del Board aprobadas el 2026-12-05 · `task_059881548a11`, `gate_b1930816f89a`)` --references--> `formatUsd()`  [INFERRED]
  docs/specs/003-web-listado-programas/spec.md → src/lib/content/format.ts
- `Módulos` --references--> `formatMtpe()`  [INFERRED]
  docs/specs/003-web-listado-programas/spec.md → src/lib/content/mtpe.ts
- `Permisos` --references--> `verifySession()`  [INFERRED]
  docs/specs/003-web-listado-programas/spec.md → src/lib/auth/dal.ts
- `1. Problema y objetivo` --references--> `isDepartureAvailable()`  [INFERRED]
  docs/specs/003-web-listado-programas/spec.md → src/lib/content/rules.ts
- `4. Estados y casos extremos` --references--> `fromPrice()`  [INFERRED]
  docs/specs/003-web-listado-programas/ux.md → src/lib/content/rules.ts

## Import Cycles
- 2-file cycle: `src/db/schema/catalog.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts`
- 3-file cycle: `src/db/schema.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts -> src/db/schema.ts`

## Communities (142 total, 19 thin omitted)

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

### Community 10 - "parseCatalogParams"
Cohesion: 0.12
Nodes (25): 1. Problema y objetivo, 2. Requisitos, 4. Fuera de alcance y dependencias, 6. Diseño, 7. Complejidad justificada, 8. Contrato HTTP / URL (sin endpoint JSON nuevo), 9. UX, Contrato de datos y parámetros de URL (+17 more)

### Community 13 - "ADR-001 · Stack del proyecto"
Cohesion: 0.33
Nodes (5): ADR-001 · Stack del proyecto, Alternativas descartadas, Consecuencias, Contexto, Decisión

### Community 14 - "devDependencies"
Cohesion: 0.14
Nodes (14): devDependencies, jscpd@^5, @tailwindcss/turbopack@4.3.3, @types/node@^24, @types/react@^19, @types/react-dom@^19, typescript@^5, vitest@^5 (+6 more)

### Community 20 - "blocks.ts"
Cohesion: 0.10
Nodes (16): BAD, BLOCKS, bridge(), CONFLICT, Field, id(), isBlock(), parseBlockRows() (+8 more)

### Community 21 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib (+11 more)

### Community 22 - "editor.test.tsx"
Cohesion: 0.13
Nodes (18): 10. Tareas, cloneProgramAction(), general, program, progress, fields, NewProgram(), submitProgram() (+10 more)

### Community 23 - "ci.yml"
Cohesion: 0.07
Nodes (29): runs-on, services, steps, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, TEST_DATABASE_URL, jobs (+21 more)

### Community 24 - "verifySession"
Cohesion: 0.12
Nodes (19): API · Spec 001b · Sesiones, login y logout del CMS, Cambios, DAL (solo servidor): `src/lib/auth/dal.ts`, Errores y mensajes exactos, Server Action: `login(prevState, formData)`, Server Action: `logout()`, 10. Tareas, 1. Problema y objetivo (+11 more)

### Community 25 - "app/page.tsx"
Cohesion: 0.12
Nodes (27): 5. Inventario de reutilización, 10. Tareas, 3. No debe cambiar, 10. Tareas, Gotchas, CatalogLoading(), CatalogPage(), HomePage() (+19 more)

### Community 26 - "Estado del proyecto"
Cohesion: 0.12
Nodes (17): Estado del proyecto, Evidencia local del 4 de diciembre de 2026, Siguiente paso · Decisión del Board sobre la spec 002, Spec 001b · Corrección R7 integrada, Spec 001b · Ola 1 integrada, Spec 001b · Ola 2 integrada, Spec 001b · Ola 3 integrada, Spec 001b · Ola 4 integrada (+9 more)

### Community 27 - "retire-departures.test.ts"
Cohesion: 0.12
Nodes (13): adminCreate(), { db, url }, { db, url }, departure(), fixedClock, NODE_OPTIONS, NOW, retireDepartures() (+5 more)

### Community 28 - "backup.sh"
Cohesion: 0.50
Nodes (3): BACKUP_ARCHIVE, PGCONNECT_TIMEOUT, backup.sh script

### Community 30 - "departures.ts"
Cohesion: 0.10
Nodes (18): BAD, CONFLICT, countOrNull(), createDeparture(), DepartureInput, Editable, isCount(), isoDate() (+10 more)

### Community 31 - "catalogs.ts"
Cohesion: 0.12
Nodes (16): Lecturas de servidor (RSC), submit(), BaseItem, CatalogInput, CatalogRow, code(), color(), COLUMNS (+8 more)

### Community 32 - "assets.ts"
Cohesion: 0.17
Nodes (26): 1. Prevención de reconfirmación: subida pendiente de un solo uso, 3. Presupuesto para implementación de Backend (sobre `675cc97`), 4. Pruebas que deben fallar hoy sobre `675cc97`, Borrado de medios y confirmación de vídeo, Asset, confirmVideoUpload(), createExternalVideo(), Db (+18 more)

### Community 33 - "delete.test.ts"
Cohesion: 0.20
Nodes (9): NEW_LEAVES, PROGRAM_CASCADE, [program, departure, country, promotion], q(), ROLE_X_LEAF, sizes(), team, whoami (+1 more)

### Community 34 - "programas/actions.ts"
Cohesion: 0.21
Nodes (29): 3. Server Actions CMS · Programas (`src/app/admin/programas/actions.ts`), Campos añadidos a `createProgram` y `updateProgram` (`parseProgramInput`), InlineEdit(), cancel(), close(), submit(), validate(), actor() (+21 more)

### Community 35 - "delete.ts"
Cohesion: 0.14
Nodes (22): Eliminación segura en dos pasos (`src/app/admin/programas/actions.ts`, `src/lib/content/delete.ts`, 002 R8 / RF-58), batchCascade(), batchKey(), Cascade, cascade(), confirmDelete(), confirmDeleteDepartures(), CONFLICT (+14 more)

### Community 36 - "media/rules.ts"
Cohesion: 0.19
Nodes (11): OptimizedImage, BannerRuleInput, BannerSlot, byPosition(), FOLDER_PROFILES, isCountdownActive(), isMediaFolder(), MEDIA_FOLDERS (+3 more)

### Community 37 - "sync-mega-blog.test.ts"
Cohesion: 0.12
Nodes (7): { db, url }, dir, fixture, htmlFile, NODE_OPTIONS, preload, register()

### Community 38 - "programas/page.test.tsx"
Cohesion: 0.12
Nodes (19): removeCatalogItem(), previewDelete(), ButtonProps, buttons(), confirmation, program, refresh, replace (+11 more)

### Community 39 - "public-catalog.ts"
Cohesion: 0.07
Nodes (39): 2. Contrato de URL y cargador de catálogo (`src/lib/content/public-catalog*.ts`), Parámetros de URL en `/` (`parseCatalogParams` / `buildCatalogHref`), Tipo `CatalogFacetOptions`, `CatalogPageResult` y `ProgramCardProps`, Inventario en el orden exacto del diseño, durations, sorts, facets, raw (+31 more)

### Community 40 - "programs.ts"
Cohesion: 0.10
Nodes (17): CONFLICT, CREATE_FIELDS, DbTx, DUPLICATE_CODE, Editable, FIELDS, integer(), INVALID (+9 more)

### Community 41 - "Spec 002 · Modelo de contenido y API"
Cohesion: 0.12
Nodes (15): 10. Tareas, 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 8. API (esbozo) (+7 more)

### Community 42 - "ADR-005 · Concurrencia optimista en el contenido del CMS"
Cohesion: 0.29
Nodes (6): ADR-005 · Concurrencia optimista en el contenido del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 43 - "blocks-7-9.test.tsx"
Cohesion: 0.14
Nodes (18): searchProgramsAction(), requiredText, priceAmount(), Block7(), DraftTour, Tour, ToursData, Block9() (+10 more)

### Community 44 - "Endpoint: `GET /api/programas/[codigo]`"
Cohesion: 0.29
Nodes (6): API · Spec 002 · Programa publicado, Cambios, Ejemplo, Endpoint: `GET /api/programas/[codigo]`, Entrada, Errores

### Community 45 - "getProgramMedia"
Cohesion: 0.10
Nodes (28): Roadmap, Ruta corta, Specs, 11.1 Problema y alcance, 11.2 Diseño por pieza, 11.4 Requisitos y criterios UX del anexo, 11.5 Tareas, presupuesto M y orden de ejecución, 11.6 Riesgos y gotchas (+20 more)

### Community 46 - "[id]/page.tsx"
Cohesion: 0.13
Nodes (21): 5. Inventario de reutilización, QuickAdd(), date, Departures(), formatDate(), price, states, EditorPage() (+13 more)

### Community 47 - "batch.ts"
Cohesion: 0.12
Nodes (24): Ejemplo, Entrada, Errores, Errores, Respuesta correcta, Server action: `createDeparturesAction(mtpeCode, dates, data, publish)`, departures, bump() (+16 more)

### Community 48 - "UX · Gestión de programas y salidas"
Cohesion: 0.14
Nodes (13): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Editor (08–16, T16–T18) (+5 more)

### Community 49 - "board.ts"
Cohesion: 0.19
Nodes (26): Respuesta correcta (`200`), 2. Requisitos, Módulos, 10. Tareas, 5. Inventario de reutilización, Contrato de datos, load(), money() (+18 more)

### Community 50 - "API · Spec 009 · CMS: gestión de programas"
Cohesion: 0.08
Nodes (26): API · Spec 009 · CMS: gestión de programas, Ejemplo, Ejemplo, Ejemplo, Entrada, Entrada, Entrada, Entrada (+18 more)

### Community 51 - "_editor/editor.tsx"
Cohesion: 0.09
Nodes (27): Block8(), Content, ContentBlock(), DraftGroup, Drafts, Editor(), errors, GeneralGroup (+19 more)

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
Cohesion: 0.13
Nodes (24): Backlog P3, ascii(), BLOCKED_V4, ebmlDocType(), ftypBrand(), GLOBAL_V6, ImageMime, ipv6Groups() (+16 more)

### Community 57 - "retire-departures.ts"
Cohesion: 0.17
Nodes (11): ADR-0004, Entity, errorCode(), LOCK_KEY, main(), retire(), ADR-0005, Tx (+3 more)

### Community 58 - "admin/page.test.tsx"
Cohesion: 0.16
Nodes (14): BoardControls(), BoardRetry(), BoardTabs(), labels, monthLabel, tabs, DepartureList(), AdminPage() (+6 more)

### Community 59 - "package.json"
Cohesion: 0.15
Nodes (12): knip@^6, tailwindcss@4.3.3, engines, node, esbuild, name, overrides, @esbuild-kit/core-utils (+4 more)

### Community 60 - "schema.test.ts"
Cohesion: 0.12
Nodes (14): banners, bannerSlot, blogPosts, blogSyncRuns, contentState, mediaAssets, mediaFolder, mediaKind (+6 more)

### Community 61 - "automatizaciones/page.test.tsx"
Cohesion: 0.16
Nodes (15): AutomationHistory(), AutomationsPage(), date, headings, instant, departure, earlierQuota, earlierRetirement (+7 more)

### Community 62 - "next"
Cohesion: 0.16
Nodes (16): nextConfig, r2PublicBaseUrl, next, AdminLayout(), metadata, SessionShell(), ProgramSearch(), Results (+8 more)

### Community 63 - "blog.test.ts"
Cohesion: 0.19
Nodes (8): auto, db(), fetchMock, fixture, requestMock, Route, rows(), runs()

### Community 64 - "blog-html.ts"
Cohesion: 0.14
Nodes (23): ADR-0006, clean(), decodeEntities(), divContent(), Draft, elementText(), extractMegaBlogPosts(), finish() (+15 more)

### Community 65 - "storage.ts"
Cohesion: 0.17
Nodes (19): 2. Cero conexiones ni bloqueos durante R2 y manejo de fallos/lentitud, Módulos, @aws-sdk/client-s3@3.1185.0, @aws-sdk/client-s3, objectKey(), assertKey(), connection(), createVideoUploadUrl() (+11 more)

### Community 66 - "block-5.tsx"
Cohesion: 0.29
Nodes (10): Block5(), moveDay(), PasteDialog(), reviewItinerary(), validDay(), InvalidLine, lines(), parseTable() (+2 more)

### Community 68 - "schema.ts"
Cohesion: 0.19
Nodes (10): AdminCreateError, causeCode(), Code, createAdmin(), LOCK_KEY, main(), sessions, ADR-0003 (+2 more)

### Community 69 - "UX · Medios y promoción"
Cohesion: 0.22
Nodes (9): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Decisiones del Board aprobadas (2026-12-05, `gate_a83aaa1018d1`) (+1 more)

### Community 70 - "formatMtpe"
Cohesion: 0.15
Nodes (21): DuplicateDeparture(), Program, control, errors, Field, modal, reasons, secondary (+13 more)

### Community 71 - "banners.ts"
Cohesion: 0.05
Nodes (71): ADR-0005, Endpoint: `POST /api/admin/medios/imagen`, Entrada (`multipart/form-data`), Errores, Respuesta correcta (`201`), Server Actions · `src/app/admin/banners/actions.ts`, Server Actions · `src/app/admin/medios/actions.ts`, 1. Problema y objetivo (+63 more)

### Community 72 - "format.ts"
Cohesion: 0.15
Nodes (24): 10. Tareas, Tests, 10. Tareas, 3. No debe cambiar, 5. Inventario de reutilización, ProgramActionBar(), ProgramActionBarProps, countLabel() (+16 more)

### Community 73 - "programs.test.ts"
Cohesion: 0.22
Nodes (6): allPrograms(), created(), db(), ids, PERU, session

### Community 74 - "blocks-4-6.test.tsx"
Cohesion: 0.25
Nodes (6): editorForm(), FormProps, hotels, itinerary, rates, refresh

### Community 75 - "serializeProgram"
Cohesion: 0.20
Nodes (12): 3. No debe cambiar, 3. No debe cambiar, Módulos (servidor, `src/lib/content`, solo servidor salvo `paste.ts` y `completeness`), amount(), getPublishedProgramJson(), now(), plain(), plainOrNull() (+4 more)

### Community 76 - "promotions.ts"
Cohesion: 0.22
Nodes (10): 4. Permisos y Server Actions CMS · Promociones (`src/lib/content/permissions.ts`, `src/lib/content/promotions.ts`, `src/app/admin/promociones/actions.ts`), Contrato de `upsertPromotion(id, data, version?)` (`parsePromotionInput` + ADR-005), upsertPromotion(), CONFLICT, isDate(), parsePromotionInput(), PromotionInput, Target (+2 more)

### Community 77 - "assets.test.ts"
Cohesion: 0.25
Nodes (6): confirmVideo(), count(), MP4_OK, S3, video(), whoami

### Community 78 - "admin/page.test.tsx"
Cohesion: 0.18
Nodes (11): component(), confirmation, counts, editor(), elements(), Event, html(), page() (+3 more)

### Community 79 - "vitest"
Cohesion: 0.09
Nodes (24): react, react-dom, vitest, ProgramError(), button(), Control, button(), ButtonProps (+16 more)

### Community 80 - "react"
Cohesion: 0.14
Nodes (15): DetailFocus(), heading(), mount(), ProgramNotFound(), metadata, ProgramPage(), Props, PublishedProgram() (+7 more)

### Community 81 - "editor.ts"
Cohesion: 0.22
Nodes (14): 2. Requisitos, price, ProgramList(), ProgramsPage(), ProgramsView(), Props, states, clock() (+6 more)

### Community 82 - "dependencies"
Cohesion: 0.22
Nodes (9): dependencies, @aws-sdk/s3-request-presigner@3.1185.0, drizzle-orm@0.45.4, next@16.4.6, pg@8.23.1, react@19.3.0, react-dom@19.3.0, @aws-sdk/s3-request-presigner (+1 more)

### Community 83 - "session.ts"
Cohesion: 0.15
Nodes (25): FORBIDDEN, allowed(), FORBIDDEN, FORBIDDEN, actor(), FORBIDDEN, ForbiddenError, requireRole() (+17 more)

### Community 84 - "public-detail.ts"
Cohesion: 0.11
Nodes (38): 10. Tareas, 1. Problema y objetivo, 2. Requisitos, 4. Fuera de alcance y dependencias, 6. Diseño, 7. Complejidad justificada, 8. Contrato de ruta (sin endpoint JSON nuevo), 9. UX (+30 more)

### Community 85 - "promotions.ts"
Cohesion: 0.22
Nodes (6): conn(), lookup, people, SUMMER, trip(), trips

### Community 86 - "batch.test.ts"
Cohesion: 0.15
Nodes (12): QUICK_ADD_REASON, all(), COMMON, Created, pg(), Preview, quotaLog(), ROLES (+4 more)

### Community 87 - "visualResource"
Cohesion: 0.09
Nodes (29): 1. Problema y objetivo, 2. Requisitos, 3. No debe cambiar, 4. Fuera de alcance, 6. Diseño, 7. Complejidad justificada, 8. Contrato de componente (sin endpoints nuevos), 9. UX (+21 more)

### Community 88 - "Runbook"
Cohesion: 0.15
Nodes (13): Backup diario de PostgreSQL (R14), Cron de Mega Blog (R6, P3), Desplegar, Entornos, Evidencia de `develop`, Evidencia de la publicación 005 en `develop`, Evidencia del cron y de la guarda en `develop`, Migraciones (+5 more)

### Community 89 - "export.ts"
Cohesion: 0.08
Nodes (38): Spec 002 · Ajustes P2 integrados, Datos (migración `drizzle/0003_*`, aditiva), Modelo de datos (`drizzle/0007_home_redesign.sql`, aditiva), audit(), contentState, itineraryDays, listItemKind, money() (+30 more)

### Community 90 - "validateSessionToken"
Cohesion: 0.27
Nodes (10): can(), cappedBody(), fail(), field(), POST(), as(), cookie, post() (+2 more)

### Community 91 - "login/actions.ts"
Cohesion: 0.13
Nodes (22): 6. Diseño, authenticate(), COOKIE, login(), LoginState, errorMessages, LoginForm(), instant (+14 more)

### Community 92 - "blocks.test.ts"
Cohesion: 0.20
Nodes (9): Block, blockAction(), BLOCKS, CASES, pg(), ref, sessionOf, staff (+1 more)

### Community 93 - "salidas/actions.ts"
Cohesion: 0.27
Nodes (19): Cambios, 8. API (esbozo · Server Actions, nada público nuevo), BatchDialog(), reload(), submit(), admitted(), allowed(), assignPromotionAction() (+11 more)

### Community 94 - "Specs 003 y 004 · Parte 2 · Ola 3 integrada en Windows"
Cohesion: 0.50
Nodes (4): Decisiones del Board, Evidencia local del 6 de diciembre de 2026, QA pendiente, Specs 003 y 004 · Parte 2 · Ola 3 integrada en Windows

### Community 95 - "catalogos.test.tsx"
Cohesion: 0.26
Nodes (10): CatalogAlert(), country, html(), page(), CatalogPage(), CatalogRows(), catalogs, instant (+2 more)

### Community 97 - "proxy.ts"
Cohesion: 0.23
Nodes (6): checkProgram(), config, NO_STORE, proxy(), fetchMock, unavailable()

### Community 98 - "visualResource"
Cohesion: 0.18
Nodes (18): 5. Inventario de reutilización, ProgramCardImage, PassengerPhoto, ProgramDetailMedia, detailLink, DetailPhoto(), DetailSections(), DetailTable() (+10 more)

### Community 99 - "Specs 003 y 004 · Parte 1 · Ola 2 integrada en Windows"
Cohesion: 0.67
Nodes (3): Ajustes de revisión, Evidencia local del 5 de diciembre de 2026, Specs 003 y 004 · Parte 1 · Ola 2 integrada en Windows

### Community 100 - "getPublicActiveBanners"
Cohesion: 0.26
Nodes (19): API · Spec 005 · Medios, banners y Mega Blog, Cambios, Eliminación en dos pasos · `src/lib/content/delete.ts`, Lecturas para Server Components (sin endpoint HTTP público adicional), Server Action · `src/app/admin/mega-blog/actions.ts`, 11.3 Caché (`"use cache"` y tags existentes), 1. Portada `/` (`src/app/page.tsx`), 6. Caché e invalidación (`src/lib/content/cache.ts`, `src/lib/content/cache.test.ts`) (+11 more)

### Community 101 - "getDb"
Cohesion: 0.11
Nodes (25): drizzle-orm, attempt(), failedAttempts(), form(), jar, LOGIN_FAILED, revokeAllSessionsAsAdmin(), sessionCount() (+17 more)

### Community 102 - "ADR-006 · Dependencias para optimización y subida de medios"
Cohesion: 0.29
Nodes (6): ADR-006 · Dependencias para optimización y subida de medios, Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-05), Impacto por agente, Motivo y trade-offs

### Community 104 - "Spec 009 · CMS: gestión de programas"
Cohesion: 0.14
Nodes (13): 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 9. UX, Fuentes (consultadas el 2026-12-02) (+5 more)

### Community 105 - "Spec 009 · Ola 5 · T19 integrada en Windows"
Cohesion: 0.67
Nodes (3): Ajustes de revisión de T19, Evidencia local del 5 de diciembre de 2026, Spec 009 · Ola 5 · T19 integrada en Windows

### Community 106 - "app/page.test.tsx"
Cohesion: 0.22
Nodes (8): activeBanners, cardImage, filters, heroBanner, posts, render(), snapshot, indexProgram()

### Community 107 - "blog.ts"
Cohesion: 0.20
Nodes (16): download(), getMegaBlogStatus(), latestRun(), LOCK_KEY, mediaEnv(), pinnedGet(), publicAddress(), readLimited() (+8 more)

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

### Community 115 - "_catalogos/editor.tsx"
Cohesion: 0.20
Nodes (10): upsertCatalogItemAction(), CatalogError, CatalogFields(), errors, Item, Operation, RemovalResult, saveCatalog() (+2 more)

### Community 116 - "Spec 005 · Ola 2 integrada en Windows"
Cohesion: 0.50
Nodes (4): Ajustes P2 y backlog, Evidencia local del 6 de diciembre de 2026, Pendientes de las olas siguientes, Spec 005 · Ola 2 integrada en Windows

### Community 117 - "Spec 005 · Ola 4 integrada en Windows"
Cohesion: 0.33
Nodes (6): Corrección del P1 de R2_ENDPOINT, Decisión del Board, Evidencia de T13 en `develop` del 7 de diciembre de 2026, Evidencia local del 6 de diciembre de 2026, Pendientes para cerrar la spec 005, Spec 005 · Ola 4 integrada en Windows

### Community 118 - "eslint"
Cohesion: 0.40
Nodes (4): eslint@^9, eslint-config-next@16.4.6, eslint, eslint-config-next

### Community 119 - "Spec 013 · Rediseño de la home pública y adaptación del CMS"
Cohesion: 0.20
Nodes (10): 1. Problema y objetivo, 4. Fuera de alcance, 6. Diseño, 7. Complejidad y excepciones justificadas, 9. UX, Decisiones cerradas del Board (2026-12-07), Fuentes (consultadas el 2026-12-07), Mapeo de tokens en `src/app/globals.css` (+2 more)

### Community 120 - "schema.test.ts"
Cohesion: 0.06
Nodes (18): GET(), get(), AUDIT_COLUMNS, CATALOG_COLUMNS, ColumnRow, columnTypes(), enumValues(), EXTERNAL_VIDEO (+10 more)

### Community 121 - "board.test.ts"
Cohesion: 0.12
Nodes (13): TABS, conn(), EXPECTED, FIXTURE, ids, NOW, program, db() (+5 more)

### Community 122 - "Specs 003 y 004 · Parte 1 integrada en Windows"
Cohesion: 0.67
Nodes (3): Ajustes de revisión de 004 T5, Evidencia local del 5 de diciembre de 2026, Specs 003 y 004 · Parte 1 integrada en Windows

### Community 124 - "block-4.tsx"
Cohesion: 0.25
Nodes (10): Block4(), groups, IncludesData, ListKind, Mode, modes, Preview(), ResourceEditor() (+2 more)

### Community 126 - "UX · Rediseño de la home pública (`/`) y adaptación del CMS"
Cohesion: 0.20
Nodes (10): 1. Objetivo, flujo e inventario por sección, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Pantallas CMS incluidas en la 013 (D3(b)) (+2 more)

### Community 127 - "CatalogEditor"
Cohesion: 0.44
Nodes (10): CatalogEditor(), close(), fail(), open(), remove(), requestPreview(), submit(), CatalogEntries() (+2 more)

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

### Community 136 - "catalogs.test.ts"
Cohesion: 0.29
Nodes (6): db(), lookup, NEW, sizes(), staff, TABLES

### Community 137 - "ADR-003 · Sesiones y hash de contraseñas del CMS"
Cohesion: 0.29
Nodes (6): ADR-003 · Sesiones y hash de contraseñas del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-11-28), Impacto por agente, Motivo y trade-offs

### Community 138 - "6. Diseño"
Cohesion: 0.29
Nodes (7): 6. Diseño, Contrato de datos, Mapa de código, Módulos, Permisos, Prerrequisitos (decisiones del Board aprobadas el 2026-12-05 · `task_059881548a11`, `gate_b1930816f89a`), Tests

### Community 139 - "Backup de medios (R11, P4)"
Cohesion: 0.33
Nodes (6): Backup de medios (R11, P4), Corrección de R2_ENDPOINT en `develop`, Ejecutar manualmente en Railway, Evidencia de copia, informe y restauración en `develop`, Leer el informe de huérfanos, Limpieza de miniaturas huérfanas en `develop`

## Knowledge Gaps
- **20 isolated node(s):** `LC_ALL`, `ADR-0005`, `BACKUP_ARCHIVE`, `PGCONNECT_TIMEOUT`, `ADR-0005` (+15 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 901 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **19 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `getDb()` connect `getDb` to `sync-mega-blog.ts`, `catalogs.test.ts`, `blocks.ts`, `editor.test.tsx`, `departures.ts`, `catalogs.ts`, `assets.ts`, `delete.test.ts`, `delete.ts`, `public-catalog.ts`, `programs.ts`, `getProgramMedia`, `[id]/page.tsx`, `batch.ts`, `board.ts`, `retire-departures.ts`, `admin/page.test.tsx`, `automatizaciones/page.test.tsx`, `blog.test.ts`, `schema.ts`, `banners.ts`, `programs.test.ts`, `serializeProgram`, `promotions.ts`, `assets.test.ts`, `editor.ts`, `session.ts`, `public-detail.ts`, `promotions.ts`, `batch.test.ts`, `export.ts`, `validateSessionToken`, `login/actions.ts`, `blocks.test.ts`, `salidas/actions.ts`, `catalogos.test.tsx`, `getPublicActiveBanners`, `blog.ts`, `schema.test.ts`, `board.test.ts`?**
  _High betweenness centrality (0.111) - this node is a cross-community bridge._
- **What connects `LC_ALL`, `ADR-0005`, `BACKUP_ARCHIVE` to the rest of the system?**
  _20 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Megatravel web` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `vitest` to `catalogs.test.ts`, `devDependencies`, `editor.test.tsx`, `app/page.tsx`, `retire-departures.test.ts`, `delete.test.ts`, `media/rules.ts`, `sync-mega-blog.test.ts`, `programas/page.test.tsx`, `public-catalog.ts`, `blocks-7-9.test.tsx`, `[id]/page.tsx`, `board.ts`, `validate.ts`, `package.json`, `automatizaciones/page.test.tsx`, `next`, `blog.test.ts`, `blog-html.ts`, `storage.ts`, `block-5.tsx`, `banners.ts`, `format.ts`, `programs.test.ts`, `blocks-4-6.test.tsx`, `serializeProgram`, `assets.test.ts`, `admin/page.test.tsx`, `react`, `session.ts`, `public-detail.ts`, `promotions.ts`, `batch.test.ts`, `validateSessionToken`, `login/actions.ts`, `blocks.test.ts`, `catalogos.test.tsx`, `optimize.ts`, `proxy.ts`, `visualResource`, `getDb`, `app/page.test.tsx`, `schema.test.ts`, `board.test.ts`?**
  _High betweenness centrality (0.110) - this node is a cross-community bridge._
- **Should `Funcionales` be split into smaller, more focused modules?**
  _Cohesion score 0.08695652173913043 - nodes in this community are weakly interconnected._
- **Why does `Estado del proyecto` connect `Estado del proyecto` to `runbook.md`, `Spec 005 · Ajustes P2 integrados`, `Spec 005 · Ola 3 integrada en Windows`, `Specs 003 y 004 · Parte 1 · Ola 1 integrada en Windows`, `export.ts`, `Specs 003 y 004 · Parte 2 · Ola 3 integrada en Windows`, `Specs 003 y 004 · Parte 1 · Ola 2 integrada en Windows`, `Spec 009 · Ola 5 · Fix QA-O4-01 integrado en Windows`, `Spec 009 · Ola 5 · T19 integrada en Windows`, `Ajustes P2 integrados en Windows`, `Specs 003 y 004 · Parte 2 · Ola 1 integrada en Windows`, `Spec 005 · Ola 1 integrada en Windows`, `Specs 003 y 004 · Parte 2 · Ola 2 integrada en Windows`, `Spec 009 · Ola 4 integrada en Windows`, `Spec 009 · Ola 5 · T17 y T18 integradas en Windows`, `Spec 005 · Ola 2 integrada en Windows`, `Spec 005 · Ola 4 integrada en Windows`, `Specs 003 y 004 · Parte 1 integrada en Windows`, `Spec 009 · Ola 2 integrada en Windows`, `Spec 009 · Ola 3 integrada en Windows`?**
  _High betweenness centrality (0.060) - this node is a cross-community bridge._
- **Should `parseCatalogParams` be split into smaller, more focused modules?**
  _Cohesion score 0.12333333333333334 - nodes in this community are weakly interconnected._