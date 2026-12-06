# Graph Report - Megatravel-Windows  (2026-12-06)

## Corpus Check
- 200 files · ~195,036 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 6, .toml 1, .example 1)

## Summary
- 1691 nodes · 3887 edges · 110 communities (99 shown, 11 thin omitted)
- Extraction: 91% EXTRACTED · 9% INFERRED · 0% AMBIGUOUS · INFERRED: 368 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `f7935b51`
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
- login/page.test.tsx
- dal.ts
- _editor/editor.tsx
- scripts
- formatMtpe
- ADR-004 · Proceso diario de retirada (cron en Railway)
- UX · Detalle del programa
- validate.ts
- retire-departures.ts
- admin/page.tsx
- package.json
- promotions.ts
- board.ts
- vitest
- Spec 004 · Web: detalle del programa (Parte 1 · componente reutilizable)
- blog-html.ts
- eslint
- API · Spec 009 · CMS: gestión de programas
- drizzle-kit
- overrides
- schema.test.ts
- formatMtpe
- actions.test.ts
- catalog.ts
- programs.test.ts
- block-4.tsx
- export.ts
- taxonomy.ts
- Spec 005 · Medios y promoción
- clone.ts
- ProgramJson
- program-detail.tsx
- Spec 004 · Web: detalle del programa (Parte 1 · componente reutilizable)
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
- app/layout.tsx
- catalogs.test.ts
- schema.ts
- ADR-003 · Sesiones y hash de contraseñas del CMS
- media.ts
- safeHttpsUrl
- batch.test.ts
- media/rules.ts
- UX · Medios y promoción
- blocks.test.ts
- ProgramCard
- API · Spec 005 · Medios, banners y Mega Blog
- block-6.tsx
- Parte 2 · Catálogo público
- Parte 2 · Ruta pública del detalle
- ADR-006 · Dependencias para optimización y subida de medios
- editor.test.tsx

## God Nodes (most connected - your core abstractions)
1. `getDb()` - 91 edges
2. `vitest` - 50 edges
3. `react` - 47 edges
4. `next` - 41 edges
5. `drizzle-orm` - 40 edges
6. `ProgramJson` - 36 edges
7. `formatMtpe()` - 36 edges
8. `redactDbErrors()` - 36 edges
9. `verifySession()` - 33 edges
10. `requireRole()` - 30 edges

## Surprising Connections (you probably didn't know these)
- `Decisión` --references--> `plain()`  [INFERRED]
  docs/arquitectura/adr/ADR-006-dependencias-medios.md → src/lib/content/export.ts
- `8. Contrato de componente (sin endpoints nuevos)` --references--> `ProgramJson`  [INFERRED]
  docs/specs/004-web-detalle-programa/spec.md → src/lib/content/export.ts
- `8. Contrato de ruta (sin endpoint JSON nuevo)` --references--> `ProgramJson`  [INFERRED]
  docs/specs/004-web-detalle-programa/spec.md → src/lib/content/export.ts
- `3. No debe cambiar` --references--> `ProgramJson`  [INFERRED]
  docs/specs/009-cms-gestion-programas/spec.md → src/lib/content/export.ts
- `Entrada` --references--> `parseMtpe()`  [INFERRED]
  docs/specs/009-cms-gestion-programas/api.md → src/lib/content/mtpe.ts

## Import Cycles
- 2-file cycle: `src/db/schema/catalog.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts`
- 3-file cycle: `src/db/schema.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts -> src/db/schema.ts`
- 3-file cycle: `src/db/schema.ts -> src/db/schema/media.ts -> src/db/schema/catalog.ts -> src/db/schema.ts`

## Communities (110 total, 11 thin omitted)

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
Cohesion: 0.10
Nodes (14): BAD, BLOCKS, bridge(), CONFLICT, Field, id(), Row, saveBlock() (+6 more)

### Community 21 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib (+11 more)

### Community 22 - "programas/page.test.tsx"
Cohesion: 0.11
Nodes (24): cloneProgramAction(), createProgram(), price, ProgramsPage(), ProgramsView(), Props, states, ButtonProps (+16 more)

### Community 23 - "ci.yml"
Cohesion: 0.07
Nodes (29): runs-on, services, steps, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, TEST_DATABASE_URL, jobs (+21 more)

### Community 24 - "verifySession"
Cohesion: 0.13
Nodes (18): API · Spec 001b · Sesiones, login y logout del CMS, Cambios, DAL (solo servidor): `src/lib/auth/dal.ts`, Errores y mensajes exactos, Server Action: `login(prevState, formData)`, Server Action: `logout()`, 10. Tareas, 1. Problema y objetivo (+10 more)

### Community 25 - "block-5.tsx"
Cohesion: 0.32
Nodes (9): Block5(), moveDay(), PasteDialog(), validDay(), InvalidLine, lines(), parseTable(), PastedDay (+1 more)

### Community 26 - "Estado del proyecto"
Cohesion: 0.04
Nodes (48): Ajustes de revisión, Ajustes de revisión de 004 T5, Ajustes de revisión de T19, Ajustes P2 integrados en Windows, Ajustes P2/P3, Ajustes P2/P3, Ajustes P2 y P3 pendientes de la Ola 4, Ajustes P2 y P3 pendientes de la Ola 5 (+40 more)

### Community 27 - "retire-departures.test.ts"
Cohesion: 0.13
Nodes (10): db, dbUrl, departure(), fixedClock, NODE_OPTIONS, NOW, Run, server (+2 more)

### Community 28 - "backup.sh"
Cohesion: 0.50
Nodes (3): BACKUP_ARCHIVE, PGCONNECT_TIMEOUT, backup.sh script

### Community 30 - "departures.ts"
Cohesion: 0.11
Nodes (20): getDb(), BAD, CONFLICT, countOrNull(), createDeparture(), DepartureInput, Editable, isCount() (+12 more)

### Community 31 - "vista-previa/page.tsx"
Cohesion: 0.26
Nodes (10): react-dom, CataloguePreview(), instant, PreviewData, PreviewPage(), ProgramPreview(), Props, html() (+2 more)

### Community 32 - "salidas/actions.ts"
Cohesion: 0.17
Nodes (33): Permisos, Cambios, 8. API (esbozo · Server Actions, nada público nuevo), upsertCatalogItemAction(), BatchDialog(), reload(), submit(), saveBlockAction() (+25 more)

### Community 33 - "delete.test.ts"
Cohesion: 0.16
Nodes (13): previewDelete(), maintenance, NEW_LEAVES, Preview, preview(), PROGRAM_CASCADE, [program, departure, country, promotion], q() (+5 more)

### Community 34 - "programas/actions.ts"
Cohesion: 0.14
Nodes (23): InlineEdit(), cancel(), close(), submit(), validate(), actor(), administrador(), confirmDelete() (+15 more)

### Community 35 - "delete.ts"
Cohesion: 0.14
Nodes (20): batchCascade(), batchKey(), Cascade, cascade(), confirmDelete(), confirmDeleteDepartures(), CONFLICT, ENTITIES (+12 more)

### Community 36 - "public-catalog.ts"
Cohesion: 0.13
Nodes (21): CatalogEntry, DEPARTURE_COLUMNS, facetsOf(), filterCatalogSnapshot(), fold(), indexProgram(), matchesFilters(), matchesTerms() (+13 more)

### Community 37 - "login/actions.ts"
Cohesion: 0.11
Nodes (22): 6. Diseño, AdminCreateError, causeCode(), Code, createAdmin(), LOCK_KEY, main(), db (+14 more)

### Community 38 - "catalogs.ts"
Cohesion: 0.12
Nodes (16): Lecturas de servidor (RSC), submit(), BaseItem, body(), CatalogInput, CatalogRow, code(), color() (+8 more)

### Community 39 - "Parte 2 · Página pública de listado, buscador y filtros"
Cohesion: 0.14
Nodes (21): 1. Problema y objetivo, 2. Requisitos, 4. Fuera de alcance y dependencias, 6. Diseño, 7. Complejidad justificada, 8. Contrato HTTP / URL (sin endpoint JSON nuevo), 9. UX, Contrato de datos y parámetros de URL (+13 more)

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
Cohesion: 0.16
Nodes (14): blockInput, priceAmount(), Block7(), DraftTour, Tour, ToursData, Control, edit() (+6 more)

### Community 44 - "Endpoint: `GET /api/programas/[codigo]`"
Cohesion: 0.29
Nodes (6): API · Spec 002 · Programa publicado, Cambios, Ejemplo, Endpoint: `GET /api/programas/[codigo]`, Entrada, Errores

### Community 45 - "Spec 009 · CMS: gestión de programas"
Cohesion: 0.13
Nodes (14): 10. Tareas, 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 9. UX (+6 more)

### Community 46 - "editor.ts"
Cohesion: 0.15
Nodes (16): EditorPage(), ProgramEditor(), Props, listPromotions(), Completeness, completeness(), CompletenessInput, ListKind (+8 more)

### Community 47 - "batch.ts"
Cohesion: 0.17
Nodes (18): bump(), CONFLICT, createDeparturesByCode(), lock(), parseQuickDepartures(), QUICK_ADD_REASON, quickAdd(), retireDepartures() (+10 more)

### Community 48 - "UX · Gestión de programas y salidas"
Cohesion: 0.14
Nodes (13): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Editor (08–16, T16–T18) (+5 more)

### Community 49 - "login/page.test.tsx"
Cohesion: 0.17
Nodes (12): metadata, login(), errorMessages, LoginForm(), instant, LoginPage(), getCookie, useLoginActionState (+4 more)

### Community 50 - "dal.ts"
Cohesion: 0.20
Nodes (16): 4. Fuera de alcance, allowed(), FORBIDDEN, revokeAllSessionsAsAdmin(), ForbiddenError, requireRole(), Db, Role (+8 more)

### Community 51 - "_editor/editor.tsx"
Cohesion: 0.09
Nodes (28): Block8(), RelatedData, Content, ContentBlock(), DraftGroup, Drafts, Editor(), errors (+20 more)

### Community 52 - "scripts"
Cohesion: 0.14
Nodes (14): scripts, admin:create, build, check, db:generate, db:migrate, dev, dup (+6 more)

### Community 53 - "formatMtpe"
Cohesion: 0.18
Nodes (17): QuickAdd(), searchProgramsAction(), Block9(), Program, date, Departures(), formatDate(), price (+9 more)

### Community 54 - "ADR-004 · Proceso diario de retirada (cron en Railway)"
Cohesion: 0.29
Nodes (6): ADR-004 · Proceso diario de retirada (cron en Railway), Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 55 - "UX · Detalle del programa"
Cohesion: 0.20
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, UX · Detalle del programa

### Community 56 - "validate.ts"
Cohesion: 0.13
Nodes (24): ascii(), BLOCKED_V4, ebmlDocType(), ftypBrand(), GLOBAL_V6, ImageMime, ipv6Groups(), isFolderObjectKey() (+16 more)

### Community 57 - "retire-departures.ts"
Cohesion: 0.15
Nodes (11): ADR-0004, Entity, errorCode(), LOCK_KEY, main(), retire(), ADR-0005, Tx (+3 more)

### Community 58 - "admin/page.tsx"
Cohesion: 0.10
Nodes (24): BoardControls(), BoardRetry(), BoardTabs(), labels, monthLabel, tabs, DepartureList(), AdminPage() (+16 more)

### Community 59 - "package.json"
Cohesion: 0.20
Nodes (9): @tailwindcss/turbopack@4.3.3, @types/react-dom@^19, engines, node, name, private, version, @tailwindcss/turbopack (+1 more)

### Community 60 - "promotions.ts"
Cohesion: 0.25
Nodes (8): departures, CONFLICT, isDate(), parsePromotionInput(), PromotionInput, Target, ADR-0005, upsertPromotion()

### Community 61 - "board.ts"
Cohesion: 0.08
Nodes (33): Módulos (servidor, `src/lib/content`, solo servidor salvo `paste.ts` y `completeness`), AutomationHistory(), AutomationsPage(), date, headings, instant, departure, earlierQuota (+25 more)

### Community 62 - "vitest"
Cohesion: 0.13
Nodes (14): react, vitest, HomePage(), ProgramActionBarProps, button(), Control, button(), ButtonProps (+6 more)

### Community 63 - "Spec 004 · Web: detalle del programa (Parte 1 · componente reutilizable)"
Cohesion: 0.31
Nodes (9): DetailTable(), SectionProps, VisualResource(), VisualResourceProps, EmbedProvider, embedProvider(), providers, VisualResource (+1 more)

### Community 64 - "blog-html.ts"
Cohesion: 0.14
Nodes (22): ADR-0006, clean(), decodeEntities(), divContent(), Draft, elementText(), extractMegaBlogPosts(), finish() (+14 more)

### Community 65 - "eslint"
Cohesion: 0.40
Nodes (4): eslint@^9, eslint-config-next@16.4.6, eslint, eslint-config-next

### Community 66 - "API · Spec 009 · CMS: gestión de programas"
Cohesion: 0.06
Nodes (31): API · Spec 009 · CMS: gestión de programas, Ejemplo, Ejemplo, Ejemplo, Ejemplo, Entrada, Entrada, Entrada (+23 more)

### Community 68 - "overrides"
Cohesion: 0.67
Nodes (3): esbuild, overrides, @esbuild-kit/core-utils

### Community 69 - "schema.test.ts"
Cohesion: 0.11
Nodes (10): AUDIT_COLUMNS, CATALOG_COLUMNS, ColumnRow, columnTypes(), enumValues(), EXTERNAL_VIDEO, insertUser(), INVALID_PHC_HASHES (+2 more)

### Community 70 - "formatMtpe"
Cohesion: 0.14
Nodes (20): DuplicateDeparture(), Program, control, errors, Field, modal, reasons, secondary (+12 more)

### Community 71 - "actions.test.ts"
Cohesion: 0.15
Nodes (14): attempt(), failedAttempts(), form(), jar, LOGIN_FAILED, maintenance, sessionCount(), signIn() (+6 more)

### Community 72 - "catalog.ts"
Cohesion: 0.11
Nodes (18): Spec 002 · Ajustes P2 integrados, contentState, itineraryDays, listItemKind, money(), optionalTours, pricedLines(), programHotels (+10 more)

### Community 73 - "programs.test.ts"
Cohesion: 0.20
Nodes (7): admin, allPrograms(), created(), db(), ids, PERU, session

### Community 74 - "block-4.tsx"
Cohesion: 0.25
Nodes (10): Block4(), groups, IncludesData, ListKind, Mode, modes, Preview(), ResourceEditor() (+2 more)

### Community 75 - "export.ts"
Cohesion: 0.13
Nodes (35): Respuesta correcta (`200`), 2. Requisitos, Módulos, 10. Tareas, 5. Inventario de reutilización, Contrato de datos, 2. Requisitos, listPrograms() (+27 more)

### Community 76 - "taxonomy.ts"
Cohesion: 0.14
Nodes (17): Datos (migración `drizzle/0005_*`, aditiva), Datos (migración `drizzle/0003_*`, aditiva), audit(), airlines, bridge(), categories, countries, cruiseLines (+9 more)

### Community 77 - "Spec 005 · Medios y promoción"
Cohesion: 0.12
Nodes (17): 10. Tareas, 1. Problema y objetivo, 2. Requisitos, 4. Fuera de alcance, 6. Diseño, 7. Complejidad justificada, 8. API (esbozo; detalle en `api.md`), 9. UX (+9 more)

### Community 78 - "clone.ts"
Cohesion: 0.24
Nodes (10): CHILD_META, ChildTable, CLONE_PARTS, cloneProgram(), DEPARTURE_META, isMtpeCode(), omit(), parseMtpeCode() (+2 more)

### Community 79 - "ProgramJson"
Cohesion: 0.14
Nodes (23): 1. Problema y objetivo, 2. Requisitos, 3. No debe cambiar, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada (+15 more)

### Community 80 - "program-detail.tsx"
Cohesion: 0.26
Nodes (10): 5. Inventario de reutilización, ProgramCardImage, AgencyContact, PassengerPhoto, ProgramDetailMedia, ProgramDownloads, detailLink, departure (+2 more)

### Community 81 - "Spec 004 · Web: detalle del programa (Parte 1 · componente reutilizable)"
Cohesion: 0.11
Nodes (16): 10. Tareas, 1. Problema y objetivo, 3. No debe cambiar, 6. Diseño, 7. Complejidad justificada, 8. Contrato de componente (sin endpoints nuevos), 9. UX, Contrato de datos (+8 more)

### Community 82 - "dependencies"
Cohesion: 0.29
Nodes (7): dependencies, drizzle-orm@0.45.4, next@16.4.6, pg@8.23.1, react@19.3.0, react-dom@19.3.0, pg

### Community 84 - "Parte 2 · Ruta pública del detalle, cargadores y ajuste P2 de la card"
Cohesion: 0.14
Nodes (20): 10. Tareas, 1. Problema y objetivo, 4. Fuera de alcance y dependencias, 6. Diseño, 7. Complejidad justificada, 8. Contrato de ruta (sin endpoint JSON nuevo), 9. UX, Contrato de datos (+12 more)

### Community 85 - "promotions.test.ts"
Cohesion: 0.14
Nodes (10): GET(), get(), server, conn(), lookup, people, root, SUMMER (+2 more)

### Community 86 - "UX · Card del programa"
Cohesion: 0.20
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, UX · Card del programa

### Community 87 - "blocks-4-6.test.tsx"
Cohesion: 0.22
Nodes (7): reviewItinerary(), editorForm(), FormProps, hotels, itinerary, rates, refresh

### Community 88 - "_catalogos/editor.tsx"
Cohesion: 0.18
Nodes (10): CatalogAlert(), CatalogError, CatalogFields(), errors, Item, Operation, RemovalResult, removeCatalogItem() (+2 more)

### Community 89 - "public-catalog.test.ts"
Cohesion: 0.13
Nodes (10): CatalogDurationRange, conn(), DEFAULT, Departure, departure(), NOW, program(), QUERIES (+2 more)

### Community 90 - "shell.test.tsx"
Cohesion: 0.21
Nodes (12): nextConfig, next, AdminLayout(), SessionShell(), CmsShell(), focusContent(), navigation, RetirementBadge() (+4 more)

### Community 91 - "CatalogEditor"
Cohesion: 0.44
Nodes (10): CatalogEditor(), close(), fail(), open(), remove(), requestPreview(), submit(), CatalogEntries() (+2 more)

### Community 92 - "catalogos.test.tsx"
Cohesion: 0.33
Nodes (8): country, html(), page(), CatalogPage(), CatalogRows(), catalogs, instant, listCatalogItems()

### Community 94 - "catalogs.test.ts"
Cohesion: 0.22
Nodes (8): CatalogKind, db(), lookup, NEW, server, sizes(), staff, TABLES

### Community 95 - "schema.ts"
Cohesion: 0.15
Nodes (11): ADR-0003, drizzle-orm, GET(), userRole, ids, pg(), REVIEWED_AT, root (+3 more)

### Community 96 - "ADR-003 · Sesiones y hash de contraseñas del CMS"
Cohesion: 0.29
Nodes (6): ADR-003 · Sesiones y hash de contraseñas del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-11-28), Impacto por agente, Motivo y trade-offs

### Community 97 - "media.ts"
Cohesion: 0.12
Nodes (14): ADR-0005, banners, bannerSlot, blogPosts, blogSyncRuns, contentState, mediaAssets, mediaFolder (+6 more)

### Community 98 - "safeHttpsUrl"
Cohesion: 0.18
Nodes (21): 10. Tareas, Tests, 2. Requisitos, countLabel(), Departure, DepartureRow(), DeparturesCalendar(), fullDate (+13 more)

### Community 99 - "batch.test.ts"
Cohesion: 0.15
Nodes (14): admin, all(), COMMON, Created, pg(), Preview, previewAll(), quotaLog() (+6 more)

### Community 100 - "media/rules.ts"
Cohesion: 0.20
Nodes (12): Lecturas para Server Components (sin endpoint HTTP público adicional), BannerRuleInput, BannerSlot, FOLDER_PROFILES, isBannerActive(), isCountdownActive(), isMediaFolder(), MEDIA_FOLDERS (+4 more)

### Community 101 - "UX · Medios y promoción"
Cohesion: 0.17
Nodes (9): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Decisiones del Board aprobadas (2026-12-05, `gate_a83aaa1018d1`) (+1 more)

### Community 102 - "blocks.test.ts"
Cohesion: 0.18
Nodes (10): Block, blockAction(), BLOCKS, CASES, pg(), ref, root, sessionOf (+2 more)

### Community 103 - "ProgramCard"
Cohesion: 0.29
Nodes (9): 2. Requisitos, 5. Inventario de reutilización, 3. No debe cambiar, ProgramCard(), ProgramCardProps, departure, program, render() (+1 more)

### Community 104 - "API · Spec 005 · Medios, banners y Mega Blog"
Cohesion: 0.18
Nodes (11): API · Spec 005 · Medios, banners y Mega Blog, Cambios, Eliminación en dos pasos · `src/lib/content/delete.ts`, Endpoint: `POST /api/admin/medios/imagen`, Entrada (`multipart/form-data`), Errores, Respuesta correcta (`201`), Server Action · `src/app/admin/mega-blog/actions.ts` (+3 more)

### Community 105 - "block-6.tsx"
Cohesion: 0.22
Nodes (10): PasteRows, Block6(), Hotel, hotelFields, Price, priceFields, PricesData, reviewTable() (+2 more)

### Community 106 - "Parte 2 · Catálogo público"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Parte 2 · Catálogo público

### Community 107 - "Parte 2 · Ruta pública del detalle"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Parte 2 · Ruta pública del detalle

### Community 108 - "ADR-006 · Dependencias para optimización y subida de medios"
Cohesion: 0.29
Nodes (6): ADR-006 · Dependencias para optimización y subida de medios, Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-05), Impacto por agente, Motivo y trade-offs

### Community 109 - "editor.test.tsx"
Cohesion: 0.38
Nodes (6): setProgramState(), updateProgram(), saveEditor(), general, program, progress

## Knowledge Gaps
- **15 isolated node(s):** `ADR-0003`, `ADR-0006`, `ADR-0005`, `BACKUP_ARCHIVE`, `PGCONNECT_TIMEOUT` (+10 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 790 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **11 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `devDependencies`, `programas/page.test.tsx`, `block-5.tsx`, `retire-departures.test.ts`, `vista-previa/page.tsx`, `salidas/actions.ts`, `delete.test.ts`, `programas/actions.ts`, `login/actions.ts`, `blocks-7-9.test.tsx`, `editor.ts`, `login/page.test.tsx`, `dal.ts`, `formatMtpe`, `validate.ts`, `admin/page.tsx`, `package.json`, `board.ts`, `Spec 004 · Web: detalle del programa (Parte 1 · componente reutilizable)`, `blog-html.ts`, `schema.test.ts`, `actions.test.ts`, `programs.test.ts`, `export.ts`, `program-detail.tsx`, `promotions.test.ts`, `blocks-4-6.test.tsx`, `public-catalog.test.ts`, `shell.test.tsx`, `catalogos.test.tsx`, `catalogs.test.ts`, `schema.ts`, `safeHttpsUrl`, `batch.test.ts`, `media/rules.ts`, `blocks.test.ts`, `ProgramCard`, `editor.test.tsx`?**
  _High betweenness centrality (0.103) - this node is a cross-community bridge._
- **What connects `ADR-0003`, `ADR-0006`, `ADR-0005` to the rest of the system?**
  _15 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `[NOMBRE DEL PROYECTO]` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._
- **Why does `getDb()` connect `departures.ts` to `blocks.ts`, `salidas/actions.ts`, `delete.test.ts`, `programas/actions.ts`, `delete.ts`, `public-catalog.ts`, `login/actions.ts`, `catalogs.ts`, `programs.ts`, `editor.ts`, `batch.ts`, `login/page.test.tsx`, `dal.ts`, `formatMtpe`, `retire-departures.ts`, `admin/page.tsx`, `promotions.ts`, `board.ts`, `schema.test.ts`, `actions.test.ts`, `programs.test.ts`, `export.ts`, `clone.ts`, `ProgramJson`, `Parte 2 · Ruta pública del detalle, cargadores y ajuste P2 de la card`, `promotions.test.ts`, `public-catalog.test.ts`, `catalogos.test.tsx`, `catalogs.test.ts`, `schema.ts`, `batch.test.ts`, `blocks.test.ts`?**
  _High betweenness centrality (0.074) - this node is a cross-community bridge._
- **Should `Runbook` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._
- **Why does `react` connect `vitest` to `programas/page.test.tsx`, `block-5.tsx`, `vista-previa/page.tsx`, `blocks-7-9.test.tsx`, `editor.ts`, `login/page.test.tsx`, `_editor/editor.tsx`, `formatMtpe`, `admin/page.tsx`, `package.json`, `board.ts`, `Spec 004 · Web: detalle del programa (Parte 1 · componente reutilizable)`, `formatMtpe`, `block-4.tsx`, `program-detail.tsx`, `dependencies`, `blocks-4-6.test.tsx`, `_catalogos/editor.tsx`, `shell.test.tsx`, `catalogos.test.tsx`, `app/layout.tsx`, `safeHttpsUrl`, `ProgramCard`, `block-6.tsx`?**
  _High betweenness centrality (0.049) - this node is a cross-community bridge._
- **Should `Funcionales` be split into smaller, more focused modules?**
  _Cohesion score 0.08695652173913043 - nodes in this community are weakly interconnected._