# Graph Report - Megatravel-Windows  (2026-12-05)

## Corpus Check
- 187 files · ~167,217 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 6, .toml 1, .example 1)

## Summary
- 1548 nodes · 3602 edges · 102 communities (92 shown, 10 thin omitted)
- Extraction: 91% EXTRACTED · 9% INFERRED · 0% AMBIGUOUS · INFERRED: 319 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `5ffa38c4`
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
- block-5.tsx
- Estado del proyecto
- retire-departures.test.ts
- backup.sh
- diseno/README.md
- departures.ts
- formatMtpe
- salidas/actions.ts
- delete.test.ts
- programas/actions.ts
- delete.ts
- public-catalog.ts
- login/actions.ts
- catalogs.ts
- serializeProgram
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
- UX · Detalle del programa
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
- API · Spec 009 · CMS: gestión de programas
- drizzle-kit
- overrides
- schema.test.ts
- formatMtpe
- actions.test.ts
- export.ts
- drizzle-orm
- block-4.tsx
- board.ts
- admin/page.test.tsx
- departures.test.ts
- clone.ts
- ProgramJson
- program-detail.tsx
- react
- dependencies
- tailwindcss@4.3.3
- Parte 2 · Ruta pública del detalle, cargadores y ajuste P2 de la card
- promotions.test.ts
- UX · Card del programa
- blocks-4-6.test.tsx
- _catalogos/editor.tsx
- public-catalog.test.ts
- shell.test.tsx
- CatalogEditor
- catalogos.test.tsx
- next
- catalogs.test.ts
- getDb
- ADR-003 · Sesiones y hash de contraseñas del CMS
- admin-create.ts
- safeHttpsUrl
- login/actions.ts
- 6. Diseño
- Server action: `deleteDeparturesAction(targets, confirmation)`

## God Nodes (most connected - your core abstractions)
1. `getDb()` - 90 edges
2. `react` - 47 edges
3. `vitest` - 47 edges
4. `next` - 41 edges
5. `drizzle-orm` - 39 edges
6. `formatMtpe()` - 36 edges
7. `ProgramJson` - 35 edges
8. `redactDbErrors()` - 34 edges
9. `verifySession()` - 32 edges
10. `requireRole()` - 28 edges

## Surprising Connections (you probably didn't know these)
- `Utilidades de cliente: `src/lib/content/paste.ts` (R15)` --references--> `saveBlockAction()`  [INFERRED]
  docs/specs/009-cms-gestion-programas/api.md → src/app/admin/programas/actions.ts
- `Entrada` --references--> `previewDeleteDeparturesAction()`  [INFERRED]
  docs/specs/009-cms-gestion-programas/api.md → src/app/admin/salidas/actions.ts
- `Módulos` --references--> `formatMtpe()`  [INFERRED]
  docs/specs/003-web-listado-programas/spec.md → src/lib/content/mtpe.ts
- `Permisos` --references--> `verifySession()`  [INFERRED]
  docs/specs/003-web-listado-programas/spec.md → src/lib/auth/dal.ts
- `Mapa de código` --references--> `ProgramJson`  [INFERRED]
  docs/specs/003-web-listado-programas/spec.md → src/lib/content/export.ts

## Import Cycles
- 2-file cycle: `src/db/schema/catalog.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts`
- 3-file cycle: `src/db/schema.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts -> src/db/schema.ts`

## Communities (102 total, 10 thin omitted)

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
Nodes (30): Ejemplo, Entrada, Errores, Respuesta correcta, Server action: `saveBlockAction(programId, version, block, rows)`, BAD, Block, blockAction() (+22 more)

### Community 21 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib (+11 more)

### Community 22 - "programas/page.test.tsx"
Cohesion: 0.11
Nodes (24): price, ProgramList(), ProgramsPage(), ProgramsView(), Props, states, ButtonProps, buttons() (+16 more)

### Community 23 - "ci.yml"
Cohesion: 0.07
Nodes (29): runs-on, services, steps, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, TEST_DATABASE_URL, jobs (+21 more)

### Community 24 - "verifySession"
Cohesion: 0.12
Nodes (19): API · Spec 001b · Sesiones, login y logout del CMS, Cambios, DAL (solo servidor): `src/lib/auth/dal.ts`, Errores y mensajes exactos, Server Action: `login(prevState, formData)`, Server Action: `logout()`, 10. Tareas, 1. Problema y objetivo (+11 more)

### Community 25 - "block-5.tsx"
Cohesion: 0.16
Nodes (18): Block5(), moveDay(), PasteDialog(), PasteRows, reviewItinerary(), validDay(), Hotel, hotelFields (+10 more)

### Community 26 - "Estado del proyecto"
Cohesion: 0.04
Nodes (45): Ajustes de revisión, Ajustes de revisión de 004 T5, Ajustes de revisión de T19, Ajustes P2 integrados en Windows, Ajustes P2/P3, Ajustes P2 y P3 pendientes de la Ola 4, Ajustes P2 y P3 pendientes de la Ola 5, Backlog (+37 more)

### Community 27 - "retire-departures.test.ts"
Cohesion: 0.13
Nodes (10): db, dbUrl, departure(), fixedClock, NODE_OPTIONS, NOW, Run, server (+2 more)

### Community 28 - "backup.sh"
Cohesion: 0.50
Nodes (3): BACKUP_ARCHIVE, PGCONNECT_TIMEOUT, backup.sh script

### Community 30 - "departures.ts"
Cohesion: 0.13
Nodes (14): BAD, CONFLICT, countOrNull(), DepartureInput, Editable, isCount(), isoDate(), now() (+6 more)

### Community 31 - "formatMtpe"
Cohesion: 0.16
Nodes (17): 5. Inventario de reutilización, CataloguePreview(), instant, PreviewData, PreviewPage(), ProgramPreview(), Props, html() (+9 more)

### Community 32 - "salidas/actions.ts"
Cohesion: 0.13
Nodes (33): ADR-0005, Cambios, 8. API (esbozo · Server Actions, nada público nuevo), BatchDialog(), reload(), submit(), admitted(), allowed() (+25 more)

### Community 33 - "delete.test.ts"
Cohesion: 0.16
Nodes (13): previewDelete(), maintenance, NEW_LEAVES, Preview, preview(), PROGRAM_CASCADE, [program, departure, country, promotion], q() (+5 more)

### Community 34 - "programas/actions.ts"
Cohesion: 0.25
Nodes (23): InlineEdit(), cancel(), close(), submit(), validate(), actor(), administrador(), cloneProgramAction() (+15 more)

### Community 35 - "delete.ts"
Cohesion: 0.14
Nodes (20): batchCascade(), batchKey(), Cascade, cascade(), confirmDelete(), confirmDeleteDepartures(), CONFLICT, ENTITIES (+12 more)

### Community 36 - "public-catalog.ts"
Cohesion: 0.10
Nodes (33): 4. Fuera de alcance y dependencias, 8. Contrato HTTP / URL (sin endpoint JSON nuevo), Módulos, Prerrequisitos y decisiones abiertas para el Board, 4. Fuera de alcance y dependencias, byProgram(), CatalogEntry, DEPARTURE_COLUMNS (+25 more)

### Community 37 - "login/actions.ts"
Cohesion: 0.17
Nodes (11): 6. Diseño, db, dbUrl, Run, server, b64(), derive(), hashPassword() (+3 more)

### Community 38 - "catalogs.ts"
Cohesion: 0.12
Nodes (16): Lecturas de servidor (RSC), submit(), BaseItem, body(), CatalogInput, CatalogRow, code(), color() (+8 more)

### Community 39 - "serializeProgram"
Cohesion: 0.17
Nodes (26): Respuesta correcta (`200`), 2. Requisitos, Módulos, 10. Tareas, 1. Problema y objetivo, 2. Requisitos, 3. No debe cambiar, 5. Inventario de reutilización (+18 more)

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
Cohesion: 0.18
Nodes (14): BlockField(), Block6(), priceAmount(), RowTable(), Block7(), Block8(), Block9(), Control (+6 more)

### Community 44 - "Endpoint: `GET /api/programas/[codigo]`"
Cohesion: 0.29
Nodes (6): API · Spec 002 · Programa publicado, Cambios, Ejemplo, Endpoint: `GET /api/programas/[codigo]`, Entrada, Errores

### Community 45 - "Spec 009 · CMS: gestión de programas"
Cohesion: 0.12
Nodes (15): 10. Tareas, 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 9. UX (+7 more)

### Community 46 - "editor.ts"
Cohesion: 0.12
Nodes (14): EditorPage(), ProgramEditor(), Props, listPromotions(), Completeness, completeness(), CompletenessInput, ListKind (+6 more)

### Community 47 - "batch.ts"
Cohesion: 0.17
Nodes (17): bump(), CONFLICT, lock(), parseQuickDepartures(), QUICK_ADD_REASON, retireDepartures(), returned, reviewQuotas() (+9 more)

### Community 48 - "UX · Gestión de programas y salidas"
Cohesion: 0.14
Nodes (13): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Editor (08–16, T16–T18) (+5 more)

### Community 49 - "login/page.test.tsx"
Cohesion: 0.18
Nodes (11): login(), errorMessages, LoginForm(), instant, LoginPage(), getCookie, useLoginActionState, SESSION_COOKIE (+3 more)

### Community 50 - "dal.ts"
Cohesion: 0.17
Nodes (19): allowed(), FORBIDDEN, upsertCatalogItemAction(), ForbiddenError, requireRole(), Db, Role, Session (+11 more)

### Community 51 - "_editor/editor.tsx"
Cohesion: 0.10
Nodes (28): Content, DraftGroup, Drafts, Editor(), errors, GeneralGroup, Group, groups (+20 more)

### Community 52 - "scripts"
Cohesion: 0.14
Nodes (14): scripts, admin:create, build, check, db:generate, db:migrate, dev, dup (+6 more)

### Community 53 - "departures.tsx"
Cohesion: 0.40
Nodes (5): date, Departures(), formatDate(), price, states

### Community 54 - "ADR-004 · Proceso diario de retirada (cron en Railway)"
Cohesion: 0.29
Nodes (6): ADR-004 · Proceso diario de retirada (cron en Railway), Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 55 - "UX · Detalle del programa"
Cohesion: 0.12
Nodes (16): 1. Objetivo y flujo, 1. Objetivo y flujo, 2. Componentes y tokens, 2. Componentes y tokens, 3. Responsive, 3. Responsive, 4. Estados y casos extremos, 4. Estados y casos extremos (+8 more)

### Community 56 - "export.test.ts"
Cohesion: 0.40
Nodes (3): ProgramRows, clock, rows

### Community 57 - "retire-departures.ts"
Cohesion: 0.15
Nodes (11): ADR-0004, Entity, errorCode(), LOCK_KEY, main(), retire(), ADR-0005, Tx (+3 more)

### Community 58 - "admin/page.tsx"
Cohesion: 0.15
Nodes (16): QuickAdd(), BoardControls(), BoardRetry(), BoardTabs(), labels, monthLabel, tabs, DepartureList() (+8 more)

### Community 59 - "package.json"
Cohesion: 0.20
Nodes (9): @tailwindcss/turbopack@4.3.3, @types/react-dom@^19, engines, node, name, private, version, @tailwindcss/turbopack (+1 more)

### Community 60 - "promotions.ts"
Cohesion: 0.23
Nodes (12): actor(), assignPromotion(), FORBIDDEN, upsertPromotion(), ContentError, isId(), VALIDATION, CONFLICT (+4 more)

### Community 61 - "formatMtpe"
Cohesion: 0.15
Nodes (16): AutomationHistory(), AutomationsPage(), date, headings, instant, departure, earlierQuota, earlierRetirement (+8 more)

### Community 62 - "format.ts"
Cohesion: 0.13
Nodes (16): countLabel(), Departure, DepartureRow(), DeparturesCalendar(), fullDate, Props, button(), ButtonProps (+8 more)

### Community 63 - "Spec 004 · Web: detalle del programa (Parte 1 · componente reutilizable)"
Cohesion: 0.32
Nodes (9): vitest, SectionProps, VisualResource(), VisualResourceProps, EmbedProvider, embedProvider(), providers, VisualResource (+1 more)

### Community 64 - "Server action: `createDeparturesAction(mtpeCode, dates, data, publish)`"
Cohesion: 0.25
Nodes (9): Ejemplo, Entrada, Errores, Errores, Respuesta correcta, Server action: `createDeparturesAction(mtpeCode, dates, data, publish)`, createDepartures(), createDeparturesByCode() (+1 more)

### Community 65 - "eslint"
Cohesion: 0.40
Nodes (4): eslint@^9, eslint-config-next@16.4.6, eslint, eslint-config-next

### Community 66 - "API · Spec 009 · CMS: gestión de programas"
Cohesion: 0.14
Nodes (13): API · Spec 009 · CMS: gestión de programas, Ejemplo, Entrada, Entrada, Errores, Respuesta correcta, Respuesta correcta, Server action: `assignPromotionAction(targets, promotionId)` (+5 more)

### Community 68 - "overrides"
Cohesion: 0.67
Nodes (3): esbuild, overrides, @esbuild-kit/core-utils

### Community 69 - "schema.test.ts"
Cohesion: 0.12
Nodes (10): sessions, AUDIT_COLUMNS, CATALOG_COLUMNS, ColumnRow, columnTypes(), insertUser(), INVALID_PHC_HASHES, PROMOTION (+2 more)

### Community 70 - "formatMtpe"
Cohesion: 0.15
Nodes (21): DuplicateDeparture(), Program, control, errors, Field, modal, reasons, secondary (+13 more)

### Community 71 - "actions.test.ts"
Cohesion: 0.20
Nodes (10): attempt(), failedAttempts(), form(), jar, LOGIN_FAILED, maintenance, revokeAllSessionsAsAdmin(), sessionCount() (+2 more)

### Community 72 - "export.ts"
Cohesion: 0.07
Nodes (40): Spec 002 · Ajustes P2 integrados, Datos (migración `drizzle/0003_*`, aditiva), audit(), contentState, itineraryDays, listItemKind, money(), optionalTours (+32 more)

### Community 73 - "drizzle-orm"
Cohesion: 0.09
Nodes (17): drizzle-orm, server, TABS, conn(), EXPECTED, FIXTURE, ids, NOW (+9 more)

### Community 74 - "block-4.tsx"
Cohesion: 0.14
Nodes (17): Block4(), groups, IncludesData, ListKind, Mode, modes, Preview(), ResourceEditor() (+9 more)

### Community 75 - "board.ts"
Cohesion: 0.20
Nodes (18): 2. Requisitos, automationLog(), load(), money(), now(), retiringSoonCount(), Clock, ContentState (+10 more)

### Community 76 - "admin/page.test.tsx"
Cohesion: 0.18
Nodes (11): component(), confirmation, counts, editor(), elements(), Event, html(), page() (+3 more)

### Community 77 - "departures.test.ts"
Cohesion: 0.21
Nodes (9): programId(), db(), departure(), history(), MARCH, rows(), server, users_ (+1 more)

### Community 78 - "clone.ts"
Cohesion: 0.13
Nodes (17): CHILD_META, ChildTable, CLONE_PARTS, cloneProgram(), DEPARTURE_META, isMtpeCode(), omit(), parseMtpeCode() (+9 more)

### Community 79 - "ProgramJson"
Cohesion: 0.12
Nodes (24): 1. Problema y objetivo, 2. Requisitos, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 7. Complejidad justificada, 8. Contrato de componente (sin endpoints nuevos), 9. UX (+16 more)

### Community 80 - "program-detail.tsx"
Cohesion: 0.25
Nodes (9): AgencyContact, PassengerPhoto, ProgramDetailMedia, ProgramDetailProps, ProgramDownloads, detailLink, departure, minimal (+1 more)

### Community 81 - "react"
Cohesion: 0.20
Nodes (8): 10. Tareas, react, react-dom, HomePage(), ProgramActionBar(), ProgramActionBarProps, button(), Control

### Community 82 - "dependencies"
Cohesion: 0.29
Nodes (7): dependencies, drizzle-orm@0.45.4, next@16.4.6, pg@8.23.1, react@19.3.0, react-dom@19.3.0, pg

### Community 84 - "Parte 2 · Ruta pública del detalle, cargadores y ajuste P2 de la card"
Cohesion: 0.13
Nodes (19): 10. Tareas, 1. Problema y objetivo, 2. Requisitos, 6. Diseño, 7. Complejidad justificada, 8. Contrato de ruta (sin endpoint JSON nuevo), 9. UX, Contrato de datos (+11 more)

### Community 85 - "promotions.test.ts"
Cohesion: 0.20
Nodes (7): conn(), lookup, people, root, SUMMER, trip(), trips

### Community 86 - "UX · Card del programa"
Cohesion: 0.12
Nodes (16): 1. Objetivo y flujo, 1. Objetivo y flujo, 2. Componentes y tokens, 2. Componentes y tokens, 3. Responsive, 3. Responsive, 4. Estados y casos extremos, 4. Estados y casos extremos (+8 more)

### Community 87 - "blocks-4-6.test.tsx"
Cohesion: 0.25
Nodes (6): editorForm(), FormProps, hotels, itinerary, rates, refresh

### Community 88 - "_catalogos/editor.tsx"
Cohesion: 0.19
Nodes (12): CatalogAlert(), CatalogError, CatalogFields(), errors, Item, Operation, RemovalResult, removeCatalogItem() (+4 more)

### Community 89 - "public-catalog.test.ts"
Cohesion: 0.20
Nodes (9): conn(), DEFAULT, Departure, departure(), NOW, program(), QUERIES, reset() (+1 more)

### Community 90 - "shell.test.tsx"
Cohesion: 0.20
Nodes (14): AdminLayout(), metadata, SessionShell(), searchProgramsAction(), ProgramSearch(), Results, SearchResults(), CmsShell() (+6 more)

### Community 91 - "CatalogEditor"
Cohesion: 0.44
Nodes (10): CatalogEditor(), close(), fail(), open(), remove(), requestPreview(), submit(), CatalogEntries() (+2 more)

### Community 92 - "catalogos.test.tsx"
Cohesion: 0.47
Nodes (5): CatalogPage(), CatalogRows(), catalogs, instant, listCatalogItems()

### Community 93 - "next"
Cohesion: 0.22
Nodes (4): nextConfig, next, metadata, register()

### Community 94 - "catalogs.test.ts"
Cohesion: 0.22
Nodes (8): CatalogKind, db(), lookup, NEW, server, sizes(), staff, TABLES

### Community 95 - "getDb"
Cohesion: 0.27
Nodes (8): GET(), getDb(), createDeparture(), setDepartureState(), updateDeparture(), updateQuota(), conn(), upsertPromotion()

### Community 96 - "ADR-003 · Sesiones y hash de contraseñas del CMS"
Cohesion: 0.29
Nodes (6): ADR-003 · Sesiones y hash de contraseñas del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-11-28), Impacto por agente, Motivo y trade-offs

### Community 97 - "admin-create.ts"
Cohesion: 0.31
Nodes (7): AdminCreateError, causeCode(), Code, createAdmin(), LOCK_KEY, main(), users

### Community 98 - "safeHttpsUrl"
Cohesion: 0.12
Nodes (25): 10. Tareas, 6. Diseño, Mapa de código, Módulos, Permisos, Prerrequisitos (decisiones del Board aprobadas el 2026-12-05 · `task_059881548a11`, `gate_b1930816f89a`), Tests, 6. Diseño (+17 more)

### Community 99 - "login/actions.ts"
Cohesion: 0.28
Nodes (8): authenticate(), COOKIE, LoginState, signIn(), LOGIN_PATH, createSession(), deleteSession(), hashToken()

### Community 100 - "6. Diseño"
Cohesion: 0.29
Nodes (7): 6. Diseño, Contrato de datos y parámetros de URL, Mapa de código, Permisos, Refresco de contenido publicado (RNF-07) y rendimiento (RNF-08), Tests, buildCatalogHref()

### Community 101 - "Server action: `deleteDeparturesAction(targets, confirmation)`"
Cohesion: 0.40
Nodes (5): Ejemplo, Entrada, Errores, Respuesta correcta, Server action: `deleteDeparturesAction(targets, confirmation)`

## Knowledge Gaps
- **15 isolated node(s):** `ADR-0005`, `ADR-0005`, `BACKUP_ARCHIVE`, `PGCONNECT_TIMEOUT`, `ADR-0005` (+10 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 729 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **10 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `getDb()` connect `getDb` to `blocks.ts`, `departures.ts`, `salidas/actions.ts`, `delete.test.ts`, `delete.ts`, `public-catalog.ts`, `catalogs.ts`, `serializeProgram`, `programs.ts`, `editor.ts`, `batch.ts`, `login/page.test.tsx`, `dal.ts`, `retire-departures.ts`, `admin/page.tsx`, `promotions.ts`, `Server action: `createDeparturesAction(mtpeCode, dates, data, publish)``, `schema.test.ts`, `actions.test.ts`, `export.ts`, `drizzle-orm`, `board.ts`, `departures.test.ts`, `clone.ts`, `ProgramJson`, `promotions.test.ts`, `public-catalog.test.ts`, `catalogos.test.tsx`, `catalogs.test.ts`, `admin-create.ts`, `login/actions.ts`?**
  _High betweenness centrality (0.081) - this node is a cross-community bridge._
- **What connects `ADR-0005`, `ADR-0005`, `BACKUP_ARCHIVE` to the rest of the system?**
  _15 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `[NOMBRE DEL PROYECTO]` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `Spec 004 · Web: detalle del programa (Parte 1 · componente reutilizable)` to `devDependencies`, `blocks.ts`, `programas/page.test.tsx`, `block-5.tsx`, `retire-departures.test.ts`, `formatMtpe`, `salidas/actions.ts`, `delete.test.ts`, `login/actions.ts`, `blocks-7-9.test.tsx`, `editor.ts`, `login/page.test.tsx`, `dal.ts`, `_editor/editor.tsx`, `export.test.ts`, `package.json`, `formatMtpe`, `format.ts`, `schema.test.ts`, `actions.test.ts`, `drizzle-orm`, `board.ts`, `admin/page.test.tsx`, `departures.test.ts`, `clone.ts`, `program-detail.tsx`, `react`, `promotions.test.ts`, `blocks-4-6.test.tsx`, `_catalogos/editor.tsx`, `public-catalog.test.ts`, `shell.test.tsx`, `next`, `catalogs.test.ts`, `getDb`, `safeHttpsUrl`?**
  _High betweenness centrality (0.075) - this node is a cross-community bridge._
- **Should `Runbook` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._
- **Why does `next` connect `next` to `programas/page.test.tsx`, `formatMtpe`, `public-catalog.ts`, `editor.ts`, `login/page.test.tsx`, `dal.ts`, `_editor/editor.tsx`, `admin/page.tsx`, `package.json`, `formatMtpe`, `Spec 004 · Web: detalle del programa (Parte 1 · componente reutilizable)`, `formatMtpe`, `admin/page.test.tsx`, `dependencies`, `Parte 2 · Ruta pública del detalle, cargadores y ajuste P2 de la card`, `_catalogos/editor.tsx`, `public-catalog.test.ts`, `shell.test.tsx`, `catalogos.test.tsx`, `getDb`, `login/actions.ts`?**
  _High betweenness centrality (0.054) - this node is a cross-community bridge._
- **Should `Funcionales` be split into smaller, more focused modules?**
  _Cohesion score 0.08695652173913043 - nodes in this community are weakly interconnected._