# Graph Report - Megatravel-Windows  (2026-12-04)

## Corpus Check
- 143 files · ~112,419 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 6, .toml 1, .example 1)

## Summary
- 1096 nodes · 2333 edges · 82 communities (71 shown, 11 thin omitted)
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 136 edges (avg confidence: 0.91)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `6aed9c28`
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
- rules.ts
- ci.yml
- Spec 001b · Datos y acceso al CMS
- [codigo]/route.test.ts
- Estado del proyecto
- retire-departures.test.ts
- backup.sh
- diseno/README.md
- departures.ts
- drizzle-orm
- programs.ts
- delete.test.ts
- batch.test.ts
- delete.ts
- board.test.ts
- login/actions.ts
- catalogs.ts
- admin/page.test.tsx
- requireRole
- Spec 002 · Modelo de contenido y API
- ADR-005 · Concurrencia optimista en el contenido del CMS
- taxonomy.ts
- react
- Spec 009 · CMS: gestión de programas
- editor.ts
- batch.ts
- UX · Gestión de programas y salidas
- session.ts
- retire-departures.ts
- CatalogEditor
- scripts
- shell.test.tsx
- ADR-004 · Proceso diario de retirada (cron en Railway)
- Endpoint: `GET /api/programas/[codigo]`
- export.ts
- programas/actions.ts
- salidas/actions.ts
- package.json
- promotions.ts
- catalogs.test.ts
- requireRole
- paste.ts
- programas/page.test.tsx
- eslint
- Orquestación de Megatravel en Windows
- drizzle-kit
- overrides
- schema.ts
- board.ts
- actions.test.ts
- catalog.ts
- promotions.test.ts
- clone.ts
- login/page.test.tsx
- departures.test.ts
- programs.test.ts
- audit
- ADR-003 · Sesiones y hash de contraseñas del CMS
- vitest
- jscpd@^5

## God Nodes (most connected - your core abstractions)
1. `getDb()` - 84 edges
2. `drizzle-orm` - 37 edges
3. `vitest` - 33 edges
4. `redactDbErrors()` - 32 edges
5. `isId()` - 29 edges
6. `next` - 27 edges
7. `requireRole()` - 25 edges
8. `verifySession()` - 22 edges
9. `react` - 20 edges
10. `compilerOptions` - 17 edges

## Surprising Connections (you probably didn't know these)
- `Utilidades de cliente: `src/lib/content/paste.ts` (R15)` --references--> `saveBlockAction()`  [INFERRED]
  docs/specs/009-cms-gestion-programas/api.md → src/app/admin/programas/actions.ts
- `Server action: `setDepartureStateAction(id, version, state, reason)`` --references--> `setDepartureStateVersioned()`  [INFERRED]
  docs/specs/009-cms-gestion-programas/api.md → src/lib/content/batch.ts
- `Entrada` --references--> `parseMtpe()`  [INFERRED]
  docs/specs/009-cms-gestion-programas/api.md → src/lib/content/mtpe.ts
- `Server action: `assignPromotionAction(targets, promotionId)`` --references--> `assignPromotion()`  [INFERRED]
  docs/specs/009-cms-gestion-programas/api.md → src/lib/content/promotions.ts
- `5. Inventario de reutilización` --references--> `serializeProgram()`  [INFERRED]
  docs/specs/009-cms-gestion-programas/spec.md → src/lib/content/export.ts

## Import Cycles
- 2-file cycle: `src/db/schema/catalog.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts`
- 3-file cycle: `src/db/schema.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts -> src/db/schema.ts`

## Communities (82 total, 11 thin omitted)

### Community 0 - "_common.py"
Cohesion: 0.16
Nodes (5): block(), load_config(), normalize(), ok(), read_event()

### Community 1 - "[NOMBRE DEL PROYECTO]"
Cohesion: 0.13
Nodes (14): Comandos, Contexto (semáforo), Continuidad en Windows, Convenciones, Cron de retirada en Railway, Cómo respondes, Cómo se trabaja (siempre), Dónde está cada cosa (+6 more)

### Community 2 - "Constitución"
Cohesion: 0.20
Nodes (9): Constitución, I. Simplicidad, II. Anti-abstracción, III. Reutilización, IV. Calidad, V. Seguridad, VI. Proceso, VII. Experiencia de usuario (si hay UI) (+1 more)

### Community 3 - "Brief"
Cohesion: 0.20
Nodes (9): Alcance, Brief, Datos, Métricas de éxito, Objetivo de la primera versión, Preguntas abiertas, Problema, Restricciones (+1 more)

### Community 4 - "Runbook"
Cohesion: 0.20
Nodes (9): Backup diario de PostgreSQL (R14), Desplegar, Entornos, Evidencia de `develop`, Migraciones, Restaurar y verificar en una BD aparte, Rollback, Runbook (+1 more)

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
Nodes (12): devDependencies, knip@^6, @tailwindcss/turbopack@4.3.3, @types/node@^24, @types/react-dom@^19, typescript@^5, vitest@^5, knip (+4 more)

### Community 20 - "blocks.ts"
Cohesion: 0.07
Nodes (24): BAD, Block, blockAction(), BLOCKS, bridge(), CONFLICT, Field, id() (+16 more)

### Community 21 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib (+11 more)

### Community 22 - "rules.ts"
Cohesion: 0.22
Nodes (19): Respuesta correcta (`200`), 2. Requisitos, Módulos, 2. Requisitos, amount(), serializeProgram(), Clock, DepartureRuleInput (+11 more)

### Community 23 - "ci.yml"
Cohesion: 0.07
Nodes (29): runs-on, services, steps, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, TEST_DATABASE_URL, jobs (+21 more)

### Community 24 - "Spec 001b · Datos y acceso al CMS"
Cohesion: 0.17
Nodes (12): Server Action: `logout()`, 10. Tareas, 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 7. Complejidad justificada, 8. API (esbozo) (+4 more)

### Community 25 - "[codigo]/route.test.ts"
Cohesion: 0.25
Nodes (6): GET(), notFound(), get(), server, getPublishedProgramJson(), now()

### Community 26 - "Estado del proyecto"
Cohesion: 0.12
Nodes (16): Estado del proyecto, Evidencia local del 4 de diciembre de 2026, Siguiente paso · Decisión del Board sobre la spec 002, Spec 001b · Corrección R7 integrada, Spec 001b · Ola 1 integrada, Spec 001b · Ola 2 integrada, Spec 001b · Ola 3 integrada, Spec 001b · Ola 4 integrada (+8 more)

### Community 27 - "retire-departures.test.ts"
Cohesion: 0.13
Nodes (10): db, dbUrl, departure(), fixedClock, NODE_OPTIONS, NOW, Run, server (+2 more)

### Community 28 - "backup.sh"
Cohesion: 0.50
Nodes (3): BACKUP_ARCHIVE, PGCONNECT_TIMEOUT, backup.sh script

### Community 30 - "departures.ts"
Cohesion: 0.11
Nodes (22): getDb(), BAD, CONFLICT, countOrNull(), createDeparture(), DepartureInput, Editable, isCount() (+14 more)

### Community 31 - "drizzle-orm"
Cohesion: 0.20
Nodes (9): drizzle-orm, GET(), ids, pg(), REVIEWED_AT, root, sessionOf, snapshot() (+1 more)

### Community 32 - "programs.ts"
Cohesion: 0.11
Nodes (14): CONFLICT, CREATE_FIELDS, DbTx, DUPLICATE_CODE, Editable, FIELDS, integer(), INVALID (+6 more)

### Community 33 - "delete.test.ts"
Cohesion: 0.15
Nodes (12): maintenance, NEW_LEAVES, Preview, preview(), PROGRAM_CASCADE, [program, departure, country, promotion], q(), ROLE_X_LEAF (+4 more)

### Community 34 - "batch.test.ts"
Cohesion: 0.16
Nodes (13): QUICK_ADD_REASON, admin, all(), COMMON, Created, pg(), quotaLog(), ROLES (+5 more)

### Community 35 - "delete.ts"
Cohesion: 0.15
Nodes (14): Cascade, cascade(), confirmDelete(), CONFLICT, ENTITIES, Entity, LEAVES, previewDelete() (+6 more)

### Community 36 - "board.test.ts"
Cohesion: 0.17
Nodes (8): TABS, conn(), EXPECTED, FIXTURE, ids, NOW, program, root

### Community 37 - "login/actions.ts"
Cohesion: 0.15
Nodes (17): 6. Diseño, AdminCreateError, causeCode(), Code, createAdmin(), LOCK_KEY, main(), authenticate() (+9 more)

### Community 38 - "catalogs.ts"
Cohesion: 0.08
Nodes (32): allowed(), upsertCatalogItemAction(), CatalogAlert(), CatalogError, CatalogFields(), errors, Item, Operation (+24 more)

### Community 39 - "admin/page.test.tsx"
Cohesion: 0.11
Nodes (25): BoardControls(), BoardRetry(), BoardTabs(), labels, monthLabel, tabs, metadata, AdminPage() (+17 more)

### Community 40 - "requireRole"
Cohesion: 0.16
Nodes (19): Decisión, API · Spec 001b · Sesiones, login y logout del CMS, Cambios, DAL (solo servidor): `src/lib/auth/dal.ts`, Errores y mensajes exactos, Server Action: `login(prevState, formData)`, 2. Requisitos, FORBIDDEN (+11 more)

### Community 41 - "Spec 002 · Modelo de contenido y API"
Cohesion: 0.12
Nodes (15): 10. Tareas, 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 8. API (esbozo) (+7 more)

### Community 42 - "ADR-005 · Concurrencia optimista en el contenido del CMS"
Cohesion: 0.29
Nodes (6): ADR-005 · Concurrencia optimista en el contenido del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 43 - "taxonomy.ts"
Cohesion: 0.18
Nodes (12): airlines, categories, countries, cruiseLines, hexColor(), hotelCategories, origins, programAirlines (+4 more)

### Community 44 - "react"
Cohesion: 0.18
Nodes (9): dependencies, drizzle-orm@0.45.4, next@16.4.6, react@19.3.0, react-dom@19.3.0, react, react-dom, metadata (+1 more)

### Community 45 - "Spec 009 · CMS: gestión de programas"
Cohesion: 0.14
Nodes (13): 10. Tareas, 1. Problema y objetivo, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 9. UX, Fuentes (consultadas el 2026-12-02) (+5 more)

### Community 46 - "editor.ts"
Cohesion: 0.11
Nodes (15): Completeness, completeness(), CompletenessInput, ListKind, clock(), fold(), getProgramForEditor(), listPrograms() (+7 more)

### Community 47 - "batch.ts"
Cohesion: 0.19
Nodes (16): bump(), CONFLICT, createDepartures(), lock(), parseQuickDepartures(), retireDepartures(), returned, reviewQuotas() (+8 more)

### Community 48 - "UX · Gestión de programas y salidas"
Cohesion: 0.14
Nodes (13): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Editor (08–16, T16–T18) (+5 more)

### Community 49 - "session.ts"
Cohesion: 0.21
Nodes (9): createSession(), Db, deleteSession(), hashToken(), SESSION_COOKIE, ADR-0003, validateSessionToken(), config (+1 more)

### Community 50 - "retire-departures.ts"
Cohesion: 0.15
Nodes (11): ADR-0004, Entity, errorCode(), LOCK_KEY, main(), retire(), ADR-0005, Tx (+3 more)

### Community 51 - "CatalogEditor"
Cohesion: 0.09
Nodes (31): API · Spec 009 · CMS: gestión de programas, Ejemplo, Ejemplo, Entrada, Entrada, Errores, Errores, Lecturas de servidor (RSC) (+23 more)

### Community 52 - "scripts"
Cohesion: 0.14
Nodes (14): scripts, admin:create, build, check, db:generate, db:migrate, dev, dup (+6 more)

### Community 53 - "shell.test.tsx"
Cohesion: 0.26
Nodes (11): nextConfig, next, AdminLayout(), SessionShell(), CmsShell(), focusContent(), navigation, RetirementBadge() (+3 more)

### Community 54 - "ADR-004 · Proceso diario de retirada (cron en Railway)"
Cohesion: 0.29
Nodes (6): ADR-004 · Proceso diario de retirada (cron en Railway), Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 55 - "Endpoint: `GET /api/programas/[codigo]`"
Cohesion: 0.22
Nodes (8): API · Spec 002 · Programa publicado, Cambios, Ejemplo, Endpoint: `GET /api/programas/[codigo]`, Entrada, Errores, 3. No debe cambiar, ProgramJson

### Community 56 - "export.ts"
Cohesion: 0.15
Nodes (13): optionalTours, programListItems, programRates, supplements, Departure, ListKind, plain(), plainOrNull() (+5 more)

### Community 57 - "programas/actions.ts"
Cohesion: 0.29
Nodes (20): removeCatalogItem(), actor(), administrador(), cloneProgramAction(), confirmDelete(), createDeparture(), createProgram(), FORBIDDEN (+12 more)

### Community 58 - "salidas/actions.ts"
Cohesion: 0.18
Nodes (21): Cambios, 8. API (esbozo · Server Actions, nada público nuevo), errors, Field, InlineEdit(), cancel(), close(), submit() (+13 more)

### Community 59 - "package.json"
Cohesion: 0.17
Nodes (11): pg@8.23.1, tailwindcss@4.3.3, @types/react@^19, engines, node, name, private, version (+3 more)

### Community 60 - "promotions.ts"
Cohesion: 0.25
Nodes (8): departures, CONFLICT, isDate(), parsePromotionInput(), PromotionInput, Target, ADR-0005, upsertPromotion()

### Community 61 - "catalogs.test.ts"
Cohesion: 0.25
Nodes (7): db(), lookup, NEW, server, sizes(), staff, TABLES

### Community 62 - "requireRole"
Cohesion: 0.47
Nodes (5): actor(), assignPromotion(), FORBIDDEN, upsertPromotion(), VALIDATION

### Community 63 - "paste.ts"
Cohesion: 0.48
Nodes (5): InvalidLine, lines(), parseTable(), PastedDay, splitItinerary()

### Community 64 - "programas/page.test.tsx"
Cohesion: 0.09
Nodes (36): columns, date, DateLabel(), DepartureList(), DepartureTable(), Editable, price, stateOptions (+28 more)

### Community 65 - "eslint"
Cohesion: 0.40
Nodes (4): eslint@^9, eslint-config-next@16.4.6, eslint, eslint-config-next

### Community 66 - "Orquestación de Megatravel en Windows"
Cohesion: 0.50
Nodes (3): Ejecutar y revisar, Equipo, Orquestación de Megatravel en Windows

### Community 68 - "overrides"
Cohesion: 0.67
Nodes (3): esbuild, overrides, @esbuild-kit/core-utils

### Community 69 - "schema.ts"
Cohesion: 0.08
Nodes (15): db, dbUrl, Run, server, sessions, AUDIT_COLUMNS, CATALOG_COLUMNS, ColumnRow (+7 more)

### Community 70 - "board.ts"
Cohesion: 0.35
Nodes (10): Módulos (servidor, `src/lib/content`, solo servidor salvo `paste.ts` y `completeness`), automationLog(), indicators(), load(), money(), now(), retiringSoonCount(), addDays() (+2 more)

### Community 71 - "actions.test.ts"
Cohesion: 0.18
Nodes (11): attempt(), failedAttempts(), form(), jar, LOGIN_FAILED, maintenance, revokeAllSessionsAsAdmin(), sessionCount() (+3 more)

### Community 72 - "catalog.ts"
Cohesion: 0.17
Nodes (11): contentState, itineraryDays, listItemKind, programHotels, programRelated, quotaHistory, quotaSource, stateChangeEntity (+3 more)

### Community 73 - "promotions.test.ts"
Cohesion: 0.20
Nodes (7): conn(), lookup, people, root, SUMMER, trip(), trips

### Community 74 - "clone.ts"
Cohesion: 0.25
Nodes (10): CHILD_META, ChildTable, CLONE_PARTS, cloneProgram(), DEPARTURE_META, isMtpeCode(), omit(), parseMtpeCode() (+2 more)

### Community 75 - "login/page.test.tsx"
Cohesion: 0.36
Nodes (7): login(), errorMessages, LoginForm(), instant, LoginPage(), getCookie, useLoginActionState

### Community 76 - "departures.test.ts"
Cohesion: 0.24
Nodes (7): db(), history(), MARCH, rows(), server, users_, validate

### Community 77 - "programs.test.ts"
Cohesion: 0.22
Nodes (7): admin, allPrograms(), created(), db(), ids, PERU, session

### Community 78 - "audit"
Cohesion: 0.29
Nodes (7): Spec 002 · Ajustes P2 integrados, Datos (migración `drizzle/0003_*`, aditiva), audit(), money(), pricedLines(), bridge(), taxonomy()

### Community 79 - "ADR-003 · Sesiones y hash de contraseñas del CMS"
Cohesion: 0.33
Nodes (5): ADR-003 · Sesiones y hash de contraseñas del CMS, Cómo revertir, Fuentes (consultadas el 2026-11-28), Impacto por agente, Motivo y trade-offs

## Knowledge Gaps
- **14 isolated node(s):** `ADR-0005`, `ADR-0005`, `ADR-0005`, `ADR-0005`, `BACKUP_ARCHIVE` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 548 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **11 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `getDb()` connect `departures.ts` to `blocks.ts`, `[codigo]/route.test.ts`, `drizzle-orm`, `programs.ts`, `delete.test.ts`, `batch.test.ts`, `delete.ts`, `board.test.ts`, `login/actions.ts`, `catalogs.ts`, `admin/page.test.tsx`, `editor.ts`, `batch.ts`, `session.ts`, `retire-departures.ts`, `export.ts`, `salidas/actions.ts`, `promotions.ts`, `catalogs.test.ts`, `programas/page.test.tsx`, `schema.ts`, `board.ts`, `actions.test.ts`, `promotions.test.ts`, `clone.ts`, `departures.test.ts`, `programs.test.ts`?**
  _High betweenness centrality (0.100) - this node is a cross-community bridge._
- **What connects `ADR-0005`, `ADR-0005`, `ADR-0005` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `[NOMBRE DEL PROYECTO]` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._
- **Why does `drizzle-orm` connect `drizzle-orm` to `blocks.ts`, `[codigo]/route.test.ts`, `retire-departures.test.ts`, `departures.ts`, `programs.ts`, `delete.test.ts`, `batch.test.ts`, `delete.ts`, `board.test.ts`, `login/actions.ts`, `catalogs.ts`, `taxonomy.ts`, `react`, `editor.ts`, `batch.ts`, `session.ts`, `retire-departures.ts`, `export.ts`, `package.json`, `promotions.ts`, `catalogs.test.ts`, `schema.ts`, `board.ts`, `actions.test.ts`, `catalog.ts`, `promotions.test.ts`, `clone.ts`, `departures.test.ts`, `programs.test.ts`?**
  _High betweenness centrality (0.085) - this node is a cross-community bridge._
- **Should `Funcionales` be split into smaller, more focused modules?**
  _Cohesion score 0.08695652173913043 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `vitest` to `devDependencies`, `blocks.ts`, `rules.ts`, `[codigo]/route.test.ts`, `retire-departures.test.ts`, `drizzle-orm`, `delete.test.ts`, `batch.test.ts`, `board.test.ts`, `login/actions.ts`, `catalogs.ts`, `admin/page.test.tsx`, `requireRole`, `react`, `editor.ts`, `session.ts`, `shell.test.tsx`, `export.ts`, `package.json`, `catalogs.test.ts`, `paste.ts`, `programas/page.test.tsx`, `schema.ts`, `board.ts`, `actions.test.ts`, `promotions.test.ts`, `login/page.test.tsx`, `departures.test.ts`, `programs.test.ts`?**
  _High betweenness centrality (0.068) - this node is a cross-community bridge._
- **Should `blocks.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06951871657754011 - nodes in this community are weakly interconnected._