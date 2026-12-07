# Graph Report - Megatravel-Windows  (2026-12-06)

## Corpus Check
- 249 files · ~234,776 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: (none) 7, .toml 1, .example 1)

## Summary
- 2032 nodes · 5190 edges · 126 communities (115 shown, 11 thin omitted)
- Extraction: 90% EXTRACTED · 10% INFERRED · 0% AMBIGUOUS · INFERRED: 518 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `68767d4b`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- _common.py
- ProgramCard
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
- 6. Diseño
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
- [id]/page.tsx
- batch.ts
- UX · Gestión de programas y salidas
- guard.test.ts
- visualResource
- _editor/editor.tsx
- scripts
- formatMtpe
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
- clone.ts
- drizzle-kit
- overrides
- shell.test.tsx
- formatMtpe
- banners.ts
- vitest
- programs.test.ts
- banners/actions.test.ts
- content/rules.ts
- catalog.ts
- medios/actions.ts
- schema.ts
- ProgramJson
- [codigo]/page.test.tsx
- departures.test.ts
- dependencies
- session.ts
- public-detail.ts
- promotions.ts
- UX · Card del programa
- drizzle-orm
- catalogs.ts
- public-catalog.ts
- getDb
- login/actions.ts
- ADR-003 · Sesiones y hash de contraseñas del CMS
- salidas/actions.ts
- Specs 003 y 004 · Parte 2 · Ola 3 integrada en Windows
- [codigo]/page.tsx
- Parte 2 · Catálogo público
- program-media.ts
- departures-calendar.tsx
- Specs 003 y 004 · Parte 1 · Ola 2 integrada en Windows
- media/rules.ts
- next
- Parte 2 · Ruta pública del detalle
- getPublishedProgramJson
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
- sync-mega-blog.ts
- Spec 005 · Ola 2 integrada en Windows
- Spec 005 · Ola 4 integrada en Windows
- eslint
- Endpoint: `POST /api/admin/medios/imagen`
- parsePublicProgramCode
- board.test.ts
- UX · Medios y promoción
- blocks-4-6.test.tsx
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
- `Evidencia local del 6 de diciembre de 2026` --references--> `getPublishedProgramDetail()`  [INFERRED]
  docs/estado.md → src/lib/content/public-detail.ts
- `Pendientes de las olas siguientes` --references--> `getProgramMedia()`  [INFERRED]
  docs/estado.md → src/lib/media/program-media.ts
- `Pendientes de las olas siguientes` --references--> `getProgramMedia()`  [INFERRED]
  docs/estado.md → src/lib/media/program-media.ts
- `Pendientes para cerrar la spec 005` --references--> `getProgramMedia()`  [INFERRED]
  docs/estado.md → src/lib/media/program-media.ts
- `3. No debe cambiar` --references--> `ProgramJson`  [INFERRED]
  docs/specs/009-cms-gestion-programas/spec.md → src/lib/content/export.ts

## Import Cycles
- 2-file cycle: `src/db/schema/catalog.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts`
- 3-file cycle: `src/db/schema.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts -> src/db/schema.ts`

## Communities (126 total, 11 thin omitted)

### Community 0 - "_common.py"
Cohesion: 0.16
Nodes (5): block(), load_config(), normalize(), ok(), read_event()

### Community 1 - "ProgramCard"
Cohesion: 0.12
Nodes (21): 5. Inventario de reutilización, 10. Tareas, 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 6. Diseño, 7. Complejidad justificada, 9. UX (+13 more)

### Community 2 - "Constitución"
Cohesion: 0.20
Nodes (9): Constitución, I. Simplicidad, II. Anti-abstracción, III. Reutilización, IV. Calidad, V. Seguridad, VI. Proceso, VII. Experiencia de usuario (si hay UI) (+1 more)

### Community 3 - "Brief"
Cohesion: 0.20
Nodes (9): Alcance, Brief, Datos, Métricas de éxito, Objetivo de la primera versión, Preguntas abiertas, Problema, Restricciones (+1 more)

### Community 4 - "Megatravel web"
Cohesion: 0.05
Nodes (35): Comandos, Contexto (semáforo), Continuidad en Orca, Convenciones, Cron de Mega Blog y backup de medios en Railway, Cron de retirada en Railway, Cómo respondes, Cómo se trabaja (siempre) (+27 more)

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
Nodes (14): devDependencies, knip@^6, tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3, @types/react@^19, @types/react-dom@^19, typescript@^5, vitest@^5 (+6 more)

### Community 20 - "blocks.ts"
Cohesion: 0.06
Nodes (32): Ejemplo, Entrada, Errores, Respuesta correcta, Server action: `saveBlockAction(programId, version, block, rows)`, BAD, Block, blockAction() (+24 more)

### Community 21 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib (+11 more)

### Community 22 - "API · Spec 009 · CMS: gestión de programas"
Cohesion: 0.10
Nodes (19): API · Spec 009 · CMS: gestión de programas, Ejemplo, Ejemplo, Entrada, Entrada, Entrada, Errores, Errores (+11 more)

### Community 23 - "ci.yml"
Cohesion: 0.07
Nodes (29): runs-on, services, steps, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, TEST_DATABASE_URL, jobs (+21 more)

### Community 24 - "verifySession"
Cohesion: 0.12
Nodes (19): API · Spec 001b · Sesiones, login y logout del CMS, Cambios, DAL (solo servidor): `src/lib/auth/dal.ts`, Errores y mensajes exactos, Server Action: `login(prevState, formData)`, Server Action: `logout()`, 10. Tareas, 1. Problema y objetivo (+11 more)

### Community 25 - "safeHttpsUrl"
Cohesion: 0.21
Nodes (14): HomeHeroBanner(), PromoCard(), PromoBannerStrip(), StripBanner, PopupBanner, PopupDialog(), PromoBanner, PromoCarousel() (+6 more)

### Community 26 - "Estado del proyecto"
Cohesion: 0.07
Nodes (27): Ajustes de revisión de 004 T5, Estado del proyecto, Evidencia local del 4 de diciembre de 2026, Evidencia local del 4 de diciembre de 2026, Evidencia local del 4 de diciembre de 2026, Evidencia local del 4 de diciembre de 2026, Evidencia local del 5 de diciembre de 2026, Evidencia local del 5 de diciembre de 2026 (+19 more)

### Community 27 - "retire-departures.test.ts"
Cohesion: 0.13
Nodes (10): db, dbUrl, departure(), fixedClock, NODE_OPTIONS, NOW, Run, server (+2 more)

### Community 28 - "backup.sh"
Cohesion: 0.50
Nodes (3): BACKUP_ARCHIVE, PGCONNECT_TIMEOUT, backup.sh script

### Community 30 - "departures.ts"
Cohesion: 0.11
Nodes (17): BAD, CONFLICT, countOrNull(), createDeparture(), DepartureInput, Editable, isCount(), isoDate() (+9 more)

### Community 31 - "6. Diseño"
Cohesion: 0.29
Nodes (7): 6. Diseño, Contrato de datos, Mapa de código, Módulos, Permisos, Prerrequisitos (decisiones del Board aprobadas el 2026-12-05 · `task_059881548a11`, `gate_b1930816f89a`), Tests

### Community 32 - "assets.ts"
Cohesion: 0.17
Nodes (28): 1. Prevención de reconfirmación: subida pendiente de un solo uso, 2. Cero conexiones ni bloqueos durante R2 y manejo de fallos/lentitud, 3. Presupuesto para implementación de Backend (sobre `675cc97`), 4. Pruebas que deben fallar hoy sobre `675cc97`, Borrado de medios y confirmación de vídeo, objectKey(), Asset, confirmVideoUpload() (+20 more)

### Community 33 - "delete.test.ts"
Cohesion: 0.18
Nodes (12): previewDelete(), maintenance, NEW_LEAVES, Preview, preview(), PROGRAM_CASCADE, [program, departure, country, promotion], q() (+4 more)

### Community 34 - "programas/actions.ts"
Cohesion: 0.24
Nodes (26): 10. Tareas, InlineEdit(), cancel(), close(), submit(), validate(), actor(), administrador() (+18 more)

### Community 35 - "delete.ts"
Cohesion: 0.14
Nodes (22): batchCascade(), batchKey(), Cascade, cascade(), confirmDelete(), confirmDeleteDepartures(), CONFLICT, ENTITIES (+14 more)

### Community 36 - "assets.test.ts"
Cohesion: 0.13
Nodes (10): sharp@0.35.6, sharp, confirmVideo(), MP4_OK, S3, server, video(), whoami (+2 more)

### Community 37 - "getDb"
Cohesion: 0.17
Nodes (12): attempt(), failedAttempts(), form(), jar, LOGIN_FAILED, maintenance, revokeAllSessionsAsAdmin(), sessionCount() (+4 more)

### Community 38 - "programas/page.test.tsx"
Cohesion: 0.12
Nodes (23): price, ProgramList(), ProgramsPage(), ProgramsView(), Props, states, ButtonProps, buttons() (+15 more)

### Community 39 - "app/page.tsx"
Cohesion: 0.06
Nodes (59): 1. Problema y objetivo, 2. Requisitos, 3. No debe cambiar, 4. Fuera de alcance y dependencias, 6. Diseño, 7. Complejidad justificada, 8. Contrato HTTP / URL (sin endpoint JSON nuevo), 9. UX (+51 more)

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
Cohesion: 0.19
Nodes (11): react, react-dom, Control, edit(), elements(), general, related, tours (+3 more)

### Community 44 - "Endpoint: `GET /api/programas/[codigo]`"
Cohesion: 0.29
Nodes (6): API · Spec 002 · Programa publicado, Cambios, Ejemplo, Endpoint: `GET /api/programas/[codigo]`, Entrada, Errores

### Community 45 - "Spec 009 · CMS: gestión de programas"
Cohesion: 0.13
Nodes (14): 1. Problema y objetivo, 2. Requisitos, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 9. UX (+6 more)

### Community 46 - "[id]/page.tsx"
Cohesion: 0.27
Nodes (10): 5. Inventario de reutilización, EditorPage(), ProgramEditor(), Props, Completeness, completeness(), CompletenessInput, ListKind (+2 more)

### Community 47 - "batch.ts"
Cohesion: 0.14
Nodes (21): Ejemplo, Entrada, Errores, Respuesta correcta, Server action: `createDeparturesAction(mtpeCode, dates, data, publish)`, bump(), CONFLICT, createDepartures() (+13 more)

### Community 48 - "UX · Gestión de programas y salidas"
Cohesion: 0.14
Nodes (13): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Editor (08–16, T16–T18) (+5 more)

### Community 49 - "guard.test.ts"
Cohesion: 0.14
Nodes (6): checkProgram(), config, NO_STORE, proxy(), fetchMock, unavailable()

### Community 50 - "visualResource"
Cohesion: 0.27
Nodes (12): DetailPhoto(), DetailSections(), DetailTable(), SectionProps, photo, VisualResource(), VisualResourceProps, EmbedProvider (+4 more)

### Community 51 - "_editor/editor.tsx"
Cohesion: 0.09
Nodes (30): PricesData, Block8(), Content, DraftGroup, Drafts, Editor(), errors, GeneralGroup (+22 more)

### Community 52 - "scripts"
Cohesion: 0.13
Nodes (15): scripts, admin:create, build, check, db:generate, db:migrate, dev, dup (+7 more)

### Community 53 - "formatMtpe"
Cohesion: 0.18
Nodes (16): Módulos (servidor, `src/lib/content`, solo servidor salvo `paste.ts` y `completeness`), QuickAdd(), searchProgramsAction(), Block9(), Program, RelatedData, date, Departures() (+8 more)

### Community 54 - "ADR-004 · Proceso diario de retirada (cron en Railway)"
Cohesion: 0.29
Nodes (6): ADR-004 · Proceso diario de retirada (cron en Railway), Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 55 - "UX · Detalle del programa"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, UX · Detalle del programa

### Community 56 - "validate.ts"
Cohesion: 0.14
Nodes (20): Backlog P3, ascii(), BLOCKED_V4, ebmlDocType(), ftypBrand(), GLOBAL_V6, ImageMime, ipv6Groups() (+12 more)

### Community 57 - "retire-departures.ts"
Cohesion: 0.20
Nodes (9): ADR-0004, Entity, errorCode(), LOCK_KEY, main(), retire(), ADR-0005, Tx (+1 more)

### Community 58 - "admin/page.test.tsx"
Cohesion: 0.10
Nodes (30): BoardControls(), BoardRetry(), BoardTabs(), labels, monthLabel, tabs, DepartureList(), AdminPage() (+22 more)

### Community 59 - "package.json"
Cohesion: 0.20
Nodes (9): jscpd@^5, @types/node@^24, engines, node, name, private, version, jscpd (+1 more)

### Community 60 - "schema.test.ts"
Cohesion: 0.06
Nodes (33): db, dbUrl, dir, fixture, htmlFile, NODE_OPTIONS, preload, Run (+25 more)

### Community 61 - "automatizaciones/page.test.tsx"
Cohesion: 0.15
Nodes (16): AutomationHistory(), AutomationsPage(), date, headings, instant, departure, earlierQuota, earlierRetirement (+8 more)

### Community 62 - "promotions.ts"
Cohesion: 0.22
Nodes (12): actor(), assignPromotion(), FORBIDDEN, upsertPromotion(), ContentError, VALIDATION, CONFLICT, isDate() (+4 more)

### Community 63 - "blog.test.ts"
Cohesion: 0.16
Nodes (9): auto, db(), fetchMock, fixture, requestMock, Route, rows(), runs() (+1 more)

### Community 64 - "blog-html.ts"
Cohesion: 0.08
Nodes (33): ADR-0006, ADR-006 · Dependencias para optimización y subida de medios, Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-05), Impacto por agente, Motivo y trade-offs, plain() (+25 more)

### Community 65 - "storage.ts"
Cohesion: 0.15
Nodes (17): @aws-sdk/client-s3, listMediaAssets(), view(), assertKey(), connection(), createVideoUploadUrl(), httpsBase(), publicMediaUrl() (+9 more)

### Community 66 - "clone.ts"
Cohesion: 0.13
Nodes (17): CHILD_META, ChildTable, CLONE_PARTS, cloneProgram(), DEPARTURE_META, isMtpeCode(), omit(), parseMtpeCode() (+9 more)

### Community 68 - "overrides"
Cohesion: 0.67
Nodes (3): esbuild, overrides, @esbuild-kit/core-utils

### Community 69 - "shell.test.tsx"
Cohesion: 0.29
Nodes (10): AdminLayout(), metadata, SessionShell(), CmsShell(), focusContent(), navigation, RetirementBadge(), getCookie (+2 more)

### Community 70 - "formatMtpe"
Cohesion: 0.15
Nodes (21): DuplicateDeparture(), Program, control, errors, Field, modal, reasons, secondary (+13 more)

### Community 71 - "banners.ts"
Cohesion: 0.11
Nodes (29): ContentState, BannerInput, bump(), CONFLICT, createBanner(), current(), getActiveBanners(), instant() (+21 more)

### Community 72 - "vitest"
Cohesion: 0.12
Nodes (21): 10. Tareas, 5. Inventario de reutilización, vitest, ProgramActionBar(), ProgramActionBarProps, button(), Control, AgencyContact (+13 more)

### Community 73 - "programs.test.ts"
Cohesion: 0.22
Nodes (8): cruiseLines, admin, allPrograms(), created(), db(), ids, PERU, session

### Community 74 - "banners/actions.test.ts"
Cohesion: 0.28
Nodes (15): Server Actions · `src/app/admin/banners/actions.ts`, actor(), createBannerAction(), FORBIDDEN, reorderBannersAction(), setBannerStateAction(), ACTIONS, cookie (+7 more)

### Community 75 - "content/rules.ts"
Cohesion: 0.17
Nodes (27): Respuesta correcta (`200`), 2. Requisitos, Módulos, 10. Tareas, 5. Inventario de reutilización, Contrato de datos, load(), amount() (+19 more)

### Community 76 - "catalog.ts"
Cohesion: 0.13
Nodes (16): Spec 002 · Ajustes P2 integrados, Datos (migración `drizzle/0005_*`, aditiva), Datos (migración `drizzle/0003_*`, aditiva), audit(), contentState, listItemKind, money(), pricedLines() (+8 more)

### Community 77 - "medios/actions.ts"
Cohesion: 0.21
Nodes (21): API · Spec 005 · Medios, banners y Mega Blog, Cambios, Eliminación en dos pasos · `src/lib/content/delete.ts`, Server Action · `src/app/admin/mega-blog/actions.ts`, Server Actions · `src/app/admin/medios/actions.ts`, 2. Requisitos, 8. API (esbozo; detalle en `api.md`), Almacenamiento R2, optimización y seguridad (+13 more)

### Community 78 - "schema.ts"
Cohesion: 0.17
Nodes (7): db, dbUrl, Run, server, ADR-0003, userRole, users

### Community 79 - "ProgramJson"
Cohesion: 0.11
Nodes (29): 10. Tareas, 1. Problema y objetivo, 2. Requisitos, 3. No debe cambiar, 4. Fuera de alcance, 6. Diseño, 7. Complejidad justificada, 8. Contrato de componente (sin endpoints nuevos) (+21 more)

### Community 80 - "[codigo]/page.test.tsx"
Cohesion: 0.21
Nodes (10): ProgramNotFound(), ProgramPage(), html(), loadDetail, minimal, program, renderPage(), NotFoundStatus() (+2 more)

### Community 81 - "departures.test.ts"
Cohesion: 0.19
Nodes (11): programId(), programs, db(), departure(), history(), MARCH, rows(), server (+3 more)

### Community 82 - "dependencies"
Cohesion: 0.20
Nodes (10): dependencies, @aws-sdk/client-s3@3.1185.0, @aws-sdk/s3-request-presigner@3.1185.0, drizzle-orm@0.45.4, next@16.4.6, pg@8.23.1, react@19.3.0, react-dom@19.3.0 (+2 more)

### Community 83 - "session.ts"
Cohesion: 0.16
Nodes (20): allowed(), FORBIDDEN, upsertCatalogItemAction(), ForbiddenError, requireRole(), Db, Role, Session (+12 more)

### Community 84 - "public-detail.ts"
Cohesion: 0.18
Nodes (19): 2. Requisitos, Prerrequisitos y decisiones abiertas para el Board, programRelated, programTag(), email(), getAgencyConfig(), getProgramDetailRecord(), getPublishedProgramDetail() (+11 more)

### Community 85 - "promotions.ts"
Cohesion: 0.20
Nodes (8): conn(), lookup, people, promotion(), root, SUMMER, trip(), trips

### Community 86 - "UX · Card del programa"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, UX · Card del programa

### Community 87 - "drizzle-orm"
Cohesion: 0.29
Nodes (7): drizzle-orm, AdminCreateError, causeCode(), Code, createAdmin(), LOCK_KEY, main()

### Community 88 - "catalogs.ts"
Cohesion: 0.05
Nodes (54): Lecturas de servidor (RSC), CatalogAlert(), CatalogEditor(), close(), fail(), open(), remove(), requestPreview() (+46 more)

### Community 89 - "public-catalog.ts"
Cohesion: 0.09
Nodes (44): server, departures, itineraryDays, optionalTours, programHotels, programListItems, programRates, settings (+36 more)

### Community 90 - "getDb"
Cohesion: 0.27
Nodes (8): GET(), getDb(), setDepartureState(), updateDeparture(), conn(), conn(), count(), getMegaBlogPosts()

### Community 91 - "login/actions.ts"
Cohesion: 0.20
Nodes (14): 6. Diseño, authenticate(), COOKIE, LoginState, LOGIN_PATH, b64(), derive(), hashPassword() (+6 more)

### Community 92 - "ADR-003 · Sesiones y hash de contraseñas del CMS"
Cohesion: 0.29
Nodes (6): ADR-003 · Sesiones y hash de contraseñas del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-11-28), Impacto por agente, Motivo y trade-offs

### Community 93 - "salidas/actions.ts"
Cohesion: 0.12
Nodes (34): Cambios, 8. API (esbozo · Server Actions, nada público nuevo), BatchDialog(), reload(), submit(), admitted(), allowed(), assignPromotionAction() (+26 more)

### Community 94 - "Specs 003 y 004 · Parte 2 · Ola 3 integrada en Windows"
Cohesion: 0.50
Nodes (4): Decisiones del Board, Evidencia local del 6 de diciembre de 2026, QA pendiente, Specs 003 y 004 · Parte 2 · Ola 3 integrada en Windows

### Community 95 - "[codigo]/page.tsx"
Cohesion: 0.31
Nodes (6): DetailFocus(), heading(), mount(), metadata, Props, PublishedProgram()

### Community 96 - "Parte 2 · Catálogo público"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Parte 2 · Catálogo público

### Community 97 - "program-media.ts"
Cohesion: 0.09
Nodes (26): CataloguePreview(), instant, PreviewData, PreviewPage(), ProgramPreview(), Props, html(), page() (+18 more)

### Community 98 - "departures-calendar.tsx"
Cohesion: 0.10
Nodes (19): countLabel(), Departure, DepartureRow(), DeparturesCalendar(), fullDate, Props, button(), ButtonProps (+11 more)

### Community 99 - "Specs 003 y 004 · Parte 1 · Ola 2 integrada en Windows"
Cohesion: 0.67
Nodes (3): Ajustes de revisión, Evidencia local del 5 de diciembre de 2026, Specs 003 y 004 · Parte 1 · Ola 2 integrada en Windows

### Community 100 - "media/rules.ts"
Cohesion: 0.26
Nodes (10): Lecturas para Server Components (sin endpoint HTTP público adicional), BannerRuleInput, FOLDER_PROFILES, isBannerActive(), isCountdownActive(), isMediaFolder(), MEDIA_FOLDERS, SLOT_LIMITS (+2 more)

### Community 101 - "next"
Cohesion: 0.19
Nodes (5): nextConfig, r2PublicBaseUrl, next, metadata, register()

### Community 102 - "Parte 2 · Ruta pública del detalle"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Parte 2 · Ruta pública del detalle

### Community 103 - "getPublishedProgramJson"
Cohesion: 0.15
Nodes (22): 10. Tareas, 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance y dependencias, 6. Diseño, 7. Complejidad justificada, 8. Contrato de ruta (sin endpoint JSON nuevo), 9. UX (+14 more)

### Community 104 - "validateSessionToken"
Cohesion: 0.27
Nodes (10): can(), cappedBody(), fail(), field(), POST(), as(), cookie, post() (+2 more)

### Community 105 - "Spec 009 · Ola 5 · T19 integrada en Windows"
Cohesion: 0.67
Nodes (3): Ajustes de revisión de T19, Evidencia local del 5 de diciembre de 2026, Spec 009 · Ola 5 · T19 integrada en Windows

### Community 106 - "validateSessionToken"
Cohesion: 0.33
Nodes (8): login(), errorMessages, LoginForm(), instant, LoginPage(), getCookie, useLoginActionState, SESSION_COOKIE

### Community 107 - "blog.ts"
Cohesion: 0.19
Nodes (20): download(), getMegaBlogStatus(), latestRun(), LOCK_KEY, mediaEnv(), pinnedGet(), publicAddress(), readLimited() (+12 more)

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

### Community 117 - "Spec 005 · Ola 4 integrada en Windows"
Cohesion: 0.50
Nodes (4): Decisión del Board, Evidencia local del 6 de diciembre de 2026, Pendientes para cerrar la spec 005, Spec 005 · Ola 4 integrada en Windows

### Community 118 - "eslint"
Cohesion: 0.40
Nodes (4): eslint@^9, eslint-config-next@16.4.6, eslint, eslint-config-next

### Community 119 - "Endpoint: `POST /api/admin/medios/imagen`"
Cohesion: 0.50
Nodes (4): Endpoint: `POST /api/admin/medios/imagen`, Entrada (`multipart/form-data`), Errores, Respuesta correcta (`201`)

### Community 120 - "parsePublicProgramCode"
Cohesion: 0.36
Nodes (5): HEAD(), probe(), head(), snapshot, parsePublicProgramCode()

### Community 121 - "board.test.ts"
Cohesion: 0.15
Nodes (10): quotaHistory, retiringSoonCount(), TABS, conn(), EXPECTED, FIXTURE, ids, NOW (+2 more)

### Community 122 - "UX · Medios y promoción"
Cohesion: 0.22
Nodes (9): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Decisiones del Board aprobadas (2026-12-05, `gate_a83aaa1018d1`) (+1 more)

### Community 124 - "blocks-4-6.test.tsx"
Cohesion: 0.08
Nodes (43): Block4(), groups, IncludesData, ListKind, Mode, modes, Preview(), ResourceEditor() (+35 more)

### Community 129 - "Spec 005 · Ola 3 integrada en Windows"
Cohesion: 0.40
Nodes (5): Ajustes P2 y backlog, Decisiones del Board, Evidencia local del 6 de diciembre de 2026, Pendientes de las olas siguientes, Spec 005 · Ola 3 integrada en Windows

## Knowledge Gaps
- **20 isolated node(s):** `LC_ALL`, `ADR-0005`, `BACKUP_ARCHIVE`, `PGCONNECT_TIMEOUT`, `ADR-0005` (+15 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 895 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **11 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `getDb()` connect `getDb` to `blocks.ts`, `departures.ts`, `assets.ts`, `delete.test.ts`, `delete.ts`, `assets.test.ts`, `getDb`, `programas/page.test.tsx`, `programs.ts`, `[id]/page.tsx`, `batch.ts`, `retire-departures.ts`, `admin/page.test.tsx`, `schema.test.ts`, `automatizaciones/page.test.tsx`, `promotions.ts`, `blog.test.ts`, `storage.ts`, `clone.ts`, `banners.ts`, `programs.test.ts`, `content/rules.ts`, `medios/actions.ts`, `departures.test.ts`, `session.ts`, `public-detail.ts`, `promotions.ts`, `drizzle-orm`, `catalogs.ts`, `public-catalog.ts`, `login/actions.ts`, `salidas/actions.ts`, `program-media.ts`, `getPublishedProgramJson`, `validateSessionToken`, `blog.ts`, `sync-mega-blog.ts`, `board.test.ts`?**
  _High betweenness centrality (0.100) - this node is a cross-community bridge._
- **What connects `LC_ALL`, `ADR-0005`, `BACKUP_ARCHIVE` to the rest of the system?**
  _20 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `ProgramCard` be split into smaller, more focused modules?**
  _Cohesion score 0.1225296442687747 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `vitest` to `ProgramCard`, `devDependencies`, `blocks.ts`, `safeHttpsUrl`, `retire-departures.test.ts`, `delete.test.ts`, `assets.test.ts`, `getDb`, `programas/page.test.tsx`, `app/page.tsx`, `blocks-7-9.test.tsx`, `[id]/page.tsx`, `guard.test.ts`, `visualResource`, `_editor/editor.tsx`, `formatMtpe`, `validate.ts`, `admin/page.test.tsx`, `package.json`, `schema.test.ts`, `automatizaciones/page.test.tsx`, `blog.test.ts`, `blog-html.ts`, `storage.ts`, `clone.ts`, `shell.test.tsx`, `banners.ts`, `programs.test.ts`, `banners/actions.test.ts`, `content/rules.ts`, `schema.ts`, `[codigo]/page.test.tsx`, `departures.test.ts`, `session.ts`, `public-detail.ts`, `promotions.ts`, `catalogs.ts`, `public-catalog.ts`, `getDb`, `login/actions.ts`, `salidas/actions.ts`, `[codigo]/page.tsx`, `program-media.ts`, `departures-calendar.tsx`, `media/rules.ts`, `next`, `validateSessionToken`, `validateSessionToken`, `parsePublicProgramCode`, `board.test.ts`, `blocks-4-6.test.tsx`?**
  _High betweenness centrality (0.095) - this node is a cross-community bridge._
- **Should `Megatravel web` be split into smaller, more focused modules?**
  _Cohesion score 0.05128205128205128 - nodes in this community are weakly interconnected._
- **Why does `Estado del proyecto` connect `Estado del proyecto` to `Spec 005 · Ola 3 integrada en Windows`, `Specs 003 y 004 · Parte 1 · Ola 2 integrada en Windows`, `Spec 009 · Ola 5 · T19 integrada en Windows`, `catalog.ts`, `Ajustes P2 integrados en Windows`, `Specs 003 y 004 · Parte 2 · Ola 1 integrada en Windows`, `Spec 005 · Ola 1 integrada en Windows`, `Specs 003 y 004 · Parte 2 · Ola 2 integrada en Windows`, `Spec 009 · Ola 4 integrada en Windows`, `Spec 009 · Ola 5 · T17 y T18 integradas en Windows`, `Spec 005 · Ola 2 integrada en Windows`, `Spec 005 · Ola 4 integrada en Windows`, `Specs 003 y 004 · Parte 2 · Ola 3 integrada en Windows`, `Spec 005 · Medios y promoción`?**
  _High betweenness centrality (0.047) - this node is a cross-community bridge._
- **Should `Funcionales` be split into smaller, more focused modules?**
  _Cohesion score 0.08695652173913043 - nodes in this community are weakly interconnected._