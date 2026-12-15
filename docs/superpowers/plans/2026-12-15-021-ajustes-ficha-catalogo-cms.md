# Spec 021 · Program Page, Catalog and CMS Adjustments — Implementation Plan

> Use superpowers:executing-plans for implementation and superpowers:verification-before-completion for evidence. UI workers also use impeccable.

**Status:** Draft for owner review, 2026-12-15.

**Goal:** Improve program media and catalog filtering, repair the WhatsApp settings flow, and update the program model and its consumers after the initial draft load.

**Architecture:** Wave A delivers gallery controls, resource embeds, document links, and the WhatsApp fix independently of the data rollout. Wave B changes the program schema, read/write contracts, imports, dates, and flags. 007 and 020 remain on hold. The release follows the 011 initial load into `develop`, then 021.

**Tech stack:** Next.js 16 App Router, React, TypeScript, Tailwind v4, Drizzle/PostgreSQL 18, R2 and Vitest. Use the current component and server patterns and local SVG assets subject to ADR-013.

**Spec:** [Specification](../../specs/021-ajustes-ficha-catalogo-cms/spec.md), [UX](../../specs/021-ajustes-ficha-catalogo-cms/ux.md) and [draft ADR-013](../../arquitectura/adr/ADR-013-banderas-iso2.md).

## Global constraints

- Start implementation after spec approval, which also confirms P3 and P5. P1, P2 and P4 are settled. Obtain Board approval of ADR-013 before adding the flag assets.
- Merge each Wave A PR into `develop` after its own evidence is accepted. All Wave A PRs merge before Wave B is dispatched. Then open one coordinated Wave B PR for the data and UI changes, with the 011 initial load and merged Wave A as its baseline.
- Ownership is exclusive among active tasks. If Wave B needs a file changed by Wave A, the assignee takes ownership on the merged baseline. Wave A does not require any Wave B patch, task or migration.
- Use codebase-memory `search_graph`, `get_code_snippet` and `trace_path` before edits, and `detect_changes` afterward. Use the explicitly owned paths. For a newly discovered shared consumer, record it and transfer ownership before editing it.
- Use synthetic fixtures, the [runbook](../../ops/runbook.md) and a dedicated PostgreSQL 18 database. Run DB suites as `npm test -- --hookTimeout=60000 --testTimeout=60000 <paths>`. Preserve CI thresholds, permissions, optimistic locking, audit and public cache invalidation.
- Keep rollback evidence and inventory exports outside the repo. Use the integrated Codex browser for web verification. Check public at 360/768/1280/1440 and CMS at 1280/1440.

| Task | Worker | PR and dependencies |
|---|---|---|
| 1 · Hero | Codex `gpt-6.3-astra` high, impeccable | Own Wave A PR. Approved R1. |
| 2 · Embeds and new-tab links | Backend: Codex `gpt-6.2-sol` high. UI: Codex `gpt-6.3-astra` high, impeccable. | Own Wave A PR. Approved R2/R3 including P1 and P5. The backend and UI slices are included in this PR. |
| 3 · WhatsApp | Codex `gpt-6.2-sol` high | Own Wave A PR. Approved R8. |
| 4 · Data, imports and query contracts | Codex `gpt-6.2-sol` high | Wave B PR. All Wave A PRs merged, 011 load in `develop` and approved R4–R7/R9/R10. |
| 5 · Catalog, tables and CMS UI | Codex `gpt-6.3-astra` high, impeccable | Same Wave B PR. Task 4 interfaces and ADR-013 approval for local SVGs. |
| 6 · QA and release evidence | Codex `gpt-6.2-sol` high | Per-PR evidence for Tasks 1, 2 and 3, then integrated evidence for the Wave B PR. |

## Wave A · Independent PRs

### Task 1 · Hero controls (R1)

**Files (exclusive):** `src/components/programs/detail/gallery.tsx` and `src/components/programs/detail/gallery.test.tsx`.

**Interfaces:** Keep the Gallery props, initial media priority and GalleryDialog behavior. Thumbnail activation updates inline selection. An explicit zoom action opens the dialog at the current index.

- [ ] Reuse the existing hero, thumbnails and modal for one active index, previous/next and selection. Cover first/last, single item, media type and keyboard navigation.
- [ ] Verify focus restoration, labels and announcements. Capture the small and wide layouts. Check that switching images does not add another preload.

### Task 2 · Embed flow and document links (R2, R3)

**Files (exclusive):**

- Backend: `src/lib/content/embed.ts`, `src/lib/content/embed.test.ts`, `src/lib/content/programs.ts`, `src/lib/content/programs.test.ts`, `src/lib/media/program-media.ts`, `src/lib/media/program-media.test.ts`, `src/app/admin/programas/actions.ts`, `src/app/admin/programas/actions.test.ts`, `src/app/admin/medios/actions.ts` and `src/app/admin/medios/actions.test.ts`.
- UI: `src/components/programs/visual-resource.tsx`, `src/components/programs/visual-resource.test.tsx`, `src/components/programs/program-detail-sections.tsx`, `src/components/programs/action-bar.tsx`, `src/components/programs/action-bar.test.tsx`, `src/components/programs/program-detail.test.tsx`, `src/app/admin/programas/[id]/_editor/block-4.tsx`, `src/app/admin/programas/[id]/_editor/blocks-4-6.test.tsx`, `src/app/admin/programas/[id]/_editor/editor.tsx` and `src/app/admin/programas/[id]/_editor/editor.test.tsx`.

**Interfaces:** Establish the resolver and versioned save result between the backend and UI slices of Task 2. Keep the stored `embedUrl` and visual image slot. Use the shared resolver and facade for provider selection, MP4, local intent and fallback. Existing public card links already open external booking/document targets in new tabs. Verify them in this PR.

- [ ] Reproduce the legacy hero fallback and cover supported-provider, image-only, MP4, hidden and invalid cases. Verify mode switches with existing visual image and reel values. Use official provider endpoints.
- [ ] Validate edited resource URLs and save visual slot changes on the current schema with the existing permissions and version check. Save each mode consistently and preserve unrelated edits to legacy records. Verify conflict and legacy URL cases.
- [ ] Wire Block 4 editing and the public facade in the same PR. Verify a loaded program with video in `embedUrl`, the Gallery-only reel placement, loading/error states and zero provider requests before activation. Include the 007 integration seam in the handoff.
- [ ] Apply new-tab behavior to downloads and external resource links while preserving their response headers and native actions. Exercise generated and attached Word/PDF, external digital content and the internal anchors.

### Task 3 · WhatsApp commercial settings (R8)

**Files (exclusive):** `src/lib/content/settings.ts`, `src/lib/content/format.ts`, `src/lib/content/format.test.ts`, `src/app/admin/catalogos/actions.ts`, `src/app/admin/administracion/_administracion/settings.tsx`, `src/app/admin/administracion/page.test.tsx` and new `src/lib/content/settings.test.ts` if a focused DB test is needed.

**Interfaces:** Keep the settings singleton, `settings.write`, versioned mutation and public cache invalidation. Share the normalization rule between the CMS preview and server validation. Distinguish WhatsApp validation, other field errors, conflicts and forbidden. Store digits and build `wa.me` with the existing program message. The CRM receives conversations at that number through WhatsApp.

- [ ] Reproduce with a synthetic `api.whatsapp.com/send` URL including `phone` and `text`. Test all three accepted HTTPS hosts and paths, `+` and `00` numbers, Unicode spaces and invisible paste characters, spoofed hosts and HTTP, and the 9/10/15/16 digit boundaries after normalization.
- [ ] Verify the preview and field-specific messages, save, refresh, clear, stale update, another invalid setting, insufficient role and audit. Confirm only digits persist, pasted `text` is discarded and the rendered quote link uses the program message. Check the behavior of a previously stored local number without sending a real message.

## Wave B · Data and UI PR

### Task 4 · Data migration, imports and public read contracts (R4–R7, R9, R10)

**Files (exclusive):**

- Schema and rollout: `src/db/schema/catalog.ts`, `src/db/schema/taxonomy.ts`, `src/db/schema.test.ts`, proposed `drizzle/0015_program_adjustments_expand.sql`, `drizzle/0016_program_adjustments_contract.sql`, `drizzle/meta/_journal.json`, generated `drizzle/meta/0015_snapshot.json` and `drizzle/meta/0016_snapshot.json` when required by the current Drizzle workflow, and `docs/ops/runbook.md`. Confirm next numbers after the baseline is fixed.
- Writes and readers: `src/lib/content/programs.ts`, `src/lib/content/programs.test.ts`, `src/lib/content/catalogs.ts`, `src/lib/content/catalogs.test.ts`, `src/lib/content/editor.ts`, `src/lib/content/editor.test.ts`, `src/lib/content/blocks.ts`, `src/lib/content/clone.ts`, `src/lib/content/clone.test.ts`, `src/lib/content/delete.ts`, `src/lib/content/board.ts`, `src/lib/content/board.test.ts`, `src/lib/content/export.ts`, `src/lib/content/export.test.ts`, `src/lib/admin/audit.ts`, and proposed `src/lib/content/title-case.ts` and `src/lib/content/title-case.test.ts`.
- Import and public data: `src/lib/content/import-csv.ts`, `src/lib/content/import-csv.test.ts`, `src/lib/imports/csv.ts`, `src/lib/imports/csv.test.ts`, `src/lib/imports/csv-preview.ts`, `src/lib/imports/csv-preview.test.ts`, `src/lib/imports/word/catalogs.ts`, `src/lib/imports/word/types.ts`, `src/lib/imports/word/general.ts`, `src/lib/imports/word.test.ts`, `src/app/api/admin/importaciones/csv/route.ts`, `src/app/api/admin/importaciones/csv/route.test.ts`, `src/lib/content/public-catalog.ts`, `src/lib/content/public-catalog.test.ts`, `src/lib/content/public-catalog-params.ts`, `src/lib/content/public-catalog-params.test.ts`, `src/lib/content/public-detail.ts`, `src/lib/content/public-detail.test.ts`, `src/lib/content/home-demo.ts`, `src/app/api/programas/[codigo]/route.test.ts` and `docs/specs/002-modelo-contenido/api.md`.
- Other consumers: `src/lib/operations/rows.ts`, `src/lib/documents/program.ts`, `src/lib/documents/program-fixture.ts`, `src/lib/documents/render.test.ts`, `src/app/admin/programas/actions.ts` and `src/app/admin/programas/actions.test.ts`.

**Interfaces:** Publish the agreed names/types to Task 5 before implementation. `ProgramJson.destination: string | null`, `flightLabel: FlightLabel | null`, omit `category`, preserve `hotels[].category`. Keep the `{ data: ProgramJson }` wrapper. Carry optional ISO2, logo URL and logo background with the display records outside the JSON contract. Use one shared title formatter for preview and writes. New catalog query fields `desde`/`hasta` are optional normalized civil dates, with range validation exposed to the form. The program CSV keeps `destino` optional text and rejects the obsolete `categoria` header before preview.

- [ ] Inventory the post-load data and prove backup restore. Rehearse expansion, idempotent backfill, zone preservation, flight review, version changes and audit. Gate contract on inventory reconciliation and P3. Assert that loaded drafts keep Block 4 `embedUrl` and that departure quotas match before and after. The owner will correct provisional quotas outside the migration.
- [ ] Update schema and write/read consumers together. Publish the public JSON examples and CSV contract. Exercise seeded draft, published and retired rows, conflict handling, invalid/stale previews, documents and Operaciones.
- [ ] Cover every R7 example with table-driven and idempotency checks. Include `GRAN TOUR DE EUROPA (BY EXA)`, `EUROPA EXPRESS (MAD/MAD)`, `COREA (SEL)` and `CARIBE Y CON ANTILLAS MSC III`. Test whole-word Roman numerals and false positives such as `MI` and `MIX`, the five reviewed acronyms and brands, interior `by`, `4NTS` → `4nts`, the first word after a colon, accents, hyphens, apostrophes and `TÜRKİYE` → `Türkiye` without a combining dot. Cover preview/write agreement for CMS, CSV and Word. The initial load already applies the rule, so the migration has no title rewrite.
- [ ] Add date parsing, URL round trip and predicates against currently eligible departures, including range plus month on the same departure. Keep filtering/query volume within the existing target.
- [ ] Document the single-instance maintenance sequence, cache invalidation, checks and rollback. Prepare the migration deployment for authorization after 011, with rehearsed SQL in an isolated DB.

### Task 5 · Catalog, tables and CMS UI (R4–R7, R9, R10)

**Files (exclusive):** `src/app/page.tsx`, `src/app/page.test.tsx`, `src/app/programas/[codigo]/page.test.tsx`, `src/components/programs/catalog-filters.tsx`, `src/components/programs/catalog-filters.test.tsx`, `src/components/programs/program-card.tsx`, `src/components/programs/program-card.test.tsx`, `src/components/programs/program-detail.tsx`, proposed local `public/flags/` assets and license, `src/app/admin/catalogos/_catalogos/editor.tsx`, `src/app/admin/catalogos/[tipo]/page.tsx`, `src/app/admin/catalogos/catalogos.test.tsx`, `src/app/admin/programas/[id]/_editor/general.tsx`, `src/app/admin/programas/[id]/_editor/editor.tsx`, `src/app/admin/programas/[id]/_editor/word-dialog.tsx`, `src/app/admin/programas/[id]/_editor/word-dialog.test.tsx`, `src/app/admin/programas/[id]/_editor/editor-fixtures.ts`, `src/app/admin/programas/[id]/_editor/editor.test.tsx`, `src/app/admin/programas/[id]/page.tsx`, `src/app/admin/programas/_programas/card.tsx`, `src/app/admin/programas/_programas/new.tsx`, `src/app/admin/programas/_programas/new.test.tsx`, `src/app/admin/programas/page.test.tsx`, `src/app/admin/_components/import-csv-dialog.tsx`, `src/app/admin/_components/import-csv-dialog.test.tsx`, `src/app/admin/_inicio/controles.tsx`, `src/app/admin/page.tsx`, `src/app/admin/page.test.tsx`, `src/app/admin/operaciones/programas/_programas/program-catalog.tsx`, `src/app/admin/operaciones/consolidado/_consolidado/consolidated.tsx`, `src/app/admin/operaciones/consolidado/_consolidado/consolidated.test.tsx` and `src/app/admin/operaciones/salidas/[id]/[[...vista]]/_ficha/views/data.tsx`.

**Interfaces:** Consume Task 4's query values, range errors, media metadata and editor/Word/CSV types. Reuse `CatalogFilters`, `ProgramCard`, `BlockField` and `CatalogEditor`. Coordinate acceptance tests in `program-detail.test.tsx` through Task 2's ownership.

- [ ] Implement the accessible date popover and no-JS form. Verify one-sided and reversed inputs, empty state, pagination reset, sharing and keyboard.
- [ ] Import the reviewed SVG subset and license from the approved source. Render local ISO2 flags and uploaded logos without hotlinking. Review all table, card and detail name renderers in the affected routes.
- [ ] Update General, quick create, import previews and Catálogos to match the data contract. Verify saved title preview, text destination, flight choices, hotel category and removal of program category. In Inicio, `src/app/admin/_inicio/salidas.tsx` and `src/app/admin/_inicio/exportar.tsx` are also exclusive to this task. Keep the exported Destino column and remove its separate filter.
- [ ] Capture the specified viewport states and check media dimensions, focus and legibility. Verify that the merged Block 4 editor and visual resource fixture still work with the new program contract.

### Task 6 · QA and handoff (R1–R11)

**Files (exclusive):** none. Report in the task thread and keep captures, traces and migration inventory outside the repo. Return findings to the owner of each path.

**Interfaces:** Compare the same fixture across CMS, public detail, catalog, JSON, documents and Operaciones. Receive the reviewed CSV/Word samples, migration rehearsal evidence, flag-license evidence and independent-fix diff.

- [ ] Verify each Wave A PR against `develop` with the 011 baseline and current schema. Report its result before merge. Verify the combined Wave A baseline before Wave B starts.
- [ ] Run targeted suites, `npm run lint`, `npm run typecheck` and applicable `npm run check`/`npm run build` with the test database and current project setup.
- [ ] Verify Wave B across all surfaces and approved widths, simulate opening pre-cutover editors, compare counts, loaded `embedUrl` values and departure quotas, and check rollback evidence. Reconcile 007 and 020 follow-up checks with their branches without merging.
- [ ] For R11, record five cold-cache mobile 4G runs per route in `/` and a representative detail page before and after each wave, with matched fixture, environment, profile and location. Report individual runs, medians, TTFB, LCP element, waterfall and SHA. The median must not increase on either route. Report the pre-existing LCP remediation as separate work. Verify deferred external embeds, stable media sizing, bounded requests and correct date UI.

## Review Focus

1. **Public actions:** hero focus, display fallback, real player load only after explicit intent, 007 integration seam, download behavior and continued navigation.
2. **Data integrity:** loaded drafts with their Block 4 videos and provisional departure quotas, published values, retained zones and hotel categories, exact labels, migration repeatability, rollback and stale saves.
3. **Consumer compatibility:** legacy CSV rejection, Word preview, JSON and 020 contract, document projections and Operaciones.
4. **Settings:** pasted WhatsApp URLs, canonical digits, field messages, program-specific quote text, invalid or concurrent settings writes, public cache and audit.
5. **Responsive and performance evidence:** required widths, keyboard, screen reader, mobile LCP in both routes and steady filter query time.
