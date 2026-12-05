# Graph Report - Megatravel-Windows  (2026-12-05)

## Corpus Check
- 182 files · ~150,762 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 6, .toml 1, .example 1)

## Summary
- 1440 nodes · 3298 edges · 99 communities (88 shown, 11 thin omitted)
- Extraction: 93% EXTRACTED · 7% INFERRED · 0% AMBIGUOUS · INFERRED: 227 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `0c03ab65`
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
- verifySession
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
- formatMtpe
- ADR-004 · Proceso diario de retirada (cron en Railway)
- block-5.tsx
- export.test.ts
- retire-departures.ts
- admin/page.tsx
- package.json
- promotions.ts
- formatMtpe
- format.ts
- Spec 004 · Web: detalle del programa (Parte 1 · componente reutilizable)
- Server action: `createDeparturesAction(mtpeCode, dates, data, publish)`
- eslint
- batch.test.ts
- drizzle-kit
- overrides
- schema.test.ts
- formatMtpe
- actions.test.ts
- export.ts
- board.ts
- block-4.tsx
- board.ts
- admin/page.test.tsx
- getDb
- clone.ts
- ProgramJson
- program-detail.tsx
- react
- dependencies
- tailwindcss@4.3.3
- getPublishedProgramJson
- promotions.test.ts
- UX · Card del programa
- blocks-4-6.test.tsx
- _catalogos/editor.tsx
- program-card.tsx
- shell.test.tsx
- CatalogEditor
- catalogos.test.tsx
- vitest
- catalogs.test.ts
- clone.test.ts
- ADR-003 · Sesiones y hash de contraseñas del CMS
- API · Spec 001b · Sesiones, login y logout del CMS
- 6. Diseño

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
10. `Estado del proyecto` - 26 edges

## Surprising Connections (you probably didn't know these)
- `Mapa de código` --references--> `ProgramJson`  [INFERRED]
  docs/specs/003-web-listado-programas/spec.md → src/lib/content/export.ts
- `3. No debe cambiar` --references--> `ProgramJson`  [INFERRED]
  docs/specs/009-cms-gestion-programas/spec.md → src/lib/content/export.ts
- `Entrada` --references--> `parseMtpe()`  [INFERRED]
  docs/specs/009-cms-gestion-programas/api.md → src/lib/content/mtpe.ts
- `Entrada` --references--> `parseMtpe()`  [INFERRED]
  docs/specs/009-cms-gestion-programas/api.md → src/lib/content/mtpe.ts
- `Permisos` --references--> `verifySession()`  [INFERRED]
  docs/specs/003-web-listado-programas/spec.md → src/lib/auth/dal.ts

## Import Cycles
- 2-file cycle: `src/db/schema/catalog.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts`
- 3-file cycle: `src/db/schema.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts -> src/db/schema.ts`

## Communities (99 total, 11 thin omitted)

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
Cohesion: 0.06
Nodes (32): Ejemplo, Entrada, Errores, Respuesta correcta, Server action: `saveBlockAction(programId, version, block, rows)`, programId(), BAD, Block (+24 more)

### Community 21 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib (+11 more)

### Community 22 - "programas/page.test.tsx"
Cohesion: 0.12
Nodes (22): price, ProgramList(), ProgramsPage(), ProgramsView(), Props, states, ButtonProps, buttons() (+14 more)

### Community 23 - "ci.yml"
Cohesion: 0.07
Nodes (29): runs-on, services, steps, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, TEST_DATABASE_URL, jobs (+21 more)

### Community 24 - "verifySession"
Cohesion: 0.18
Nodes (12): 10. Tareas, 1. Problema y objetivo, 2. Requisitos, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 7. Complejidad justificada, 8. API (esbozo) (+4 more)

### Community 25 - "block-6.tsx"
Cohesion: 0.22
Nodes (10): PasteDialog(), PasteRows, Hotel, hotelFields, Price, priceFields, PricesData, reviewTable() (+2 more)

### Community 26 - "Estado del proyecto"
Cohesion: 0.05
Nodes (42): Ajustes de revisión, Ajustes de revisión de 004 T5, Ajustes de revisión de T19, Ajustes P2 integrados en Windows, Ajustes P2 y P3 pendientes de la Ola 4, Ajustes P2 y P3 pendientes de la Ola 5, Backlog, Estado del proyecto (+34 more)

### Community 27 - "retire-departures.test.ts"
Cohesion: 0.12
Nodes (10): db, dbUrl, departure(), fixedClock, NODE_OPTIONS, NOW, Run, server (+2 more)

### Community 28 - "backup.sh"
Cohesion: 0.50
Nodes (3): BACKUP_ARCHIVE, PGCONNECT_TIMEOUT, backup.sh script

### Community 30 - "departures.ts"
Cohesion: 0.10
Nodes (18): BAD, CONFLICT, countOrNull(), createDeparture(), DepartureInput, Editable, isCount(), isoDate() (+10 more)

### Community 31 - "vista-previa/page.tsx"
Cohesion: 0.29
Nodes (9): CataloguePreview(), instant, PreviewData, PreviewPage(), ProgramPreview(), Props, html(), page() (+1 more)

### Community 32 - "salidas/actions.ts"
Cohesion: 0.27
Nodes (17): 8. API (esbozo · Server Actions, nada público nuevo), BatchDialog(), reload(), submit(), admitted(), allowed(), createDeparturesAction(), deleteDeparturesAction() (+9 more)

### Community 33 - "delete.test.ts"
Cohesion: 0.18
Nodes (10): maintenance, NEW_LEAVES, PROGRAM_CASCADE, [program, departure, country, promotion], q(), ROLE_X_LEAF, sizes(), team (+2 more)

### Community 34 - "programas/actions.ts"
Cohesion: 0.26
Nodes (23): Cambios, InlineEdit(), cancel(), close(), submit(), validate(), actor(), cloneProgramAction() (+15 more)

### Community 35 - "delete.ts"
Cohesion: 0.07
Nodes (35): API · Spec 009 · CMS: gestión de programas, Ejemplo, Entrada, Entrada, Errores, Errores, Respuesta correcta, Respuesta correcta (+27 more)

### Community 36 - "programs.test.ts"
Cohesion: 0.22
Nodes (7): admin, allPrograms(), created(), db(), ids, PERU, session

### Community 37 - "login/actions.ts"
Cohesion: 0.12
Nodes (17): 6. Diseño, AdminCreateError, causeCode(), Code, createAdmin(), LOCK_KEY, main(), db (+9 more)

### Community 38 - "catalogs.ts"
Cohesion: 0.12
Nodes (19): Lecturas de servidor (RSC), allowed(), upsertCatalogItemAction(), saveCatalog(), BaseItem, body(), CatalogInput, CatalogRow (+11 more)

### Community 39 - "export.ts"
Cohesion: 0.20
Nodes (21): Respuesta correcta (`200`), 2. Requisitos, Módulos, Contrato de datos, 2. Requisitos, listPrograms(), amount(), serializeProgram() (+13 more)

### Community 40 - "programs.ts"
Cohesion: 0.10
Nodes (17): CONFLICT, CREATE_FIELDS, DbTx, DUPLICATE_CODE, Editable, FIELDS, integer(), INVALID (+9 more)

### Community 41 - "Spec 002 · Modelo de contenido y API"
Cohesion: 0.12
Nodes (15): 10. Tareas, 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 8. API (esbozo) (+7 more)

### Community 42 - "ADR-005 · Concurrencia optimista en el contenido del CMS"
Cohesion: 0.29
Nodes (6): ADR-005 · Concurrencia optimista en el contenido del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 43 - "blocks-7-9.test.tsx"
Cohesion: 0.29
Nodes (7): Control, edit(), elements(), general, related, tours, BlockEditing

### Community 44 - "Endpoint: `GET /api/programas/[codigo]`"
Cohesion: 0.29
Nodes (6): API · Spec 002 · Programa publicado, Cambios, Ejemplo, Endpoint: `GET /api/programas/[codigo]`, Entrada, Errores

### Community 45 - "Spec 009 · CMS: gestión de programas"
Cohesion: 0.12
Nodes (16): 10. Tareas, 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 9. UX (+8 more)

### Community 46 - "editor.ts"
Cohesion: 0.09
Nodes (17): EditorPage(), ProgramEditor(), Props, listPromotions(), Completeness, completeness(), CompletenessInput, ListKind (+9 more)

### Community 47 - "batch.ts"
Cohesion: 0.18
Nodes (15): bump(), CONFLICT, lock(), parseQuickDepartures(), retireDepartures(), returned, reviewQuotas(), selected (+7 more)

### Community 48 - "UX · Gestión de programas y salidas"
Cohesion: 0.14
Nodes (13): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Editor (08–16, T16–T18) (+5 more)

### Community 49 - "login/page.test.tsx"
Cohesion: 0.16
Nodes (20): authenticate(), COOKIE, login(), LoginState, logout(), errorMessages, LoginForm(), instant (+12 more)

### Community 50 - "dal.ts"
Cohesion: 0.13
Nodes (23): Ejemplo, Entrada, Errores, Respuesta correcta, Server action: `cloneProgramAction(id, mtpeCode)`, FORBIDDEN, revokeAllSessionsAsAdmin(), actor() (+15 more)

### Community 51 - "_editor/editor.tsx"
Cohesion: 0.09
Nodes (32): setProgramState(), RelatedData, Content, DraftGroup, Drafts, Editor(), errors, GeneralGroup (+24 more)

### Community 52 - "scripts"
Cohesion: 0.14
Nodes (14): scripts, admin:create, build, check, db:generate, db:migrate, dev, dup (+6 more)

### Community 53 - "formatMtpe"
Cohesion: 0.18
Nodes (16): QuickAdd(), submit(), searchProgramsAction(), Block9(), Program, date, Departures(), formatDate() (+8 more)

### Community 54 - "ADR-004 · Proceso diario de retirada (cron en Railway)"
Cohesion: 0.29
Nodes (6): ADR-004 · Proceso diario de retirada (cron en Railway), Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 55 - "block-5.tsx"
Cohesion: 0.44
Nodes (6): reviewItinerary(), InvalidLine, lines(), parseTable(), PastedDay, splitItinerary()

### Community 56 - "export.test.ts"
Cohesion: 0.29
Nodes (5): plain(), plainOrNull(), ProgramRows, clock, rows

### Community 57 - "retire-departures.ts"
Cohesion: 0.15
Nodes (11): ADR-0004, Entity, errorCode(), LOCK_KEY, main(), retire(), ADR-0005, Tx (+3 more)

### Community 58 - "admin/page.tsx"
Cohesion: 0.16
Nodes (15): BoardControls(), BoardRetry(), BoardTabs(), labels, monthLabel, tabs, AdminPage(), Board() (+7 more)

### Community 59 - "package.json"
Cohesion: 0.20
Nodes (9): @tailwindcss/turbopack@4.3.3, @types/react-dom@^19, engines, node, name, private, version, @tailwindcss/turbopack (+1 more)

### Community 60 - "promotions.ts"
Cohesion: 0.25
Nodes (8): departures, CONFLICT, isDate(), parsePromotionInput(), PromotionInput, Target, ADR-0005, upsertPromotion()

### Community 61 - "formatMtpe"
Cohesion: 0.16
Nodes (15): AutomationHistory(), AutomationsPage(), date, headings, instant, departure, earlierQuota, earlierRetirement (+7 more)

### Community 62 - "format.ts"
Cohesion: 0.09
Nodes (29): 10. Tareas, 6. Diseño, Mapa de código, Módulos, Permisos, Prerrequisitos (decisiones del Board aprobadas el 2026-12-05 · `task_059881548a11`, `gate_b1930816f89a`), Tests, countLabel() (+21 more)

### Community 63 - "Spec 004 · Web: detalle del programa (Parte 1 · componente reutilizable)"
Cohesion: 0.30
Nodes (10): 10. Tareas, 2. Requisitos, 7. Complejidad justificada, VisualResource(), VisualResourceProps, EmbedProvider, embedProvider(), providers (+2 more)

### Community 64 - "Server action: `createDeparturesAction(mtpeCode, dates, data, publish)`"
Cohesion: 0.29
Nodes (8): Ejemplo, Entrada, Errores, Respuesta correcta, Server action: `createDeparturesAction(mtpeCode, dates, data, publish)`, createDepartures(), createDeparturesByCode(), quickAdd()

### Community 65 - "eslint"
Cohesion: 0.40
Nodes (4): eslint@^9, eslint-config-next@16.4.6, eslint, eslint-config-next

### Community 66 - "batch.test.ts"
Cohesion: 0.13
Nodes (15): QUICK_ADD_REASON, admin, all(), COMMON, Created, pg(), Preview, previewAll() (+7 more)

### Community 68 - "overrides"
Cohesion: 0.67
Nodes (3): esbuild, overrides, @esbuild-kit/core-utils

### Community 69 - "schema.test.ts"
Cohesion: 0.15
Nodes (9): sessions, AUDIT_COLUMNS, CATALOG_COLUMNS, ColumnRow, INVALID_PHC_HASHES, PROMOTION, ADR-0003, userRole (+1 more)

### Community 70 - "formatMtpe"
Cohesion: 0.13
Nodes (23): nextConfig, next, DuplicateDeparture(), Program, control, errors, Field, modal (+15 more)

### Community 71 - "actions.test.ts"
Cohesion: 0.20
Nodes (10): attempt(), failedAttempts(), form(), jar, LOGIN_FAILED, maintenance, sessionCount(), signIn() (+2 more)

### Community 72 - "export.ts"
Cohesion: 0.08
Nodes (36): Spec 002 · Ajustes P2 integrados, audit(), contentState, itineraryDays, listItemKind, money(), optionalTours, pricedLines() (+28 more)

### Community 73 - "board.ts"
Cohesion: 0.18
Nodes (8): TABS, conn(), EXPECTED, FIXTURE, ids, NOW, program, root

### Community 74 - "block-4.tsx"
Cohesion: 0.16
Nodes (17): Block4(), groups, IncludesData, ListKind, Mode, modes, Preview(), ResourceEditor() (+9 more)

### Community 75 - "board.ts"
Cohesion: 0.30
Nodes (11): Módulos (servidor, `src/lib/content`, solo servidor salvo `paste.ts` y `completeness`), BoardGroup, indicators(), load(), money(), now(), retiringSoonCount(), ContentState (+3 more)

### Community 76 - "admin/page.test.tsx"
Cohesion: 0.18
Nodes (11): component(), confirmation, counts, editor(), elements(), Event, html(), page() (+3 more)

### Community 77 - "getDb"
Cohesion: 0.17
Nodes (13): drizzle-orm, GET(), server, getDb(), columnTypes(), insertUser(), db(), history() (+5 more)

### Community 78 - "clone.ts"
Cohesion: 0.25
Nodes (10): CHILD_META, ChildTable, CLONE_PARTS, cloneProgram(), DEPARTURE_META, isMtpeCode(), omit(), parseMtpeCode() (+2 more)

### Community 79 - "ProgramJson"
Cohesion: 0.16
Nodes (19): 1. Problema y objetivo, 2. Requisitos, 3. No debe cambiar, 4. Fuera de alcance, 7. Complejidad justificada, 8. Contrato de componente (sin endpoints nuevos), 9. UX, Fuentes (consultadas el 2026-12-05) (+11 more)

### Community 80 - "program-detail.tsx"
Cohesion: 0.22
Nodes (15): AgencyContact, PassengerPhoto, ProgramDetail(), ProgramDetailMedia, ProgramDetailProps, ProgramDownloads, detailLink, DetailPhoto() (+7 more)

### Community 81 - "react"
Cohesion: 0.15
Nodes (8): react, react-dom, metadata, HomePage(), ProgramActionBar(), ProgramActionBarProps, button(), Control

### Community 82 - "dependencies"
Cohesion: 0.29
Nodes (7): dependencies, drizzle-orm@0.45.4, next@16.4.6, pg@8.23.1, react@19.3.0, react-dom@19.3.0, pg

### Community 84 - "getPublishedProgramJson"
Cohesion: 0.38
Nodes (6): 5. Inventario de reutilización, GET(), notFound(), get(), getPublishedProgramJson(), now()

### Community 85 - "promotions.test.ts"
Cohesion: 0.20
Nodes (7): conn(), lookup, people, root, SUMMER, trip(), trips

### Community 86 - "UX · Card del programa"
Cohesion: 0.10
Nodes (16): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, UX · Card del programa (+8 more)

### Community 87 - "blocks-4-6.test.tsx"
Cohesion: 0.15
Nodes (12): Block5(), moveDay(), validDay(), Block6(), Block8(), editorForm(), FormProps, hotels (+4 more)

### Community 88 - "_catalogos/editor.tsx"
Cohesion: 0.19
Nodes (12): CatalogError, errors, Item, Operation, RemovalResult, removeCatalogItem(), administrador(), confirmDelete() (+4 more)

### Community 89 - "program-card.tsx"
Cohesion: 0.39
Nodes (6): ProgramCard(), ProgramCardImage, ProgramCardProps, departure, program, render()

### Community 90 - "shell.test.tsx"
Cohesion: 0.29
Nodes (10): AdminLayout(), metadata, SessionShell(), CmsShell(), focusContent(), navigation, RetirementBadge(), getCookie (+2 more)

### Community 91 - "CatalogEditor"
Cohesion: 0.33
Nodes (12): CatalogAlert(), CatalogEditor(), close(), fail(), open(), remove(), requestPreview(), submit() (+4 more)

### Community 92 - "catalogos.test.tsx"
Cohesion: 0.29
Nodes (9): country, html(), page(), CatalogPage(), CatalogRows(), catalogs, instant, CatalogKind (+1 more)

### Community 94 - "catalogs.test.ts"
Cohesion: 0.25
Nodes (7): db(), lookup, NEW, server, sizes(), staff, TABLES

### Community 95 - "clone.test.ts"
Cohesion: 0.25
Nodes (7): ids, pg(), REVIEWED_AT, root, sessionOf, snapshot(), staff

### Community 96 - "ADR-003 · Sesiones y hash de contraseñas del CMS"
Cohesion: 0.29
Nodes (6): ADR-003 · Sesiones y hash de contraseñas del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-11-28), Impacto por agente, Motivo y trade-offs

### Community 97 - "API · Spec 001b · Sesiones, login y logout del CMS"
Cohesion: 0.29
Nodes (6): API · Spec 001b · Sesiones, login y logout del CMS, Cambios, DAL (solo servidor): `src/lib/auth/dal.ts`, Errores y mensajes exactos, Server Action: `login(prevState, formData)`, Server Action: `logout()`

### Community 98 - "6. Diseño"
Cohesion: 0.29
Nodes (7): 6. Diseño, Contrato de datos, Mapa de código, Módulos, Permisos, Prerrequisitos (decisiones del Board aprobadas el 2026-12-05 · `task_059881548a11`, `gate_b1930816f89a`), Tests

## Knowledge Gaps
- **15 isolated node(s):** `ADR-0005`, `BACKUP_ARCHIVE`, `PGCONNECT_TIMEOUT`, `ADR-0005`, `ADR-0005` (+10 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 691 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **11 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `getDb()` connect `getDb` to `blocks.ts`, `programas/page.test.tsx`, `departures.ts`, `salidas/actions.ts`, `delete.test.ts`, `delete.ts`, `programs.test.ts`, `login/actions.ts`, `catalogs.ts`, `export.ts`, `programs.ts`, `editor.ts`, `batch.ts`, `login/page.test.tsx`, `dal.ts`, `_editor/editor.tsx`, `retire-departures.ts`, `admin/page.tsx`, `promotions.ts`, `formatMtpe`, `Server action: `createDeparturesAction(mtpeCode, dates, data, publish)``, `batch.test.ts`, `schema.test.ts`, `actions.test.ts`, `export.ts`, `board.ts`, `board.ts`, `clone.ts`, `getPublishedProgramJson`, `promotions.test.ts`, `catalogos.test.tsx`, `catalogs.test.ts`, `clone.test.ts`?**
  _High betweenness centrality (0.078) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `formatMtpe()` (e.g. with `Spec 009 · Ola 2 integrada en Windows` and `5. Inventario de reutilización`) actually correct?**
  _`formatMtpe()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **What connects `ADR-0005`, `BACKUP_ARCHIVE`, `PGCONNECT_TIMEOUT` to the rest of the system?**
  _15 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `[NOMBRE DEL PROYECTO]` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `vitest` to `devDependencies`, `blocks.ts`, `programas/page.test.tsx`, `retire-departures.test.ts`, `vista-previa/page.tsx`, `delete.test.ts`, `programs.test.ts`, `login/actions.ts`, `export.ts`, `blocks-7-9.test.tsx`, `editor.ts`, `login/page.test.tsx`, `dal.ts`, `_editor/editor.tsx`, `formatMtpe`, `block-5.tsx`, `export.test.ts`, `package.json`, `formatMtpe`, `format.ts`, `Spec 004 · Web: detalle del programa (Parte 1 · componente reutilizable)`, `batch.test.ts`, `schema.test.ts`, `actions.test.ts`, `board.ts`, `board.ts`, `admin/page.test.tsx`, `getDb`, `program-detail.tsx`, `react`, `promotions.test.ts`, `blocks-4-6.test.tsx`, `program-card.tsx`, `shell.test.tsx`, `catalogos.test.tsx`, `catalogs.test.ts`, `clone.test.ts`?**
  _High betweenness centrality (0.075) - this node is a cross-community bridge._
- **Should `Runbook` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `programas/page.test.tsx`, `block-6.tsx`, `vista-previa/page.tsx`, `blocks-7-9.test.tsx`, `editor.ts`, `login/page.test.tsx`, `_editor/editor.tsx`, `formatMtpe`, `block-5.tsx`, `admin/page.tsx`, `package.json`, `formatMtpe`, `format.ts`, `Spec 004 · Web: detalle del programa (Parte 1 · componente reutilizable)`, `formatMtpe`, `block-4.tsx`, `admin/page.test.tsx`, `program-detail.tsx`, `dependencies`, `blocks-4-6.test.tsx`, `_catalogos/editor.tsx`, `program-card.tsx`, `shell.test.tsx`, `catalogos.test.tsx`?**
  _High betweenness centrality (0.062) - this node is a cross-community bridge._