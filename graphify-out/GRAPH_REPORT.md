# Graph Report - s013-fid5  (2026-12-08)

## Corpus Check
- 269 files · ~280,551 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: (none) 7, .toml 1, .example 1)

## Summary
- 2226 nodes · 5895 edges · 120 communities (107 shown, 13 thin omitted)
- Extraction: 88% EXTRACTED · 12% INFERRED · 0% AMBIGUOUS · INFERRED: 694 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `b1964d9e`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- _common.py
- getDb
- Constitución
- Brief
- Megatravel web
- 00 · Proyecto
- Spec 001 · Fundaciones
- Arquitectura
- ADR-002 · Herramientas de desarrollo, CI y sensores
- Funcionales
- 2. Requisitos
- Mapa de código
- CLAUDE.md
- ADR-001 · Stack del proyecto
- next
- blocks.ts
- compilerOptions
- banners.ts
- ci.yml
- taxonomy.ts
- home-hero-banner.tsx
- Estado del proyecto
- vitest
- backup.sh
- diseno/README.md
- program-media.ts
- catalogs.ts
- schema.ts
- delete.test.ts
- programas/actions.ts
- delete.ts
- public-catalog.ts
- catalog.ts
- loadPublishedCatalogSnapshot
- public-catalog-params.ts
- programs.ts
- Spec 002 · Modelo de contenido y API
- ADR-005 · Concurrencia optimista en el contenido del CMS
- session.ts
- Endpoint: `GET /api/programas/[codigo]`
- session.ts
- API · Spec 001b · Sesiones, login y logout del CMS
- batch.ts
- UX · Gestión de programas y salidas
- content/rules.ts
- shell.test.tsx
- _editor/editor.tsx
- scripts
- banners/page.test.tsx
- ADR-004 · Proceso diario de retirada (cron en Railway)
- 6. Diseño
- validate.ts
- block-4.tsx
- board.ts
- eslint
- media.ts
- login/actions.ts
- [id]/page.tsx
- board.ts
- blog-html.ts
- storage.ts
- Server action: `createDeparturesAction(mtpeCode, dates, data, publish)`
- blocks-4-6.test.tsx
- promotions.test.ts
- next
- home-demo.ts
- 6. Diseño
- 5. Inventario de reutilización
- blog.test.ts
- medios/actions.ts
- verifySession
- departures.ts
- Spec 005 · Medios y promoción
- [codigo]/page.tsx
- dependencies
- optimize.ts
- safeHttpsUrl
- batch.test.ts
- salidas/actions.ts
- retire-departures.ts
- ADR-006 · Dependencias para optimización y subida de medios
- DetailFocus
- export.test.ts
- ADR-003 · Sesiones y hash de contraseñas del CMS
- formatMtpe
- board.test.ts
- devDependencies
- sync-mega-blog.ts
- assets.ts
- validateSessionToken
- package.json
- clone.test.ts
- react-dom
- Spec 009 · CMS: gestión de programas
- disponibles/[codigo]/route.test.ts
- API · Spec 009 · CMS: gestión de programas
- blog.ts
- backup-media.sh
- drizzle-kit
- app/layout.tsx
- automatizaciones/page.test.tsx
- promotions.ts
- programs.test.ts
- UX · Medios y promoción
- public-detail.ts
- assets.test.ts
- schema.test.ts
- visualResource
- Spec 013 · Rediseño de la home pública y adaptación del CMS
- confirmDeleteDepartures
- UX · Detalle del programa
- Parte 2 · Ruta pública del detalle
- overrides

## God Nodes (most connected - your core abstractions)
1. `getDb()` - 129 edges
2. `vitest` - 75 edges
3. `react` - 73 edges
4. `next` - 60 edges
5. `drizzle-orm` - 52 edges
6. `redactDbErrors()` - 48 edges
7. `ProgramJson` - 45 edges
8. `invalidateOnSuccess()` - 42 edges
9. `verifySession()` - 40 edges
10. `safeHttpsUrl()` - 39 edges

## Surprising Connections (you probably didn't know these)
- `Mapa de código` --references--> `ProgramJson`  [INFERRED]
  docs/specs/003-web-listado-programas/spec.md → src/lib/content/export.ts
- `8. Contrato de componente (sin endpoints nuevos)` --references--> `ProgramJson`  [INFERRED]
  docs/specs/004-web-detalle-programa/spec.md → src/lib/content/export.ts
- `3. No debe cambiar` --references--> `ProgramJson`  [INFERRED]
  docs/specs/009-cms-gestion-programas/spec.md → src/lib/content/export.ts
- `5. Inventario de reutilización` --references--> `verifySession()`  [INFERRED]
  docs/specs/001b-datos-acceso-cms/spec.md → src/lib/auth/dal.ts
- `Permisos` --references--> `verifySession()`  [INFERRED]
  docs/specs/003-web-listado-programas/spec.md → src/lib/auth/dal.ts

## Import Cycles
- 2-file cycle: `src/db/schema/catalog.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts`
- 3-file cycle: `src/db/schema.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts -> src/db/schema.ts`

## Communities (120 total, 13 thin omitted)

### Community 0 - "_common.py"
Cohesion: 0.16
Nodes (5): block(), load_config(), normalize(), ok(), read_event()

### Community 1 - "getDb"
Cohesion: 0.11
Nodes (21): drizzle-orm, attempt(), failedAttempts(), form(), jar, LOGIN_FAILED, revokeAllSessionsAsAdmin(), sessionCount() (+13 more)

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

### Community 10 - "2. Requisitos"
Cohesion: 0.33
Nodes (4): 2. Requisitos, card(), fixture, ftyp()

### Community 13 - "ADR-001 · Stack del proyecto"
Cohesion: 0.33
Nodes (5): ADR-001 · Stack del proyecto, Alternativas descartadas, Consecuencias, Contexto, Decisión

### Community 14 - "next"
Cohesion: 0.07
Nodes (43): 10. Tareas, 1. Problema y objetivo, 2. Requisitos, 3. No debe cambiar, 4. Fuera de alcance, 7. Complejidad justificada, 8. Contrato de componente (sin endpoints nuevos), 8. Contrato HTTP / URL (sin endpoint JSON nuevo) (+35 more)

### Community 20 - "blocks.ts"
Cohesion: 0.05
Nodes (44): Ejemplo, Entrada, Errores, Respuesta correcta, Server action: `saveBlockAction(programId, version, block, rows)`, CatalogEditor(), close(), fail() (+36 more)

### Community 21 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib (+11 more)

### Community 22 - "banners.ts"
Cohesion: 0.05
Nodes (58): Forma devuelta por `getActiveBanners()` / `getPublicActiveBanners()`, Transacción atómica y rollback (`createBanner` y `updateBanner`), BannerMedia, bump(), CONFLICT, createBanner(), current(), getActiveBanners() (+50 more)

### Community 23 - "ci.yml"
Cohesion: 0.07
Nodes (29): runs-on, services, steps, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, TEST_DATABASE_URL, jobs (+21 more)

### Community 24 - "taxonomy.ts"
Cohesion: 0.12
Nodes (19): Datos (migración `drizzle/0005_*`, aditiva), Datos (migración `drizzle/0003_*`, aditiva), audit(), airlines, bridge(), categories, countries, cruiseLines (+11 more)

### Community 25 - "home-hero-banner.tsx"
Cohesion: 0.17
Nodes (22): 10. Tareas, ArtworkBanner(), HeroSlide(), HomeHeroBanner(), PromoCard(), ratio(), PromoBannerStrip(), StripBanner (+14 more)

### Community 26 - "Estado del proyecto"
Cohesion: 0.40
Nodes (4): Estado del proyecto, Producción, Siguiente paso, Specs

### Community 27 - "vitest"
Cohesion: 0.12
Nodes (8): vitest, { db, url }, dir, fixture, htmlFile, NODE_OPTIONS, preload, register()

### Community 28 - "backup.sh"
Cohesion: 0.50
Nodes (3): BACKUP_ARCHIVE, PGCONNECT_TIMEOUT, backup.sh script

### Community 30 - "program-media.ts"
Cohesion: 0.18
Nodes (11): programs, mediaAssets, programMedia, programMediaSlot, CONFLICT, isSlot(), parseProgramMediaItems(), ProgramMediaItem (+3 more)

### Community 31 - "catalogs.ts"
Cohesion: 0.07
Nodes (39): upsertCatalogItemAction(), CatalogAlert(), CatalogError, errors, Item, Operation, RemovalResult, saveCatalog() (+31 more)

### Community 32 - "schema.ts"
Cohesion: 0.09
Nodes (17): adminCreate(), { db, url }, { db, url }, departure(), fixedClock, NODE_OPTIONS, NOW, retireDepartures() (+9 more)

### Community 33 - "delete.test.ts"
Cohesion: 0.15
Nodes (11): NEW_LEAVES, Preview, preview(), PROGRAM_CASCADE, [program, departure, country, promotion], q(), ROLE_X_LEAF, sizes() (+3 more)

### Community 34 - "programas/actions.ts"
Cohesion: 0.11
Nodes (40): 10. Tareas, 3. Server Actions CMS · Programas (`src/app/admin/programas/actions.ts`), 4. Permisos y Server Actions CMS · Promociones (`src/lib/content/permissions.ts`, `src/lib/content/promotions.ts`, `src/app/admin/promociones/actions.ts`), API · Spec 013 · Rediseño de la home pública y adaptación del CMS, Campos añadidos a `createProgram` y `updateProgram` (`parseProgramInput`), InlineEdit(), cancel(), close() (+32 more)

### Community 35 - "delete.ts"
Cohesion: 0.14
Nodes (20): Eliminación segura en dos pasos (`src/app/admin/programas/actions.ts`, `src/lib/content/delete.ts`, 002 R8 / RF-58), Cascade, cascade(), confirmDelete(), CONFLICT, ENTITIES, Entity, LEAVES (+12 more)

### Community 36 - "public-catalog.ts"
Cohesion: 0.09
Nodes (28): PromotionFields(), validate(), ProgramSearchResult, NOW, Departure, ListKind, Priced, Program (+20 more)

### Community 37 - "catalog.ts"
Cohesion: 0.12
Nodes (16): contentState, itineraryDays, listItemKind, money(), optionalTours, pricedLines(), programHotels, programListItems (+8 more)

### Community 38 - "loadPublishedCatalogSnapshot"
Cohesion: 0.12
Nodes (37): Roadmap, Ruta corta, Specs, 2. Requisitos, Módulos, 4. Fuera de alcance y dependencias, Lecturas para Server Components (sin endpoint HTTP público adicional), Server Action · `src/app/admin/mega-blog/actions.ts` (+29 more)

### Community 39 - "public-catalog-params.ts"
Cohesion: 0.08
Nodes (41): Tests, 2. Contrato de URL y cargador de catálogo (`src/lib/content/public-catalog*.ts`), Parámetros de URL en `/` (`parseCatalogParams` / `buildCatalogHref`), Tipo `CatalogFacetOptions`, `CatalogPageResult` y `ProgramCardProps`, 1. Objetivo, flujo e inventario por sección, Inventario en el orden exacto del diseño, Pantallas CMS incluidas en la 013 (D3(b)), CatalogFilters() (+33 more)

### Community 40 - "programs.ts"
Cohesion: 0.07
Nodes (27): CHILD_META, ChildTable, CLONE_PARTS, cloneProgram(), DEPARTURE_META, isMtpeCode(), omit(), PROGRAM_META (+19 more)

### Community 41 - "Spec 002 · Modelo de contenido y API"
Cohesion: 0.12
Nodes (15): 10. Tareas, 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 8. API (esbozo) (+7 more)

### Community 42 - "ADR-005 · Concurrencia optimista en el contenido del CMS"
Cohesion: 0.29
Nodes (6): ADR-005 · Concurrencia optimista en el contenido del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 43 - "session.ts"
Cohesion: 0.13
Nodes (27): Decisión, Cambios, DAL (solo servidor): `src/lib/auth/dal.ts`, 2. Requisitos, Gotchas, allowed(), FORBIDDEN, assignPromotion() (+19 more)

### Community 44 - "Endpoint: `GET /api/programas/[codigo]`"
Cohesion: 0.29
Nodes (6): API · Spec 002 · Programa publicado, Cambios, Ejemplo, Endpoint: `GET /api/programas/[codigo]`, Entrada, Errores

### Community 45 - "session.ts"
Cohesion: 0.11
Nodes (23): COOKIE, login(), LoginState, errorMessages, LoginForm(), instant, LoginPage(), getCookie (+15 more)

### Community 46 - "API · Spec 001b · Sesiones, login y logout del CMS"
Cohesion: 0.40
Nodes (4): API · Spec 001b · Sesiones, login y logout del CMS, Errores y mensajes exactos, Server Action: `login(prevState, formData)`, Server Action: `logout()`

### Community 47 - "batch.ts"
Cohesion: 0.23
Nodes (13): bump(), CONFLICT, lock(), retireDepartures(), returned, reviewQuotas(), selected, setDepartureStateVersioned() (+5 more)

### Community 48 - "UX · Gestión de programas y salidas"
Cohesion: 0.14
Nodes (13): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Editor (08–16, T16–T18) (+5 more)

### Community 49 - "content/rules.ts"
Cohesion: 0.10
Nodes (36): Respuesta correcta (`200`), 2. Requisitos, Módulos, 10. Tareas, 1. Problema y objetivo, 4. Fuera de alcance y dependencias, 5. Inventario de reutilización, 6. Diseño (+28 more)

### Community 50 - "shell.test.tsx"
Cohesion: 0.20
Nodes (14): react, AdminLayout(), metadata, SessionShell(), ProgramSearch(), Results, SearchResults(), CmsShell() (+6 more)

### Community 51 - "_editor/editor.tsx"
Cohesion: 0.10
Nodes (26): RelatedData, Content, DraftGroup, Drafts, Editor(), GeneralGroup, Group, groups (+18 more)

### Community 52 - "scripts"
Cohesion: 0.13
Nodes (15): scripts, admin:create, build, check, db:generate, db:migrate, dev, dup (+7 more)

### Community 53 - "banners/page.test.tsx"
Cohesion: 0.10
Nodes (43): Server Actions · `src/app/admin/banners/actions.ts`, 5. Server Actions y lecturas · Banners y Popups (`src/app/admin/banners/actions.ts`, `src/lib/media/banners.ts`, `src/lib/media/rules.ts`), Campos añadidos / actualizados en `createBannerAction` y `updateBannerAction`, 8. API y contratos (esbozo; detalle en `api.md`), actor(), createBannerAction(), FORBIDDEN, reorderBannersAction() (+35 more)

### Community 54 - "ADR-004 · Proceso diario de retirada (cron en Railway)"
Cohesion: 0.29
Nodes (6): ADR-004 · Proceso diario de retirada (cron en Railway), Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 55 - "6. Diseño"
Cohesion: 0.40
Nodes (5): 6. Diseño, Mapa de código, Módulos, Permisos, Prerrequisitos (decisiones del Board aprobadas el 2026-12-05 · `task_059881548a11`, `gate_b1930816f89a`)

### Community 56 - "validate.ts"
Cohesion: 0.15
Nodes (18): ascii(), BLOCKED_V4, ebmlDocType(), ftypBrand(), GLOBAL_V6, ImageMime, ipv6Groups(), isMp4() (+10 more)

### Community 57 - "block-4.tsx"
Cohesion: 0.11
Nodes (25): Block4(), groups, IncludesData, ListKind, Mode, modes, Preview(), ResourceEditor() (+17 more)

### Community 58 - "board.ts"
Cohesion: 0.10
Nodes (25): BoardControls(), BoardRetry(), BoardTabs(), labels, monthLabel, tabs, DepartureList(), AdminPage() (+17 more)

### Community 59 - "eslint"
Cohesion: 0.40
Nodes (4): eslint@^9, eslint-config-next@16.4.6, eslint, eslint-config-next

### Community 60 - "media.ts"
Cohesion: 0.11
Nodes (18): banners, bannerSlides, bannerSlot, blogPosts, blogSyncRuns, contentState, mediaAssetId(), mediaFolder (+10 more)

### Community 61 - "login/actions.ts"
Cohesion: 0.19
Nodes (13): AdminCreateError, causeCode(), Code, createAdmin(), LOCK_KEY, main(), authenticate(), b64() (+5 more)

### Community 62 - "[id]/page.tsx"
Cohesion: 0.22
Nodes (13): 5. Inventario de reutilización, EditorPage(), ProgramEditor(), Props, fold(), listDepartures(), listPromotions(), Completeness (+5 more)

### Community 63 - "board.ts"
Cohesion: 0.17
Nodes (22): 2. Requisitos, AutomationHistory(), date, headings, instant, timestamp, automationLog(), load() (+14 more)

### Community 64 - "blog-html.ts"
Cohesion: 0.17
Nodes (21): ADR-0006, clean(), decodeEntities(), divContent(), Draft, elementText(), extractMegaBlogPosts(), finish() (+13 more)

### Community 65 - "storage.ts"
Cohesion: 0.14
Nodes (28): 1. Prevención de reconfirmación: subida pendiente de un solo uso, 2. Cero conexiones ni bloqueos durante R2 y manejo de fallos/lentitud, 3. Presupuesto para implementación de Backend (sobre `675cc97`), 4. Pruebas que deben fallar hoy sobre `675cc97`, Borrado de medios y confirmación de vídeo, Módulos, @aws-sdk/client-s3@3.1185.0, @aws-sdk/client-s3 (+20 more)

### Community 66 - "Server action: `createDeparturesAction(mtpeCode, dates, data, publish)`"
Cohesion: 0.15
Nodes (14): Ejemplo, Ejemplo, Entrada, Entrada, Errores, Errores, Respuesta correcta, Respuesta correcta (+6 more)

### Community 67 - "blocks-4-6.test.tsx"
Cohesion: 0.11
Nodes (25): Block5(), moveDay(), PasteDialog(), PasteRows, reviewItinerary(), validDay(), Hotel, hotelFields (+17 more)

### Community 69 - "promotions.test.ts"
Cohesion: 0.25
Nodes (6): conn(), lookup, people, SUMMER, trip(), trips

### Community 70 - "next"
Cohesion: 0.10
Nodes (26): DuplicateDeparture(), Program, control, errors, Field, modal, reasons, secondary (+18 more)

### Community 71 - "home-demo.ts"
Cohesion: 0.08
Nodes (33): CatalogPage(), HomePage(), HomePageProps, metadata, activeBanners, cardImage, filters, heroBanner (+25 more)

### Community 72 - "6. Diseño"
Cohesion: 0.29
Nodes (7): 6. Diseño, Contrato de datos, Mapa de código, Módulos, Permisos, Prerrequisitos (decisiones del Board aprobadas el 2026-12-05 · `task_059881548a11`, `gate_b1930816f89a`), Tests

### Community 73 - "5. Inventario de reutilización"
Cohesion: 0.25
Nodes (8): 5. Inventario de reutilización, AgencyContact, PassengerPhoto, ProgramDetailMedia, ProgramDownloads, departure, minimal, photo

### Community 74 - "blog.test.ts"
Cohesion: 0.18
Nodes (8): auto, db(), fetchMock, fixture, requestMock, Route, rows(), runs()

### Community 75 - "medios/actions.ts"
Cohesion: 0.21
Nodes (22): API · Spec 005 · Medios, banners y Mega Blog, Cambios, Eliminación en dos pasos · `src/lib/content/delete.ts`, Endpoint: `POST /api/admin/medios/imagen`, Entrada (`multipart/form-data`), Errores, Respuesta correcta (`201`), Server Actions · `src/app/admin/medios/actions.ts` (+14 more)

### Community 76 - "verifySession"
Cohesion: 0.18
Nodes (12): 10. Tareas, 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 8. API (esbozo) (+4 more)

### Community 77 - "departures.ts"
Cohesion: 0.10
Nodes (20): quotaHistory, BAD, CONFLICT, countOrNull(), createDeparture(), DepartureInput, Editable, isCount() (+12 more)

### Community 78 - "Spec 005 · Medios y promoción"
Cohesion: 0.20
Nodes (10): 1. Problema y objetivo, 4. Fuera de alcance, 6. Diseño, 7. Complejidad justificada, 9. UX, Fuentes (consultadas el 2026-12-05), Mapa de código, Prerrequisitos y decisiones del Board (aprobadas el 2026-12-05 · `gate_a83aaa1018d1`) (+2 more)

### Community 80 - "[codigo]/page.tsx"
Cohesion: 0.15
Nodes (19): 5. Inventario de reutilización, ProgramError(), ProgramNotFound(), NotFoundStatus(), UnavailableProgramPage(), BenefitIcon(), HeroBenefits(), HomeIcon() (+11 more)

### Community 82 - "dependencies"
Cohesion: 0.22
Nodes (9): dependencies, @aws-sdk/s3-request-presigner@3.1185.0, drizzle-orm@0.45.4, next@16.4.6, pg@8.23.1, react@19.3.0, react-dom@19.3.0, @aws-sdk/s3-request-presigner (+1 more)

### Community 83 - "optimize.ts"
Cohesion: 0.24
Nodes (5): sharp@0.35.6, sharp, OptimizedImage, optimizeImage(), MediaFolder

### Community 84 - "safeHttpsUrl"
Cohesion: 0.15
Nodes (23): Tests, ProgramActionBar(), ProgramActionBarProps, countLabel(), Departure, DepartureRow(), DeparturesCalendar(), fullDate (+15 more)

### Community 86 - "batch.test.ts"
Cohesion: 0.15
Nodes (12): QUICK_ADD_REASON, all(), COMMON, Created, pg(), Preview, quotaLog(), ROLES (+4 more)

### Community 87 - "salidas/actions.ts"
Cohesion: 0.27
Nodes (20): Cambios, 8. API (esbozo · Server Actions, nada público nuevo), BatchDialog(), reload(), submit(), CascadeCounts(), admitted(), allowed() (+12 more)

### Community 88 - "retire-departures.ts"
Cohesion: 0.17
Nodes (11): ADR-0004, Entity, errorCode(), LOCK_KEY, main(), retire(), ADR-0005, Tx (+3 more)

### Community 89 - "ADR-006 · Dependencias para optimización y subida de medios"
Cohesion: 0.29
Nodes (6): ADR-006 · Dependencias para optimización y subida de medios, Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-05), Impacto por agente, Motivo y trade-offs

### Community 90 - "DetailFocus"
Cohesion: 0.53
Nodes (3): DetailFocus(), heading(), mount()

### Community 91 - "export.test.ts"
Cohesion: 0.29
Nodes (3): clock, HomeFields, rows

### Community 92 - "ADR-003 · Sesiones y hash de contraseñas del CMS"
Cohesion: 0.33
Nodes (5): ADR-003 · Sesiones y hash de contraseñas del CMS, Cómo revertir, Fuentes (consultadas el 2026-11-28), Impacto por agente, Motivo y trade-offs

### Community 94 - "formatMtpe"
Cohesion: 0.12
Nodes (24): QuickAdd(), searchProgramsAction(), Block9(), Program, price, ProgramList(), ProgramsPage(), ProgramsView() (+16 more)

### Community 95 - "board.test.ts"
Cohesion: 0.12
Nodes (13): TABS, conn(), EXPECTED, FIXTURE, ids, NOW, program, db() (+5 more)

### Community 96 - "devDependencies"
Cohesion: 0.14
Nodes (14): devDependencies, knip@^6, tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3, @types/node@^24, @types/react@^19, typescript@^5, vitest@^5 (+6 more)

### Community 98 - "assets.ts"
Cohesion: 0.16
Nodes (19): VisualResource(), VisualResourceProps, EmbedProvider, embedProvider(), providers, VisualResource, Asset, createExternalVideo() (+11 more)

### Community 99 - "validateSessionToken"
Cohesion: 0.18
Nodes (15): can(), cappedBody(), fail(), field(), POST(), as(), cookie, post() (+7 more)

### Community 100 - "package.json"
Cohesion: 0.20
Nodes (9): jscpd@^5, @types/react-dom@^19, engines, node, name, private, version, jscpd (+1 more)

### Community 101 - "clone.test.ts"
Cohesion: 0.29
Nodes (6): ids, pg(), REVIEWED_AT, sessionOf, snapshot(), staff

### Community 102 - "react-dom"
Cohesion: 0.13
Nodes (12): react-dom, button(), Control, button(), ButtonProps, Departure, excluded, february (+4 more)

### Community 104 - "Spec 009 · CMS: gestión de programas"
Cohesion: 0.14
Nodes (13): 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 9. UX, Fuentes (consultadas el 2026-12-02) (+5 more)

### Community 105 - "disponibles/[codigo]/route.test.ts"
Cohesion: 0.38
Nodes (4): HEAD(), probe(), head(), snapshot

### Community 106 - "API · Spec 009 · CMS: gestión de programas"
Cohesion: 0.15
Nodes (12): API · Spec 009 · CMS: gestión de programas, Entrada, Errores, Lecturas de servidor (RSC), Respuesta correcta, Server action: `assignPromotionAction(targets, promotionId)`, Server action: `previewDeleteDeparturesAction(targets)`, Server action `searchProgramsAction(query: string): Promise<ProgramSearchResult[]>` (+4 more)

### Community 107 - "blog.ts"
Cohesion: 0.20
Nodes (18): download(), getMegaBlogStatus(), latestRun(), LOCK_KEY, mediaEnv(), pinnedGet(), publicAddress(), readLimited() (+10 more)

### Community 108 - "backup-media.sh"
Cohesion: 0.62
Nodes (6): bucket_url(), fail(), LC_ALL, list_source_keys(), request(), backup-media.sh script

### Community 113 - "automatizaciones/page.test.tsx"
Cohesion: 0.24
Nodes (9): AutomationsPage(), departure, earlierQuota, earlierRetirement, html(), Log, newestQuota, newestRetirement (+1 more)

### Community 114 - "promotions.ts"
Cohesion: 0.08
Nodes (41): ADR-0005, Contrato de `upsertPromotion(id, data, version?)` (`parsePromotionInput` + ADR-005), remove(), removeCatalogItem(), administrador(), confirmDelete(), previewDelete(), load() (+33 more)

### Community 115 - "programs.test.ts"
Cohesion: 0.29
Nodes (6): allPrograms(), created(), db(), ids, PERU, session

### Community 116 - "UX · Medios y promoción"
Cohesion: 0.22
Nodes (9): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Decisiones del Board aprobadas (2026-12-05, `gate_a83aaa1018d1`) (+1 more)

### Community 117 - "public-detail.ts"
Cohesion: 0.07
Nodes (55): 3. No debe cambiar, 10. Tareas, 1. Problema y objetivo, 2. Requisitos, 3. No debe cambiar, 6. Diseño, 7. Complejidad justificada, 8. Contrato de ruta (sin endpoint JSON nuevo) (+47 more)

### Community 118 - "assets.test.ts"
Cohesion: 0.25
Nodes (6): confirmVideo(), count(), MP4_OK, S3, video(), whoami

### Community 120 - "schema.test.ts"
Cohesion: 0.08
Nodes (15): AUDIT_COLUMNS, CATALOG_COLUMNS, ColumnRow, EXTERNAL_VIDEO, insertUser(), INVALID_PHC_HASHES, ownSchema(), PROMOTION (+7 more)

### Community 121 - "visualResource"
Cohesion: 0.24
Nodes (11): 10. Tareas, 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 7. Complejidad justificada, 8. Contrato de componente (sin endpoints nuevos), 9. UX (+3 more)

### Community 122 - "Spec 013 · Rediseño de la home pública y adaptación del CMS"
Cohesion: 0.06
Nodes (28): 1. Objetivo y flujo, 1. Objetivo y flujo, 2. Componentes y tokens, 2. Componentes y tokens, 3. Responsive, 3. Responsive, 4. Estados y casos extremos, 4. Estados y casos extremos (+20 more)

### Community 123 - "confirmDeleteDepartures"
Cohesion: 0.22
Nodes (10): Ejemplo, Entrada, Errores, Respuesta correcta, Server action: `deleteDeparturesAction(targets, confirmation)`, batchCascade(), batchKey(), confirmDeleteDepartures() (+2 more)

### Community 125 - "UX · Detalle del programa"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, UX · Detalle del programa

### Community 126 - "Parte 2 · Ruta pública del detalle"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Parte 2 · Ruta pública del detalle

### Community 152 - "overrides"
Cohesion: 0.67
Nodes (3): esbuild, overrides, @esbuild-kit/core-utils

## Knowledge Gaps
- **23 isolated node(s):** `ADR-0003`, `LC_ALL`, `ADR-0005`, `ADR-0003`, `ADR-0005` (+18 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 941 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **13 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `getDb()` connect `getDb` to `blocks.ts`, `banners.ts`, `program-media.ts`, `catalogs.ts`, `delete.test.ts`, `delete.ts`, `public-catalog.ts`, `loadPublishedCatalogSnapshot`, `programs.ts`, `session.ts`, `batch.ts`, `content/rules.ts`, `board.ts`, `login/actions.ts`, `[id]/page.tsx`, `board.ts`, `storage.ts`, `Server action: `createDeparturesAction(mtpeCode, dates, data, publish)``, `promotions.test.ts`, `blog.test.ts`, `medios/actions.ts`, `departures.ts`, `batch.test.ts`, `salidas/actions.ts`, `retire-departures.ts`, `formatMtpe`, `board.test.ts`, `sync-mega-blog.ts`, `assets.ts`, `validateSessionToken`, `clone.test.ts`, `blog.ts`, `promotions.ts`, `programs.test.ts`, `public-detail.ts`, `assets.test.ts`, `schema.test.ts`, `confirmDeleteDepartures`?**
  _High betweenness centrality (0.129) - this node is a cross-community bridge._
- **What connects `ADR-0003`, `LC_ALL`, `ADR-0005` to the rest of the system?**
  _23 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `getDb` be split into smaller, more focused modules?**
  _Cohesion score 0.10752688172043011 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `vitest` to `getDb`, `2. Requisitos`, `next`, `blocks.ts`, `banners.ts`, `home-hero-banner.tsx`, `catalogs.ts`, `schema.ts`, `delete.test.ts`, `programas/actions.ts`, `public-catalog.ts`, `public-catalog-params.ts`, `session.ts`, `session.ts`, `content/rules.ts`, `shell.test.tsx`, `banners/page.test.tsx`, `validate.ts`, `block-4.tsx`, `board.ts`, `login/actions.ts`, `[id]/page.tsx`, `board.ts`, `storage.ts`, `blocks-4-6.test.tsx`, `promotions.test.ts`, `home-demo.ts`, `5. Inventario de reutilización`, `blog.test.ts`, `[codigo]/page.tsx`, `optimize.ts`, `safeHttpsUrl`, `batch.test.ts`, `DetailFocus`, `export.test.ts`, `formatMtpe`, `board.test.ts`, `devDependencies`, `assets.ts`, `validateSessionToken`, `package.json`, `clone.test.ts`, `react-dom`, `disponibles/[codigo]/route.test.ts`, `automatizaciones/page.test.tsx`, `promotions.ts`, `programs.test.ts`, `public-detail.ts`, `assets.test.ts`, `schema.test.ts`?**
  _High betweenness centrality (0.100) - this node is a cross-community bridge._
- **Should `Megatravel web` be split into smaller, more focused modules?**
  _Cohesion score 0.04878048780487805 - nodes in this community are weakly interconnected._
- **Why does `react` connect `shell.test.tsx` to `next`, `home-hero-banner.tsx`, `catalogs.ts`, `programas/actions.ts`, `public-catalog-params.ts`, `session.ts`, `_editor/editor.tsx`, `banners/page.test.tsx`, `block-4.tsx`, `board.ts`, `[id]/page.tsx`, `board.ts`, `blocks-4-6.test.tsx`, `next`, `home-demo.ts`, `5. Inventario de reutilización`, `[codigo]/page.tsx`, `dependencies`, `safeHttpsUrl`, `salidas/actions.ts`, `DetailFocus`, `formatMtpe`, `assets.ts`, `package.json`, `react-dom`, `app/layout.tsx`, `promotions.ts`, `public-detail.ts`?**
  _High betweenness centrality (0.063) - this node is a cross-community bridge._
- **Should `Funcionales` be split into smaller, more focused modules?**
  _Cohesion score 0.08695652173913043 - nodes in this community are weakly interconnected._