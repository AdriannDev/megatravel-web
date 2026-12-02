# Graph Report - MEG-78-DevOps  (2026-12-02)

## Corpus Check
- 91 files · ~56,494 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 6, .toml 1, .example 1)

## Summary
- 619 nodes · 1050 edges · 43 communities (35 shown, 8 thin omitted)
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 59 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `edf16296`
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
- actions.ts
- compilerOptions
- retire-departures.test.ts
- ci.yml
- verifySession
- schema.test.ts
- Estado del proyecto
- vitest
- backup.sh
- diseno/README.md
- departures.ts
- getDb
- programs.ts
- programas/actions.ts
- catalog.ts
- Spec 002 · Modelo de contenido y API
- programs.test.ts
- session.ts
- departures.test.ts
- login/actions.ts
- admin-create.ts
- ADR-004 · Proceso diario de retirada (cron en Railway)
- ADR-005 · Concurrencia optimista en el contenido del CMS

## God Nodes (most connected - your core abstractions)
1. `getDb()` - 35 edges
2. `drizzle-orm` - 19 edges
3. `vitest` - 18 edges
4. `compilerOptions` - 17 edges
5. `requireRole()` - 15 edges
6. `scripts` - 14 edges
7. `next` - 14 edges
8. `verifySession()` - 14 edges
9. `validateSessionToken()` - 13 edges
10. `hashPassword()` - 12 edges

## Surprising Connections (you probably didn't know these)
- `4. Fuera de alcance` --references--> `requireRole()`  [INFERRED]
  docs/specs/001b-datos-acceso-cms/spec.md → src/lib/auth/dal.ts
- `5. Inventario de reutilización` --references--> `requireRole()`  [INFERRED]
  docs/specs/002-modelo-contenido/spec.md → src/lib/auth/dal.ts
- `Decisión` --references--> `isDepartureAvailable()`  [INFERRED]
  docs/arquitectura/adr/ADR-004-cron-retirada.md → src/lib/content/rules.ts
- `Cambios` --references--> `login()`  [INFERRED]
  docs/specs/001b-datos-acceso-cms/api.md → src/app/admin/login/actions.ts
- `10. Tareas` --references--> `login()`  [INFERRED]
  docs/specs/001b-datos-acceso-cms/spec.md → src/app/admin/login/actions.ts

## Import Cycles
- 2-file cycle: `src/db/schema/catalog.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts`
- 3-file cycle: `src/db/schema.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts -> src/db/schema.ts`

## Communities (43 total, 8 thin omitted)

### Community 0 - "_common.py"
Cohesion: 0.16
Nodes (5): block(), load_config(), normalize(), ok(), read_event()

### Community 1 - "[NOMBRE DEL PROYECTO]"
Cohesion: 0.15
Nodes (12): Comandos, Contexto (semáforo), Convenciones, Cómo respondes, Cómo se trabaja (siempre), Dónde está cada cosa, Gotchas, graphify (+4 more)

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
Cohesion: 0.06
Nodes (43): devDependencies, drizzle-kit@0.31.11, eslint@^9, eslint-config-next@16.4.6, jscpd@^5, knip@^6, tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3 (+35 more)

### Community 20 - "actions.ts"
Cohesion: 0.07
Nodes (28): nextConfig, dependencies, drizzle-orm@0.45.4, next@16.4.6, pg@8.23.1, react@19.3.0, react-dom@19.3.0, next (+20 more)

### Community 21 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib (+11 more)

### Community 22 - "retire-departures.test.ts"
Cohesion: 0.07
Nodes (40): ADR-0004, 10. Tareas, 2. Requisitos, Módulos, Entity, errorCode(), LOCK_KEY, main() (+32 more)

### Community 23 - "ci.yml"
Cohesion: 0.07
Nodes (29): runs-on, services, steps, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, TEST_DATABASE_URL, jobs (+21 more)

### Community 24 - "verifySession"
Cohesion: 0.08
Nodes (28): ADR-003 · Sesiones y hash de contraseñas del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-11-28), Impacto por agente, Motivo y trade-offs, API · Spec 001b · Sesiones, login y logout del CMS, Cambios (+20 more)

### Community 25 - "schema.test.ts"
Cohesion: 0.11
Nodes (20): audit(), programs, airlines, bridge(), categories, countries, hotelCategories, programAirlines (+12 more)

### Community 26 - "Estado del proyecto"
Cohesion: 0.18
Nodes (10): Estado del proyecto, Siguiente paso · Spec 002, T6, Spec 001b · Corrección R7 integrada, Spec 001b · Ola 1 integrada, Spec 001b · Ola 2 integrada, Spec 001b · Ola 3 integrada, Spec 001b · Ola 4 integrada, Spec 002 · Ola 1 integrada (+2 more)

### Community 27 - "vitest"
Cohesion: 0.16
Nodes (13): 6. Diseño, vitest, db, dbUrl, Run, server, authenticate(), b64() (+5 more)

### Community 28 - "backup.sh"
Cohesion: 0.50
Nodes (3): BACKUP_ARCHIVE, PGCONNECT_TIMEOUT, backup.sh script

### Community 30 - "departures.ts"
Cohesion: 0.10
Nodes (18): BAD, CONFLICT, countOrNull(), DepartureInput, Editable, isCount(), isoDate(), isQuota() (+10 more)

### Community 31 - "getDb"
Cohesion: 0.18
Nodes (15): drizzle-orm, attempt(), failedAttempts(), form(), jar, LOGIN_FAILED, maintenance, revokeAllSessionsAsAdmin() (+7 more)

### Community 32 - "programs.ts"
Cohesion: 0.11
Nodes (15): CONFLICT, ContentError, Editable, FIELDS, integer(), INVALID, NewProgram, ProgramInput (+7 more)

### Community 33 - "programas/actions.ts"
Cohesion: 0.28
Nodes (15): actor(), createDeparture(), FORBIDDEN, reviewQuota(), setDepartureState(), setProgramState(), updateDeparture(), updateProgram() (+7 more)

### Community 34 - "catalog.ts"
Cohesion: 0.13
Nodes (15): contentState, itineraryDays, listItemKind, money(), mtpeCodeSeq, optionalTours, pricedLines(), programHotels (+7 more)

### Community 35 - "Spec 002 · Modelo de contenido y API"
Cohesion: 0.13
Nodes (14): 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 8. API (esbozo), 9. UX (+6 more)

### Community 36 - "programs.test.ts"
Cohesion: 0.16
Nodes (12): createProgram(), settings, stateChanges, createProgram(), parseProgramInput(), admin, allPrograms(), created() (+4 more)

### Community 37 - "session.ts"
Cohesion: 0.26
Nodes (10): Db, Role, Session, ADR-0003, Action, assertCan(), PERMISSIONS, ACTIONS (+2 more)

### Community 38 - "departures.test.ts"
Cohesion: 0.19
Nodes (11): programId(), quotaHistory, db(), departure(), history(), MARCH, rows(), server (+3 more)

### Community 39 - "login/actions.ts"
Cohesion: 0.22
Nodes (7): COOKIE, LoginState, sessions, ADR-0003, userRole, users, LOGIN_PATH

### Community 40 - "admin-create.ts"
Cohesion: 0.36
Nodes (6): AdminCreateError, causeCode(), Code, createAdmin(), LOCK_KEY, main()

### Community 41 - "ADR-004 · Proceso diario de retirada (cron en Railway)"
Cohesion: 0.29
Nodes (6): ADR-004 · Proceso diario de retirada (cron en Railway), Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 42 - "ADR-005 · Concurrencia optimista en el contenido del CMS"
Cohesion: 0.29
Nodes (6): ADR-005 · Concurrencia optimista en el contenido del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

## Knowledge Gaps
- **10 isolated node(s):** `BACKUP_ARCHIVE`, `PGCONNECT_TIMEOUT`, `ADR-0004`, `ADR-0005`, `ADR-0003` (+5 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 347 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **8 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `drizzle-orm` connect `getDb` to `programs.ts`, `catalog.ts`, `programs.test.ts`, `session.ts`, `departures.test.ts`, `login/actions.ts`, `admin-create.ts`, `package.json`, `actions.ts`, `retire-departures.test.ts`, `schema.test.ts`, `vitest`, `departures.ts`?**
  _High betweenness centrality (0.075) - this node is a cross-community bridge._
- **Are the 6 inferred relationships involving `requireRole()` (e.g. with `Decisión` and `Cambios`) actually correct?**
  _`requireRole()` has 6 INFERRED edges - model-reasoned connections that need verification._
- **What connects `BACKUP_ARCHIVE`, `PGCONNECT_TIMEOUT`, `ADR-0004` to the rest of the system?**
  _10 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Funcionales` be split into smaller, more focused modules?**
  _Cohesion score 0.08695652173913043 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `vitest` to `programs.test.ts`, `session.ts`, `departures.test.ts`, `package.json`, `actions.ts`, `retire-departures.test.ts`, `verifySession`, `schema.test.ts`, `getDb`?**
  _High betweenness centrality (0.066) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.05507246376811594 - nodes in this community are weakly interconnected._
- **Why does `requireRole()` connect `programas/actions.ts` to `Spec 002 · Modelo de contenido y API`, `session.ts`, `retire-departures.test.ts`, `verifySession`, `getDb`?**
  _High betweenness centrality (0.036) - this node is a cross-community bridge._