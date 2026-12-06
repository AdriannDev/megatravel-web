# Graph Report - Megatravel-Windows  (2026-12-06)

## Corpus Check
- 206 files · ~199,160 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 6, .toml 1, .example 1)

## Summary
- 1730 nodes · 4049 edges · 120 communities (104 shown, 16 thin omitted)
- Extraction: 90% EXTRACTED · 10% INFERRED · 0% AMBIGUOUS · INFERRED: 392 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `026e2eb4`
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
- vista-previa/page.tsx
- salidas/actions.ts
- delete.test.ts
- programas/actions.ts
- delete.ts
- public-catalog.ts
- login/actions.ts
- catalogs.ts
- Parte 2 · Página pública de listado, buscador y filtros
- programs.ts
- Spec 002 · Modelo de contenido y API
- ADR-005 · Concurrencia optimista en el contenido del CMS
- blocks-7-9.test.tsx
- Endpoint: `GET /api/programas/[codigo]`
- Spec 009 · CMS: gestión de programas
- editor.ts
- batch.ts
- UX · Gestión de programas y salidas
- next
- dal.ts
- _editor/editor.tsx
- scripts
- departures.tsx
- ADR-004 · Proceso diario de retirada (cron en Railway)
- UX · Detalle del programa
- validate.ts
- retire-departures.ts
- admin/page.test.tsx
- package.json
- promotions.ts
- automatizaciones/page.test.tsx
- departures-calendar.tsx
- Spec 004 · Web: detalle del programa (Parte 1 · componente reutilizable)
- blog-html.ts
- eslint
- departures.test.ts
- drizzle-kit
- overrides
- schema.test.ts
- formatMtpe
- board.ts
- catalog.ts
- programs.test.ts
- block-4.tsx
- content/rules.ts
- taxonomy.ts
- Spec 005 · Medios y promoción
- serializeProgram
- ProgramJson
- program-detail.tsx
- 6. Diseño
- dependencies
- tailwindcss@4.3.3
- public-detail.ts
- promotions.test.ts
- UX · Card del programa
- blocks-4-6.test.tsx
- _catalogos/editor.tsx
- public-catalog.test.ts
- public-catalog-params.ts
- schema.ts
- admin/page.tsx
- cache.test.ts
- schema.ts
- audit
- media.ts
- program-detail.tsx
- Specs 003 y 004 · Parte 1 · Ola 2 integrada en Windows
- media/rules.ts
- UX · Medios y promoción
- Specs 003 y 004 · Parte 1 integrada en Windows
- ProgramCard
- API · Spec 005 · Medios, banners y Mega Blog
- Spec 009 · Ola 5 · T19 integrada en Windows
- Parte 2 · Catálogo público
- Parte 2 · Ruta pública del detalle
- ADR-006 · Dependencias para optimización y subida de medios
- Ajustes P2 integrados en Windows
- Specs 003 y 004 · Parte 2 · Ola 1 integrada en Windows
- Spec 005 · Ola 1 integrada en Windows
- Specs 003 y 004 · Parte 2 · Ola 2 integrada en Windows
- Spec 009 · Ola 4 integrada en Windows
- Spec 009 · Ola 5 · T17 y T18 integradas en Windows
- Spec 009 · Ola 2 integrada en Windows
- Spec 009 · Ola 3 integrada en Windows
- Spec 009 · Ajustes P2 de la Ola 3 integrados en Windows
- Spec 009 · Ola 5 · Fix QA-O4-01 integrado en Windows
- Specs 003 y 004 · Parte 1 · Ola 1 integrada en Windows

## God Nodes (most connected - your core abstractions)
1. `getDb()` - 96 edges
2. `vitest` - 53 edges
3. `react` - 51 edges
4. `next` - 45 edges
5. `drizzle-orm` - 42 edges
6. `ProgramJson` - 37 edges
7. `formatMtpe()` - 36 edges
8. `redactDbErrors()` - 36 edges
9. `verifySession()` - 33 edges
10. `requireRole()` - 30 edges

## Surprising Connections (you probably didn't know these)
- `Evidencia local del 6 de diciembre de 2026` --references--> `getPublishedProgramDetail()`  [INFERRED]
  docs/estado.md → src/lib/content/public-detail.ts
- `8. Contrato de ruta (sin endpoint JSON nuevo)` --references--> `ProgramJson`  [INFERRED]
  docs/specs/004-web-detalle-programa/spec.md → src/lib/content/export.ts
- `3. No debe cambiar` --references--> `ProgramJson`  [INFERRED]
  docs/specs/009-cms-gestion-programas/spec.md → src/lib/content/export.ts
- `Lecturas para Server Components (sin endpoint HTTP público adicional)` --references--> `isBannerActive()`  [INFERRED]
  docs/specs/005-medios-promocion/api.md → src/lib/media/rules.ts
- `Módulos` --references--> `formatMtpe()`  [INFERRED]
  docs/specs/003-web-listado-programas/spec.md → src/lib/content/mtpe.ts

## Import Cycles
- 2-file cycle: `src/db/schema/catalog.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts`
- 3-file cycle: `src/db/schema.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts -> src/db/schema.ts`
- 3-file cycle: `src/db/schema.ts -> src/db/schema/media.ts -> src/db/schema/catalog.ts -> src/db/schema.ts`

## Communities (120 total, 16 thin omitted)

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
Cohesion: 0.05
Nodes (49): API · Spec 009 · CMS: gestión de programas, Ejemplo, Ejemplo, Ejemplo, Entrada, Entrada, Entrada, Entrada (+41 more)

### Community 23 - "ci.yml"
Cohesion: 0.07
Nodes (29): runs-on, services, steps, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, TEST_DATABASE_URL, jobs (+21 more)

### Community 24 - "verifySession"
Cohesion: 0.12
Nodes (15): API · Spec 001b · Sesiones, login y logout del CMS, Errores y mensajes exactos, Server Action: `login(prevState, formData)`, Server Action: `logout()`, 10. Tareas, 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance (+7 more)

### Community 25 - "block-5.tsx"
Cohesion: 0.16
Nodes (18): Block5(), moveDay(), PasteDialog(), PasteRows, reviewItinerary(), validDay(), Hotel, hotelFields (+10 more)

### Community 26 - "Estado del proyecto"
Cohesion: 0.13
Nodes (14): Estado del proyecto, Siguiente paso · Decisión del Board sobre la spec 002, Spec 001b · Corrección R7 integrada, Spec 001b · Ola 1 integrada, Spec 001b · Ola 2 integrada, Spec 001b · Ola 3 integrada, Spec 001b · Ola 4 integrada, Spec 002 · Corrección A-01 integrada (+6 more)

### Community 27 - "retire-departures.test.ts"
Cohesion: 0.13
Nodes (9): db, dbUrl, fixedClock, NODE_OPTIONS, NOW, Run, server, State (+1 more)

### Community 28 - "backup.sh"
Cohesion: 0.50
Nodes (3): BACKUP_ARCHIVE, PGCONNECT_TIMEOUT, backup.sh script

### Community 30 - "departures.ts"
Cohesion: 0.11
Nodes (21): getDb(), BAD, CONFLICT, countOrNull(), createDeparture(), DepartureInput, Editable, isCount() (+13 more)

### Community 31 - "vista-previa/page.tsx"
Cohesion: 0.24
Nodes (10): CataloguePreview(), instant, PreviewData, PreviewPage(), ProgramPreview(), Props, html(), page() (+2 more)

### Community 32 - "salidas/actions.ts"
Cohesion: 0.14
Nodes (31): Cambios, 8. API (esbozo · Server Actions, nada público nuevo), reasons, BatchDialog(), reload(), submit(), admitted(), allowed() (+23 more)

### Community 33 - "delete.test.ts"
Cohesion: 0.09
Nodes (23): removeCatalogItem(), administrador(), confirmDelete(), previewDelete(), db(), lookup, NEW, server (+15 more)

### Community 34 - "programas/actions.ts"
Cohesion: 0.24
Nodes (23): Field, InlineEdit(), cancel(), close(), submit(), validate(), actor(), cloneProgramAction() (+15 more)

### Community 35 - "delete.ts"
Cohesion: 0.14
Nodes (20): batchCascade(), batchKey(), Cascade, cascade(), confirmDelete(), confirmDeleteDepartures(), CONFLICT, ENTITIES (+12 more)

### Community 36 - "public-catalog.ts"
Cohesion: 0.17
Nodes (15): byProgram(), CatalogEntry, DEPARTURE_COLUMNS, facetsOf(), filterCatalogSnapshot(), fold(), indexProgram(), matchesFilters() (+7 more)

### Community 37 - "login/actions.ts"
Cohesion: 0.09
Nodes (27): 6. Diseño, db, dbUrl, Run, server, authenticate(), COOKIE, LoginState (+19 more)

### Community 38 - "catalogs.ts"
Cohesion: 0.11
Nodes (17): Lecturas de servidor (RSC), submit(), BaseItem, body(), CatalogInput, CatalogRow, code(), color() (+9 more)

### Community 39 - "Parte 2 · Página pública de listado, buscador y filtros"
Cohesion: 0.13
Nodes (25): 1. Problema y objetivo, 2. Requisitos, 4. Fuera de alcance y dependencias, 6. Diseño, 7. Complejidad justificada, 8. Contrato HTTP / URL (sin endpoint JSON nuevo), 9. UX, Contrato de datos y parámetros de URL (+17 more)

### Community 40 - "programs.ts"
Cohesion: 0.09
Nodes (18): CONFLICT, CREATE_FIELDS, createProgram(), DbTx, DUPLICATE_CODE, Editable, FIELDS, integer() (+10 more)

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
Cohesion: 0.22
Nodes (8): API · Spec 002 · Programa publicado, Cambios, Ejemplo, Endpoint: `GET /api/programas/[codigo]`, Entrada, Errores, Respuesta correcta (`200`), amount()

### Community 45 - "Spec 009 · CMS: gestión de programas"
Cohesion: 0.13
Nodes (14): 10. Tareas, 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 9. UX (+6 more)

### Community 46 - "editor.ts"
Cohesion: 0.11
Nodes (16): EditorPage(), ProgramEditor(), Props, Completeness, completeness(), CompletenessInput, ListKind, clock() (+8 more)

### Community 47 - "batch.ts"
Cohesion: 0.17
Nodes (18): bump(), CONFLICT, createDeparturesByCode(), lock(), parseQuickDepartures(), QUICK_ADD_REASON, quickAdd(), retireDepartures() (+10 more)

### Community 48 - "UX · Gestión de programas y salidas"
Cohesion: 0.14
Nodes (13): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Editor (08–16, T16–T18) (+5 more)

### Community 49 - "next"
Cohesion: 0.08
Nodes (27): nextConfig, next, AdminLayout(), metadata, SessionShell(), login(), errorMessages, LoginForm() (+19 more)

### Community 50 - "dal.ts"
Cohesion: 0.12
Nodes (27): ADR-003 · Sesiones y hash de contraseñas del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-11-28), Impacto por agente, Motivo y trade-offs, Cambios, DAL (solo servidor): `src/lib/auth/dal.ts` (+19 more)

### Community 51 - "_editor/editor.tsx"
Cohesion: 0.10
Nodes (28): Content, DraftGroup, Drafts, Editor(), errors, GeneralGroup, Group, groups (+20 more)

### Community 52 - "scripts"
Cohesion: 0.14
Nodes (14): scripts, admin:create, build, check, db:generate, db:migrate, dev, dup (+6 more)

### Community 53 - "departures.tsx"
Cohesion: 0.33
Nodes (6): date, Departures(), formatDate(), price, states, BoardRow

### Community 54 - "ADR-004 · Proceso diario de retirada (cron en Railway)"
Cohesion: 0.29
Nodes (6): ADR-004 · Proceso diario de retirada (cron en Railway), Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 55 - "UX · Detalle del programa"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, UX · Detalle del programa

### Community 56 - "validate.ts"
Cohesion: 0.13
Nodes (24): ascii(), BLOCKED_V4, ebmlDocType(), ftypBrand(), GLOBAL_V6, ImageMime, ipv6Groups(), isFolderObjectKey() (+16 more)

### Community 57 - "retire-departures.ts"
Cohesion: 0.15
Nodes (11): ADR-0004, Entity, errorCode(), LOCK_KEY, main(), retire(), ADR-0005, Tx (+3 more)

### Community 58 - "admin/page.test.tsx"
Cohesion: 0.15
Nodes (12): BoardTabs(), component(), confirmation, counts, editor(), elements(), Event, html() (+4 more)

### Community 59 - "package.json"
Cohesion: 0.20
Nodes (9): @tailwindcss/turbopack@4.3.3, @types/react-dom@^19, engines, node, name, private, version, @tailwindcss/turbopack (+1 more)

### Community 60 - "promotions.ts"
Cohesion: 0.20
Nodes (10): Server action: `assignPromotionAction(targets, promotionId)`, departures, assignPromotion(), CONFLICT, isDate(), parsePromotionInput(), PromotionInput, Target (+2 more)

### Community 61 - "automatizaciones/page.test.tsx"
Cohesion: 0.15
Nodes (17): AutomationHistory(), AutomationsPage(), date, headings, instant, departure, earlierQuota, earlierRetirement (+9 more)

### Community 62 - "departures-calendar.tsx"
Cohesion: 0.12
Nodes (15): countLabel(), Departure, DepartureRow(), DeparturesCalendar(), fullDate, Props, button(), ButtonProps (+7 more)

### Community 63 - "Spec 004 · Web: detalle del programa (Parte 1 · componente reutilizable)"
Cohesion: 0.20
Nodes (13): react, react-dom, vitest, HomePage(), button(), Control, VisualResource(), VisualResourceProps (+5 more)

### Community 64 - "blog-html.ts"
Cohesion: 0.14
Nodes (22): ADR-0006, clean(), decodeEntities(), divContent(), Draft, elementText(), extractMegaBlogPosts(), finish() (+14 more)

### Community 65 - "eslint"
Cohesion: 0.40
Nodes (4): eslint@^9, eslint-config-next@16.4.6, eslint, eslint-config-next

### Community 66 - "departures.test.ts"
Cohesion: 0.14
Nodes (15): Ejemplo, Entrada, Errores, Respuesta correcta, Server action: `saveBlockAction(programId, version, block, rows)`, programId(), day(), db() (+7 more)

### Community 68 - "overrides"
Cohesion: 0.67
Nodes (3): esbuild, overrides, @esbuild-kit/core-utils

### Community 69 - "schema.test.ts"
Cohesion: 0.12
Nodes (11): sessions, AUDIT_COLUMNS, CATALOG_COLUMNS, ColumnRow, columnTypes(), enumValues(), EXTERNAL_VIDEO, insertUser() (+3 more)

### Community 70 - "formatMtpe"
Cohesion: 0.12
Nodes (18): DuplicateDeparture(), Program, control, errors, modal, secondary, BatchAction, batchActions (+10 more)

### Community 71 - "board.ts"
Cohesion: 0.12
Nodes (17): Módulos (servidor, `src/lib/content`, solo servidor salvo `paste.ts` y `completeness`), labels, monthLabel, tabs, BoardFilters, Indicators, money(), retiringSoonCount() (+9 more)

### Community 72 - "catalog.ts"
Cohesion: 0.17
Nodes (12): Spec 002 · Ajustes P2 integrados, contentState, listItemKind, money(), pricedLines(), programRelated, quotaHistory, quotaSource (+4 more)

### Community 73 - "programs.test.ts"
Cohesion: 0.20
Nodes (7): admin, allPrograms(), created(), db(), ids, PERU, session

### Community 74 - "block-4.tsx"
Cohesion: 0.14
Nodes (17): Block4(), groups, IncludesData, ListKind, Mode, modes, Preview(), ResourceEditor() (+9 more)

### Community 75 - "content/rules.ts"
Cohesion: 0.19
Nodes (17): Módulos, 2. Requisitos, departure(), load(), now(), Clock, DepartureRuleInput, ProgramRuleInput (+9 more)

### Community 76 - "taxonomy.ts"
Cohesion: 0.11
Nodes (23): itineraryDays, optionalTours, programHotels, programListItems, programRates, supplements, airlines, categories (+15 more)

### Community 77 - "Spec 005 · Medios y promoción"
Cohesion: 0.17
Nodes (12): 1. Problema y objetivo, 4. Fuera de alcance, 6. Diseño, 7. Complejidad justificada, 8. API (esbozo; detalle en `api.md`), 9. UX, Almacenamiento R2, optimización y seguridad, Fuentes (consultadas el 2026-12-05) (+4 more)

### Community 78 - "serializeProgram"
Cohesion: 0.24
Nodes (16): Decisión, 2. Requisitos, 10. Tareas, 5. Inventario de reutilización, Contrato de datos, listPrograms(), plain(), plainOrNull() (+8 more)

### Community 79 - "ProgramJson"
Cohesion: 0.11
Nodes (30): 1. Problema y objetivo, 2. Requisitos, 3. No debe cambiar, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada (+22 more)

### Community 80 - "program-detail.tsx"
Cohesion: 0.29
Nodes (7): 5. Inventario de reutilización, PassengerPhoto, ProgramDetailMedia, ProgramDownloads, departure, minimal, photo

### Community 81 - "6. Diseño"
Cohesion: 0.29
Nodes (7): 6. Diseño, Contrato de datos, Mapa de código, Módulos, Permisos, Prerrequisitos (decisiones del Board aprobadas el 2026-12-05 · `task_059881548a11`, `gate_b1930816f89a`), Tests

### Community 82 - "dependencies"
Cohesion: 0.29
Nodes (7): dependencies, drizzle-orm@0.45.4, next@16.4.6, pg@8.23.1, react@19.3.0, react-dom@19.3.0, pg

### Community 84 - "public-detail.ts"
Cohesion: 0.10
Nodes (38): 10. Tareas, 1. Problema y objetivo, 2. Requisitos, 4. Fuera de alcance y dependencias, 6. Diseño, 7. Complejidad justificada, 8. Contrato de ruta (sin endpoint JSON nuevo), 9. UX (+30 more)

### Community 85 - "promotions.test.ts"
Cohesion: 0.14
Nodes (10): GET(), get(), server, conn(), lookup, people, root, SUMMER (+2 more)

### Community 86 - "UX · Card del programa"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, UX · Card del programa

### Community 87 - "blocks-4-6.test.tsx"
Cohesion: 0.25
Nodes (6): editorForm(), FormProps, hotels, itinerary, rates, refresh

### Community 88 - "_catalogos/editor.tsx"
Cohesion: 0.11
Nodes (31): Permisos, allowed(), upsertCatalogItemAction(), CatalogAlert(), CatalogEditor(), close(), fail(), open() (+23 more)

### Community 89 - "public-catalog.test.ts"
Cohesion: 0.18
Nodes (9): conn(), DEFAULT, Departure, departure(), NOW, program(), QUERIES, reset() (+1 more)

### Community 90 - "public-catalog-params.ts"
Cohesion: 0.18
Nodes (14): durations, sorts, facets, raw, CATALOG_DURATIONS, CATALOG_PAGE_SIZE, CatalogDurationRange, CatalogFacetOptions (+6 more)

### Community 91 - "schema.ts"
Cohesion: 0.21
Nodes (9): ADR-0003, AdminCreateError, causeCode(), Code, createAdmin(), LOCK_KEY, main(), userRole (+1 more)

### Community 92 - "admin/page.tsx"
Cohesion: 0.24
Nodes (10): QuickAdd(), BoardControls(), BoardRetry(), DepartureList(), AdminPage(), Board(), instant, SearchParams (+2 more)

### Community 93 - "cache.test.ts"
Cohesion: 0.31
Nodes (8): actor(), assignPromotion(), FORBIDDEN, upsertPromotion(), PUBLIC_CATALOG_TAG, TARGETS, zones, isId()

### Community 95 - "schema.ts"
Cohesion: 0.12
Nodes (18): drizzle-orm, GET(), CHILD_META, ChildTable, CLONE_PARTS, cloneProgram(), DEPARTURE_META, isMtpeCode() (+10 more)

### Community 96 - "audit"
Cohesion: 0.40
Nodes (5): Datos (migración `drizzle/0005_*`, aditiva), Datos (migración `drizzle/0003_*`, aditiva), audit(), bridge(), taxonomy()

### Community 97 - "media.ts"
Cohesion: 0.12
Nodes (14): ADR-0005, banners, bannerSlot, blogPosts, blogSyncRuns, contentState, mediaAssets, mediaFolder (+6 more)

### Community 98 - "program-detail.tsx"
Cohesion: 0.17
Nodes (22): 10. Tareas, Tests, 10. Tareas, 5. Inventario de reutilización, ProgramActionBar(), ProgramActionBarProps, AgencyContact, ProgramDetail() (+14 more)

### Community 99 - "Specs 003 y 004 · Parte 1 · Ola 2 integrada en Windows"
Cohesion: 0.67
Nodes (3): Ajustes de revisión, Evidencia local del 5 de diciembre de 2026, Specs 003 y 004 · Parte 1 · Ola 2 integrada en Windows

### Community 100 - "media/rules.ts"
Cohesion: 0.17
Nodes (14): 2. Requisitos, card(), BannerRuleInput, BannerSlot, FOLDER_PROFILES, isBannerActive(), isCountdownActive(), isMediaFolder() (+6 more)

### Community 101 - "UX · Medios y promoción"
Cohesion: 0.22
Nodes (9): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Decisiones del Board aprobadas (2026-12-05, `gate_a83aaa1018d1`) (+1 more)

### Community 102 - "Specs 003 y 004 · Parte 1 integrada en Windows"
Cohesion: 0.67
Nodes (3): Ajustes de revisión de 004 T5, Evidencia local del 5 de diciembre de 2026, Specs 003 y 004 · Parte 1 integrada en Windows

### Community 103 - "ProgramCard"
Cohesion: 0.31
Nodes (9): 3. No debe cambiar, Módulos, ProgramCard(), ProgramCardImage, ProgramCardProps, departure, program, render() (+1 more)

### Community 104 - "API · Spec 005 · Medios, banners y Mega Blog"
Cohesion: 0.17
Nodes (12): API · Spec 005 · Medios, banners y Mega Blog, Cambios, Eliminación en dos pasos · `src/lib/content/delete.ts`, Endpoint: `POST /api/admin/medios/imagen`, Entrada (`multipart/form-data`), Errores, Lecturas para Server Components (sin endpoint HTTP público adicional), Respuesta correcta (`201`) (+4 more)

### Community 105 - "Spec 009 · Ola 5 · T19 integrada en Windows"
Cohesion: 0.67
Nodes (3): Ajustes de revisión de T19, Evidencia local del 5 de diciembre de 2026, Spec 009 · Ola 5 · T19 integrada en Windows

### Community 106 - "Parte 2 · Catálogo público"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Parte 2 · Catálogo público

### Community 107 - "Parte 2 · Ruta pública del detalle"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Parte 2 · Ruta pública del detalle

### Community 108 - "ADR-006 · Dependencias para optimización y subida de medios"
Cohesion: 0.33
Nodes (5): ADR-006 · Dependencias para optimización y subida de medios, Cómo revertir, Fuentes (consultadas el 2026-12-05), Impacto por agente, Motivo y trade-offs

### Community 109 - "Ajustes P2 integrados en Windows"
Cohesion: 0.67
Nodes (3): Ajustes P2 integrados en Windows, Backlog, Evidencia local del 5 de diciembre de 2026

### Community 110 - "Specs 003 y 004 · Parte 2 · Ola 1 integrada en Windows"
Cohesion: 0.67
Nodes (3): Ajustes P2/P3, Evidencia local del 5 de diciembre de 2026, Specs 003 y 004 · Parte 2 · Ola 1 integrada en Windows

### Community 111 - "Spec 005 · Ola 1 integrada en Windows"
Cohesion: 0.67
Nodes (3): Ajustes P2/P3, Evidencia local del 6 de diciembre de 2026, Spec 005 · Ola 1 integrada en Windows

### Community 112 - "Specs 003 y 004 · Parte 2 · Ola 2 integrada en Windows"
Cohesion: 0.67
Nodes (3): Ajustes P2/P3, Evidencia local del 6 de diciembre de 2026, Specs 003 y 004 · Parte 2 · Ola 2 integrada en Windows

### Community 113 - "Spec 009 · Ola 4 integrada en Windows"
Cohesion: 0.67
Nodes (3): Ajustes P2 y P3 pendientes de la Ola 4, Evidencia local del 4 de diciembre de 2026, Spec 009 · Ola 4 integrada en Windows

### Community 114 - "Spec 009 · Ola 5 · T17 y T18 integradas en Windows"
Cohesion: 0.67
Nodes (3): Ajustes P2 y P3 pendientes de la Ola 5, Evidencia local del 5 de diciembre de 2026, Spec 009 · Ola 5 · T17 y T18 integradas en Windows

## Knowledge Gaps
- **15 isolated node(s):** `ADR-0005`, `BACKUP_ARCHIVE`, `PGCONNECT_TIMEOUT`, `ADR-0005`, `ADR-0005` (+10 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 803 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **16 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `Spec 004 · Web: detalle del programa (Parte 1 · componente reutilizable)` to `devDependencies`, `blocks.ts`, `programas/page.test.tsx`, `block-5.tsx`, `retire-departures.test.ts`, `vista-previa/page.tsx`, `salidas/actions.ts`, `delete.test.ts`, `login/actions.ts`, `blocks-7-9.test.tsx`, `editor.ts`, `next`, `dal.ts`, `_editor/editor.tsx`, `validate.ts`, `admin/page.test.tsx`, `package.json`, `automatizaciones/page.test.tsx`, `departures-calendar.tsx`, `blog-html.ts`, `departures.test.ts`, `schema.test.ts`, `board.ts`, `programs.test.ts`, `content/rules.ts`, `serializeProgram`, `program-detail.tsx`, `public-detail.ts`, `promotions.test.ts`, `blocks-4-6.test.tsx`, `_catalogos/editor.tsx`, `public-catalog.test.ts`, `public-catalog-params.ts`, `cache.test.ts`, `schema.ts`, `program-detail.tsx`, `media/rules.ts`, `ProgramCard`?**
  _High betweenness centrality (0.107) - this node is a cross-community bridge._
- **What connects `ADR-0005`, `BACKUP_ARCHIVE`, `PGCONNECT_TIMEOUT` to the rest of the system?**
  _15 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `[NOMBRE DEL PROYECTO]` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._
- **Why does `getDb()` connect `departures.ts` to `blocks.ts`, `programas/page.test.tsx`, `salidas/actions.ts`, `delete.test.ts`, `delete.ts`, `public-catalog.ts`, `login/actions.ts`, `catalogs.ts`, `programs.ts`, `editor.ts`, `batch.ts`, `dal.ts`, `retire-departures.ts`, `promotions.ts`, `automatizaciones/page.test.tsx`, `departures.test.ts`, `schema.test.ts`, `board.ts`, `programs.test.ts`, `content/rules.ts`, `taxonomy.ts`, `serializeProgram`, `ProgramJson`, `public-detail.ts`, `promotions.test.ts`, `_catalogos/editor.tsx`, `public-catalog.test.ts`, `schema.ts`, `admin/page.tsx`, `schema.ts`?**
  _High betweenness centrality (0.071) - this node is a cross-community bridge._
- **Should `Runbook` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Spec 004 · Web: detalle del programa (Parte 1 · componente reutilizable)` to `programas/page.test.tsx`, `block-5.tsx`, `vista-previa/page.tsx`, `salidas/actions.ts`, `programas/actions.ts`, `blocks-7-9.test.tsx`, `editor.ts`, `next`, `_editor/editor.tsx`, `admin/page.test.tsx`, `package.json`, `automatizaciones/page.test.tsx`, `departures-calendar.tsx`, `formatMtpe`, `board.ts`, `block-4.tsx`, `program-detail.tsx`, `dependencies`, `blocks-4-6.test.tsx`, `_catalogos/editor.tsx`, `public-catalog-params.ts`, `admin/page.tsx`, `program-detail.tsx`, `ProgramCard`?**
  _High betweenness centrality (0.053) - this node is a cross-community bridge._
- **Should `Funcionales` be split into smaller, more focused modules?**
  _Cohesion score 0.08695652173913043 - nodes in this community are weakly interconnected._