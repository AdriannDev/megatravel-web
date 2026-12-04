# Graph Report - Megatravel-Windows  (2026-12-04)

## Corpus Check
- 132 files · ~101,950 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 6, .toml 1, .example 1)

## Summary
- 987 nodes · 1966 edges · 69 communities (60 shown, 9 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 101 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `432d7c1d`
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
- verifySession
- [codigo]/route.test.ts
- Estado del proyecto
- departures.test.ts
- backup.sh
- diseno/README.md
- departures.ts
- getDb
- programs.ts
- delete.test.ts
- batch.test.ts
- delete.ts
- board.ts
- schema.ts
- catalogs.ts
- admin/page.test.tsx
- session.ts
- Spec 002 · Modelo de contenido y API
- ADR-005 · Concurrencia optimista en el contenido del CMS
- export.ts
- react
- Spec 009 · CMS: gestión de programas
- editor.ts
- batch.ts
- UX · Gestión de programas y salidas
- vitest
- retire-departures.ts
- dependencies
- scripts
- shell.test.tsx
- ADR-004 · Proceso diario de retirada (cron en Railway)
- Endpoint: `GET /api/programas/[codigo]`
- export.test.ts
- programas/actions.ts
- salidas/actions.ts
- package.json
- promotions.ts
- catalogs.test.ts
- requireRole
- paste.ts
- mtpe.ts
- eslint
- Orquestación de Megatravel en Windows
- drizzle-kit
- overrides

## God Nodes (most connected - your core abstractions)
1. `getDb()` - 77 edges
2. `drizzle-orm` - 35 edges
3. `vitest` - 30 edges
4. `redactDbErrors()` - 28 edges
5. `isId()` - 24 edges
6. `requireRole()` - 23 edges
7. `next` - 20 edges
8. `compilerOptions` - 17 edges
9. `hoursSince()` - 16 edges
10. `serializeProgram()` - 15 edges

## Surprising Connections (you probably didn't know these)
- `Cambios` --references--> `saveBlockAction()`  [INFERRED]
  docs/specs/009-cms-gestion-programas/api.md → src/app/admin/programas/actions.ts
- `Utilidades de cliente: `src/lib/content/paste.ts` (R15)` --references--> `saveBlockAction()`  [INFERRED]
  docs/specs/009-cms-gestion-programas/api.md → src/app/admin/programas/actions.ts
- `5. Inventario de reutilización` --references--> `requireRole()`  [INFERRED]
  docs/specs/002-modelo-contenido/spec.md → src/lib/auth/dal.ts
- `10. Tareas` --references--> `isDepartureAvailable()`  [INFERRED]
  docs/specs/002-modelo-contenido/spec.md → src/lib/content/rules.ts
- `5. Inventario de reutilización` --references--> `serializeProgram()`  [INFERRED]
  docs/specs/009-cms-gestion-programas/spec.md → src/lib/content/export.ts

## Import Cycles
- 2-file cycle: `src/db/schema/catalog.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts`
- 3-file cycle: `src/db/schema.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts -> src/db/schema.ts`

## Communities (69 total, 9 thin omitted)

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
Cohesion: 0.14
Nodes (14): devDependencies, jscpd@^5, knip@^6, tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3, @types/react-dom@^19, typescript@^5, vitest@^5 (+6 more)

### Community 20 - "blocks.ts"
Cohesion: 0.05
Nodes (36): API · Spec 009 · CMS: gestión de programas, Cambios, Ejemplo, Entrada, Errores, Respuesta correcta, Server action: `saveBlockAction(programId, version, block, rows)`, Utilidades de cliente: `src/lib/content/paste.ts` (R15) (+28 more)

### Community 21 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib (+11 more)

### Community 22 - "rules.ts"
Cohesion: 0.17
Nodes (26): Respuesta correcta (`200`), 2. Requisitos, Módulos, 2. Requisitos, load(), money(), isoDate(), listPrograms() (+18 more)

### Community 23 - "ci.yml"
Cohesion: 0.07
Nodes (29): runs-on, services, steps, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, TEST_DATABASE_URL, jobs (+21 more)

### Community 24 - "verifySession"
Cohesion: 0.09
Nodes (25): ADR-003 · Sesiones y hash de contraseñas del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-11-28), Impacto por agente, Motivo y trade-offs, API · Spec 001b · Sesiones, login y logout del CMS, Cambios (+17 more)

### Community 25 - "[codigo]/route.test.ts"
Cohesion: 0.33
Nodes (6): GET(), notFound(), get(), server, getPublishedProgramJson(), now()

### Community 26 - "Estado del proyecto"
Cohesion: 0.13
Nodes (14): Estado del proyecto, Siguiente paso · Decisión del Board sobre la spec 002, Spec 001b · Corrección R7 integrada, Spec 001b · Ola 1 integrada, Spec 001b · Ola 2 integrada, Spec 001b · Ola 3 integrada, Spec 001b · Ola 4 integrada, Spec 002 · Corrección A-01 integrada (+6 more)

### Community 27 - "departures.test.ts"
Cohesion: 0.06
Nodes (29): db, dbUrl, departure(), fixedClock, NODE_OPTIONS, NOW, Run, server (+21 more)

### Community 28 - "backup.sh"
Cohesion: 0.50
Nodes (3): BACKUP_ARCHIVE, PGCONNECT_TIMEOUT, backup.sh script

### Community 30 - "departures.ts"
Cohesion: 0.13
Nodes (14): BAD, CONFLICT, countOrNull(), DepartureInput, Editable, isCount(), now(), Parser (+6 more)

### Community 31 - "getDb"
Cohesion: 0.26
Nodes (9): drizzle-orm, GET(), getDb(), createDeparture(), setDepartureState(), updateDeparture(), updateQuota(), setProgramState() (+1 more)

### Community 32 - "programs.ts"
Cohesion: 0.12
Nodes (13): CONFLICT, CREATE_FIELDS, DUPLICATE_CODE, Editable, FIELDS, integer(), INVALID, NewProgram (+5 more)

### Community 33 - "delete.test.ts"
Cohesion: 0.14
Nodes (16): administrador(), confirmDelete(), previewDelete(), isEntity(), maintenance, NEW_LEAVES, Preview, preview() (+8 more)

### Community 34 - "batch.test.ts"
Cohesion: 0.16
Nodes (12): QUICK_ADD_REASON, admin, all(), COMMON, Created, pg(), quotaLog(), ROLES (+4 more)

### Community 35 - "delete.ts"
Cohesion: 0.15
Nodes (16): Cascade, cascade(), Confirmation, confirmDelete(), CONFLICT, ENTITIES, Entity, LEAVES (+8 more)

### Community 36 - "board.ts"
Cohesion: 0.10
Nodes (21): Módulos (servidor, `src/lib/content`, solo servidor salvo `paste.ts` y `completeness`), columns, date, price, states, automationLog(), BoardGroup, BoardRow (+13 more)

### Community 37 - "schema.ts"
Cohesion: 0.06
Nodes (44): 6. Diseño, AdminCreateError, causeCode(), Code, createAdmin(), LOCK_KEY, main(), db (+36 more)

### Community 38 - "catalogs.ts"
Cohesion: 0.12
Nodes (16): allowed(), FORBIDDEN, upsertCatalogItemAction(), CatalogInput, CatalogKind, CONFLICT, Field, INVALID (+8 more)

### Community 39 - "admin/page.test.tsx"
Cohesion: 0.16
Nodes (18): BoardControls(), BoardRetry(), BoardTabs(), labels, monthLabel, tabs, DepartureList(), AdminPage() (+10 more)

### Community 40 - "session.ts"
Cohesion: 0.23
Nodes (13): createSession(), Db, deleteSession(), hashToken(), Role, Session, ADR-0003, validateSessionToken() (+5 more)

### Community 41 - "Spec 002 · Modelo de contenido y API"
Cohesion: 0.12
Nodes (15): 10. Tareas, 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 8. API (esbozo) (+7 more)

### Community 42 - "ADR-005 · Concurrencia optimista en el contenido del CMS"
Cohesion: 0.29
Nodes (6): ADR-005 · Concurrencia optimista en el contenido del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 43 - "export.ts"
Cohesion: 0.08
Nodes (38): Spec 002 · Ajustes P2 integrados, Datos (migración `drizzle/0003_*`, aditiva), audit(), contentState, itineraryDays, listItemKind, money(), optionalTours (+30 more)

### Community 44 - "react"
Cohesion: 0.32
Nodes (3): react, metadata, HomePage()

### Community 45 - "Spec 009 · CMS: gestión de programas"
Cohesion: 0.14
Nodes (13): 10. Tareas, 1. Problema y objetivo, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 9. UX, Fuentes (consultadas el 2026-12-02) (+5 more)

### Community 46 - "editor.ts"
Cohesion: 0.05
Nodes (30): AUDIT_COLUMNS, CATALOG_COLUMNS, ColumnRow, columnTypes(), insertUser(), INVALID_PHC_HASHES, PROMOTION, Completeness (+22 more)

### Community 47 - "batch.ts"
Cohesion: 0.21
Nodes (14): bump(), CONFLICT, createDepartures(), lock(), parseQuickDepartures(), retireDepartures(), returned, reviewQuotas() (+6 more)

### Community 48 - "UX · Gestión de programas y salidas"
Cohesion: 0.14
Nodes (13): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Editor (08–16, T16–T18) (+5 more)

### Community 49 - "vitest"
Cohesion: 0.17
Nodes (6): nextConfig, next, vitest, register(), config, proxy()

### Community 50 - "retire-departures.ts"
Cohesion: 0.15
Nodes (11): ADR-0004, Entity, errorCode(), LOCK_KEY, main(), retire(), ADR-0005, Tx (+3 more)

### Community 51 - "dependencies"
Cohesion: 0.25
Nodes (8): dependencies, drizzle-orm@0.45.4, next@16.4.6, pg@8.23.1, react@19.3.0, react-dom@19.3.0, pg, react-dom

### Community 52 - "scripts"
Cohesion: 0.14
Nodes (14): scripts, admin:create, build, check, db:generate, db:migrate, dev, dup (+6 more)

### Community 53 - "shell.test.tsx"
Cohesion: 0.29
Nodes (10): AdminLayout(), metadata, SessionShell(), CmsShell(), focusContent(), navigation, RetirementBadge(), getCookie (+2 more)

### Community 54 - "ADR-004 · Proceso diario de retirada (cron en Railway)"
Cohesion: 0.29
Nodes (6): ADR-004 · Proceso diario de retirada (cron en Railway), Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 55 - "Endpoint: `GET /api/programas/[codigo]`"
Cohesion: 0.22
Nodes (8): API · Spec 002 · Programa publicado, Cambios, Ejemplo, Endpoint: `GET /api/programas/[codigo]`, Entrada, Errores, 3. No debe cambiar, ProgramJson

### Community 56 - "export.test.ts"
Cohesion: 0.29
Nodes (5): plain(), plainOrNull(), ProgramRows, clock, rows

### Community 57 - "programas/actions.ts"
Cohesion: 0.44
Nodes (13): actor(), createDeparture(), FORBIDDEN, reviewQuota(), saveBlockAction(), setDepartureState(), setProgramState(), updateDeparture() (+5 more)

### Community 58 - "salidas/actions.ts"
Cohesion: 0.38
Nodes (10): 8. API (esbozo · Server Actions, nada público nuevo), allowed(), createDeparturesAction(), FORBIDDEN, retireDeparturesAction(), reviewQuotasAction(), ADR-0005, updateQuotasAction() (+2 more)

### Community 59 - "package.json"
Cohesion: 0.20
Nodes (9): @types/node@^24, @types/react@^19, engines, node, name, private, version, @types/node (+1 more)

### Community 60 - "promotions.ts"
Cohesion: 0.22
Nodes (9): departures, assignPromotion(), CONFLICT, isDate(), parsePromotionInput(), PromotionInput, Target, ADR-0005 (+1 more)

### Community 61 - "catalogs.test.ts"
Cohesion: 0.25
Nodes (7): db(), lookup, NEW, server, sizes(), staff, TABLES

### Community 62 - "requireRole"
Cohesion: 0.48
Nodes (6): actor(), assignPromotion(), FORBIDDEN, upsertPromotion(), ForbiddenError, requireRole()

### Community 63 - "paste.ts"
Cohesion: 0.48
Nodes (5): InvalidLine, lines(), parseTable(), PastedDay, splitItinerary()

### Community 64 - "mtpe.ts"
Cohesion: 0.47
Nodes (4): DateLabel(), DepartureTable(), formatMtpe(), parseMtpe()

### Community 65 - "eslint"
Cohesion: 0.40
Nodes (4): eslint@^9, eslint-config-next@16.4.6, eslint, eslint-config-next

### Community 66 - "Orquestación de Megatravel en Windows"
Cohesion: 0.50
Nodes (3): Ejecutar y revisar, Equipo, Orquestación de Megatravel en Windows

### Community 68 - "overrides"
Cohesion: 0.67
Nodes (3): esbuild, overrides, @esbuild-kit/core-utils

## Knowledge Gaps
- **14 isolated node(s):** `ADR-0005`, `ADR-0005`, `ADR-0005`, `ADR-0004`, `ADR-0005` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 508 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **9 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `drizzle-orm` connect `getDb` to `blocks.ts`, `[codigo]/route.test.ts`, `departures.test.ts`, `departures.ts`, `programs.ts`, `delete.test.ts`, `batch.test.ts`, `delete.ts`, `board.ts`, `schema.ts`, `catalogs.ts`, `session.ts`, `export.ts`, `editor.ts`, `batch.ts`, `retire-departures.ts`, `dependencies`, `package.json`, `promotions.ts`, `catalogs.test.ts`?**
  _High betweenness centrality (0.100) - this node is a cross-community bridge._
- **What connects `ADR-0005`, `ADR-0005`, `ADR-0005` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `[NOMBRE DEL PROYECTO]` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._
- **Why does `getDb()` connect `getDb` to `blocks.ts`, `rules.ts`, `[codigo]/route.test.ts`, `departures.test.ts`, `departures.ts`, `programs.ts`, `delete.test.ts`, `batch.test.ts`, `delete.ts`, `board.ts`, `schema.ts`, `catalogs.ts`, `admin/page.test.tsx`, `session.ts`, `export.ts`, `editor.ts`, `batch.ts`, `retire-departures.ts`, `promotions.ts`, `catalogs.test.ts`?**
  _High betweenness centrality (0.091) - this node is a cross-community bridge._
- **Should `Funcionales` be split into smaller, more focused modules?**
  _Cohesion score 0.08695652173913043 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `vitest` to `devDependencies`, `blocks.ts`, `rules.ts`, `[codigo]/route.test.ts`, `departures.test.ts`, `getDb`, `delete.test.ts`, `batch.test.ts`, `board.ts`, `schema.ts`, `admin/page.test.tsx`, `session.ts`, `react`, `editor.ts`, `shell.test.tsx`, `export.test.ts`, `package.json`, `catalogs.test.ts`, `paste.ts`, `mtpe.ts`?**
  _High betweenness centrality (0.066) - this node is a cross-community bridge._
- **Should `devDependencies` be split into smaller, more focused modules?**
  _Cohesion score 0.14285714285714285 - nodes in this community are weakly interconnected._