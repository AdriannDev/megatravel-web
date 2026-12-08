# Graph Report - s013-fid5  (2026-12-08)

## Corpus Check
- 269 files · ~279,821 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: (none) 7, .toml 1, .example 1)

## Summary
- 2223 nodes · 5890 edges · 136 communities (122 shown, 14 thin omitted)
- Extraction: 88% EXTRACTED · 12% INFERRED · 0% AMBIGUOUS · INFERRED: 694 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `fed51281`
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
- getPublicActiveBanners
- Mapa de código
- CLAUDE.md
- ADR-001 · Stack del proyecto
- formatMtpe
- blocks.ts
- compilerOptions
- banners.ts
- ci.yml
- taxonomy.ts
- home-hero-banner.tsx
- Estado del proyecto
- banners.test.ts
- backup.sh
- diseno/README.md
- departures.tsx
- catalogs.ts
- schema.ts
- delete.test.ts
- programas/actions.ts
- delete.ts
- public-catalog.ts
- catalog.ts
- getProgramMedia
- public-catalog-params.ts
- programs.ts
- Spec 002 · Modelo de contenido y API
- ADR-005 · Concurrencia optimista en el contenido del CMS
- session.ts
- Endpoint: `GET /api/programas/[codigo]`
- proxy.ts
- UX · Rediseño de la home pública (`/`) y adaptación del CMS
- batch.ts
- UX · Gestión de programas y salidas
- content/rules.ts
- shell.test.tsx
- _editor/editor.tsx
- scripts
- banners/actions.test.ts
- ADR-004 · Proceso diario de retirada (cron en Railway)
- public-detail.ts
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
- app/page.test.tsx
- board.test.ts
- next
- home-demo.ts
- format.ts
- ProgramDetail
- blog.test.ts
- medios/actions.ts
- verifySession
- departures.ts
- Spec 005 · Medios y promoción
- banners-manager.tsx
- [codigo]/page.tsx
- app/page.tsx
- dependencies
- optimize.ts
- departures-calendar.tsx
- media/rules.ts
- batch.test.ts
- salidas/actions.ts
- retire-departures.ts
- ADR-006 · Dependencias para optimización y subida de medios
- [codigo]/page.tsx
- export.test.ts
- ADR-003 · Sesiones y hash de contraseñas del CMS
- blocks.test.ts
- formatMtpe
- board.test.ts
- devDependencies
- sync-mega-blog.ts
- assets.ts
- validateSessionToken
- package.json
- schema.ts
- visualResource
- verifySession
- Spec 009 · CMS: gestión de programas
- vitest
- API · Spec 009 · CMS: gestión de programas
- blog.ts
- backup-media.sh
- API · Spec 005 · Medios, banners y Mega Blog
- login/page.test.tsx
- drizzle-kit
- app/layout.tsx
- automatizaciones/page.test.tsx
- promotions.ts
- programs.test.ts
- UX · Medios y promoción
- loadPublishedCatalogSnapshot
- assets.test.ts
- UX · Card del programa
- schema.test.ts
- ProgramJson
- Spec 013 · Rediseño de la home pública y adaptación del CMS
- Server action: `previewDeleteDeparturesAction(targets)`
- Parte 2 · Catálogo público
- UX · Detalle del programa
- Parte 2 · Ruta pública del detalle
- react-dom
- [codigo]/not-found.tsx
- session.ts
- audit
- 11.2 Diseño por pieza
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
- `5. Interacciones y validaciones` --references--> `Tab`  [INFERRED]
  docs/specs/013-web-home-rediseno/ux.md → src/lib/content/board.ts
- `Mapa de código` --references--> `ProgramJson`  [INFERRED]
  docs/specs/003-web-listado-programas/spec.md → src/lib/content/export.ts
- `3. No debe cambiar` --references--> `ProgramJson`  [INFERRED]
  docs/specs/009-cms-gestion-programas/spec.md → src/lib/content/export.ts
- `1. Problema y objetivo` --references--> `getAgencyConfig()`  [INFERRED]
  docs/specs/013-web-home-rediseno/spec.md → src/lib/content/public-detail.ts
- `7. Criterios de aceptación UX` --references--> `getAgencyConfig()`  [INFERRED]
  docs/specs/013-web-home-rediseno/ux.md → src/lib/content/public-detail.ts

## Import Cycles
- 2-file cycle: `src/db/schema/catalog.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts`
- 3-file cycle: `src/db/schema.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts -> src/db/schema.ts`

## Communities (136 total, 14 thin omitted)

### Community 0 - "_common.py"
Cohesion: 0.16
Nodes (5): block(), load_config(), normalize(), ok(), read_event()

### Community 1 - "getDb"
Cohesion: 0.14
Nodes (19): drizzle-orm, AdminCreateError, causeCode(), Code, createAdmin(), LOCK_KEY, main(), attempt() (+11 more)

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

### Community 10 - "getPublicActiveBanners"
Cohesion: 0.19
Nodes (21): API · Spec 005 · Medios, banners y Mega Blog, Cambios, Eliminación en dos pasos · `src/lib/content/delete.ts`, Lecturas para Server Components (sin endpoint HTTP público adicional), Server Action · `src/app/admin/mega-blog/actions.ts`, 11.3 Caché (`"use cache"` y tags existentes), 1. Portada `/` (`src/app/page.tsx`), 2. Requisitos (+13 more)

### Community 13 - "ADR-001 · Stack del proyecto"
Cohesion: 0.33
Nodes (5): ADR-001 · Stack del proyecto, Alternativas descartadas, Consecuencias, Contexto, Decisión

### Community 14 - "formatMtpe"
Cohesion: 0.15
Nodes (18): Módulos, 5. Inventario de reutilización, CatalogIcon(), paths, CornerRibbon(), Departure, HomeProgramCard(), LastSeats() (+10 more)

### Community 20 - "blocks.ts"
Cohesion: 0.07
Nodes (34): Ejemplo, Entrada, Errores, Respuesta correcta, Server action: `saveBlockAction(programId, version, block, rows)`, CatalogEditor(), close(), fail() (+26 more)

### Community 21 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib (+11 more)

### Community 22 - "banners.ts"
Cohesion: 0.11
Nodes (24): BannerMedia, CONFLICT, instant(), isBannerSlot(), isBannerState(), isDate(), MediaRow, mobileAssets (+16 more)

### Community 23 - "ci.yml"
Cohesion: 0.07
Nodes (29): runs-on, services, steps, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, TEST_DATABASE_URL, jobs (+21 more)

### Community 24 - "taxonomy.ts"
Cohesion: 0.14
Nodes (15): programs, airlines, categories, countries, cruiseLines, hexColor(), hotelCategories, origins (+7 more)

### Community 25 - "home-hero-banner.tsx"
Cohesion: 0.17
Nodes (22): 10. Tareas, ArtworkBanner(), HeroSlide(), HomeHeroBanner(), PromoCard(), ratio(), PromoBannerStrip(), StripBanner (+14 more)

### Community 26 - "Estado del proyecto"
Cohesion: 0.40
Nodes (4): Estado del proyecto, Producción, Siguiente paso, Specs

### Community 27 - "banners.test.ts"
Cohesion: 0.15
Nodes (18): Transacción atómica y rollback (`createBanner` y `updateBanner`), bump(), createBanner(), current(), insertSlides(), PublicActiveBanners, reorderBanners(), setBannerState() (+10 more)

### Community 28 - "backup.sh"
Cohesion: 0.50
Nodes (3): BACKUP_ARCHIVE, PGCONNECT_TIMEOUT, backup.sh script

### Community 30 - "departures.tsx"
Cohesion: 0.40
Nodes (5): date, Departures(), formatDate(), price, states

### Community 31 - "catalogs.ts"
Cohesion: 0.07
Nodes (40): remove(), upsertCatalogItemAction(), CatalogAlert(), CatalogError, CatalogFields(), errors, Item, Operation (+32 more)

### Community 32 - "schema.ts"
Cohesion: 0.11
Nodes (14): adminCreate(), { db, url }, { db, url }, departure(), fixedClock, NODE_OPTIONS, NOW, retireDepartures() (+6 more)

### Community 33 - "delete.test.ts"
Cohesion: 0.14
Nodes (12): NEW_LEAVES, Preview, preview(), PROGRAM_CASCADE, [program, departure, country, promotion], q(), ROLE_X_LEAF, sizes() (+4 more)

### Community 34 - "programas/actions.ts"
Cohesion: 0.18
Nodes (28): 3. Server Actions CMS · Programas (`src/app/admin/programas/actions.ts`), 5. Server Actions y lecturas · Banners y Popups (`src/app/admin/banners/actions.ts`, `src/lib/media/banners.ts`, `src/lib/media/rules.ts`), Campos añadidos a `createProgram` y `updateProgram` (`parseProgramInput`), Eliminación segura en dos pasos (`src/app/admin/programas/actions.ts`, `src/lib/content/delete.ts`, 002 R8 / RF-58), InlineEdit(), cancel(), close(), submit() (+20 more)

### Community 35 - "delete.ts"
Cohesion: 0.14
Nodes (22): batchCascade(), batchKey(), Cascade, cascade(), confirmDelete(), confirmDeleteDepartures(), CONFLICT, ENTITIES (+14 more)

### Community 36 - "public-catalog.ts"
Cohesion: 0.07
Nodes (33): GET(), get(), clock(), now(), ProgramSearchResult, conn(), NOW, Departure (+25 more)

### Community 37 - "catalog.ts"
Cohesion: 0.12
Nodes (17): contentState, itineraryDays, listItemKind, money(), optionalTours, pricedLines(), programHotels, programListItems (+9 more)

### Community 38 - "getProgramMedia"
Cohesion: 0.11
Nodes (24): Roadmap, Ruta corta, Specs, 11.1 Problema y alcance, 11.4 Requisitos y criterios UX del anexo, 11.5 Tareas, presupuesto M y orden de ejecución, 11.6 Riesgos y gotchas, 11. Anexo · Montaje en la web pública y retirada de la vista previa del CMS (+16 more)

### Community 39 - "public-catalog-params.ts"
Cohesion: 0.09
Nodes (24): 2. Contrato de URL y cargador de catálogo (`src/lib/content/public-catalog*.ts`), Parámetros de URL en `/` (`parseCatalogParams` / `buildCatalogHref`), Tipo `CatalogFacetOptions`, `CatalogPageResult` y `ProgramCardProps`, cityKey(), durations, Option, sorts, subscribe() (+16 more)

### Community 40 - "programs.ts"
Cohesion: 0.07
Nodes (29): 10. Tareas, cloneProgramAction(), CHILD_META, ChildTable, CLONE_PARTS, cloneProgram(), DEPARTURE_META, isMtpeCode() (+21 more)

### Community 41 - "Spec 002 · Modelo de contenido y API"
Cohesion: 0.12
Nodes (15): 10. Tareas, 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 8. API (esbozo) (+7 more)

### Community 42 - "ADR-005 · Concurrencia optimista en el contenido del CMS"
Cohesion: 0.29
Nodes (6): ADR-005 · Concurrencia optimista en el contenido del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 43 - "session.ts"
Cohesion: 0.15
Nodes (22): allowed(), FORBIDDEN, assignPromotion(), FORBIDDEN, ADR-0005, userIdOrNull(), ForbiddenError, requireRole() (+14 more)

### Community 44 - "Endpoint: `GET /api/programas/[codigo]`"
Cohesion: 0.29
Nodes (6): API · Spec 002 · Programa publicado, Cambios, Ejemplo, Endpoint: `GET /api/programas/[codigo]`, Entrada, Errores

### Community 45 - "proxy.ts"
Cohesion: 0.18
Nodes (6): checkProgram(), config, NO_STORE, proxy(), fetchMock, unavailable()

### Community 46 - "UX · Rediseño de la home pública (`/`) y adaptación del CMS"
Cohesion: 0.22
Nodes (9): 1. Objetivo, flujo e inventario por sección, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Pantallas CMS incluidas en la 013 (D3(b)) (+1 more)

### Community 47 - "batch.ts"
Cohesion: 0.19
Nodes (16): bump(), CONFLICT, createDeparturesByCode(), lock(), parseQuickDepartures(), quickAdd(), retireDepartures(), returned (+8 more)

### Community 48 - "UX · Gestión de programas y salidas"
Cohesion: 0.14
Nodes (13): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Editor (08–16, T16–T18) (+5 more)

### Community 49 - "content/rules.ts"
Cohesion: 0.20
Nodes (22): Respuesta correcta (`200`), 2. Requisitos, Módulos, 10. Tareas, 5. Inventario de reutilización, Contrato de datos, Módulos (servidor, `src/lib/content`, solo servidor salvo `paste.ts` y `completeness`), listPrograms() (+14 more)

### Community 50 - "shell.test.tsx"
Cohesion: 0.26
Nodes (10): AdminLayout(), metadata, SessionShell(), CmsShell(), focusContent(), navigation, RetirementBadge(), getCookie (+2 more)

### Community 51 - "_editor/editor.tsx"
Cohesion: 0.09
Nodes (31): Content, DraftGroup, Drafts, Editor(), errors, GeneralGroup, Group, groups (+23 more)

### Community 52 - "scripts"
Cohesion: 0.13
Nodes (15): scripts, admin:create, build, check, db:generate, db:migrate, dev, dup (+7 more)

### Community 53 - "banners/actions.test.ts"
Cohesion: 0.23
Nodes (21): Server Actions · `src/app/admin/banners/actions.ts`, 8. API (esbozo; detalle en `api.md`), Campos añadidos / actualizados en `createBannerAction` y `updateBannerAction`, 8. API y contratos (esbozo; detalle en `api.md`), actor(), createBannerAction(), FORBIDDEN, reorderBannersAction() (+13 more)

### Community 54 - "ADR-004 · Proceso diario de retirada (cron en Railway)"
Cohesion: 0.29
Nodes (6): ADR-004 · Proceso diario de retirada (cron en Railway), Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 55 - "public-detail.ts"
Cohesion: 0.20
Nodes (16): 5. Inventario de reutilización, 2. Catálogo y cards relacionadas (`getProgramCardImages`), 3. No debe cambiar, ProgramCardProps, AgencyContact, ProgramDetailProps, programTag(), getPublishedProgramJson() (+8 more)

### Community 56 - "validate.ts"
Cohesion: 0.14
Nodes (22): ascii(), BLOCKED_V4, ebmlDocType(), ftypBrand(), GLOBAL_V6, ImageMime, ipv6Groups(), isMp4() (+14 more)

### Community 57 - "block-4.tsx"
Cohesion: 0.12
Nodes (23): Block4(), groups, IncludesData, ListKind, Mode, modes, Preview(), ResourceEditor() (+15 more)

### Community 58 - "board.ts"
Cohesion: 0.09
Nodes (27): QuickAdd(), BoardControls(), BoardRetry(), BoardTabs(), labels, monthLabel, tabs, DepartureList() (+19 more)

### Community 59 - "eslint"
Cohesion: 0.40
Nodes (4): eslint@^9, eslint-config-next@16.4.6, eslint, eslint-config-next

### Community 60 - "media.ts"
Cohesion: 0.11
Nodes (18): banners, bannerSlides, bannerSlot, blogPosts, blogSyncRuns, contentState, mediaAssetId(), mediaFolder (+10 more)

### Community 61 - "login/actions.ts"
Cohesion: 0.24
Nodes (11): 6. Diseño, authenticate(), COOKIE, LoginState, LOGIN_PATH, b64(), derive(), hashPassword() (+3 more)

### Community 62 - "[id]/page.tsx"
Cohesion: 0.25
Nodes (11): EditorPage(), ProgramEditor(), Props, listPromotions(), listCatalogItems(), Completeness, completeness(), CompletenessInput (+3 more)

### Community 63 - "board.ts"
Cohesion: 0.16
Nodes (23): 2. Requisitos, AutomationHistory(), date, headings, instant, timestamp, automationLog(), fold() (+15 more)

### Community 64 - "blog-html.ts"
Cohesion: 0.14
Nodes (23): ADR-0006, clean(), decodeEntities(), divContent(), Draft, elementText(), extractMegaBlogPosts(), finish() (+15 more)

### Community 65 - "storage.ts"
Cohesion: 0.17
Nodes (17): Módulos, @aws-sdk/client-s3@3.1185.0, @aws-sdk/client-s3, assertKey(), connection(), createVideoUploadUrl(), httpsBase(), publicMediaUrl() (+9 more)

### Community 66 - "Server action: `createDeparturesAction(mtpeCode, dates, data, publish)`"
Cohesion: 0.18
Nodes (11): Ejemplo, Ejemplo, Entrada, Entrada, Errores, Errores, Respuesta correcta, Respuesta correcta (+3 more)

### Community 67 - "blocks-4-6.test.tsx"
Cohesion: 0.11
Nodes (26): Block5(), moveDay(), PasteDialog(), PasteRows, reviewItinerary(), validDay(), Block6(), Hotel (+18 more)

### Community 68 - "app/page.test.tsx"
Cohesion: 0.20
Nodes (10): HomePage(), activeBanners, cardImage, filters, heroBanner, posts, render(), snapshot (+2 more)

### Community 69 - "board.test.ts"
Cohesion: 0.12
Nodes (11): created(), db(), FLASH, staff, whoami, conn(), lookup, people (+3 more)

### Community 70 - "next"
Cohesion: 0.12
Nodes (24): nextConfig, r2PublicBaseUrl, next, DuplicateDeparture(), Program, control, errors, Field (+16 more)

### Community 71 - "home-demo.ts"
Cohesion: 0.10
Nodes (21): HomePageProps, metadata, dateLabel(), MegaBlogPost, MegaBlogSection(), monthFormat, posts, PromotionStyle (+13 more)

### Community 72 - "format.ts"
Cohesion: 0.12
Nodes (20): 10. Tareas, 6. Diseño, Mapa de código, Permisos, Prerrequisitos (decisiones del Board aprobadas el 2026-12-05 · `task_059881548a11`, `gate_b1930816f89a`), Tests, 6. Diseño, Contrato de datos (+12 more)

### Community 73 - "ProgramDetail"
Cohesion: 0.17
Nodes (9): 10. Tareas, ProgramActionBar(), button(), Control, ProgramDetail(), ProgramDownloads, departure, minimal (+1 more)

### Community 74 - "blog.test.ts"
Cohesion: 0.19
Nodes (8): auto, db(), fetchMock, fixture, requestMock, Route, rows(), runs()

### Community 75 - "medios/actions.ts"
Cohesion: 0.36
Nodes (14): Server Actions · `src/app/admin/medios/actions.ts`, Almacenamiento R2, optimización y seguridad, Permisos, allowed(), can(), confirmVideoUploadAction(), createExternalVideoAction(), folderActor() (+6 more)

### Community 76 - "verifySession"
Cohesion: 0.11
Nodes (18): API · Spec 001b · Sesiones, login y logout del CMS, Cambios, DAL (solo servidor): `src/lib/auth/dal.ts`, Errores y mensajes exactos, Server Action: `login(prevState, formData)`, Server Action: `logout()`, 10. Tareas, 1. Problema y objetivo (+10 more)

### Community 77 - "departures.ts"
Cohesion: 0.10
Nodes (18): BAD, CONFLICT, countOrNull(), createDeparture(), DepartureInput, Editable, isCount(), isoDate() (+10 more)

### Community 78 - "Spec 005 · Medios y promoción"
Cohesion: 0.18
Nodes (11): 1. Problema y objetivo, 4. Fuera de alcance, 6. Diseño, 7. Complejidad justificada, 9. UX, Datos (migración `drizzle/0005_*`, aditiva), Fuentes (consultadas el 2026-12-05), Mapa de código (+3 more)

### Community 79 - "banners-manager.tsx"
Cohesion: 0.15
Nodes (18): Banner, BannerFields, BannerForm(), submit(), control, MediaOption, MediaSelect(), slots (+10 more)

### Community 80 - "[codigo]/page.tsx"
Cohesion: 0.23
Nodes (13): 10. Tareas, Gotchas, ProgramError(), BenefitIcon(), HeroBenefits(), Brand(), HomeIcon(), icons (+5 more)

### Community 81 - "app/page.tsx"
Cohesion: 0.10
Nodes (33): 1. Problema y objetivo, 2. Requisitos, 3. No debe cambiar, 4. Fuera de alcance y dependencias, 6. Diseño, 7. Complejidad justificada, 8. Contrato HTTP / URL (sin endpoint JSON nuevo), 9. UX (+25 more)

### Community 82 - "dependencies"
Cohesion: 0.22
Nodes (9): dependencies, @aws-sdk/s3-request-presigner@3.1185.0, drizzle-orm@0.45.4, next@16.4.6, pg@8.23.1, react@19.3.0, react-dom@19.3.0, @aws-sdk/s3-request-presigner (+1 more)

### Community 83 - "optimize.ts"
Cohesion: 0.22
Nodes (6): sharp@0.35.6, sharp, OptimizedImage, optimizeImage(), FOLDER_PROFILES, MediaFolder

### Community 84 - "departures-calendar.tsx"
Cohesion: 0.13
Nodes (16): countLabel(), Departure, DepartureRow(), DeparturesCalendar(), fullDate, Props, button(), ButtonProps (+8 more)

### Community 85 - "media/rules.ts"
Cohesion: 0.24
Nodes (10): Forma devuelta por `getActiveBanners()` / `getPublicActiveBanners()`, getActiveBanners(), BannerRuleInput, byPosition(), isBannerActive(), isCountdownActive(), MEDIA_FOLDERS, SLOT_LIMITS (+2 more)

### Community 86 - "batch.test.ts"
Cohesion: 0.15
Nodes (12): QUICK_ADD_REASON, all(), COMMON, Created, pg(), Preview, quotaLog(), ROLES (+4 more)

### Community 87 - "salidas/actions.ts"
Cohesion: 0.27
Nodes (19): Cambios, 8. API (esbozo · Server Actions, nada público nuevo), BatchDialog(), reload(), submit(), admitted(), allowed(), assignPromotionAction() (+11 more)

### Community 88 - "retire-departures.ts"
Cohesion: 0.17
Nodes (11): ADR-0004, Entity, errorCode(), LOCK_KEY, main(), retire(), ADR-0005, Tx (+3 more)

### Community 89 - "ADR-006 · Dependencias para optimización y subida de medios"
Cohesion: 0.29
Nodes (6): ADR-006 · Dependencias para optimización y subida de medios, Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-05), Impacto por agente, Motivo y trade-offs

### Community 90 - "[codigo]/page.tsx"
Cohesion: 0.14
Nodes (16): HEAD(), probe(), head(), DetailFocus(), heading(), mount(), metadata, ProgramPage() (+8 more)

### Community 91 - "export.test.ts"
Cohesion: 0.29
Nodes (3): clock, HomeFields, rows

### Community 92 - "ADR-003 · Sesiones y hash de contraseñas del CMS"
Cohesion: 0.29
Nodes (6): ADR-003 · Sesiones y hash de contraseñas del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-11-28), Impacto por agente, Motivo y trade-offs

### Community 93 - "blocks.test.ts"
Cohesion: 0.20
Nodes (9): Block, blockAction(), BLOCKS, CASES, pg(), ref, sessionOf, staff (+1 more)

### Community 94 - "formatMtpe"
Cohesion: 0.09
Nodes (29): react, searchProgramsAction(), price, ProgramList(), ProgramsPage(), ProgramsView(), Props, states (+21 more)

### Community 95 - "board.test.ts"
Cohesion: 0.12
Nodes (12): conn(), EXPECTED, FIXTURE, ids, NOW, program, db(), history() (+4 more)

### Community 96 - "devDependencies"
Cohesion: 0.14
Nodes (14): devDependencies, knip@^6, tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3, @types/node@^24, @types/react@^19, typescript@^5, vitest@^5 (+6 more)

### Community 98 - "assets.ts"
Cohesion: 0.15
Nodes (31): 1. Prevención de reconfirmación: subida pendiente de un solo uso, 2. Cero conexiones ni bloqueos durante R2 y manejo de fallos/lentitud, 3. Presupuesto para implementación de Backend (sobre `675cc97`), 4. Pruebas que deben fallar hoy sobre `675cc97`, Borrado de medios y confirmación de vídeo, objectKey(), Asset, confirmVideoUpload() (+23 more)

### Community 99 - "validateSessionToken"
Cohesion: 0.27
Nodes (10): can(), cappedBody(), fail(), field(), POST(), as(), cookie, post() (+2 more)

### Community 100 - "package.json"
Cohesion: 0.20
Nodes (9): jscpd@^5, @types/react-dom@^19, engines, node, name, private, version, jscpd (+1 more)

### Community 101 - "schema.ts"
Cohesion: 0.10
Nodes (16): sessions, ADR-0003, userRole, Role, db(), lookup, NEW, sizes() (+8 more)

### Community 102 - "visualResource"
Cohesion: 0.19
Nodes (19): 5. Inventario de reutilización, ProgramActionBarProps, ProgramCardImage, PassengerPhoto, ProgramDetailMedia, detailLink, DetailPhoto(), DetailSections() (+11 more)

### Community 103 - "verifySession"
Cohesion: 0.38
Nodes (9): BannersPage(), instant, page(), verifySession(), listBannerMediaOptions(), listBannersForAdmin(), mediaColumns(), readBanners() (+1 more)

### Community 104 - "Spec 009 · CMS: gestión de programas"
Cohesion: 0.12
Nodes (15): 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 9. UX, Fuentes (consultadas el 2026-12-02) (+7 more)

### Community 105 - "vitest"
Cohesion: 0.20
Nodes (5): vitest, snapshot, asset, db(), version()

### Community 106 - "API · Spec 009 · CMS: gestión de programas"
Cohesion: 0.14
Nodes (13): API · Spec 009 · CMS: gestión de programas, Ejemplo, Entrada, Errores, Lecturas de servidor (RSC), Respuesta correcta, Server action: `assignPromotionAction(targets, promotionId)`, Server action: `deleteDeparturesAction(targets, confirmation)` (+5 more)

### Community 107 - "blog.ts"
Cohesion: 0.22
Nodes (14): download(), getMegaBlogStatus(), latestRun(), LOCK_KEY, mediaEnv(), pinnedGet(), publicAddress(), readLimited() (+6 more)

### Community 108 - "backup-media.sh"
Cohesion: 0.62
Nodes (6): bucket_url(), fail(), LC_ALL, list_source_keys(), request(), backup-media.sh script

### Community 109 - "API · Spec 005 · Medios, banners y Mega Blog"
Cohesion: 0.50
Nodes (4): Endpoint: `POST /api/admin/medios/imagen`, Entrada (`multipart/form-data`), Errores, Respuesta correcta (`201`)

### Community 110 - "login/page.test.tsx"
Cohesion: 0.33
Nodes (8): login(), errorMessages, LoginForm(), instant, LoginPage(), getCookie, useLoginActionState, SESSION_COOKIE

### Community 113 - "automatizaciones/page.test.tsx"
Cohesion: 0.24
Nodes (9): AutomationsPage(), departure, earlierQuota, earlierRetirement, html(), Log, newestQuota, newestRetirement (+1 more)

### Community 114 - "promotions.ts"
Cohesion: 0.09
Nodes (32): ADR-0005, upsertPromotion(), PromotionRows(), PromotionsPage(), confirmation, Control, controls(), promotion (+24 more)

### Community 115 - "programs.test.ts"
Cohesion: 0.22
Nodes (6): allPrograms(), created(), db(), ids, PERU, session

### Community 116 - "UX · Medios y promoción"
Cohesion: 0.22
Nodes (9): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Decisiones del Board aprobadas (2026-12-05, `gate_a83aaa1018d1`) (+1 more)

### Community 117 - "loadPublishedCatalogSnapshot"
Cohesion: 0.14
Nodes (28): 10. Tareas, 1. Problema y objetivo, 2. Requisitos, 3. No debe cambiar, 4. Fuera de alcance y dependencias, 6. Diseño, 7. Complejidad justificada, 8. Contrato de ruta (sin endpoint JSON nuevo) (+20 more)

### Community 118 - "assets.test.ts"
Cohesion: 0.25
Nodes (6): confirmVideo(), count(), MP4_OK, S3, video(), whoami

### Community 119 - "UX · Card del programa"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, UX · Card del programa

### Community 120 - "schema.test.ts"
Cohesion: 0.05
Nodes (22): { db, url }, dir, fixture, htmlFile, NODE_OPTIONS, preload, AUDIT_COLUMNS, CATALOG_COLUMNS (+14 more)

### Community 121 - "ProgramJson"
Cohesion: 0.13
Nodes (22): 1. Problema y objetivo, 2. Requisitos, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 7. Complejidad justificada, 8. Contrato de componente (sin endpoints nuevos), 9. UX (+14 more)

### Community 122 - "Spec 013 · Rediseño de la home pública y adaptación del CMS"
Cohesion: 0.18
Nodes (11): 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 6. Diseño, 7. Complejidad y excepciones justificadas, 9. UX, Decisiones cerradas del Board (2026-12-07), Fuentes (consultadas el 2026-12-07) (+3 more)

### Community 123 - "Server action: `previewDeleteDeparturesAction(targets)`"
Cohesion: 0.40
Nodes (5): Entrada, Errores, Respuesta correcta, Server action: `previewDeleteDeparturesAction(targets)`, previewDeleteDepartures()

### Community 124 - "Parte 2 · Catálogo público"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Parte 2 · Catálogo público

### Community 125 - "UX · Detalle del programa"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, UX · Detalle del programa

### Community 126 - "Parte 2 · Ruta pública del detalle"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Parte 2 · Ruta pública del detalle

### Community 127 - "react-dom"
Cohesion: 0.29
Nodes (7): react-dom, Control, edit(), elements(), general, related, tours

### Community 128 - "[codigo]/not-found.tsx"
Cohesion: 0.53
Nodes (3): ProgramNotFound(), NotFoundStatus(), UnavailableProgramPage()

### Community 129 - "session.ts"
Cohesion: 0.47
Nodes (5): createSession(), Db, deleteSession(), hashToken(), ADR-0003

### Community 132 - "audit"
Cohesion: 0.40
Nodes (5): Datos (migración `drizzle/0003_*`, aditiva), Modelo de datos (`drizzle/0007_home_redesign.sql`, aditiva), audit(), bridge(), taxonomy()

### Community 134 - "11.2 Diseño por pieza"
Cohesion: 0.50
Nodes (4): 11.2 Diseño por pieza, 3. Detalle `/programas/[codigo]` (`getProgramMedia`), 4. Retirada en código de la vista previa del CMS (después del montaje), PublishedProgramDetail

### Community 152 - "overrides"
Cohesion: 0.67
Nodes (3): esbuild, overrides, @esbuild-kit/core-utils

## Knowledge Gaps
- **23 isolated node(s):** `ADR-0003`, `ADR-0003`, `LC_ALL`, `ADR-0005`, `ADR-0003` (+18 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 939 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **14 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `getDb()` connect `getDb` to `session.ts`, `getPublicActiveBanners`, `blocks.ts`, `banners.ts`, `banners.test.ts`, `catalogs.ts`, `delete.test.ts`, `delete.ts`, `public-catalog.ts`, `getProgramMedia`, `programs.ts`, `session.ts`, `batch.ts`, `content/rules.ts`, `public-detail.ts`, `board.ts`, `login/actions.ts`, `[id]/page.tsx`, `board.ts`, `board.test.ts`, `blog.test.ts`, `medios/actions.ts`, `departures.ts`, `media/rules.ts`, `batch.test.ts`, `salidas/actions.ts`, `retire-departures.ts`, `blocks.test.ts`, `board.test.ts`, `sync-mega-blog.ts`, `assets.ts`, `validateSessionToken`, `schema.ts`, `verifySession`, `Spec 009 · CMS: gestión de programas`, `vitest`, `blog.ts`, `promotions.ts`, `programs.test.ts`, `loadPublishedCatalogSnapshot`, `assets.test.ts`, `schema.test.ts`, `Server action: `previewDeleteDeparturesAction(targets)``?**
  _High betweenness centrality (0.098) - this node is a cross-community bridge._
- **What connects `ADR-0003`, `ADR-0003`, `LC_ALL` to the rest of the system?**
  _23 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `getDb` be split into smaller, more focused modules?**
  _Cohesion score 0.14333333333333334 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `vitest` to `getDb`, `formatMtpe`, `home-hero-banner.tsx`, `banners.test.ts`, `catalogs.ts`, `schema.ts`, `delete.test.ts`, `public-catalog.ts`, `session.ts`, `proxy.ts`, `content/rules.ts`, `shell.test.tsx`, `_editor/editor.tsx`, `banners/actions.test.ts`, `validate.ts`, `board.ts`, `login/actions.ts`, `[id]/page.tsx`, `board.ts`, `blog-html.ts`, `storage.ts`, `blocks-4-6.test.tsx`, `app/page.test.tsx`, `board.test.ts`, `next`, `home-demo.ts`, `format.ts`, `ProgramDetail`, `blog.test.ts`, `banners-manager.tsx`, `[codigo]/page.tsx`, `app/page.tsx`, `optimize.ts`, `departures-calendar.tsx`, `media/rules.ts`, `batch.test.ts`, `[codigo]/page.tsx`, `export.test.ts`, `blocks.test.ts`, `formatMtpe`, `board.test.ts`, `devDependencies`, `validateSessionToken`, `package.json`, `schema.ts`, `visualResource`, `login/page.test.tsx`, `automatizaciones/page.test.tsx`, `promotions.ts`, `programs.test.ts`, `assets.test.ts`, `schema.test.ts`, `react-dom`?**
  _High betweenness centrality (0.084) - this node is a cross-community bridge._
- **Should `Megatravel web` be split into smaller, more focused modules?**
  _Cohesion score 0.04878048780487805 - nodes in this community are weakly interconnected._
- **Why does `next` connect `next` to `[codigo]/not-found.tsx`, `getDb`, `getPublicActiveBanners`, `formatMtpe`, `banners.ts`, `home-hero-banner.tsx`, `banners.test.ts`, `catalogs.ts`, `public-catalog.ts`, `public-catalog-params.ts`, `session.ts`, `proxy.ts`, `shell.test.tsx`, `_editor/editor.tsx`, `banners/actions.test.ts`, `public-detail.ts`, `board.ts`, `login/actions.ts`, `[id]/page.tsx`, `home-demo.ts`, `blog.test.ts`, `banners-manager.tsx`, `[codigo]/page.tsx`, `dependencies`, `[codigo]/page.tsx`, `formatMtpe`, `validateSessionToken`, `package.json`, `visualResource`, `login/page.test.tsx`, `app/layout.tsx`, `automatizaciones/page.test.tsx`, `promotions.ts`, `schema.test.ts`?**
  _High betweenness centrality (0.064) - this node is a cross-community bridge._
- **Should `Funcionales` be split into smaller, more focused modules?**
  _Cohesion score 0.08695652173913043 - nodes in this community are weakly interconnected._