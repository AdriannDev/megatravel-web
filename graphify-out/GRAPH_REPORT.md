# Graph Report - proceso-agil  (2026-12-07)

## Corpus Check
- 254 files · ~256,745 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: (none) 7, .toml 1, .example 1)

## Summary
- 2047 nodes · 5360 edges · 130 communities (115 shown, 15 thin omitted)
- Extraction: 88% EXTRACTED · 12% INFERRED · 0% AMBIGUOUS · INFERRED: 670 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `11ad08f2`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- _common.py
- Constitución
- Brief
- Megatravel web
- 00 · Proyecto
- Spec 001 · Fundaciones
- Arquitectura
- ADR-002 · Herramientas de desarrollo, CI y sensores
- Funcionales
- session.ts
- Mapa de código
- CLAUDE.md
- ADR-001 · Stack del proyecto
- devDependencies
- blocks.ts
- compilerOptions
- banners.ts
- ci.yml
- verifySession
- home-hero-banner.tsx
- Estado del proyecto
- retire-departures.test.ts
- backup.sh
- diseno/README.md
- departures.ts
- catalogs.ts
- assets.ts
- delete.test.ts
- programas/actions.ts
- delete.ts
- public-catalog.ts
- public-detail.ts
- getProgramMedia
- app/page.tsx
- programs.ts
- Spec 002 · Modelo de contenido y API
- ADR-005 · Concurrencia optimista en el contenido del CMS
- blocks-7-9.test.tsx
- Endpoint: `GET /api/programas/[codigo]`
- Spec 005 · Medios y promoción
- formatMtpe
- batch.ts
- UX · Gestión de programas y salidas
- board.ts
- API · Spec 009 · CMS: gestión de programas
- _editor/editor.tsx
- scripts
- media/rules.ts
- ADR-004 · Proceso diario de retirada (cron en Railway)
- UX · Card del programa
- validate.ts
- retire-departures.ts
- admin/page.test.tsx
- package.json
- media.ts
- automatizaciones/page.test.tsx
- next
- program-media.ts
- blog-html.ts
- storage.ts
- block-5.tsx
- drizzle-kit
- admin-create.ts
- promotions.test.ts
- formatMtpe
- write
- format.ts
- [id]/page.tsx
- blocks-4-6.test.tsx
- export.ts
- promotions.ts
- optimize.ts
- automatizaciones/page.test.tsx
- app/page.tsx
- [codigo]/page.tsx
- programas/page.test.tsx
- dependencies
- session.ts
- vitest
- programs.test.ts
- batch.test.ts
- visualResource
- catalogos.test.tsx
- taxonomy.ts
- ProgramDetail
- sync-mega-blog.ts
- medios/actions.ts
- salidas/actions.ts
- programas/page.tsx
- UX · Medios y promoción
- departures.test.ts
- blog.test.ts
- visualResource
- catalogs.test.ts
- getPublicActiveBanners
- getDb
- ADR-006 · Dependencias para optimización y subida de medios
- assets.test.ts
- Spec 009 · CMS: gestión de programas
- formatUsd
- 5. Inventario de reutilización
- blog.ts
- backup-media.sh
- programId
- program-media.test.ts
- Roadmap
- Endpoint: `POST /api/admin/medios/imagen`
- @types/react@^19
- typescript
- Spec 013 · Rediseño de la home pública y adaptación del CMS
- schema.test.ts
- schema.ts
- block-4.tsx
- UX · Rediseño de la home pública (`/`) y adaptación del CMS
- Parte 2 · Catálogo público
- UX · Detalle del programa
- Parte 2 · Ruta pública del detalle
- _catalogos/editor.tsx
- ADR-003 · Sesiones y hash de contraseñas del CMS
- react
- catalog.ts
- overrides

## God Nodes (most connected - your core abstractions)
1. `getDb()` - 124 edges
2. `vitest` - 71 edges
3. `react` - 62 edges
4. `next` - 58 edges
5. `drizzle-orm` - 51 edges
6. `redactDbErrors()` - 48 edges
7. `ProgramJson` - 43 edges
8. `invalidateOnSuccess()` - 42 edges
9. `isId()` - 38 edges
10. `safeHttpsUrl()` - 38 edges

## Surprising Connections (you probably didn't know these)
- `5. Interacciones y validaciones` --references--> `Tab`  [INFERRED]
  docs/specs/013-web-home-rediseno/ux.md → src/lib/content/board.ts
- `Mapa de código` --references--> `ProgramJson`  [INFERRED]
  docs/specs/003-web-listado-programas/spec.md → src/lib/content/export.ts
- `8. Contrato de componente (sin endpoints nuevos)` --references--> `ProgramJson`  [INFERRED]
  docs/specs/004-web-detalle-programa/spec.md → src/lib/content/export.ts
- `3. No debe cambiar` --references--> `ProgramJson`  [INFERRED]
  docs/specs/009-cms-gestion-programas/spec.md → src/lib/content/export.ts
- `4. Fuera de alcance` --references--> `getProgramMedia()`  [INFERRED]
  docs/specs/005-medios-promocion/spec.md → src/lib/media/program-media.ts

## Import Cycles
- 2-file cycle: `src/db/schema/catalog.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts`
- 3-file cycle: `src/db/schema.ts -> src/db/schema/taxonomy.ts -> src/db/schema/catalog.ts -> src/db/schema.ts`

## Communities (130 total, 15 thin omitted)

### Community 0 - "_common.py"
Cohesion: 0.16
Nodes (5): block(), load_config(), normalize(), ok(), read_event()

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

### Community 10 - "session.ts"
Cohesion: 0.14
Nodes (22): login(), errorMessages, LoginForm(), instant, LoginPage(), getCookie, useLoginActionState, can() (+14 more)

### Community 13 - "ADR-001 · Stack del proyecto"
Cohesion: 0.33
Nodes (5): ADR-001 · Stack del proyecto, Alternativas descartadas, Consecuencias, Contexto, Decisión

### Community 14 - "devDependencies"
Cohesion: 0.17
Nodes (12): devDependencies, eslint@^9, eslint-config-next@16.4.6, jscpd@^5, knip@^6, @types/react-dom@^19, vitest@^5, eslint (+4 more)

### Community 20 - "blocks.ts"
Cohesion: 0.07
Nodes (25): BAD, Block, blockAction(), BLOCKS, bridge(), CONFLICT, Field, id() (+17 more)

### Community 21 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib (+11 more)

### Community 22 - "banners.ts"
Cohesion: 0.11
Nodes (28): Módulos, Transacción atómica y rollback (`createBanner` y `updateBanner`), BannerInput, bump(), CONFLICT, createBanner(), current(), instant() (+20 more)

### Community 23 - "ci.yml"
Cohesion: 0.07
Nodes (29): runs-on, services, steps, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, TEST_DATABASE_URL, jobs (+21 more)

### Community 24 - "verifySession"
Cohesion: 0.13
Nodes (20): API · Spec 001b · Sesiones, login y logout del CMS, Cambios, DAL (solo servidor): `src/lib/auth/dal.ts`, Errores y mensajes exactos, Server Action: `login(prevState, formData)`, Server Action: `logout()`, 10. Tareas, 1. Problema y objetivo (+12 more)

### Community 25 - "home-hero-banner.tsx"
Cohesion: 0.22
Nodes (13): HomeHeroBanner(), PromoCard(), PromoBannerStrip(), StripBanner, PopupBanner, PopupDialog(), PromoBanner, PromoCarousel() (+5 more)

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
Cohesion: 0.10
Nodes (18): BAD, CONFLICT, countOrNull(), createDeparture(), DepartureInput, Editable, isCount(), isoDate() (+10 more)

### Community 31 - "catalogs.ts"
Cohesion: 0.10
Nodes (20): Lecturas de servidor (RSC), upsertCatalogItemAction(), saveCatalog(), submit(), BaseItem, CatalogInput, CatalogRow, code() (+12 more)

### Community 32 - "assets.ts"
Cohesion: 0.15
Nodes (32): 1. Prevención de reconfirmación: subida pendiente de un solo uso, 2. Cero conexiones ni bloqueos durante R2 y manejo de fallos/lentitud, 3. Presupuesto para implementación de Backend (sobre `675cc97`), 4. Pruebas que deben fallar hoy sobre `675cc97`, Borrado de medios y confirmación de vídeo, objectKey(), Asset, confirmVideoUpload() (+24 more)

### Community 33 - "delete.test.ts"
Cohesion: 0.18
Nodes (10): NEW_LEAVES, Preview, preview(), PROGRAM_CASCADE, [program, departure, country, promotion], q(), ROLE_X_LEAF, sizes() (+2 more)

### Community 34 - "programas/actions.ts"
Cohesion: 0.23
Nodes (26): 3. Server Actions CMS · Programas (`src/app/admin/programas/actions.ts`), Campos añadidos a `createProgram` y `updateProgram` (`parseProgramInput`), InlineEdit(), cancel(), close(), submit(), validate(), actor() (+18 more)

### Community 35 - "delete.ts"
Cohesion: 0.10
Nodes (33): Eliminación segura en dos pasos (`src/app/admin/programas/actions.ts`, `src/lib/content/delete.ts`, 002 R8 / RF-58), administrador(), confirmDelete(), previewDelete(), CascadeCounts(), DeleteProgram(), load(), labels (+25 more)

### Community 36 - "public-catalog.ts"
Cohesion: 0.08
Nodes (24): ProgramSearchResult, NOW, DEPARTURE_COLUMNS, facetsOf(), filterCatalogSnapshot(), fold(), matchesFilters(), matchesTerms() (+16 more)

### Community 37 - "public-detail.ts"
Cohesion: 0.16
Nodes (23): 2. Requisitos, Prerrequisitos y decisiones abiertas para el Board, 2. Catálogo y cards relacionadas (`getProgramCardImages`), activeBanners, cardImage, filters, heroBanner, posts (+15 more)

### Community 38 - "getProgramMedia"
Cohesion: 0.23
Nodes (14): 11.1 Problema y alcance, 11.2 Diseño por pieza, 11.4 Requisitos y criterios UX del anexo, 11.5 Tareas, presupuesto M y orden de ejecución, 11.6 Riesgos y gotchas, 11. Anexo · Montaje en la web pública y retirada de la vista previa del CMS, 3. Detalle `/programas/[codigo]` (`getProgramMedia`), 4. Retirada en código de la vista previa del CMS (después del montaje) (+6 more)

### Community 39 - "app/page.tsx"
Cohesion: 0.08
Nodes (44): 1. Problema y objetivo, 2. Requisitos, 4. Fuera de alcance y dependencias, 6. Diseño, 7. Complejidad justificada, 8. Contrato HTTP / URL (sin endpoint JSON nuevo), 9. UX, Contrato de datos y parámetros de URL (+36 more)

### Community 40 - "programs.ts"
Cohesion: 0.07
Nodes (27): CHILD_META, ChildTable, CLONE_PARTS, cloneProgram(), DEPARTURE_META, isMtpeCode(), omit(), PROGRAM_META (+19 more)

### Community 41 - "Spec 002 · Modelo de contenido y API"
Cohesion: 0.12
Nodes (15): 10. Tareas, 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada, 8. API (esbozo) (+7 more)

### Community 42 - "ADR-005 · Concurrencia optimista en el contenido del CMS"
Cohesion: 0.29
Nodes (6): ADR-005 · Concurrencia optimista en el contenido del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 43 - "blocks-7-9.test.tsx"
Cohesion: 0.14
Nodes (18): searchProgramsAction(), blockInput, requiredText, priceAmount(), Block7(), DraftTour, Tour, ToursData (+10 more)

### Community 44 - "Endpoint: `GET /api/programas/[codigo]`"
Cohesion: 0.29
Nodes (6): API · Spec 002 · Programa publicado, Cambios, Ejemplo, Endpoint: `GET /api/programas/[codigo]`, Entrada, Errores

### Community 45 - "Spec 005 · Medios y promoción"
Cohesion: 0.25
Nodes (8): 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 7. Complejidad justificada, 9. UX, Fuentes (consultadas el 2026-12-05), Spec 005 · Medios y promoción, ProgramDetailProps

### Community 46 - "formatMtpe"
Cohesion: 0.24
Nodes (13): 2. Requisitos, Módulos (servidor, `src/lib/content`, solo servidor salvo `paste.ts` y `completeness`), Program, QuickAdd(), date, Departures(), formatDate(), price (+5 more)

### Community 47 - "batch.ts"
Cohesion: 0.19
Nodes (16): quotaHistory, bump(), CONFLICT, createDeparturesByCode(), lock(), parseQuickDepartures(), quickAdd(), retireDepartures() (+8 more)

### Community 48 - "UX · Gestión de programas y salidas"
Cohesion: 0.14
Nodes (13): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Editor (08–16, T16–T18) (+5 more)

### Community 49 - "board.ts"
Cohesion: 0.22
Nodes (20): Respuesta correcta (`200`), 2. Requisitos, Módulos, 10. Tareas, 5. Inventario de reutilización, Contrato de datos, listPrograms(), serializeProgram() (+12 more)

### Community 50 - "API · Spec 009 · CMS: gestión de programas"
Cohesion: 0.08
Nodes (25): API · Spec 009 · CMS: gestión de programas, Ejemplo, Ejemplo, Ejemplo, Entrada, Entrada, Entrada, Entrada (+17 more)

### Community 51 - "_editor/editor.tsx"
Cohesion: 0.10
Nodes (25): Content, DraftGroup, Drafts, Editor(), errors, GeneralGroup, Group, groups (+17 more)

### Community 52 - "scripts"
Cohesion: 0.13
Nodes (15): scripts, admin:create, build, check, db:generate, db:migrate, dev, dup (+7 more)

### Community 53 - "media/rules.ts"
Cohesion: 0.26
Nodes (10): BannerRuleInput, byPosition(), FOLDER_PROFILES, isBannerActive(), isCountdownActive(), isMediaFolder(), MEDIA_FOLDERS, SLOT_LIMITS (+2 more)

### Community 54 - "ADR-004 · Proceso diario de retirada (cron en Railway)"
Cohesion: 0.29
Nodes (6): ADR-004 · Proceso diario de retirada (cron en Railway), Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-01), Impacto por agente, Motivo y trade-offs

### Community 55 - "UX · Card del programa"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, UX · Card del programa

### Community 56 - "validate.ts"
Cohesion: 0.15
Nodes (18): ascii(), BLOCKED_V4, ebmlDocType(), ftypBrand(), GLOBAL_V6, ImageMime, ipv6Groups(), isMp4() (+10 more)

### Community 57 - "retire-departures.ts"
Cohesion: 0.15
Nodes (12): ADR-0004, Entity, errorCode(), LOCK_KEY, main(), retire(), ADR-0005, Tx (+4 more)

### Community 58 - "admin/page.test.tsx"
Cohesion: 0.09
Nodes (26): BoardControls(), BoardRetry(), BoardTabs(), labels, monthLabel, tabs, DepartureList(), metadata (+18 more)

### Community 59 - "package.json"
Cohesion: 0.17
Nodes (11): tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3, @types/node@^24, engines, node, name, private, version (+3 more)

### Community 60 - "media.ts"
Cohesion: 0.11
Nodes (18): banners, bannerSlides, bannerSlot, blogPosts, blogSyncRuns, contentState, mediaAssetId(), mediaFolder (+10 more)

### Community 61 - "automatizaciones/page.test.tsx"
Cohesion: 0.17
Nodes (20): AutomationHistory(), date, headings, instant, timestamp, automationLog(), fold(), listDepartures() (+12 more)

### Community 62 - "next"
Cohesion: 0.06
Nodes (27): nextConfig, r2PublicBaseUrl, next, AdminLayout(), SessionShell(), ProgramSearch(), Results, SearchResults() (+19 more)

### Community 63 - "program-media.ts"
Cohesion: 0.18
Nodes (11): mediaAssets, programMedia, programMediaSlot, VALIDATION, CONFLICT, isSlot(), parseProgramMediaItems(), ProgramMediaItem (+3 more)

### Community 64 - "blog-html.ts"
Cohesion: 0.15
Nodes (22): ADR-0006, clean(), decodeEntities(), divContent(), Draft, elementText(), extractMegaBlogPosts(), finish() (+14 more)

### Community 65 - "storage.ts"
Cohesion: 0.18
Nodes (13): connection(), createVideoUploadUrl(), httpsBase(), publicMediaUrl(), putMediaObject(), required(), SniffedObject, MP4 (+5 more)

### Community 66 - "block-5.tsx"
Cohesion: 0.16
Nodes (19): Block5(), moveDay(), PasteDialog(), PasteRows, reviewItinerary(), validDay(), Hotel, hotelFields (+11 more)

### Community 68 - "admin-create.ts"
Cohesion: 0.15
Nodes (18): AdminCreateError, causeCode(), Code, createAdmin(), LOCK_KEY, main(), authenticate(), COOKIE (+10 more)

### Community 69 - "promotions.test.ts"
Cohesion: 0.22
Nodes (7): conn(), lookup, people, promotion(), SUMMER, trip(), trips

### Community 70 - "formatMtpe"
Cohesion: 0.16
Nodes (13): DuplicateDeparture(), BatchAction, batchActions, columns, date, DateLabel(), DepartureTable(), Editable (+5 more)

### Community 71 - "write"
Cohesion: 0.27
Nodes (17): Server Actions · `src/app/admin/banners/actions.ts`, 8. API (esbozo; detalle en `api.md`), Campos añadidos / actualizados en `createBannerAction` y `updateBannerAction`, 8. API y contratos (esbozo; detalle en `api.md`), actor(), createBannerAction(), FORBIDDEN, reorderBannersAction() (+9 more)

### Community 72 - "format.ts"
Cohesion: 0.15
Nodes (17): Módulos, ProgramActionBarProps, countLabel(), Departure, DepartureRow(), DeparturesCalendar(), fullDate, Props (+9 more)

### Community 73 - "[id]/page.tsx"
Cohesion: 0.53
Nodes (5): EditorPage(), ProgramEditor(), Props, listPromotions(), getProgramForEditor()

### Community 74 - "blocks-4-6.test.tsx"
Cohesion: 0.25
Nodes (6): editorForm(), FormProps, hotels, itinerary, rates, refresh

### Community 75 - "export.ts"
Cohesion: 0.14
Nodes (14): 2. Requisitos, programRates, amount(), Departure, ListKind, plain(), plainOrNull(), Priced (+6 more)

### Community 76 - "promotions.ts"
Cohesion: 0.17
Nodes (14): 4. Permisos y Server Actions CMS · Promociones (`src/lib/content/permissions.ts`, `src/lib/content/promotions.ts`, `src/app/admin/promociones/actions.ts`), Contrato de `upsertPromotion(id, data, version?)` (`parsePromotionInput` + ADR-005), actor(), assignPromotion(), FORBIDDEN, upsertPromotion(), ContentError, CONFLICT (+6 more)

### Community 77 - "optimize.ts"
Cohesion: 0.24
Nodes (5): sharp@0.35.6, sharp, OptimizedImage, optimizeImage(), MediaFolder

### Community 78 - "automatizaciones/page.test.tsx"
Cohesion: 0.24
Nodes (9): AutomationsPage(), departure, earlierQuota, earlierRetirement, html(), Log, newestQuota, newestRetirement (+1 more)

### Community 79 - "app/page.tsx"
Cohesion: 0.16
Nodes (20): 5. Inventario de reutilización, 10. Tareas, 10. Tareas, Gotchas, CatalogLoading(), CatalogPage(), HomePage(), HomePageProps (+12 more)

### Community 80 - "[codigo]/page.tsx"
Cohesion: 0.17
Nodes (13): DetailFocus(), heading(), mount(), metadata, ProgramPage(), Props, PublishedProgram(), html() (+5 more)

### Community 81 - "programas/page.test.tsx"
Cohesion: 0.14
Nodes (15): 10. Tareas, cloneProgramAction(), general, program, progress, ButtonProps, buttons(), confirmation (+7 more)

### Community 82 - "dependencies"
Cohesion: 0.18
Nodes (11): dependencies, @aws-sdk/client-s3@3.1185.0, @aws-sdk/s3-request-presigner@3.1185.0, drizzle-orm@0.45.4, next@16.4.6, pg@8.23.1, react@19.3.0, react-dom@19.3.0 (+3 more)

### Community 83 - "session.ts"
Cohesion: 0.17
Nodes (20): allowed(), FORBIDDEN, allowed(), FORBIDDEN, ForbiddenError, requireRole(), Role, Session (+12 more)

### Community 84 - "vitest"
Cohesion: 0.09
Nodes (32): 3. No debe cambiar, 10. Tareas, 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance y dependencias, 6. Diseño, 7. Complejidad justificada, 8. Contrato de ruta (sin endpoint JSON nuevo) (+24 more)

### Community 85 - "programs.test.ts"
Cohesion: 0.22
Nodes (6): allPrograms(), created(), db(), ids, PERU, session

### Community 86 - "batch.test.ts"
Cohesion: 0.15
Nodes (12): QUICK_ADD_REASON, all(), COMMON, Created, pg(), Preview, quotaLog(), ROLES (+4 more)

### Community 87 - "visualResource"
Cohesion: 0.13
Nodes (20): 1. Problema y objetivo, 2. Requisitos, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 7. Complejidad justificada, 8. Contrato de componente (sin endpoints nuevos), 9. UX (+12 more)

### Community 88 - "catalogos.test.tsx"
Cohesion: 0.29
Nodes (9): removeCatalogItem(), country, html(), page(), CatalogPage(), CatalogRows(), catalogs, instant (+1 more)

### Community 89 - "taxonomy.ts"
Cohesion: 0.12
Nodes (19): Datos (migración `drizzle/0005_*`, aditiva), Datos (migración `drizzle/0003_*`, aditiva), audit(), airlines, bridge(), categories, countries, cruiseLines (+11 more)

### Community 90 - "ProgramDetail"
Cohesion: 0.11
Nodes (19): 10. Tareas, 1. Problema y objetivo, 2. Requisitos, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad justificada (+11 more)

### Community 92 - "medios/actions.ts"
Cohesion: 0.22
Nodes (15): Server Actions · `src/app/admin/medios/actions.ts`, 6. Diseño, Almacenamiento R2, optimización y seguridad, Mapa de código, Permisos, Prerrequisitos y decisiones del Board (aprobadas el 2026-12-05 · `gate_a83aaa1018d1`), Tests, can() (+7 more)

### Community 93 - "salidas/actions.ts"
Cohesion: 0.19
Nodes (26): Cambios, 8. API (esbozo · Server Actions, nada público nuevo), control, errors, Field, modal, reasons, secondary (+18 more)

### Community 94 - "programas/page.tsx"
Cohesion: 0.27
Nodes (9): 5. Inventario de reutilización, price, ProgramList(), ProgramsPage(), ProgramsView(), Props, states, fold() (+1 more)

### Community 95 - "UX · Medios y promoción"
Cohesion: 0.22
Nodes (9): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Decisiones del Board aprobadas (2026-12-05, `gate_a83aaa1018d1`) (+1 more)

### Community 96 - "departures.test.ts"
Cohesion: 0.28
Nodes (6): db(), history(), MARCH, rows(), users_, validate

### Community 97 - "blog.test.ts"
Cohesion: 0.18
Nodes (8): auto, db(), fetchMock, fixture, requestMock, Route, rows(), runs()

### Community 98 - "visualResource"
Cohesion: 0.27
Nodes (12): DetailPhoto(), DetailSections(), DetailTable(), SectionProps, photo, VisualResource(), VisualResourceProps, EmbedProvider (+4 more)

### Community 99 - "catalogs.test.ts"
Cohesion: 0.25
Nodes (7): CatalogKind, db(), lookup, NEW, sizes(), staff, TABLES

### Community 100 - "getPublicActiveBanners"
Cohesion: 0.27
Nodes (18): API · Spec 005 · Medios, banners y Mega Blog, Cambios, Eliminación en dos pasos · `src/lib/content/delete.ts`, Lecturas para Server Components (sin endpoint HTTP público adicional), Server Action · `src/app/admin/mega-blog/actions.ts`, 11.3 Caché (`"use cache"` y tags existentes), 1. Portada `/` (`src/app/page.tsx`), 5. Server Actions y lecturas · Banners y Popups (`src/app/admin/banners/actions.ts`, `src/lib/media/banners.ts`, `src/lib/media/rules.ts`) (+10 more)

### Community 101 - "getDb"
Cohesion: 0.13
Nodes (20): drizzle-orm, attempt(), failedAttempts(), form(), jar, LOGIN_FAILED, revokeAllSessionsAsAdmin(), sessionCount() (+12 more)

### Community 102 - "ADR-006 · Dependencias para optimización y subida de medios"
Cohesion: 0.29
Nodes (6): ADR-006 · Dependencias para optimización y subida de medios, Cómo revertir, Decisión, Fuentes (consultadas el 2026-12-05), Impacto por agente, Motivo y trade-offs

### Community 103 - "assets.test.ts"
Cohesion: 0.25
Nodes (6): confirmVideo(), count(), MP4_OK, S3, video(), whoami

### Community 104 - "Spec 009 · CMS: gestión de programas"
Cohesion: 0.15
Nodes (12): 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 6. Diseño, 7. Complejidad justificada, 9. UX, Fuentes (consultadas el 2026-12-02), Mapa de código (+4 more)

### Community 105 - "formatUsd"
Cohesion: 0.29
Nodes (8): 10. Tareas, 6. Diseño, Mapa de código, Módulos, Permisos, Prerrequisitos (decisiones del Board aprobadas el 2026-12-05 · `task_059881548a11`, `gate_b1930816f89a`), Tests, formatUsd()

### Community 106 - "5. Inventario de reutilización"
Cohesion: 0.29
Nodes (7): 5. Inventario de reutilización, PassengerPhoto, ProgramDetailMedia, ProgramDownloads, departure, minimal, photo

### Community 107 - "blog.ts"
Cohesion: 0.20
Nodes (18): download(), getMegaBlogStatus(), latestRun(), LOCK_KEY, mediaEnv(), pinnedGet(), publicAddress(), readLimited() (+10 more)

### Community 108 - "backup-media.sh"
Cohesion: 0.62
Nodes (6): bucket_url(), fail(), LC_ALL, list_source_keys(), request(), backup-media.sh script

### Community 109 - "programId"
Cohesion: 0.29
Nodes (8): Ejemplo, Entrada, Errores, Respuesta correcta, Server action: `saveBlockAction(programId, version, block, rows)`, programId(), day(), departure()

### Community 110 - "program-media.test.ts"
Cohesion: 0.33
Nodes (3): asset, db(), version()

### Community 111 - "Roadmap"
Cohesion: 0.50
Nodes (3): Roadmap, Ruta corta, Specs

### Community 113 - "Endpoint: `POST /api/admin/medios/imagen`"
Cohesion: 0.50
Nodes (4): Endpoint: `POST /api/admin/medios/imagen`, Entrada (`multipart/form-data`), Errores, Respuesta correcta (`201`)

### Community 119 - "Spec 013 · Rediseño de la home pública y adaptación del CMS"
Cohesion: 0.15
Nodes (13): 1. Problema y objetivo, 3. No debe cambiar, 4. Fuera de alcance, 5. Inventario de reutilización, 6. Diseño, 7. Complejidad y excepciones justificadas, 9. UX, Decisiones cerradas del Board (2026-12-07) (+5 more)

### Community 120 - "schema.test.ts"
Cohesion: 0.08
Nodes (17): { db, url }, dir, fixture, htmlFile, NODE_OPTIONS, preload, AUDIT_COLUMNS, CATALOG_COLUMNS (+9 more)

### Community 121 - "schema.ts"
Cohesion: 0.13
Nodes (10): sessions, ADR-0003, userRole, TABS, conn(), EXPECTED, FIXTURE, ids (+2 more)

### Community 124 - "block-4.tsx"
Cohesion: 0.18
Nodes (13): Block4(), groups, IncludesData, ListKind, Mode, modes, Preview(), ResourceEditor() (+5 more)

### Community 126 - "UX · Rediseño de la home pública (`/`) y adaptación del CMS"
Cohesion: 0.22
Nodes (9): 1. Objetivo, flujo e inventario por sección, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Pantallas CMS incluidas en la 013 (D3(b)) (+1 more)

### Community 133 - "Parte 2 · Catálogo público"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Parte 2 · Catálogo público

### Community 134 - "UX · Detalle del programa"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, UX · Detalle del programa

### Community 135 - "Parte 2 · Ruta pública del detalle"
Cohesion: 0.25
Nodes (8): 1. Objetivo y flujo, 2. Componentes y tokens, 3. Responsive, 4. Estados y casos extremos, 5. Interacciones y validaciones, 6. Microcopy exacto, 7. Criterios de aceptación UX, Parte 2 · Ruta pública del detalle

### Community 136 - "_catalogos/editor.tsx"
Cohesion: 0.21
Nodes (17): CatalogAlert(), CatalogEditor(), close(), fail(), open(), remove(), requestPreview(), submit() (+9 more)

### Community 137 - "ADR-003 · Sesiones y hash de contraseñas del CMS"
Cohesion: 0.29
Nodes (6): ADR-003 · Sesiones y hash de contraseñas del CMS, Cómo revertir, Decisión, Fuentes (consultadas el 2026-11-28), Impacto por agente, Motivo y trade-offs

### Community 144 - "react"
Cohesion: 0.14
Nodes (13): react, react-dom, ProgramError(), button(), Control, button(), ButtonProps, Departure (+5 more)

### Community 145 - "catalog.ts"
Cohesion: 0.13
Nodes (15): contentState, itineraryDays, listItemKind, money(), optionalTours, pricedLines(), programHotels, programListItems (+7 more)

### Community 152 - "overrides"
Cohesion: 0.67
Nodes (3): esbuild, overrides, @esbuild-kit/core-utils

## Knowledge Gaps
- **21 isolated node(s):** `LC_ALL`, `ADR-0005`, `ADR-0005`, `ADR-0003`, `BACKUP_ARCHIVE` (+16 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 864 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **15 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `getDb()` connect `getDb` to `session.ts`, `blocks.ts`, `banners.ts`, `departures.ts`, `catalogs.ts`, `assets.ts`, `delete.test.ts`, `delete.ts`, `public-catalog.ts`, `public-detail.ts`, `getProgramMedia`, `programs.ts`, `batch.ts`, `board.ts`, `retire-departures.ts`, `admin/page.test.tsx`, `automatizaciones/page.test.tsx`, `program-media.ts`, `admin-create.ts`, `promotions.test.ts`, `[id]/page.tsx`, `export.ts`, `promotions.ts`, `vitest`, `programs.test.ts`, `batch.test.ts`, `catalogos.test.tsx`, `sync-mega-blog.ts`, `medios/actions.ts`, `salidas/actions.ts`, `programas/page.tsx`, `departures.test.ts`, `blog.test.ts`, `catalogs.test.ts`, `getPublicActiveBanners`, `assets.test.ts`, `blog.ts`, `program-media.test.ts`, `schema.test.ts`, `schema.ts`?**
  _High betweenness centrality (0.114) - this node is a cross-community bridge._
- **What connects `LC_ALL`, `ADR-0005`, `ADR-0005` to the rest of the system?**
  _21 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Megatravel web` be split into smaller, more focused modules?**
  _Cohesion score 0.04878048780487805 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `vitest` to `session.ts`, `devDependencies`, `react`, `blocks.ts`, `banners.ts`, `home-hero-banner.tsx`, `retire-departures.test.ts`, `delete.test.ts`, `public-catalog.ts`, `public-detail.ts`, `app/page.tsx`, `blocks-7-9.test.tsx`, `formatMtpe`, `board.ts`, `media/rules.ts`, `validate.ts`, `admin/page.test.tsx`, `package.json`, `automatizaciones/page.test.tsx`, `next`, `blog-html.ts`, `storage.ts`, `block-5.tsx`, `admin-create.ts`, `promotions.test.ts`, `write`, `format.ts`, `blocks-4-6.test.tsx`, `export.ts`, `optimize.ts`, `automatizaciones/page.test.tsx`, `app/page.tsx`, `[codigo]/page.tsx`, `programas/page.test.tsx`, `session.ts`, `programs.test.ts`, `batch.test.ts`, `visualResource`, `catalogos.test.tsx`, `departures.test.ts`, `blog.test.ts`, `visualResource`, `catalogs.test.ts`, `getDb`, `assets.test.ts`, `5. Inventario de reutilización`, `program-media.test.ts`, `schema.test.ts`, `schema.ts`?**
  _High betweenness centrality (0.102) - this node is a cross-community bridge._
- **Should `Funcionales` be split into smaller, more focused modules?**
  _Cohesion score 0.08695652173913043 - nodes in this community are weakly interconnected._
- **Why does `next` connect `next` to `_catalogos/editor.tsx`, `session.ts`, `banners.ts`, `home-hero-banner.tsx`, `delete.ts`, `public-catalog.ts`, `public-detail.ts`, `app/page.tsx`, `formatMtpe`, `_editor/editor.tsx`, `admin/page.test.tsx`, `package.json`, `admin-create.ts`, `formatMtpe`, `format.ts`, `[id]/page.tsx`, `automatizaciones/page.test.tsx`, `app/page.tsx`, `[codigo]/page.tsx`, `programas/page.test.tsx`, `dependencies`, `session.ts`, `vitest`, `catalogos.test.tsx`, `salidas/actions.ts`, `programas/page.tsx`, `blog.test.ts`, `visualResource`, `getPublicActiveBanners`, `getDb`?**
  _High betweenness centrality (0.062) - this node is a cross-community bridge._
- **Should `session.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.1354679802955665 - nodes in this community are weakly interconnected._