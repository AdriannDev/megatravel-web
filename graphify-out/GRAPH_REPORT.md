# Graph Report - Megatravel-Windows  (2026-12-05)

## Corpus Check
- 182 files · ~150,333 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 6, .toml 1, .example 1)

## Summary
- 1437 nodes · 3295 edges · 92 communities (82 shown, 10 thin omitted)
- Extraction: 93% EXTRACTED · 7% INFERRED · 0% AMBIGUOUS · INFERRED: 227 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `a9943793`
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
- vista-previa/page.tsx
- salidas/actions.ts
- delete.test.ts
- programas/actions.ts
- delete.ts
- programs.test.ts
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
- login/page.test.tsx
- dal.ts
- _editor/editor.tsx
- scripts
- departures.tsx
- ADR-004 · Proceso diario de retirada (cron en Railway)
- block-5.tsx
- export.ts
- retire-departures.ts
- admin/page.tsx
- package.json
- promotions.ts
- formatMtpe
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
- taxonomy.ts
- board.ts
- block-4.tsx
- [id]/page.tsx
- programId
- departures.test.ts
- clone.ts
- ProgramJson
- program-detail.test.tsx
- departures-calendar.test.tsx
- dependencies
- tailwindcss@4.3.3
- getPublishedProgramJson
- promotions.test.ts
- UX · Card del programa
- blocks-4-6.test.tsx
- program-card.tsx
- shell.test.tsx
- catalog.ts
- admin-create.ts

## God Nodes (most connected - your core abstractions)
1. `getDb()` - 86 edges
2. `react` - 47 edges
3. `vitest` - 45 edges
4. `drizzle-orm` - 37 edges
5. `formatMtpe()` - 35 edges
6. `next` - 35 edges
7. `redactDbErrors()` - 34 edges
8. `verifySession()` - 32 edges
9. `isId()` - 28 edges
10. `ProgramJson` - 26 edges

## Surprising Connections (you probably didn't know these)
- `3. No debe cambiar` --references--> `ProgramJson`  [INFERRED]
  docs/specs/009-cms-gestion-programas/spec.md → src/lib/content/export.ts
- `Server Action: `logout()`` --references--> `logout()`  [INFERRED]
  docs/specs/001b-datos-acceso-cms/api.md → src/app/admin/login/actions.ts
- `8. API (esbozo)` --references--> `logout()`  [INFERRED]
  docs/specs/001b-datos-acceso-cms/spec.md → src/app/admin/login/actions.ts
- `Permisos` --references--> `verifySession()`  [INFERRED]
  docs/specs/003-web-listado-programas/spec.md → src/lib/auth/dal.ts
- `Entrada` --references--> `previewDeleteDeparturesAction()`  [INFERRED]
  docs/specs/009-cms-gestion-programas/api.md → src/app/admin/salidas/actions.ts

## Import Cycles
- 2-file cycle: `src/db/schema/catalog.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts`
- 3-file cycle: `src/db/schema.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts -> src/db/schema.ts`

## Communities (92 total, 10 thin omitted)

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
Cohesion: 0.12
Nodes (25): createProgram(), price, ProgramList(), ProgramsPage(), ProgramsView(), Props, states, ButtonProps (+17 more)

### Community 23 - "ci.yml"
Cohesion: 0.07
Nodes (29): runs-on, services, steps, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, TEST_DATABASE_URL, jobs (+21 more)

### Community 24 - "Spec 001b · Datos y acceso al CMS"
Cohesion: 0.06
Nodes (31): ADR-003 · Sesiones y hash de contraseñas del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-11-28), Impacto por agente, Motivo y trade-offs, API · Spec 001b · Sesiones, login y logout del CMS, Cambios (+23 more)

### Community 25 - "block-6.tsx"
Cohesion: 0.18
Nodes (15): BlockField(), PasteDialog(), Block6(), Hotel, hotelFields, Price, priceAmount(), priceFields (+7 more)

### Community 26 - "Estado del proyecto"
Cohesion: 0.05
Nodes (39): Ajustes de revisión, Ajustes de revisión de 004 T5, Ajustes de revisión de T19, Ajustes P2 y P3 pendientes de la Ola 4, Ajustes P2 y P3 pendientes de la Ola 5, Estado del proyecto, Evidencia local del 4 de diciembre de 2026, Evidencia local del 4 de diciembre de 2026 (+31 more)

### Community 27 - "retire-departures.test.ts"
Cohesion: 0.13
Nodes (10): db, dbUrl, departure(), fixedClock, NODE_OPTIONS, NOW, Run, server (+2 more)

### Community 28 - "backup.sh"
Cohesion: 0.50
Nodes (3): BACKUP_ARCHIVE, PGCONNECT_TIMEOUT, backup.sh script

### Community 30 - "departures.ts"
Cohesion: 0.10
Nodes (19): BAD, CONFLICT, countOrNull(), createDeparture(), DepartureInput, Editable, isCount(), isoDate() (+11 more)

### Community 31 - "vista-previa/page.tsx"
Cohesion: 0.29
Nodes (9): CataloguePreview(), instant, PreviewData, PreviewPage(), ProgramPreview(), Props, html(), page() (+1 more)

### Community 32 - "salidas/actions.ts"
Cohesion: 0.14
Nodes (29): 8. API (esbozo · Server Actions, nada público nuevo), BatchDialog(), reload(), submit(), admitted(), allowed(), assignPromotionAction(), deleteDeparturesAction() (+21 more)

### Community 33 - "delete.test.ts"
Cohesion: 0.17
Nodes (11): maintenance, NEW_LEAVES, Preview, preview(), PROGRAM_CASCADE, [program, departure, country, promotion], q(), ROLE_X_LEAF (+3 more)

### Community 34 - "programas/actions.ts"
Cohesion: 0.25
Nodes (22): removeCatalogItem(), InlineEdit(), cancel(), close(), submit(), validate(), actor(), administrador() (+14 more)

### Community 35 - "delete.ts"
Cohesion: 0.14
Nodes (21): batchCascade(), batchKey(), Cascade, cascade(), confirmDelete(), confirmDeleteDepartures(), CONFLICT, ENTITIES (+13 more)

### Community 36 - "programs.test.ts"
Cohesion: 0.22
Nodes (7): admin, allPrograms(), created(), db(), ids, PERU, session

### Community 37 - "login/actions.ts"
Cohesion: 0.14
Nodes (16): 6. Diseño, db, dbUrl, Run, server, authenticate(), COOKIE, LoginState (+8 more)

### Community 38 - "catalogs.ts"
Cohesion: 0.06
Nodes (53): Lecturas de servidor (RSC), upsertCatalogItemAction(), CatalogAlert(), CatalogEditor(), close(), fail(), open(), remove() (+45 more)

### Community 39 - "export.ts"
Cohesion: 0.19
Nodes (23): Respuesta correcta (`200`), 2. Requisitos, Módulos, Contrato de datos, 2. Requisitos, amount(), serializeProgram(), Clock (+15 more)

### Community 40 - "programs.ts"
Cohesion: 0.09
Nodes (18): CONFLICT, CREATE_FIELDS, DbTx, DUPLICATE_CODE, Editable, FIELDS, integer(), INVALID (+10 more)

### Community 41 - "Spec 002 · Modelo de contenido y API"
Cohesion: 0.12
Nodes (15): 10. Tareas, 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 8. API (esbozo) (+7 more)

### Community 42 - "ADR-005 · Concurrencia optimista en el contenido del CMS"
Cohesion: 0.29
Nodes (6): ADR-005 · Concurrencia optimista en el contenido del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 43 - "blocks-7-9.test.tsx"
Cohesion: 0.33
Nodes (6): Control, edit(), elements(), general, related, tours

### Community 44 - "Endpoint: `GET /api/programas/[codigo]`"
Cohesion: 0.29
Nodes (6): API · Spec 002 · Programa publicado, Cambios, Ejemplo, Endpoint: `GET /api/programas/[codigo]`, Entrada, Errores

### Community 45 - "Spec 009 · CMS: gestión de programas"
Cohesion: 0.13
Nodes (14): 10. Tareas, 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 9. UX (+6 more)

### Community 46 - "editor.ts"
Cohesion: 0.09
Nodes (12): server, CompletenessInput, ListKind, clock(), fold(), now(), ProgramListItem, ProgramSearchResult (+4 more)

### Community 47 - "batch.ts"
Cohesion: 0.18
Nodes (16): bump(), CONFLICT, lock(), parseQuickDepartures(), QUICK_ADD_REASON, retireDepartures(), returned, reviewQuotas() (+8 more)

### Community 48 - "UX · Gestión de programas y salidas"
Cohesion: 0.14
Nodes (13): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Editor (08–16, T16–T18) (+5 more)

### Community 49 - "login/page.test.tsx"
Cohesion: 0.15
Nodes (15): metadata, errorMessages, LoginForm(), instant, LoginPage(), getCookie, useLoginActionState, createSession() (+7 more)

### Community 50 - "dal.ts"
Cohesion: 0.18
Nodes (17): allowed(), FORBIDDEN, actor(), assignPromotion(), FORBIDDEN, ForbiddenError, LOGIN_PATH, requireRole() (+9 more)

### Community 51 - "_editor/editor.tsx"
Cohesion: 0.11
Nodes (22): PricesData, Content, DraftGroup, Drafts, GeneralGroup, Group, groups, positions (+14 more)

### Community 52 - "scripts"
Cohesion: 0.14
Nodes (14): scripts, admin:create, build, check, db:generate, db:migrate, dev, dup (+6 more)

### Community 53 - "departures.tsx"
Cohesion: 0.23
Nodes (11): Cambios, QuickAdd(), submit(), searchProgramsAction(), date, Departures(), formatDate(), price (+3 more)

### Community 54 - "ADR-004 · Proceso diario de retirada (cron en Railway)"
Cohesion: 0.29
Nodes (6): ADR-004 · Proceso diario de retirada (cron en Railway), Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 55 - "block-5.tsx"
Cohesion: 0.28
Nodes (10): Block5(), moveDay(), PasteRows, reviewItinerary(), validDay(), InvalidLine, lines(), parseTable() (+2 more)

### Community 56 - "export.ts"
Cohesion: 0.15
Nodes (13): itineraryDays, optionalTours, programHotels, programListItems, Departure, ListKind, plain(), plainOrNull() (+5 more)

### Community 57 - "retire-departures.ts"
Cohesion: 0.15
Nodes (11): ADR-0004, Entity, errorCode(), LOCK_KEY, main(), retire(), ADR-0005, Tx (+3 more)

### Community 58 - "admin/page.tsx"
Cohesion: 0.10
Nodes (25): BoardControls(), BoardRetry(), BoardTabs(), labels, monthLabel, tabs, DepartureList(), AdminPage() (+17 more)

### Community 59 - "package.json"
Cohesion: 0.20
Nodes (9): @tailwindcss/turbopack@4.3.3, @types/react-dom@^19, engines, node, name, private, version, @tailwindcss/turbopack (+1 more)

### Community 60 - "promotions.ts"
Cohesion: 0.22
Nodes (10): upsertPromotion(), departures, CONFLICT, isDate(), parsePromotionInput(), PromotionInput, Target, promotion() (+2 more)

### Community 61 - "formatMtpe"
Cohesion: 0.13
Nodes (17): AutomationHistory(), AutomationsPage(), date, headings, instant, departure, earlierQuota, earlierRetirement (+9 more)

### Community 62 - "format.ts"
Cohesion: 0.17
Nodes (22): 10. Tareas, Tests, ProgramActionBar(), ProgramActionBarProps, countLabel(), Departure, DepartureRow(), DeparturesCalendar() (+14 more)

### Community 63 - "Spec 004 · Web: detalle del programa (Parte 1 · componente reutilizable)"
Cohesion: 0.21
Nodes (14): 10. Tareas, 7. Complejidad justificada, vitest, ProgramDetailProps, detailLink, DetailTable(), SectionProps, VisualResource() (+6 more)

### Community 64 - "Server action: `createDeparturesAction(mtpeCode, dates, data, publish)`"
Cohesion: 0.17
Nodes (13): Ejemplo, Ejemplo, Entrada, Entrada, Errores, Errores, Respuesta correcta, Respuesta correcta (+5 more)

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
Cohesion: 0.13
Nodes (10): sessions, AUDIT_COLUMNS, CATALOG_COLUMNS, ColumnRow, columnTypes(), insertUser(), INVALID_PHC_HASHES, PROMOTION (+2 more)

### Community 70 - "formatMtpe"
Cohesion: 0.15
Nodes (21): DuplicateDeparture(), Program, control, errors, Field, modal, reasons, secondary (+13 more)

### Community 71 - "actions.test.ts"
Cohesion: 0.19
Nodes (15): drizzle-orm, login(), attempt(), failedAttempts(), form(), jar, LOGIN_FAILED, maintenance (+7 more)

### Community 72 - "taxonomy.ts"
Cohesion: 0.15
Nodes (16): Datos (migración `drizzle/0003_*`, aditiva), audit(), airlines, bridge(), categories, countries, cruiseLines, hexColor() (+8 more)

### Community 73 - "board.ts"
Cohesion: 0.16
Nodes (15): Módulos (servidor, `src/lib/content`, solo servidor salvo `paste.ts` y `completeness`), automationLog(), indicators(), load(), money(), now(), retiringSoonCount(), TABS (+7 more)

### Community 74 - "block-4.tsx"
Cohesion: 0.14
Nodes (17): Block4(), groups, IncludesData, ListKind, Mode, modes, Preview(), ResourceEditor() (+9 more)

### Community 75 - "[id]/page.tsx"
Cohesion: 0.36
Nodes (8): EditorPage(), ProgramEditor(), Props, fold(), listDepartures(), listPromotions(), completeness(), getProgramForEditor()

### Community 76 - "programId"
Cohesion: 0.29
Nodes (8): Ejemplo, Entrada, Errores, Respuesta correcta, Server action: `saveBlockAction(programId, version, block, rows)`, programId(), day(), departure()

### Community 77 - "departures.test.ts"
Cohesion: 0.22
Nodes (7): db(), history(), MARCH, rows(), server, users_, validate

### Community 78 - "clone.ts"
Cohesion: 0.12
Nodes (18): CHILD_META, ChildTable, CLONE_PARTS, cloneProgram(), DEPARTURE_META, isMtpeCode(), omit(), parseMtpeCode() (+10 more)

### Community 79 - "ProgramJson"
Cohesion: 0.12
Nodes (26): 1. Problema y objetivo, 2. Requisitos, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 8. Contrato de componente (sin endpoints nuevos) (+18 more)

### Community 80 - "program-detail.test.tsx"
Cohesion: 0.25
Nodes (7): AgencyContact, PassengerPhoto, ProgramDetailMedia, ProgramDownloads, departure, minimal, photo

### Community 81 - "departures-calendar.test.tsx"
Cohesion: 0.15
Nodes (13): react, react-dom, HomePage(), button(), Control, button(), ButtonProps, Departure (+5 more)

### Community 82 - "dependencies"
Cohesion: 0.29
Nodes (7): dependencies, drizzle-orm@0.45.4, next@16.4.6, pg@8.23.1, react@19.3.0, react-dom@19.3.0, pg

### Community 84 - "getPublishedProgramJson"
Cohesion: 0.47
Nodes (5): GET(), notFound(), get(), getPublishedProgramJson(), now()

### Community 85 - "promotions.test.ts"
Cohesion: 0.20
Nodes (7): conn(), lookup, people, root, SUMMER, trip(), trips

### Community 86 - "UX · Card del programa"
Cohesion: 0.10
Nodes (16): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, UX · Card del programa (+8 more)

### Community 87 - "blocks-4-6.test.tsx"
Cohesion: 0.14
Nodes (17): setProgramState(), updateProgram(), editorForm(), FormProps, hotels, itinerary, rates, refresh (+9 more)

### Community 89 - "program-card.tsx"
Cohesion: 0.39
Nodes (6): ProgramCard(), ProgramCardImage, ProgramCardProps, departure, program, render()

### Community 90 - "shell.test.tsx"
Cohesion: 0.14
Nodes (14): nextConfig, next, AdminLayout(), SessionShell(), ProgramSearch(), CmsShell(), focusContent(), navigation (+6 more)

### Community 91 - "catalog.ts"
Cohesion: 0.14
Nodes (14): Spec 002 · Ajustes P2 integrados, contentState, listItemKind, money(), pricedLines(), programRates, programRelated, quotaHistory (+6 more)

### Community 94 - "admin-create.ts"
Cohesion: 0.31
Nodes (7): AdminCreateError, causeCode(), Code, createAdmin(), LOCK_KEY, main(), users

## Knowledge Gaps
- **15 isolated node(s):** `ADR-0005`, `BACKUP_ARCHIVE`, `PGCONNECT_TIMEOUT`, `ADR-0005`, `ADR-0005` (+10 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 689 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **10 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `getDb()` connect `actions.test.ts` to `blocks.ts`, `programas/page.test.tsx`, `departures.ts`, `salidas/actions.ts`, `delete.test.ts`, `delete.ts`, `programs.test.ts`, `login/actions.ts`, `catalogs.ts`, `programs.ts`, `editor.ts`, `batch.ts`, `login/page.test.tsx`, `export.ts`, `retire-departures.ts`, `admin/page.tsx`, `promotions.ts`, `Server action: `createDeparturesAction(mtpeCode, dates, data, publish)``, `schema.test.ts`, `board.ts`, `[id]/page.tsx`, `departures.test.ts`, `clone.ts`, `getPublishedProgramJson`, `promotions.test.ts`, `admin-create.ts`?**
  _High betweenness centrality (0.095) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `formatMtpe()` (e.g. with `Spec 009 · Ola 2 integrada en Windows` and `5. Inventario de reutilización`) actually correct?**
  _`formatMtpe()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **What connects `ADR-0005`, `BACKUP_ARCHIVE`, `PGCONNECT_TIMEOUT` to the rest of the system?**
  _15 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `[NOMBRE DEL PROYECTO]` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `Spec 004 · Web: detalle del programa (Parte 1 · componente reutilizable)` to `devDependencies`, `blocks.ts`, `programas/page.test.tsx`, `retire-departures.test.ts`, `vista-previa/page.tsx`, `salidas/actions.ts`, `delete.test.ts`, `programs.test.ts`, `login/actions.ts`, `catalogs.ts`, `export.ts`, `blocks-7-9.test.tsx`, `editor.ts`, `login/page.test.tsx`, `dal.ts`, `block-5.tsx`, `export.ts`, `admin/page.tsx`, `package.json`, `formatMtpe`, `format.ts`, `schema.test.ts`, `actions.test.ts`, `board.ts`, `departures.test.ts`, `clone.ts`, `program-detail.test.tsx`, `departures-calendar.test.tsx`, `promotions.test.ts`, `blocks-4-6.test.tsx`, `program-card.tsx`, `shell.test.tsx`?**
  _High betweenness centrality (0.072) - this node is a cross-community bridge._
- **Should `Runbook` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._
- **Why does `react` connect `departures-calendar.test.tsx` to `programas/page.test.tsx`, `block-6.tsx`, `vista-previa/page.tsx`, `catalogs.ts`, `blocks-7-9.test.tsx`, `login/page.test.tsx`, `_editor/editor.tsx`, `block-5.tsx`, `admin/page.tsx`, `package.json`, `formatMtpe`, `format.ts`, `Spec 004 · Web: detalle del programa (Parte 1 · componente reutilizable)`, `formatMtpe`, `block-4.tsx`, `[id]/page.tsx`, `program-detail.test.tsx`, `dependencies`, `blocks-4-6.test.tsx`, `program-card.tsx`, `shell.test.tsx`?**
  _High betweenness centrality (0.063) - this node is a cross-community bridge._