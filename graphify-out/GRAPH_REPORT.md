# Graph Report - MEG-100-DevOps  (2026-12-03)

## Corpus Check
- 110 files · ~82,986 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 6, .toml 1, .example 1)

## Summary
- 823 nodes · 1584 edges · 57 communities (48 shown, 9 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 77 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `a0dfca04`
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
- package.json
- login/actions.ts
- compilerOptions
- board.ts
- ci.yml
- verifySession
- export.ts
- Estado del proyecto
- retire-departures.test.ts
- backup.sh
- diseno/README.md
- departures.ts
- getDb
- programs.ts
- session.ts
- batch.test.ts
- delete.ts
- programs.test.ts
- login/actions.ts
- departures.test.ts
- schema.test.ts
- admin-create.ts
- Spec 002 · Modelo de contenido y API
- ADR-005 · Concurrencia optimista en el contenido del CMS
- taxonomy.ts
- vitest
- Spec 009 · CMS: gestión de programas
- promotions.test.ts
- next
- UX · Gestión de programas y salidas
- guard.test.ts
- catalog.ts
- dependencies
- admin-create.test.ts
- drizzle-orm
- ADR-004 · Proceso diario de retirada (cron en Railway)
- Endpoint: `GET /api/programas/[codigo]`
- export.test.ts

## God Nodes (most connected - your core abstractions)
1. `getDb()` - 62 edges
2. `drizzle-orm` - 29 edges
3. `redactDbErrors()` - 25 edges
4. `vitest` - 24 edges
5. `requireRole()` - 20 edges
6. `isId()` - 17 edges
7. `compilerOptions` - 17 edges
8. `Estado del proyecto` - 15 edges
9. `next` - 15 edges
10. `hoursSince()` - 14 edges

## Surprising Connections (you probably didn't know these)
- `5. Inventario de reutilización` --references--> `serializeProgram()`  [INFERRED]
  docs/specs/009-cms-gestion-programas/spec.md → src/lib/content/export.ts
- `Inicio y acciones sobre salidas (01–03, T10, T12, T15)` --references--> `quotaReviewStatus()`  [INFERRED]
  docs/specs/009-cms-gestion-programas/ux.md → src/lib/content/rules.ts
- `Decisión` --references--> `isDepartureAvailable()`  [INFERRED]
  docs/arquitectura/adr/ADR-004-cron-retirada.md → src/lib/content/rules.ts
- `10. Tareas` --references--> `isDepartureAvailable()`  [INFERRED]
  docs/specs/002-modelo-contenido/spec.md → src/lib/content/rules.ts
- `4. Fuera de alcance` --references--> `requireRole()`  [INFERRED]
  docs/specs/001b-datos-acceso-cms/spec.md → src/lib/auth/dal.ts

## Import Cycles
- 2-file cycle: `src/db/schema/catalog.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts`
- 3-file cycle: `src/db/schema.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts -> src/db/schema.ts`

## Communities (57 total, 9 thin omitted)

### Community 0 - "_common.py"
Cohesion: 0.16
Nodes (5): block(), load_config(), normalize(), ok(), read_event()

### Community 1 - "[NOMBRE DEL PROYECTO]"
Cohesion: 0.14
Nodes (13): Comandos, Contexto (semáforo), Convenciones, Cron de retirada en Railway, Cómo respondes, Cómo se trabaja (siempre), Dónde está cada cosa, Gotchas (+5 more)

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

### Community 14 - "package.json"
Cohesion: 0.05
Nodes (46): devDependencies, drizzle-kit@0.31.11, eslint@^9, eslint-config-next@16.4.6, jscpd@^5, knip@^6, tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3 (+38 more)

### Community 20 - "login/actions.ts"
Cohesion: 0.36
Nodes (7): login(), errorMessages, LoginForm(), instant, LoginPage(), getCookie, useLoginActionState

### Community 21 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib (+11 more)

### Community 22 - "board.ts"
Cohesion: 0.08
Nodes (45): Respuesta correcta (`200`), 2. Requisitos, Módulos, 2. Requisitos, Módulos (servidor, `src/lib/content`, solo servidor salvo `paste.ts` y `completeness`), automationLog(), BoardFilters, BoardGroup (+37 more)

### Community 23 - "ci.yml"
Cohesion: 0.07
Nodes (29): runs-on, services, steps, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, TEST_DATABASE_URL, jobs (+21 more)

### Community 24 - "verifySession"
Cohesion: 0.08
Nodes (27): ADR-003 · Sesiones y hash de contraseñas del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-11-28), Impacto por agente, Motivo y trade-offs, API · Spec 001b · Sesiones, login y logout del CMS, Cambios (+19 more)

### Community 25 - "export.ts"
Cohesion: 0.15
Nodes (19): 3. No debe cambiar, GET(), notFound(), get(), server, departures, itineraryDays, optionalTours (+11 more)

### Community 26 - "Estado del proyecto"
Cohesion: 0.13
Nodes (14): Estado del proyecto, Siguiente paso · Decisión del Board sobre la spec 002, Spec 001b · Corrección R7 integrada, Spec 001b · Ola 1 integrada, Spec 001b · Ola 2 integrada, Spec 001b · Ola 3 integrada, Spec 001b · Ola 4 integrada, Spec 002 · Corrección A-01 integrada (+6 more)

### Community 27 - "retire-departures.test.ts"
Cohesion: 0.08
Nodes (19): ADR-0004, Entity, errorCode(), LOCK_KEY, main(), retire(), db, dbUrl (+11 more)

### Community 28 - "backup.sh"
Cohesion: 0.50
Nodes (3): BACKUP_ARCHIVE, PGCONNECT_TIMEOUT, backup.sh script

### Community 30 - "departures.ts"
Cohesion: 0.13
Nodes (14): BAD, CONFLICT, countOrNull(), DepartureInput, Editable, isCount(), isoDate(), now() (+6 more)

### Community 31 - "getDb"
Cohesion: 0.14
Nodes (17): attempt(), failedAttempts(), form(), jar, LOGIN_FAILED, maintenance, revokeAllSessionsAsAdmin(), sessionCount() (+9 more)

### Community 32 - "programs.ts"
Cohesion: 0.12
Nodes (12): CONFLICT, Editable, FIELDS, integer(), INVALID, MANUAL_STATES, NewProgram, ProgramInput (+4 more)

### Community 33 - "session.ts"
Cohesion: 0.07
Nodes (62): 8. API (esbozo · Server Actions, nada público nuevo), actor(), administrador(), confirmDelete(), createDeparture(), FORBIDDEN, previewDelete(), reviewQuota() (+54 more)

### Community 34 - "batch.test.ts"
Cohesion: 0.09
Nodes (26): bump(), CONFLICT, createDepartures(), lock(), parseQuickDepartures(), QUICK_ADD_REASON, retireDepartures(), returned (+18 more)

### Community 35 - "delete.ts"
Cohesion: 0.14
Nodes (17): Cascade, cascade(), Confirmation, confirmDelete(), CONFLICT, ENTITIES, Entity, LEAVES (+9 more)

### Community 36 - "programs.test.ts"
Cohesion: 0.20
Nodes (10): createProgram(), createProgram(), parseProgramInput(), admin, allPrograms(), created(), db(), ids (+2 more)

### Community 37 - "login/actions.ts"
Cohesion: 0.20
Nodes (14): 6. Diseño, authenticate(), COOKIE, LoginState, LOGIN_PATH, b64(), derive(), hashPassword() (+6 more)

### Community 38 - "departures.test.ts"
Cohesion: 0.19
Nodes (11): programId(), quotaHistory, db(), departure(), history(), MARCH, rows(), server (+3 more)

### Community 39 - "schema.test.ts"
Cohesion: 0.12
Nodes (13): contentState, programRelated, tourCatalog, sessions, AUDIT_COLUMNS, CATALOG_COLUMNS, ColumnRow, columnTypes() (+5 more)

### Community 40 - "admin-create.ts"
Cohesion: 0.31
Nodes (7): AdminCreateError, causeCode(), Code, createAdmin(), LOCK_KEY, main(), users

### Community 41 - "Spec 002 · Modelo de contenido y API"
Cohesion: 0.12
Nodes (15): 10. Tareas, 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 8. API (esbozo) (+7 more)

### Community 42 - "ADR-005 · Concurrencia optimista en el contenido del CMS"
Cohesion: 0.29
Nodes (6): ADR-005 · Concurrencia optimista en el contenido del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 43 - "taxonomy.ts"
Cohesion: 0.16
Nodes (15): Datos (migración `drizzle/0003_*`, aditiva), audit(), airlines, bridge(), categories, countries, hexColor(), hotelCategories (+7 more)

### Community 44 - "vitest"
Cohesion: 0.27
Nodes (6): react-dom@19.3.0, react, react-dom, vitest, metadata, HomePage()

### Community 45 - "Spec 009 · CMS: gestión de programas"
Cohesion: 0.14
Nodes (13): 10. Tareas, 1. Problema y objetivo, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 9. UX, Fuentes (consultadas el 2026-12-02) (+5 more)

### Community 46 - "promotions.test.ts"
Cohesion: 0.22
Nodes (7): conn(), lookup, people, root, SUMMER, trip(), trips

### Community 47 - "next"
Cohesion: 0.22
Nodes (4): nextConfig, next, metadata, register()

### Community 48 - "UX · Gestión de programas y salidas"
Cohesion: 0.14
Nodes (13): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Editor (08–16, T16–T18) (+5 more)

### Community 49 - "guard.test.ts"
Cohesion: 0.29
Nodes (4): SESSION_COOKIE, validateSessionToken(), config, proxy()

### Community 50 - "catalog.ts"
Cohesion: 0.17
Nodes (12): Spec 002 · Ajustes P2 integrados, listItemKind, money(), mtpeCodeSeq, pricedLines(), programHotels, quotaSource, stateChangeEntity (+4 more)

### Community 51 - "dependencies"
Cohesion: 0.33
Nodes (6): dependencies, drizzle-orm@0.45.4, next@16.4.6, pg@8.23.1, react@19.3.0, pg

### Community 52 - "admin-create.test.ts"
Cohesion: 0.25
Nodes (4): db, dbUrl, Run, server

### Community 54 - "ADR-004 · Proceso diario de retirada (cron en Railway)"
Cohesion: 0.29
Nodes (6): ADR-004 · Proceso diario de retirada (cron en Railway), Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 55 - "Endpoint: `GET /api/programas/[codigo]`"
Cohesion: 0.29
Nodes (6): API · Spec 002 · Programa publicado, Cambios, Ejemplo, Endpoint: `GET /api/programas/[codigo]`, Entrada, Errores

### Community 56 - "export.test.ts"
Cohesion: 0.29
Nodes (5): plain(), plainOrNull(), ProgramRows, clock, rows

## Knowledge Gaps
- **13 isolated node(s):** `ADR-0005`, `ADR-0005`, `ADR-0005`, `ADR-0003`, `BACKUP_ARCHIVE` (+8 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 430 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **9 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `drizzle-orm` connect `drizzle-orm` to `package.json`, `board.ts`, `export.ts`, `retire-departures.test.ts`, `departures.ts`, `getDb`, `programs.ts`, `session.ts`, `batch.test.ts`, `delete.ts`, `programs.test.ts`, `login/actions.ts`, `departures.test.ts`, `schema.test.ts`, `admin-create.ts`, `taxonomy.ts`, `promotions.test.ts`, `catalog.ts`, `dependencies`, `admin-create.test.ts`?**
  _High betweenness centrality (0.097) - this node is a cross-community bridge._
- **Are the 6 inferred relationships involving `requireRole()` (e.g. with `Decisión` and `Cambios`) actually correct?**
  _`requireRole()` has 6 INFERRED edges - model-reasoned connections that need verification._
- **What connects `ADR-0005`, `ADR-0005`, `ADR-0005` to the rest of the system?**
  _13 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `[NOMBRE DEL PROYECTO]` be split into smaller, more focused modules?**
  _Cohesion score 0.14285714285714285 - nodes in this community are weakly interconnected._
- **Why does `getDb()` connect `getDb` to `programs.ts`, `session.ts`, `batch.test.ts`, `delete.ts`, `programs.test.ts`, `login/actions.ts`, `departures.test.ts`, `schema.test.ts`, `admin-create.ts`, `promotions.test.ts`, `guard.test.ts`, `drizzle-orm`, `board.ts`, `export.ts`, `retire-departures.test.ts`, `departures.ts`?**
  _High betweenness centrality (0.076) - this node is a cross-community bridge._
- **Should `Funcionales` be split into smaller, more focused modules?**
  _Cohesion score 0.08695652173913043 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `vitest` to `session.ts`, `batch.test.ts`, `programs.test.ts`, `login/actions.ts`, `departures.test.ts`, `schema.test.ts`, `package.json`, `next`, `promotions.test.ts`, `guard.test.ts`, `admin-create.test.ts`, `login/actions.ts`, `drizzle-orm`, `board.ts`, `export.test.ts`, `export.ts`, `retire-departures.test.ts`, `getDb`?**
  _High betweenness centrality (0.063) - this node is a cross-community bridge._