# Graph Report - Megatravel-Windows  (2026-12-06)

## Corpus Check
- 226 files · ~209,292 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 6, .toml 1, .example 1)

## Summary
- 1828 nodes · 4466 edges · 132 communities (115 shown, 17 thin omitted)
- Extraction: 90% EXTRACTED · 10% INFERRED · 0% AMBIGUOUS · INFERRED: 436 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `2946225d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- _common.py
- [NOMBRE DEL PROYECTO]
- Constitución
- Brief
- Runbook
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
- block-5.tsx
- Estado del proyecto
- retire-departures.test.ts
- backup.sh
- diseno/README.md
- departures.ts
- vista-previa/page.tsx
- parseMtpe
- delete.test.ts
- programas/actions.ts
- delete.ts
- public-catalog.ts
- getDb
- programas/page.test.tsx
- Parte 2 · Página pública de listado, buscador y filtros
- programs.ts
- Spec 002 · Modelo de contenido y API
- ADR-005 · Concurrencia optimista en el contenido del CMS
- blocks-7-9.test.tsx
- Endpoint: `GET /api/programas/[codigo]`
- Spec 009 · CMS: gestión de programas
- editor.test.ts
- batch.ts
- UX · Gestión de programas y salidas
- guard.test.ts
- requireRole
- _editor/editor.tsx
- scripts
- [id]/page.tsx
- ADR-004 · Proceso diario de retirada (cron en Railway)
- UX · Detalle del programa
- validate.ts
- retire-departures.ts
- admin/page.test.tsx
- package.json
- schema.ts
- automatizaciones/page.test.tsx
- departures-calendar.test.tsx
- program-detail-sections.tsx
- blog-html.ts
- storage.ts
- catalogs.ts
- drizzle-kit
- overrides
- shell.test.tsx
- formatMtpe
- export.ts
- program-detail.tsx
- programs.test.ts
- block-4.tsx
- content/rules.ts
- catalog.ts
- Spec 005 · Medios y promoción
- serializeProgram
- ProgramJson
- react
- 6. Diseño
- dependencies
- session.ts
- public-detail.ts
- promotions.ts
- UX · Card del programa
- blocks-4-6.test.tsx
- _catalogos/editor.tsx
- public-catalog.test.ts
- public-catalog-params.ts
- admin-create.test.ts
- ADR-003 · Sesiones y hash de contraseñas del CMS
- salidas/actions.ts
- Specs 003 y 004 · Parte 2 · Ola 3 integrada en Windows
- admin/page.test.tsx
- block-6.tsx
- program-media.ts
- program-detail.tsx
- Specs 003 y 004 · Parte 1 · Ola 2 integrada en Windows
- media/rules.ts
- next
- Specs 003 y 004 · Parte 1 integrada en Windows
- departures.test.ts
- API · Spec 005 · Medios, banners y Mega Blog
- Spec 009 · Ola 5 · T19 integrada en Windows
- validateSessionToken
- optimize.ts
- ADR-006 · Dependencias para optimización y subida de medios
- Ajustes P2 integrados en Windows
- Specs 003 y 004 · Parte 2 · Ola 1 integrada en Windows
- Spec 005 · Ola 1 integrada en Windows
- Specs 003 y 004 · Parte 2 · Ola 2 integrada en Windows
- Spec 009 · Ola 4 integrada en Windows
- Spec 009 · Ola 5 · T17 y T18 integradas en Windows
- Spec 009 · Ola 2 integrada en Windows
- Spec 009 · Ola 3 integrada en Windows
- Spec 009 · Ajustes P2 de la Ola 3 integrados en Windows
- Spec 009 · Ola 5 · Fix QA-O4-01 integrado en Windows
- Specs 003 y 004 · Parte 1 · Ola 1 integrada en Windows
- loadPublishedCatalogSnapshot
- board.test.ts
- UX · Medios y promoción
- admin-create.ts
- block-4.tsx
- Parte 2 · Catálogo público
- Parte 2 · Ruta pública del detalle
- export.test.ts
- Spec 005 · Ola 2 integrada en Windows
- @types/react-dom@^19
- typescript

## God Nodes (most connected - your core abstractions)
1. `getDb()` - 101 edges
2. `vitest` - 63 edges
3. `react` - 59 edges
4. `next` - 52 edges
5. `drizzle-orm` - 44 edges
6. `ProgramJson` - 38 edges
7. `formatMtpe()` - 37 edges
8. `redactDbErrors()` - 36 edges
9. `verifySession()` - 33 edges
10. `Estado del proyecto` - 31 edges

## Surprising Connections (you probably didn't know these)
- `Utilidades de cliente: `src/lib/content/paste.ts` (R15)` --references--> `saveBlockAction()`  [INFERRED]
  docs/specs/009-cms-gestion-programas/api.md → src/app/admin/programas/actions.ts
- `Entrada` --references--> `previewDeleteDeparturesAction()`  [INFERRED]
  docs/specs/009-cms-gestion-programas/api.md → src/app/admin/salidas/actions.ts
- `Contrato de datos` --references--> `ProgramDetail()`  [INFERRED]
  docs/specs/004-web-detalle-programa/spec.md → src/components/programs/program-detail.tsx
- `Permisos` --references--> `verifySession()`  [INFERRED]
  docs/specs/003-web-listado-programas/spec.md → src/lib/auth/dal.ts
- `Permisos` --references--> `verifySession()`  [INFERRED]
  docs/specs/004-web-detalle-programa/spec.md → src/lib/auth/dal.ts

## Import Cycles
- 2-file cycle: `src/db/schema/catalog.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts`
- 3-file cycle: `src/db/schema.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts -> src/db/schema.ts`
- 3-file cycle: `src/db/schema.ts -> src/db/schema/media.ts -> src/db/schema/catalog.ts -> src/db/schema.ts`

## Communities (132 total, 17 thin omitted)

### Community 0 - "_common.py"
Cohesion: 0.16
Nodes (5): block(), load_config(), normalize(), ok(), read_event()

### Community 1 - "[NOMBRE DEL PROYECTO]"
Cohesion: 0.13
Nodes (14): Comandos, Contexto (semáforo), Continuidad en Orca, Convenciones, Cron de retirada en Railway, Cómo respondes, Cómo se trabaja (siempre), Dónde está cada cosa (+6 more)

### Community 2 - "Constitución"
Cohesion: 0.20
Nodes (9): Constitución, I. Simplicidad, II. Anti-abstracción, III. Reutilización, IV. Calidad, V. Seguridad, VI. Proceso, VII. Experiencia de usuario (si hay UI) (+1 more)

### Community 3 - "Brief"
Cohesion: 0.20
Nodes (9): Alcance, Brief, Datos, Métricas de éxito, Objetivo de la primera versión, Preguntas abiertas, Problema, Restricciones (+1 more)

### Community 4 - "Runbook"
Cohesion: 0.11
Nodes (16): Board Técnico Megatravel, Decisión y continuación, Solicitud de cierre, Ejecutar y revisar, Equipo, GitHub y Railway, Orquestación de Megatravel en Orca, Backup diario de PostgreSQL (R14) (+8 more)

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
Cohesion: 0.17
Nodes (12): devDependencies, eslint@^9, eslint-config-next@16.4.6, jscpd@^5, knip@^6, @types/node@^24, vitest@^5, eslint (+4 more)

### Community 20 - "blocks.ts"
Cohesion: 0.07
Nodes (28): Entrada, BAD, Block, blockAction(), BLOCKS, bridge(), CONFLICT, day() (+20 more)

### Community 21 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib (+11 more)

### Community 22 - "API · Spec 009 · CMS: gestión de programas"
Cohesion: 0.20
Nodes (9): API · Spec 009 · CMS: gestión de programas, Ejemplo, Errores, Respuesta correcta, Server action: `assignPromotionAction(targets, promotionId)`, Server action: `saveBlockAction(programId, version, block, rows)`, Server action `searchProgramsAction(query: string): Promise<ProgramSearchResult[]>`, Server action: `setDepartureStateAction(id, version, state, reason)` (+1 more)

### Community 23 - "ci.yml"
Cohesion: 0.07
Nodes (29): runs-on, services, steps, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, TEST_DATABASE_URL, jobs (+21 more)

### Community 24 - "verifySession"
Cohesion: 0.12
Nodes (19): API · Spec 001b · Sesiones, login y logout del CMS, Cambios, DAL (solo servidor): `src/lib/auth/dal.ts`, Errores y mensajes exactos, Server Action: `login(prevState, formData)`, Server Action: `logout()`, 10. Tareas, 1. Problema y objetivo (+11 more)

### Community 25 - "block-5.tsx"
Cohesion: 0.29
Nodes (10): Block5(), moveDay(), PasteDialog(), reviewItinerary(), validDay(), InvalidLine, lines(), parseTable() (+2 more)

### Community 26 - "Estado del proyecto"
Cohesion: 0.13
Nodes (14): Estado del proyecto, Siguiente paso · Decisión del Board sobre la spec 002, Spec 001b · Corrección R7 integrada, Spec 001b · Ola 1 integrada, Spec 001b · Ola 2 integrada, Spec 001b · Ola 3 integrada, Spec 001b · Ola 4 integrada, Spec 002 · Corrección A-01 integrada (+6 more)

### Community 27 - "retire-departures.test.ts"
Cohesion: 0.13
Nodes (10): db, dbUrl, departure(), fixedClock, NODE_OPTIONS, NOW, Run, server (+2 more)

### Community 28 - "backup.sh"
Cohesion: 0.50
Nodes (3): BACKUP_ARCHIVE, PGCONNECT_TIMEOUT, backup.sh script

### Community 30 - "departures.ts"
Cohesion: 0.11
Nodes (17): BAD, CONFLICT, countOrNull(), createDeparture(), DepartureInput, Editable, isCount(), isoDate() (+9 more)

### Community 31 - "vista-previa/page.tsx"
Cohesion: 0.16
Nodes (16): CataloguePreview(), instant, PreviewData, PreviewPage(), ProgramPreview(), Props, html(), page() (+8 more)

### Community 32 - "parseMtpe"
Cohesion: 0.53
Nodes (6): 2. Requisitos, QuickAdd(), searchProgramsAction(), searchPrograms(), parseMtpe(), retirementDate()

### Community 33 - "delete.test.ts"
Cohesion: 0.14
Nodes (17): removeCatalogItem(), administrador(), confirmDelete(), previewDelete(), isEntity(), parseConfirmation(), maintenance, NEW_LEAVES (+9 more)

### Community 34 - "programas/actions.ts"
Cohesion: 0.30
Nodes (22): 10. Tareas, InlineEdit(), cancel(), close(), submit(), validate(), actor(), cloneProgramAction() (+14 more)

### Community 35 - "delete.ts"
Cohesion: 0.09
Nodes (30): Ejemplo, Entrada, Entrada, Errores, Errores, Respuesta correcta, Respuesta correcta, Server action: `deleteDeparturesAction(targets, confirmation)` (+22 more)

### Community 36 - "public-catalog.ts"
Cohesion: 0.12
Nodes (23): CatalogLoading(), HomePage(), HomePageProps, metadata, filters, render(), snapshot, useSnapshot() (+15 more)

### Community 37 - "getDb"
Cohesion: 0.12
Nodes (21): drizzle-orm, attempt(), failedAttempts(), form(), jar, LOGIN_FAILED, maintenance, revokeAllSessionsAsAdmin() (+13 more)

### Community 38 - "programas/page.test.tsx"
Cohesion: 0.11
Nodes (25): createProgram(), price, ProgramList(), ProgramsPage(), ProgramsView(), Props, states, ButtonProps (+17 more)

### Community 39 - "Parte 2 · Página pública de listado, buscador y filtros"
Cohesion: 0.14
Nodes (19): 1. Problema y objetivo, 2. Requisitos, 4. Fuera de alcance y dependencias, 6. Diseño, 7. Complejidad justificada, 8. Contrato HTTP / URL (sin endpoint JSON nuevo), 9. UX, Contrato de datos y parámetros de URL (+11 more)

### Community 40 - "programs.ts"
Cohesion: 0.07
Nodes (27): CHILD_META, ChildTable, CLONE_PARTS, cloneProgram(), DEPARTURE_META, isMtpeCode(), omit(), PROGRAM_META (+19 more)

### Community 41 - "Spec 002 · Modelo de contenido y API"
Cohesion: 0.12
Nodes (15): 10. Tareas, 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 8. API (esbozo) (+7 more)

### Community 42 - "ADR-005 · Concurrencia optimista en el contenido del CMS"
Cohesion: 0.29
Nodes (6): ADR-005 · Concurrencia optimista en el contenido del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 43 - "blocks-7-9.test.tsx"
Cohesion: 0.17
Nodes (14): Control, edit(), elements(), general, related, tours, Editor(), errors (+6 more)

### Community 44 - "Endpoint: `GET /api/programas/[codigo]`"
Cohesion: 0.29
Nodes (6): API · Spec 002 · Programa publicado, Cambios, Ejemplo, Endpoint: `GET /api/programas/[codigo]`, Entrada, Errores

### Community 45 - "Spec 009 · CMS: gestión de programas"
Cohesion: 0.12
Nodes (15): 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 9. UX, Datos (migración `drizzle/0003_*`, aditiva) (+7 more)

### Community 46 - "editor.test.ts"
Cohesion: 0.22
Nodes (10): 5. Inventario de reutilización, Completeness, completeness(), CompletenessInput, ListKind, full, conn(), NOW (+2 more)

### Community 47 - "batch.ts"
Cohesion: 0.13
Nodes (23): Ejemplo, Entrada, Errores, Respuesta correcta, Server action: `createDeparturesAction(mtpeCode, dates, data, publish)`, bump(), CONFLICT, createDepartures() (+15 more)

### Community 48 - "UX · Gestión de programas y salidas"
Cohesion: 0.14
Nodes (13): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Editor (08–16, T16–T18) (+5 more)

### Community 49 - "guard.test.ts"
Cohesion: 0.14
Nodes (6): checkProgram(), config, NO_STORE, proxy(), fetchMock, unavailable()

### Community 50 - "requireRole"
Cohesion: 0.17
Nodes (16): Ejemplo, Entrada, Errores, Respuesta correcta, Server action: `cloneProgramAction(id, mtpeCode)`, FORBIDDEN, actor(), assignPromotion() (+8 more)

### Community 51 - "_editor/editor.tsx"
Cohesion: 0.11
Nodes (22): Block8(), Content, DraftGroup, Drafts, GeneralGroup, Group, groups, positions (+14 more)

### Community 52 - "scripts"
Cohesion: 0.14
Nodes (14): scripts, admin:create, build, check, db:generate, db:migrate, dev, dup (+6 more)

### Community 53 - "[id]/page.tsx"
Cohesion: 0.22
Nodes (12): date, Departures(), formatDate(), price, states, EditorPage(), ProgramEditor(), Props (+4 more)

### Community 54 - "ADR-004 · Proceso diario de retirada (cron en Railway)"
Cohesion: 0.29
Nodes (6): ADR-004 · Proceso diario de retirada (cron en Railway), Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 55 - "UX · Detalle del programa"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, UX · Detalle del programa

### Community 56 - "validate.ts"
Cohesion: 0.15
Nodes (21): ascii(), BLOCKED_V4, ebmlDocType(), ftypBrand(), GLOBAL_V6, ImageMime, ipv6Groups(), isMp4() (+13 more)

### Community 57 - "retire-departures.ts"
Cohesion: 0.20
Nodes (8): ADR-0004, Entity, errorCode(), LOCK_KEY, main(), retire(), ADR-0005, Tx

### Community 58 - "admin/page.test.tsx"
Cohesion: 0.17
Nodes (13): BoardControls(), BoardRetry(), BoardTabs(), labels, monthLabel, tabs, DepartureList(), AdminPage() (+5 more)

### Community 59 - "package.json"
Cohesion: 0.17
Nodes (11): tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3, @types/react@^19, engines, node, name, private, version (+3 more)

### Community 60 - "schema.ts"
Cohesion: 0.08
Nodes (20): programRelated, sessions, zones, AUDIT_COLUMNS, CATALOG_COLUMNS, ColumnRow, columnTypes(), enumValues() (+12 more)

### Community 61 - "automatizaciones/page.test.tsx"
Cohesion: 0.16
Nodes (14): AutomationHistory(), AutomationsPage(), date, headings, instant, departure, earlierQuota, earlierRetirement (+6 more)

### Community 62 - "departures-calendar.test.tsx"
Cohesion: 0.22
Nodes (8): button(), ButtonProps, Departure, excluded, february, january, Props, props

### Community 63 - "program-detail-sections.tsx"
Cohesion: 0.24
Nodes (15): vitest, detailLink, DetailPhoto(), DetailSections(), DetailTable(), SectionProps, photo, VisualResource() (+7 more)

### Community 64 - "blog-html.ts"
Cohesion: 0.14
Nodes (23): ADR-0006, clean(), decodeEntities(), divContent(), Draft, elementText(), extractMegaBlogPosts(), finish() (+15 more)

### Community 65 - "storage.ts"
Cohesion: 0.18
Nodes (19): Módulos, @aws-sdk/client-s3, assertKey(), connection(), createVideoUploadUrl(), deleteMediaObject(), headAndSniffObject(), httpsBase() (+11 more)

### Community 66 - "catalogs.ts"
Cohesion: 0.08
Nodes (25): Lecturas de servidor (RSC), submit(), BaseItem, CatalogInput, CatalogKind, CatalogRow, code(), color() (+17 more)

### Community 68 - "overrides"
Cohesion: 0.67
Nodes (3): esbuild, overrides, @esbuild-kit/core-utils

### Community 69 - "shell.test.tsx"
Cohesion: 0.27
Nodes (11): AdminLayout(), metadata, SessionShell(), ProgramSearch(), CmsShell(), focusContent(), navigation, RetirementBadge() (+3 more)

### Community 70 - "formatMtpe"
Cohesion: 0.16
Nodes (20): DuplicateDeparture(), Program, control, errors, Field, modal, reasons, secondary (+12 more)

### Community 71 - "export.ts"
Cohesion: 0.16
Nodes (20): itineraryDays, programListItems, airlines, categories, countries, hexColor(), hotelCategories, origins (+12 more)

### Community 72 - "program-detail.tsx"
Cohesion: 0.15
Nodes (15): 10. Tareas, 5. Inventario de reutilización, ProgramActionBar(), ProgramActionBarProps, button(), Control, ProgramCardImage, AgencyContact (+7 more)

### Community 73 - "programs.test.ts"
Cohesion: 0.22
Nodes (8): stateChanges, cruiseLines, admin, allPrograms(), db(), ids, PERU, session

### Community 74 - "block-4.tsx"
Cohesion: 0.24
Nodes (9): blockInput, requiredText, DraftTour, Tour, ToursData, Program, RelatedData, BlockEditing (+1 more)

### Community 75 - "content/rules.ts"
Cohesion: 0.23
Nodes (16): Módulos (servidor, `src/lib/content`, solo servidor salvo `paste.ts` y `completeness`), automationLog(), BoardGroup, indicators(), load(), money(), now(), retiringSoonCount() (+8 more)

### Community 76 - "catalog.ts"
Cohesion: 0.10
Nodes (21): Spec 002 · Ajustes P2 integrados, Datos (migración `drizzle/0005_*`, aditiva), GET(), get(), server, audit(), contentState, listItemKind (+13 more)

### Community 77 - "Spec 005 · Medios y promoción"
Cohesion: 0.13
Nodes (19): 5. Inventario de reutilización, 10. Tareas, 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 6. Diseño, 7. Complejidad justificada, 8. API (esbozo; detalle en `api.md`) (+11 more)

### Community 78 - "serializeProgram"
Cohesion: 0.22
Nodes (19): Respuesta correcta (`200`), 2. Requisitos, Módulos, 10. Tareas, 5. Inventario de reutilización, Contrato de datos, listPrograms(), amount() (+11 more)

### Community 79 - "ProgramJson"
Cohesion: 0.14
Nodes (22): 10. Tareas, 1. Problema y objetivo, 2. Requisitos, 3. No debe cambiar, 4. Fuera de alcance, 7. Complejidad justificada, 8. Contrato de componente (sin endpoints nuevos), 9. UX (+14 more)

### Community 80 - "react"
Cohesion: 0.13
Nodes (21): react, react-dom, DetailFocus(), heading(), mount(), ProgramError(), ProgramNotFound(), metadata (+13 more)

### Community 81 - "6. Diseño"
Cohesion: 0.29
Nodes (7): 6. Diseño, Contrato de datos, Mapa de código, Módulos, Permisos, Prerrequisitos (decisiones del Board aprobadas el 2026-12-05 · `task_059881548a11`, `gate_b1930816f89a`), Tests

### Community 82 - "dependencies"
Cohesion: 0.20
Nodes (10): dependencies, @aws-sdk/client-s3@3.1185.0, @aws-sdk/s3-request-presigner@3.1185.0, drizzle-orm@0.45.4, next@16.4.6, pg@8.23.1, react@19.3.0, react-dom@19.3.0 (+2 more)

### Community 83 - "session.ts"
Cohesion: 0.18
Nodes (15): LOGIN_PATH, createSession(), Db, deleteSession(), hashToken(), Role, Session, ADR-0003 (+7 more)

### Community 84 - "public-detail.ts"
Cohesion: 0.13
Nodes (32): 3. No debe cambiar, 10. Tareas, 1. Problema y objetivo, 2. Requisitos, 3. No debe cambiar, 6. Diseño, 7. Complejidad justificada, 8. Contrato de ruta (sin endpoint JSON nuevo) (+24 more)

### Community 85 - "promotions.ts"
Cohesion: 0.12
Nodes (17): upsertPromotion(), departures, programs, CONFLICT, isDate(), parsePromotionInput(), PromotionInput, conn() (+9 more)

### Community 86 - "UX · Card del programa"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, UX · Card del programa

### Community 87 - "blocks-4-6.test.tsx"
Cohesion: 0.22
Nodes (7): reviewTable(), editorForm(), FormProps, hotels, itinerary, rates, refresh

### Community 88 - "_catalogos/editor.tsx"
Cohesion: 0.11
Nodes (31): allowed(), upsertCatalogItemAction(), CatalogAlert(), CatalogEditor(), close(), fail(), open(), remove() (+23 more)

### Community 89 - "public-catalog.test.ts"
Cohesion: 0.18
Nodes (10): CATALOG_PAGE_SIZE, conn(), DEFAULT, Departure, departure(), NOW, program(), QUERIES (+2 more)

### Community 90 - "public-catalog-params.ts"
Cohesion: 0.19
Nodes (19): CatalogPage(), CatalogFilters(), follow(), navigate(), submit(), durations, sorts, facets (+11 more)

### Community 91 - "admin-create.test.ts"
Cohesion: 0.15
Nodes (14): 6. Diseño, db, dbUrl, Run, server, authenticate(), COOKIE, LoginState (+6 more)

### Community 92 - "ADR-003 · Sesiones y hash de contraseñas del CMS"
Cohesion: 0.29
Nodes (6): ADR-003 · Sesiones y hash de contraseñas del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-11-28), Impacto por agente, Motivo y trade-offs

### Community 93 - "salidas/actions.ts"
Cohesion: 0.12
Nodes (35): Cambios, 8. API (esbozo · Server Actions, nada público nuevo), BatchDialog(), reload(), submit(), admitted(), allowed(), assignPromotionAction() (+27 more)

### Community 94 - "Specs 003 y 004 · Parte 2 · Ola 3 integrada en Windows"
Cohesion: 0.50
Nodes (4): Decisiones del Board, Evidencia local del 6 de diciembre de 2026, QA pendiente, Specs 003 y 004 · Parte 2 · Ola 3 integrada en Windows

### Community 95 - "admin/page.test.tsx"
Cohesion: 0.16
Nodes (12): component(), confirmation, counts, editor(), elements(), Event, html(), page() (+4 more)

### Community 96 - "block-6.tsx"
Cohesion: 0.20
Nodes (14): BlockField(), PasteRows, Block6(), Hotel, hotelFields, Price, priceAmount(), priceFields (+6 more)

### Community 97 - "program-media.ts"
Cohesion: 0.07
Nodes (29): banners, bannerSlot, blogPosts, blogSyncRuns, contentState, mediaAssets, mediaFolder, mediaKind (+21 more)

### Community 98 - "program-detail.tsx"
Cohesion: 0.13
Nodes (19): 6. Diseño, Mapa de código, Módulos, Permisos, Prerrequisitos (decisiones del Board aprobadas el 2026-12-05 · `task_059881548a11`, `gate_b1930816f89a`), Tests, countLabel(), Departure (+11 more)

### Community 99 - "Specs 003 y 004 · Parte 1 · Ola 2 integrada en Windows"
Cohesion: 0.67
Nodes (3): Ajustes de revisión, Evidencia local del 5 de diciembre de 2026, Specs 003 y 004 · Parte 1 · Ola 2 integrada en Windows

### Community 100 - "media/rules.ts"
Cohesion: 0.19
Nodes (12): 2. Requisitos, objectKey(), BannerRuleInput, BannerSlot, isBannerActive(), isCountdownActive(), isMediaFolder(), MEDIA_FOLDERS (+4 more)

### Community 101 - "next"
Cohesion: 0.19
Nodes (5): nextConfig, r2PublicBaseUrl, next, metadata, register()

### Community 102 - "Specs 003 y 004 · Parte 1 integrada en Windows"
Cohesion: 0.67
Nodes (3): Ajustes de revisión de 004 T5, Evidencia local del 5 de diciembre de 2026, Specs 003 y 004 · Parte 1 integrada en Windows

### Community 103 - "departures.test.ts"
Cohesion: 0.19
Nodes (11): programId(), quotaHistory, db(), departure(), history(), MARCH, rows(), server (+3 more)

### Community 104 - "API · Spec 005 · Medios, banners y Mega Blog"
Cohesion: 0.17
Nodes (12): API · Spec 005 · Medios, banners y Mega Blog, Cambios, Eliminación en dos pasos · `src/lib/content/delete.ts`, Endpoint: `POST /api/admin/medios/imagen`, Entrada (`multipart/form-data`), Errores, Lecturas para Server Components (sin endpoint HTTP público adicional), Respuesta correcta (`201`) (+4 more)

### Community 105 - "Spec 009 · Ola 5 · T19 integrada en Windows"
Cohesion: 0.67
Nodes (3): Ajustes de revisión de T19, Evidencia local del 5 de diciembre de 2026, Spec 009 · Ola 5 · T19 integrada en Windows

### Community 106 - "validateSessionToken"
Cohesion: 0.32
Nodes (9): login(), errorMessages, LoginForm(), instant, LoginPage(), getCookie, useLoginActionState, SESSION_COOKIE (+1 more)

### Community 107 - "optimize.ts"
Cohesion: 0.22
Nodes (6): sharp@0.35.6, sharp, OptimizedImage, optimizeImage(), FOLDER_PROFILES, MediaFolder

### Community 108 - "ADR-006 · Dependencias para optimización y subida de medios"
Cohesion: 0.29
Nodes (6): ADR-006 · Dependencias para optimización y subida de medios, Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-05), Impacto por agente, Motivo y trade-offs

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

### Community 120 - "loadPublishedCatalogSnapshot"
Cohesion: 0.27
Nodes (8): HEAD(), probe(), head(), snapshot, byProgram(), loadPublishedCatalogSnapshot(), now(), parsePublicProgramCode()

### Community 121 - "board.test.ts"
Cohesion: 0.20
Nodes (7): conn(), EXPECTED, FIXTURE, ids, NOW, program, root

### Community 122 - "UX · Medios y promoción"
Cohesion: 0.22
Nodes (9): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Decisiones del Board aprobadas (2026-12-05, `gate_a83aaa1018d1`) (+1 more)

### Community 123 - "admin-create.ts"
Cohesion: 0.31
Nodes (7): AdminCreateError, causeCode(), Code, createAdmin(), LOCK_KEY, main(), users

### Community 124 - "block-4.tsx"
Cohesion: 0.28
Nodes (8): Block4(), groups, IncludesData, ListKind, Mode, modes, Preview(), ResourceEditor()

### Community 125 - "Parte 2 · Catálogo público"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Parte 2 · Catálogo público

### Community 126 - "Parte 2 · Ruta pública del detalle"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Parte 2 · Ruta pública del detalle

### Community 128 - "export.test.ts"
Cohesion: 0.40
Nodes (3): ProgramRows, clock, rows

### Community 129 - "Spec 005 · Ola 2 integrada en Windows"
Cohesion: 0.50
Nodes (4): Ajustes P2 y backlog, Evidencia local del 6 de diciembre de 2026, Pendientes de las olas siguientes, Spec 005 · Ola 2 integrada en Windows

## Knowledge Gaps
- **18 isolated node(s):** `BACKUP_ARCHIVE`, `PGCONNECT_TIMEOUT`, `ADR-0004`, `ADR-0005`, `ADR-0005` (+13 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 838 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **17 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `program-detail-sections.tsx` to `export.test.ts`, `devDependencies`, `blocks.ts`, `block-5.tsx`, `retire-departures.test.ts`, `vista-previa/page.tsx`, `delete.test.ts`, `public-catalog.ts`, `getDb`, `programas/page.test.tsx`, `blocks-7-9.test.tsx`, `editor.test.ts`, `guard.test.ts`, `requireRole`, `validate.ts`, `package.json`, `schema.ts`, `automatizaciones/page.test.tsx`, `departures-calendar.test.tsx`, `blog-html.ts`, `storage.ts`, `catalogs.ts`, `shell.test.tsx`, `program-detail.tsx`, `programs.test.ts`, `content/rules.ts`, `catalog.ts`, `serializeProgram`, `react`, `session.ts`, `promotions.ts`, `blocks-4-6.test.tsx`, `_catalogos/editor.tsx`, `public-catalog.test.ts`, `public-catalog-params.ts`, `admin-create.test.ts`, `salidas/actions.ts`, `admin/page.test.tsx`, `program-media.ts`, `program-detail.tsx`, `media/rules.ts`, `next`, `departures.test.ts`, `validateSessionToken`, `optimize.ts`, `loadPublishedCatalogSnapshot`, `board.test.ts`?**
  _High betweenness centrality (0.097) - this node is a cross-community bridge._
- **What connects `BACKUP_ARCHIVE`, `PGCONNECT_TIMEOUT`, `ADR-0004` to the rest of the system?**
  _18 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `[NOMBRE DEL PROYECTO]` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._
- **Why does `getDb()` connect `getDb` to `blocks.ts`, `departures.ts`, `parseMtpe`, `delete.test.ts`, `delete.ts`, `public-catalog.ts`, `programs.ts`, `editor.test.ts`, `batch.ts`, `[id]/page.tsx`, `retire-departures.ts`, `admin/page.test.tsx`, `schema.ts`, `catalogs.ts`, `export.ts`, `programs.test.ts`, `content/rules.ts`, `catalog.ts`, `serializeProgram`, `session.ts`, `public-detail.ts`, `promotions.ts`, `_catalogos/editor.tsx`, `public-catalog.test.ts`, `admin-create.test.ts`, `salidas/actions.ts`, `program-media.ts`, `departures.test.ts`, `validateSessionToken`, `loadPublishedCatalogSnapshot`, `board.test.ts`, `admin-create.ts`?**
  _High betweenness centrality (0.089) - this node is a cross-community bridge._
- **Should `Runbook` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._
- **Why does `Estado del proyecto` connect `Estado del proyecto` to `Spec 005 · Ola 2 integrada en Windows`, `Specs 003 y 004 · Parte 1 · Ola 2 integrada en Windows`, `Specs 003 y 004 · Parte 1 integrada en Windows`, `Spec 009 · Ola 5 · T19 integrada en Windows`, `catalog.ts`, `Ajustes P2 integrados en Windows`, `Specs 003 y 004 · Parte 2 · Ola 1 integrada en Windows`, `Spec 005 · Ola 1 integrada en Windows`, `Specs 003 y 004 · Parte 2 · Ola 2 integrada en Windows`, `Spec 009 · Ola 4 integrada en Windows`, `Spec 009 · Ola 5 · T17 y T18 integradas en Windows`, `Spec 009 · Ola 2 integrada en Windows`, `Spec 009 · Ola 3 integrada en Windows`, `Spec 009 · Ajustes P2 de la Ola 3 integrados en Windows`, `Spec 009 · Ola 5 · Fix QA-O4-01 integrado en Windows`, `Specs 003 y 004 · Parte 1 · Ola 1 integrada en Windows`, `Specs 003 y 004 · Parte 2 · Ola 3 integrada en Windows`?**
  _High betweenness centrality (0.058) - this node is a cross-community bridge._
- **Should `Funcionales` be split into smaller, more focused modules?**
  _Cohesion score 0.08695652173913043 - nodes in this community are weakly interconnected._