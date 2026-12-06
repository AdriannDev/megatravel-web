# Graph Report - Megatravel-Windows  (2026-12-06)

## Corpus Check
- 218 files · ~204,440 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 6, .toml 1, .example 1)

## Summary
- 1785 nodes · 4224 edges · 114 communities (99 shown, 15 thin omitted)
- Extraction: 90% EXTRACTED · 10% INFERRED · 0% AMBIGUOUS · INFERRED: 405 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `585458c2`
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
- batch.test.ts
- delete.test.ts
- programas/actions.ts
- delete.ts
- public-catalog.ts
- schema.ts
- programas/page.tsx
- Parte 2 · Página pública de listado, buscador y filtros
- programs.ts
- Spec 002 · Modelo de contenido y API
- ADR-005 · Concurrencia optimista en el contenido del CMS
- blocks-7-9.test.tsx
- Endpoint: `GET /api/programas/[codigo]`
- Spec 009 · CMS: gestión de programas
- editor.ts
- batch.ts
- UX · Gestión de programas y salidas
- next
- dal.ts
- _editor/editor.tsx
- scripts
- departures.tsx
- ADR-004 · Proceso diario de retirada (cron en Railway)
- UX · Detalle del programa
- validate.ts
- retire-departures.ts
- admin/page.test.tsx
- package.json
- promotions.ts
- automatizaciones/page.test.tsx
- departures-calendar.test.tsx
- program-detail-sections.tsx
- blog-html.ts
- eslint
- drizzle-orm
- drizzle-kit
- overrides
- programas/page.test.tsx
- formatMtpe
- Server action: `createDeparturesAction(mtpeCode, dates, data, publish)`
- delete.tsx
- programs.test.ts
- block-4.tsx
- content/rules.ts
- taxonomy.ts
- Spec 005 · Medios y promoción
- serializeProgram
- ProgramJson
- react
- 6. Diseño
- dependencies
- tailwindcss@4.3.3
- public-detail.ts
- promotions.test.ts
- UX · Card del programa
- blocks-4-6.test.tsx
- _catalogos/editor.tsx
- public-catalog.test.ts
- public-catalog-params.ts
- admin-create.test.ts
- ADR-003 · Sesiones y hash de contraseñas del CMS
- salidas/actions.ts
- Specs 003 y 004 · Parte 2 · Ola 3 integrada en Windows
- schema.ts
- media.ts
- program-detail.tsx
- Specs 003 y 004 · Parte 1 · Ola 2 integrada en Windows
- media/rules.ts
- Specs 003 y 004 · Parte 1 integrada en Windows
- Spec 009 · Ola 5 · T19 integrada en Windows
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

## God Nodes (most connected - your core abstractions)
1. `getDb()` - 96 edges
2. `react` - 59 edges
3. `vitest` - 58 edges
4. `next` - 51 edges
5. `drizzle-orm` - 42 edges
6. `ProgramJson` - 38 edges
7. `formatMtpe()` - 36 edges
8. `redactDbErrors()` - 36 edges
9. `verifySession()` - 33 edges
10. `Estado del proyecto` - 30 edges

## Surprising Connections (you probably didn't know these)
- `Evidencia local del 6 de diciembre de 2026` --references--> `getPublishedProgramDetail()`  [INFERRED]
  docs/estado.md → src/lib/content/public-detail.ts
- `Contrato de datos` --references--> `ProgramDetail()`  [INFERRED]
  docs/specs/004-web-detalle-programa/spec.md → src/components/programs/program-detail.tsx
- `Permisos` --references--> `verifySession()`  [INFERRED]
  docs/specs/004-web-detalle-programa/spec.md → src/lib/auth/dal.ts
- `7. Complejidad justificada` --references--> `visualResource()`  [INFERRED]
  docs/specs/004-web-detalle-programa/spec.md → src/lib/content/embed.ts
- `3. No debe cambiar` --references--> `ProgramJson`  [INFERRED]
  docs/specs/009-cms-gestion-programas/spec.md → src/lib/content/export.ts

## Import Cycles
- 2-file cycle: `src/db/schema/catalog.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts`
- 3-file cycle: `src/db/schema.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts -> src/db/schema.ts`
- 3-file cycle: `src/db/schema.ts -> src/db/schema/media.ts -> src/db/schema/catalog.ts -> src/db/schema.ts`

## Communities (114 total, 15 thin omitted)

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
Nodes (12): devDependencies, jscpd@^5, knip@^6, @types/node@^24, @types/react@^19, typescript@^5, vitest@^5, jscpd (+4 more)

### Community 20 - "blocks.ts"
Cohesion: 0.06
Nodes (30): Ejemplo, Entrada, Errores, Respuesta correcta, Server action: `saveBlockAction(programId, version, block, rows)`, BAD, Block, blockAction() (+22 more)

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
Cohesion: 0.13
Nodes (20): API · Spec 001b · Sesiones, login y logout del CMS, Cambios, DAL (solo servidor): `src/lib/auth/dal.ts`, Errores y mensajes exactos, Server Action: `login(prevState, formData)`, Server Action: `logout()`, 10. Tareas, 1. Problema y objetivo (+12 more)

### Community 25 - "block-5.tsx"
Cohesion: 0.16
Nodes (18): Block5(), moveDay(), PasteDialog(), PasteRows, reviewItinerary(), validDay(), Hotel, hotelFields (+10 more)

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
Cohesion: 0.10
Nodes (23): getDb(), columnTypes(), enumValues(), insertUser(), BAD, CONFLICT, countOrNull(), createDeparture() (+15 more)

### Community 31 - "vista-previa/page.tsx"
Cohesion: 0.16
Nodes (18): 5. Inventario de reutilización, 3. No debe cambiar, CataloguePreview(), instant, PreviewData, PreviewPage(), ProgramPreview(), Props (+10 more)

### Community 32 - "batch.test.ts"
Cohesion: 0.13
Nodes (18): QuickAdd(), submit(), createDeparturesAction(), admin, all(), COMMON, Created, pg() (+10 more)

### Community 33 - "delete.test.ts"
Cohesion: 0.18
Nodes (12): previewDelete(), maintenance, NEW_LEAVES, Preview, preview(), PROGRAM_CASCADE, [program, departure, country, promotion], q() (+4 more)

### Community 34 - "programas/actions.ts"
Cohesion: 0.17
Nodes (26): actor(), administrador(), cloneProgramAction(), confirmDelete(), createDeparture(), createProgram(), FORBIDDEN, reviewQuota() (+18 more)

### Community 35 - "delete.ts"
Cohesion: 0.14
Nodes (20): batchCascade(), batchKey(), Cascade, cascade(), confirmDelete(), confirmDeleteDepartures(), CONFLICT, ENTITIES (+12 more)

### Community 36 - "public-catalog.ts"
Cohesion: 0.14
Nodes (18): filters, render(), snapshot, byProgram(), CatalogEntry, DEPARTURE_COLUMNS, facetsOf(), filterCatalogSnapshot() (+10 more)

### Community 37 - "schema.ts"
Cohesion: 0.12
Nodes (23): ADR-0003, authenticate(), COOKIE, login(), LoginState, attempt(), failedAttempts(), form() (+15 more)

### Community 38 - "programas/page.tsx"
Cohesion: 0.21
Nodes (12): price, ProgramList(), ProgramsPage(), ProgramsView(), Props, states, fields, NewProgram() (+4 more)

### Community 39 - "Parte 2 · Página pública de listado, buscador y filtros"
Cohesion: 0.14
Nodes (21): 1. Problema y objetivo, 2. Requisitos, 4. Fuera de alcance y dependencias, 6. Diseño, 7. Complejidad justificada, 8. Contrato HTTP / URL (sin endpoint JSON nuevo), 9. UX, Contrato de datos y parámetros de URL (+13 more)

### Community 40 - "programs.ts"
Cohesion: 0.09
Nodes (17): CONFLICT, CREATE_FIELDS, DbTx, DUPLICATE_CODE, Editable, FIELDS, integer(), INVALID (+9 more)

### Community 41 - "Spec 002 · Modelo de contenido y API"
Cohesion: 0.12
Nodes (15): 10. Tareas, 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 8. API (esbozo) (+7 more)

### Community 42 - "ADR-005 · Concurrencia optimista en el contenido del CMS"
Cohesion: 0.29
Nodes (6): ADR-005 · Concurrencia optimista en el contenido del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 43 - "blocks-7-9.test.tsx"
Cohesion: 0.18
Nodes (14): BlockField(), Block6(), priceAmount(), RowTable(), Block7(), Block8(), Block9(), Control (+6 more)

### Community 44 - "Endpoint: `GET /api/programas/[codigo]`"
Cohesion: 0.29
Nodes (6): API · Spec 002 · Programa publicado, Cambios, Ejemplo, Endpoint: `GET /api/programas/[codigo]`, Entrada, Errores

### Community 45 - "Spec 009 · CMS: gestión de programas"
Cohesion: 0.12
Nodes (15): 10. Tareas, 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 9. UX (+7 more)

### Community 46 - "editor.ts"
Cohesion: 0.12
Nodes (15): EditorPage(), ProgramEditor(), Props, listPromotions(), Completeness, completeness(), CompletenessInput, ListKind (+7 more)

### Community 47 - "batch.ts"
Cohesion: 0.17
Nodes (18): bump(), CONFLICT, createDeparturesByCode(), lock(), parseQuickDepartures(), QUICK_ADD_REASON, quickAdd(), retireDepartures() (+10 more)

### Community 48 - "UX · Gestión de programas y salidas"
Cohesion: 0.14
Nodes (13): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Editor (08–16, T16–T18) (+5 more)

### Community 49 - "next"
Cohesion: 0.05
Nodes (40): API · Spec 005 · Medios, banners y Mega Blog, Cambios, Eliminación en dos pasos · `src/lib/content/delete.ts`, Endpoint: `POST /api/admin/medios/imagen`, Entrada (`multipart/form-data`), Errores, Lecturas para Server Components (sin endpoint HTTP público adicional), Respuesta correcta (`201`) (+32 more)

### Community 50 - "dal.ts"
Cohesion: 0.14
Nodes (23): allowed(), FORBIDDEN, revokeAllSessionsAsAdmin(), actor(), assignPromotion(), FORBIDDEN, upsertPromotion(), ForbiddenError (+15 more)

### Community 51 - "_editor/editor.tsx"
Cohesion: 0.10
Nodes (28): Content, DraftGroup, Drafts, Editor(), errors, GeneralGroup, Group, groups (+20 more)

### Community 52 - "scripts"
Cohesion: 0.14
Nodes (14): scripts, admin:create, build, check, db:generate, db:migrate, dev, dup (+6 more)

### Community 53 - "departures.tsx"
Cohesion: 0.27
Nodes (10): InlineEdit(), cancel(), close(), submit(), validate(), date, Departures(), formatDate() (+2 more)

### Community 54 - "ADR-004 · Proceso diario de retirada (cron en Railway)"
Cohesion: 0.29
Nodes (6): ADR-004 · Proceso diario de retirada (cron en Railway), Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 55 - "UX · Detalle del programa"
Cohesion: 0.12
Nodes (16): 1. Objetivo y flujo, 1. Objetivo y flujo, 2. Componentes y tokens, 2. Componentes y tokens, 3. Responsive, 3. Responsive, 4. Estados y casos extremos, 4. Estados y casos extremos (+8 more)

### Community 56 - "validate.ts"
Cohesion: 0.13
Nodes (25): ascii(), BLOCKED_V4, ebmlDocType(), ftypBrand(), GLOBAL_V6, ImageMime, ipv6Groups(), isFolderObjectKey() (+17 more)

### Community 57 - "retire-departures.ts"
Cohesion: 0.14
Nodes (12): ADR-0004, Entity, errorCode(), LOCK_KEY, main(), retire(), ADR-0005, Tx (+4 more)

### Community 58 - "admin/page.test.tsx"
Cohesion: 0.10
Nodes (25): BoardControls(), BoardRetry(), BoardTabs(), labels, monthLabel, tabs, DepartureList(), AdminPage() (+17 more)

### Community 59 - "package.json"
Cohesion: 0.20
Nodes (9): @tailwindcss/turbopack@4.3.3, @types/react-dom@^19, engines, node, name, private, version, @tailwindcss/turbopack (+1 more)

### Community 60 - "promotions.ts"
Cohesion: 0.25
Nodes (8): VALIDATION, CONFLICT, isDate(), parsePromotionInput(), PromotionInput, Target, ADR-0005, upsertPromotion()

### Community 61 - "automatizaciones/page.test.tsx"
Cohesion: 0.16
Nodes (13): AutomationsPage(), date, headings, instant, departure, earlierQuota, earlierRetirement, html() (+5 more)

### Community 62 - "departures-calendar.test.tsx"
Cohesion: 0.22
Nodes (8): button(), ButtonProps, Departure, excluded, february, january, Props, props

### Community 63 - "program-detail-sections.tsx"
Cohesion: 0.17
Nodes (18): 2. Requisitos, 5. Inventario de reutilización, Almacenamiento R2, optimización y seguridad, Módulos, ProgramCardImage, PassengerPhoto, ProgramDetailMedia, detailLink (+10 more)

### Community 64 - "blog-html.ts"
Cohesion: 0.14
Nodes (23): ADR-0006, clean(), decodeEntities(), divContent(), Draft, elementText(), extractMegaBlogPosts(), finish() (+15 more)

### Community 65 - "eslint"
Cohesion: 0.40
Nodes (4): eslint@^9, eslint-config-next@16.4.6, eslint, eslint-config-next

### Community 66 - "drizzle-orm"
Cohesion: 0.20
Nodes (9): drizzle-orm, GET(), db(), lookup, NEW, server, sizes(), staff (+1 more)

### Community 68 - "overrides"
Cohesion: 0.67
Nodes (3): esbuild, overrides, @esbuild-kit/core-utils

### Community 69 - "programas/page.test.tsx"
Cohesion: 0.19
Nodes (11): searchProgramsAction(), ButtonProps, buttons(), confirmation, program, refresh, replace, start (+3 more)

### Community 70 - "formatMtpe"
Cohesion: 0.15
Nodes (21): DuplicateDeparture(), Program, control, errors, Field, modal, reasons, secondary (+13 more)

### Community 71 - "Server action: `createDeparturesAction(mtpeCode, dates, data, publish)`"
Cohesion: 0.18
Nodes (11): Ejemplo, Ejemplo, Entrada, Entrada, Errores, Errores, Respuesta correcta, Respuesta correcta (+3 more)

### Community 72 - "delete.tsx"
Cohesion: 0.32
Nodes (7): CascadeCounts(), DeleteProgram(), load(), labels, removeProgram(), Confirmation, ProgramListItem

### Community 73 - "programs.test.ts"
Cohesion: 0.20
Nodes (7): admin, allPrograms(), created(), db(), ids, PERU, session

### Community 74 - "block-4.tsx"
Cohesion: 0.14
Nodes (17): Block4(), groups, IncludesData, ListKind, Mode, modes, Preview(), ResourceEditor() (+9 more)

### Community 75 - "content/rules.ts"
Cohesion: 0.24
Nodes (17): 2. Requisitos, AutomationHistory(), automationLog(), fold(), listDepartures(), load(), money(), now() (+9 more)

### Community 76 - "taxonomy.ts"
Cohesion: 0.06
Nodes (43): Spec 002 · Ajustes P2 integrados, Datos (migración `drizzle/0005_*`, aditiva), Datos (migración `drizzle/0003_*`, aditiva), audit(), contentState, itineraryDays, listItemKind, money() (+35 more)

### Community 77 - "Spec 005 · Medios y promoción"
Cohesion: 0.15
Nodes (13): 10. Tareas, 1. Problema y objetivo, 4. Fuera de alcance, 6. Diseño, 7. Complejidad justificada, 8. API (esbozo; detalle en `api.md`), 9. UX, Fuentes (consultadas el 2026-12-05) (+5 more)

### Community 78 - "serializeProgram"
Cohesion: 0.24
Nodes (18): Respuesta correcta (`200`), 2. Requisitos, Módulos, 10. Tareas, 5. Inventario de reutilización, Contrato de datos, listPrograms(), amount() (+10 more)

### Community 79 - "ProgramJson"
Cohesion: 0.11
Nodes (30): 1. Problema y objetivo, 2. Requisitos, 3. No debe cambiar, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada (+22 more)

### Community 80 - "react"
Cohesion: 0.10
Nodes (28): react, react-dom, vitest, DetailFocus(), heading(), mount(), ProgramError(), ProgramNotFound() (+20 more)

### Community 81 - "6. Diseño"
Cohesion: 0.29
Nodes (7): 6. Diseño, Contrato de datos, Mapa de código, Módulos, Permisos, Prerrequisitos (decisiones del Board aprobadas el 2026-12-05 · `task_059881548a11`, `gate_b1930816f89a`), Tests

### Community 82 - "dependencies"
Cohesion: 0.29
Nodes (7): dependencies, drizzle-orm@0.45.4, next@16.4.6, pg@8.23.1, react@19.3.0, react-dom@19.3.0, pg

### Community 84 - "public-detail.ts"
Cohesion: 0.06
Nodes (50): 10. Tareas, 1. Problema y objetivo, 2. Requisitos, 4. Fuera de alcance y dependencias, 6. Diseño, 7. Complejidad justificada, 8. Contrato de ruta (sin endpoint JSON nuevo), 9. UX (+42 more)

### Community 85 - "promotions.test.ts"
Cohesion: 0.08
Nodes (18): GET(), get(), server, TABS, conn(), EXPECTED, FIXTURE, ids (+10 more)

### Community 86 - "UX · Card del programa"
Cohesion: 0.12
Nodes (16): 1. Objetivo y flujo, 1. Objetivo y flujo, 2. Componentes y tokens, 2. Componentes y tokens, 3. Responsive, 3. Responsive, 4. Estados y casos extremos, 4. Estados y casos extremos (+8 more)

### Community 87 - "blocks-4-6.test.tsx"
Cohesion: 0.25
Nodes (6): editorForm(), FormProps, hotels, itinerary, rates, refresh

### Community 88 - "_catalogos/editor.tsx"
Cohesion: 0.07
Nodes (44): Lecturas de servidor (RSC), upsertCatalogItemAction(), CatalogAlert(), CatalogEditor(), close(), fail(), open(), remove() (+36 more)

### Community 89 - "public-catalog.test.ts"
Cohesion: 0.16
Nodes (9): conn(), DEFAULT, Departure, departure(), NOW, program(), QUERIES, reset() (+1 more)

### Community 90 - "public-catalog-params.ts"
Cohesion: 0.13
Nodes (24): CatalogLoading(), CatalogPage(), HomePage(), HomePageProps, metadata, CatalogFilters(), follow(), navigate() (+16 more)

### Community 91 - "admin-create.test.ts"
Cohesion: 0.13
Nodes (16): AdminCreateError, causeCode(), Code, createAdmin(), LOCK_KEY, main(), db, dbUrl (+8 more)

### Community 92 - "ADR-003 · Sesiones y hash de contraseñas del CMS"
Cohesion: 0.29
Nodes (6): ADR-003 · Sesiones y hash de contraseñas del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-11-28), Impacto por agente, Motivo y trade-offs

### Community 93 - "salidas/actions.ts"
Cohesion: 0.27
Nodes (20): Cambios, 8. API (esbozo · Server Actions, nada público nuevo), BatchDialog(), reload(), submit(), admitted(), allowed(), assignPromotionAction() (+12 more)

### Community 94 - "Specs 003 y 004 · Parte 2 · Ola 3 integrada en Windows"
Cohesion: 0.50
Nodes (4): Decisiones del Board, Evidencia local del 6 de diciembre de 2026, QA pendiente, Specs 003 y 004 · Parte 2 · Ola 3 integrada en Windows

### Community 95 - "schema.ts"
Cohesion: 0.13
Nodes (17): CHILD_META, ChildTable, CLONE_PARTS, cloneProgram(), DEPARTURE_META, isMtpeCode(), omit(), parseMtpeCode() (+9 more)

### Community 97 - "media.ts"
Cohesion: 0.08
Nodes (21): ADR-0005, banners, bannerSlot, blogPosts, blogSyncRuns, contentState, mediaAssets, mediaFolder (+13 more)

### Community 98 - "program-detail.tsx"
Cohesion: 0.16
Nodes (23): 10. Tareas, Tests, 10. Tareas, ProgramActionBar(), ProgramActionBarProps, countLabel(), Departure, DepartureRow() (+15 more)

### Community 99 - "Specs 003 y 004 · Parte 1 · Ola 2 integrada en Windows"
Cohesion: 0.67
Nodes (3): Ajustes de revisión, Evidencia local del 5 de diciembre de 2026, Specs 003 y 004 · Parte 1 · Ola 2 integrada en Windows

### Community 100 - "media/rules.ts"
Cohesion: 0.22
Nodes (11): BannerRuleInput, BannerSlot, FOLDER_PROFILES, isBannerActive(), isCountdownActive(), isMediaFolder(), MEDIA_FOLDERS, MediaFolder (+3 more)

### Community 102 - "Specs 003 y 004 · Parte 1 integrada en Windows"
Cohesion: 0.67
Nodes (3): Ajustes de revisión de 004 T5, Evidencia local del 5 de diciembre de 2026, Specs 003 y 004 · Parte 1 integrada en Windows

### Community 105 - "Spec 009 · Ola 5 · T19 integrada en Windows"
Cohesion: 0.67
Nodes (3): Ajustes de revisión de T19, Evidencia local del 5 de diciembre de 2026, Spec 009 · Ola 5 · T19 integrada en Windows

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

## Knowledge Gaps
- **15 isolated node(s):** `ADR-0005`, `BACKUP_ARCHIVE`, `PGCONNECT_TIMEOUT`, `ADR-0005`, `ADR-0005` (+10 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 822 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **15 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `react` to `devDependencies`, `blocks.ts`, `block-5.tsx`, `retire-departures.test.ts`, `vista-previa/page.tsx`, `batch.test.ts`, `delete.test.ts`, `programas/actions.ts`, `public-catalog.ts`, `schema.ts`, `blocks-7-9.test.tsx`, `editor.ts`, `next`, `dal.ts`, `_editor/editor.tsx`, `validate.ts`, `admin/page.test.tsx`, `package.json`, `automatizaciones/page.test.tsx`, `departures-calendar.test.tsx`, `program-detail-sections.tsx`, `blog-html.ts`, `drizzle-orm`, `programas/page.test.tsx`, `programs.test.ts`, `content/rules.ts`, `taxonomy.ts`, `serializeProgram`, `public-detail.ts`, `promotions.test.ts`, `blocks-4-6.test.tsx`, `_catalogos/editor.tsx`, `public-catalog.test.ts`, `public-catalog-params.ts`, `admin-create.test.ts`, `schema.ts`, `media.ts`, `program-detail.tsx`, `media/rules.ts`?**
  _High betweenness centrality (0.105) - this node is a cross-community bridge._
- **What connects `ADR-0005`, `BACKUP_ARCHIVE`, `PGCONNECT_TIMEOUT` to the rest of the system?**
  _15 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `[NOMBRE DEL PROYECTO]` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._
- **Why does `getDb()` connect `departures.ts` to `blocks.ts`, `batch.test.ts`, `delete.test.ts`, `programas/actions.ts`, `delete.ts`, `public-catalog.ts`, `schema.ts`, `programas/page.tsx`, `programs.ts`, `editor.ts`, `batch.ts`, `next`, `dal.ts`, `retire-departures.ts`, `admin/page.test.tsx`, `promotions.ts`, `drizzle-orm`, `programs.test.ts`, `content/rules.ts`, `taxonomy.ts`, `serializeProgram`, `ProgramJson`, `public-detail.ts`, `promotions.test.ts`, `_catalogos/editor.tsx`, `public-catalog.test.ts`, `admin-create.test.ts`, `salidas/actions.ts`, `schema.ts`, `media.ts`?**
  _High betweenness centrality (0.091) - this node is a cross-community bridge._
- **Should `Runbook` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._
- **Why does `Estado del proyecto` connect `Estado del proyecto` to `Specs 003 y 004 · Parte 1 · Ola 2 integrada en Windows`, `Specs 003 y 004 · Parte 1 integrada en Windows`, `Spec 009 · Ola 5 · T19 integrada en Windows`, `taxonomy.ts`, `Ajustes P2 integrados en Windows`, `Specs 003 y 004 · Parte 2 · Ola 1 integrada en Windows`, `Spec 005 · Ola 1 integrada en Windows`, `Specs 003 y 004 · Parte 2 · Ola 2 integrada en Windows`, `Spec 009 · Ola 4 integrada en Windows`, `Spec 009 · Ola 5 · T17 y T18 integradas en Windows`, `Spec 009 · Ola 2 integrada en Windows`, `Spec 009 · Ola 3 integrada en Windows`, `Spec 009 · Ajustes P2 de la Ola 3 integrados en Windows`, `Spec 009 · Ola 5 · Fix QA-O4-01 integrado en Windows`, `Specs 003 y 004 · Parte 1 · Ola 1 integrada en Windows`, `Specs 003 y 004 · Parte 2 · Ola 3 integrada en Windows`?**
  _High betweenness centrality (0.060) - this node is a cross-community bridge._
- **Should `Funcionales` be split into smaller, more focused modules?**
  _Cohesion score 0.08695652173913043 - nodes in this community are weakly interconnected._