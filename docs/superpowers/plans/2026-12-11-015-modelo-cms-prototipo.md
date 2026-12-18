# Spec 015 · CMS model aligned to the prototype — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Use superpowers:test-driven-development in every task and superpowers:verification-before-completion before reporting.

**Goal:** Migrate the CMS data model, domain, public contract and current screens to the prototype's model (spec 015 §2), without redesigning any screen.

**Architecture:** One additive-and-converting Drizzle migration `0009`, then domain modules in `src/lib/content` and `src/lib/media` updated field by field, then the public JSON and pages, then minimal form controls in the existing CMS screens.

**Tech Stack:** Next.js 16, React 19, TypeScript, Drizzle + PostgreSQL 18, Vitest. No new dependencies.

**Spec:** `docs/specs/015-modelo-cms-prototipo/spec.md`; design `docs/superpowers/specs/2026-12-11-prototipo-fidelidad-y-operaciones-design.md`.

## Global Constraints

- Use the codebase-memory MCP before planning: `search_graph` before grep/reading, `get_code_snippet` for exact source, `trace_path` for every caller of a column or function you change. Read files only at the lines the graph located.
- Prototype reference (read-only): `C:\Users\KelingMireyaMachacua\prototipos-mega-web` @ `7ab149e`. Exceptions: prices always USD; airline and origin stay on the program.
- Migrations `0000`–`0008` must not change. Current data is fictitious; conversions may reset values.
- Quota, last seats, quota review and operational state are out of scope (spec 016).
- No visual redesign: new form controls reuse the existing components and `cms-*` tokens; accessibility as today (labels, 44 px targets, focus visible).
- Never read or edit `.env*` (except `.env.example`), never print secrets, never edit lockfiles, no new dependencies.
- Checks: `npm run lint && npm run typecheck && npm run dup && npm run knip`; DB tests `bash scripts/with-test-db.sh npx vitest run <paths> --hookTimeout=60000 --testTimeout=60000`; `npm run build`.
- Conventional Commits in English, imperative, no AI attribution, no Co-Authored-By. Do not push.

## Review Focus

1. A departure on its exact retirement day must still be visible (and retired the next day) in both `UTC` and `America/Lima` — Task 2 tests.
2. Editing a shared tour in the catalog must change every program using it, and deleting it while in use must be a `conflict` — Task 2 tests.
3. A promotion with no dates must count as active today and never expire — Task 2 tests.
4. The public JSON must not leak internal UUIDs or removed fields after the contract change — Task 3 `toStrictEqual` tests.
5. Ventas, Reservas and Marketing must not get edit controls for program fields they cannot write (spec 014 matrix) in the new form controls — Task 4 tests.

---

### Task 1: Migration 0009 and schema (worker: Codex)

**Files:** Create `drizzle/0009_modelo_prototipo.sql` (+ meta). Modify `src/db/schema.ts`, `src/db/schema/{catalog,taxonomy,media}.ts`. Test `src/db/schema.test.ts`.

**Interfaces — Produces:** Drizzle tables/columns exactly as spec §2: `programZones`, `destinations`, `programCardPromotions`, `programOptionalTours`; columns `programs.{destinationId, categoryId, bookingUrl, descriptionUrl, reelUrl, reelCaption, hotelNotes, rateNotes, supplementNotes, useGlobalConditions, legalNotice, relatedSubtitle}`, `departures.{retirementLeadDays, priceCondition, priority}`, `promotions.name`, `banners.alt`, `countries.cities`, `airlines.logoBg`, `tourCatalog.{city, mediaAssetId}`, `settings.{contactLabel, defaultConditions, defaultHotelNotes, defaultRateNotes, defaultSupplementNotes}`; enum `banner_slot` values `hero|rompetrafico|fin_catalogo|fin_catalogo_contador|popup`; removed columns per spec §2.

- [ ] **Step 1:** Write failing tests in `schema.test.ts`: each new table/column/check/FK/default exists; conversion cases on a DB migrated to `0008` with seed rows (`inicio_grilla` positions 1 and 2 → `fin_catalogo` / `fin_catalogo_contador`; `zone_id` → `program_zones` position 1; `retirement_lead_days` copied to departures; `label` → `promotions.name`; `title` → `banners.alt`; countdown only allowed in `fin_catalogo_contador`).
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement schema and hand-written SQL conversion in `0009` (generate with `npm run db:generate`, then add the data `UPDATE`/`INSERT` statements in order). **Step 4:** Run tests → PASS; `db:generate` → no changes; `git diff --stat -- drizzle/000[0-8]_*` → empty.
- [ ] **Step 5:** Fix only the type errors that block compilation by the smallest edits (temporary), listing them for Tasks 2–4. **Commit** `feat(db): align CMS schema with the prototype model`.

### Task 2: Domain rules and modules (worker: Codex)

**Files:** `src/lib/content/{rules,programs,departures,batch,blocks,catalogs,promotions,clone,delete,completeness,board,editor,settings*}.ts`, `src/lib/media/{banners,rules}.ts`, `scripts/retire-departures.ts`, and their tests.

**Interfaces — Consumes:** Task 1 schema. **Produces:** `retirementDate(departure: { date: string; retirementLeadDays: number }): string`; `isDepartureAvailable` using departure lead days and "visible on the retirement day"; parsers/savers accepting the new fields; shared-tour functions `linkOptionalTour(programId, tourId, position)`, `listProgramTours(programId)`; promotion `isPromotionActive` with nullable dates.

- [ ] **Step 1:** Failing tests for spec R2 (boundary day, both TZ), R3 (each field validation, `version` conflict, role `forbidden`, shared tour propagation, tour in use → `conflict`, undated promotion active, card promotion must be assigned to a non-retired departure), R4 (clone copies and clears card promotions; new program copies settings defaults).
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement module by module. **Step 4:** DB tests for `src/lib` and `scripts` → PASS; fast checks exit 0.
- [ ] **Step 5: Commit** `feat(content): apply the prototype model to CMS domain rules`.

### Task 3: Public contract and pages (worker: Codex)

**Files:** `src/lib/content/{export,public-catalog,public-catalog-params,public-detail,home-demo}.ts`, `src/app/api/programas/**`, `src/components/programs/*`, `src/components/promo/*`, `src/app/page.tsx`, `src/app/programas/[codigo]/*`, tests.

**Interfaces — Consumes:** Task 2 domain. **Produces:** `ProgramJson` per spec R5.

- [ ] **Step 1:** Failing `toStrictEqual` tests for the new `ProgramJson` (`export.test.ts`, API route tests); catalog tests for zone filters over all zones, «Destacados» by `priority` descending, banner slots `fin_catalogo`/`fin_catalogo_contador`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement; keep markup and classes unchanged (zone shown = first zone). **Step 4:** DB tests `src/app src/lib src/components` → PASS; `npm run build` exit 0.
- [ ] **Step 5: Commit** `feat(web): serve the prototype model in the public contract`.

### Task 4: Minimal CMS form controls (worker: Codex)

**Files:** `src/app/admin/programas/[id]/_editor/*`, `src/app/admin/_inicio/{alta,edicion,lote}.tsx`, `src/app/admin/promociones/_promociones/*`, `src/app/admin/banners/_banners/*`, `src/app/admin/catalogos/**` (including a `destinos` type), their actions and tests.

- [ ] **Step 1:** Failing tests per spec R7 for each new control (render, save, validation message) and per role (Producto/Administrador edit; Marketing per matrix; Ventas/Reservas read-only).
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement with existing field components (multi-select for zones and tours, list editors for notes and conditions). **Step 4:** `npm run check` equivalent (fast checks + DB tests for `src/app/admin`) → PASS; `npm run build` exit 0.
- [ ] **Step 5: Commit** `feat(admin): edit the prototype model fields in the CMS`.

## Order

T1 → T2 → T3 ∥ T4 (T3 and T4 touch different folders; both start from T2).
