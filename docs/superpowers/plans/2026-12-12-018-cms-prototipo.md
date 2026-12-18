# Spec 018 · CMS like the prototype — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Use superpowers:test-driven-development in every task and superpowers:verification-before-completion before reporting. UI tasks also use the impeccable skill (craft against the prototype, then its audit/polish pass).

**Goal:** Make the CMS screens look and behave like the prototype with role-aware controls (spec 018).

**Architecture:** T1 closes the small backend gaps (B1–B7) and T2 builds the UI kit and grid tokens, in parallel. Then T3 (Salidas y cupos), T4 (Programas and top bar) and T5 (Banners, Promociones, Catálogos, Automatizaciones) run in parallel with exclusive files. T6 (editor) starts after T3 because it reuses T3's restyled `InlineEdit` and `QuickAdd`; it may split into T6a (frame and sections 1–3) and T6b (sections 4–9).

**Tech Stack:** Next.js 16, React 19, Tailwind v4 tokens, lucide-react (ADR-007), Drizzle + PostgreSQL 18, Vitest + Testing Library. No new dependencies, no migrations.

**Spec:** `docs/specs/018-cms-prototipo/{spec,ux,brechas}.md`.

## Global Constraints

- Use the codebase-memory MCP before planning (`search_graph`, `get_code_snippet`, `trace_path`). Read files only at located lines.
- Prototype reference read-only @ `7ab149e`: `C:\Users\KelingMireyaMachacua\prototipos-mega-web\cms-prototipo\src\`; running at port 3000 (`operaciones-next`, `/admin`).
- Never read or edit `.env*` (except `.env.example`), never print secrets, never edit lockfiles, no new dependencies, no migrations.
- Permissions only through `can(action, role)` from `src/lib/content/permissions.ts`; server actions keep their guards.
- Checks: `npm run lint && npm run typecheck && npm run dup && npm run knip`; DB tests `bash scripts/with-test-db.sh npx vitest run <paths> --hookTimeout=60000 --testTimeout=60000`; `npm run build`.
- Visual QA app: `bash C:/Users/KelingMireyaMachacua/AppData/Local/Temp/claude/s/560748818542/scratchpad/bin/with-qa-db.sh npx next dev -p 31xx` on the throwaway QA database (migrate first with the same wrapper). Never print database URLs.
- Conventional Commits in English, imperative, no AI attribution. Do not push.

## Review Focus

1. Quota edits always create an Operations movement with a reason (R3).
2. Stale `version` on cell or batch edits → toast and refresh, no silent overwrite (R4).
3. Each control hidden for roles without the permission; delete only for Administrador (R2).
4. Sold-out and Operations-closed departures shown with their chips; closed ones cannot be published (R5).
5. Accessibility of the Excel grid (R9).

---

### Task 1: Backend gaps B1–B7 (worker: Codex) — wave 1

**Files (exclusive):** `src/lib/content/{board,batch,editor,completeness,promotions}.ts` (+tests), `src/lib/media/banners.ts` (+test), new media picker query/action in `src/lib/media/*` (+tests), `src/app/admin/salidas/actions.ts` (+test).
- [ ] B1–B7 per spec §3 with domain and per-role action tests. Commit `feat(content): add CMS data for the prototype screens`.

### Task 2: UI kit and grid tokens (worker: Claude Opus, medium, impeccable) — wave 1

**Files (exclusive):** `src/app/admin/_ui/**` (new, +tests), `src/app/globals.css` (additive grid tokens and `.mt-excel-grid*` CSS), `src/app/admin/_shell/shell.tsx` (mount `Toaster`).
- [ ] UX2 and UX3 pieces with tests. Commit `feat(admin): add the prototype UI kit and grid styles`.

### Task 3: Salidas y cupos (worker: Claude Opus, medium, impeccable) — wave 2, after T1 and T2

**Files (exclusive):** `src/app/admin/page.tsx` (+test), `src/app/admin/_inicio/**` (incl. `InlineEdit`, `QuickAdd`).
- [ ] Spec §2 row 1, R3–R6, R9. QA screenshots `qa/salidas-*`. Commit `feat(admin): restyle departures and quotas like the prototype`.

### Task 4: Programas and top bar (worker: Claude Opus, medium, impeccable) — wave 2

**Files (exclusive):** `src/app/admin/programas/page.tsx` (+test), `src/app/admin/programas/_programas/**`, `src/app/admin/_shell/{top-bar,search}.tsx`, `src/app/admin/_shell/shell.test.tsx`.
- [ ] Spec §2 rows 2 and 8, R8. QA `qa/programas-*`. Commit `feat(admin): show programs as prototype cards`.

### Task 5: Banners, Promociones, Catálogos, Automatizaciones (worker: Claude Opus, medium, impeccable) — wave 2

**Files (exclusive):** `src/app/admin/{banners,promociones,catalogos,automatizaciones}/**` (actions only for tests or the picker wiring).
- [ ] Spec §2 rows 4–7, R7. QA `qa/{banners,promociones,catalogos}-*`. Commit `feat(admin): restyle banners, promotions and catalogs like the prototype`.

### Task 6: Program editor (worker: Claude Opus, medium, impeccable) — wave 3, after T3

**Files (exclusive):** `src/app/admin/programas/[id]/**`; at the very end, remove `--color-cms-*` from `globals.css` if unused (R10).
- [ ] Spec §2 row 3, D3, R8. QA `qa/editor-*`; write `docs/specs/018-cms-prototipo/qa.md` consolidating all tasks. Commit `feat(admin): rebuild the program editor like the prototype`.

## Order

(T1 ∥ T2) → (T3 ∥ T4 ∥ T5) → T6. Final: full DB suite, build, QA report.
