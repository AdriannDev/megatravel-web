# Graph Report - Megatravel-Windows  (2026-12-04)

## Corpus Check
- 151 files · ~122,841 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 6, .toml 1, .example 1)

## Summary
- 1202 nodes · 2680 edges · 77 communities (67 shown, 10 thin omitted)
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 157 edges (avg confidence: 0.91)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `c1e3c5ca`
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
- programas/actions.ts
- delete.test.ts
- schema.ts
- delete.ts
- audit
- login/actions.ts
- catalogs.ts
- admin/page.test.tsx
- salidas/actions.ts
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
- jscpd@^5
- scripts
- schema.ts
- ADR-004 · Proceso diario de retirada (cron en Railway)
- _editor/editor.tsx
- export.ts
- formatMtpe
- package.json
- promotions.ts
- paste.ts
- programas/page.tsx
- eslint
- API · Spec 009 · CMS: gestión de programas
- drizzle-kit
- overrides
- schema.test.ts
- salidas.tsx
- actions.test.ts
- catalog.ts
- promotions.test.ts
- next
- departures.test.ts
- programs.test.ts
- Server action: `createDeparturesAction(mtpeCode, dates, data, publish)`
- ADR-003 · Sesiones y hash de contraseñas del CMS
- react

## God Nodes (most connected - your core abstractions)
1. `getDb()` - 86 edges
2. `drizzle-orm` - 37 edges
3. `redactDbErrors()` - 34 edges
4. `vitest` - 34 edges
5. `next` - 31 edges
6. `isId()` - 28 edges
7. `react` - 27 edges
8. `requireRole()` - 26 edges
9. `verifySession()` - 24 edges
10. `Estado del proyecto` - 20 edges

## Surprising Connections (you probably didn't know these)
- `5. Inventario de reutilización` --references--> `serializeProgram()`  [INFERRED]
  docs/specs/009-cms-gestion-programas/spec.md → src/lib/content/export.ts
- `Decisión` --references--> `isDepartureAvailable()`  [INFERRED]
  docs/arquitectura/adr/ADR-004-cron-retirada.md → src/lib/content/rules.ts
- `10. Tareas` --references--> `isDepartureAvailable()`  [INFERRED]
  docs/specs/002-modelo-contenido/spec.md → src/lib/content/rules.ts
- `Inicio y acciones sobre salidas (01–03, T10, T12, T15)` --references--> `quotaReviewStatus()`  [INFERRED]
  docs/specs/009-cms-gestion-programas/ux.md → src/lib/content/rules.ts
- `4. Fuera de alcance` --references--> `requireRole()`  [INFERRED]
  docs/specs/001b-datos-acceso-cms/spec.md → src/lib/auth/dal.ts

## Import Cycles
- 2-file cycle: `src/db/schema/catalog.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts`
- 3-file cycle: `src/db/schema.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts -> src/db/schema.ts`

## Communities (77 total, 10 thin omitted)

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
Nodes (12): devDependencies, knip@^6, @tailwindcss/turbopack@4.3.3, @types/node@^24, @types/react-dom@^19, typescript@^5, vitest@^5, knip (+4 more)

### Community 20 - "blocks.ts"
Cohesion: 0.06
Nodes (30): Ejemplo, Entrada, Errores, Respuesta correcta, Server action: `saveBlockAction(programId, version, block, rows)`, BAD, Block, blockAction() (+22 more)

### Community 21 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib (+11 more)

### Community 22 - "programas/page.test.tsx"
Cohesion: 0.17
Nodes (13): ButtonProps, buttons(), confirmation, program, refresh, replace, start, CascadeCounts() (+5 more)

### Community 23 - "ci.yml"
Cohesion: 0.07
Nodes (29): runs-on, services, steps, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, TEST_DATABASE_URL, jobs (+21 more)

### Community 24 - "Spec 001b · Datos y acceso al CMS"
Cohesion: 0.12
Nodes (19): API · Spec 001b · Sesiones, login y logout del CMS, Cambios, DAL (solo servidor): `src/lib/auth/dal.ts`, Errores y mensajes exactos, Server Action: `login(prevState, formData)`, Server Action: `logout()`, 10. Tareas, 1. Problema y objetivo (+11 more)

### Community 25 - "[codigo]/route.test.ts"
Cohesion: 0.25
Nodes (8): 3. No debe cambiar, GET(), notFound(), get(), server, getPublishedProgramJson(), now(), ProgramJson

### Community 26 - "Estado del proyecto"
Cohesion: 0.08
Nodes (25): Ajustes P2 y P3 pendientes de la Ola 4, Estado del proyecto, Evidencia local del 4 de diciembre de 2026, Evidencia local del 4 de diciembre de 2026, Evidencia local del 4 de diciembre de 2026, Evidencia local del 4 de diciembre de 2026, Evidencia local del 4 de diciembre de 2026, Siguiente paso · Decisión del Board sobre la spec 002 (+17 more)

### Community 27 - "retire-departures.test.ts"
Cohesion: 0.13
Nodes (10): db, dbUrl, departure(), fixedClock, NODE_OPTIONS, NOW, Run, server (+2 more)

### Community 28 - "backup.sh"
Cohesion: 0.50
Nodes (3): BACKUP_ARCHIVE, PGCONNECT_TIMEOUT, backup.sh script

### Community 30 - "departures.ts"
Cohesion: 0.12
Nodes (19): getDb(), BAD, CONFLICT, countOrNull(), createDeparture(), DepartureInput, Editable, isCount() (+11 more)

### Community 31 - "drizzle-orm"
Cohesion: 0.20
Nodes (9): drizzle-orm, GET(), ids, pg(), REVIEWED_AT, root, sessionOf, snapshot() (+1 more)

### Community 32 - "programas/actions.ts"
Cohesion: 0.05
Nodes (87): Cambios, 8. API (esbozo · Server Actions, nada público nuevo), removeCatalogItem(), InlineEdit(), cancel(), close(), submit(), validate() (+79 more)

### Community 33 - "delete.test.ts"
Cohesion: 0.17
Nodes (11): maintenance, NEW_LEAVES, Preview, preview(), PROGRAM_CASCADE, [program, departure, country, promotion], q(), ROLE_X_LEAF (+3 more)

### Community 34 - "schema.ts"
Cohesion: 0.15
Nodes (8): db, dbUrl, Run, server, sessions, ADR-0003, userRole, users

### Community 35 - "delete.ts"
Cohesion: 0.14
Nodes (21): batchCascade(), batchKey(), Cascade, cascade(), confirmDelete(), confirmDeleteDepartures(), CONFLICT, ENTITIES (+13 more)

### Community 36 - "audit"
Cohesion: 0.29
Nodes (7): Spec 002 · Ajustes P2 integrados, Datos (migración `drizzle/0003_*`, aditiva), audit(), money(), pricedLines(), bridge(), taxonomy()

### Community 37 - "login/actions.ts"
Cohesion: 0.24
Nodes (11): 6. Diseño, authenticate(), COOKIE, LoginState, LOGIN_PATH, b64(), derive(), hashPassword() (+3 more)

### Community 38 - "catalogs.ts"
Cohesion: 0.06
Nodes (54): Lecturas de servidor (RSC), upsertCatalogItemAction(), CatalogAlert(), CatalogEditor(), close(), fail(), open(), remove() (+46 more)

### Community 39 - "admin/page.test.tsx"
Cohesion: 0.06
Nodes (65): Respuesta correcta (`200`), 2. Requisitos, Módulos, 2. Requisitos, Módulos (servidor, `src/lib/content`, solo servidor salvo `paste.ts` y `completeness`), BoardControls(), BoardRetry(), BoardTabs() (+57 more)

### Community 40 - "salidas/actions.ts"
Cohesion: 0.20
Nodes (16): allowed(), FORBIDDEN, actor(), FORBIDDEN, ForbiddenError, requireRole(), Role, Session (+8 more)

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
Cohesion: 0.14
Nodes (13): 10. Tareas, 1. Problema y objetivo, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 9. UX, Fuentes (consultadas el 2026-12-02) (+5 more)

### Community 46 - "editor.ts"
Cohesion: 0.12
Nodes (9): CompletenessInput, ListKind, clock(), now(), previewProgram(), ProgramSearchResult, conn(), NOW (+1 more)

### Community 47 - "batch.ts"
Cohesion: 0.18
Nodes (16): bump(), CONFLICT, lock(), parseQuickDepartures(), QUICK_ADD_REASON, retireDepartures(), returned, reviewQuotas() (+8 more)

### Community 48 - "UX · Gestión de programas y salidas"
Cohesion: 0.14
Nodes (13): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Editor (08–16, T16–T18) (+5 more)

### Community 49 - "session.ts"
Cohesion: 0.15
Nodes (16): login(), errorMessages, LoginForm(), instant, LoginPage(), getCookie, useLoginActionState, createSession() (+8 more)

### Community 50 - "retire-departures.ts"
Cohesion: 0.15
Nodes (11): ADR-0004, Entity, errorCode(), LOCK_KEY, main(), retire(), ADR-0005, Tx (+3 more)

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
Cohesion: 0.11
Nodes (30): Editor(), errors, Group, groups, refreshCurrentData(), saveEditor(), states, general (+22 more)

### Community 56 - "export.ts"
Cohesion: 0.15
Nodes (13): optionalTours, programListItems, programRates, supplements, Departure, ListKind, plain(), plainOrNull() (+5 more)

### Community 57 - "formatMtpe"
Cohesion: 0.26
Nodes (11): QuickAdd(), searchProgramsAction(), date, Departures(), formatDate(), price, states, ProgramSearch() (+3 more)

### Community 59 - "package.json"
Cohesion: 0.17
Nodes (11): pg@8.23.1, tailwindcss@4.3.3, @types/react@^19, engines, node, name, private, version (+3 more)

### Community 60 - "promotions.ts"
Cohesion: 0.22
Nodes (10): upsertPromotion(), departures, CONFLICT, isDate(), parsePromotionInput(), PromotionInput, Target, promotion() (+2 more)

### Community 63 - "paste.ts"
Cohesion: 0.48
Nodes (5): InvalidLine, lines(), parseTable(), PastedDay, splitItinerary()

### Community 64 - "programas/page.tsx"
Cohesion: 0.19
Nodes (13): price, ProgramList(), ProgramsPage(), ProgramsView(), Props, states, fields, NewProgram() (+5 more)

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
Nodes (9): vitest, AUDIT_COLUMNS, CATALOG_COLUMNS, ColumnRow, columnTypes(), insertUser(), INVALID_PHC_HASHES, PROMOTION (+1 more)

### Community 70 - "salidas.tsx"
Cohesion: 0.15
Nodes (21): DuplicateDeparture(), Program, control, errors, Field, modal, reasons, secondary (+13 more)

### Community 71 - "actions.test.ts"
Cohesion: 0.18
Nodes (11): attempt(), failedAttempts(), form(), jar, LOGIN_FAILED, maintenance, revokeAllSessionsAsAdmin(), sessionCount() (+3 more)

### Community 72 - "catalog.ts"
Cohesion: 0.17
Nodes (11): contentState, itineraryDays, listItemKind, programHotels, programRelated, quotaHistory, quotaSource, stateChangeEntity (+3 more)

### Community 73 - "promotions.test.ts"
Cohesion: 0.18
Nodes (7): conn(), lookup, people, root, SUMMER, trip(), trips

### Community 75 - "next"
Cohesion: 0.24
Nodes (12): nextConfig, next, AdminLayout(), metadata, SessionShell(), CmsShell(), focusContent(), navigation (+4 more)

### Community 76 - "departures.test.ts"
Cohesion: 0.21
Nodes (9): programId(), db(), departure(), history(), MARCH, rows(), server, users_ (+1 more)

### Community 77 - "programs.test.ts"
Cohesion: 0.18
Nodes (7): admin, allPrograms(), created(), db(), ids, PERU, session

### Community 78 - "Server action: `createDeparturesAction(mtpeCode, dates, data, publish)`"
Cohesion: 0.17
Nodes (13): Ejemplo, Ejemplo, Entrada, Entrada, Errores, Errores, Respuesta correcta, Respuesta correcta (+5 more)

### Community 79 - "ADR-003 · Sesiones y hash de contraseñas del CMS"
Cohesion: 0.29
Nodes (6): ADR-003 · Sesiones y hash de contraseñas del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-11-28), Impacto por agente, Motivo y trade-offs

### Community 82 - "react"
Cohesion: 0.18
Nodes (9): dependencies, drizzle-orm@0.45.4, next@16.4.6, react@19.3.0, react-dom@19.3.0, react, react-dom, metadata (+1 more)

## Knowledge Gaps
- **15 isolated node(s):** `ADR-0005`, `BACKUP_ARCHIVE`, `PGCONNECT_TIMEOUT`, `ADR-0005`, `ADR-0005` (+10 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 589 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **10 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `getDb()` connect `departures.ts` to `blocks.ts`, `[codigo]/route.test.ts`, `drizzle-orm`, `programas/actions.ts`, `delete.test.ts`, `delete.ts`, `login/actions.ts`, `catalogs.ts`, `admin/page.test.tsx`, `editor.ts`, `batch.ts`, `session.ts`, `retire-departures.ts`, `schema.ts`, `_editor/editor.tsx`, `export.ts`, `promotions.ts`, `programas/page.tsx`, `schema.test.ts`, `actions.test.ts`, `promotions.test.ts`, `departures.test.ts`, `programs.test.ts`, `Server action: `createDeparturesAction(mtpeCode, dates, data, publish)``?**
  _High betweenness centrality (0.095) - this node is a cross-community bridge._
- **What connects `ADR-0005`, `BACKUP_ARCHIVE`, `PGCONNECT_TIMEOUT` to the rest of the system?**
  _15 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `[NOMBRE DEL PROYECTO]` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._
- **Why does `drizzle-orm` connect `drizzle-orm` to `blocks.ts`, `[codigo]/route.test.ts`, `retire-departures.test.ts`, `departures.ts`, `programas/actions.ts`, `delete.test.ts`, `schema.ts`, `delete.ts`, `login/actions.ts`, `catalogs.ts`, `admin/page.test.tsx`, `taxonomy.ts`, `editor.ts`, `batch.ts`, `session.ts`, `retire-departures.ts`, `schema.ts`, `export.ts`, `package.json`, `promotions.ts`, `schema.test.ts`, `actions.test.ts`, `catalog.ts`, `promotions.test.ts`, `departures.test.ts`, `programs.test.ts`, `react`?**
  _High betweenness centrality (0.062) - this node is a cross-community bridge._
- **Should `Runbook` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `schema.test.ts` to `devDependencies`, `blocks.ts`, `programas/page.test.tsx`, `[codigo]/route.test.ts`, `retire-departures.test.ts`, `drizzle-orm`, `programas/actions.ts`, `delete.test.ts`, `schema.ts`, `login/actions.ts`, `catalogs.ts`, `admin/page.test.tsx`, `salidas/actions.ts`, `editor.ts`, `session.ts`, `_editor/editor.tsx`, `export.ts`, `package.json`, `paste.ts`, `programas/page.tsx`, `actions.test.ts`, `promotions.test.ts`, `next`, `departures.test.ts`, `programs.test.ts`, `react`?**
  _High betweenness centrality (0.055) - this node is a cross-community bridge._
- **Should `Funcionales` be split into smaller, more focused modules?**
  _Cohesion score 0.08695652173913043 - nodes in this community are weakly interconnected._