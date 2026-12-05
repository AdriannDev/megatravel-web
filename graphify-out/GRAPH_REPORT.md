# Graph Report - Megatravel-Windows  (2026-12-05)

## Corpus Check
- 161 files · ~130,485 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 6, .toml 1, .example 1)

## Summary
- 1288 nodes · 2922 edges · 84 communities (73 shown, 11 thin omitted)
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 166 edges (avg confidence: 0.91)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `87fc0951`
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
- [codigo]/route.test.ts
- Estado del proyecto
- retire-departures.test.ts
- backup.sh
- diseno/README.md
- departures.ts
- drizzle-orm
- session.ts
- delete.test.ts
- programas/actions.ts
- delete.ts
- audit
- login/actions.ts
- catalogs.ts
- export.ts
- programs.ts
- Spec 002 · Modelo de contenido y API
- ADR-005 · Concurrencia optimista en el contenido del CMS
- taxonomy.ts
- Endpoint: `GET /api/programas/[codigo]`
- Spec 009 · CMS: gestión de programas
- editor.ts
- batch.ts
- UX · Gestión de programas y salidas
- session.ts
- retire-departures.ts
- blocks-7-9.test.tsx
- scripts
- schema.ts
- ADR-004 · Proceso diario de retirada (cron en Railway)
- _editor/editor.tsx
- export.test.ts
- formatMtpe
- admin/page.tsx
- package.json
- promotions.ts
- automatizaciones/page.test.tsx
- admin/page.test.tsx
- getDb
- clone.ts
- eslint
- API · Spec 009 · CMS: gestión de programas
- drizzle-kit
- overrides
- schema.test.ts
- salidas.tsx
- actions.test.ts
- catalog.ts
- board.ts
- login/actions.ts
- next
- departures.test.ts
- programs.test.ts
- Server action: `createDeparturesAction(mtpeCode, dates, data, publish)`
- programId
- vitest
- app/layout.tsx
- dependencies
- tailwindcss@4.3.3

## God Nodes (most connected - your core abstractions)
1. `getDb()` - 86 edges
2. `drizzle-orm` - 37 edges
3. `vitest` - 37 edges
4. `react` - 35 edges
5. `redactDbErrors()` - 34 edges
6. `next` - 32 edges
7. `isId()` - 28 edges
8. `verifySession()` - 27 edges
9. `requireRole()` - 26 edges
10. `formatMtpe()` - 24 edges

## Surprising Connections (you probably didn't know these)
- `Utilidades de cliente: `src/lib/content/paste.ts` (R15)` --references--> `saveBlockAction()`  [INFERRED]
  docs/specs/009-cms-gestion-programas/api.md → src/app/admin/programas/actions.ts
- `Entrada` --references--> `previewDeleteDeparturesAction()`  [INFERRED]
  docs/specs/009-cms-gestion-programas/api.md → src/app/admin/salidas/actions.ts
- `Server action: `assignPromotionAction(targets, promotionId)`` --references--> `assignPromotion()`  [INFERRED]
  docs/specs/009-cms-gestion-programas/api.md → src/lib/content/promotions.ts
- `5. Inventario de reutilización` --references--> `serializeProgram()`  [INFERRED]
  docs/specs/009-cms-gestion-programas/spec.md → src/lib/content/export.ts
- `Decisión` --references--> `isDepartureAvailable()`  [INFERRED]
  docs/arquitectura/adr/ADR-004-cron-retirada.md → src/lib/content/rules.ts

## Import Cycles
- 2-file cycle: `src/db/schema/catalog.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts`
- 3-file cycle: `src/db/schema.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts -> src/db/schema.ts`

## Communities (84 total, 11 thin omitted)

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
Cohesion: 0.07
Nodes (24): BAD, Block, blockAction(), BLOCKS, bridge(), CONFLICT, Field, id() (+16 more)

### Community 21 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib (+11 more)

### Community 22 - "programas/page.test.tsx"
Cohesion: 0.11
Nodes (23): price, ProgramList(), ProgramsPage(), ProgramsView(), Props, states, ButtonProps, buttons() (+15 more)

### Community 23 - "ci.yml"
Cohesion: 0.07
Nodes (29): runs-on, services, steps, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, TEST_DATABASE_URL, jobs (+21 more)

### Community 24 - "Spec 001b · Datos y acceso al CMS"
Cohesion: 0.09
Nodes (25): ADR-003 · Sesiones y hash de contraseñas del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-11-28), Impacto por agente, Motivo y trade-offs, API · Spec 001b · Sesiones, login y logout del CMS, Cambios (+17 more)

### Community 25 - "[codigo]/route.test.ts"
Cohesion: 0.25
Nodes (6): GET(), notFound(), get(), server, getPublishedProgramJson(), now()

### Community 26 - "Estado del proyecto"
Cohesion: 0.07
Nodes (28): Ajustes P2 y P3 pendientes de la Ola 4, Ajustes P2 y P3 pendientes de la Ola 5, Estado del proyecto, Evidencia local del 4 de diciembre de 2026, Evidencia local del 4 de diciembre de 2026, Evidencia local del 4 de diciembre de 2026, Evidencia local del 4 de diciembre de 2026, Evidencia local del 4 de diciembre de 2026 (+20 more)

### Community 27 - "retire-departures.test.ts"
Cohesion: 0.13
Nodes (10): db, dbUrl, departure(), fixedClock, NODE_OPTIONS, NOW, Run, server (+2 more)

### Community 28 - "backup.sh"
Cohesion: 0.50
Nodes (3): BACKUP_ARCHIVE, PGCONNECT_TIMEOUT, backup.sh script

### Community 30 - "departures.ts"
Cohesion: 0.13
Nodes (15): BAD, CONFLICT, countOrNull(), DepartureInput, Editable, isCount(), isoDate(), isQuota() (+7 more)

### Community 31 - "drizzle-orm"
Cohesion: 0.20
Nodes (9): drizzle-orm, GET(), ids, pg(), REVIEWED_AT, root, sessionOf, snapshot() (+1 more)

### Community 32 - "session.ts"
Cohesion: 0.06
Nodes (67): Cambios, Ejemplo, Entrada, Errores, Respuesta correcta, Server action: `cloneProgramAction(id, mtpeCode)`, 8. API (esbozo · Server Actions, nada público nuevo), allowed() (+59 more)

### Community 33 - "delete.test.ts"
Cohesion: 0.15
Nodes (15): removeCatalogItem(), administrador(), confirmDelete(), previewDelete(), maintenance, NEW_LEAVES, Preview, preview() (+7 more)

### Community 34 - "programas/actions.ts"
Cohesion: 0.26
Nodes (22): InlineEdit(), cancel(), close(), submit(), validate(), actor(), cloneProgramAction(), createDeparture() (+14 more)

### Community 35 - "delete.ts"
Cohesion: 0.14
Nodes (21): batchCascade(), batchKey(), Cascade, cascade(), confirmDelete(), confirmDeleteDepartures(), CONFLICT, ENTITIES (+13 more)

### Community 36 - "audit"
Cohesion: 0.29
Nodes (7): Spec 002 · Ajustes P2 integrados, Datos (migración `drizzle/0003_*`, aditiva), audit(), money(), pricedLines(), bridge(), taxonomy()

### Community 37 - "login/actions.ts"
Cohesion: 0.17
Nodes (11): 6. Diseño, db, dbUrl, Run, server, b64(), derive(), hashPassword() (+3 more)

### Community 38 - "catalogs.ts"
Cohesion: 0.06
Nodes (53): Lecturas de servidor (RSC), upsertCatalogItemAction(), CatalogAlert(), CatalogEditor(), close(), fail(), open(), remove() (+45 more)

### Community 39 - "export.ts"
Cohesion: 0.15
Nodes (29): Respuesta correcta (`200`), 2. Requisitos, Módulos, 2. Requisitos, listPrograms(), amount(), Departure, ListKind (+21 more)

### Community 40 - "programs.ts"
Cohesion: 0.10
Nodes (17): CONFLICT, CREATE_FIELDS, createProgram(), DbTx, DUPLICATE_CODE, Editable, FIELDS, integer() (+9 more)

### Community 41 - "Spec 002 · Modelo de contenido y API"
Cohesion: 0.12
Nodes (15): 10. Tareas, 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 8. API (esbozo) (+7 more)

### Community 42 - "ADR-005 · Concurrencia optimista en el contenido del CMS"
Cohesion: 0.29
Nodes (6): ADR-005 · Concurrencia optimista en el contenido del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 43 - "taxonomy.ts"
Cohesion: 0.18
Nodes (12): airlines, categories, countries, cruiseLines, hexColor(), hotelCategories, origins, programAirlines (+4 more)

### Community 44 - "Endpoint: `GET /api/programas/[codigo]`"
Cohesion: 0.29
Nodes (6): API · Spec 002 · Programa publicado, Cambios, Ejemplo, Endpoint: `GET /api/programas/[codigo]`, Entrada, Errores

### Community 45 - "Spec 009 · CMS: gestión de programas"
Cohesion: 0.12
Nodes (15): 10. Tareas, 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 9. UX (+7 more)

### Community 46 - "editor.ts"
Cohesion: 0.10
Nodes (21): EditorPage(), ProgramEditor(), Props, fold(), listDepartures(), listPromotions(), Completeness, completeness() (+13 more)

### Community 47 - "batch.ts"
Cohesion: 0.21
Nodes (12): CONFLICT, createDepartures(), createDeparturesByCode(), parseQuickDepartures(), quickAdd(), returned, selected, ADR-0005 (+4 more)

### Community 48 - "UX · Gestión de programas y salidas"
Cohesion: 0.14
Nodes (13): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Editor (08–16, T16–T18) (+5 more)

### Community 49 - "session.ts"
Cohesion: 0.18
Nodes (11): login(), errorMessages, LoginForm(), instant, LoginPage(), getCookie, useLoginActionState, SESSION_COOKIE (+3 more)

### Community 50 - "retire-departures.ts"
Cohesion: 0.15
Nodes (11): ADR-0004, Entity, errorCode(), LOCK_KEY, main(), retire(), ADR-0005, Tx (+3 more)

### Community 51 - "blocks-7-9.test.tsx"
Cohesion: 0.17
Nodes (16): react-dom, Control, edit(), elements(), general, related, tours, Editor() (+8 more)

### Community 52 - "scripts"
Cohesion: 0.14
Nodes (14): scripts, admin:create, build, check, db:generate, db:migrate, dev, dup (+6 more)

### Community 53 - "schema.ts"
Cohesion: 0.36
Nodes (6): AdminCreateError, causeCode(), Code, createAdmin(), LOCK_KEY, main()

### Community 54 - "ADR-004 · Proceso diario de retirada (cron en Railway)"
Cohesion: 0.29
Nodes (6): ADR-004 · Proceso diario de retirada (cron en Railway), Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 55 - "_editor/editor.tsx"
Cohesion: 0.05
Nodes (71): Block4(), groups, IncludesData, ListKind, Mode, modes, Preview(), Resource (+63 more)

### Community 56 - "export.test.ts"
Cohesion: 0.40
Nodes (3): ProgramRows, clock, rows

### Community 57 - "formatMtpe"
Cohesion: 0.33
Nodes (8): QuickAdd(), date, Departures(), formatDate(), price, states, formatMtpe(), parseMtpe()

### Community 58 - "admin/page.tsx"
Cohesion: 0.16
Nodes (13): BoardControls(), BoardRetry(), BoardTabs(), labels, monthLabel, tabs, DepartureList(), Board() (+5 more)

### Community 59 - "package.json"
Cohesion: 0.20
Nodes (9): @tailwindcss/turbopack@4.3.3, @types/react-dom@^19, engines, node, name, private, version, @tailwindcss/turbopack (+1 more)

### Community 60 - "promotions.ts"
Cohesion: 0.29
Nodes (7): departures, CONFLICT, isDate(), parsePromotionInput(), PromotionInput, Target, ADR-0005

### Community 61 - "automatizaciones/page.test.tsx"
Cohesion: 0.16
Nodes (14): AutomationHistory(), AutomationsPage(), date, headings, instant, departure, earlierQuota, earlierRetirement (+6 more)

### Community 62 - "admin/page.test.tsx"
Cohesion: 0.16
Nodes (13): metadata, AdminPage(), component(), confirmation, counts, editor(), elements(), Event (+5 more)

### Community 63 - "getDb"
Cohesion: 0.26
Nodes (12): getDb(), bump(), lock(), retireDepartures(), reviewQuotas(), setDepartureStateVersioned(), updateQuotas(), createDeparture() (+4 more)

### Community 64 - "clone.ts"
Cohesion: 0.27
Nodes (9): CHILD_META, ChildTable, CLONE_PARTS, cloneProgram(), DEPARTURE_META, isMtpeCode(), omit(), parseMtpeCode() (+1 more)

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
Cohesion: 0.15
Nodes (7): AUDIT_COLUMNS, CATALOG_COLUMNS, ColumnRow, columnTypes(), insertUser(), INVALID_PHC_HASHES, PROMOTION

### Community 70 - "salidas.tsx"
Cohesion: 0.15
Nodes (21): DuplicateDeparture(), Program, control, errors, Field, modal, reasons, secondary (+13 more)

### Community 71 - "actions.test.ts"
Cohesion: 0.14
Nodes (14): attempt(), failedAttempts(), form(), jar, LOGIN_FAILED, maintenance, revokeAllSessionsAsAdmin(), sessionCount() (+6 more)

### Community 72 - "catalog.ts"
Cohesion: 0.12
Nodes (15): contentState, itineraryDays, listItemKind, optionalTours, programHotels, programListItems, programRates, programRelated (+7 more)

### Community 73 - "board.ts"
Cohesion: 0.16
Nodes (15): Módulos (servidor, `src/lib/content`, solo servidor salvo `paste.ts` y `completeness`), automationLog(), indicators(), load(), money(), now(), retiringSoonCount(), TABS (+7 more)

### Community 74 - "login/actions.ts"
Cohesion: 0.28
Nodes (8): authenticate(), COOKIE, LoginState, signIn(), LOGIN_PATH, createSession(), deleteSession(), hashToken()

### Community 75 - "next"
Cohesion: 0.19
Nodes (16): nextConfig, next, react, AdminLayout(), SessionShell(), searchProgramsAction(), ProgramSearch(), Results (+8 more)

### Community 76 - "departures.test.ts"
Cohesion: 0.24
Nodes (7): db(), history(), MARCH, rows(), server, users_, validate

### Community 77 - "programs.test.ts"
Cohesion: 0.20
Nodes (7): admin, allPrograms(), created(), db(), ids, PERU, session

### Community 78 - "Server action: `createDeparturesAction(mtpeCode, dates, data, publish)`"
Cohesion: 0.40
Nodes (5): Ejemplo, Entrada, Errores, Respuesta correcta, Server action: `createDeparturesAction(mtpeCode, dates, data, publish)`

### Community 79 - "programId"
Cohesion: 0.29
Nodes (8): Ejemplo, Entrada, Errores, Respuesta correcta, Server action: `saveBlockAction(programId, version, block, rows)`, programId(), day(), departure()

### Community 80 - "vitest"
Cohesion: 0.32
Nodes (3): vitest, HomePage(), register()

### Community 82 - "dependencies"
Cohesion: 0.29
Nodes (7): dependencies, drizzle-orm@0.45.4, next@16.4.6, pg@8.23.1, react@19.3.0, react-dom@19.3.0, pg

## Knowledge Gaps
- **15 isolated node(s):** `ADR-0005`, `BACKUP_ARCHIVE`, `PGCONNECT_TIMEOUT`, `ADR-0005`, `ADR-0005` (+10 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 629 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **11 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `getDb()` connect `getDb` to `blocks.ts`, `[codigo]/route.test.ts`, `departures.ts`, `drizzle-orm`, `session.ts`, `delete.test.ts`, `delete.ts`, `catalogs.ts`, `export.ts`, `programs.ts`, `editor.ts`, `batch.ts`, `session.ts`, `retire-departures.ts`, `schema.ts`, `admin/page.tsx`, `promotions.ts`, `clone.ts`, `schema.test.ts`, `actions.test.ts`, `board.ts`, `login/actions.ts`, `departures.test.ts`, `programs.test.ts`?**
  _High betweenness centrality (0.083) - this node is a cross-community bridge._
- **What connects `ADR-0005`, `BACKUP_ARCHIVE`, `PGCONNECT_TIMEOUT` to the rest of the system?**
  _15 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `[NOMBRE DEL PROYECTO]` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `vitest` to `devDependencies`, `blocks.ts`, `programas/page.test.tsx`, `[codigo]/route.test.ts`, `retire-departures.test.ts`, `drizzle-orm`, `session.ts`, `delete.test.ts`, `login/actions.ts`, `catalogs.ts`, `export.ts`, `editor.ts`, `session.ts`, `blocks-7-9.test.tsx`, `_editor/editor.tsx`, `export.test.ts`, `formatMtpe`, `package.json`, `automatizaciones/page.test.tsx`, `admin/page.test.tsx`, `schema.test.ts`, `actions.test.ts`, `board.ts`, `next`, `departures.test.ts`, `programs.test.ts`?**
  _High betweenness centrality (0.065) - this node is a cross-community bridge._
- **Should `Runbook` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._
- **Why does `drizzle-orm` connect `drizzle-orm` to `blocks.ts`, `[codigo]/route.test.ts`, `retire-departures.test.ts`, `departures.ts`, `session.ts`, `delete.test.ts`, `delete.ts`, `login/actions.ts`, `catalogs.ts`, `export.ts`, `programs.ts`, `taxonomy.ts`, `editor.ts`, `batch.ts`, `retire-departures.ts`, `schema.ts`, `package.json`, `promotions.ts`, `clone.ts`, `schema.test.ts`, `actions.test.ts`, `catalog.ts`, `board.ts`, `login/actions.ts`, `departures.test.ts`, `programs.test.ts`, `dependencies`?**
  _High betweenness centrality (0.053) - this node is a cross-community bridge._
- **Should `Funcionales` be split into smaller, more focused modules?**
  _Cohesion score 0.08695652173913043 - nodes in this community are weakly interconnected._