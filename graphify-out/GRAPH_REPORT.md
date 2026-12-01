# Graph Report - MEG-62-DevOps  (2026-11-30)

## Corpus Check
- 69 files · ~31,002 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 6, .toml 1, .example 1)

## Summary
- 407 nodes · 614 edges · 30 communities (22 shown, 8 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 29 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `dc5b9931`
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
- scripts
- ci.yml
- verifySession
- CMS Megatravel · Guía Funcional del Prototipo para Desarrollo
- Estado del proyecto
- actions.test.ts
- backup.sh
- diseno/README.md

## God Nodes (most connected - your core abstractions)
1. `getDb()` - 18 edges
2. `compilerOptions` - 17 edges
3. `next` - 14 edges
4. `verifySession()` - 14 edges
5. `scripts` - 13 edges
6. `vitest` - 12 edges
7. `hashPassword()` - 12 edges
8. `validateSessionToken()` - 12 edges
9. `Megatravel web` - 12 edges
10. `Spec 001b · Datos y acceso al CMS` - 12 edges

## Surprising Connections (you probably didn't know these)
- `Cambios` --references--> `login()`  [INFERRED]
  docs/specs/001b-datos-acceso-cms/api.md → src/app/admin/login/actions.ts
- `10. Tareas` --references--> `login()`  [INFERRED]
  docs/specs/001b-datos-acceso-cms/spec.md → src/app/admin/login/actions.ts
- `6. Diseño` --references--> `login()`  [INFERRED]
  docs/specs/001b-datos-acceso-cms/spec.md → src/app/admin/login/actions.ts
- `Server Action: `logout()`` --references--> `logout()`  [INFERRED]
  docs/specs/001b-datos-acceso-cms/api.md → src/app/admin/login/actions.ts
- `6. Diseño` --references--> `logout()`  [INFERRED]
  docs/specs/001b-datos-acceso-cms/spec.md → src/app/admin/login/actions.ts

## Import Cycles
- None detected.

## Communities (30 total, 8 thin omitted)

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
Cohesion: 0.17
Nodes (11): Automatizaciones, CMS: acceso, roles y permisos, CMS: importación y carga inicial, CMS: medios y documentos, CMS: programas, Funcionales, No funcionales, Requisitos (+3 more)

### Community 10 - "Roadmap"
Cohesion: 0.50
Nodes (3): Roadmap, Ruta corta, Specs

### Community 13 - "ADR-001 · Stack del proyecto"
Cohesion: 0.33
Nodes (5): ADR-001 · Stack del proyecto, Alternativas descartadas, Consecuencias, Contexto, Decisión

### Community 14 - "package.json"
Cohesion: 0.06
Nodes (39): dependencies, drizzle-orm@0.45.4, next@16.4.6, pg@8.23.1, react@19.3.0, react-dom@19.3.0, devDependencies, drizzle-kit@0.31.11 (+31 more)

### Community 20 - "actions.ts"
Cohesion: 0.10
Nodes (26): nextConfig, next, authenticate(), COOKIE, login(), LoginState, errorMessages, LoginForm() (+18 more)

### Community 21 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib (+11 more)

### Community 22 - "scripts"
Cohesion: 0.15
Nodes (13): scripts, admin:create, build, check, db:generate, db:migrate, dev, dup (+5 more)

### Community 23 - "ci.yml"
Cohesion: 0.07
Nodes (29): runs-on, services, steps, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, TEST_DATABASE_URL, jobs (+21 more)

### Community 24 - "verifySession"
Cohesion: 0.08
Nodes (31): ADR-003 · Sesiones y hash de contraseñas del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-11-28), Impacto por agente, Motivo y trade-offs, API · Spec 001b · Sesiones, login y logout del CMS, Cambios (+23 more)

### Community 25 - "CMS Megatravel · Guía Funcional del Prototipo para Desarrollo"
Cohesion: 0.22
Nodes (8): 1. Navegación global y barra superior, 2. Inicio / Salidas (Operación diaria tipo Excel), 3. Programas (MTPE) y Editor de Ficha (9 Bloques), 4. Vista Previa Pública (Card del Catálogo y Página de Detalle), 5. Módulos Complementarios, 6. Índice de capturas (`capturas/`), CMS Megatravel · Guía Funcional del Prototipo para Desarrollo, Estructura del entregable

### Community 26 - "Estado del proyecto"
Cohesion: 0.25
Nodes (7): Estado del proyecto, Siguiente paso · Ronda 2 de QA de la spec 001b, Spec 001b · Corrección R7 integrada, Spec 001b · Ola 1 integrada, Spec 001b · Ola 2 integrada, Spec 001b · Ola 3 integrada, Spec 001b · Ola 4 integrada

### Community 27 - "actions.test.ts"
Cohesion: 0.07
Nodes (38): 6. Diseño, vitest@^5, drizzle-orm, vitest, AdminCreateError, causeCode(), Code, createAdmin() (+30 more)

### Community 28 - "backup.sh"
Cohesion: 0.50
Nodes (3): BACKUP_ARCHIVE, PGCONNECT_TIMEOUT, backup.sh script

## Knowledge Gaps
- **5 isolated node(s):** `BACKUP_ARCHIVE`, `PGCONNECT_TIMEOUT`, `ADR-0003`, `ADR-0003`, `ADR-0003`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 235 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **8 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `actions.test.ts` to `verifySession`, `actions.ts`, `package.json`?**
  _High betweenness centrality (0.035) - this node is a cross-community bridge._
- **Are the 8 inferred relationships involving `verifySession()` (e.g. with `Decisión` and `Cambios`) actually correct?**
  _`verifySession()` has 8 INFERRED edges - model-reasoned connections that need verification._
- **What connects `BACKUP_ARCHIVE`, `PGCONNECT_TIMEOUT`, `ADR-0003` to the rest of the system?**
  _5 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.05920444033302498 - nodes in this community are weakly interconnected._
- **Why does `next` connect `actions.ts` to `verifySession`, `actions.test.ts`, `package.json`?**
  _High betweenness centrality (0.035) - this node is a cross-community bridge._
- **Should `actions.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.10077519379844961 - nodes in this community are weakly interconnected._
- **Why does `drizzle-orm` connect `actions.test.ts` to `actions.ts`, `package.json`?**
  _High betweenness centrality (0.033) - this node is a cross-community bridge._