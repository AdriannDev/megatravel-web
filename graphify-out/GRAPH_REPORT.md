# Graph Report - Megatravel-Windows  (2026-12-05)

## Corpus Check
- 177 files · ~146,628 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 6, .toml 1, .example 1)

## Summary
- 1403 nodes · 3174 edges · 90 communities (79 shown, 11 thin omitted)
- Extraction: 93% EXTRACTED · 7% INFERRED · 0% AMBIGUOUS · INFERRED: 225 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `0eecbb1d`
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
- programas/page.test.tsx
- ci.yml
- Spec 001b · Datos y acceso al CMS
- block-6.tsx
- Estado del proyecto
- retire-departures.test.ts
- backup.sh
- diseno/README.md
- departures.ts
- drizzle-orm
- salidas/actions.ts
- delete.test.ts
- programas/actions.ts
- delete.ts
- board.ts
- login/actions.ts
- catalogs.ts
- export.ts
- programs.ts
- Spec 002 · Modelo de contenido y API
- ADR-005 · Concurrencia optimista en el contenido del CMS
- blocks-7-9.test.tsx
- Endpoint: `GET /api/programas/[codigo]`
- Spec 009 · CMS: gestión de programas
- editor.ts
- batch.ts
- UX · Gestión de programas y salidas
- session.ts
- dal.ts
- _editor/editor.tsx
- scripts
- batch.test.ts
- ADR-004 · Proceso diario de retirada (cron en Railway)
- block-5.tsx
- export.test.ts
- retire-departures.ts
- admin/page.tsx
- package.json
- promotions.ts
- automatizaciones/page.test.tsx
- format.ts
- Spec 004 · Web: detalle del programa (Parte 1 · componente reutilizable)
- Server action: `createDeparturesAction(mtpeCode, dates, data, publish)`
- eslint
- API · Spec 009 · CMS: gestión de programas
- drizzle-kit
- overrides
- schema.test.ts
- formatMtpe
- actions.test.ts
- export.ts
- board.test.ts
- block-4.tsx
- catalogos.test.tsx
- departures.test.ts
- programs.test.ts
- block-9.tsx
- ProgramJson
- react
- departures-calendar.test.tsx
- dependencies
- tailwindcss@4.3.3
- _catalogos/editor.tsx
- promotions.test.ts
- UX · Card del programa
- blocks-4-6.test.tsx
- catalogs.test.ts
- program-card.tsx

## God Nodes (most connected - your core abstractions)
1. `getDb()` - 86 edges
2. `vitest` - 43 edges
3. `react` - 43 edges
4. `drizzle-orm` - 37 edges
5. `redactDbErrors()` - 34 edges
6. `next` - 33 edges
7. `formatMtpe()` - 31 edges
8. `verifySession()` - 29 edges
9. `isId()` - 28 edges
10. `requireRole()` - 26 edges

## Surprising Connections (you probably didn't know these)
- `1. Problema y objetivo` --references--> `ProgramJson`  [INFERRED]
  docs/specs/004-web-detalle-programa/spec.md → src/lib/content/export.ts
- `8. Contrato de componente (sin endpoints nuevos)` --references--> `ProgramJson`  [INFERRED]
  docs/specs/004-web-detalle-programa/spec.md → src/lib/content/export.ts
- `3. No debe cambiar` --references--> `ProgramJson`  [INFERRED]
  docs/specs/009-cms-gestion-programas/spec.md → src/lib/content/export.ts
- `4. Fuera de alcance` --references--> `requireRole()`  [INFERRED]
  docs/specs/001b-datos-acceso-cms/spec.md → src/lib/auth/dal.ts
- `5. Inventario de reutilización` --references--> `requireRole()`  [INFERRED]
  docs/specs/002-modelo-contenido/spec.md → src/lib/auth/dal.ts

## Import Cycles
- 2-file cycle: `src/db/schema/catalog.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts`
- 3-file cycle: `src/db/schema.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts -> src/db/schema.ts`

## Communities (90 total, 11 thin omitted)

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

### Community 22 - "programas/page.test.tsx"
Cohesion: 0.12
Nodes (21): createProgram(), price, ProgramList(), ProgramsPage(), ProgramsView(), Props, states, ButtonProps (+13 more)

### Community 23 - "ci.yml"
Cohesion: 0.07
Nodes (29): runs-on, services, steps, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, TEST_DATABASE_URL, jobs (+21 more)

### Community 24 - "Spec 001b · Datos y acceso al CMS"
Cohesion: 0.07
Nodes (33): ADR-003 · Sesiones y hash de contraseñas del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-11-28), Impacto por agente, Motivo y trade-offs, API · Spec 001b · Sesiones, login y logout del CMS, Cambios (+25 more)

### Community 25 - "block-6.tsx"
Cohesion: 0.21
Nodes (13): BlockField(), PasteRows, Block6(), Hotel, hotelFields, Price, priceAmount(), priceFields (+5 more)

### Community 26 - "Estado del proyecto"
Cohesion: 0.06
Nodes (33): Ajustes de revisión, Ajustes P2 y P3 pendientes de la Ola 4, Ajustes P2 y P3 pendientes de la Ola 5, Estado del proyecto, Evidencia local del 4 de diciembre de 2026, Evidencia local del 4 de diciembre de 2026, Evidencia local del 4 de diciembre de 2026, Evidencia local del 4 de diciembre de 2026 (+25 more)

### Community 27 - "retire-departures.test.ts"
Cohesion: 0.13
Nodes (10): db, dbUrl, departure(), fixedClock, NODE_OPTIONS, NOW, Run, server (+2 more)

### Community 28 - "backup.sh"
Cohesion: 0.50
Nodes (3): BACKUP_ARCHIVE, PGCONNECT_TIMEOUT, backup.sh script

### Community 30 - "departures.ts"
Cohesion: 0.12
Nodes (20): getDb(), BAD, CONFLICT, countOrNull(), createDeparture(), DepartureInput, Editable, isCount() (+12 more)

### Community 32 - "salidas/actions.ts"
Cohesion: 0.20
Nodes (22): Cambios, 8. API (esbozo · Server Actions, nada público nuevo), control, errors, Field, modal, reasons, BatchDialog() (+14 more)

### Community 33 - "delete.test.ts"
Cohesion: 0.12
Nodes (20): removeCatalogItem(), administrador(), confirmDelete(), previewDelete(), DeleteProgram(), load(), labels, removeProgram() (+12 more)

### Community 34 - "programas/actions.ts"
Cohesion: 0.30
Nodes (20): InlineEdit(), cancel(), close(), submit(), validate(), actor(), cloneProgramAction(), createDeparture() (+12 more)

### Community 35 - "delete.ts"
Cohesion: 0.14
Nodes (21): batchCascade(), batchKey(), Cascade, cascade(), confirmDelete(), confirmDeleteDepartures(), CONFLICT, ENTITIES (+13 more)

### Community 36 - "board.ts"
Cohesion: 0.20
Nodes (17): AutomationHistory(), date, headings, instant, timestamp, automationLog(), fold(), listDepartures() (+9 more)

### Community 37 - "login/actions.ts"
Cohesion: 0.10
Nodes (24): AdminCreateError, causeCode(), Code, createAdmin(), LOCK_KEY, main(), db, dbUrl (+16 more)

### Community 38 - "catalogs.ts"
Cohesion: 0.12
Nodes (19): Lecturas de servidor (RSC), upsertCatalogItemAction(), saveCatalog(), BaseItem, body(), CatalogInput, CatalogRow, code() (+11 more)

### Community 39 - "export.ts"
Cohesion: 0.22
Nodes (19): Respuesta correcta (`200`), 2. Requisitos, Módulos, Contrato de datos, 2. Requisitos, amount(), serializeProgram(), Clock (+11 more)

### Community 40 - "programs.ts"
Cohesion: 0.06
Nodes (34): CHILD_META, ChildTable, CLONE_PARTS, cloneProgram(), DEPARTURE_META, isMtpeCode(), omit(), parseMtpeCode() (+26 more)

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

### Community 45 - "Spec 009 · CMS: gestión de programas"
Cohesion: 0.13
Nodes (14): 10. Tareas, 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 9. UX (+6 more)

### Community 46 - "editor.ts"
Cohesion: 0.10
Nodes (15): EditorPage(), ProgramEditor(), Props, server, Completeness, completeness(), CompletenessInput, ListKind (+7 more)

### Community 47 - "batch.ts"
Cohesion: 0.18
Nodes (17): bump(), CONFLICT, createDeparturesByCode(), lock(), parseQuickDepartures(), quickAdd(), retireDepartures(), returned (+9 more)

### Community 48 - "UX · Gestión de programas y salidas"
Cohesion: 0.14
Nodes (13): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Editor (08–16, T16–T18) (+5 more)

### Community 49 - "session.ts"
Cohesion: 0.08
Nodes (28): nextConfig, next, AdminLayout(), metadata, SessionShell(), login(), errorMessages, LoginForm() (+20 more)

### Community 50 - "dal.ts"
Cohesion: 0.18
Nodes (20): allowed(), FORBIDDEN, actor(), FORBIDDEN, FORBIDDEN, ADR-0005, ForbiddenError, requireRole() (+12 more)

### Community 51 - "_editor/editor.tsx"
Cohesion: 0.09
Nodes (29): Block8(), Content, DraftGroup, Drafts, Editor(), errors, GeneralGroup, Group (+21 more)

### Community 52 - "scripts"
Cohesion: 0.14
Nodes (14): scripts, admin:create, build, check, db:generate, db:migrate, dev, dup (+6 more)

### Community 53 - "batch.test.ts"
Cohesion: 0.14
Nodes (15): QUICK_ADD_REASON, admin, all(), COMMON, Created, pg(), Preview, previewAll() (+7 more)

### Community 54 - "ADR-004 · Proceso diario de retirada (cron en Railway)"
Cohesion: 0.29
Nodes (6): ADR-004 · Proceso diario de retirada (cron en Railway), Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 55 - "block-5.tsx"
Cohesion: 0.26
Nodes (11): Block5(), moveDay(), PasteDialog(), reviewItinerary(), validDay(), reviewTable(), InvalidLine, lines() (+3 more)

### Community 56 - "export.test.ts"
Cohesion: 0.33
Nodes (4): vitest, ProgramRows, clock, rows

### Community 57 - "retire-departures.ts"
Cohesion: 0.17
Nodes (10): ADR-0004, Entity, errorCode(), LOCK_KEY, main(), retire(), ADR-0005, Tx (+2 more)

### Community 58 - "admin/page.tsx"
Cohesion: 0.09
Nodes (29): Módulos (servidor, `src/lib/content`, solo servidor salvo `paste.ts` y `completeness`), BoardControls(), BoardRetry(), BoardTabs(), labels, monthLabel, tabs, DepartureList() (+21 more)

### Community 59 - "package.json"
Cohesion: 0.20
Nodes (9): @tailwindcss/turbopack@4.3.3, @types/react-dom@^19, engines, node, name, private, version, @tailwindcss/turbopack (+1 more)

### Community 60 - "promotions.ts"
Cohesion: 0.22
Nodes (10): upsertPromotion(), departures, CONFLICT, isDate(), parsePromotionInput(), PromotionInput, Target, promotion() (+2 more)

### Community 61 - "automatizaciones/page.test.tsx"
Cohesion: 0.24
Nodes (9): AutomationsPage(), departure, earlierQuota, earlierRetirement, html(), Log, newestQuota, newestRetirement (+1 more)

### Community 62 - "format.ts"
Cohesion: 0.19
Nodes (17): 10. Tareas, Tests, countLabel(), Departure, DepartureRow(), DeparturesCalendar(), fullDate, Props (+9 more)

### Community 63 - "Spec 004 · Web: detalle del programa (Parte 1 · componente reutilizable)"
Cohesion: 0.18
Nodes (17): 10. Tareas, 1. Problema y objetivo, 2. Requisitos, 3. No debe cambiar, 4. Fuera de alcance, 7. Complejidad justificada, 8. Contrato de componente (sin endpoints nuevos), 9. UX (+9 more)

### Community 64 - "Server action: `createDeparturesAction(mtpeCode, dates, data, publish)`"
Cohesion: 0.18
Nodes (11): Ejemplo, Ejemplo, Entrada, Entrada, Errores, Errores, Respuesta correcta, Respuesta correcta (+3 more)

### Community 65 - "eslint"
Cohesion: 0.40
Nodes (4): eslint@^9, eslint-config-next@16.4.6, eslint, eslint-config-next

### Community 66 - "API · Spec 009 · CMS: gestión de programas"
Cohesion: 0.13
Nodes (14): API · Spec 009 · CMS: gestión de programas, Ejemplo, Entrada, Entrada, Errores, Errores, Respuesta correcta, Respuesta correcta (+6 more)

### Community 68 - "overrides"
Cohesion: 0.67
Nodes (3): esbuild, overrides, @esbuild-kit/core-utils

### Community 69 - "schema.test.ts"
Cohesion: 0.17
Nodes (7): AUDIT_COLUMNS, CATALOG_COLUMNS, ColumnRow, columnTypes(), insertUser(), INVALID_PHC_HASHES, PROMOTION

### Community 70 - "formatMtpe"
Cohesion: 0.11
Nodes (29): 5. Inventario de reutilización, DuplicateDeparture(), Program, QuickAdd(), submit(), secondary, BatchAction, batchActions (+21 more)

### Community 71 - "actions.test.ts"
Cohesion: 0.13
Nodes (14): attempt(), failedAttempts(), form(), jar, LOGIN_FAILED, maintenance, revokeAllSessionsAsAdmin(), sessionCount() (+6 more)

### Community 72 - "export.ts"
Cohesion: 0.06
Nodes (46): Spec 002 · Ajustes P2 integrados, Datos (migración `drizzle/0003_*`, aditiva), GET(), notFound(), get(), audit(), contentState, itineraryDays (+38 more)

### Community 73 - "board.test.ts"
Cohesion: 0.18
Nodes (7): conn(), EXPECTED, FIXTURE, ids, NOW, program, root

### Community 74 - "block-4.tsx"
Cohesion: 0.28
Nodes (8): Block4(), groups, IncludesData, ListKind, Mode, modes, Preview(), ResourceEditor()

### Community 75 - "catalogos.test.tsx"
Cohesion: 0.29
Nodes (9): country, html(), page(), CatalogPage(), CatalogRows(), catalogs, instant, CatalogKind (+1 more)

### Community 76 - "departures.test.ts"
Cohesion: 0.21
Nodes (9): programId(), db(), departure(), history(), MARCH, rows(), server, users_ (+1 more)

### Community 77 - "programs.test.ts"
Cohesion: 0.20
Nodes (7): admin, allPrograms(), created(), db(), ids, PERU, session

### Community 78 - "block-9.tsx"
Cohesion: 0.24
Nodes (8): blockInput, requiredText, DraftTour, Tour, ToursData, Program, RelatedData, control

### Community 79 - "ProgramJson"
Cohesion: 0.17
Nodes (17): 1. Problema y objetivo, 2. Requisitos, 3. No debe cambiar, 4. Fuera de alcance, 6. Diseño, 7. Complejidad justificada, 8. Contrato de componente (sin endpoints nuevos), 9. UX (+9 more)

### Community 80 - "react"
Cohesion: 0.22
Nodes (7): react, react-dom, HomePage(), ProgramActionBar(), ProgramActionBarProps, button(), Control

### Community 81 - "departures-calendar.test.tsx"
Cohesion: 0.22
Nodes (8): button(), ButtonProps, Departure, excluded, february, january, Props, props

### Community 82 - "dependencies"
Cohesion: 0.29
Nodes (7): dependencies, drizzle-orm@0.45.4, next@16.4.6, pg@8.23.1, react@19.3.0, react-dom@19.3.0, pg

### Community 84 - "_catalogos/editor.tsx"
Cohesion: 0.19
Nodes (18): CatalogAlert(), CatalogEditor(), close(), fail(), open(), remove(), requestPreview(), submit() (+10 more)

### Community 85 - "promotions.test.ts"
Cohesion: 0.18
Nodes (7): conn(), lookup, people, root, SUMMER, trip(), trips

### Community 86 - "UX · Card del programa"
Cohesion: 0.10
Nodes (16): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, UX · Card del programa (+8 more)

### Community 87 - "blocks-4-6.test.tsx"
Cohesion: 0.25
Nodes (6): editorForm(), FormProps, hotels, itinerary, rates, refresh

### Community 88 - "catalogs.test.ts"
Cohesion: 0.25
Nodes (7): db(), lookup, NEW, server, sizes(), staff, TABLES

### Community 89 - "program-card.tsx"
Cohesion: 0.39
Nodes (6): ProgramCard(), ProgramCardImage, ProgramCardProps, departure, program, render()

## Knowledge Gaps
- **15 isolated node(s):** `ADR-0005`, `BACKUP_ARCHIVE`, `PGCONNECT_TIMEOUT`, `ADR-0005`, `ADR-0005` (+10 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 677 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **11 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `getDb()` connect `departures.ts` to `blocks.ts`, `programas/page.test.tsx`, `drizzle-orm`, `salidas/actions.ts`, `delete.test.ts`, `delete.ts`, `board.ts`, `login/actions.ts`, `catalogs.ts`, `programs.ts`, `editor.ts`, `batch.ts`, `session.ts`, `dal.ts`, `batch.test.ts`, `retire-departures.ts`, `admin/page.tsx`, `promotions.ts`, `schema.test.ts`, `actions.test.ts`, `export.ts`, `board.test.ts`, `catalogos.test.tsx`, `departures.test.ts`, `programs.test.ts`, `promotions.test.ts`, `catalogs.test.ts`?**
  _High betweenness centrality (0.093) - this node is a cross-community bridge._
- **What connects `ADR-0005`, `BACKUP_ARCHIVE`, `PGCONNECT_TIMEOUT` to the rest of the system?**
  _15 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `[NOMBRE DEL PROYECTO]` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `export.test.ts` to `devDependencies`, `blocks.ts`, `programas/page.test.tsx`, `retire-departures.test.ts`, `drizzle-orm`, `delete.test.ts`, `board.ts`, `login/actions.ts`, `export.ts`, `programs.ts`, `blocks-7-9.test.tsx`, `editor.ts`, `session.ts`, `dal.ts`, `_editor/editor.tsx`, `batch.test.ts`, `block-5.tsx`, `admin/page.tsx`, `package.json`, `automatizaciones/page.test.tsx`, `format.ts`, `Spec 004 · Web: detalle del programa (Parte 1 · componente reutilizable)`, `schema.test.ts`, `formatMtpe`, `actions.test.ts`, `board.test.ts`, `catalogos.test.tsx`, `departures.test.ts`, `programs.test.ts`, `react`, `departures-calendar.test.tsx`, `promotions.test.ts`, `blocks-4-6.test.tsx`, `catalogs.test.ts`, `program-card.tsx`?**
  _High betweenness centrality (0.079) - this node is a cross-community bridge._
- **Should `Runbook` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `programas/page.test.tsx`, `block-6.tsx`, `salidas/actions.ts`, `delete.test.ts`, `board.ts`, `blocks-7-9.test.tsx`, `editor.ts`, `session.ts`, `_editor/editor.tsx`, `block-5.tsx`, `admin/page.tsx`, `package.json`, `format.ts`, `Spec 004 · Web: detalle del programa (Parte 1 · componente reutilizable)`, `formatMtpe`, `block-4.tsx`, `catalogos.test.tsx`, `block-9.tsx`, `departures-calendar.test.tsx`, `dependencies`, `_catalogos/editor.tsx`, `blocks-4-6.test.tsx`, `program-card.tsx`?**
  _High betweenness centrality (0.058) - this node is a cross-community bridge._
- **Should `Funcionales` be split into smaller, more focused modules?**
  _Cohesion score 0.08695652173913043 - nodes in this community are weakly interconnected._