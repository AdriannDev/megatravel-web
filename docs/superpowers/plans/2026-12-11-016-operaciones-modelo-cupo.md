# Spec 016 · Operations model, rules and quota — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Use superpowers:test-driven-development in every task and superpowers:verification-before-completion before reporting.

**Goal:** Build the Operations data model and rules, make the public quota derive from Operations, and switch the CMS quota controls to Operations movements (spec 016). No Operations screens.

**Architecture:** Migration `0010` adds Operations tables. A new module `src/lib/operations/` holds pure rules (`rules.ts`) and transactional services (`quota.ts`, `bookings.ts`, `deadlines.ts`, `notes.ts`, `attachments.ts`, `alerts.ts`, `audit.ts`). Every service that changes the available seats calls one function that recalculates `departures.quota` inside the same transaction.

**Tech Stack:** Next.js 16, TypeScript, Drizzle + PostgreSQL 18, Vitest, `@aws-sdk/client-s3` + `@aws-sdk/s3-request-presigner` + `sharp` (already approved). No new dependencies.

**Spec:** `docs/specs/016-operaciones-modelo-cupo/spec.md`; ADR-008; design doc §4–§7.

## Global Constraints

- Use the codebase-memory MCP before planning (`search_graph`, `get_code_snippet`, `trace_path` on every writer/reader of `departures.quota`, `last_seats`, `last_seats_threshold`, `quota_reviewed_at`, `quota_history`, `state`). Read files only at located lines.
- Prototype reference (read-only): `prototipos-mega-web/operaciones-next/lib/operations.ts` @ `7ab149e`; copy its rules and limits exactly, except where spec 016 §3 and §7 say otherwise.
- Migrations `0000`–`0009` must not change. Today = date in `settings.timezone`.
- Never read or edit `.env*` (except `.env.example`), never print secrets, never edit lockfiles, no new dependencies.
- Checks: fast checks; DB tests `bash scripts/with-test-db.sh npx vitest run <paths> --hookTimeout=60000 --testTimeout=60000`; `npm run build`.
- Conventional Commits in English, imperative, no AI attribution. Do not push.

## Review Focus

1. Two concurrent bookings on the last seat must not both succeed (row lock on the departure or `version` check) — Task 2 test.
2. Cancelling a passenger must free exactly one seat and update the public quota and cache — Task 2 test.
3. Marketing must not read bookings, passengers, notes or attachments through any service — Task 2 and Task 4 tests.
4. A departure closed in Operations must not be publishable from the CMS, and reopening must republish only if its retirement date has not passed — Task 3 tests.
5. A program whose departures are all sold out must stay published after the nightly cron — Task 3 test.

---

### Task 1: Migration 0010 and schema (worker: Codex)

**Files:** `drizzle/0010_operaciones.sql` (+ meta), `src/db/schema/operations.ts` (create), `src/db/schema/catalog.ts`, `src/db/schema.ts`, `src/db/schema.test.ts`.

- [ ] Failing schema tests for every table, enum, check (`delta` sign by kind, ranges, lengths), FK `RESTRICT`, `departures.quota NOT NULL`, removed columns, and the data conversion (one `departure_operations` row per departure with `initial_quota = coalesce(quota, 0)`). Implement. `db:generate` no diff; `0000`–`0009` untouched. Commit `feat(db): add operations tables and derived quota`.

### Task 2: Operations rules and services (worker: Codex)

**Files:** create `src/lib/operations/{rules,quota,bookings,deadlines,notes,alerts,audit}.ts` and tests; modify `src/lib/content/permissions.ts` (spec §4 keys; remove `quotas.write`).

**Interfaces — Produces:**
- `rules.ts` (pure): `soldSeats`, `currentQuota`, `availableSeats`, `derivedStatus`, `isOperational`, `airDeadline`, `ptDeadline`, `alertLevel`, `alertsFor`, `showsLastSeats` — inputs are plain objects, `today: string` (YYYY-MM-DD).
- `quota.ts`: `recalculateQuota(tx, departureId, actorId): Promise<number>` (the only writer of `departures.quota`), `addMovement`, `updateOperation`, `setOperationalState`.
- `bookings.ts`: `createBooking`, `updateBooking`, `cancelBooking`, `addPassenger`, `updatePassenger`, `cancelPassenger`, `listBookings` (permission `bookings.view`).
- `deadlines.ts`, `notes.ts`, `alerts.ts` (`markAlertsRead(userId, keys)`), `audit.ts` (`recordAudit(tx, entry)`).
- Every mutating service: `version` check (ADR-005), permission check, one `operation_audit` row, cache invalidation when the quota or state changes.

- [ ] Failing tests: rule tables copied from the prototype (alert thresholds, status order, T/L calendar days with fixed `today`), validations and limits, spec R2/R3 scenarios, concurrency on last seat, per-role access. Implement. DB tests and fast checks green. Commit `feat(operations): add operations rules and services`.

### Task 3: CMS integration and cron (worker: Codex)

**Files:** `src/lib/content/{departures,batch,board,rules,delete,clone,export,public-catalog}.ts`, `scripts/retire-departures.ts`, `src/app/admin/{salidas,programas}/actions.ts`, `src/app/admin/_inicio/*`, `src/app/admin/programas/[id]/_editor/departures*`, tests.

- [ ] Failing tests for spec R4, R5, R6: required initial quota on manual/quick/duplicate creation; «Asignar cupo» and quota edit write a movement (`origin = 'cms'`) with reason; no `reviewQuota`/`quotaReviewedAt`/«Cupos por revisar»; publish guard while closed; cron keeps programs with only sold-out departures; delete with bookings → `conflict`; clone creates `departure_operations`. Implement (minimal UI changes in existing components). Checks green; `grep -rn "reviewQuota\|quotaReviewedAt" src` empty. Commit `feat(admin): drive CMS quota through operations`.

### Task 4: Private attachments (worker: Codex) — after ADR-008 approval and the private bucket variables exist

**Files:** `src/lib/operations/attachments.ts` (create) and test, `.env.example`.

- [ ] Failing tests with a mocked S3 client: type/size validation, resize to 1280 px JPEG q0.83, private key prefix, signed GET ≤ 300 s, `forbidden` without `bookings.view`, never the public bucket client. Implement. Commit `feat(operations): store attachments in private storage`.

## Order

T1 → T2 → T3; T4 after T2 once the bucket exists.
