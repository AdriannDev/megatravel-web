# Graph Report - Megatravel-Windows  (2026-12-05)

## Corpus Check
- 169 files · ~142,046 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 6, .toml 1, .example 1)

## Summary
- 1361 nodes · 3064 edges · 93 communities (81 shown, 12 thin omitted)
- Extraction: 93% EXTRACTED · 7% INFERRED · 0% AMBIGUOUS · INFERRED: 225 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `a227108e`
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
- formatMtpe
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
- blocks-4-6.test.tsx
- export.test.ts
- formatMtpe
- admin/page.tsx
- package.json
- promotions.ts
- automatizaciones/page.test.tsx
- format.ts
- Spec 004 · Web: detalle del programa (Parte 1 · componente reutilizable)
- clone.ts
- eslint
- API · Spec 009 · CMS: gestión de programas
- drizzle-kit
- overrides
- schema.test.ts
- salidas.tsx
- actions.test.ts
- export.ts
- board.test.ts
- block-4.tsx
- next
- departures.test.ts
- programs.test.ts
- schema.ts
- ProgramJson
- react
- app/layout.tsx
- dependencies
- tailwindcss@4.3.3
- _catalogos/editor.tsx
- promotions.test.ts
- UX · Card del programa
- UX · Detalle del programa
- catalogs.test.ts
- ADR-003 · Sesiones y hash de contraseñas del CMS
- 6. Diseño
- InlineEdit
- 6. Diseño

## God Nodes (most connected - your core abstractions)
1. `getDb()` - 86 edges
2. `vitest` - 39 edges
3. `drizzle-orm` - 37 edges
4. `react` - 35 edges
5. `redactDbErrors()` - 34 edges
6. `next` - 32 edges
7. `verifySession()` - 29 edges
8. `isId()` - 28 edges
9. `formatMtpe()` - 27 edges
10. `requireRole()` - 26 edges

## Surprising Connections (you probably didn't know these)
- `Módulos` --references--> `formatMtpe()`  [INFERRED]
  docs/specs/003-web-listado-programas/spec.md → src/lib/content/mtpe.ts
- `Permisos` --references--> `verifySession()`  [INFERRED]
  docs/specs/003-web-listado-programas/spec.md → src/lib/auth/dal.ts
- `Mapa de código` --references--> `ProgramJson`  [INFERRED]
  docs/specs/003-web-listado-programas/spec.md → src/lib/content/export.ts
- `4. Estados y casos extremos` --references--> `fromPrice()`  [INFERRED]
  docs/specs/003-web-listado-programas/ux.md → src/lib/content/rules.ts
- `1. Problema y objetivo` --references--> `ProgramJson`  [INFERRED]
  docs/specs/004-web-detalle-programa/spec.md → src/lib/content/export.ts

## Import Cycles
- 2-file cycle: `src/db/schema/catalog.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts`
- 3-file cycle: `src/db/schema.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts -> src/db/schema.ts`

## Communities (93 total, 12 thin omitted)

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
Cohesion: 0.05
Nodes (43): Ejemplo, Entrada, Errores, Respuesta correcta, Server action: `saveBlockAction(programId, version, block, rows)`, CatalogEditor(), close(), fail() (+35 more)

### Community 21 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib (+11 more)

### Community 22 - "programas/page.test.tsx"
Cohesion: 0.14
Nodes (19): createProgram(), price, ProgramList(), ProgramsPage(), ProgramsView(), Props, states, ButtonProps (+11 more)

### Community 23 - "ci.yml"
Cohesion: 0.07
Nodes (29): runs-on, services, steps, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, TEST_DATABASE_URL, jobs (+21 more)

### Community 24 - "Spec 001b · Datos y acceso al CMS"
Cohesion: 0.12
Nodes (22): Decisión, API · Spec 001b · Sesiones, login y logout del CMS, Cambios, DAL (solo servidor): `src/lib/auth/dal.ts`, Errores y mensajes exactos, Server Action: `login(prevState, formData)`, Server Action: `logout()`, 10. Tareas (+14 more)

### Community 25 - "[codigo]/route.test.ts"
Cohesion: 0.38
Nodes (6): 4. Fuera de alcance, GET(), notFound(), get(), getPublishedProgramJson(), now()

### Community 26 - "Estado del proyecto"
Cohesion: 0.06
Nodes (30): Ajustes P2 y P3 pendientes de la Ola 4, Ajustes P2 y P3 pendientes de la Ola 5, Estado del proyecto, Evidencia local del 4 de diciembre de 2026, Evidencia local del 4 de diciembre de 2026, Evidencia local del 4 de diciembre de 2026, Evidencia local del 4 de diciembre de 2026, Evidencia local del 4 de diciembre de 2026 (+22 more)

### Community 27 - "retire-departures.test.ts"
Cohesion: 0.13
Nodes (10): db, dbUrl, departure(), fixedClock, NODE_OPTIONS, NOW, Run, server (+2 more)

### Community 28 - "backup.sh"
Cohesion: 0.50
Nodes (3): BACKUP_ARCHIVE, PGCONNECT_TIMEOUT, backup.sh script

### Community 30 - "departures.ts"
Cohesion: 0.11
Nodes (20): getDb(), BAD, CONFLICT, countOrNull(), createDeparture(), DepartureInput, Editable, isCount() (+12 more)

### Community 32 - "salidas/actions.ts"
Cohesion: 0.27
Nodes (19): Cambios, 8. API (esbozo · Server Actions, nada público nuevo), BatchDialog(), reload(), submit(), admitted(), allowed(), assignPromotionAction() (+11 more)

### Community 33 - "delete.test.ts"
Cohesion: 0.17
Nodes (11): maintenance, NEW_LEAVES, Preview, preview(), PROGRAM_CASCADE, [program, departure, country, promotion], q(), ROLE_X_LEAF (+3 more)

### Community 34 - "programas/actions.ts"
Cohesion: 0.22
Nodes (23): removeCatalogItem(), actor(), administrador(), cloneProgramAction(), confirmDelete(), createDeparture(), FORBIDDEN, previewDelete() (+15 more)

### Community 35 - "delete.ts"
Cohesion: 0.14
Nodes (21): batchCascade(), batchKey(), Cascade, cascade(), confirmDelete(), confirmDeleteDepartures(), CONFLICT, ENTITIES (+13 more)

### Community 36 - "board.ts"
Cohesion: 0.17
Nodes (22): 2. Requisitos, Módulos (servidor, `src/lib/content`, solo servidor salvo `paste.ts` y `completeness`), AutomationHistory(), date, headings, instant, timestamp, automationLog() (+14 more)

### Community 37 - "login/actions.ts"
Cohesion: 0.15
Nodes (17): 6. Diseño, AdminCreateError, causeCode(), Code, createAdmin(), LOCK_KEY, main(), authenticate() (+9 more)

### Community 38 - "catalogs.ts"
Cohesion: 0.10
Nodes (24): Lecturas de servidor (RSC), submit(), EditorPage(), ProgramEditor(), Props, listPromotions(), BaseItem, body() (+16 more)

### Community 39 - "export.ts"
Cohesion: 0.19
Nodes (20): Respuesta correcta (`200`), 2. Requisitos, Módulos, Contrato de datos, 2. Requisitos, clock(), listPrograms(), now() (+12 more)

### Community 40 - "programs.ts"
Cohesion: 0.09
Nodes (18): CONFLICT, CREATE_FIELDS, createProgram(), DbTx, DUPLICATE_CODE, Editable, FIELDS, integer() (+10 more)

### Community 41 - "Spec 002 · Modelo de contenido y API"
Cohesion: 0.12
Nodes (15): 10. Tareas, 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 8. API (esbozo) (+7 more)

### Community 42 - "ADR-005 · Concurrencia optimista en el contenido del CMS"
Cohesion: 0.29
Nodes (6): ADR-005 · Concurrencia optimista en el contenido del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 43 - "formatMtpe"
Cohesion: 0.18
Nodes (15): searchProgramsAction(), Block9(), Program, Control, edit(), elements(), general, related (+7 more)

### Community 44 - "Endpoint: `GET /api/programas/[codigo]`"
Cohesion: 0.29
Nodes (6): API · Spec 002 · Programa publicado, Cambios, Ejemplo, Endpoint: `GET /api/programas/[codigo]`, Entrada, Errores

### Community 45 - "Spec 009 · CMS: gestión de programas"
Cohesion: 0.13
Nodes (14): 10. Tareas, 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 9. UX (+6 more)

### Community 46 - "editor.ts"
Cohesion: 0.11
Nodes (10): server, Completeness, CompletenessInput, ListKind, fold(), ProgramListItem, ProgramSearchResult, conn() (+2 more)

### Community 47 - "batch.ts"
Cohesion: 0.17
Nodes (18): bump(), CONFLICT, createDeparturesByCode(), lock(), parseQuickDepartures(), QUICK_ADD_REASON, quickAdd(), retireDepartures() (+10 more)

### Community 48 - "UX · Gestión de programas y salidas"
Cohesion: 0.14
Nodes (13): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Editor (08–16, T16–T18) (+5 more)

### Community 49 - "session.ts"
Cohesion: 0.13
Nodes (14): nextConfig, next, login(), errorMessages, LoginForm(), instant, LoginPage(), getCookie (+6 more)

### Community 50 - "dal.ts"
Cohesion: 0.19
Nodes (14): FORBIDDEN, CatalogPage(), CatalogRows(), catalogs, instant, ForbiddenError, Role, Session (+6 more)

### Community 51 - "_editor/editor.tsx"
Cohesion: 0.09
Nodes (35): Block4(), Block6(), Block7(), Block8(), RelatedData, Content, ContentBlock(), DraftGroup (+27 more)

### Community 52 - "scripts"
Cohesion: 0.14
Nodes (14): scripts, admin:create, build, check, db:generate, db:migrate, dev, dup (+6 more)

### Community 53 - "batch.test.ts"
Cohesion: 0.15
Nodes (14): admin, all(), COMMON, Created, pg(), Preview, previewAll(), quotaLog() (+6 more)

### Community 54 - "ADR-004 · Proceso diario de retirada (cron en Railway)"
Cohesion: 0.29
Nodes (6): ADR-004 · Proceso diario de retirada (cron en Railway), Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 55 - "blocks-4-6.test.tsx"
Cohesion: 0.11
Nodes (27): Block5(), BlockField(), moveDay(), PasteDialog(), PasteRows, reviewItinerary(), validDay(), Hotel (+19 more)

### Community 56 - "export.test.ts"
Cohesion: 0.33
Nodes (4): vitest, ProgramRows, clock, rows

### Community 57 - "formatMtpe"
Cohesion: 0.38
Nodes (6): QuickAdd(), date, Departures(), formatDate(), price, states

### Community 58 - "admin/page.tsx"
Cohesion: 0.09
Nodes (26): BoardControls(), BoardRetry(), BoardTabs(), labels, monthLabel, tabs, DepartureList(), AdminPage() (+18 more)

### Community 59 - "package.json"
Cohesion: 0.20
Nodes (9): @tailwindcss/turbopack@4.3.3, @types/react-dom@^19, engines, node, name, private, version, @tailwindcss/turbopack (+1 more)

### Community 60 - "promotions.ts"
Cohesion: 0.18
Nodes (14): actor(), assignPromotion(), FORBIDDEN, upsertPromotion(), ContentError, VALIDATION, CONFLICT, isDate() (+6 more)

### Community 61 - "automatizaciones/page.test.tsx"
Cohesion: 0.22
Nodes (10): AutomationsPage(), departure, earlierQuota, earlierRetirement, html(), Log, newestQuota, newestRetirement (+2 more)

### Community 62 - "format.ts"
Cohesion: 0.23
Nodes (13): 10. Tareas, 2. Requisitos, Prerrequisitos (decisiones del Board aprobadas el 2026-12-05 · `task_059881548a11`, `gate_b1930816f89a`), Tests, Módulos, formatMonthYear(), formatShortDate(), formatUsd() (+5 more)

### Community 63 - "Spec 004 · Web: detalle del programa (Parte 1 · componente reutilizable)"
Cohesion: 0.21
Nodes (13): 10. Tareas, 1. Problema y objetivo, 3. No debe cambiar, 7. Complejidad justificada, 8. Contrato de componente (sin endpoints nuevos), 9. UX, Fuentes (consultadas el 2026-12-05), Spec 004 · Web: detalle del programa (Parte 1 · componente reutilizable) (+5 more)

### Community 64 - "clone.ts"
Cohesion: 0.13
Nodes (16): CHILD_META, ChildTable, CLONE_PARTS, cloneProgram(), DEPARTURE_META, isMtpeCode(), omit(), parseMtpeCode() (+8 more)

### Community 65 - "eslint"
Cohesion: 0.40
Nodes (4): eslint@^9, eslint-config-next@16.4.6, eslint, eslint-config-next

### Community 66 - "API · Spec 009 · CMS: gestión de programas"
Cohesion: 0.08
Nodes (25): API · Spec 009 · CMS: gestión de programas, Ejemplo, Ejemplo, Ejemplo, Entrada, Entrada, Entrada, Entrada (+17 more)

### Community 68 - "overrides"
Cohesion: 0.67
Nodes (3): esbuild, overrides, @esbuild-kit/core-utils

### Community 69 - "schema.test.ts"
Cohesion: 0.15
Nodes (7): AUDIT_COLUMNS, CATALOG_COLUMNS, ColumnRow, columnTypes(), insertUser(), INVALID_PHC_HASHES, PROMOTION

### Community 70 - "salidas.tsx"
Cohesion: 0.14
Nodes (20): DuplicateDeparture(), Program, control, errors, Field, modal, reasons, secondary (+12 more)

### Community 71 - "actions.test.ts"
Cohesion: 0.14
Nodes (16): attempt(), failedAttempts(), form(), jar, LOGIN_FAILED, maintenance, revokeAllSessionsAsAdmin(), sessionCount() (+8 more)

### Community 72 - "export.ts"
Cohesion: 0.05
Nodes (52): ADR-0004, Spec 002 · Ajustes P2 integrados, Datos (migración `drizzle/0003_*`, aditiva), Entity, errorCode(), LOCK_KEY, main(), retire() (+44 more)

### Community 73 - "board.test.ts"
Cohesion: 0.18
Nodes (7): conn(), EXPECTED, FIXTURE, ids, NOW, program, root

### Community 74 - "block-4.tsx"
Cohesion: 0.16
Nodes (13): groups, IncludesData, ListKind, Mode, modes, Preview(), ResourceEditor(), blockInput (+5 more)

### Community 75 - "next"
Cohesion: 0.29
Nodes (10): AdminLayout(), metadata, SessionShell(), CmsShell(), focusContent(), navigation, RetirementBadge(), getCookie (+2 more)

### Community 76 - "departures.test.ts"
Cohesion: 0.22
Nodes (7): db(), history(), MARCH, rows(), server, users_, validate

### Community 77 - "programs.test.ts"
Cohesion: 0.22
Nodes (7): admin, allPrograms(), created(), db(), ids, PERU, session

### Community 78 - "schema.ts"
Cohesion: 0.15
Nodes (8): db, dbUrl, Run, server, sessions, ADR-0003, userRole, users

### Community 79 - "ProgramJson"
Cohesion: 0.26
Nodes (13): 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 7. Complejidad justificada, 8. Contrato de componente (sin endpoints nuevos), 9. UX, Fuentes (consultadas el 2026-12-05) (+5 more)

### Community 80 - "react"
Cohesion: 0.60
Nodes (3): react, react-dom, HomePage()

### Community 82 - "dependencies"
Cohesion: 0.29
Nodes (7): dependencies, drizzle-orm@0.45.4, next@16.4.6, pg@8.23.1, react@19.3.0, react-dom@19.3.0, pg

### Community 84 - "_catalogos/editor.tsx"
Cohesion: 0.22
Nodes (11): upsertCatalogItemAction(), CatalogAlert(), CatalogError, errors, Item, Operation, RemovalResult, saveCatalog() (+3 more)

### Community 85 - "promotions.test.ts"
Cohesion: 0.18
Nodes (7): conn(), lookup, people, root, SUMMER, trip(), trips

### Community 86 - "UX · Card del programa"
Cohesion: 0.20
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, UX · Card del programa

### Community 87 - "UX · Detalle del programa"
Cohesion: 0.20
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, UX · Detalle del programa

### Community 88 - "catalogs.test.ts"
Cohesion: 0.22
Nodes (8): CatalogKind, db(), lookup, NEW, server, sizes(), staff, TABLES

### Community 89 - "ADR-003 · Sesiones y hash de contraseñas del CMS"
Cohesion: 0.33
Nodes (5): ADR-003 · Sesiones y hash de contraseñas del CMS, Cómo revertir, Fuentes (consultadas el 2026-11-28), Impacto por agente, Motivo y trade-offs

### Community 90 - "6. Diseño"
Cohesion: 0.33
Nodes (6): 6. Diseño, Contrato de datos, Mapa de código, Permisos, Prerrequisitos (decisiones del Board aprobadas el 2026-12-05 · `task_059881548a11`, `gate_b1930816f89a`), Tests

### Community 91 - "InlineEdit"
Cohesion: 0.60
Nodes (6): InlineEdit(), cancel(), close(), submit(), validate(), setDepartureStateAction()

### Community 92 - "6. Diseño"
Cohesion: 0.50
Nodes (4): 6. Diseño, Mapa de código, Módulos, Permisos

## Knowledge Gaps
- **15 isolated node(s):** `ADR-0005`, `BACKUP_ARCHIVE`, `PGCONNECT_TIMEOUT`, `ADR-0005`, `ADR-0005` (+10 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 655 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **12 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `getDb()` connect `departures.ts` to `blocks.ts`, `programas/page.test.tsx`, `[codigo]/route.test.ts`, `drizzle-orm`, `salidas/actions.ts`, `delete.test.ts`, `delete.ts`, `board.ts`, `login/actions.ts`, `catalogs.ts`, `export.ts`, `programs.ts`, `editor.ts`, `batch.ts`, `session.ts`, `batch.test.ts`, `admin/page.tsx`, `promotions.ts`, `clone.ts`, `schema.test.ts`, `actions.test.ts`, `export.ts`, `board.test.ts`, `departures.test.ts`, `programs.test.ts`, `promotions.test.ts`, `catalogs.test.ts`?**
  _High betweenness centrality (0.087) - this node is a cross-community bridge._
- **What connects `ADR-0005`, `BACKUP_ARCHIVE`, `PGCONNECT_TIMEOUT` to the rest of the system?**
  _15 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `[NOMBRE DEL PROYECTO]` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `export.test.ts` to `devDependencies`, `blocks.ts`, `programas/page.test.tsx`, `retire-departures.test.ts`, `drizzle-orm`, `delete.test.ts`, `board.ts`, `login/actions.ts`, `export.ts`, `formatMtpe`, `editor.ts`, `session.ts`, `dal.ts`, `_editor/editor.tsx`, `batch.test.ts`, `blocks-4-6.test.tsx`, `admin/page.tsx`, `package.json`, `automatizaciones/page.test.tsx`, `format.ts`, `Spec 004 · Web: detalle del programa (Parte 1 · componente reutilizable)`, `clone.ts`, `schema.test.ts`, `actions.test.ts`, `board.test.ts`, `next`, `departures.test.ts`, `programs.test.ts`, `schema.ts`, `react`, `_catalogos/editor.tsx`, `promotions.test.ts`, `catalogs.test.ts`?**
  _High betweenness centrality (0.064) - this node is a cross-community bridge._
- **Should `Runbook` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._
- **Why does `drizzle-orm` connect `drizzle-orm` to `blocks.ts`, `retire-departures.test.ts`, `departures.ts`, `delete.test.ts`, `delete.ts`, `board.ts`, `login/actions.ts`, `catalogs.ts`, `programs.ts`, `editor.ts`, `batch.ts`, `batch.test.ts`, `package.json`, `promotions.ts`, `clone.ts`, `schema.test.ts`, `actions.test.ts`, `export.ts`, `board.test.ts`, `departures.test.ts`, `programs.test.ts`, `schema.ts`, `dependencies`, `promotions.test.ts`, `catalogs.test.ts`?**
  _High betweenness centrality (0.047) - this node is a cross-community bridge._
- **Should `Funcionales` be split into smaller, more focused modules?**
  _Cohesion score 0.08695652173913043 - nodes in this community are weakly interconnected._