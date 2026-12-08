# Graph Report - s013-t7  (2026-12-07)

## Corpus Check
- 260 files · ~266,038 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: (none) 7, .toml 1, .example 1)

## Summary
- 2122 nodes · 5571 edges · 136 communities (124 shown, 12 thin omitted)
- Extraction: 88% EXTRACTED · 12% INFERRED · 0% AMBIGUOUS · INFERRED: 675 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `bbc49c21`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- _common.py
- react-dom
- Constitución
- Brief
- Megatravel web
- 00 · Proyecto
- Spec 001 · Fundaciones
- Arquitectura
- ADR-002 · Herramientas de desarrollo, CI y sensores
- Funcionales
- 6. Diseño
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
- catalogs.ts
- admin/page.test.tsx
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
- next
- app/page.tsx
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
- validateSessionToken
- Spec 005 · Medios y promoción
- blog-html.ts
- storage.ts
- block-5.tsx
- block-6.tsx
- admin-create.ts
- promotions.test.ts
- formatMtpe
- safeHttpsUrl
- getPublicActiveBanners
- blocks-4-6.test.tsx
- ADR-006 · Dependencias para optimización y subida de medios
- verifySession
- banners/actions.ts
- serializeProgram
- public-detail.ts
- [codigo]/page.tsx
- Parte 2 · Catálogo público
- dependencies
- session.ts
- loadPublishedCatalogSnapshot
- departures.test.ts
- batch.test.ts
- ProgramJson
- retire-departures.ts
- taxonomy.ts
- media/rules.ts
- UX · Detalle del programa
- Permisos
- salidas/actions.ts
- formatMtpe
- Parte 2 · Ruta pública del detalle
- package.json
- blog.test.ts
- assets.ts
- requireRole
- public-catalog.ts
- getDb
- _catalogos/editor.tsx
- Server action: `createDeparturesAction(mtpeCode, dates, data, publish)`
- Spec 009 · CMS: gestión de programas
- program-media.ts
- confirmVideoUpload
- blog.ts
- backup-media.sh
- programId
- 6. Diseño
- drizzle-kit
- optimize.ts
- CatalogEditor
- catalogos.test.tsx
- UX · Medios y promoción
- departures-calendar.test.tsx
- public-detail.test.ts
- programs.test.ts
- Spec 013 · Rediseño de la home pública y adaptación del CMS
- schema.test.ts
- catalogs.test.ts
- assets.test.ts
- completeness.ts
- block-4.tsx
- clone.test.ts
- UX · Rediseño de la home pública (`/`) y adaptación del CMS
- ADR-003 · Sesiones y hash de contraseñas del CMS
- Parte 2 · Página pública de listado, buscador y filtros
- export.test.ts
- embed.ts
- mega-blog-section.tsx
- ContentBlock
- overrides

## God Nodes (most connected - your core abstractions)
1. `getDb()` - 129 edges
2. `vitest` - 73 edges
3. `react` - 65 edges
4. `next` - 59 edges
5. `drizzle-orm` - 52 edges
6. `redactDbErrors()` - 48 edges
7. `ProgramJson` - 44 edges
8. `invalidateOnSuccess()` - 42 edges
9. `requireRole()` - 39 edges
10. `safeHttpsUrl()` - 38 edges

## Surprising Connections (you probably didn't know these)
- `5. Interacciones y validaciones` --references--> `Tab`  [INFERRED]
  docs/specs/013-web-home-rediseno/ux.md → src/lib/content/board.ts
- `3. No debe cambiar` --references--> `ProgramJson`  [INFERRED]
  docs/specs/009-cms-gestion-programas/spec.md → src/lib/content/export.ts
- `Módulos` --references--> `formatMtpe()`  [INFERRED]
  docs/specs/003-web-listado-programas/spec.md → src/lib/content/mtpe.ts
- `Contrato de datos` --references--> `ProgramDetail()`  [INFERRED]
  docs/specs/004-web-detalle-programa/spec.md → src/components/programs/program-detail.tsx
- `7. Complejidad justificada` --references--> `visualResource()`  [INFERRED]
  docs/specs/004-web-detalle-programa/spec.md → src/lib/content/embed.ts

## Import Cycles
- 2-file cycle: `src/db/schema/catalog.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts`
- 3-file cycle: `src/db/schema.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts -> src/db/schema.ts`

## Communities (136 total, 12 thin omitted)

### Community 0 - "_common.py"
Cohesion: 0.16
Nodes (5): block(), load_config(), normalize(), ok(), read_event()

### Community 1 - "react-dom"
Cohesion: 0.11
Nodes (14): 10. Tareas, react-dom, ProgramActionBar(), ProgramActionBarProps, button(), Control, departure, program (+6 more)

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

### Community 10 - "6. Diseño"
Cohesion: 0.29
Nodes (7): 6. Diseño, Contrato de datos, Mapa de código, Módulos, Permisos, Prerrequisitos (decisiones del Board aprobadas el 2026-12-05 · `task_059881548a11`, `gate_b1930816f89a`), Tests

### Community 13 - "ADR-001 · Stack del proyecto"
Cohesion: 0.33
Nodes (5): ADR-001 · Stack del proyecto, Alternativas descartadas, Consecuencias, Contexto, Decisión

### Community 14 - "eslint"
Cohesion: 0.40
Nodes (4): eslint@^9, eslint-config-next@16.4.6, eslint, eslint-config-next

### Community 20 - "blocks.ts"
Cohesion: 0.07
Nodes (25): BAD, Block, blockAction(), BLOCKS, bridge(), CONFLICT, Field, id() (+17 more)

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
Nodes (16): contentState, itineraryDays, listItemKind, money(), optionalTours, pricedLines(), programHotels, programRates (+8 more)

### Community 25 - "home-hero-banner.tsx"
Cohesion: 0.18
Nodes (16): 10. Tareas, 10. Tareas, Gotchas, HomeHeroBanner(), PromoCard(), PromoBannerStrip(), StripBanner, PopupBanner (+8 more)

### Community 26 - "Estado del proyecto"
Cohesion: 0.40
Nodes (4): Estado del proyecto, Producción, Siguiente paso, Specs

### Community 27 - "retire-departures.test.ts"
Cohesion: 0.12
Nodes (13): adminCreate(), { db, url }, { db, url }, departure(), fixedClock, NODE_OPTIONS, NOW, retireDepartures() (+5 more)

### Community 28 - "backup.sh"
Cohesion: 0.50
Nodes (3): BACKUP_ARCHIVE, PGCONNECT_TIMEOUT, backup.sh script

### Community 30 - "departures.ts"
Cohesion: 0.09
Nodes (20): BAD, CONFLICT, countOrNull(), createDeparture(), DepartureInput, Editable, isCount(), isoDate() (+12 more)

### Community 31 - "catalogs.ts"
Cohesion: 0.10
Nodes (18): Lecturas de servidor (RSC), submit(), BaseItem, CatalogInput, CatalogRow, code(), color(), COLUMNS (+10 more)

### Community 32 - "admin/page.test.tsx"
Cohesion: 0.18
Nodes (11): component(), confirmation, counts, editor(), elements(), Event, html(), page() (+3 more)

### Community 33 - "delete.test.ts"
Cohesion: 0.18
Nodes (9): NEW_LEAVES, PROGRAM_CASCADE, [program, departure, country, promotion], q(), ROLE_X_LEAF, sizes(), team, ADR-0005 (+1 more)

### Community 34 - "programas/actions.ts"
Cohesion: 0.21
Nodes (30): 10. Tareas, 3. Server Actions CMS · Programas (`src/app/admin/programas/actions.ts`), Campos añadidos a `createProgram` y `updateProgram` (`parseProgramInput`), InlineEdit(), cancel(), close(), submit(), validate() (+22 more)

### Community 35 - "delete.ts"
Cohesion: 0.14
Nodes (23): Eliminación segura en dos pasos (`src/app/admin/programas/actions.ts`, `src/lib/content/delete.ts`, 002 R8 / RF-58), batchCascade(), batchKey(), Cascade, cascade(), confirmDelete(), confirmDeleteDepartures(), CONFLICT (+15 more)

### Community 36 - "public-catalog.ts"
Cohesion: 0.11
Nodes (17): GET(), get(), ProgramSearchResult, NOW, Departure, ListKind, Priced, Program (+9 more)

### Community 37 - "[id]/page.tsx"
Cohesion: 0.23
Nodes (12): QuickAdd(), date, Departures(), formatDate(), price, states, EditorPage(), ProgramEditor() (+4 more)

### Community 38 - "getProgramMedia"
Cohesion: 0.16
Nodes (18): Roadmap, Ruta corta, Specs, 11.1 Problema y alcance, 11.2 Diseño por pieza, 11.4 Requisitos y criterios UX del anexo, 11.5 Tareas, presupuesto M y orden de ejecución, 11.6 Riesgos y gotchas (+10 more)

### Community 39 - "public-catalog.ts"
Cohesion: 0.08
Nodes (29): 2. Contrato de URL y cargador de catálogo (`src/lib/content/public-catalog*.ts`), Parámetros de URL en `/` (`parseCatalogParams` / `buildCatalogHref`), Tipo `CatalogFacetOptions`, `CatalogPageResult` y `ProgramCardProps`, durations, sorts, facets, raw, render() (+21 more)

### Community 40 - "programs.ts"
Cohesion: 0.05
Nodes (38): ADR-0005, 4. Permisos y Server Actions CMS · Promociones (`src/lib/content/permissions.ts`, `src/lib/content/promotions.ts`, `src/app/admin/promociones/actions.ts`), Contrato de `upsertPromotion(id, data, version?)` (`parsePromotionInput` + ADR-005), CHILD_META, ChildTable, CLONE_PARTS, cloneProgram(), DEPARTURE_META (+30 more)

### Community 41 - "Spec 002 · Modelo de contenido y API"
Cohesion: 0.12
Nodes (15): 10. Tareas, 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 8. API (esbozo) (+7 more)

### Community 42 - "ADR-005 · Concurrencia optimista en el contenido del CMS"
Cohesion: 0.29
Nodes (6): ADR-005 · Concurrencia optimista en el contenido del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 43 - "blocks-7-9.test.tsx"
Cohesion: 0.17
Nodes (14): Control, edit(), elements(), general, related, tours, Editor(), errors (+6 more)

### Community 44 - "Endpoint: `GET /api/programas/[codigo]`"
Cohesion: 0.29
Nodes (6): API · Spec 002 · Programa publicado, Cambios, Ejemplo, Endpoint: `GET /api/programas/[codigo]`, Entrada, Errores

### Community 45 - "next"
Cohesion: 0.20
Nodes (5): nextConfig, r2PublicBaseUrl, next, inter, metadata

### Community 46 - "app/page.tsx"
Cohesion: 0.12
Nodes (30): 2. Requisitos, 6. Diseño, Contrato de datos y parámetros de URL, Mapa de código, Módulos, Permisos, Prerrequisitos y decisiones abiertas para el Board, Refresco de contenido publicado (RNF-07) y rendimiento (RNF-08) (+22 more)

### Community 47 - "batch.ts"
Cohesion: 0.21
Nodes (15): bump(), CONFLICT, createDeparturesByCode(), lock(), parseQuickDepartures(), QUICK_ADD_REASON, quickAdd(), retireDepartures() (+7 more)

### Community 48 - "UX · Gestión de programas y salidas"
Cohesion: 0.14
Nodes (13): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Editor (08–16, T16–T18) (+5 more)

### Community 49 - "content/rules.ts"
Cohesion: 0.15
Nodes (18): 2. Requisitos, clock(), now(), now(), now(), Clock, DepartureRuleInput, ProgramRuleInput (+10 more)

### Community 50 - "API · Spec 009 · CMS: gestión de programas"
Cohesion: 0.13
Nodes (14): API · Spec 009 · CMS: gestión de programas, Ejemplo, Entrada, Entrada, Errores, Errores, Respuesta correcta, Respuesta correcta (+6 more)

### Community 51 - "_editor/editor.tsx"
Cohesion: 0.11
Nodes (21): Content, DraftGroup, Drafts, GeneralGroup, Group, groups, positions, ProgramField (+13 more)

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
Nodes (19): ascii(), BLOCKED_V4, ebmlDocType(), ftypBrand(), GLOBAL_V6, ImageMime, ipv6Groups(), isMp4() (+11 more)

### Community 57 - "schema.ts"
Cohesion: 0.12
Nodes (12): drizzle-orm, created(), db(), FLASH, staff, whoami, sessions, ADR-0003 (+4 more)

### Community 58 - "board.ts"
Cohesion: 0.10
Nodes (27): BoardControls(), BoardRetry(), BoardTabs(), labels, monthLabel, tabs, DepartureList(), AdminPage() (+19 more)

### Community 59 - "package.json"
Cohesion: 0.14
Nodes (14): devDependencies, knip@^6, tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3, @types/react@^19, @types/react-dom@^19, typescript@^5, vitest@^5 (+6 more)

### Community 60 - "media.ts"
Cohesion: 0.11
Nodes (18): banners, bannerSlides, bannerSlot, blogPosts, blogSyncRuns, contentState, mediaAssetId(), mediaFolder (+10 more)

### Community 61 - "automatizaciones/page.test.tsx"
Cohesion: 0.16
Nodes (15): AutomationHistory(), AutomationsPage(), date, headings, instant, departure, earlierQuota, earlierRetirement (+7 more)

### Community 62 - "validateSessionToken"
Cohesion: 0.08
Nodes (25): AdminLayout(), metadata, SessionShell(), login(), errorMessages, LoginForm(), instant, LoginPage() (+17 more)

### Community 63 - "Spec 005 · Medios y promoción"
Cohesion: 0.33
Nodes (6): 1. Problema y objetivo, 4. Fuera de alcance, 7. Complejidad justificada, 9. UX, Fuentes (consultadas el 2026-12-05), Spec 005 · Medios y promoción

### Community 64 - "blog-html.ts"
Cohesion: 0.14
Nodes (23): ADR-0006, clean(), decodeEntities(), divContent(), Draft, elementText(), extractMegaBlogPosts(), finish() (+15 more)

### Community 65 - "storage.ts"
Cohesion: 0.18
Nodes (17): Módulos, @aws-sdk/client-s3, removeR2Object(), assertKey(), boundedR2(), connection(), createVideoUploadUrl(), deleteMediaObject() (+9 more)

### Community 66 - "block-5.tsx"
Cohesion: 0.32
Nodes (9): Block5(), moveDay(), PasteDialog(), validDay(), InvalidLine, lines(), parseTable(), PastedDay (+1 more)

### Community 67 - "block-6.tsx"
Cohesion: 0.19
Nodes (12): PasteRows, Block6(), Hotel, hotelFields, Price, priceAmount(), priceFields, PricesData (+4 more)

### Community 68 - "admin-create.ts"
Cohesion: 0.14
Nodes (19): 6. Diseño, AdminCreateError, causeCode(), Code, createAdmin(), LOCK_KEY, main(), authenticate() (+11 more)

### Community 69 - "promotions.test.ts"
Cohesion: 0.20
Nodes (8): listPromotions(), conn(), lookup, people, promotion(), SUMMER, trip(), trips

### Community 70 - "formatMtpe"
Cohesion: 0.15
Nodes (21): DuplicateDeparture(), Program, control, errors, Field, modal, reasons, secondary (+13 more)

### Community 72 - "safeHttpsUrl"
Cohesion: 0.12
Nodes (38): 10. Tareas, Tests, 2. Requisitos, 5. Inventario de reutilización, 2. Requisitos, 3. No debe cambiar, 5. Inventario de reutilización, countLabel() (+30 more)

### Community 73 - "getPublicActiveBanners"
Cohesion: 0.16
Nodes (25): API · Spec 005 · Medios, banners y Mega Blog, Cambios, Eliminación en dos pasos · `src/lib/content/delete.ts`, Endpoint: `POST /api/admin/medios/imagen`, Entrada (`multipart/form-data`), Errores, Lecturas para Server Components (sin endpoint HTTP público adicional), Respuesta correcta (`201`) (+17 more)

### Community 74 - "blocks-4-6.test.tsx"
Cohesion: 0.22
Nodes (7): reviewItinerary(), editorForm(), FormProps, hotels, itinerary, rates, refresh

### Community 75 - "ADR-006 · Dependencias para optimización y subida de medios"
Cohesion: 0.29
Nodes (6): ADR-006 · Dependencias para optimización y subida de medios, Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-05), Impacto por agente, Motivo y trade-offs

### Community 76 - "verifySession"
Cohesion: 0.12
Nodes (19): API · Spec 001b · Sesiones, login y logout del CMS, Cambios, DAL (solo servidor): `src/lib/auth/dal.ts`, Errores y mensajes exactos, Server Action: `login(prevState, formData)`, Server Action: `logout()`, 10. Tareas, 1. Problema y objetivo (+11 more)

### Community 77 - "banners/actions.ts"
Cohesion: 0.25
Nodes (18): Server Actions · `src/app/admin/banners/actions.ts`, 8. API (esbozo; detalle en `api.md`), Campos añadidos / actualizados en `createBannerAction` y `updateBannerAction`, 8. API y contratos (esbozo; detalle en `api.md`), actor(), createBannerAction(), FORBIDDEN, reorderBannersAction() (+10 more)

### Community 78 - "serializeProgram"
Cohesion: 0.27
Nodes (18): Respuesta correcta (`200`), 2. Requisitos, Módulos, 10. Tareas, 5. Inventario de reutilización, Contrato de datos, Módulos (servidor, `src/lib/content`, solo servidor salvo `paste.ts` y `completeness`), listPrograms() (+10 more)

### Community 79 - "public-detail.ts"
Cohesion: 0.24
Nodes (17): 2. Requisitos, Prerrequisitos y decisiones abiertas para el Board, 2. Catálogo y cards relacionadas (`getProgramCardImages`), programTag(), CatalogEntry, email(), getAgencyConfig(), getProgramDetailRecord() (+9 more)

### Community 80 - "[codigo]/page.tsx"
Cohesion: 0.11
Nodes (27): react, vitest, DetailFocus(), heading(), mount(), ProgramError(), ProgramNotFound(), metadata (+19 more)

### Community 81 - "Parte 2 · Catálogo público"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Parte 2 · Catálogo público

### Community 82 - "dependencies"
Cohesion: 0.20
Nodes (10): dependencies, @aws-sdk/client-s3@3.1185.0, @aws-sdk/s3-request-presigner@3.1185.0, drizzle-orm@0.45.4, next@16.4.6, pg@8.23.1, react@19.3.0, react-dom@19.3.0 (+2 more)

### Community 83 - "session.ts"
Cohesion: 0.13
Nodes (24): can(), cappedBody(), fail(), field(), POST(), as(), cookie, post() (+16 more)

### Community 84 - "loadPublishedCatalogSnapshot"
Cohesion: 0.18
Nodes (18): 10. Tareas, 1. Problema y objetivo, 4. Fuera de alcance y dependencias, 6. Diseño, 7. Complejidad justificada, 8. Contrato de ruta (sin endpoint JSON nuevo), 9. UX, Contrato de datos (+10 more)

### Community 85 - "departures.test.ts"
Cohesion: 0.28
Nodes (6): db(), history(), MARCH, rows(), users_, validate

### Community 86 - "batch.test.ts"
Cohesion: 0.16
Nodes (11): all(), COMMON, Created, pg(), Preview, quotaLog(), ROLES, session (+3 more)

### Community 87 - "ProgramJson"
Cohesion: 0.10
Nodes (30): 1. Problema y objetivo, 2. Requisitos, 3. No debe cambiar, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada (+22 more)

### Community 88 - "retire-departures.ts"
Cohesion: 0.15
Nodes (12): ADR-0004, Entity, errorCode(), LOCK_KEY, main(), retire(), ADR-0005, Tx (+4 more)

### Community 89 - "taxonomy.ts"
Cohesion: 0.15
Nodes (14): airlines, categories, countries, cruiseLines, hexColor(), hotelCategories, origins, programAirlines (+6 more)

### Community 90 - "media/rules.ts"
Cohesion: 0.23
Nodes (11): BannerRuleInput, BannerSlot, byPosition(), FOLDER_PROFILES, isBannerActive(), isCountdownActive(), isMediaFolder(), MEDIA_FOLDERS (+3 more)

### Community 91 - "UX · Detalle del programa"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, UX · Detalle del programa

### Community 92 - "Permisos"
Cohesion: 0.34
Nodes (13): Server Actions · `src/app/admin/medios/actions.ts`, Almacenamiento R2, optimización y seguridad, Permisos, allowed(), can(), confirmVideoUploadAction(), createExternalVideoAction(), folderActor() (+5 more)

### Community 93 - "salidas/actions.ts"
Cohesion: 0.25
Nodes (20): Cambios, 8. API (esbozo · Server Actions, nada público nuevo), BatchDialog(), reload(), submit(), admitted(), allowed(), assignPromotionAction() (+12 more)

### Community 94 - "formatMtpe"
Cohesion: 0.10
Nodes (31): 5. Inventario de reutilización, searchProgramsAction(), price, ProgramList(), ProgramsPage(), ProgramsView(), Props, states (+23 more)

### Community 95 - "Parte 2 · Ruta pública del detalle"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Parte 2 · Ruta pública del detalle

### Community 96 - "package.json"
Cohesion: 0.20
Nodes (9): jscpd@^5, @types/node@^24, engines, node, name, private, version, jscpd (+1 more)

### Community 97 - "blog.test.ts"
Cohesion: 0.14
Nodes (9): register(), auto, db(), fetchMock, fixture, requestMock, Route, rows() (+1 more)

### Community 98 - "assets.ts"
Cohesion: 0.18
Nodes (19): Asset, createExternalVideo(), Db, insert(), isFolder(), listMediaAssets(), mediaEnv(), Meta (+11 more)

### Community 99 - "requireRole"
Cohesion: 0.23
Nodes (13): allowed(), FORBIDDEN, upsertCatalogItemAction(), assignPromotion(), FORBIDDEN, ADR-0005, userIdOrNull(), ForbiddenError (+5 more)

### Community 100 - "public-catalog.ts"
Cohesion: 0.22
Nodes (15): anyOf(), compareKeys(), DEPARTURE_COLUMNS, facetsOf(), filterCatalogSnapshot(), fold(), inDuration(), matchesFilters() (+7 more)

### Community 101 - "getDb"
Cohesion: 0.13
Nodes (15): errorCode(), attempt(), failedAttempts(), form(), jar, LOGIN_FAILED, revokeAllSessionsAsAdmin(), sessionCount() (+7 more)

### Community 102 - "_catalogos/editor.tsx"
Cohesion: 0.15
Nodes (13): CatalogAlert(), CatalogError, CatalogFields(), errors, Item, Operation, RemovalResult, removeCatalogItem() (+5 more)

### Community 103 - "Server action: `createDeparturesAction(mtpeCode, dates, data, publish)`"
Cohesion: 0.18
Nodes (11): Ejemplo, Ejemplo, Entrada, Entrada, Errores, Errores, Respuesta correcta, Respuesta correcta (+3 more)

### Community 104 - "Spec 009 · CMS: gestión de programas"
Cohesion: 0.15
Nodes (12): 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 6. Diseño, 7. Complejidad justificada, 9. UX, Fuentes (consultadas el 2026-12-02), Mapa de código (+4 more)

### Community 105 - "program-media.ts"
Cohesion: 0.20
Nodes (10): mediaAssets, programMedia, programMediaSlot, CONFLICT, isSlot(), parseProgramMediaItems(), ProgramMediaItem, SINGLE (+2 more)

### Community 106 - "confirmVideoUpload"
Cohesion: 0.44
Nodes (10): 1. Prevención de reconfirmación: subida pendiente de un solo uso, 2. Cero conexiones ni bloqueos durante R2 y manejo de fallos/lentitud, 3. Presupuesto para implementación de Backend (sobre `675cc97`), 4. Pruebas que deben fallar hoy sobre `675cc97`, Borrado de medios y confirmación de vídeo, objectKey(), confirmVideoUpload(), isVideoMime() (+2 more)

### Community 107 - "blog.ts"
Cohesion: 0.20
Nodes (17): download(), getMegaBlogStatus(), latestRun(), LOCK_KEY, mediaEnv(), pinnedGet(), publicAddress(), readLimited() (+9 more)

### Community 108 - "backup-media.sh"
Cohesion: 0.62
Nodes (6): bucket_url(), fail(), LC_ALL, list_source_keys(), request(), backup-media.sh script

### Community 109 - "programId"
Cohesion: 0.29
Nodes (8): Ejemplo, Entrada, Errores, Respuesta correcta, Server action: `saveBlockAction(programId, version, block, rows)`, programId(), day(), departure()

### Community 110 - "6. Diseño"
Cohesion: 0.20
Nodes (10): 6. Diseño, Datos (migración `drizzle/0005_*`, aditiva), Mapa de código, Prerrequisitos y decisiones del Board (aprobadas el 2026-12-05 · `gate_a83aaa1018d1`), Tests, Datos (migración `drizzle/0003_*`, aditiva), Modelo de datos (`drizzle/0007_home_redesign.sql`, aditiva), audit() (+2 more)

### Community 112 - "optimize.ts"
Cohesion: 0.24
Nodes (5): sharp@0.35.6, sharp, OptimizedImage, optimizeImage(), MediaFolder

### Community 113 - "CatalogEditor"
Cohesion: 0.44
Nodes (10): CatalogEditor(), close(), fail(), open(), remove(), requestPreview(), submit(), CatalogEntries() (+2 more)

### Community 114 - "catalogos.test.tsx"
Cohesion: 0.33
Nodes (8): country, html(), page(), CatalogPage(), CatalogRows(), catalogs, instant, listCatalogItems()

### Community 115 - "UX · Medios y promoción"
Cohesion: 0.22
Nodes (9): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Decisiones del Board aprobadas (2026-12-05, `gate_a83aaa1018d1`) (+1 more)

### Community 116 - "departures-calendar.test.tsx"
Cohesion: 0.22
Nodes (8): button(), ButtonProps, Departure, excluded, february, january, Props, props

### Community 117 - "public-detail.test.ts"
Cohesion: 0.22
Nodes (3): conn(), ENV, NOW

### Community 118 - "programs.test.ts"
Cohesion: 0.25
Nodes (6): allPrograms(), created(), db(), ids, PERU, session

### Community 119 - "Spec 013 · Rediseño de la home pública y adaptación del CMS"
Cohesion: 0.17
Nodes (12): 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad y excepciones justificadas, 9. UX, Decisiones cerradas del Board (2026-12-07) (+4 more)

### Community 120 - "schema.test.ts"
Cohesion: 0.08
Nodes (17): { db, url }, dir, fixture, htmlFile, NODE_OPTIONS, preload, AUDIT_COLUMNS, CATALOG_COLUMNS (+9 more)

### Community 121 - "catalogs.test.ts"
Cohesion: 0.25
Nodes (7): CatalogKind, db(), lookup, NEW, sizes(), staff, TABLES

### Community 122 - "assets.test.ts"
Cohesion: 0.25
Nodes (6): confirmVideo(), count(), MP4_OK, S3, video(), whoami

### Community 123 - "completeness.ts"
Cohesion: 0.32
Nodes (6): programListItems, Completeness, CompletenessInput, ListKind, full, ContentState

### Community 124 - "block-4.tsx"
Cohesion: 0.15
Nodes (18): Block4(), groups, IncludesData, ListKind, Mode, modes, Preview(), ResourceEditor() (+10 more)

### Community 125 - "clone.test.ts"
Cohesion: 0.29
Nodes (6): ids, pg(), REVIEWED_AT, sessionOf, snapshot(), staff

### Community 126 - "UX · Rediseño de la home pública (`/`) y adaptación del CMS"
Cohesion: 0.22
Nodes (9): 1. Objetivo, flujo e inventario por sección, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Pantallas CMS incluidas en la 013 (D3(b)) (+1 more)

### Community 127 - "ADR-003 · Sesiones y hash de contraseñas del CMS"
Cohesion: 0.29
Nodes (6): ADR-003 · Sesiones y hash de contraseñas del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-11-28), Impacto por agente, Motivo y trade-offs

### Community 128 - "Parte 2 · Página pública de listado, buscador y filtros"
Cohesion: 0.29
Nodes (7): 1. Problema y objetivo, 4. Fuera de alcance y dependencias, 7. Complejidad justificada, 8. Contrato HTTP / URL (sin endpoint JSON nuevo), 9. UX, Fuentes (consultadas el 2026-12-05), Parte 2 · Página pública de listado, buscador y filtros

### Community 129 - "export.test.ts"
Cohesion: 0.29
Nodes (3): clock, HomeFields, rows

### Community 130 - "embed.ts"
Cohesion: 0.53
Nodes (4): EmbedProvider, embedProvider(), providers, VisualResource

### Community 132 - "mega-blog-section.tsx"
Cohesion: 0.50
Nodes (3): MegaBlogPost, MegaBlogSection(), posts

### Community 134 - "ContentBlock"
Cohesion: 0.50
Nodes (3): Block8(), Block9(), ContentBlock()

### Community 152 - "overrides"
Cohesion: 0.67
Nodes (3): esbuild, overrides, @esbuild-kit/core-utils

## Knowledge Gaps
- **23 isolated node(s):** `LC_ALL`, `ADR-0005`, `ADR-0005`, `ADR-0005`, `BACKUP_ARCHIVE` (+18 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 905 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **12 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `[codigo]/page.tsx` to `react-dom`, `embed.ts`, `export.test.ts`, `mega-blog-section.tsx`, `blocks.ts`, `banners.ts`, `home-hero-banner.tsx`, `retire-departures.test.ts`, `admin/page.test.tsx`, `delete.test.ts`, `public-catalog.ts`, `public-catalog.ts`, `blocks-7-9.test.tsx`, `next`, `app/page.tsx`, `content/rules.ts`, `parsePublicProgramCode`, `validate.ts`, `schema.ts`, `board.ts`, `package.json`, `automatizaciones/page.test.tsx`, `validateSessionToken`, `blog-html.ts`, `storage.ts`, `block-5.tsx`, `admin-create.ts`, `promotions.test.ts`, `safeHttpsUrl`, `blocks-4-6.test.tsx`, `banners/actions.ts`, `session.ts`, `departures.test.ts`, `batch.test.ts`, `media/rules.ts`, `formatMtpe`, `package.json`, `blog.test.ts`, `requireRole`, `getDb`, `optimize.ts`, `catalogos.test.tsx`, `departures-calendar.test.tsx`, `public-detail.test.ts`, `programs.test.ts`, `schema.test.ts`, `catalogs.test.ts`, `assets.test.ts`, `completeness.ts`, `clone.test.ts`?**
  _High betweenness centrality (0.099) - this node is a cross-community bridge._
- **What connects `LC_ALL`, `ADR-0005`, `ADR-0005` to the rest of the system?**
  _23 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `react-dom` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._
- **Why does `getDb()` connect `getDb` to `blocks.ts`, `banners.ts`, `departures.ts`, `catalogs.ts`, `delete.test.ts`, `delete.ts`, `public-catalog.ts`, `[id]/page.tsx`, `getProgramMedia`, `programs.ts`, `batch.ts`, `content/rules.ts`, `schema.ts`, `board.ts`, `automatizaciones/page.test.tsx`, `admin-create.ts`, `promotions.test.ts`, `getPublicActiveBanners`, `serializeProgram`, `public-detail.ts`, `session.ts`, `loadPublishedCatalogSnapshot`, `departures.test.ts`, `batch.test.ts`, `ProgramJson`, `retire-departures.ts`, `Permisos`, `salidas/actions.ts`, `formatMtpe`, `blog.test.ts`, `assets.ts`, `requireRole`, `public-catalog.ts`, `program-media.ts`, `confirmVideoUpload`, `blog.ts`, `catalogos.test.tsx`, `public-detail.test.ts`, `programs.test.ts`, `schema.test.ts`, `catalogs.test.ts`, `assets.test.ts`, `clone.test.ts`?**
  _High betweenness centrality (0.098) - this node is a cross-community bridge._
- **Should `Megatravel web` be split into smaller, more focused modules?**
  _Cohesion score 0.04878048780487805 - nodes in this community are weakly interconnected._
- **Why does `drizzle-orm` connect `schema.ts` to `blocks.ts`, `banners.ts`, `catalog.ts`, `retire-departures.test.ts`, `departures.ts`, `catalogs.ts`, `delete.test.ts`, `delete.ts`, `public-catalog.ts`, `programs.ts`, `batch.ts`, `board.ts`, `media.ts`, `admin-create.ts`, `promotions.test.ts`, `public-detail.ts`, `dependencies`, `session.ts`, `departures.test.ts`, `batch.test.ts`, `retire-departures.ts`, `taxonomy.ts`, `package.json`, `blog.test.ts`, `assets.ts`, `public-catalog.ts`, `getDb`, `program-media.ts`, `blog.ts`, `public-detail.test.ts`, `programs.test.ts`, `schema.test.ts`, `catalogs.test.ts`, `assets.test.ts`, `clone.test.ts`?**
  _High betweenness centrality (0.061) - this node is a cross-community bridge._
- **Should `Funcionales` be split into smaller, more focused modules?**
  _Cohesion score 0.08695652173913043 - nodes in this community are weakly interconnected._