# Graph Report - MEG-97-Backend-Engineer  (2026-12-03)

## Corpus Check
- 103 files · ~69,605 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 6, .toml 1, .example 1)

## Summary
- 721 nodes · 1329 edges · 57 communities (46 shown, 11 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 61 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `1c8bba6f`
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
- scripts
- login/actions.ts
- compilerOptions
- rules.ts
- ci.yml
- verifySession
- export.ts
- Estado del proyecto
- vitest
- backup.sh
- diseno/README.md
- departures.ts
- getDb
- programs.ts
- programas/actions.ts
- promotions.ts
- delete.ts
- programs.test.ts
- session.ts
- departures.test.ts
- schema.ts
- admin-create.ts
- devDependencies
- ADR-005 · Concurrencia optimista en el contenido del CMS
- retire-departures.ts
- vitest
- delete.test.ts
- promotions.test.ts
- next
- package.json
- guard.test.ts
- ADR-003 · Sesiones y hash de contraseñas del CMS
- dependencies
- eslint
- drizzle-orm
- drizzle-kit
- overrides
- tailwindcss@4.3.3

## God Nodes (most connected - your core abstractions)
1. `getDb()` - 48 edges
2. `drizzle-orm` - 25 edges
3. `vitest` - 22 edges
4. `redactDbErrors()` - 20 edges
5. `requireRole()` - 18 edges
6. `compilerOptions` - 17 edges
7. `next` - 15 edges
8. `isId()` - 15 edges
9. `scripts` - 14 edges
10. `verifySession()` - 14 edges

## Surprising Connections (you probably didn't know these)
- `4. Fuera de alcance` --references--> `requireRole()`  [INFERRED]
  docs/specs/001b-datos-acceso-cms/spec.md → src/lib/auth/dal.ts
- `5. Inventario de reutilización` --references--> `requireRole()`  [INFERRED]
  docs/specs/002-modelo-contenido/spec.md → src/lib/auth/dal.ts
- `Server Action: `logout()`` --references--> `logout()`  [INFERRED]
  docs/specs/001b-datos-acceso-cms/api.md → src/app/admin/login/actions.ts
- `6. Diseño` --references--> `logout()`  [INFERRED]
  docs/specs/001b-datos-acceso-cms/spec.md → src/app/admin/login/actions.ts
- `8. API (esbozo)` --references--> `logout()`  [INFERRED]
  docs/specs/001b-datos-acceso-cms/spec.md → src/app/admin/login/actions.ts

## Import Cycles
- 2-file cycle: `src/db/schema/catalog.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts`
- 3-file cycle: `src/db/schema.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts -> src/db/schema.ts`

## Communities (57 total, 11 thin omitted)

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

### Community 14 - "scripts"
Cohesion: 0.14
Nodes (14): scripts, admin:create, build, check, db:generate, db:migrate, dev, dup (+6 more)

### Community 20 - "login/actions.ts"
Cohesion: 0.24
Nodes (11): COOKIE, login(), LoginState, errorMessages, LoginForm(), instant, LoginPage(), getCookie (+3 more)

### Community 21 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib (+11 more)

### Community 22 - "rules.ts"
Cohesion: 0.05
Nodes (57): ADR-004 · Proceso diario de retirada (cron en Railway), Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs, API · Spec 002 · Programa publicado, Cambios (+49 more)

### Community 23 - "ci.yml"
Cohesion: 0.07
Nodes (29): runs-on, services, steps, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, TEST_DATABASE_URL, jobs (+21 more)

### Community 24 - "verifySession"
Cohesion: 0.11
Nodes (21): API · Spec 001b · Sesiones, login y logout del CMS, Cambios, DAL (solo servidor): `src/lib/auth/dal.ts`, Errores y mensajes exactos, Server Action: `login(prevState, formData)`, Server Action: `logout()`, 10. Tareas, 1. Problema y objetivo (+13 more)

### Community 25 - "export.ts"
Cohesion: 0.06
Nodes (53): Spec 002 · Ajustes P2 integrados, GET(), notFound(), get(), server, audit(), contentState, departures (+45 more)

### Community 26 - "Estado del proyecto"
Cohesion: 0.14
Nodes (13): Estado del proyecto, Siguiente paso · Decisión del Board sobre la spec 002, Spec 001b · Corrección R7 integrada, Spec 001b · Ola 1 integrada, Spec 001b · Ola 2 integrada, Spec 001b · Ola 3 integrada, Spec 001b · Ola 4 integrada, Spec 002 · Corrección A-01 integrada (+5 more)

### Community 27 - "vitest"
Cohesion: 0.08
Nodes (21): 6. Diseño, db, dbUrl, Run, server, db, dbUrl, fixedClock (+13 more)

### Community 28 - "backup.sh"
Cohesion: 0.50
Nodes (3): BACKUP_ARCHIVE, PGCONNECT_TIMEOUT, backup.sh script

### Community 30 - "departures.ts"
Cohesion: 0.12
Nodes (17): BAD, CONFLICT, countOrNull(), DepartureInput, Editable, isCount(), isQuota(), NewDeparture (+9 more)

### Community 31 - "getDb"
Cohesion: 0.22
Nodes (12): attempt(), failedAttempts(), form(), jar, LOGIN_FAILED, maintenance, revokeAllSessionsAsAdmin(), sessionCount() (+4 more)

### Community 32 - "programs.ts"
Cohesion: 0.10
Nodes (17): createProgram(), CONFLICT, createProgram(), Editable, FIELDS, INVALID, MANUAL_STATES, NewProgram (+9 more)

### Community 33 - "programas/actions.ts"
Cohesion: 0.26
Nodes (19): actor(), administrador(), confirmDelete(), createDeparture(), FORBIDDEN, previewDelete(), reviewQuota(), setDepartureState() (+11 more)

### Community 34 - "promotions.ts"
Cohesion: 0.16
Nodes (17): actor(), assignPromotion(), FORBIDDEN, upsertPromotion(), ContentError, integer(), isVersion(), VALIDATION (+9 more)

### Community 35 - "delete.ts"
Cohesion: 0.15
Nodes (16): Cascade, cascade(), Confirmation, confirmDelete(), CONFLICT, ENTITIES, Entity, LEAVES (+8 more)

### Community 36 - "programs.test.ts"
Cohesion: 0.25
Nodes (7): stateChanges, admin, allPrograms(), db(), ids, PERU, session

### Community 37 - "session.ts"
Cohesion: 0.21
Nodes (13): createSession(), Db, deleteSession(), hashToken(), Role, Session, ADR-0003, Action (+5 more)

### Community 38 - "departures.test.ts"
Cohesion: 0.19
Nodes (11): programId(), quotaHistory, db(), departure(), history(), MARCH, rows(), server (+3 more)

### Community 39 - "schema.ts"
Cohesion: 0.40
Nodes (3): sessions, ADR-0003, userRole

### Community 40 - "admin-create.ts"
Cohesion: 0.31
Nodes (7): AdminCreateError, causeCode(), Code, createAdmin(), LOCK_KEY, main(), users

### Community 41 - "devDependencies"
Cohesion: 0.17
Nodes (12): devDependencies, jscpd@^5, @types/node@^24, @types/react@^19, @types/react-dom@^19, typescript@^5, vitest@^5, jscpd (+4 more)

### Community 42 - "ADR-005 · Concurrencia optimista en el contenido del CMS"
Cohesion: 0.29
Nodes (6): ADR-005 · Concurrencia optimista en el contenido del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 43 - "retire-departures.ts"
Cohesion: 0.20
Nodes (8): ADR-0004, Entity, errorCode(), LOCK_KEY, main(), retire(), ADR-0005, Tx

### Community 44 - "vitest"
Cohesion: 0.27
Nodes (6): react-dom@19.3.0, react, react-dom, vitest, metadata, HomePage()

### Community 45 - "delete.test.ts"
Cohesion: 0.20
Nodes (9): maintenance, Preview, preview(), PROGRAM_CASCADE, [program, departure, country, promotion], q(), sizes(), team (+1 more)

### Community 46 - "promotions.test.ts"
Cohesion: 0.20
Nodes (8): conn(), lookup, people, promotion(), root, SUMMER, trip(), trips

### Community 47 - "next"
Cohesion: 0.24
Nodes (4): nextConfig, next, metadata, register()

### Community 48 - "package.json"
Cohesion: 0.20
Nodes (9): knip@^6, @tailwindcss/turbopack@4.3.3, engines, node, name, private, version, knip (+1 more)

### Community 49 - "guard.test.ts"
Cohesion: 0.27
Nodes (3): validateSessionToken(), config, proxy()

### Community 50 - "ADR-003 · Sesiones y hash de contraseñas del CMS"
Cohesion: 0.29
Nodes (6): ADR-003 · Sesiones y hash de contraseñas del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-11-28), Impacto por agente, Motivo y trade-offs

### Community 51 - "dependencies"
Cohesion: 0.33
Nodes (6): dependencies, drizzle-orm@0.45.4, next@16.4.6, pg@8.23.1, react@19.3.0, pg

### Community 52 - "eslint"
Cohesion: 0.40
Nodes (4): eslint@^9, eslint-config-next@16.4.6, eslint, eslint-config-next

### Community 55 - "overrides"
Cohesion: 0.67
Nodes (3): esbuild, overrides, @esbuild-kit/core-utils

## Knowledge Gaps
- **11 isolated node(s):** `BACKUP_ARCHIVE`, `PGCONNECT_TIMEOUT`, `ADR-0004`, `ADR-0005`, `ADR-0003` (+6 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 384 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **11 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `drizzle-orm` connect `drizzle-orm` to `programs.ts`, `promotions.ts`, `delete.ts`, `programs.test.ts`, `session.ts`, `departures.test.ts`, `schema.ts`, `admin-create.ts`, `retire-departures.ts`, `delete.test.ts`, `promotions.test.ts`, `package.json`, `dependencies`, `login/actions.ts`, `export.ts`, `vitest`, `departures.ts`, `getDb`?**
  _High betweenness centrality (0.092) - this node is a cross-community bridge._
- **Are the 6 inferred relationships involving `requireRole()` (e.g. with `Decisión` and `Cambios`) actually correct?**
  _`requireRole()` has 6 INFERRED edges - model-reasoned connections that need verification._
- **What connects `BACKUP_ARCHIVE`, `PGCONNECT_TIMEOUT`, `ADR-0004` to the rest of the system?**
  _11 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `[NOMBRE DEL PROYECTO]` be split into smaller, more focused modules?**
  _Cohesion score 0.14285714285714285 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `vitest` to `programs.test.ts`, `session.ts`, `departures.test.ts`, `devDependencies`, `delete.test.ts`, `promotions.test.ts`, `next`, `package.json`, `guard.test.ts`, `login/actions.ts`, `drizzle-orm`, `rules.ts`, `export.ts`, `vitest`, `getDb`?**
  _High betweenness centrality (0.063) - this node is a cross-community bridge._
- **Should `Funcionales` be split into smaller, more focused modules?**
  _Cohesion score 0.08695652173913043 - nodes in this community are weakly interconnected._
- **Why does `getDb()` connect `getDb` to `programs.ts`, `programas/actions.ts`, `promotions.ts`, `delete.ts`, `programs.test.ts`, `session.ts`, `departures.test.ts`, `admin-create.ts`, `retire-departures.ts`, `delete.test.ts`, `promotions.test.ts`, `guard.test.ts`, `login/actions.ts`, `drizzle-orm`, `export.ts`, `vitest`, `departures.ts`?**
  _High betweenness centrality (0.055) - this node is a cross-community bridge._