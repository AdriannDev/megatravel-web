# Graph Report - s013-t3a  (2026-12-07)

## Corpus Check
- 256 files · ~267,306 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: (none) 7, .toml 1, .example 1)

## Summary
- 2133 nodes · 5485 edges · 140 communities (121 shown, 19 thin omitted)
- Extraction: 88% EXTRACTED · 12% INFERRED · 0% AMBIGUOUS · INFERRED: 678 edges (avg confidence: 0.94)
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
- getPublishedProgramJson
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
- catalogs.ts
- assets.ts
- delete.test.ts
- programas/actions.ts
- delete.ts
- public-catalog.ts
- next
- loadPublishedCatalogSnapshot
- app/page.tsx
- programs.ts
- Spec 002 · Modelo de contenido y API
- ADR-005 · Concurrencia optimista en el contenido del CMS
- blocks-7-9.test.tsx
- Endpoint: `GET /api/programas/[codigo]`
- Spec 005 · Medios y promoción
- [codigo]/page.tsx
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
- UX · Medios y promoción
- automatizaciones/page.test.tsx
- validateSessionToken
- loadPublishedCatalogSnapshot
- blog-html.ts
- storage.ts
- block-5.tsx
- media/rules.ts
- admin-create.ts
- schema.ts
- formatMtpe
- imagen/route.ts
- format.ts
- [id]/page.tsx
- blocks-4-6.test.tsx
- export.test.ts
- promotions.ts
- assets.test.ts
- admin/page.tsx
- ProgramCard
- react
- programas/page.test.tsx
- dependencies
- session.ts
- public-detail.ts
- programs.test.ts
- batch.test.ts
- visualResource
- catalogos.test.tsx
- export.ts
- 6. Diseño
- sync-mega-blog.ts
- medios/actions.ts
- salidas/actions.ts
- Specs 003 y 004 · Parte 2 · Ola 3 integrada en Windows
- Server action: `createDeparturesAction(mtpeCode, dates, data, publish)`
- Spec 009 · Ajustes P2 de la Ola 3 integrados en Windows
- blog.test.ts
- visualResource
- Specs 003 y 004 · Parte 1 · Ola 2 integrada en Windows
- program-media.ts
- getDb
- controles.tsx
- Spec 009 · Ola 5 · Fix QA-O4-01 integrado en Windows
- Spec 009 · CMS: gestión de programas
- Spec 009 · Ola 5 · T19 integrada en Windows
- confirmDelete
- blog.ts
- backup-media.sh
- Ajustes P2 integrados en Windows
- Specs 003 y 004 · Parte 2 · Ola 1 integrada en Windows
- Spec 005 · Ola 1 integrada en Windows
- Specs 003 y 004 · Parte 2 · Ola 2 integrada en Windows
- Spec 009 · Ola 4 integrada en Windows
- Spec 009 · Ola 5 · T17 y T18 integradas en Windows
- parsePublicProgramCode
- Spec 005 · Ola 2 integrada en Windows
- catalogs.test.ts
- eslint
- Spec 013 · Rediseño de la home pública y adaptación del CMS
- schema.test.ts
- optimize.test.ts
- Specs 003 y 004 · Parte 1 integrada en Windows
- Spec 009 · Ola 2 integrada en Windows
- block-4.tsx
- Spec 009 · Ola 3 integrada en Windows
- UX · Rediseño de la home pública (`/`) y adaptación del CMS
- Server action: `deleteDeparturesAction(targets, confirmation)`
- Spec 005 · Ola 3 integrada en Windows
- Spec 005 · Ajustes P2 integrados
- Parte 2 · Catálogo público
- UX · Detalle del programa
- Parte 2 · Ruta pública del detalle
- _catalogos/editor.tsx
- ADR-003 · Sesiones y hash de contraseñas del CMS
- Specs 003 y 004 · Parte 1 · Ola 1 integrada en Windows
- programId
- overrides

## God Nodes (most connected - your core abstractions)
1. `getDb()` - 127 edges
2. `vitest` - 72 edges
3. `react` - 62 edges
4. `next` - 58 edges
5. `drizzle-orm` - 52 edges
6. `redactDbErrors()` - 48 edges
7. `ProgramJson` - 43 edges
8. `invalidateOnSuccess()` - 42 edges
9. `requireRole()` - 39 edges
10. `isId()` - 38 edges

## Surprising Connections (you probably didn't know these)
- `Server action: `assignPromotionAction(targets, promotionId)`` --references--> `assignPromotion()`  [INFERRED]
  docs/specs/009-cms-gestion-programas/api.md → src/lib/content/promotions.ts
- `Evidencia local del 6 de diciembre de 2026` --references--> `getPublishedProgramDetail()`  [INFERRED]
  docs/estado.md → src/lib/content/public-detail.ts
- `Pendientes de las olas siguientes` --references--> `getProgramMedia()`  [INFERRED]
  docs/estado.md → src/lib/media/program-media.ts
- `Pendientes de las olas siguientes` --references--> `getProgramMedia()`  [INFERRED]
  docs/estado.md → src/lib/media/program-media.ts
- `5. Interacciones y validaciones` --references--> `Tab`  [INFERRED]
  docs/specs/013-web-home-rediseno/ux.md → src/lib/content/board.ts

## Import Cycles
- 2-file cycle: `src/db/schema/catalog.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts`
- 3-file cycle: `src/db/schema.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts -> src/db/schema.ts`

## Communities (140 total, 19 thin omitted)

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

### Community 10 - "getPublishedProgramJson"
Cohesion: 0.15
Nodes (13): 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance y dependencias, 7. Complejidad justificada, 8. Contrato HTTP / URL (sin endpoint JSON nuevo), 9. UX, Fuentes (consultadas el 2026-12-05), Parte 2 · Página pública de listado, buscador y filtros (+5 more)

### Community 13 - "ADR-001 · Stack del proyecto"
Cohesion: 0.33
Nodes (5): ADR-001 · Stack del proyecto, Alternativas descartadas, Consecuencias, Contexto, Decisión

### Community 14 - "devDependencies"
Cohesion: 0.13
Nodes (14): devDependencies, drizzle-kit@0.31.11, jscpd@^5, knip@^6, @types/node@^24, @types/react@^19, typescript@^5, vitest@^5 (+6 more)

### Community 20 - "blocks.ts"
Cohesion: 0.07
Nodes (27): 10. Tareas, saveBlockAction(), BAD, Block, blockAction(), BLOCKS, bridge(), CONFLICT (+19 more)

### Community 21 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib (+11 more)

### Community 22 - "banners.ts"
Cohesion: 0.05
Nodes (63): Backlog P3, Corrección del P1 de R2_ENDPOINT, Decisión del Board, Evidencia de T13 en `develop` del 7 de diciembre de 2026, Evidencia local del 6 de diciembre de 2026, Pendientes para cerrar la spec 005, Spec 005 · Ola 4 integrada en Windows, Server Actions · `src/app/admin/banners/actions.ts` (+55 more)

### Community 23 - "ci.yml"
Cohesion: 0.07
Nodes (29): runs-on, services, steps, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, TEST_DATABASE_URL, jobs (+21 more)

### Community 24 - "verifySession"
Cohesion: 0.12
Nodes (19): API · Spec 001b · Sesiones, login y logout del CMS, Cambios, DAL (solo servidor): `src/lib/auth/dal.ts`, Errores y mensajes exactos, Server Action: `login(prevState, formData)`, Server Action: `logout()`, 10. Tareas, 1. Problema y objetivo (+11 more)

### Community 25 - "home-hero-banner.tsx"
Cohesion: 0.19
Nodes (15): 10. Tareas, 10. Tareas, HomeHeroBanner(), PromoCard(), PromoBannerStrip(), StripBanner, PopupBanner, PopupDialog() (+7 more)

### Community 26 - "Estado del proyecto"
Cohesion: 0.13
Nodes (15): Estado del proyecto, Siguiente paso · Decisión del Board sobre la spec 002, Spec 001b · Corrección R7 integrada, Spec 001b · Ola 1 integrada, Spec 001b · Ola 2 integrada, Spec 001b · Ola 3 integrada, Spec 001b · Ola 4 integrada, Spec 002 · Corrección A-01 integrada (+7 more)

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
Cohesion: 0.11
Nodes (18): Lecturas de servidor (RSC), upsertCatalogItemAction(), saveCatalog(), BaseItem, CatalogInput, CatalogRow, color(), COLUMNS (+10 more)

### Community 32 - "assets.ts"
Cohesion: 0.16
Nodes (26): 1. Prevención de reconfirmación: subida pendiente de un solo uso, 2. Cero conexiones ni bloqueos durante R2 y manejo de fallos/lentitud, 3. Presupuesto para implementación de Backend (sobre `675cc97`), 4. Pruebas que deben fallar hoy sobre `675cc97`, Borrado de medios y confirmación de vídeo, objectKey(), Asset, confirmVideoUpload() (+18 more)

### Community 33 - "delete.test.ts"
Cohesion: 0.17
Nodes (11): NEW_LEAVES, Preview, preview(), PROGRAM_CASCADE, [program, departure, country, promotion], q(), ROLE_X_LEAF, sizes() (+3 more)

### Community 34 - "programas/actions.ts"
Cohesion: 0.21
Nodes (25): 3. Server Actions CMS · Programas (`src/app/admin/programas/actions.ts`), Campos añadidos a `createProgram` y `updateProgram` (`parseProgramInput`), InlineEdit(), cancel(), close(), submit(), validate(), actor() (+17 more)

### Community 35 - "delete.ts"
Cohesion: 0.15
Nodes (22): Eliminación segura en dos pasos (`src/app/admin/programas/actions.ts`, `src/lib/content/delete.ts`, 002 R8 / RF-58), batchCascade(), batchKey(), Cascade, cascade(), confirmDelete(), confirmDeleteDepartures(), CONFLICT (+14 more)

### Community 36 - "public-catalog.ts"
Cohesion: 0.11
Nodes (16): clock(), now(), ProgramSearchResult, NOW, DEPARTURE_COLUMNS, PROGRAM_COLUMNS, PROMOTION_COLUMNS, SORT_KEYS (+8 more)

### Community 37 - "next"
Cohesion: 0.13
Nodes (9): nextConfig, r2PublicBaseUrl, next, inter, metadata, MegaBlogPost, MegaBlogSection(), posts (+1 more)

### Community 38 - "loadPublishedCatalogSnapshot"
Cohesion: 0.22
Nodes (23): 4. Fuera de alcance y dependencias, API · Spec 005 · Medios, banners y Mega Blog, Cambios, Eliminación en dos pasos · `src/lib/content/delete.ts`, Lecturas para Server Components (sin endpoint HTTP público adicional), Server Action · `src/app/admin/mega-blog/actions.ts`, 11.3 Caché (`"use cache"` y tags existentes), 1. Portada `/` (`src/app/page.tsx`) (+15 more)

### Community 39 - "app/page.tsx"
Cohesion: 0.07
Nodes (50): 2. Requisitos, 6. Diseño, Contrato de datos y parámetros de URL, Mapa de código, Módulos, Permisos, Prerrequisitos y decisiones abiertas para el Board, Refresco de contenido publicado (RNF-07) y rendimiento (RNF-08) (+42 more)

### Community 40 - "programs.ts"
Cohesion: 0.07
Nodes (26): CHILD_META, ChildTable, CLONE_PARTS, cloneProgram(), DEPARTURE_META, isMtpeCode(), omit(), PROGRAM_META (+18 more)

### Community 41 - "Spec 002 · Modelo de contenido y API"
Cohesion: 0.12
Nodes (15): 10. Tareas, 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 8. API (esbozo) (+7 more)

### Community 42 - "ADR-005 · Concurrencia optimista en el contenido del CMS"
Cohesion: 0.29
Nodes (6): ADR-005 · Concurrencia optimista en el contenido del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 43 - "blocks-7-9.test.tsx"
Cohesion: 0.15
Nodes (17): searchProgramsAction(), blockInput, requiredText, DraftTour, Tour, ToursData, Block9(), Program (+9 more)

### Community 44 - "Endpoint: `GET /api/programas/[codigo]`"
Cohesion: 0.29
Nodes (6): API · Spec 002 · Programa publicado, Cambios, Ejemplo, Endpoint: `GET /api/programas/[codigo]`, Entrada, Errores

### Community 45 - "Spec 005 · Medios y promoción"
Cohesion: 0.18
Nodes (11): 1. Problema y objetivo, 4. Fuera de alcance, 6. Diseño, 7. Complejidad justificada, 9. UX, Datos (migración `drizzle/0005_*`, aditiva), Fuentes (consultadas el 2026-12-05), Mapa de código (+3 more)

### Community 46 - "[codigo]/page.tsx"
Cohesion: 0.18
Nodes (12): DetailFocus(), heading(), mount(), metadata, ProgramPage(), Props, PublishedProgram(), html() (+4 more)

### Community 47 - "batch.ts"
Cohesion: 0.21
Nodes (14): quotaHistory, bump(), CONFLICT, lock(), retireDepartures(), returned, reviewQuotas(), selected (+6 more)

### Community 48 - "UX · Gestión de programas y salidas"
Cohesion: 0.14
Nodes (13): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Editor (08–16, T16–T18) (+5 more)

### Community 49 - "board.ts"
Cohesion: 0.24
Nodes (19): Respuesta correcta (`200`), 2. Requisitos, Módulos, 10. Tareas, 5. Inventario de reutilización, Contrato de datos, serializeProgram(), Clock (+11 more)

### Community 50 - "API · Spec 009 · CMS: gestión de programas"
Cohesion: 0.14
Nodes (13): API · Spec 009 · CMS: gestión de programas, Ejemplo, Entrada, Entrada, Errores, Respuesta correcta, Respuesta correcta, Server action: `assignPromotionAction(targets, promotionId)` (+5 more)

### Community 51 - "_editor/editor.tsx"
Cohesion: 0.10
Nodes (28): Content, DraftGroup, Drafts, Editor(), errors, GeneralGroup, Group, groups (+20 more)

### Community 52 - "scripts"
Cohesion: 0.13
Nodes (15): scripts, admin:create, build, check, db:generate, db:migrate, dev, dup (+7 more)

### Community 53 - "block-6.tsx"
Cohesion: 0.16
Nodes (14): PasteRows, Block6(), Hotel, hotelFields, Price, priceAmount(), priceFields, PricesData (+6 more)

### Community 54 - "ADR-004 · Proceso diario de retirada (cron en Railway)"
Cohesion: 0.29
Nodes (6): ADR-004 · Proceso diario de retirada (cron en Railway), Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 55 - "UX · Card del programa"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, UX · Card del programa

### Community 56 - "validate.ts"
Cohesion: 0.15
Nodes (20): ascii(), BLOCKED_V4, ebmlDocType(), ftypBrand(), GLOBAL_V6, ImageMime, ipv6Groups(), isMp4() (+12 more)

### Community 57 - "retire-departures.ts"
Cohesion: 0.15
Nodes (12): ADR-0004, Entity, errorCode(), LOCK_KEY, main(), retire(), ADR-0005, Tx (+4 more)

### Community 58 - "admin/page.test.tsx"
Cohesion: 0.18
Nodes (11): component(), confirmation, counts, editor(), elements(), Event, html(), page() (+3 more)

### Community 59 - "package.json"
Cohesion: 0.17
Nodes (11): tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3, @types/react-dom@^19, engines, node, name, private, version (+3 more)

### Community 60 - "UX · Medios y promoción"
Cohesion: 0.22
Nodes (10): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Decisiones del Board aprobadas (2026-12-05, `gate_a83aaa1018d1`) (+2 more)

### Community 61 - "automatizaciones/page.test.tsx"
Cohesion: 0.11
Nodes (29): Spec 013 · Ola 1 integrada, AutomationHistory(), AutomationsPage(), date, headings, instant, departure, earlierQuota (+21 more)

### Community 62 - "validateSessionToken"
Cohesion: 0.07
Nodes (32): Endpoint: `POST /api/admin/medios/imagen`, Entrada (`multipart/form-data`), Errores, Respuesta correcta (`201`), AdminLayout(), metadata, SessionShell(), login() (+24 more)

### Community 63 - "loadPublishedCatalogSnapshot"
Cohesion: 0.16
Nodes (17): 10. Tareas, 1. Problema y objetivo, 3. No debe cambiar, 6. Diseño, 7. Complejidad justificada, 8. Contrato de ruta (sin endpoint JSON nuevo), 9. UX, Contrato de datos (+9 more)

### Community 64 - "blog-html.ts"
Cohesion: 0.09
Nodes (33): ADR-0006, ADR-006 · Dependencias para optimización y subida de medios, Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-05), Impacto por agente, Motivo y trade-offs, 2. Requisitos (+25 more)

### Community 65 - "storage.ts"
Cohesion: 0.18
Nodes (16): Módulos, assertKey(), boundedR2(), connection(), createVideoUploadUrl(), deleteMediaObject(), httpsBase(), putMediaObject() (+8 more)

### Community 66 - "block-5.tsx"
Cohesion: 0.32
Nodes (9): Block5(), moveDay(), PasteDialog(), validDay(), InvalidLine, lines(), parseTable(), PastedDay (+1 more)

### Community 67 - "media/rules.ts"
Cohesion: 0.19
Nodes (13): OptimizedImage, BannerRuleInput, BannerSlot, byPosition(), FOLDER_PROFILES, isBannerActive(), isCountdownActive(), isMediaFolder() (+5 more)

### Community 68 - "admin-create.ts"
Cohesion: 0.20
Nodes (14): 6. Diseño, authenticate(), COOKIE, LoginState, LOGIN_PATH, b64(), derive(), hashPassword() (+6 more)

### Community 69 - "schema.ts"
Cohesion: 0.11
Nodes (16): AdminCreateError, causeCode(), Code, createAdmin(), LOCK_KEY, main(), sessions, ADR-0003 (+8 more)

### Community 70 - "formatMtpe"
Cohesion: 0.15
Nodes (21): DuplicateDeparture(), Program, control, errors, Field, modal, reasons, secondary (+13 more)

### Community 71 - "imagen/route.ts"
Cohesion: 0.23
Nodes (11): can(), cappedBody(), fail(), field(), POST(), as(), cookie, post() (+3 more)

### Community 72 - "format.ts"
Cohesion: 0.12
Nodes (31): 10. Tareas, Tests, 10. Tareas, 5. Inventario de reutilización, 5. Inventario de reutilización, ProgramActionBar(), ProgramActionBarProps, countLabel() (+23 more)

### Community 73 - "[id]/page.tsx"
Cohesion: 0.18
Nodes (15): 5. Inventario de reutilización, date, Departures(), formatDate(), price, states, EditorPage(), ProgramEditor() (+7 more)

### Community 74 - "blocks-4-6.test.tsx"
Cohesion: 0.22
Nodes (7): reviewItinerary(), editorForm(), FormProps, hotels, itinerary, rates, refresh

### Community 75 - "export.test.ts"
Cohesion: 0.40
Nodes (3): ProgramRows, clock, rows

### Community 76 - "promotions.ts"
Cohesion: 0.16
Nodes (12): 4. Permisos y Server Actions CMS · Promociones (`src/lib/content/permissions.ts`, `src/lib/content/promotions.ts`, `src/app/admin/promociones/actions.ts`), Contrato de `upsertPromotion(id, data, version?)` (`parsePromotionInput` + ADR-005), created(), upsertPromotion(), isDate(), CONFLICT, listPromotions(), parsePromotionInput() (+4 more)

### Community 77 - "assets.test.ts"
Cohesion: 0.25
Nodes (6): confirmVideo(), count(), MP4_OK, S3, video(), whoami

### Community 78 - "admin/page.tsx"
Cohesion: 0.23
Nodes (11): QuickAdd(), submit(), BoardRetry(), DepartureList(), AdminPage(), Board(), instant, SearchParams (+3 more)

### Community 79 - "ProgramCard"
Cohesion: 0.15
Nodes (15): 5. Inventario de reutilización, 3. No debe cambiar, 2. Contrato de URL y cargador de catálogo (`src/lib/content/public-catalog*.ts`), API · Spec 013 · Rediseño de la home pública y adaptación del CMS, Cambios, Tipo `CatalogFacetOptions`, `CatalogPageResult` y `ProgramCardProps`, Gotchas, ProgramCard() (+7 more)

### Community 80 - "react"
Cohesion: 0.13
Nodes (17): react, react-dom, ProgramError(), ProgramNotFound(), NotFoundStatus(), UnavailableProgramPage(), button(), Control (+9 more)

### Community 81 - "programas/page.test.tsx"
Cohesion: 0.11
Nodes (28): 5. Inventario de reutilización, Módulos (servidor, `src/lib/content`, solo servidor salvo `paste.ts` y `completeness`), price, ProgramList(), ProgramsPage(), ProgramsView(), Props, states (+20 more)

### Community 82 - "dependencies"
Cohesion: 0.18
Nodes (11): dependencies, @aws-sdk/client-s3@3.1185.0, @aws-sdk/s3-request-presigner@3.1185.0, drizzle-orm@0.45.4, next@16.4.6, pg@8.23.1, react@19.3.0, react-dom@19.3.0 (+3 more)

### Community 83 - "session.ts"
Cohesion: 0.14
Nodes (26): FORBIDDEN, allowed(), FORBIDDEN, assignPromotion(), FORBIDDEN, ADR-0005, userIdOrNull(), ForbiddenError (+18 more)

### Community 84 - "public-detail.ts"
Cohesion: 0.22
Nodes (18): 2. Requisitos, Prerrequisitos y decisiones abiertas para el Board, 2. Catálogo y cards relacionadas (`getProgramCardImages`), programTag(), CatalogEntry, CatalogPageResult, email(), getAgencyConfig() (+10 more)

### Community 85 - "programs.test.ts"
Cohesion: 0.25
Nodes (6): allPrograms(), created(), db(), ids, PERU, session

### Community 86 - "batch.test.ts"
Cohesion: 0.10
Nodes (18): QUICK_ADD_REASON, all(), COMMON, Created, pg(), Preview, quotaLog(), ROLES (+10 more)

### Community 87 - "visualResource"
Cohesion: 0.11
Nodes (26): 1. Problema y objetivo, 2. Requisitos, 3. No debe cambiar, 4. Fuera de alcance, 6. Diseño, 7. Complejidad justificada, 8. Contrato de componente (sin endpoints nuevos), 9. UX (+18 more)

### Community 88 - "catalogos.test.tsx"
Cohesion: 0.29
Nodes (9): country, html(), page(), CatalogPage(), CatalogRows(), catalogs, instant, CatalogKind (+1 more)

### Community 89 - "export.ts"
Cohesion: 0.08
Nodes (33): contentState, itineraryDays, listItemKind, optionalTours, programHotels, programListItems, programRates, programRelated (+25 more)

### Community 90 - "6. Diseño"
Cohesion: 0.29
Nodes (7): 6. Diseño, Contrato de datos, Mapa de código, Módulos, Permisos, Prerrequisitos (decisiones del Board aprobadas el 2026-12-05 · `task_059881548a11`, `gate_b1930816f89a`), Tests

### Community 92 - "medios/actions.ts"
Cohesion: 0.39
Nodes (14): Server Actions · `src/app/admin/medios/actions.ts`, 8. API (esbozo; detalle en `api.md`), Almacenamiento R2, optimización y seguridad, Permisos, allowed(), can(), confirmVideoUploadAction(), createExternalVideoAction() (+6 more)

### Community 93 - "salidas/actions.ts"
Cohesion: 0.26
Nodes (20): Cambios, 8. API (esbozo · Server Actions, nada público nuevo), BatchDialog(), reload(), submit(), admitted(), allowed(), assignPromotionAction() (+12 more)

### Community 94 - "Specs 003 y 004 · Parte 2 · Ola 3 integrada en Windows"
Cohesion: 0.50
Nodes (4): Decisiones del Board, Evidencia local del 6 de diciembre de 2026, QA pendiente, Specs 003 y 004 · Parte 2 · Ola 3 integrada en Windows

### Community 95 - "Server action: `createDeparturesAction(mtpeCode, dates, data, publish)`"
Cohesion: 0.22
Nodes (10): Ejemplo, Entrada, Errores, Errores, Respuesta correcta, Server action: `createDeparturesAction(mtpeCode, dates, data, publish)`, createDepartures(), createDeparturesByCode() (+2 more)

### Community 97 - "blog.test.ts"
Cohesion: 0.18
Nodes (8): auto, db(), fetchMock, fixture, requestMock, Route, rows(), runs()

### Community 98 - "visualResource"
Cohesion: 0.23
Nodes (11): ProgramCardImage, detailLink, DetailTable(), SectionProps, photo, VisualResource(), VisualResourceProps, EmbedProvider (+3 more)

### Community 99 - "Specs 003 y 004 · Parte 1 · Ola 2 integrada en Windows"
Cohesion: 0.67
Nodes (3): Ajustes de revisión, Evidencia local del 5 de diciembre de 2026, Specs 003 y 004 · Parte 1 · Ola 2 integrada en Windows

### Community 100 - "program-media.ts"
Cohesion: 0.10
Nodes (28): Roadmap, Ruta corta, Specs, 11.1 Problema y alcance, 11.2 Diseño por pieza, 11.4 Requisitos y criterios UX del anexo, 11.5 Tareas, presupuesto M y orden de ejecución, 11.6 Riesgos y gotchas (+20 more)

### Community 101 - "getDb"
Cohesion: 0.07
Nodes (35): drizzle-orm, vitest, attempt(), failedAttempts(), form(), jar, LOGIN_FAILED, revokeAllSessionsAsAdmin() (+27 more)

### Community 102 - "controles.tsx"
Cohesion: 0.22
Nodes (7): BoardControls(), BoardTabs(), labels, monthLabel, tabs, BoardFilters, Indicators

### Community 104 - "Spec 009 · CMS: gestión de programas"
Cohesion: 0.13
Nodes (14): 1. Problema y objetivo, 2. Requisitos, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 9. UX (+6 more)

### Community 105 - "Spec 009 · Ola 5 · T19 integrada en Windows"
Cohesion: 0.67
Nodes (3): Ajustes de revisión de T19, Evidencia local del 5 de diciembre de 2026, Spec 009 · Ola 5 · T19 integrada en Windows

### Community 106 - "confirmDelete"
Cohesion: 0.36
Nodes (8): removeCatalogItem(), administrador(), confirmDelete(), previewDelete(), load(), removeProgram(), isEntity(), parseConfirmation()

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

### Community 115 - "parsePublicProgramCode"
Cohesion: 0.36
Nodes (5): HEAD(), probe(), head(), snapshot, parsePublicProgramCode()

### Community 116 - "Spec 005 · Ola 2 integrada en Windows"
Cohesion: 0.50
Nodes (4): Ajustes P2 y backlog, Evidencia local del 6 de diciembre de 2026, Pendientes de las olas siguientes, Spec 005 · Ola 2 integrada en Windows

### Community 117 - "catalogs.test.ts"
Cohesion: 0.29
Nodes (6): db(), lookup, NEW, sizes(), staff, TABLES

### Community 118 - "eslint"
Cohesion: 0.40
Nodes (4): eslint@^9, eslint-config-next@16.4.6, eslint, eslint-config-next

### Community 119 - "Spec 013 · Rediseño de la home pública y adaptación del CMS"
Cohesion: 0.29
Nodes (7): 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 7. Complejidad y excepciones justificadas, 9. UX, Fuentes (consultadas el 2026-12-07), Spec 013 · Rediseño de la home pública y adaptación del CMS

### Community 120 - "schema.test.ts"
Cohesion: 0.06
Nodes (25): { db, url }, dir, fixture, htmlFile, NODE_OPTIONS, preload, AUDIT_COLUMNS, CATALOG_COLUMNS (+17 more)

### Community 122 - "Specs 003 y 004 · Parte 1 integrada en Windows"
Cohesion: 0.67
Nodes (3): Ajustes de revisión de 004 T5, Evidencia local del 5 de diciembre de 2026, Specs 003 y 004 · Parte 1 integrada en Windows

### Community 124 - "block-4.tsx"
Cohesion: 0.29
Nodes (9): Block4(), groups, IncludesData, ListKind, Mode, modes, Preview(), ResourceEditor() (+1 more)

### Community 126 - "UX · Rediseño de la home pública (`/`) y adaptación del CMS"
Cohesion: 0.22
Nodes (9): 1. Objetivo, flujo e inventario por sección, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Pantallas CMS incluidas en la 013 (D3(b)) (+1 more)

### Community 127 - "Server action: `deleteDeparturesAction(targets, confirmation)`"
Cohesion: 0.40
Nodes (5): Ejemplo, Entrada, Errores, Respuesta correcta, Server action: `deleteDeparturesAction(targets, confirmation)`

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

### Community 136 - "_catalogos/editor.tsx"
Cohesion: 0.19
Nodes (18): CatalogAlert(), CatalogEditor(), close(), fail(), open(), remove(), requestPreview(), submit() (+10 more)

### Community 137 - "ADR-003 · Sesiones y hash de contraseñas del CMS"
Cohesion: 0.29
Nodes (6): ADR-003 · Sesiones y hash de contraseñas del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-11-28), Impacto por agente, Motivo y trade-offs

### Community 145 - "programId"
Cohesion: 0.11
Nodes (20): Spec 002 · Ajustes P2 integrados, Ejemplo, Entrada, Errores, Respuesta correcta, Server action: `saveBlockAction(programId, version, block, rows)`, Datos (migración `drizzle/0003_*`, aditiva), 6. Diseño (+12 more)

### Community 152 - "overrides"
Cohesion: 0.67
Nodes (3): esbuild, overrides, @esbuild-kit/core-utils

## Knowledge Gaps
- **22 isolated node(s):** `ADR-0005`, `ADR-0005`, `ADR-0005`, `LC_ALL`, `ADR-0005` (+17 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 917 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **19 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `getDb` to `devDependencies`, `blocks.ts`, `banners.ts`, `home-hero-banner.tsx`, `retire-departures.test.ts`, `delete.test.ts`, `public-catalog.ts`, `next`, `app/page.tsx`, `blocks-7-9.test.tsx`, `[codigo]/page.tsx`, `board.ts`, `_editor/editor.tsx`, `validate.ts`, `admin/page.test.tsx`, `package.json`, `automatizaciones/page.test.tsx`, `validateSessionToken`, `blog-html.ts`, `storage.ts`, `block-5.tsx`, `media/rules.ts`, `admin-create.ts`, `schema.ts`, `imagen/route.ts`, `format.ts`, `[id]/page.tsx`, `blocks-4-6.test.tsx`, `export.test.ts`, `assets.test.ts`, `ProgramCard`, `react`, `programas/page.test.tsx`, `session.ts`, `programs.test.ts`, `batch.test.ts`, `catalogos.test.tsx`, `blog.test.ts`, `visualResource`, `parsePublicProgramCode`, `catalogs.test.ts`, `schema.test.ts`, `optimize.test.ts`?**
  _High betweenness centrality (0.085) - this node is a cross-community bridge._
- **What connects `ADR-0005`, `ADR-0005`, `ADR-0005` to the rest of the system?**
  _22 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Megatravel web` be split into smaller, more focused modules?**
  _Cohesion score 0.044444444444444446 - nodes in this community are weakly interconnected._
- **Why does `Estado del proyecto` connect `Estado del proyecto` to `runbook.md`, `Spec 005 · Ajustes P2 integrados`, `Spec 005 · Ola 3 integrada en Windows`, `Specs 003 y 004 · Parte 1 · Ola 1 integrada en Windows`, `programId`, `banners.ts`, `automatizaciones/page.test.tsx`, `Specs 003 y 004 · Parte 2 · Ola 3 integrada en Windows`, `Spec 009 · Ajustes P2 de la Ola 3 integrados en Windows`, `Specs 003 y 004 · Parte 1 · Ola 2 integrada en Windows`, `Spec 009 · Ola 5 · Fix QA-O4-01 integrado en Windows`, `Spec 009 · Ola 5 · T19 integrada en Windows`, `Ajustes P2 integrados en Windows`, `Specs 003 y 004 · Parte 2 · Ola 1 integrada en Windows`, `Spec 005 · Ola 1 integrada en Windows`, `Specs 003 y 004 · Parte 2 · Ola 2 integrada en Windows`, `Spec 009 · Ola 4 integrada en Windows`, `Spec 009 · Ola 5 · T17 y T18 integradas en Windows`, `Spec 005 · Ola 2 integrada en Windows`, `Specs 003 y 004 · Parte 1 integrada en Windows`, `Spec 009 · Ola 2 integrada en Windows`, `Spec 009 · Ola 3 integrada en Windows`?**
  _High betweenness centrality (0.080) - this node is a cross-community bridge._
- **Should `Funcionales` be split into smaller, more focused modules?**
  _Cohesion score 0.08695652173913043 - nodes in this community are weakly interconnected._
- **Why does `getDb()` connect `getDb` to `getPublishedProgramJson`, `blocks.ts`, `banners.ts`, `departures.ts`, `catalogs.ts`, `assets.ts`, `delete.test.ts`, `delete.ts`, `public-catalog.ts`, `loadPublishedCatalogSnapshot`, `programs.ts`, `batch.ts`, `retire-departures.ts`, `UX · Medios y promoción`, `automatizaciones/page.test.tsx`, `validateSessionToken`, `admin-create.ts`, `schema.ts`, `[id]/page.tsx`, `promotions.ts`, `assets.test.ts`, `admin/page.tsx`, `programas/page.test.tsx`, `session.ts`, `public-detail.ts`, `programs.test.ts`, `batch.test.ts`, `catalogos.test.tsx`, `export.ts`, `sync-mega-blog.ts`, `salidas/actions.ts`, `Server action: `createDeparturesAction(mtpeCode, dates, data, publish)``, `blog.test.ts`, `program-media.ts`, `controles.tsx`, `blog.ts`, `catalogs.test.ts`, `schema.test.ts`?**
  _High betweenness centrality (0.077) - this node is a cross-community bridge._
- **Should `devDependencies` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._