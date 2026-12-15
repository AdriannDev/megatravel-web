# Spec 021 · Program Page, Catalog and CMS Adjustments — Implementation Plan

> Use superpowers:executing-plans for implementation and superpowers:verification-before-completion for evidence. UI workers also use impeccable.

**Status:** Draft for owner review, 2026-12-15.

**Goal:** Improve program media and catalog filtering, repair the WhatsApp settings flow, and update the program model and its consumers after the initial draft load.

**Architecture:** Wave A delivers gallery controls, resource embeds, document links, and the WhatsApp fix independently of the data rollout. Wave B changes the program schema, read/write contracts, imports, dates, and flags. 007 and 020 remain on hold. The release follows the 011 initial load into `develop`, then 021.

**Tech stack:** Next.js 16 App Router, React, TypeScript, Tailwind v4, Drizzle/PostgreSQL 18, R2 and Vitest. Use the current component and server patterns and local SVG assets subject to ADR-013.

**Spec:** [Specification](../../specs/021-ajustes-ficha-catalogo-cms/spec.md), [UX](../../specs/021-ajustes-ficha-catalogo-cms/ux.md) and [draft ADR-013](../../arquitectura/adr/ADR-013-banderas-iso2.md).

## Global constraints

- Start implementation after approval of the applicable criteria. Resolve P1 and P5 for Task 2, confirm P2 before the CRM boundary is changed, and resolve P3 and approve ADR-013 before the associated data cutover. P4 controls the scope of performance remediation.
- Use codebase-memory `search_graph`, `get_code_snippet` and `trace_path` before edits, and `detect_changes` afterward. Use the explicitly owned paths. For a newly discovered shared consumer, record it and transfer ownership before editing it.
- Use synthetic fixtures, the [runbook](../../ops/runbook.md) and a dedicated PostgreSQL 18 database. Run DB suites as `npm test -- --hookTimeout=60000 --testTimeout=60000 <paths>`. Preserve CI thresholds, permissions, optimistic locking, audit and public cache invalidation.
- Keep rollback evidence, CRM request details and inventory exports outside the repo. Use the integrated Codex browser for web verification. Check public at 360/768/1280/1440 and CMS at 1280/1440.

| Task | Worker | Depends on |
|---|---|---|
| 1 · Hero | Codex `gpt-6.3-astra` high, impeccable | Approved R1 |
| 2 · Embeds and new-tab links | Codex `gpt-6.3-astra` high, impeccable | Approved R2/R3 and P1/P5. Ship with Tasks 4 and 5's standalone media patches |
| 3 · WhatsApp | Codex `gpt-6.2-sol` high | Approved R8 and reproducible evidence/CRM contract |
| 4 · Data, imports and query contracts | Codex `gpt-6.2-sol` high | R2 decisions for standalone media patch. Approved R4–R7/R9/R10 and 011 baseline for cutover |
| 5 · Catalog, tables and CMS UI | Codex `gpt-6.3-astra` high, impeccable | Task 4 interfaces and ADR-013 before local SVG integration |
| 6 · QA and release evidence | Codex `gpt-6.2-sol` high | Each Wave A task as delivered. Integrated 4 and 5 for Wave B |

### Task 1 · Hero controls (R1)

**Files (exclusive):** `src/components/programs/detail/gallery.tsx` and `src/components/programs/detail/gallery.test.tsx`.

**Interfaces:** Keep the Gallery props, initial media priority and GalleryDialog behavior. Thumbnail activation updates inline selection. An explicit zoom action opens the dialog at the current index.

- [ ] Reuse the existing hero, thumbnails and modal for one active index, previous/next and selection. Cover first/last, single item, media type and keyboard navigation.
- [ ] Verify focus restoration, labels and announcements. Capture the small and wide layouts. Check that switching images does not add another preload.

### Task 2 · Embed flow and document links (R2, R3)

**Files (exclusive):** `src/lib/content/embed.ts`, `src/lib/content/embed.test.ts`, `src/components/programs/visual-resource.tsx`, `src/components/programs/visual-resource.test.tsx`, `src/components/programs/program-detail-sections.tsx`, `src/components/programs/action-bar.tsx`, `src/components/programs/action-bar.test.tsx`, `src/components/programs/program-detail.test.tsx`, `src/app/admin/programas/[id]/_editor/block-4.tsx` and `src/app/admin/programas/[id]/_editor/blocks-4-6.test.tsx`.

**Interfaces:** Keep stored resource fields and reuse the visual image slot. Use the shared resource resolver and facade for provider selection, MP4, local intent and legacy fallback. Give Task 4 the resolver contract for its standalone validation patch and Task 5 the Block 4 props for its editor wiring. Existing public card links already open external booking/document targets in new tabs. Verify them in Wave A.

- [ ] Reproduce the legacy hero fallback and lock the supported-provider, image-only, MP4, hidden and invalid cases. Verify all mode switches with existing visual image and reel values. Resolve provider URL shapes and use official endpoints.
- [ ] Reuse the facade and add explicitly activated loading, error and fallback states. Verify zero provider requests before activation. Integrate the standalone server validation and UI wiring from Tasks 4 and 5. Document the 007 integration seam in the handoff.
- [ ] Apply new-tab behavior to downloads and external resource links while preserving their response headers and native actions. Exercise generated and attached Word/PDF, external digital content and the internal anchors.

### Task 3 · WhatsApp commercial settings (R8)

**Files (exclusive):** `src/lib/content/settings.ts`, `src/lib/content/format.ts`, `src/lib/content/format.test.ts`, `src/app/admin/catalogos/actions.ts`, `src/app/admin/administracion/_administracion/settings.tsx`, `src/app/admin/administracion/page.test.tsx` and new `src/lib/content/settings.test.ts` if a focused DB test is needed.

**Interfaces:** Keep the settings singleton, `settings.write`, versioned mutation and public cache invalidation. Distinguish field validation, conflict and forbidden in the action results. Keep the public `wa.me` digits formatter. Map the confirmed CRM contract at the existing boundary. Name the consuming path in the handoff and obtain file ownership before changing it when outside this list.

- [ ] Reproduce with a synthetic input of the same format class and capture sanitized role, version and response. Verify which CRM field is used, and the canonical international format.
- [ ] Implement the smallest reproduced fix. Verify save, refresh, invalid format, clearing, stale update, other invalid setting, insufficient role, audit and public quote link/CRM contract.

### Task 4 · Data migration, imports and public read contracts (R4–R7, R9, R10)

**Files (exclusive):**

- Schema and rollout: `src/db/schema/catalog.ts`, `src/db/schema/taxonomy.ts`, `src/db/schema.test.ts`, proposed `drizzle/0015_program_adjustments_expand.sql`, `drizzle/0016_program_adjustments_contract.sql`, `drizzle/meta/_journal.json`, generated `drizzle/meta/0015_snapshot.json` and `drizzle/meta/0016_snapshot.json` when required by the current Drizzle workflow, and `docs/ops/runbook.md`. Confirm next numbers after the baseline is fixed.
- Writes and readers: `src/lib/content/programs.ts`, `src/lib/content/programs.test.ts`, `src/lib/content/catalogs.ts`, `src/lib/content/catalogs.test.ts`, `src/lib/content/editor.ts`, `src/lib/content/editor.test.ts`, `src/lib/content/blocks.ts`, `src/lib/content/clone.ts`, `src/lib/content/clone.test.ts`, `src/lib/content/delete.ts`, `src/lib/content/board.ts`, `src/lib/content/board.test.ts`, `src/lib/content/export.ts`, `src/lib/content/export.test.ts`, `src/lib/admin/audit.ts`, `src/lib/media/program-media.ts`, `src/lib/media/program-media.test.ts`, and proposed `src/lib/content/title-case.ts` and `src/lib/content/title-case.test.ts`.
- Import and public data: `src/lib/content/import-csv.ts`, `src/lib/content/import-csv.test.ts`, `src/lib/imports/csv.ts`, `src/lib/imports/csv.test.ts`, `src/lib/imports/csv-preview.ts`, `src/lib/imports/csv-preview.test.ts`, `src/lib/imports/word/catalogs.ts`, `src/lib/imports/word/types.ts`, `src/lib/imports/word/general.ts`, `src/lib/imports/word.test.ts`, `src/app/api/admin/importaciones/csv/route.ts`, `src/app/api/admin/importaciones/csv/route.test.ts`, `src/lib/content/public-catalog.ts`, `src/lib/content/public-catalog.test.ts`, `src/lib/content/public-catalog-params.ts`, `src/lib/content/public-catalog-params.test.ts`, `src/lib/content/public-detail.ts`, `src/lib/content/public-detail.test.ts`, `src/lib/content/home-demo.ts`, `src/app/api/programas/[codigo]/route.test.ts` and `docs/specs/002-modelo-contenido/api.md`.
- Other consumers: `src/lib/operations/rows.ts`, `src/lib/documents/program.ts`, `src/lib/documents/program-fixture.ts`, `src/lib/documents/render.test.ts`, `src/app/admin/programas/actions.ts` and `src/app/admin/programas/actions.test.ts`.

**Interfaces:** Publish the agreed names/types to Task 5 before implementation. `ProgramJson.destination: string | null`, `flightLabel: FlightLabel | null`, omit `category`, preserve `hotels[].category`. Keep the `{ data: ProgramJson }` wrapper. Carry optional ISO2, logo URL and logo background with the display records outside the JSON contract. Use one shared title formatter for preview and writes. New catalog query fields `desde`/`hasta` are optional normalized civil dates, with range validation exposed to the form. The program CSV keeps `destino` optional text and rejects the obsolete `categoria` header before preview.

- [ ] Land R2 server validation and versioned visual slot writes as a standalone media patch on the pre-migration schema. Apply validation to edited resource values while preserving unrelated edits to legacy records. Reuse the Task 2 resolver contract and existing media authorization and bindings. This step precedes Wave B and can be verified with Wave A.
- [ ] Inventory the post-load data and prove backup restore. Rehearse expansion, idempotent backfill, zone preservation, flight review, version changes and audit. Gate contract on inventory reconciliation and P3.
- [ ] Update schema and write/read consumers together. Publish Open/API examples and the CSV contract. Exercise seeded draft, published and retired rows, conflict handling, invalid/stale previews, documents and Operaciones.
- [ ] Add date parsing, URL round trip and predicates against currently eligible departures, including range plus month on the same departure. Keep filtering/query volume within the existing target.
- [ ] Document the single-instance maintenance sequence, cache invalidation, checks and rollback. Prepare the migration deployment for authorization after 011, with rehearsed SQL in an isolated DB.

### Task 5 · Catalog, tables and CMS UI (R4–R7, R9, R10)

**Files (exclusive):** `src/app/page.tsx`, `src/app/page.test.tsx`, `src/app/programas/[codigo]/page.test.tsx`, `src/components/programs/catalog-filters.tsx`, `src/components/programs/catalog-filters.test.tsx`, `src/components/programs/program-card.tsx`, `src/components/programs/program-card.test.tsx`, `src/components/programs/program-detail.tsx`, proposed local `public/flags/` assets and license, `src/app/admin/catalogos/_catalogos/editor.tsx`, `src/app/admin/catalogos/[tipo]/page.tsx`, `src/app/admin/catalogos/catalogos.test.tsx`, `src/app/admin/programas/[id]/_editor/general.tsx`, `src/app/admin/programas/[id]/_editor/editor.tsx`, `src/app/admin/programas/[id]/_editor/word-dialog.tsx`, `src/app/admin/programas/[id]/_editor/word-dialog.test.tsx`, `src/app/admin/programas/[id]/_editor/editor-fixtures.ts`, `src/app/admin/programas/[id]/_editor/editor.test.tsx`, `src/app/admin/programas/[id]/page.tsx`, `src/app/admin/programas/_programas/card.tsx`, `src/app/admin/programas/_programas/new.tsx`, `src/app/admin/programas/_programas/new.test.tsx`, `src/app/admin/programas/page.test.tsx`, `src/app/admin/_components/import-csv-dialog.tsx`, `src/app/admin/_components/import-csv-dialog.test.tsx`, `src/app/admin/_inicio/controles.tsx`, `src/app/admin/page.tsx`, `src/app/admin/page.test.tsx`, `src/app/admin/operaciones/programas/_programas/program-catalog.tsx`, `src/app/admin/operaciones/consolidado/_consolidado/consolidated.tsx`, `src/app/admin/operaciones/consolidado/_consolidado/consolidated.test.tsx` and `src/app/admin/operaciones/salidas/[id]/[[...vista]]/_ficha/views/data.tsx`.

**Interfaces:** Consume Task 4's query values, range errors, media metadata and editor/Word/CSV types. Reuse `CatalogFilters`, `ProgramCard`, `BlockField` and `CatalogEditor`. Coordinate acceptance tests in `program-detail.test.tsx` through Task 2's ownership.

- [ ] Wire the visual resource into the existing CMS editor as a standalone patch under the current schema, using the interfaces from Tasks 2 and 4. Integrate with Task 2 ahead of the schema rollout.
- [ ] Implement the accessible date popover and no-JS form. Verify one-sided and reversed inputs, empty state, pagination reset, sharing and keyboard.
- [ ] Import the reviewed SVG subset and license from the approved source. Render local ISO2 flags and uploaded logos without hotlinking. Review all table, card and detail name renderers in the affected routes.
- [ ] Update General, quick create, import previews and Catálogos to match the data contract. Verify saved title preview, text destination, flight choices, hotel category and removal of program category. In Inicio, `src/app/admin/_inicio/salidas.tsx` and `src/app/admin/_inicio/exportar.tsx` are also exclusive to this task. Keep the exported Destino column and remove its separate filter.
- [ ] Capture the specified viewport states and check media dimensions, focus and legibility. If approved R11 needs performance edits outside these files, allocate those paths to this worker or Task 4 after tracing the measured bottleneck.

### Task 6 · Integrated QA and handoff (R1–R10 and provisional R11)

**Files (exclusive):** none. Report in the task thread and keep captures, traces and migration inventory outside the repo. Return findings to the owner of each path.

**Interfaces:** Compare the same fixture across CMS, public detail, catalog, JSON, documents and Operaciones. Receive the reviewed CSV/Word samples, migration rehearsal evidence, flag-license evidence and independent-fix diff.

- [ ] Verify Wave A separately so hero, embeds, document links and WhatsApp can land ahead of the migration.
- [ ] Run targeted suites, `npm run lint`, `npm run typecheck` and applicable `npm run check`/`npm run build` with the test database and current project setup.
- [ ] Verify Wave B across all surfaces and approved widths, simulate opening pre-cutover editors, compare counts and check rollback evidence. Reconcile 007 and 020 follow-up checks with their branches without merging.
- [ ] Collect individual mobile LCP values and comparable medians. Verify deferred external embeds, stable media sizing, bounded requests and correct date UI. Publish route, fixture, profile, traces, SHA, open items and a verdict using the project severities.

## Review Focus

1. **Public actions:** hero focus, display fallback, real player load only after explicit intent, 007 integration seam, download behavior and continued navigation.
2. **Data integrity:** loaded drafts, published values, retained zones and hotel categories, exact labels, migration repeatability, honest rollback and stale saves.
3. **Consumer compatibility:** legacy CSV rejection, Word preview, JSON and 020 contract, document projections and Operaciones.
4. **Settings:** evidenced WhatsApp cause, exact CRM format, invalid or concurrent settings writes, public cache and audit.
5. **Responsive and performance evidence:** required widths, keyboard, screen reader, mobile LCP in both routes and steady filter query time.
