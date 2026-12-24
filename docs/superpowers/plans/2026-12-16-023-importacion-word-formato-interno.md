# Spec 023 · Word Import for the Internal Format — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:test-driven-development and superpowers:verification-before-completion for your own task.

**Goal:** The Word used internally for each program fills almost the whole program form, with the same review before saving.

**Architecture:** The reader (`src/lib/imports/word/`) keeps its package and XML layers. Section detection learns the internal headings, the tables produce new candidate blocks, the save layer accepts them and the dialog shows them. Task 1 fixes the shared types. Then tasks 2 and 3 run in parallel with disjoint files, then task 4, then QA.

**Tech stack:** Next.js 16, React 19, TypeScript, Drizzle, Vitest, fflate, saxes. No new dependencies, no migration.

**Spec:** [023](../../specs/023-importacion-word-formato-interno/spec.md)

## Global constraints

- Public repository: fixtures and tests use invented names, places and prices. Nothing from a real document.
- Deterministic rules only. Documents accepted today keep their result.
- Test first. DB suites with `bash scripts/with-test-db.sh npx vitest run <paths> --hookTimeout=60000 --testTimeout=60000`.
- Sensors: `npm run lint && npm run typecheck && npm run dup && npm run knip`, then `npm run build`.

## Shared types (task 1 creates them in `src/lib/imports/word/types.ts`)

| Block id | `data` | Permission |
|---|---|---|
| `supplements` | `WordRate[]` (`{ label, amount }`) | `rates.write` |
| `notes` | `{ kind: "tarifa" \| "suplemento"; body: string }[]` | `rates.write` |
| `departures` | `{ date: "YYYY-MM-DD"; priceDouble: number }[]` | `departures.write` |
| `tours` | `{ name: string; body: string; amount: number \| null }[]` | `programs.write` |
| `conditions` | `{ kind: "requisito" \| "condicion"; body: string }[]` | `programs.write` |

`WordGeneral` gains `origin?: string`. `WordHotel.country` may be an empty string. `WordIssue` accepts an optional `detail` with the values to show.

## Review focus

1. The legal text repeats «Itinerario», «Hoteles» and «Visitas» as headings: no block takes that text (task 1).
2. Departure table that crosses into the next year, and one with the same day a year later (task 2).
3. A single departure, or all with the same price: rates without supplements (task 2).
4. Importing twice into the same program: departures are not duplicated (task 3).
5. New program with hotels without country: the first save works (task 3).

## Task 1 · Types, sections, general data and itinerary (R1–R5)

**Files:** `src/lib/imports/word.ts`, `src/lib/imports/word/{types,sections,general,text,catalogs}.ts`, `src/lib/imports/word.test.ts`, new `src/lib/imports/word-internal.test.ts` and `src/lib/imports/fixtures/internal-format.ts`, minimal labels in `word-dialog.tsx`.

- [ ] Shared types with the new blocks as `No detectado`.
- [ ] Synthetic document with the internal structure, built in code and reusable by tasks 2 to 4.
- [ ] R1 to R5 with tests.

## Task 2 · Tables (R6–R11, R13)

**Files:** `src/lib/imports/word/tables.ts`, new `src/lib/imports/word/{fares,tours,conditions}.ts` as needed, `word.ts`, their tests and the synthetic document.

- [ ] Rates, supplements, notes, departures with year, tours, hotels without country and conditions.

## Task 3 · Saving (R9, R12, R14, R15)

**Files:** `src/lib/content/{blocks,departures,completeness}.ts`, `src/app/admin/programas/actions.ts`, `src/app/api/admin/importaciones/word/route.ts`, hotel country on the public page, and their tests.

- [ ] `prepareWordBlocks`, `saveWordDraft` and `saveWordProgramGroupAction` accept the new blocks.
- [ ] Departures as drafts with quota 0, skipping existing dates in the same transaction.
- [ ] Optional hotel country.

## Task 4 · Review dialog and editor (R4, R9, R10, R12, R14)

**Files:** `src/app/admin/programas/[id]/_editor/{word-dialog,editor,block-6,departures}.tsx`, `src/app/admin/programas/_programas/new.tsx` and their tests.

- [ ] New blocks with comparison, notices and selection, in a new and in an existing program.
- [ ] Hotels without country marked in the editor.

## Task 5 · QA

- [ ] Full suite, sensors, build, browser at 1280 and 1440 px, roles, private contrast with the three real documents (counts only), captures and `qa.md`.
