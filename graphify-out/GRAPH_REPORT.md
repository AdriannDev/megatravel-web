# Graph Report - s013-t8  (2026-12-07)

## Corpus Check
- 256 files · ~265,431 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: (none) 7, .toml 1, .example 1)

## Summary
- 2117 nodes · 5555 edges · 132 communities (120 shown, 12 thin omitted)
- Extraction: 88% EXTRACTED · 12% INFERRED · 0% AMBIGUOUS · INFERRED: 676 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `bbc49c21`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- _common.py
- program-detail.tsx
- Constitución
- Brief
- Megatravel web
- 00 · Proyecto
- Spec 001 · Fundaciones
- Arquitectura
- ADR-002 · Herramientas de desarrollo, CI y sensores
- Funcionales
- verifySession
- Mapa de código
- CLAUDE.md
- ADR-001 · Stack del proyecto
- eslint
- blocks.ts
- compilerOptions
- banners.ts
- ci.yml
- catalog.ts
- home-hero-banner.tsx
- Estado del proyecto
- retire-departures.test.ts
- backup.sh
- diseno/README.md
- departures.ts
- _catalogos/editor.tsx
- assets.ts
- delete.test.ts
- programas/actions.ts
- delete.ts
- public-catalog.ts
- [id]/page.tsx
- getProgramMedia
- public-catalog.ts
- programs.ts
- Spec 002 · Modelo de contenido y API
- ADR-005 · Concurrencia optimista en el contenido del CMS
- blocks-7-9.test.tsx
- Endpoint: `GET /api/programas/[codigo]`
- shell.test.tsx
- listPublishedCatalog
- batch.ts
- UX · Gestión de programas y salidas
- content/rules.ts
- API · Spec 009 · CMS: gestión de programas
- _editor/editor.tsx
- scripts
- parsePublicProgramCode
- ADR-004 · Proceso diario de retirada (cron en Railway)
- UX · Card del programa
- validate.ts
- schema.ts
- board.ts
- package.json
- media.ts
- automatizaciones/page.test.tsx
- guard.test.ts
- 6. Diseño
- blog-html.ts
- storage.ts
- block-5.tsx
- block-6.tsx
- admin-create.ts
- promotions.ts
- formatMtpe
- format.ts
- getPublicActiveBanners
- blocks-4-6.test.tsx
- ADR-006 · Dependencias para optimización y subida de medios
- catalogs.ts
- public-catalog.ts
- export.ts
- next
- [codigo]/page.tsx
- Parte 2 · Catálogo público
- dependencies
- session.ts
- public-detail.ts
- board.test.ts
- batch.test.ts
- ProgramJson
- board.ts
- taxonomy.ts
- media/rules.ts
- UX · Detalle del programa
- Permisos
- salidas/actions.ts
- formatMtpe
- Parte 2 · Ruta pública del detalle
- package.json
- blog.test.ts
- visualResource
- banners/actions.test.ts
- vitest
- getDb
- validateSessionToken
- InlineEdit
- Spec 009 · CMS: gestión de programas
- login/page.test.tsx
- program-media.ts
- blog.ts
- backup-media.sh
- programId
- blocks.test.ts
- drizzle-kit
- programs.test.ts
- UX · Medios y promoción
- catalogs.test.ts
- assets.test.ts
- admin-create.ts
- CatalogEditor
- ADR-003 · Sesiones y hash de contraseñas del CMS
- Spec 013 · Rediseño de la home pública y adaptación del CMS
- schema.test.ts
- 6. Diseño
- [tipo]/page.tsx
- session.ts
- block-4.tsx
- Server action: `createDeparturesAction(mtpeCode, dates, data, publish)`
- UX · Rediseño de la home pública (`/`) y adaptación del CMS
- Server action: `deleteDeparturesAction(targets, confirmation)`
- Server action: `cloneProgramAction(id, mtpeCode)`
- sync-mega-blog.ts
- overrides

## God Nodes (most connected - your core abstractions)
1. `getDb()` - 129 edges
2. `vitest` - 73 edges
3. `react` - 63 edges
4. `next` - 58 edges
5. `drizzle-orm` - 52 edges
6. `redactDbErrors()` - 48 edges
7. `ProgramJson` - 44 edges
8. `invalidateOnSuccess()` - 42 edges
9. `requireRole()` - 39 edges
10. `isId()` - 38 edges

## Surprising Connections (you probably didn't know these)
- `3. No debe cambiar` --references--> `ProgramJson`  [INFERRED]
  docs/specs/009-cms-gestion-programas/spec.md → src/lib/content/export.ts
- `Módulos` --references--> `formatMtpe()`  [INFERRED]
  docs/specs/003-web-listado-programas/spec.md → src/lib/content/mtpe.ts
- `Contrato de datos` --references--> `ProgramDetail()`  [INFERRED]
  docs/specs/004-web-detalle-programa/spec.md → src/components/programs/program-detail.tsx
- `Utilidades de cliente: `src/lib/content/paste.ts` (R15)` --references--> `saveBlockAction()`  [INFERRED]
  docs/specs/009-cms-gestion-programas/api.md → src/app/admin/programas/actions.ts
- `Entrada` --references--> `parseMtpe()`  [INFERRED]
  docs/specs/009-cms-gestion-programas/api.md → src/lib/content/mtpe.ts

## Import Cycles
- 2-file cycle: `src/db/schema/catalog.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts`
- 3-file cycle: `src/db/schema.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts -> src/db/schema.ts`

## Communities (132 total, 12 thin omitted)

### Community 0 - "_common.py"
Cohesion: 0.16
Nodes (5): block(), load_config(), normalize(), ok(), read_event()

### Community 1 - "program-detail.tsx"
Cohesion: 0.15
Nodes (15): 10. Tareas, 1. Problema y objetivo, 5. Inventario de reutilización, ProgramActionBar(), ProgramActionBarProps, AgencyContact, PassengerPhoto, ProgramDetail() (+7 more)

### Community 2 - "Constitución"
Cohesion: 0.20
Nodes (9): Constitución, I. Simplicidad, II. Anti-abstracción, III. Reutilización, IV. Calidad, V. Seguridad, VI. Proceso, VII. Experiencia de usuario (si hay UI) (+1 more)

### Community 3 - "Brief"
Cohesion: 0.20
Nodes (9): Alcance, Brief, Datos, Métricas de éxito, Objetivo de la primera versión, Preguntas abiertas, Problema, Restricciones (+1 more)

### Community 4 - "Megatravel web"
Cohesion: 0.05
Nodes (38): Comandos, Contexto (semáforo), Continuidad en Orca, Convenciones, Cron de Mega Blog y backup de medios en Railway, Cron de retirada en Railway, Cómo respondes, Cómo se trabaja (siempre) (+30 more)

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

### Community 10 - "verifySession"
Cohesion: 0.08
Nodes (27): API · Spec 001b · Sesiones, login y logout del CMS, Cambios, DAL (solo servidor): `src/lib/auth/dal.ts`, Errores y mensajes exactos, Server Action: `login(prevState, formData)`, Server Action: `logout()`, 10. Tareas, 1. Problema y objetivo (+19 more)

### Community 13 - "ADR-001 · Stack del proyecto"
Cohesion: 0.33
Nodes (5): ADR-001 · Stack del proyecto, Alternativas descartadas, Consecuencias, Contexto, Decisión

### Community 14 - "eslint"
Cohesion: 0.40
Nodes (4): eslint@^9, eslint-config-next@16.4.6, eslint, eslint-config-next

### Community 20 - "blocks.ts"
Cohesion: 0.10
Nodes (16): BAD, BLOCKS, bridge(), CONFLICT, Field, id(), isBlock(), parseBlockRows() (+8 more)

### Community 21 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib (+11 more)

### Community 22 - "banners.ts"
Cohesion: 0.06
Nodes (49): Transacción atómica y rollback (`createBanner` y `updateBanner`), BannerInput, BannerMedia, bump(), CONFLICT, createBanner(), current(), insertSlides() (+41 more)

### Community 23 - "ci.yml"
Cohesion: 0.07
Nodes (29): runs-on, services, steps, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, TEST_DATABASE_URL, jobs (+21 more)

### Community 24 - "catalog.ts"
Cohesion: 0.12
Nodes (16): contentState, itineraryDays, listItemKind, money(), optionalTours, pricedLines(), programHotels, programListItems (+8 more)

### Community 25 - "home-hero-banner.tsx"
Cohesion: 0.15
Nodes (23): 10. Tareas, 10. Tareas, CatalogPage(), HomePageProps, metadata, HomeHeroBanner(), PromoCard(), MegaBlogSection() (+15 more)

### Community 26 - "Estado del proyecto"
Cohesion: 0.40
Nodes (4): Estado del proyecto, Producción, Siguiente paso, Specs

### Community 27 - "retire-departures.test.ts"
Cohesion: 0.08
Nodes (18): adminCreate(), { db, url }, departure(), fixedClock, NODE_OPTIONS, NOW, retireDepartures(), State (+10 more)

### Community 28 - "backup.sh"
Cohesion: 0.50
Nodes (3): BACKUP_ARCHIVE, PGCONNECT_TIMEOUT, backup.sh script

### Community 30 - "departures.ts"
Cohesion: 0.12
Nodes (14): BAD, CONFLICT, countOrNull(), DepartureInput, Editable, isCount(), isoDate(), NewDeparture (+6 more)

### Community 31 - "_catalogos/editor.tsx"
Cohesion: 0.13
Nodes (19): CatalogAlert(), CatalogEntries(), CatalogError, CatalogFields(), errors, Item, itemHeading(), Operation (+11 more)

### Community 32 - "assets.ts"
Cohesion: 0.15
Nodes (31): 1. Prevención de reconfirmación: subida pendiente de un solo uso, 2. Cero conexiones ni bloqueos durante R2 y manejo de fallos/lentitud, 3. Presupuesto para implementación de Backend (sobre `675cc97`), 4. Pruebas que deben fallar hoy sobre `675cc97`, Borrado de medios y confirmación de vídeo, objectKey(), Asset, confirmVideoUpload() (+23 more)

### Community 33 - "delete.test.ts"
Cohesion: 0.17
Nodes (10): NEW_LEAVES, PROGRAM_CASCADE, [program, departure, country, promotion], q(), ROLE_X_LEAF, sizes(), team, ADR-0005 (+2 more)

### Community 34 - "programas/actions.ts"
Cohesion: 0.27
Nodes (23): 10. Tareas, 3. Server Actions CMS · Programas (`src/app/admin/programas/actions.ts`), Campos añadidos a `createProgram` y `updateProgram` (`parseProgramInput`), actor(), administrador(), cloneProgramAction(), confirmDelete(), createDeparture() (+15 more)

### Community 35 - "delete.ts"
Cohesion: 0.14
Nodes (23): batchCascade(), batchKey(), Cascade, cascade(), confirmDelete(), confirmDeleteDepartures(), CONFLICT, ENTITIES (+15 more)

### Community 36 - "public-catalog.ts"
Cohesion: 0.10
Nodes (14): clock(), now(), ProgramListItem, ProgramSearchResult, conn(), NOW, conn(), DEFAULT (+6 more)

### Community 37 - "[id]/page.tsx"
Cohesion: 0.25
Nodes (11): 5. Inventario de reutilización, EditorPage(), ProgramEditor(), Props, listPromotions(), Completeness, completeness(), CompletenessInput (+3 more)

### Community 38 - "getProgramMedia"
Cohesion: 0.11
Nodes (25): Roadmap, Ruta corta, Specs, 11.1 Problema y alcance, 11.2 Diseño por pieza, 11.4 Requisitos y criterios UX del anexo, 11.5 Tareas, presupuesto M y orden de ejecución, 11.6 Riesgos y gotchas (+17 more)

### Community 39 - "public-catalog.ts"
Cohesion: 0.08
Nodes (39): Tests, Parámetros de URL en `/` (`parseCatalogParams` / `buildCatalogHref`), Tipo `CatalogFacetOptions`, `CatalogPageResult` y `ProgramCardProps`, 1. Objetivo, flujo e inventario por sección, Inventario en el orden exacto del diseño, Pantallas CMS incluidas en la 013 (D3(b)), CatalogFilters(), follow() (+31 more)

### Community 40 - "programs.ts"
Cohesion: 0.08
Nodes (21): 4. Permisos y Server Actions CMS · Promociones (`src/lib/content/permissions.ts`, `src/lib/content/promotions.ts`, `src/app/admin/promociones/actions.ts`), Contrato de `upsertPromotion(id, data, version?)` (`parsePromotionInput` + ADR-005), CONFLICT, CREATE_FIELDS, DbTx, DUPLICATE_CODE, Editable, FIELDS (+13 more)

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

### Community 45 - "shell.test.tsx"
Cohesion: 0.29
Nodes (10): AdminLayout(), metadata, SessionShell(), CmsShell(), focusContent(), navigation, RetirementBadge(), getCookie (+2 more)

### Community 46 - "listPublishedCatalog"
Cohesion: 0.16
Nodes (16): 1. Problema y objetivo, 2. Requisitos, 4. Fuera de alcance y dependencias, 6. Diseño, 7. Complejidad justificada, 8. Contrato HTTP / URL (sin endpoint JSON nuevo), 9. UX, Contrato de datos y parámetros de URL (+8 more)

### Community 47 - "batch.ts"
Cohesion: 0.21
Nodes (16): bump(), CONFLICT, createDepartures(), createDeparturesByCode(), lock(), parseQuickDepartures(), quickAdd(), retireDepartures() (+8 more)

### Community 48 - "UX · Gestión de programas y salidas"
Cohesion: 0.14
Nodes (13): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Editor (08–16, T16–T18) (+5 more)

### Community 49 - "content/rules.ts"
Cohesion: 0.21
Nodes (22): Respuesta correcta (`200`), 2. Requisitos, Módulos, 10. Tareas, 5. Inventario de reutilización, Contrato de datos, 2. Requisitos, listPrograms() (+14 more)

### Community 50 - "API · Spec 009 · CMS: gestión de programas"
Cohesion: 0.20
Nodes (9): API · Spec 009 · CMS: gestión de programas, Entrada, Errores, Respuesta correcta, Server action: `assignPromotionAction(targets, promotionId)`, Server action: `previewDeleteDeparturesAction(targets)`, Server action `searchProgramsAction(query: string): Promise<ProgramSearchResult[]>`, Server action: `setDepartureStateAction(id, version, state, reason)` (+1 more)

### Community 51 - "_editor/editor.tsx"
Cohesion: 0.09
Nodes (29): RelatedData, Content, DraftGroup, Drafts, Editor(), errors, GeneralGroup, Group (+21 more)

### Community 52 - "scripts"
Cohesion: 0.13
Nodes (15): scripts, admin:create, build, check, db:generate, db:migrate, dev, dup (+7 more)

### Community 53 - "parsePublicProgramCode"
Cohesion: 0.36
Nodes (5): HEAD(), probe(), head(), snapshot, parsePublicProgramCode()

### Community 54 - "ADR-004 · Proceso diario de retirada (cron en Railway)"
Cohesion: 0.29
Nodes (6): ADR-004 · Proceso diario de retirada (cron en Railway), Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 55 - "UX · Card del programa"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, UX · Card del programa

### Community 56 - "validate.ts"
Cohesion: 0.14
Nodes (21): ascii(), BLOCKED_V4, ebmlDocType(), ftypBrand(), GLOBAL_V6, ImageMime, ipv6Groups(), isMp4() (+13 more)

### Community 57 - "schema.ts"
Cohesion: 0.11
Nodes (18): sessions, ADR-0003, userRole, CHILD_META, ChildTable, CLONE_PARTS, cloneProgram(), DEPARTURE_META (+10 more)

### Community 58 - "board.ts"
Cohesion: 0.09
Nodes (26): BoardControls(), BoardRetry(), BoardTabs(), labels, monthLabel, tabs, DepartureList(), AdminPage() (+18 more)

### Community 59 - "package.json"
Cohesion: 0.14
Nodes (14): devDependencies, knip@^6, tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3, @types/node@^24, @types/react@^19, typescript@^5, vitest@^5 (+6 more)

### Community 60 - "media.ts"
Cohesion: 0.11
Nodes (18): banners, bannerSlides, bannerSlot, blogPosts, blogSyncRuns, contentState, mediaAssetId(), mediaFolder (+10 more)

### Community 61 - "automatizaciones/page.test.tsx"
Cohesion: 0.13
Nodes (19): AutomationHistory(), AutomationsPage(), date, headings, instant, departure, earlierQuota, earlierRetirement (+11 more)

### Community 62 - "guard.test.ts"
Cohesion: 0.15
Nodes (6): checkProgram(), config, NO_STORE, proxy(), fetchMock, unavailable()

### Community 63 - "6. Diseño"
Cohesion: 0.25
Nodes (8): 6. Diseño, Datos (migración `drizzle/0005_*`, aditiva), Mapa de código, Prerrequisitos y decisiones del Board (aprobadas el 2026-12-05 · `gate_a83aaa1018d1`), Tests, Modelo de datos (`drizzle/0007_home_redesign.sql`, aditiva), audit(), bridge()

### Community 64 - "blog-html.ts"
Cohesion: 0.14
Nodes (23): ADR-0006, clean(), decodeEntities(), divContent(), Draft, elementText(), extractMegaBlogPosts(), finish() (+15 more)

### Community 65 - "storage.ts"
Cohesion: 0.16
Nodes (18): Módulos, @aws-sdk/client-s3@3.1185.0, @aws-sdk/client-s3, assertKey(), connection(), createVideoUploadUrl(), httpsBase(), publicMediaUrl() (+10 more)

### Community 66 - "block-5.tsx"
Cohesion: 0.32
Nodes (9): Block5(), moveDay(), reviewItinerary(), validDay(), InvalidLine, lines(), parseTable(), PastedDay (+1 more)

### Community 67 - "block-6.tsx"
Cohesion: 0.15
Nodes (15): PasteDialog(), PasteRows, Block6(), Hotel, hotelFields, Price, priceAmount(), priceFields (+7 more)

### Community 68 - "admin-create.ts"
Cohesion: 0.19
Nodes (13): 6. Diseño, { db, url }, authenticate(), COOKIE, LoginState, users, LOGIN_PATH, b64() (+5 more)

### Community 69 - "promotions.ts"
Cohesion: 0.08
Nodes (19): ADR-0005, created(), db(), FLASH, staff, whoami, GET(), get() (+11 more)

### Community 70 - "formatMtpe"
Cohesion: 0.16
Nodes (20): DuplicateDeparture(), Program, control, errors, Field, modal, reasons, secondary (+12 more)

### Community 72 - "format.ts"
Cohesion: 0.16
Nodes (15): 5. Inventario de reutilización, countLabel(), Departure, DepartureRow(), DeparturesCalendar(), fullDate, Props, weekdays (+7 more)

### Community 73 - "getPublicActiveBanners"
Cohesion: 0.17
Nodes (24): API · Spec 005 · Medios, banners y Mega Blog, Cambios, Eliminación en dos pasos · `src/lib/content/delete.ts`, Endpoint: `POST /api/admin/medios/imagen`, Entrada (`multipart/form-data`), Errores, Lecturas para Server Components (sin endpoint HTTP público adicional), Respuesta correcta (`201`) (+16 more)

### Community 74 - "blocks-4-6.test.tsx"
Cohesion: 0.25
Nodes (6): editorForm(), FormProps, hotels, itinerary, rates, refresh

### Community 75 - "ADR-006 · Dependencias para optimización y subida de medios"
Cohesion: 0.29
Nodes (6): ADR-006 · Dependencias para optimización y subida de medios, Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-05), Impacto por agente, Motivo y trade-offs

### Community 76 - "catalogs.ts"
Cohesion: 0.11
Nodes (17): Lecturas de servidor (RSC), BaseItem, CatalogInput, CatalogRow, code(), color(), COLUMNS, CONFLICT (+9 more)

### Community 77 - "public-catalog.ts"
Cohesion: 0.11
Nodes (26): CatalogLoading(), HomePage(), activeBanners, cardImage, filters, heroBanner, posts, render() (+18 more)

### Community 78 - "export.ts"
Cohesion: 0.12
Nodes (16): 3. No debe cambiar, 3. No debe cambiar, amount(), Departure, getPublishedProgramJson(), ListKind, newBadgeOf(), now() (+8 more)

### Community 79 - "next"
Cohesion: 0.20
Nodes (5): nextConfig, r2PublicBaseUrl, next, inter, metadata

### Community 80 - "[codigo]/page.tsx"
Cohesion: 0.14
Nodes (18): react, DetailFocus(), heading(), mount(), ProgramError(), ProgramNotFound(), metadata, ProgramPage() (+10 more)

### Community 81 - "Parte 2 · Catálogo público"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Parte 2 · Catálogo público

### Community 82 - "dependencies"
Cohesion: 0.22
Nodes (9): dependencies, @aws-sdk/s3-request-presigner@3.1185.0, drizzle-orm@0.45.4, next@16.4.6, pg@8.23.1, react@19.3.0, react-dom@19.3.0, @aws-sdk/s3-request-presigner (+1 more)

### Community 83 - "session.ts"
Cohesion: 0.14
Nodes (25): FORBIDDEN, allowed(), FORBIDDEN, upsertCatalogItemAction(), assignPromotion(), FORBIDDEN, ADR-0005, userIdOrNull() (+17 more)

### Community 84 - "public-detail.ts"
Cohesion: 0.12
Nodes (37): 10. Tareas, 1. Problema y objetivo, 2. Requisitos, 4. Fuera de alcance y dependencias, 6. Diseño, 7. Complejidad justificada, 8. Contrato de ruta (sin endpoint JSON nuevo), 9. UX (+29 more)

### Community 85 - "board.test.ts"
Cohesion: 0.11
Nodes (13): TABS, conn(), EXPECTED, FIXTURE, ids, NOW, program, db() (+5 more)

### Community 86 - "batch.test.ts"
Cohesion: 0.15
Nodes (12): QUICK_ADD_REASON, all(), COMMON, Created, pg(), Preview, quotaLog(), ROLES (+4 more)

### Community 87 - "ProgramJson"
Cohesion: 0.09
Nodes (30): 1. Problema y objetivo, 2. Requisitos, 3. No debe cambiar, 4. Fuera de alcance, 6. Diseño, 7. Complejidad justificada, 8. Contrato de componente (sin endpoints nuevos), 9. UX (+22 more)

### Community 88 - "board.ts"
Cohesion: 0.12
Nodes (24): ADR-0004, Módulos (servidor, `src/lib/content`, solo servidor salvo `paste.ts` y `completeness`), Entity, errorCode(), LOCK_KEY, main(), retire(), ADR-0005 (+16 more)

### Community 89 - "taxonomy.ts"
Cohesion: 0.15
Nodes (14): airlines, categories, countries, cruiseLines, hexColor(), hotelCategories, origins, programAirlines (+6 more)

### Community 90 - "media/rules.ts"
Cohesion: 0.13
Nodes (14): sharp@0.35.6, sharp, OptimizedImage, BannerRuleInput, BannerSlot, byPosition(), FOLDER_PROFILES, isBannerActive() (+6 more)

### Community 91 - "UX · Detalle del programa"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, UX · Detalle del programa

### Community 92 - "Permisos"
Cohesion: 0.34
Nodes (13): Server Actions · `src/app/admin/medios/actions.ts`, Almacenamiento R2, optimización y seguridad, Permisos, allowed(), can(), confirmVideoUploadAction(), createExternalVideoAction(), folderActor() (+5 more)

### Community 93 - "salidas/actions.ts"
Cohesion: 0.22
Nodes (23): Cambios, 8. API (esbozo · Server Actions, nada público nuevo), QuickAdd(), submit(), BatchDialog(), reload(), submit(), admitted() (+15 more)

### Community 94 - "formatMtpe"
Cohesion: 0.10
Nodes (32): 5. Inventario de reutilización, searchProgramsAction(), Block9(), Program, price, ProgramList(), ProgramsPage(), ProgramsView() (+24 more)

### Community 95 - "Parte 2 · Ruta pública del detalle"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Parte 2 · Ruta pública del detalle

### Community 96 - "package.json"
Cohesion: 0.20
Nodes (9): jscpd@^5, @types/react-dom@^19, engines, node, name, private, version, jscpd (+1 more)

### Community 97 - "blog.test.ts"
Cohesion: 0.19
Nodes (8): auto, db(), fetchMock, fixture, requestMock, Route, rows(), runs()

### Community 98 - "visualResource"
Cohesion: 0.17
Nodes (21): 10. Tareas, Tests, 5. Inventario de reutilización, ProgramCard(), ProgramCardImage, departure, program, render() (+13 more)

### Community 99 - "banners/actions.test.ts"
Cohesion: 0.25
Nodes (17): Server Actions · `src/app/admin/banners/actions.ts`, 8. API (esbozo; detalle en `api.md`), Campos añadidos / actualizados en `createBannerAction` y `updateBannerAction`, 8. API y contratos (esbozo; detalle en `api.md`), actor(), createBannerAction(), reorderBannersAction(), setBannerStateAction() (+9 more)

### Community 100 - "vitest"
Cohesion: 0.14
Nodes (13): react-dom, vitest, button(), Control, button(), ButtonProps, Departure, excluded (+5 more)

### Community 101 - "getDb"
Cohesion: 0.11
Nodes (21): drizzle-orm, attempt(), failedAttempts(), form(), jar, LOGIN_FAILED, revokeAllSessionsAsAdmin(), sessionCount() (+13 more)

### Community 102 - "validateSessionToken"
Cohesion: 0.27
Nodes (10): can(), cappedBody(), fail(), field(), POST(), as(), cookie, post() (+2 more)

### Community 103 - "InlineEdit"
Cohesion: 0.27
Nodes (10): InlineEdit(), cancel(), close(), submit(), validate(), date, Departures(), formatDate() (+2 more)

### Community 104 - "Spec 009 · CMS: gestión de programas"
Cohesion: 0.25
Nodes (7): 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 7. Complejidad justificada, 9. UX, Fuentes (consultadas el 2026-12-02), Spec 009 · CMS: gestión de programas

### Community 105 - "login/page.test.tsx"
Cohesion: 0.33
Nodes (8): login(), errorMessages, LoginForm(), instant, LoginPage(), getCookie, useLoginActionState, SESSION_COOKIE

### Community 106 - "program-media.ts"
Cohesion: 0.20
Nodes (10): mediaAssets, programMedia, programMediaSlot, CONFLICT, isSlot(), parseProgramMediaItems(), ProgramMediaItem, SINGLE (+2 more)

### Community 107 - "blog.ts"
Cohesion: 0.20
Nodes (16): download(), getMegaBlogStatus(), latestRun(), LOCK_KEY, mediaEnv(), pinnedGet(), publicAddress(), readLimited() (+8 more)

### Community 108 - "backup-media.sh"
Cohesion: 0.62
Nodes (6): bucket_url(), fail(), LC_ALL, list_source_keys(), request(), backup-media.sh script

### Community 109 - "programId"
Cohesion: 0.29
Nodes (8): Ejemplo, Entrada, Errores, Respuesta correcta, Server action: `saveBlockAction(programId, version, block, rows)`, programId(), day(), departure()

### Community 110 - "blocks.test.ts"
Cohesion: 0.20
Nodes (9): Block, blockAction(), BLOCKS, CASES, pg(), ref, sessionOf, staff (+1 more)

### Community 112 - "programs.test.ts"
Cohesion: 0.22
Nodes (6): allPrograms(), created(), db(), ids, PERU, session

### Community 113 - "UX · Medios y promoción"
Cohesion: 0.22
Nodes (9): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Decisiones del Board aprobadas (2026-12-05, `gate_a83aaa1018d1`) (+1 more)

### Community 114 - "catalogs.test.ts"
Cohesion: 0.25
Nodes (7): CatalogKind, db(), lookup, NEW, sizes(), staff, TABLES

### Community 115 - "assets.test.ts"
Cohesion: 0.25
Nodes (6): confirmVideo(), count(), MP4_OK, S3, video(), whoami

### Community 116 - "admin-create.ts"
Cohesion: 0.36
Nodes (6): AdminCreateError, causeCode(), Code, createAdmin(), LOCK_KEY, main()

### Community 117 - "CatalogEditor"
Cohesion: 0.57
Nodes (8): CatalogEditor(), close(), fail(), open(), remove(), requestPreview(), submit(), kind()

### Community 118 - "ADR-003 · Sesiones y hash de contraseñas del CMS"
Cohesion: 0.29
Nodes (6): ADR-003 · Sesiones y hash de contraseñas del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-11-28), Impacto por agente, Motivo y trade-offs

### Community 119 - "Spec 013 · Rediseño de la home pública y adaptación del CMS"
Cohesion: 0.18
Nodes (11): 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 6. Diseño, 7. Complejidad y excepciones justificadas, 9. UX, Decisiones cerradas del Board (2026-12-07), Fuentes (consultadas el 2026-12-07) (+3 more)

### Community 120 - "schema.test.ts"
Cohesion: 0.07
Nodes (15): AUDIT_COLUMNS, CATALOG_COLUMNS, ColumnRow, EXTERNAL_VIDEO, INVALID_PHC_HASHES, ownSchema(), PROMOTION, R2_IMAGE (+7 more)

### Community 121 - "6. Diseño"
Cohesion: 0.29
Nodes (7): 6. Diseño, Datos (migración `drizzle/0003_*`, aditiva), Mapa de código, Permisos, Prerrequisitos, Tests, taxonomy()

### Community 122 - "[tipo]/page.tsx"
Cohesion: 0.47
Nodes (5): CatalogPage(), CatalogRows(), catalogs, instant, listCatalogItems()

### Community 123 - "session.ts"
Cohesion: 0.47
Nodes (5): createSession(), Db, deleteSession(), hashToken(), ADR-0003

### Community 124 - "block-4.tsx"
Cohesion: 0.17
Nodes (15): Block4(), groups, IncludesData, ListKind, Mode, modes, Preview(), ResourceEditor() (+7 more)

### Community 125 - "Server action: `createDeparturesAction(mtpeCode, dates, data, publish)`"
Cohesion: 0.40
Nodes (5): Ejemplo, Entrada, Errores, Respuesta correcta, Server action: `createDeparturesAction(mtpeCode, dates, data, publish)`

### Community 126 - "UX · Rediseño de la home pública (`/`) y adaptación del CMS"
Cohesion: 0.33
Nodes (6): 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 6. Microcopy exacto, 7. Criterios de aceptación UX, UX · Rediseño de la home pública (`/`) y adaptación del CMS

### Community 127 - "Server action: `deleteDeparturesAction(targets, confirmation)`"
Cohesion: 0.40
Nodes (5): Ejemplo, Entrada, Errores, Respuesta correcta, Server action: `deleteDeparturesAction(targets, confirmation)`

### Community 128 - "Server action: `cloneProgramAction(id, mtpeCode)`"
Cohesion: 0.40
Nodes (5): Ejemplo, Entrada, Errores, Respuesta correcta, Server action: `cloneProgramAction(id, mtpeCode)`

### Community 152 - "overrides"
Cohesion: 0.67
Nodes (3): esbuild, overrides, @esbuild-kit/core-utils

## Knowledge Gaps
- **23 isolated node(s):** `LC_ALL`, `ADR-0005`, `ADR-0005`, `ADR-0005`, `BACKUP_ARCHIVE` (+18 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 906 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **12 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `getDb()` connect `getDb` to `sync-mega-blog.ts`, `blocks.ts`, `banners.ts`, `departures.ts`, `assets.ts`, `delete.test.ts`, `delete.ts`, `public-catalog.ts`, `[id]/page.tsx`, `getProgramMedia`, `programs.ts`, `batch.ts`, `content/rules.ts`, `schema.ts`, `board.ts`, `automatizaciones/page.test.tsx`, `admin-create.ts`, `promotions.ts`, `getPublicActiveBanners`, `catalogs.ts`, `public-catalog.ts`, `export.ts`, `public-detail.ts`, `board.test.ts`, `batch.test.ts`, `board.ts`, `Permisos`, `salidas/actions.ts`, `formatMtpe`, `blog.test.ts`, `validateSessionToken`, `program-media.ts`, `blog.ts`, `blocks.test.ts`, `programs.test.ts`, `catalogs.test.ts`, `assets.test.ts`, `admin-create.ts`, `schema.test.ts`, `[tipo]/page.tsx`, `session.ts`?**
  _High betweenness centrality (0.096) - this node is a cross-community bridge._
- **What connects `LC_ALL`, `ADR-0005`, `ADR-0005` to the rest of the system?**
  _23 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Megatravel web` be split into smaller, more focused modules?**
  _Cohesion score 0.04878048780487805 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `vitest` to `program-detail.tsx`, `banners.ts`, `home-hero-banner.tsx`, `retire-departures.test.ts`, `_catalogos/editor.tsx`, `delete.test.ts`, `public-catalog.ts`, `[id]/page.tsx`, `public-catalog.ts`, `blocks-7-9.test.tsx`, `shell.test.tsx`, `content/rules.ts`, `_editor/editor.tsx`, `parsePublicProgramCode`, `validate.ts`, `schema.ts`, `board.ts`, `package.json`, `automatizaciones/page.test.tsx`, `guard.test.ts`, `blog-html.ts`, `storage.ts`, `block-5.tsx`, `admin-create.ts`, `promotions.ts`, `format.ts`, `blocks-4-6.test.tsx`, `public-catalog.ts`, `export.ts`, `next`, `[codigo]/page.tsx`, `session.ts`, `board.test.ts`, `batch.test.ts`, `board.ts`, `media/rules.ts`, `formatMtpe`, `package.json`, `blog.test.ts`, `visualResource`, `banners/actions.test.ts`, `getDb`, `validateSessionToken`, `login/page.test.tsx`, `blocks.test.ts`, `programs.test.ts`, `catalogs.test.ts`, `assets.test.ts`, `schema.test.ts`?**
  _High betweenness centrality (0.082) - this node is a cross-community bridge._
- **Should `Funcionales` be split into smaller, more focused modules?**
  _Cohesion score 0.08695652173913043 - nodes in this community are weakly interconnected._
- **Why does `next` connect `next` to `banners.ts`, `home-hero-banner.tsx`, `_catalogos/editor.tsx`, `public-catalog.ts`, `[id]/page.tsx`, `public-catalog.ts`, `shell.test.tsx`, `_editor/editor.tsx`, `parsePublicProgramCode`, `board.ts`, `automatizaciones/page.test.tsx`, `guard.test.ts`, `admin-create.ts`, `promotions.ts`, `formatMtpe`, `format.ts`, `getPublicActiveBanners`, `public-catalog.ts`, `[codigo]/page.tsx`, `dependencies`, `session.ts`, `public-detail.ts`, `formatMtpe`, `package.json`, `blog.test.ts`, `visualResource`, `banners/actions.test.ts`, `getDb`, `validateSessionToken`, `login/page.test.tsx`, `schema.test.ts`, `[tipo]/page.tsx`?**
  _High betweenness centrality (0.060) - this node is a cross-community bridge._
- **Should `verifySession` be split into smaller, more focused modules?**
  _Cohesion score 0.08374384236453201 - nodes in this community are weakly interconnected._