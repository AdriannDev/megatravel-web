# Spec 008 · Administration — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Use superpowers:test-driven-development in every task and superpowers:verification-before-completion before reporting. UI tasks also use the impeccable skill (audit + polish against the prototype). Steps use checkbox (`- [ ]`) syntax for tracking.

**Status: draft** (Estado: **borrador**, pending owner approval).

**Goal:** Build the «Administración» module with global settings and template restores, account management and a role-scoped change history (spec 008).

**Architecture:** T1 owns the migration, policy entries, settings, templates and history. T2 uses those contracts for account management and restricted sessions. T3 (Administration) and T4 (password change and editor integration) run in parallel after backend integration. T5 is conditional fidelity review; T6 is consolidated QA. One PR for the spec.

**Tech Stack:** Next.js 16 App Router, React 19.3, Tailwind v4 (`--color-mt-*` tokens), TypeScript, lucide-react (ADR-007), Drizzle + PostgreSQL 18, Vitest + Testing Library. One migration (`drizzle/0013_*`). No new dependencies.

**Spec:** [spec.md](../../specs/008-administracion/spec.md) and [ux.md](../../specs/008-administracion/ux.md); ADR-003 (authentication), ADR-005 (optimistic concurrency); design §4 and §9.

## Global Constraints

- Begin after owner approval and resolution of §7. Use codebase-memory (`search_graph`, `get_code_snippet`, `trace_path`) before changing code, read only the located lines and run `detect_changes` after edits.
- Prototype read-only @ `7ab149e`: `C:/Users/KelingMireyaMachacua/prototipos-mega-web/cms-prototipo/src/`. Use the referenced views and captures; keep mock users, mail and audit data in the prototype.
- Desktop only (D10): accept at 1280 and 1440 px with zero page-level horizontal overflow. Use the 018 kit, the editor's existing group save pattern and DM Sans/Manrope. Report any kit gap.
- Playwright is authorized for screenshots. Reuse Chromium from `C:/Users/KelingMireyaMachacua/AppData/Local/ms-playwright/chromium-1234/`. Keep browser binaries outside the repo and use synthetic accounts in all evidence.
- Apply `PERMISSIONS` and literal `requireRole` at protected boundaries. Use version checks from ADR-005 for settings and program restores; invalidate public caches only after a successful commit.
- Never read or edit `.env*` except `.env.example`, or print credentials. Use the runbook's test DB wrapper and an isolated PostgreSQL 18 test database. Preserve CI and use Node 24.

## Review Focus

1. Permission matrix (R2): Administrador accesses all tabs; Producto reads the authorized history; the other roles are denied through direct URL and action calls. User events and counts stay restricted.
2. Account lifecycle (R3–R4): pending sessions cannot call CMS actions or upload routes; revocation and concurrent last-admin changes stay atomic. Repeat bootstrap against an existing account and exercise explicit recovery.
3. Settings and templates (R5–R6): legacy redirect, stale settings/program versions, new program and clone behavior, live conditions, independent overrides, and updated public WhatsApp and notice.
4. History (R7): older and new events, readable actor/record, rollback and deletion behavior, combined filters and stable cursors. No secret, free-text Operations payload or private customer data in the response.
5. Desktop and AA (R1, R8): compare the three tabs, verify restore and credential workflows, keyboard, focus, and no page overflow at 1280 and 1440 px.

---

### Task 1: Settings, templates and history backend (worker: Codex `gpt-6.2-sol`, high) — wave 1

**Files (exclusive):** create `src/db/schema/administration.ts`, `src/lib/admin/audit.ts` and migration `drizzle/0013_administracion.sql` with rollback and `drizzle/meta/*`. Modify `src/db/{schema.ts,schema.test.ts,schema/catalog.ts}`, `src/lib/content/{permissions,settings,programs,blocks,batch,departures,catalogs,delete,promotions}.ts`, `src/lib/media/{assets,library,banners,program-media,downloads,blog}.ts` and `src/app/admin/{catalogos,programas}/actions.ts`. Own matching tests for these files.

**Interfaces (produces):**
- Schema includes `users.{displayName,lastLoginAt,active,mustChangePassword}`, `settings.version`, `cmsAuditEvents`. Permissions add `users.manage` and `audit.read` per B2.
- `recordCmsAudit(tx, entry: CmsAuditEntry): Promise<void>` — typed entity, id, action, actor and optional safe change summary; timestamps assigned by the DB. T2 uses this inside identity transactions, marking account events through their entity type.
- `listAdminAudit(session, filters: { from?: string; to?: string; actor?: string; action?: string; record?: string; cursor?: string }): Promise<{ items: AuditRow[]; nextCursor: string | null; total: number }>`. `AuditRow` has stable key, timestamp, actor label, action and safe record/summary; offer authorized actor/action options from the same projection.
- `getContentSettings()` includes `version` and `whatsapp`. Keep one `updateContentSettingsAction(input: unknown)` in the existing actions file, taking editable settings and `version` and returning `{ version }` or the existing content error.
- `restoreProgramTemplateAction(id: unknown, version: unknown, target: unknown)` accepts `"hotelNotes" | "rateNotes" | "supplementNotes" | "conditions" | "legalNotice"`; returns `{ version }` or the existing content error. Use each target's existing editor permission.

- [ ] Failing DB tests first for migration defaults and rollback. Exercise upgrade on pre-008 rows and rollback on a disposable database.
- [ ] Trace existing writes and pin coverage per entity family, including bulk/cascade writes, image metadata, downloadable resources and Mega Blog.
- [ ] Generate the migration and rollback. Compare authorized history and total counts with fixtures from all four sources on tied timestamps.
- [ ] Wire the guarded settings action and program restores. Verify that a conflict leaves the data and history unchanged and skips cache invalidation.
- [ ] Keep the existing settings action and wire it into the new tab in T3. Verify that setting WhatsApp through the action preserves the existing prefilled program and departure messages.
- [ ] Run backend tests, lint and typecheck; commit `feat(admin): add versioned settings and change history`.

### Task 2: Accounts, bootstrap and restricted sessions (worker: Codex `gpt-6.2-sol`, high) — wave 2

**Files (exclusive):** create `src/lib/auth/users.ts`, `src/app/admin/administracion/_actions/usuarios/actions.ts` and `src/app/admin/cambiar-contrasena/actions.ts`; modify `src/lib/auth/{session,dal}.ts`, `src/app/admin/layout.tsx`, `src/app/admin/login/{actions.ts,page.tsx}`, `src/proxy.ts`, `src/app/api/admin/{medios/imagen,programas/[id]/descargables,operaciones/adjuntos}/route.ts`, `scripts/admin-bootstrap.ts` and its section in `docs/ops/runbook.md`. Own matching tests and `src/app/admin/guard.test.ts`.

**Interfaces (produces):**
- `listAdminUsers(): Promise<AdminUser[]>` checks `users.manage`; the row contains id, email, displayName, role, lastLoginAt, active, mustChangePassword and lockedUntil. Account actions `createAdminUserAction`, `changeAdminUserRoleAction`, `setAdminUserActiveAction`, `resetAdminUserPasswordAction`, `unlockAdminUserAction` check that permission and accept only validated fields.
- Create/reset return `{ id, temporaryPassword }` once on success. Other mutations return `{ ok: true }`; errors use `forbidden`, `validation`, `conflict` or `last_admin`. Payloads omit hashes and session tokens.
- `validateSessionToken` exposes the restriction to the proxy, shell and API checks, preserving the current shape for unrestricted sessions. `verifySession()` gives normal access; `verifySession({ passwordChangeOnly: true })` admits only a session awaiting the change. `changeRequiredPasswordAction` accepts password and confirmation, uses that guard, and redirects to `/admin` after rotating the session cookie.

- [ ] Failing tests first for Review Focus 1–2, including duplicate email, stale credential race, active/disabled states, all three upload routes and safe errors.
- [ ] Implement with ADR-003, the existing `admin:create` credential generation pattern and advisory lock key, and T1's audit writer. Force two concurrent administrative changes in tests and verify credential rollback on an audit write failure.
- [ ] Verify restricted-session handling at login, logout, CMS navigation, direct actions and uploads. Assert that a successful change clears prior sessions and permits a normal login.
- [ ] Wire the explicit bootstrap recovery mode and document redeploy behavior. Test that a repeated automatic run preserves the role, state and password managed by the CMS.
- [ ] Run auth, route, guard and bootstrap tests; commit `feat(auth): manage CMS accounts and enforce password changes`.

### Task 3: Administration tabs and navigation (worker: Codex `gpt-6.3-astra`, high, impeccable) — wave 3

**Files (exclusive):** create `src/app/admin/administracion/{page.tsx,page.test.tsx,_administracion/*}`; modify `src/app/admin/_shell/navigation.ts` (+ test), `src/app/admin/catalogos/[tipo]/page.tsx` and `catalogos.test.tsx`; remove `src/app/admin/catalogos/_catalogos/settings.tsx`.

**Interfaces (consumes):** T1 settings, permissions and cursor reader; T2 account list and actions. `pestana=usuarios|historial`, default settings. The legacy settings URL redirects to the guarded settings entry.

**Interfaces (produces):** stable tab URLs from §2. History query parameters are `desde`, `hasta`, `responsable`, `accion`, `registro` and `cursor`; applying or clearing filters resets the cursor.

- [ ] Failing tests for role-aware tabs, menu order, URL guards before data loads, version conflict, copy-once dialog, account confirmations and history states.
- [ ] Implement UX2–UX7; keep filtering and pagination server-driven. Verify the five role cases before removing the old settings editor.
- [ ] Capture both viewport widths with representative rows, filtered empty state and long team/record labels. Commit `feat(admin): add settings, users and history screens`.

### Task 4: Password change and editor restore controls (worker: Codex `gpt-6.3-astra`, high, impeccable) — wave 3

**Files (exclusive):** create `src/app/admin/cambiar-contrasena/{page.tsx,page.test.tsx,password-change-form.tsx}`; modify `src/app/admin/programas/[id]/_editor/{block-6,block-9,general,editor}.tsx` and matching editor tests.

**Interfaces (consumes):** T2 password-change guard and action; T1 restore action. Feed successful versions into the editor's existing group save state and refresh its data on conflict.

- [ ] Failing tests for required change, errors, scoped restore permissions, confirmation, successful version propagation and stale version.
- [ ] Implement the password form and UX8. Point the section 9 empty-template hint to Administración for editors who can access configuration and use compatible wording for the other roles.
- [ ] Verify that restoring one group preserves unrelated edits and capture both widths. Commit `feat(admin): add required password change and template restore controls`.

### Task 5: Fidelity review (worker: Claude Opus, medium) — only if T3 or T4 screenshots diverge

**Files (exclusive):** read-only review of the captures and affected views. **Interfaces (produces):** findings with viewport and expected/actual behavior, returned to T3/T4 owners for any edits.

- [ ] Compare the affected screenshots to captures 30–32 or the related editor screenshots and report the smallest correction per gap.

### Task 6: QA (worker: Codex `gpt-6.2-sol`, high) — after T3–T5 as applicable

**Files (exclusive):** `docs/specs/008-administracion/qa.md` and `qa/*` within that spec. **Interfaces (consumes):** integrated PR, test database and Playwright evidence.

- [ ] Run the five review checks on the integrated branch with the five roles. Use fresh and migrated fixtures.
- [ ] Verify the public detail after settings and restores, including a cloned program and a program with custom conditions and a custom legal notice.
- [ ] Capture at 1280 and 1440 px, check page overflow, keyboard and axe, and redact temporary passwords from evidence.
- [ ] Run `npm run check` and `npm run build` with the runbook's test environment. Report commands, evidence and P0–P3 verdict per AGENTS.md; commit `docs(008): add the administration QA report`.
