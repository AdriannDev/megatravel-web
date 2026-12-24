# Spec 017 · Public web like the prototype — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Use superpowers:test-driven-development in every task and superpowers:verification-before-completion before reporting. UI tasks also use the impeccable skill (craft against the prototype reference, then its audit/polish pass).

**Goal:** Make `/` and `/programas/[codigo]` look and behave like the prototype with real data (spec 017).

**Architecture:** T1 extends the data layer (catalog filters and search index, `PublishedProgramDetail`, `settings.general_terms_url`) and adds shared foundations (tokens, `PublicShell variant="detail"`, date formatter). Then T2 (home) and T4 (detail interactive islands) run in parallel with exclusive file ownership; T3 (detail sections) starts after T4 and integrates its components.

**Tech Stack:** Next.js 16 (Server Components by default, small Client Component islands), Tailwind v4 tokens, lucide-react (ADR-007), Drizzle + PostgreSQL 18, Vitest + Testing Library. No new dependencies.

**Spec:** `docs/specs/017-web-publica-prototipo/{spec,ux,brechas}.md`.

## Global Constraints

- Use the codebase-memory MCP before planning (`search_graph`, `get_code_snippet`, `trace_path`). Read files only at located lines.
- Prototype reference (read-only) @ `7ab149e`: `C:\Users\KelingMireyaMachacua\prototipos-mega-web`. The gap report `brechas.md` gives file:line for every element. Run it with `npm run dev` in `operaciones-next` (port 3000) for visual comparison when needed.
- Never read or edit `.env*` (except `.env.example`), never print secrets, never edit lockfiles, no new dependencies. Migrations `0000`–`0010` must not change.
- `ProgramJson` and `GET /api/programas/[codigo]` must not change.
- Checks: `npm run lint && npm run typecheck && npm run dup && npm run knip`; DB tests `bash scripts/with-test-db.sh npx vitest run <paths> --hookTimeout=60000 --testTimeout=60000`; `npm run build`.
- Conventional Commits in English, imperative, no AI attribution. Do not push.

## Review Focus

1. Removed filter params (`desde`, `hasta`, `destino`, `duracion`) are ignored, not errors; canonical URLs stay stable.
2. Search finds a program by city, country, zone, destination, airline name or IATA, cruise line.
3. Sold-out departures never appear; quota number only when `quota_visible`.
4. Dialogs, carousels, sticky nav and mobile bar meet UX4–UX8 (keyboard, focus return, 44 px, reduced motion).
5. API response unchanged (`toStrictEqual`).

---

### Task 1: Data contract and foundations (worker: Codex)

**Files (exclusive):** `drizzle/0011_terminos_generales.sql` (+ meta), `src/db/schema/catalog.ts`, `src/db/schema.test.ts`, `src/lib/content/{public-catalog-params,public-catalog,public-detail,format,settings*}.ts` (+tests), `src/lib/media/program-media.ts` (+test, if tour images go there), `src/app/admin/catalogos/_catalogos/settings.tsx` and its action (+test), `src/app/globals.css`, `src/components/public/site-shell.tsx` (+test).

- [ ] Filters per spec D1 (params, validation, facets, `matchesFilters`, canonical href; removed params ignored). Search index per D2 (add airline IATA and cruise line; keep existing fields).
- [ ] `PublishedProgramDetail`: `countries {name, iso2, flagUrl}`, `airlines {name, iata, logoUrl, logoBg}`, tours `{…, city, imageUrl}`, related up to 8 by any shared zone, `generalTermsUrl`. Flag fallback per spec §4.
- [ ] Migration `0011`: `settings.general_terms_url` text null, HTTPS validated by the settings parser; CMS Configuración field.
- [ ] Tokens (`--color-detail-*` for departure states, `--shadow-detail-*`, missing radii; home tone changes of spec §2) and `PublicShell variant="detail"` (home header and footer, skip link to `#detalle`, `/#catalogo`, no «Estamos cerca», full-width container). `formatDepartureDate` → «Lun 14 ene. 2027».
- [ ] Export the exact prop types T2–T4 use. Commit `feat(web): extend public contract and foundations for the prototype`.

### Task 2: Home (worker: Claude Opus, medium, impeccable)

**Files (exclusive):** `src/components/programs/{program-card,catalog-filters,catalog-icons}.tsx` (+tests), `src/app/page.tsx` (+test), `src/lib/content/{home-copy,home-demo}.ts`.

- [ ] Spec §2 and R1–R2 visible parts: card, filters UI (D1), pagination, texts, empty state, banners, traffic breaker rule, legal note, tones. Visual QA vs prototype at 360/768/1280 with screenshots in `docs/specs/017-web-publica-prototipo/qa/home-*`. Commit `feat(web): restyle the home like the prototype`.

### Task 4: Detail interactive islands (worker: Claude Opus, medium, impeccable) — parallel with T2

**Files (exclusive):** `src/components/programs/departures-calendar.tsx`, `src/components/programs/action-bar.tsx` (+tests), new `src/components/programs/detail/{dialog,gallery,program-nav,mobile-booking,detail-dialogs,carousel,experiences}.tsx` (+tests).

- [ ] Common `DetailDialog` (UX4) and `Carousel` (UX5); gallery + modal; sticky nav (UX7); mobile bar (UX8); itinerary, supplements, related and contact dialogs; calendar per R6/R7; experiences autoscroll; copy/share. Each component documented with its props at the top of the file. Commit `feat(web): add interactive pieces of the program page`.

### Task 3: Detail structure and sections (worker: Claude Opus, medium, impeccable) — after T4

**Files (exclusive):** `src/components/programs/{program-detail,program-detail-sections,visual-resource}.tsx` (+tests), `src/app/programas/[codigo]/{page,detail-focus}.tsx` (+tests).

- [ ] Spec §3 order and R4, R7–R9 using T1 data and T4 components; remove «Contacto comercial» and unused `ProgramCard variant="default"` usages; print styles (UX12); no-JS fallback (UX9). Visual QA vs prototype at 360/768/1280 in `qa/detail-*`; axe and keyboard report in `qa.md`. Commit `feat(web): rebuild the program page like the prototype`.

## Order

T1 → (T2 ∥ T4) → T3. Final: full DB suite, build, API `toStrictEqual`, QA report.
