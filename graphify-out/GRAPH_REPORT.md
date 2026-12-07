# Graph Report - Megatravel-Windows  (2026-12-07)

## Corpus Check
- 250 files · ~239,636 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: (none) 7, .toml 1, .example 1)

## Summary
- 2062 nodes · 5277 edges · 133 communities (117 shown, 16 thin omitted)
- Extraction: 89% EXTRACTED · 11% INFERRED · 0% AMBIGUOUS · INFERRED: 573 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `27fe744b`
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
- parseCatalogParams
- Mapa de código
- CLAUDE.md
- ADR-001 · Stack del proyecto
- devDependencies
- blocks.ts
- compilerOptions
- redactDbErrors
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
- media/rules.ts
- drizzle-orm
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
- overrides
- UX · Medios y promoción
- formatMtpe
- banners.ts
- format.ts
- programs.test.ts
- blocks-4-6.test.tsx
- export.test.ts
- requireRole
- assets.test.ts
- catalog.ts
- ProgramJson
- react
- formatMtpe
- dependencies
- session.ts
- public-detail.ts
- promotions.ts
- batch.test.ts
- visualResource
- Server action: `createDeparturesAction(mtpeCode, dates, data, publish)`
- export.ts
- banners/actions.ts
- login/actions.ts
- blocks.test.ts
- salidas/actions.ts
- Specs 003 y 004 · Parte 2 · Ola 3 integrada en Windows
- serializeProgram
- optimize.ts
- departures.test.ts
- safeHttpsUrl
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
- app/page.tsx
- Spec 005 · Ola 2 integrada en Windows
- Spec 005 · Ola 4 integrada en Windows
- eslint
- programId
- schema.test.ts
- board.test.ts
- Specs 003 y 004 · Parte 1 integrada en Windows
- Spec 009 · Ola 2 integrada en Windows
- block-4.tsx
- Spec 009 · Ola 3 integrada en Windows
- Spec 009 · Ajustes P2 de la Ola 3 integrados en Windows
- Server action: `deleteDeparturesAction(targets, confirmation)`
- sync-mega-blog.ts
- Spec 005 · Ola 3 integrada en Windows
- Spec 005 · Ajustes P2 integrados
- parsePublicProgramCode

## God Nodes (most connected - your core abstractions)
1. `getDb()` - 126 edges
2. `vitest` - 71 edges
3. `react` - 62 edges
4. `next` - 58 edges
5. `drizzle-orm` - 51 edges
6. `redactDbErrors()` - 48 edges
7. `isId()` - 38 edges
8. `ProgramJson` - 37 edges
9. `requireRole()` - 37 edges
10. `safeHttpsUrl()` - 36 edges

## Surprising Connections (you probably didn't know these)
- `Evidencia local del 6 de diciembre de 2026` --references--> `getPublishedProgramDetail()`  [INFERRED]
  docs/estado.md → src/lib/content/public-detail.ts
- `Pendientes de las olas siguientes` --references--> `getProgramMedia()`  [INFERRED]
  docs/estado.md → src/lib/media/program-media.ts
- `Pendientes de las olas siguientes` --references--> `getProgramMedia()`  [INFERRED]
  docs/estado.md → src/lib/media/program-media.ts
- `Backlog P3` --references--> `safeLinkUrl()`  [INFERRED]
  docs/estado.md → src/lib/media/validate.ts
- `3. No debe cambiar` --references--> `ProgramJson`  [INFERRED]
  docs/specs/009-cms-gestion-programas/spec.md → src/lib/content/export.ts

## Import Cycles
- 2-file cycle: `src/db/schema/catalog.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts`
- 3-file cycle: `src/db/schema.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts -> src/db/schema.ts`

## Communities (133 total, 16 thin omitted)

### Community 0 - "_common.py"
Cohesion: 0.16
Nodes (5): block(), load_config(), normalize(), ok(), read_event()

### Community 1 - "10. Tareas"
Cohesion: 0.14
Nodes (10): 1. Problema y objetivo, 4. Fuera de alcance, 6. Diseño, 7. Complejidad justificada, 9. UX, Fuentes (consultadas el 2026-12-05), Mapa de código, Prerrequisitos y decisiones del Board (aprobadas el 2026-12-05 · `gate_a83aaa1018d1`) (+2 more)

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
Cohesion: 0.15
Nodes (16): 1. Problema y objetivo, 2. Requisitos, 4. Fuera de alcance y dependencias, 6. Diseño, 7. Complejidad justificada, 8. Contrato HTTP / URL (sin endpoint JSON nuevo), 9. UX, Contrato de datos y parámetros de URL (+8 more)

### Community 13 - "ADR-001 · Stack del proyecto"
Cohesion: 0.33
Nodes (5): ADR-001 · Stack del proyecto, Alternativas descartadas, Consecuencias, Contexto, Decisión

### Community 14 - "devDependencies"
Cohesion: 0.14
Nodes (14): devDependencies, knip@^6, tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3, @types/react@^19, @types/react-dom@^19, typescript@^5, vitest@^5 (+6 more)

### Community 20 - "blocks.ts"
Cohesion: 0.10
Nodes (16): BAD, BLOCKS, bridge(), CONFLICT, Field, id(), isBlock(), parseBlockRows() (+8 more)

### Community 21 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib (+11 more)

### Community 22 - "redactDbErrors"
Cohesion: 0.40
Nodes (13): Server Actions · `src/app/admin/medios/actions.ts`, Almacenamiento R2, optimización y seguridad, Permisos, allowed(), can(), confirmVideoUploadAction(), createExternalVideoAction(), folderActor() (+5 more)

### Community 23 - "ci.yml"
Cohesion: 0.07
Nodes (29): runs-on, services, steps, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, TEST_DATABASE_URL, jobs (+21 more)

### Community 24 - "verifySession"
Cohesion: 0.06
Nodes (49): ADR-003 · Sesiones y hash de contraseñas del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-11-28), Impacto por agente, Motivo y trade-offs, API · Spec 001b · Sesiones, login y logout del CMS, Cambios (+41 more)

### Community 25 - "safeHttpsUrl"
Cohesion: 0.20
Nodes (15): 10. Tareas, HomeHeroBanner(), PromoCard(), PromoBannerStrip(), StripBanner, PopupBanner, PopupDialog(), PromoBanner (+7 more)

### Community 26 - "Estado del proyecto"
Cohesion: 0.12
Nodes (17): Estado del proyecto, Evidencia local del 5 de diciembre de 2026, Siguiente paso · Decisión del Board sobre la spec 002, Spec 001b · Corrección R7 integrada, Spec 001b · Ola 1 integrada, Spec 001b · Ola 2 integrada, Spec 001b · Ola 3 integrada, Spec 001b · Ola 4 integrada (+9 more)

### Community 27 - "retire-departures.test.ts"
Cohesion: 0.08
Nodes (19): adminCreate(), { db, url }, { db, url }, departure(), fixedClock, NODE_OPTIONS, NOW, retireDepartures() (+11 more)

### Community 28 - "backup.sh"
Cohesion: 0.50
Nodes (3): BACKUP_ARCHIVE, PGCONNECT_TIMEOUT, backup.sh script

### Community 30 - "departures.ts"
Cohesion: 0.10
Nodes (18): BAD, CONFLICT, countOrNull(), createDeparture(), DepartureInput, Editable, isCount(), isoDate() (+10 more)

### Community 31 - "catalogs.ts"
Cohesion: 0.08
Nodes (26): allowed(), upsertCatalogItemAction(), submit(), BaseItem, CatalogInput, CatalogKind, CatalogRow, code() (+18 more)

### Community 32 - "assets.ts"
Cohesion: 0.15
Nodes (30): 1. Prevención de reconfirmación: subida pendiente de un solo uso, 2. Cero conexiones ni bloqueos durante R2 y manejo de fallos/lentitud, 3. Presupuesto para implementación de Backend (sobre `675cc97`), 4. Pruebas que deben fallar hoy sobre `675cc97`, Borrado de medios y confirmación de vídeo, objectKey(), Asset, confirmVideoUpload() (+22 more)

### Community 33 - "delete.test.ts"
Cohesion: 0.19
Nodes (11): previewDelete(), NEW_LEAVES, Preview, preview(), PROGRAM_CASCADE, [program, departure, country, promotion], q(), ROLE_X_LEAF (+3 more)

### Community 34 - "programas/actions.ts"
Cohesion: 0.21
Nodes (26): InlineEdit(), cancel(), close(), submit(), validate(), actor(), administrador(), confirmDelete() (+18 more)

### Community 35 - "delete.ts"
Cohesion: 0.14
Nodes (22): batchCascade(), batchKey(), Cascade, cascade(), Confirmation, confirmDelete(), confirmDeleteDepartures(), CONFLICT (+14 more)

### Community 36 - "media/rules.ts"
Cohesion: 0.22
Nodes (12): Lecturas para Server Components (sin endpoint HTTP público adicional), BannerRuleInput, BannerSlot, byPosition(), FOLDER_PROFILES, isBannerActive(), isCountdownActive(), isMediaFolder() (+4 more)

### Community 37 - "drizzle-orm"
Cohesion: 0.24
Nodes (8): createTestSchema(), registerTestSchema(), ids, pg(), REVIEWED_AT, sessionOf, snapshot(), staff

### Community 38 - "programas/page.test.tsx"
Cohesion: 0.10
Nodes (28): 5. Inventario de reutilización, price, ProgramList(), ProgramsPage(), ProgramsView(), Props, states, ButtonProps (+20 more)

### Community 39 - "public-catalog.ts"
Cohesion: 0.08
Nodes (25): snapshot, useSnapshot(), byProgram(), DEPARTURE_COLUMNS, facetsOf(), filterCatalogSnapshot(), fold(), indexProgram() (+17 more)

### Community 40 - "programs.ts"
Cohesion: 0.07
Nodes (29): 10. Tareas, cloneProgramAction(), CHILD_META, ChildTable, CLONE_PARTS, cloneProgram(), DEPARTURE_META, isMtpeCode() (+21 more)

### Community 41 - "Spec 002 · Modelo de contenido y API"
Cohesion: 0.12
Nodes (15): 10. Tareas, 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 8. API (esbozo) (+7 more)

### Community 42 - "ADR-005 · Concurrencia optimista en el contenido del CMS"
Cohesion: 0.29
Nodes (6): ADR-005 · Concurrencia optimista en el contenido del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 43 - "blocks-7-9.test.tsx"
Cohesion: 0.28
Nodes (8): Control, edit(), elements(), general, related, tours, BlockEditing, saveEditor()

### Community 44 - "Endpoint: `GET /api/programas/[codigo]`"
Cohesion: 0.29
Nodes (6): API · Spec 002 · Programa publicado, Cambios, Ejemplo, Endpoint: `GET /api/programas/[codigo]`, Entrada, Errores

### Community 45 - "getProgramMedia"
Cohesion: 0.16
Nodes (18): Roadmap, Ruta corta, Specs, 11.1 Problema y alcance, 11.2 Diseño por pieza, 11.4 Requisitos y criterios UX del anexo, 11.5 Tareas, presupuesto M y orden de ejecución, 11.6 Riesgos y gotchas (+10 more)

### Community 46 - "[id]/page.tsx"
Cohesion: 0.21
Nodes (14): 5. Inventario de reutilización, EditorPage(), ProgramEditor(), Props, fold(), listDepartures(), listPromotions(), listCatalogItems() (+6 more)

### Community 47 - "batch.ts"
Cohesion: 0.19
Nodes (15): quotaHistory, bump(), CONFLICT, lock(), retireDepartures(), returned, reviewQuotas(), selected (+7 more)

### Community 48 - "UX · Gestión de programas y salidas"
Cohesion: 0.14
Nodes (13): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Editor (08–16, T16–T18) (+5 more)

### Community 49 - "board.ts"
Cohesion: 0.19
Nodes (20): 2. Requisitos, AutomationHistory(), date, headings, instant, timestamp, automationLog(), load() (+12 more)

### Community 50 - "API · Spec 009 · CMS: gestión de programas"
Cohesion: 0.15
Nodes (12): API · Spec 009 · CMS: gestión de programas, Entrada, Errores, Lecturas de servidor (RSC), Respuesta correcta, Server action: `assignPromotionAction(targets, promotionId)`, Server action: `previewDeleteDeparturesAction(targets)`, Server action `searchProgramsAction(query: string): Promise<ProgramSearchResult[]>` (+4 more)

### Community 51 - "_editor/editor.tsx"
Cohesion: 0.09
Nodes (31): Block8(), RelatedData, Content, ContentBlock(), DraftGroup, Drafts, Editor(), errors (+23 more)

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
Cohesion: 0.06
Nodes (32): 1. Objetivo y flujo, 1. Objetivo y flujo, 2. Componentes y tokens, 2. Componentes y tokens, 3. Responsive, 3. Responsive, 4. Estados y casos extremos, 4. Estados y casos extremos (+24 more)

### Community 56 - "validate.ts"
Cohesion: 0.14
Nodes (20): ascii(), BLOCKED_V4, ebmlDocType(), ftypBrand(), GLOBAL_V6, ImageMime, ipv6Groups(), isMp4() (+12 more)

### Community 57 - "retire-departures.ts"
Cohesion: 0.15
Nodes (12): ADR-0004, Entity, errorCode(), LOCK_KEY, main(), retire(), ADR-0005, Tx (+4 more)

### Community 58 - "admin/page.test.tsx"
Cohesion: 0.10
Nodes (25): BoardControls(), BoardRetry(), BoardTabs(), labels, monthLabel, tabs, DepartureList(), AdminPage() (+17 more)

### Community 59 - "package.json"
Cohesion: 0.20
Nodes (9): jscpd@^5, @types/node@^24, engines, node, name, private, version, jscpd (+1 more)

### Community 60 - "schema.test.ts"
Cohesion: 0.09
Nodes (19): banners, bannerSlot, blogPosts, blogSyncRuns, contentState, mediaAssetId(), mediaAssets, mediaFolder (+11 more)

### Community 61 - "automatizaciones/page.test.tsx"
Cohesion: 0.24
Nodes (9): AutomationsPage(), departure, earlierQuota, earlierRetirement, html(), Log, newestQuota, newestRetirement (+1 more)

### Community 62 - "next"
Cohesion: 0.06
Nodes (32): nextConfig, r2PublicBaseUrl, next, AdminLayout(), metadata, SessionShell(), login(), errorMessages (+24 more)

### Community 63 - "blog.test.ts"
Cohesion: 0.19
Nodes (8): auto, db(), fetchMock, fixture, requestMock, Route, rows(), runs()

### Community 64 - "blog-html.ts"
Cohesion: 0.14
Nodes (23): ADR-0006, clean(), decodeEntities(), divContent(), Draft, elementText(), extractMegaBlogPosts(), finish() (+15 more)

### Community 65 - "storage.ts"
Cohesion: 0.20
Nodes (15): Módulos, @aws-sdk/client-s3, assertKey(), connection(), createVideoUploadUrl(), deleteMediaObject(), putMediaObject(), required() (+7 more)

### Community 66 - "block-5.tsx"
Cohesion: 0.32
Nodes (9): Block5(), moveDay(), PasteDialog(), validDay(), InvalidLine, lines(), parseTable(), PastedDay (+1 more)

### Community 68 - "overrides"
Cohesion: 0.67
Nodes (3): esbuild, overrides, @esbuild-kit/core-utils

### Community 69 - "UX · Medios y promoción"
Cohesion: 0.13
Nodes (17): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Decisiones del Board aprobadas (2026-12-05, `gate_a83aaa1018d1`) (+9 more)

### Community 70 - "formatMtpe"
Cohesion: 0.15
Nodes (21): DuplicateDeparture(), Program, control, errors, Field, modal, reasons, secondary (+13 more)

### Community 71 - "banners.ts"
Cohesion: 0.13
Nodes (25): ADR-0005, BannerInput, bump(), CONFLICT, createBanner(), current(), instant(), isBannerSlot() (+17 more)

### Community 72 - "format.ts"
Cohesion: 0.08
Nodes (32): 10. Tareas, 6. Diseño, Módulos, Permisos, Prerrequisitos (decisiones del Board aprobadas el 2026-12-05 · `task_059881548a11`, `gate_b1930816f89a`), Tests, Módulos, countLabel() (+24 more)

### Community 73 - "programs.test.ts"
Cohesion: 0.22
Nodes (6): allPrograms(), created(), db(), ids, PERU, session

### Community 74 - "blocks-4-6.test.tsx"
Cohesion: 0.22
Nodes (7): reviewItinerary(), editorForm(), FormProps, hotels, itinerary, rates, refresh

### Community 75 - "export.test.ts"
Cohesion: 0.40
Nodes (3): ProgramRows, clock, rows

### Community 76 - "requireRole"
Cohesion: 0.15
Nodes (21): Server Action · `src/app/admin/mega-blog/actions.ts`, 11.3 Caché (`"use cache"` y tags existentes), syncMegaBlogAction(), actor(), assignPromotion(), FORBIDDEN, upsertPromotion(), ForbiddenError (+13 more)

### Community 77 - "assets.test.ts"
Cohesion: 0.25
Nodes (6): confirmVideo(), count(), MP4_OK, S3, video(), whoami

### Community 78 - "catalog.ts"
Cohesion: 0.12
Nodes (17): Spec 002 · Ajustes P2 integrados, Datos (migración `drizzle/0005_*`, aditiva), Datos (migración `drizzle/0003_*`, aditiva), audit(), contentState, listItemKind, money(), pricedLines() (+9 more)

### Community 79 - "ProgramJson"
Cohesion: 0.15
Nodes (22): 5. Inventario de reutilización, 3. No debe cambiar, 5. Inventario de reutilización, ProgramCard(), ProgramCardImage, ProgramCardProps, departure, program (+14 more)

### Community 80 - "react"
Cohesion: 0.11
Nodes (24): react, react-dom, vitest, DetailFocus(), heading(), mount(), ProgramError(), ProgramNotFound() (+16 more)

### Community 81 - "formatMtpe"
Cohesion: 0.25
Nodes (12): Módulos (servidor, `src/lib/content`, solo servidor salvo `paste.ts` y `completeness`), QuickAdd(), searchProgramsAction(), Block9(), Program, date, Departures(), formatDate() (+4 more)

### Community 82 - "dependencies"
Cohesion: 0.20
Nodes (10): dependencies, @aws-sdk/client-s3@3.1185.0, @aws-sdk/s3-request-presigner@3.1185.0, drizzle-orm@0.45.4, next@16.4.6, pg@8.23.1, react@19.3.0, react-dom@19.3.0 (+2 more)

### Community 83 - "session.ts"
Cohesion: 0.11
Nodes (27): FORBIDDEN, catalogs, instant, can(), cappedBody(), fail(), field(), POST() (+19 more)

### Community 84 - "public-detail.ts"
Cohesion: 0.11
Nodes (40): 3. No debe cambiar, 10. Tareas, 1. Problema y objetivo, 2. Requisitos, 3. No debe cambiar, 4. Fuera de alcance y dependencias, 6. Diseño, 7. Complejidad justificada (+32 more)

### Community 85 - "promotions.ts"
Cohesion: 0.20
Nodes (7): conn(), lookup, people, promotion(), SUMMER, trip(), trips

### Community 86 - "batch.test.ts"
Cohesion: 0.15
Nodes (12): QUICK_ADD_REASON, all(), COMMON, Created, pg(), Preview, quotaLog(), ROLES (+4 more)

### Community 87 - "visualResource"
Cohesion: 0.09
Nodes (31): 1. Problema y objetivo, 2. Requisitos, 3. No debe cambiar, 4. Fuera de alcance, 7. Complejidad justificada, 8. Contrato de componente (sin endpoints nuevos), 9. UX, Fuentes (consultadas el 2026-12-05) (+23 more)

### Community 88 - "Server action: `createDeparturesAction(mtpeCode, dates, data, publish)`"
Cohesion: 0.15
Nodes (14): Ejemplo, Ejemplo, Entrada, Entrada, Errores, Errores, Respuesta correcta, Respuesta correcta (+6 more)

### Community 89 - "export.ts"
Cohesion: 0.12
Nodes (22): itineraryDays, optionalTours, programListItems, programRates, supplements, airlines, categories, countries (+14 more)

### Community 90 - "banners/actions.ts"
Cohesion: 0.18
Nodes (21): API · Spec 005 · Medios, banners y Mega Blog, Eliminación en dos pasos · `src/lib/content/delete.ts`, Endpoint: `POST /api/admin/medios/imagen`, Entrada (`multipart/form-data`), Errores, Respuesta correcta (`201`), Server Actions · `src/app/admin/banners/actions.ts`, 2. Requisitos (+13 more)

### Community 91 - "login/actions.ts"
Cohesion: 0.15
Nodes (17): 6. Diseño, AdminCreateError, causeCode(), Code, createAdmin(), LOCK_KEY, main(), authenticate() (+9 more)

### Community 92 - "blocks.test.ts"
Cohesion: 0.20
Nodes (9): Block, blockAction(), BLOCKS, CASES, pg(), ref, sessionOf, staff (+1 more)

### Community 93 - "salidas/actions.ts"
Cohesion: 0.29
Nodes (18): Cambios, 8. API (esbozo · Server Actions, nada público nuevo), BatchDialog(), reload(), submit(), admitted(), allowed(), assignPromotionAction() (+10 more)

### Community 94 - "Specs 003 y 004 · Parte 2 · Ola 3 integrada en Windows"
Cohesion: 0.50
Nodes (4): Decisiones del Board, Evidencia local del 6 de diciembre de 2026, QA pendiente, Specs 003 y 004 · Parte 2 · Ola 3 integrada en Windows

### Community 95 - "serializeProgram"
Cohesion: 0.24
Nodes (18): Respuesta correcta (`200`), 2. Requisitos, Módulos, 10. Tareas, 5. Inventario de reutilización, Contrato de datos, listPrograms(), plain() (+10 more)

### Community 96 - "optimize.ts"
Cohesion: 0.25
Nodes (4): sharp@0.35.6, sharp, OptimizedImage, MediaFolder

### Community 97 - "departures.test.ts"
Cohesion: 0.28
Nodes (6): db(), history(), MARCH, rows(), users_, validate

### Community 98 - "safeHttpsUrl"
Cohesion: 0.42
Nodes (6): VisualResource(), VisualResourceProps, EmbedProvider, embedProvider(), providers, VisualResource

### Community 99 - "Specs 003 y 004 · Parte 1 · Ola 2 integrada en Windows"
Cohesion: 0.67
Nodes (3): Ajustes de revisión, Evidencia local del 5 de diciembre de 2026, Specs 003 y 004 · Parte 1 · Ola 2 integrada en Windows

### Community 100 - "getPublicActiveBanners"
Cohesion: 0.43
Nodes (8): Cambios, 1. Portada `/` (`src/app/page.tsx`), getActiveBanners(), getPublicActiveBanners(), getMegaBlogPosts(), getPublicMegaBlogPosts(), httpsBase(), publicMediaUrl()

### Community 101 - "getDb"
Cohesion: 0.14
Nodes (16): drizzle-orm, attempt(), failedAttempts(), form(), jar, LOGIN_FAILED, revokeAllSessionsAsAdmin(), sessionCount() (+8 more)

### Community 102 - "ADR-006 · Dependencias para optimización y subida de medios"
Cohesion: 0.29
Nodes (6): ADR-006 · Dependencias para optimización y subida de medios, Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-05), Impacto por agente, Motivo y trade-offs

### Community 104 - "Spec 009 · CMS: gestión de programas"
Cohesion: 0.15
Nodes (12): 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 6. Diseño, 7. Complejidad justificada, 9. UX, Fuentes (consultadas el 2026-12-02), Mapa de código (+4 more)

### Community 105 - "Spec 009 · Ola 5 · T19 integrada en Windows"
Cohesion: 0.67
Nodes (3): Ajustes de revisión de T19, Evidencia local del 5 de diciembre de 2026, Spec 009 · Ola 5 · T19 integrada en Windows

### Community 106 - "app/page.test.tsx"
Cohesion: 0.25
Nodes (6): activeBanners, cardImage, filters, heroBanner, posts, render()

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

### Community 115 - "app/page.tsx"
Cohesion: 0.14
Nodes (26): Módulos, CatalogLoading(), CatalogPage(), HomePage(), HomePageProps, metadata, CatalogFilters(), follow() (+18 more)

### Community 116 - "Spec 005 · Ola 2 integrada en Windows"
Cohesion: 0.50
Nodes (4): Ajustes P2 y backlog, Evidencia local del 6 de diciembre de 2026, Pendientes de las olas siguientes, Spec 005 · Ola 2 integrada en Windows

### Community 117 - "Spec 005 · Ola 4 integrada en Windows"
Cohesion: 0.29
Nodes (7): Backlog P3, Corrección del P1 de R2_ENDPOINT, Decisión del Board, Evidencia de T13 en `develop` del 7 de diciembre de 2026, Evidencia local del 6 de diciembre de 2026, Pendientes para cerrar la spec 005, Spec 005 · Ola 4 integrada en Windows

### Community 118 - "eslint"
Cohesion: 0.40
Nodes (4): eslint@^9, eslint-config-next@16.4.6, eslint, eslint-config-next

### Community 119 - "programId"
Cohesion: 0.29
Nodes (8): Ejemplo, Entrada, Errores, Respuesta correcta, Server action: `saveBlockAction(programId, version, block, rows)`, programId(), day(), departure()

### Community 120 - "schema.test.ts"
Cohesion: 0.06
Nodes (17): sessions, AUDIT_COLUMNS, CATALOG_COLUMNS, ColumnRow, columnTypes(), enumValues(), EXTERNAL_VIDEO, insertUser() (+9 more)

### Community 121 - "board.test.ts"
Cohesion: 0.20
Nodes (7): TABS, conn(), EXPECTED, FIXTURE, ids, NOW, program

### Community 122 - "Specs 003 y 004 · Parte 1 integrada en Windows"
Cohesion: 0.67
Nodes (3): Ajustes de revisión de 004 T5, Evidencia local del 5 de diciembre de 2026, Specs 003 y 004 · Parte 1 integrada en Windows

### Community 124 - "block-4.tsx"
Cohesion: 0.16
Nodes (17): Block4(), groups, IncludesData, ListKind, Mode, modes, Preview(), ResourceEditor() (+9 more)

### Community 127 - "Server action: `deleteDeparturesAction(targets, confirmation)`"
Cohesion: 0.40
Nodes (5): Ejemplo, Entrada, Errores, Respuesta correcta, Server action: `deleteDeparturesAction(targets, confirmation)`

### Community 129 - "Spec 005 · Ola 3 integrada en Windows"
Cohesion: 0.40
Nodes (5): Ajustes P2 y backlog, Decisiones del Board, Evidencia local del 6 de diciembre de 2026, Pendientes de las olas siguientes, Spec 005 · Ola 3 integrada en Windows

### Community 134 - "parsePublicProgramCode"
Cohesion: 0.36
Nodes (5): HEAD(), probe(), head(), snapshot, parsePublicProgramCode()

## Knowledge Gaps
- **20 isolated node(s):** `LC_ALL`, `ADR-0005`, `BACKUP_ARCHIVE`, `PGCONNECT_TIMEOUT`, `ADR-0005` (+15 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 889 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **16 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `getDb()` connect `getDb` to `sync-mega-blog.ts`, `blocks.ts`, `departures.ts`, `catalogs.ts`, `assets.ts`, `delete.test.ts`, `delete.ts`, `drizzle-orm`, `programas/page.test.tsx`, `public-catalog.ts`, `programs.ts`, `getProgramMedia`, `[id]/page.tsx`, `batch.ts`, `board.ts`, `retire-departures.ts`, `admin/page.test.tsx`, `blog.test.ts`, `UX · Medios y promoción`, `banners.ts`, `programs.test.ts`, `requireRole`, `assets.test.ts`, `session.ts`, `public-detail.ts`, `promotions.ts`, `batch.test.ts`, `Server action: `createDeparturesAction(mtpeCode, dates, data, publish)``, `export.ts`, `login/actions.ts`, `blocks.test.ts`, `serializeProgram`, `departures.test.ts`, `getPublicActiveBanners`, `blog.ts`, `schema.test.ts`, `board.test.ts`?**
  _High betweenness centrality (0.104) - this node is a cross-community bridge._
- **What connects `LC_ALL`, `ADR-0005`, `BACKUP_ARCHIVE` to the rest of the system?**
  _20 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `10. Tareas` be split into smaller, more focused modules?**
  _Cohesion score 0.14285714285714285 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `react` to `parsePublicProgramCode`, `devDependencies`, `verifySession`, `safeHttpsUrl`, `retire-departures.test.ts`, `catalogs.ts`, `delete.test.ts`, `media/rules.ts`, `drizzle-orm`, `programas/page.test.tsx`, `public-catalog.ts`, `blocks-7-9.test.tsx`, `[id]/page.tsx`, `board.ts`, `_editor/editor.tsx`, `validate.ts`, `admin/page.test.tsx`, `package.json`, `automatizaciones/page.test.tsx`, `next`, `blog.test.ts`, `blog-html.ts`, `storage.ts`, `block-5.tsx`, `banners.ts`, `format.ts`, `programs.test.ts`, `blocks-4-6.test.tsx`, `export.test.ts`, `requireRole`, `assets.test.ts`, `ProgramJson`, `formatMtpe`, `session.ts`, `promotions.ts`, `batch.test.ts`, `banners/actions.ts`, `login/actions.ts`, `blocks.test.ts`, `serializeProgram`, `optimize.ts`, `departures.test.ts`, `safeHttpsUrl`, `getDb`, `app/page.test.tsx`, `app/page.tsx`, `schema.test.ts`, `board.test.ts`?**
  _High betweenness centrality (0.084) - this node is a cross-community bridge._
- **Should `Megatravel web` be split into smaller, more focused modules?**
  _Cohesion score 0.044444444444444446 - nodes in this community are weakly interconnected._
- **Why does `Estado del proyecto` connect `Estado del proyecto` to `10. Tareas`, `Spec 005 · Ajustes P2 integrados`, `Spec 005 · Ola 3 integrada en Windows`, `catalog.ts`, `Specs 003 y 004 · Parte 2 · Ola 3 integrada en Windows`, `Specs 003 y 004 · Parte 1 · Ola 2 integrada en Windows`, `Spec 009 · Ola 5 · Fix QA-O4-01 integrado en Windows`, `Spec 009 · Ola 5 · T19 integrada en Windows`, `Ajustes P2 integrados en Windows`, `Specs 003 y 004 · Parte 2 · Ola 1 integrada en Windows`, `Spec 005 · Ola 1 integrada en Windows`, `Specs 003 y 004 · Parte 2 · Ola 2 integrada en Windows`, `Spec 009 · Ola 4 integrada en Windows`, `Spec 009 · Ola 5 · T17 y T18 integradas en Windows`, `Spec 005 · Ola 2 integrada en Windows`, `Spec 005 · Ola 4 integrada en Windows`, `Specs 003 y 004 · Parte 1 integrada en Windows`, `Spec 009 · Ola 2 integrada en Windows`, `Spec 009 · Ola 3 integrada en Windows`, `Spec 009 · Ajustes P2 de la Ola 3 integrados en Windows`?**
  _High betweenness centrality (0.073) - this node is a cross-community bridge._
- **Should `Funcionales` be split into smaller, more focused modules?**
  _Cohesion score 0.08695652173913043 - nodes in this community are weakly interconnected._