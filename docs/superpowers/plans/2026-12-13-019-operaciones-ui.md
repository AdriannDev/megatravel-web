# Spec 019 · Operations screens — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Use superpowers:test-driven-development in every task and superpowers:verification-before-completion before reporting. UI tasks also use the impeccable skill (audit + polish against the prototype). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build every Operations screen of the prototype under `/admin/operaciones` on real data, with role-aware controls (spec 019).

**Architecture:** T1 adds the missing reads (B1–B4) and the all-or-nothing writes (B6) in `src/lib/operations/`; T2 builds the Operations frame (menu, breadcrumb, bell, shared pieces, alert tokens) in parallel. Then T3 (Dashboard + Ventas), T4 (Consolidado + `OperationEditor`) and T5 (Programas, Reservas, Alertas) run in parallel with exclusive files. T6 (departure detail) starts after T4 because it reuses `OperationEditor`. T7 is the consolidated QA. Views compute KPIs with pure functions over `OperationRow[]`, so a new statistic (by airline, advisor, agency) is one more function and one more chart.

**Tech Stack:** Next.js 16 App Router, React 19.3, Tailwind v4 (`--color-mt-*` tokens), lucide-react 0.511.0 (ADR-007), recharts 3.11.3 + react-is 19.3.0 (ADR-009, installed only in T3), Drizzle + PostgreSQL 18, Vitest + Testing Library. No migrations.

**Spec:** `docs/specs/019-operaciones-ui/{spec,ux}.md`, `docs/arquitectura/adr/ADR-009-graficos-recharts.md`; model rules in `docs/specs/016-operaciones-modelo-cupo/spec.md` §3.

## Global Constraints

- Use the codebase-memory MCP before planning (`search_graph`, `get_code_snippet`, `trace_path`); read files only at the located lines.
- Prototype read-only @ `7ab149e`: `C:\Users\KelingMireyaMachacua\prototipos-mega-web\operaciones-next\` (`app/admin/operaciones/`, `components/`, `lib/operations.ts`, `operations.css`); running with `npm run dev -- -p 3000` inside `operaciones-next`, route `/admin/operaciones`. Its data is mock (`lib/seed.ts`, localStorage, `DEMO_DAY`): never port the store, read real data on the server.
- Desktop only (D6): accept at 1280 and 1440 px, no page-level horizontal overflow; no 360/768 work.
- Default departures: today (America/Lima, `todayIn` from `src/lib/content/time.ts`) onwards; past ones only through the Consolidado «Desde/Hasta» filter and the detail URL (D8). Draft departures included with «No visible en web»; «Vista web» uses the public catalog criterion.
- Permissions only via `can(action, role)` (`src/lib/content/permissions.ts`): `operations.view`, `operations.write`, `operations.movements`, `operations.state`, `bookings.view`, `bookings.write`, `operations.alerts.read`. Marketing never receives booking or passenger data: hide and reject on the server. Server actions wrap `requireRole` literally (pattern `src/app/admin/salidas/actions.ts:18-26`; `src/app/admin/guard.test.ts` scans action files).
- Versions per ADR-005 and the 016 table: `departures.version` for `addMovement`/`createBooking`; `departure_operations.version` for operation data, state, notes, deadlines, attachments; booking/passenger own `version` otherwise. `conflict` → toast + `router.refresh()`.
- Every Operations action calls `revalidatePath("/admin/operaciones", "layout")` after success so all views, the bell and the menu counter refresh (R6); the 016 functions already invalidate the public catalog.
- No delete of bookings or passengers: cancel with reason. Reason required to close/cancel a departure and for movements.
- Reuse the 018 kit (`src/app/admin/_ui/*`: `PageHeader`, `AdminDialog`, `StatePill`, `useToast`, `styles.ts`) and `.mt-excel-*` grid; do not edit `_ui/*` (report gaps). Copy and icons as in the prototype; fonts DM Sans/Manrope (D3).
- Never read or edit `.env*` (except `.env.example`), never print secrets or database URLs. Only T3 adds dependencies (`npm install --save-exact recharts@3.11.3 react-is@19.3.0`); nobody else touches `package.json` or the lockfile. No migrations.
- Checks: `npm run lint && npm run typecheck && npm run dup && npm run knip`; DB tests `bash scripts/with-test-db.sh npx vitest run <paths> --hookTimeout=60000 --testTimeout=60000`; `npm run build`.
- Visual QA: `bash C:/Users/KelingMireyaMachacua/AppData/Local/Temp/claude/s/560748818542/scratchpad/bin/with-qa-db.sh npx next dev -p 32xx` on the throwaway QA DB (migrate first with the same wrapper; seed through the CMS/Operations or a throwaway script outside the repo). Screenshots `docs/specs/019-operaciones-ui/qa/<screen>-{1280,1440}-{proto,app}.png`.
- Conventional Commits in English, imperative, no AI attribution, no Co-Authored-By. Do not push.

## Review Focus

1. A Marketing session calling a bookings/passengers read or action, or opening `/reservas` or `/salidas/[id]/pasajeros` by URL → 403/redirect and no passenger fields in the payload (R2). Tests in T1 (`departureDetail` omits `bookings`), T5 and T6 (page + action per role).
2. Stale version inside a composite save (operation data with deadlines, booking with passengers) → `conflict`, nothing written (D9, R4). Tests in T1 `composite.test.ts`.
3. A departure dated yesterday (Lima) is absent from default lists and charts but its detail URL works; a departure today at 23:30 Lima is present (D8). Tests in T1 `rows.test.ts`.
4. Alert level changes from ámbar to roja after the user read the ámbar one → unread again; another user's reads do not count (R8). Tests in T1 `alert-list.test.ts`.
5. Signed attachment URLs are generated per request (≤ 300 s) and the detail page is dynamic, never cached (R7). Test in T6.

---

### Task 1: Operations reads and composite writes (worker: Codex) — wave 1

**Files (exclusive):** create `src/lib/operations/rows.ts`, `stats.ts`, `alert-list.ts`, `detail.ts`, `composite.ts` and their `*.test.ts`. Do not modify existing 016 functions' signatures (internal helpers may be extracted for reuse inside a transaction).

**Interfaces (produces):**
- `type OperationRow = { departureId: string; programId: string; mtpe: string; programName: string; zone: { id: string; name: string } | null; airline: { iata: string; name: string } | null; route: string; date: string /* YYYY-MM-DD */; days: number; nights: number; type: "bloqueo" | "tarifa_publicada"; opState: "abierta" | "reduccion" | "cerrada" | "anulada"; stateReason: string | null; initialQuota: number; guaranteed: number; sold: number; available: number; status: DerivedStatus; alertLevel: AlertLevel | null; airDeadline: string | null; ptDeadline: string | null; internalPrice: number | null; pt: string | null; ptQty: number | null; threshold: number; webVisible: boolean; webLabel: string; notesCount: number; attachmentsCount: number; departureVersion: number; operationVersion: number }` (`DerivedStatus`, `AlertLevel` from `rules.ts`).
- `listOperationRows(opts?: { from?: string; to?: string }): Promise<OperationRow[]>` — default `from = todayIn("America/Lima")`, sorted by date then MTPE; requires `operations.view` via `operationActor()`; `webVisible` uses the public catalog criterion (find it with `search_graph`, e.g. `public-catalog.ts`).
- `operationRowByDeparture(departureId: string): Promise<OperationRow | null>` — no date floor.
- Pure in `stats.ts`: `seatStats(rows)` → `{ progress: number; sold: number; current: number; free: number; urgent: number; exposed: number }` (prototype `lib/operations.ts` `seatStats`, «urgent» = black or red alerts); `monthlySeats(rows)` → `{ month: string; sold: number; available: number }[]`; `distribution(rows)` → `{ available: number; sold: number; closed: number; noQuota: number }`; `saleState(row)` → `"Venta completa" | "En venta" | "Sin ventas" | "Sin cupo"`; `monthKeys(rows)`; `filterMonth(rows, month?)`. Dashboard and Ventas use only `bloqueo` rows in operation, as the prototype.
- `listAlerts(userId: string, opts?: { level?: AlertLevel }): Promise<AlertItem[]>` with `type AlertItem = { key: string; departureId: string; mtpe: string; programName: string; date: string; label: string; dueOn: string | null; level: AlertLevel; daysLeft: number | null; sold: number; guaranteed: number; available: number; programType: string; read: boolean }` — built from `alertsFor` (016 rules: only `bloqueo` in operation with available > 0, key = departure + deadline + level, «sin fecha límite» when the air T/L is missing).
- `unreadAlerts(userId: string): Promise<{ count: number; urgentCount: number; latest: AlertItem[] }>` — `latest` max 5 (black, red, amber, gray with a due date), `urgentCount` = black + red (menu counter).
- `departureDetail(departureId: string): Promise<DepartureDetail | null>` with `row: OperationRow`, `movements` (date, kind, delta, reason, origin, author), `deadlines: DeadlineView[]` with `type DeadlineView = { id: string | null /* null for computed */; label: string; dueOn: string | null; level: AlertLevel | null; resolution: string | null; closedAt: string | null; version: number | null }` (stored deadlines plus the computed air T/L and PT), `notes`, `attachments` (signed URLs via `listAttachments`), and `bookings` only when the actor can `bookings.view` (else `undefined`).
- `saveOperation(input: SaveOperationInput): Promise<Result>` — one transaction: operation data (type, initial quota, threshold, internal price, PT, PT qty, lead days), state change with reason (retire/republish as `setOperationalState`), deadlines added/edited; checks `operationVersion`; permission `operations.write` (+ `operations.state` if the state changes).
- `saveBooking(input: SaveBookingInput): Promise<Result>` — one transaction: create or update a booking and add/update its passengers; checks `departureVersion` on create, booking/passenger versions on edit; permission `bookings.write`. `Result` = the 016 shape `{ ok: true } | { error: "forbidden" | "validation" | "conflict"; ... }`.

- [ ] Write failing DB tests: `rows.test.ts` (date floor with Lima today/yesterday, draft included with `webVisible=false`, numbers equal `rules.ts`), `stats.test.ts` (KPI values on a fixed fixture), `alert-list.test.ts` (Review Focus 4, levels, «sin fecha límite»), `detail.test.ts` (per role: marketing gets no `bookings`), `composite.test.ts` (Review Focus 2, retire on close, per-role forbidden).
- [ ] Implement until green; run the 016 suites (`src/lib/operations`) too.
- [ ] Checks, then commit `feat(operations): add the reads and composite writes for the Operations screens`.

### Task 2: Operations frame, bell and shared pieces (worker: Claude Opus, medium, impeccable) — wave 1

**Files (exclusive):** `src/app/admin/_shell/{navigation.ts,shell.tsx,sidebar.tsx,admin-topbar.tsx,shell.test.tsx}`, `src/app/admin/layout.tsx`, create `src/app/admin/operaciones/_ui/*` (KPI card `Metric`, `Panel`, `AlertLevelBadge`, `AlertTable` with tests), `src/app/admin/operaciones/_shell/notice-bell.tsx` (+test), `src/app/admin/operaciones/actions.ts` (`markAlertsReadAction`, +test), `src/app/globals.css` (additive `--color-mt-alert-{black,red,amber,gray}` tokens and their text pairs with AA contrast).

**Interfaces:**
- Produces: `OPERATIONS_NAVIGATION: NavGroup[]` (Dashboard `/admin/operaciones` exact, Consolidado, Programas, Reservas — hidden without `bookings.view` —, «Alertas de acción» with counter, «Venta de sillas»), footer «Volver al CMS»; the shell switches to it when `pathname` starts with `/admin/operaciones` (D10: conditional shell, CMS URLs unchanged); CMS menu gets an «Operaciones» entry; `operationsTrail(pathname)` → «CMS › Operaciones › [página]». `Metric({ label, value, detail, icon, tone? })`, `Panel({ title, actions?, children })`, `AlertTable({ rows: AlertItem[]; limit?: number })`, `AlertLevelBadge({ level, daysLeft })`.
- Consumes (after T1 is integrated; the orchestrator will tell you to merge `feat/019-operaciones-ui`): `unreadAlerts(userId)` for the bell and menu counter, `markAlertsRead(userId, keys)` from `src/lib/operations/alerts.ts`. Until then build the bell as a presentational component with props.

- [ ] Failing tests: navigation per role (Marketing has no Reservas), shell switch by pathname, breadcrumb, bell states (empty copy «Estás al día con tus avisos.», 5 rows, «Marcar como leídos», row click marks read and links to `/admin/operaciones/salidas/{id}/plazos`), action per role.
- [ ] Implement as in `shell.tsx`, `operations-notices.tsx`, `ui.tsx` and `operations.css` of the prototype; wire data after merging T1.
- [ ] Checks + screenshot of the frame at 1280; commit `feat(admin): add the Operations frame and notice bell`.

### Task 3: Dashboard and Ventas (worker: Claude Opus, medium, impeccable) — wave 2, after T1 and T2

**Files (exclusive):** `package.json` + lockfile (only `npm install --save-exact recharts@3.11.3 react-is@19.3.0`), create `src/app/admin/operaciones/page.tsx`, `_dashboard/*` (charts as client components loaded with `next/dynamic`, `ssr: false`, same-height placeholder), `ventas/page.tsx`, tests.
- [ ] Failing page tests (KPIs from `seatStats`, month filter, «Prioridades comerciales» with 7 rows, Ventas table with `saleState` and progress bar, empty states, textual chart summary) for the 5 roles.
- [ ] Implement per `dashboard.tsx`, `charts.tsx` (colors `#0049FC` sold, `#FF7420` available, legend toggles series, selectable donut segment with center total) and `operations-views.tsx:142-172`.
- [ ] Checks, screenshots 1280/1440 proto vs app; commit `feat(operations): add the Operations dashboard and seat sales`.

### Task 4: Consolidado and the operation editor (worker: Claude Opus, medium, impeccable) — wave 2

**Files (exclusive):** create `src/app/admin/operaciones/consolidado/{page.tsx,actions.ts,_consolidado/*}` and `src/app/admin/operaciones/_editors/operation-editor.tsx`, tests.

**Interfaces (produces):** `OperationEditor({ row: OperationRow; deadlines: DeadlineView[]; canEditState: boolean; onClose })` and `saveOperationAction(input)` (wraps `saveOperation`) — T6 reuses both. `toCsv(rows, columns): string` with `;`, UTF-8 BOM, formula-injection guard (`=`, `+`, `-`, `@`, tab, CR prefixed with `'`), file «Consolidado de salidas.csv».
- [ ] Failing tests: filters (visible, «Más filtros», «Columnas», «Limpiar filtros», count legend), sort + month separators, totals footer, CSV (R9: no passenger data, injection guard), editor per role (state + reason only with `operations.state`), conflict toast.
- [ ] Implement per `consolidated.tsx` and `editors.tsx:87-183`; sticky columns with `.mt-excel-*`; «Desde/Hasta» reads past departures through `listOperationRows({ from, to })` (D8).
- [ ] Checks, screenshots; commit `feat(operations): add the consolidated view and the operation editor`.

### Task 5: Programas, Reservas and Alertas (worker: Claude Opus, medium, impeccable) — wave 2

**Files (exclusive):** create `src/app/admin/operaciones/{programas/page.tsx,programas/[codigo]/page.tsx,reservas/page.tsx,alertas/page.tsx}` and their `_*` folders and tests.
- [ ] Failing tests: program catalog search (Programa, MTPE o zona) and alert counts; program detail rows and CMS links («Editar en CMS», «Nueva salida en CMS»; no «Simular salida» nor «Editar programa», D4); Reservas hidden and rejected for Marketing (Review Focus 1); Alertas level cards as filters and «En N días» / «Venció hace…».
- [ ] Implement per `operations-views.tsx:26-140`.
- [ ] Checks, screenshots; commit `feat(operations): add programs, bookings search and alerts`.

### Task 6: Departure detail (worker: Claude Opus, medium, impeccable) — wave 3, after T4

**Files (exclusive):** create `src/app/admin/operaciones/salidas/[id]/[[...vista]]/{page.tsx,actions.ts,_ficha/*}`, `src/app/admin/operaciones/_editors/{booking-editor,deadline-action-editor,movement-editor,cancel-dialog}.tsx`, tests. Reuses `OperationEditor` and `saveOperationAction` (T4).
- [ ] Failing tests: views `pasajeros` (default), `notas`, `movimientos`, `datos`, `plazos` (hidden tab); header and 4 cards; passengers table (15 columns) and side column; per-role controls (Marketing: no Pasajeros/Notas e imágenes, `notFound`/redirect by URL); booking save through `saveBooking` (conflict, cancel with reason, no delete); note add; image upload (JPG/PNG/WebP ≤ 5 MB → private JPEG) and signed URL per request with `dynamic` rendering (Review Focus 5); deadline action; movement with reason.
- [ ] Implement per `departure-detail.tsx` and `editors.tsx:234-358`.
- [ ] Checks, screenshots; commit `feat(operations): add the departure detail`.

### Task 7: QA (worker: Claude Opus, medium) — after T6

- [ ] Screenshots of every screen at 1280 and 1440 (proto vs app), keyboard pass and axe (0 violations target) as administrador, producto, marketing, reservas and ventas; page overflow 0 at both widths; live round trip on the QA DB: movement → web quota, close → retired, reopen → republished, booking with passengers, note, image (R2 private if reachable, else «no verificado»).
- [ ] Write `docs/specs/019-operaciones-ui/qa.md` (findings P0–P3, verdict per AGENTS.md); commit `docs(019): add the Operations QA report`.
