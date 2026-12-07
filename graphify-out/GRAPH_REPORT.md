# Graph Report - Megatravel-Windows  (2026-12-06)

## Corpus Check
- 242 files · ~230,006 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 6, .toml 1, .example 1)

## Summary
- 1990 nodes · 5084 edges · 126 communities (117 shown, 9 thin omitted)
- Extraction: 90% EXTRACTED · 10% INFERRED · 0% AMBIGUOUS · INFERRED: 514 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `ad7df965`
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
- API · Spec 009 · CMS: gestión de programas
- ci.yml
- verifySession
- block-5.tsx
- Estado del proyecto
- retire-departures.test.ts
- backup.sh
- diseno/README.md
- departures.ts
- verifySession
- assets.ts
- delete.test.ts
- programas/actions.ts
- delete.ts
- app/page.tsx
- getDb
- programas/page.test.tsx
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
- guard.test.ts
- Server action: `createDeparturesAction(mtpeCode, dates, data, publish)`
- _editor/editor.tsx
- scripts
- departures.tsx
- ADR-004 · Proceso diario de retirada (cron en Railway)
- UX · Detalle del programa
- validate.ts
- retire-departures.ts
- admin/page.test.tsx
- package.json
- schema.test.ts
- automatizaciones/page.test.tsx
- departures-calendar.test.tsx
- blog.test.ts
- blog-html.ts
- storage.ts
- clone.ts
- drizzle-kit
- overrides
- shell.test.tsx
- formatMtpe
- banners.ts
- program-detail.tsx
- programs.test.ts
- banners/actions.test.ts
- content/rules.ts
- catalog.ts
- assets.test.ts
- serializeProgram
- ProgramJson
- react
- banners.test.ts
- dependencies
- session.ts
- public-detail.ts
- promotions.ts
- UX · Card del programa
- blocks-4-6.test.tsx
- catalogs.ts
- public-catalog.ts
- public-catalog-params.ts
- admin-create.test.ts
- ADR-003 · Sesiones y hash de contraseñas del CMS
- salidas/actions.ts
- Specs 003 y 004 · Parte 2 · Ola 3 integrada en Windows
- admin/page.test.tsx
- block-6.tsx
- program-media.ts
- program-detail.tsx
- Specs 003 y 004 · Parte 1 · Ola 2 integrada en Windows
- media/rules.ts
- next
- Specs 003 y 004 · Parte 1 integrada en Windows
- getPublishedProgramJson
- validateSessionToken
- Spec 009 · Ola 5 · T19 integrada en Windows
- validateSessionToken
- blog.ts
- ADR-006 · Dependencias para optimización y subida de medios
- Ajustes P2 integrados en Windows
- Specs 003 y 004 · Parte 2 · Ola 1 integrada en Windows
- Spec 005 · Ola 1 integrada en Windows
- Specs 003 y 004 · Parte 2 · Ola 2 integrada en Windows
- Spec 009 · Ola 4 integrada en Windows
- Spec 009 · Ola 5 · T17 y T18 integradas en Windows
- 2. Requisitos
- Server action: `saveBlockAction(programId, version, block, rows)`
- Server action: `deleteDeparturesAction(targets, confirmation)`
- eslint
- ContentBlock
- loadPublishedCatalogSnapshot
- board.test.ts
- UX · Medios y promoción
- block-4.tsx
- Spec 005 · Medios y promoción
- Spec 005 · Ola 3 integrada en Windows

## God Nodes (most connected - your core abstractions)
1. `getDb()` - 124 edges
2. `vitest` - 69 edges
3. `react` - 59 edges
4. `next` - 53 edges
5. `drizzle-orm` - 51 edges
6. `redactDbErrors()` - 49 edges
7. `ProgramJson` - 38 edges
8. `isId()` - 38 edges
9. `requireRole()` - 37 edges
10. `formatMtpe()` - 37 edges

## Surprising Connections (you probably didn't know these)
- `Utilidades de cliente: `src/lib/content/paste.ts` (R15)` --references--> `saveBlockAction()`  [INFERRED]
  docs/specs/009-cms-gestion-programas/api.md → src/app/admin/programas/actions.ts
- `Entrada` --references--> `previewDeleteDeparturesAction()`  [INFERRED]
  docs/specs/009-cms-gestion-programas/api.md → src/app/admin/salidas/actions.ts
- `Contrato de datos` --references--> `ProgramDetail()`  [INFERRED]
  docs/specs/004-web-detalle-programa/spec.md → src/components/programs/program-detail.tsx
- `Server Actions · `src/app/admin/banners/actions.ts`` --references--> `mediaAssetId()`  [INFERRED]
  docs/specs/005-medios-promocion/api.md → src/db/schema/media.ts
- `5. Inventario de reutilización` --references--> `verifySession()`  [INFERRED]
  docs/specs/001b-datos-acceso-cms/spec.md → src/lib/auth/dal.ts

## Import Cycles
- 2-file cycle: `src/db/schema/catalog.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts`
- 3-file cycle: `src/db/schema.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts -> src/db/schema.ts`

## Communities (126 total, 9 thin omitted)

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
Cohesion: 0.14
Nodes (14): devDependencies, knip@^6, tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3, @types/node@^24, @types/react@^19, typescript@^5, vitest@^5 (+6 more)

### Community 20 - "blocks.ts"
Cohesion: 0.07
Nodes (28): 10. Tareas, saveBlockAction(), BAD, Block, blockAction(), BLOCKS, bridge(), CONFLICT (+20 more)

### Community 21 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib (+11 more)

### Community 22 - "API · Spec 009 · CMS: gestión de programas"
Cohesion: 0.14
Nodes (13): API · Spec 009 · CMS: gestión de programas, Ejemplo, Entrada, Entrada, Errores, Respuesta correcta, Respuesta correcta, Server action: `assignPromotionAction(targets, promotionId)` (+5 more)

### Community 23 - "ci.yml"
Cohesion: 0.07
Nodes (29): runs-on, services, steps, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, TEST_DATABASE_URL, jobs (+21 more)

### Community 24 - "verifySession"
Cohesion: 0.11
Nodes (18): API · Spec 001b · Sesiones, login y logout del CMS, Cambios, DAL (solo servidor): `src/lib/auth/dal.ts`, Errores y mensajes exactos, Server Action: `login(prevState, formData)`, Server Action: `logout()`, 10. Tareas, 1. Problema y objetivo (+10 more)

### Community 25 - "block-5.tsx"
Cohesion: 0.32
Nodes (9): Block5(), moveDay(), PasteDialog(), validDay(), InvalidLine, lines(), parseTable(), PastedDay (+1 more)

### Community 26 - "Estado del proyecto"
Cohesion: 0.08
Nodes (24): Estado del proyecto, Evidencia local del 4 de diciembre de 2026, Evidencia local del 4 de diciembre de 2026, Evidencia local del 4 de diciembre de 2026, Evidencia local del 4 de diciembre de 2026, Evidencia local del 5 de diciembre de 2026, Siguiente paso · Decisión del Board sobre la spec 002, Spec 001b · Corrección R7 integrada (+16 more)

### Community 27 - "retire-departures.test.ts"
Cohesion: 0.13
Nodes (10): db, dbUrl, departure(), fixedClock, NODE_OPTIONS, NOW, Run, server (+2 more)

### Community 28 - "backup.sh"
Cohesion: 0.50
Nodes (3): BACKUP_ARCHIVE, PGCONNECT_TIMEOUT, backup.sh script

### Community 30 - "departures.ts"
Cohesion: 0.07
Nodes (28): programId(), quotaHistory, BAD, CONFLICT, countOrNull(), createDeparture(), DepartureInput, Editable (+20 more)

### Community 31 - "verifySession"
Cohesion: 0.15
Nodes (17): 6. Diseño, Contrato de datos, Mapa de código, Módulos, Permisos, Prerrequisitos (decisiones del Board aprobadas el 2026-12-05 · `task_059881548a11`, `gate_b1930816f89a`), Tests, CataloguePreview() (+9 more)

### Community 32 - "assets.ts"
Cohesion: 0.14
Nodes (35): 1. Prevención de reconfirmación: subida pendiente de un solo uso, 2. Cero conexiones ni bloqueos durante R2 y manejo de fallos/lentitud, 3. Presupuesto para implementación de Backend (sobre `675cc97`), 4. Pruebas que deben fallar hoy sobre `675cc97`, Borrado de medios y confirmación de vídeo, Módulos, objectKey(), Asset (+27 more)

### Community 33 - "delete.test.ts"
Cohesion: 0.20
Nodes (9): maintenance, NEW_LEAVES, PROGRAM_CASCADE, [program, departure, country, promotion], q(), ROLE_X_LEAF, sizes(), team (+1 more)

### Community 34 - "programas/actions.ts"
Cohesion: 0.25
Nodes (25): InlineEdit(), cancel(), close(), submit(), validate(), actor(), administrador(), cloneProgramAction() (+17 more)

### Community 35 - "delete.ts"
Cohesion: 0.15
Nodes (21): batchCascade(), batchKey(), Cascade, cascade(), confirmDelete(), confirmDeleteDepartures(), CONFLICT, ENTITIES (+13 more)

### Community 36 - "app/page.tsx"
Cohesion: 0.20
Nodes (11): CatalogLoading(), CatalogPage(), HomePage(), HomePageProps, metadata, filters, render(), snapshot (+3 more)

### Community 37 - "getDb"
Cohesion: 0.20
Nodes (14): drizzle-orm, attempt(), failedAttempts(), form(), jar, LOGIN_FAILED, maintenance, revokeAllSessionsAsAdmin() (+6 more)

### Community 38 - "programas/page.test.tsx"
Cohesion: 0.11
Nodes (28): searchProgramsAction(), Block9(), Program, price, ProgramList(), ProgramsPage(), ProgramsView(), Props (+20 more)

### Community 39 - "Parte 2 · Página pública de listado, buscador y filtros"
Cohesion: 0.12
Nodes (26): 1. Problema y objetivo, 2. Requisitos, 3. No debe cambiar, 4. Fuera de alcance y dependencias, 6. Diseño, 7. Complejidad justificada, 8. Contrato HTTP / URL (sin endpoint JSON nuevo), 9. UX (+18 more)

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
Cohesion: 0.28
Nodes (8): Control, edit(), elements(), general, related, tours, BlockEditing, saveEditor()

### Community 44 - "Endpoint: `GET /api/programas/[codigo]`"
Cohesion: 0.29
Nodes (6): API · Spec 002 · Programa publicado, Cambios, Ejemplo, Endpoint: `GET /api/programas/[codigo]`, Entrada, Errores

### Community 45 - "Spec 009 · CMS: gestión de programas"
Cohesion: 0.14
Nodes (13): 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 9. UX, Fuentes (consultadas el 2026-12-02) (+5 more)

### Community 46 - "editor.ts"
Cohesion: 0.13
Nodes (24): EditorPage(), ProgramEditor(), Props, itineraryDays, programListItems, programRelated, countries, programCountries (+16 more)

### Community 47 - "batch.ts"
Cohesion: 0.21
Nodes (14): bump(), CONFLICT, lock(), QUICK_ADD_REASON, retireDepartures(), returned, reviewQuotas(), selected (+6 more)

### Community 48 - "UX · Gestión de programas y salidas"
Cohesion: 0.14
Nodes (13): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Editor (08–16, T16–T18) (+5 more)

### Community 49 - "guard.test.ts"
Cohesion: 0.15
Nodes (6): checkProgram(), config, NO_STORE, proxy(), fetchMock, unavailable()

### Community 50 - "Server action: `createDeparturesAction(mtpeCode, dates, data, publish)`"
Cohesion: 0.22
Nodes (10): Ejemplo, Entrada, Errores, Errores, Respuesta correcta, Server action: `createDeparturesAction(mtpeCode, dates, data, publish)`, createDepartures(), createDeparturesByCode() (+2 more)

### Community 51 - "_editor/editor.tsx"
Cohesion: 0.10
Nodes (29): RelatedData, Content, DraftGroup, Drafts, Editor(), errors, GeneralGroup, Group (+21 more)

### Community 52 - "scripts"
Cohesion: 0.13
Nodes (15): scripts, admin:create, build, check, db:generate, db:migrate, dev, dup (+7 more)

### Community 53 - "departures.tsx"
Cohesion: 0.31
Nodes (8): Respuesta correcta (`200`), QuickAdd(), date, Departures(), formatDate(), price, states, returnDate()

### Community 54 - "ADR-004 · Proceso diario de retirada (cron en Railway)"
Cohesion: 0.29
Nodes (6): ADR-004 · Proceso diario de retirada (cron en Railway), Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 55 - "UX · Detalle del programa"
Cohesion: 0.12
Nodes (16): 1. Objetivo y flujo, 1. Objetivo y flujo, 2. Componentes y tokens, 2. Componentes y tokens, 3. Responsive, 3. Responsive, 4. Estados y casos extremos, 4. Estados y casos extremos (+8 more)

### Community 56 - "validate.ts"
Cohesion: 0.18
Nodes (17): ascii(), BLOCKED_V4, ebmlDocType(), ftypBrand(), GLOBAL_V6, ImageMime, ipv6Groups(), isMp4() (+9 more)

### Community 57 - "retire-departures.ts"
Cohesion: 0.13
Nodes (10): ADR-0004, Entity, errorCode(), LOCK_KEY, main(), retire(), ADR-0005, Tx (+2 more)

### Community 58 - "admin/page.test.tsx"
Cohesion: 0.14
Nodes (21): Módulos (servidor, `src/lib/content`, solo servidor salvo `paste.ts` y `completeness`), BoardControls(), BoardRetry(), BoardTabs(), labels, monthLabel, tabs, DepartureList() (+13 more)

### Community 59 - "package.json"
Cohesion: 0.20
Nodes (9): jscpd@^5, @types/react-dom@^19, engines, node, name, private, version, jscpd (+1 more)

### Community 60 - "schema.test.ts"
Cohesion: 0.08
Nodes (24): banners, bannerSlot, contentState, mediaAssetId(), mediaAssets, mediaFolder, mediaKind, mediaSource (+16 more)

### Community 61 - "automatizaciones/page.test.tsx"
Cohesion: 0.15
Nodes (16): AutomationHistory(), AutomationsPage(), date, headings, instant, departure, earlierQuota, earlierRetirement (+8 more)

### Community 62 - "departures-calendar.test.tsx"
Cohesion: 0.22
Nodes (8): button(), ButtonProps, Departure, excluded, february, january, Props, props

### Community 63 - "blog.test.ts"
Cohesion: 0.07
Nodes (21): db, dbUrl, dir, fixture, htmlFile, NODE_OPTIONS, preload, Run (+13 more)

### Community 64 - "blog-html.ts"
Cohesion: 0.14
Nodes (23): ADR-0006, clean(), decodeEntities(), divContent(), Draft, elementText(), extractMegaBlogPosts(), finish() (+15 more)

### Community 65 - "storage.ts"
Cohesion: 0.16
Nodes (13): @aws-sdk/client-s3@3.1185.0, @aws-sdk/client-s3, httpsBase(), publicMediaUrl(), required(), SniffedObject, MP4, send (+5 more)

### Community 66 - "clone.ts"
Cohesion: 0.14
Nodes (15): CHILD_META, ChildTable, CLONE_PARTS, cloneProgram(), DEPARTURE_META, isMtpeCode(), omit(), PROGRAM_META (+7 more)

### Community 68 - "overrides"
Cohesion: 0.67
Nodes (3): esbuild, overrides, @esbuild-kit/core-utils

### Community 69 - "shell.test.tsx"
Cohesion: 0.29
Nodes (10): AdminLayout(), metadata, SessionShell(), CmsShell(), focusContent(), navigation, RetirementBadge(), getCookie (+2 more)

### Community 70 - "formatMtpe"
Cohesion: 0.14
Nodes (22): DuplicateDeparture(), Program, control, errors, Field, modal, reasons, secondary (+14 more)

### Community 71 - "banners.ts"
Cohesion: 0.18
Nodes (15): BannerInput, CONFLICT, instant(), isBannerSlot(), isBannerState(), isDate(), isPosition(), parseBannerInput() (+7 more)

### Community 72 - "program-detail.tsx"
Cohesion: 0.11
Nodes (35): 10. Tareas, 5. Inventario de reutilización, 10. Tareas, 3. No debe cambiar, 5. Inventario de reutilización, ProgramActionBar(), ProgramActionBarProps, ProgramCard() (+27 more)

### Community 73 - "programs.test.ts"
Cohesion: 0.14
Nodes (12): sessions, cruiseLines, ADR-0003, userRole, users, admin, allPrograms(), created() (+4 more)

### Community 74 - "banners/actions.test.ts"
Cohesion: 0.30
Nodes (14): Server Actions · `src/app/admin/banners/actions.ts`, 8. API (esbozo; detalle en `api.md`), actor(), createBannerAction(), reorderBannersAction(), setBannerStateAction(), ACTIONS, cookie (+6 more)

### Community 75 - "content/rules.ts"
Cohesion: 0.21
Nodes (12): 2. Requisitos, Clock, ContentState, DepartureRuleInput, ProgramRuleInput, QuotaReviewStatus, quotaReviewStatus(), retirementDate() (+4 more)

### Community 76 - "catalog.ts"
Cohesion: 0.11
Nodes (22): Spec 002 · Ajustes P2 integrados, Datos (migración `drizzle/0005_*`, aditiva), Datos (migración `drizzle/0003_*`, aditiva), audit(), contentState, listItemKind, money(), pricedLines() (+14 more)

### Community 77 - "assets.test.ts"
Cohesion: 0.14
Nodes (23): Server Actions · `src/app/admin/medios/actions.ts`, 6. Diseño, Almacenamiento R2, optimización y seguridad, Mapa de código, Permisos, Prerrequisitos y decisiones del Board (aprobadas el 2026-12-05 · `gate_a83aaa1018d1`), Tests, allowed() (+15 more)

### Community 78 - "serializeProgram"
Cohesion: 0.24
Nodes (17): 2. Requisitos, Módulos, 10. Tareas, 5. Inventario de reutilización, Contrato de datos, listPrograms(), amount(), plain() (+9 more)

### Community 79 - "ProgramJson"
Cohesion: 0.11
Nodes (28): 1. Problema y objetivo, 2. Requisitos, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 8. Contrato de componente (sin endpoints nuevos) (+20 more)

### Community 80 - "react"
Cohesion: 0.11
Nodes (24): react, react-dom, vitest, DetailFocus(), heading(), mount(), ProgramError(), ProgramNotFound() (+16 more)

### Community 81 - "banners.test.ts"
Cohesion: 0.22
Nodes (13): bump(), createBanner(), current(), reorderBanners(), setBannerState(), asset, create(), db() (+5 more)

### Community 82 - "dependencies"
Cohesion: 0.22
Nodes (9): dependencies, @aws-sdk/s3-request-presigner@3.1185.0, drizzle-orm@0.45.4, next@16.4.6, pg@8.23.1, react@19.3.0, react-dom@19.3.0, @aws-sdk/s3-request-presigner (+1 more)

### Community 83 - "session.ts"
Cohesion: 0.11
Nodes (34): FORBIDDEN, allowed(), FORBIDDEN, FORBIDDEN, actor(), assignPromotion(), FORBIDDEN, upsertPromotion() (+26 more)

### Community 84 - "public-detail.ts"
Cohesion: 0.17
Nodes (19): 2. Requisitos, Prerrequisitos y decisiones abiertas para el Board, programTag(), email(), getAgencyConfig(), getProgramDetailRecord(), getPublishedProgramDetail(), nextDeparture() (+11 more)

### Community 85 - "promotions.ts"
Cohesion: 0.18
Nodes (9): programs, conn(), lookup, people, promotion(), root, SUMMER, trip() (+1 more)

### Community 86 - "UX · Card del programa"
Cohesion: 0.12
Nodes (16): 1. Objetivo y flujo, 1. Objetivo y flujo, 2. Componentes y tokens, 2. Componentes y tokens, 3. Responsive, 3. Responsive, 4. Estados y casos extremos, 4. Estados y casos extremos (+8 more)

### Community 87 - "blocks-4-6.test.tsx"
Cohesion: 0.22
Nodes (7): reviewItinerary(), editorForm(), FormProps, hotels, itinerary, rates, refresh

### Community 88 - "catalogs.ts"
Cohesion: 0.05
Nodes (59): Lecturas de servidor (RSC), upsertCatalogItemAction(), CatalogAlert(), CatalogEditor(), close(), fail(), open(), remove() (+51 more)

### Community 89 - "public-catalog.ts"
Cohesion: 0.10
Nodes (27): server, departures, optionalTours, programRates, settings, supplements, categories, programCategories (+19 more)

### Community 90 - "public-catalog-params.ts"
Cohesion: 0.14
Nodes (21): CatalogFilters(), follow(), navigate(), submit(), durations, sorts, facets, raw (+13 more)

### Community 91 - "admin-create.test.ts"
Cohesion: 0.12
Nodes (17): 6. Diseño, AdminCreateError, causeCode(), Code, createAdmin(), LOCK_KEY, main(), db (+9 more)

### Community 92 - "ADR-003 · Sesiones y hash de contraseñas del CMS"
Cohesion: 0.29
Nodes (6): ADR-003 · Sesiones y hash de contraseñas del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-11-28), Impacto por agente, Motivo y trade-offs

### Community 93 - "salidas/actions.ts"
Cohesion: 0.12
Nodes (34): Cambios, 8. API (esbozo · Server Actions, nada público nuevo), BatchDialog(), reload(), submit(), admitted(), allowed(), assignPromotionAction() (+26 more)

### Community 94 - "Specs 003 y 004 · Parte 2 · Ola 3 integrada en Windows"
Cohesion: 0.50
Nodes (4): Decisiones del Board, Evidencia local del 6 de diciembre de 2026, QA pendiente, Specs 003 y 004 · Parte 2 · Ola 3 integrada en Windows

### Community 95 - "admin/page.test.tsx"
Cohesion: 0.17
Nodes (12): AdminPage(), component(), confirmation, counts, editor(), elements(), Event, html() (+4 more)

### Community 96 - "block-6.tsx"
Cohesion: 0.21
Nodes (11): PasteRows, Block6(), Hotel, hotelFields, Price, priceAmount(), priceFields, PricesData (+3 more)

### Community 97 - "program-media.ts"
Cohesion: 0.14
Nodes (16): CONFLICT, getProgramCardImages(), getProgramMedia(), image(), isSlot(), parseProgramMediaItems(), ProgramMediaItem, rows() (+8 more)

### Community 98 - "program-detail.tsx"
Cohesion: 0.18
Nodes (16): 10. Tareas, Tests, countLabel(), Departure, DepartureRow(), DeparturesCalendar(), fullDate, Props (+8 more)

### Community 99 - "Specs 003 y 004 · Parte 1 · Ola 2 integrada en Windows"
Cohesion: 0.67
Nodes (3): Ajustes de revisión, Evidencia local del 5 de diciembre de 2026, Specs 003 y 004 · Parte 1 · Ola 2 integrada en Windows

### Community 100 - "media/rules.ts"
Cohesion: 0.13
Nodes (15): Lecturas para Server Components (sin endpoint HTTP público adicional), sharp@0.35.6, sharp, getMegaBlogPosts(), OptimizedImage, BannerRuleInput, FOLDER_PROFILES, isBannerActive() (+7 more)

### Community 101 - "next"
Cohesion: 0.22
Nodes (4): nextConfig, r2PublicBaseUrl, next, metadata

### Community 102 - "Specs 003 y 004 · Parte 1 integrada en Windows"
Cohesion: 0.67
Nodes (3): Ajustes de revisión de 004 T5, Evidencia local del 5 de diciembre de 2026, Specs 003 y 004 · Parte 1 integrada en Windows

### Community 103 - "getPublishedProgramJson"
Cohesion: 0.22
Nodes (13): 10. Tareas, 1. Problema y objetivo, 7. Complejidad justificada, 8. Contrato de ruta (sin endpoint JSON nuevo), 9. UX, Fuentes (consultadas el 2026-12-05), Parte 2 · Ruta pública del detalle, cargadores y ajuste P2 de la card, Tests (+5 more)

### Community 104 - "validateSessionToken"
Cohesion: 0.18
Nodes (14): Endpoint: `POST /api/admin/medios/imagen`, Entrada (`multipart/form-data`), Errores, Respuesta correcta (`201`), can(), cappedBody(), fail(), field() (+6 more)

### Community 105 - "Spec 009 · Ola 5 · T19 integrada en Windows"
Cohesion: 0.67
Nodes (3): Ajustes de revisión de T19, Evidencia local del 5 de diciembre de 2026, Spec 009 · Ola 5 · T19 integrada en Windows

### Community 106 - "validateSessionToken"
Cohesion: 0.19
Nodes (15): authenticate(), COOKIE, login(), LoginState, errorMessages, LoginForm(), instant, LoginPage() (+7 more)

### Community 107 - "blog.ts"
Cohesion: 0.16
Nodes (20): download(), getMegaBlogStatus(), latestRun(), LOCK_KEY, mediaEnv(), pinnedGet(), publicAddress(), readLimited() (+12 more)

### Community 108 - "ADR-006 · Dependencias para optimización y subida de medios"
Cohesion: 0.29
Nodes (6): ADR-006 · Dependencias para optimización y subida de medios, Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-05), Impacto por agente, Motivo y trade-offs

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

### Community 115 - "2. Requisitos"
Cohesion: 0.33
Nodes (7): API · Spec 005 · Medios, banners y Mega Blog, Cambios, Eliminación en dos pasos · `src/lib/content/delete.ts`, Server Action · `src/app/admin/mega-blog/actions.ts`, 2. Requisitos, syncMegaBlogAction(), getActiveBanners()

### Community 116 - "Server action: `saveBlockAction(programId, version, block, rows)`"
Cohesion: 0.33
Nodes (6): Ejemplo, Entrada, Errores, Respuesta correcta, Server action: `saveBlockAction(programId, version, block, rows)`, day()

### Community 117 - "Server action: `deleteDeparturesAction(targets, confirmation)`"
Cohesion: 0.40
Nodes (5): Ejemplo, Entrada, Errores, Respuesta correcta, Server action: `deleteDeparturesAction(targets, confirmation)`

### Community 118 - "eslint"
Cohesion: 0.40
Nodes (4): eslint@^9, eslint-config-next@16.4.6, eslint, eslint-config-next

### Community 119 - "ContentBlock"
Cohesion: 0.50
Nodes (3): Block7(), Block8(), ContentBlock()

### Community 120 - "loadPublishedCatalogSnapshot"
Cohesion: 0.17
Nodes (14): 6. Diseño, Contrato de datos, Mapa de código, Módulos, Permisos, Refresco de contenido publicado (RNF-07) y rendimiento (RNF-08), HEAD(), probe() (+6 more)

### Community 121 - "board.test.ts"
Cohesion: 0.18
Nodes (8): zones, conn(), EXPECTED, FIXTURE, ids, NOW, program, root

### Community 122 - "UX · Medios y promoción"
Cohesion: 0.22
Nodes (9): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Decisiones del Board aprobadas (2026-12-05, `gate_a83aaa1018d1`) (+1 more)

### Community 124 - "block-4.tsx"
Cohesion: 0.17
Nodes (15): Block4(), groups, IncludesData, ListKind, Mode, modes, Preview(), ResourceEditor() (+7 more)

### Community 127 - "Spec 005 · Medios y promoción"
Cohesion: 0.14
Nodes (6): 1. Problema y objetivo, 4. Fuera de alcance, 7. Complejidad justificada, 9. UX, Fuentes (consultadas el 2026-12-05), Spec 005 · Medios y promoción

### Community 129 - "Spec 005 · Ola 3 integrada en Windows"
Cohesion: 0.19
Nodes (9): Ajustes P2 y backlog, Ajustes P2 y backlog, Decisiones del Board, Evidencia local del 6 de diciembre de 2026, Evidencia local del 6 de diciembre de 2026, Pendientes de las olas siguientes, Pendientes de las olas siguientes, Spec 005 · Ola 2 integrada en Windows (+1 more)

## Knowledge Gaps
- **19 isolated node(s):** `BACKUP_ARCHIVE`, `PGCONNECT_TIMEOUT`, `ADR-0004`, `ADR-0005`, `ADR-0005` (+14 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 880 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **9 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `getDb()` connect `getDb` to `blocks.ts`, `departures.ts`, `assets.ts`, `delete.test.ts`, `delete.ts`, `programs.ts`, `editor.ts`, `batch.ts`, `Server action: `createDeparturesAction(mtpeCode, dates, data, publish)``, `retire-departures.ts`, `admin/page.test.tsx`, `schema.test.ts`, `automatizaciones/page.test.tsx`, `blog.test.ts`, `clone.ts`, `banners.ts`, `programs.test.ts`, `assets.test.ts`, `serializeProgram`, `banners.test.ts`, `session.ts`, `public-detail.ts`, `promotions.ts`, `catalogs.ts`, `public-catalog.ts`, `admin-create.test.ts`, `salidas/actions.ts`, `program-media.ts`, `media/rules.ts`, `getPublishedProgramJson`, `validateSessionToken`, `validateSessionToken`, `blog.ts`, `2. Requisitos`, `loadPublishedCatalogSnapshot`, `board.test.ts`?**
  _High betweenness centrality (0.124) - this node is a cross-community bridge._
- **What connects `BACKUP_ARCHIVE`, `PGCONNECT_TIMEOUT`, `ADR-0004` to the rest of the system?**
  _19 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `[NOMBRE DEL PROYECTO]` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `react` to `devDependencies`, `blocks.ts`, `block-5.tsx`, `retire-departures.test.ts`, `departures.ts`, `verifySession`, `delete.test.ts`, `app/page.tsx`, `getDb`, `programas/page.test.tsx`, `blocks-7-9.test.tsx`, `editor.ts`, `guard.test.ts`, `_editor/editor.tsx`, `package.json`, `schema.test.ts`, `automatizaciones/page.test.tsx`, `departures-calendar.test.tsx`, `blog.test.ts`, `blog-html.ts`, `storage.ts`, `clone.ts`, `shell.test.tsx`, `program-detail.tsx`, `programs.test.ts`, `banners/actions.test.ts`, `content/rules.ts`, `assets.test.ts`, `serializeProgram`, `banners.test.ts`, `session.ts`, `public-detail.ts`, `promotions.ts`, `blocks-4-6.test.tsx`, `catalogs.ts`, `public-catalog.ts`, `public-catalog-params.ts`, `admin-create.test.ts`, `salidas/actions.ts`, `admin/page.test.tsx`, `program-media.ts`, `program-detail.tsx`, `media/rules.ts`, `next`, `validateSessionToken`, `validateSessionToken`, `blog.ts`, `loadPublishedCatalogSnapshot`, `board.test.ts`?**
  _High betweenness centrality (0.093) - this node is a cross-community bridge._
- **Should `Runbook` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._
- **Why does `drizzle-orm` connect `getDb` to `blocks.ts`, `retire-departures.test.ts`, `departures.ts`, `assets.ts`, `delete.test.ts`, `delete.ts`, `programs.ts`, `editor.ts`, `batch.ts`, `retire-departures.ts`, `admin/page.test.tsx`, `package.json`, `schema.test.ts`, `blog.test.ts`, `clone.ts`, `banners.ts`, `programs.test.ts`, `catalog.ts`, `assets.test.ts`, `banners.test.ts`, `dependencies`, `session.ts`, `public-detail.ts`, `promotions.ts`, `catalogs.ts`, `public-catalog.ts`, `admin-create.test.ts`, `salidas/actions.ts`, `program-media.ts`, `validateSessionToken`, `blog.ts`, `board.test.ts`?**
  _High betweenness centrality (0.051) - this node is a cross-community bridge._
- **Should `Funcionales` be split into smaller, more focused modules?**
  _Cohesion score 0.08695652173913043 - nodes in this community are weakly interconnected._