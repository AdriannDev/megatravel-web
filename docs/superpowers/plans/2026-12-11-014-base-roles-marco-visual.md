# Spec 014 · Base: roles, permisos y marco visual — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Use superpowers:test-driven-development in every task and superpowers:verification-before-completion before reporting. UI tasks (T3, T4) also use the `impeccable` skill.

**Goal:** Add the `ventas` and `reservas` roles, make every CMS permission decision go through one matrix, and wrap `/admin` in the prototype's shell (sidebar, topbar, fonts, tokens).

**Architecture:** One additive Drizzle migration extends `user_role`. `src/lib/content/permissions.ts` stays the single permission table and gains a pure `can(action, role)`; pages and actions use it instead of comparing role names. The shell is rebuilt as reusable client components under `src/app/admin/_shell/` that take their navigation as data, so Operations (spec 019) can reuse them.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Tailwind v4, Drizzle + PostgreSQL 18, Vitest, `lucide-react@0.511.0` (ADR-007), `next/font/google` (DM Sans, Manrope).

**Spec:** `docs/specs/014-base-roles-marco-visual/spec.md` and `ux.md`; design `docs/superpowers/specs/2026-12-11-prototipo-fidelidad-y-operaciones-design.md`.

## Global Constraints

- Before planning, query the codebase with the codebase-memory MCP (`search_graph` before grep or reading files; `get_code_snippet` for exact source; `trace_path` for callers). Read files only at the lines the graph located.
- Never read or edit `.env*` except `.env.example`. Never edit lockfiles by hand.
- Only dependency allowed: `lucide-react@0.511.0`, exact, and only in T3 after ADR-007 is approved.
- Migrations `drizzle/0000`–`0007` must not change.
- Role labels in Spanish: `administrador` → «Administrador», `producto` → «Producto», `marketing` → «Marketing», `ventas` → «Ventas», `reservas` → «Reservas».
- Conventional Commits in English, imperative, no AI attribution, no `Co-Authored-By`. Do not push.
- Do not weaken CI: no skipped tests, no lowered thresholds, no new `ignore`.
- Fast checks: `npm run lint && npm run typecheck && npm run dup && npm run knip`. DB tests: `bash scripts/with-test-db.sh npx vitest run <path> --hookTimeout=60000 --testTimeout=60000` (Railway develop test-only Postgres, see `docs/ops/runbook.md`). Never print the database URL.

## Review Focus

1. A `ventas` or `reservas` user opening any CMS page must see no edit, create, delete or bulk control and must get `forbidden` from every write action — tested in T2 per page and in `guard.test.ts`.
2. Marketing keeps exactly today's access except the new matrix (no promotion assignment, no program edits) — T2 table test.
3. Producto gains banner, media and Mega Blog writes (D5) and keeps promotion assignment — T2 table test.
4. The collapsed sidebar must stay usable by keyboard and screen reader (names on icon-only links, Escape on mobile returns focus) — T3 tests.
5. The public home and detail pages must not change visually when the new tokens and fonts load — T4 before/after captures.

---

### Task 1: Roles `ventas` and `reservas` in the database (worker: Codex)

**Files:**
- Create: `drizzle/0008_roles_ventas_reservas.sql` (+ `drizzle/meta` snapshot from `npm run db:generate`)
- Modify: `src/db/schema.ts:15`
- Test: `src/db/schema.test.ts`

**Interfaces:**
- Produces: `Role = "marketing" | "producto" | "administrador" | "ventas" | "reservas"` (via `users.$inferSelect["role"]` in `src/lib/auth/session.ts`, unchanged code).

- [ ] **Step 1: Write the failing test** in `schema.test.ts`: `it("accepts the ventas and reservas roles")` inserts one user with `role: "ventas"` and one with `role: "reservas"` and expects both rows back with those roles.
- [ ] **Step 2: Run** `npx vitest run src/db/schema.test.ts` → FAIL (invalid enum value).
- [ ] **Step 3: Implement**: `userRole = pgEnum("user_role", ["marketing", "producto", "administrador", "ventas", "reservas"])`; run `npm run db:generate` and rename the file to `0008_roles_ventas_reservas.sql`; it must contain only `ALTER TYPE "public"."user_role" ADD VALUE 'ventas';` and `... ADD VALUE 'reservas';`.
- [ ] **Step 4: Run** `npx vitest run src/db/schema.test.ts` → PASS; `npm run db:generate` → no changes; `git diff --stat -- drizzle/000[0-7]_*` → empty; `npm run typecheck` → errors only where code switches on `Role` exhaustively (fix by handling the two new roles as read-only).
- [ ] **Step 5: Commit** `feat(db): add ventas and reservas user roles`

### Task 2: Single permission matrix and read-only gating (worker: Codex)

**Files:**
- Modify: `src/lib/content/permissions.ts`, `src/app/admin/medios/actions.ts:14-27`, `src/app/api/admin/medios/imagen/route.ts:10-39`, `src/app/admin/promociones/actions.ts:34-40`, `src/app/admin/salidas/actions.ts:93-95`, `src/app/admin/layout.tsx:22`, `src/app/admin/page.tsx:20,37`, `src/app/admin/programas/page.tsx:29,46`, `src/app/admin/programas/[id]/page.tsx:27`, `src/app/admin/programas/[id]/_editor/editor.tsx:124`, `src/app/admin/automatizaciones/page.tsx:23`
- Test: `src/lib/content/permissions.test.ts` (create), `src/app/admin/guard.test.ts`, page tests next to each page, `src/app/admin/promociones/*.test.ts`, `src/app/admin/salidas/*.test.ts`

**Interfaces:**
- Consumes: `Role` from Task 1.
- Produces: `can(action: Action, role: Role): boolean` and `Action` exported from `src/lib/content/permissions.ts`; new action key `"promotions.assign"`.

- [ ] **Step 1: Write the failing table test** `permissions.test.ts`: `it.each` over the 5 roles × every `Action`, asserting `can(action, role)` equals the matrix in spec R2 exactly (write the expected matrix literally in the test).
- [ ] **Step 2: Run** `npx vitest run src/lib/content/permissions.test.ts` → FAIL.
- [ ] **Step 3: Implement** the R2 matrix in `PERMISSIONS` (add `"promotions.assign": ["producto", "administrador"]`; add `"producto"` to `banners.write`, `banners.state`, `blog.sync`), export `can`, update the comments citing spec 014 D5; delete the local `can()` copies in medios and the upload route and import the shared one.
- [ ] **Step 4: Run** the permission test and `npx vitest run src/app/admin src/app/api` → PASS.
- [ ] **Step 5: Write failing tests** for gating: in each page test add cases for `ventas` and `reservas` expecting the «Solo lectura» text and no edit/create/delete/bulk controls; in `salidas` action tests: `assignPromotionAction` with Marketing → `forbidden`, Producto and Administrador → ok; remove the tests of `promociones` `assignPromotion`.
- [ ] **Step 6: Implement**: replace every `role !== "marketing"` / `role === "marketing"` with `can(<action>, role)` per spec R4 (`canCreate` in layout = `can("programs.write", role)`; Inicio `canEdit` = `can("departures.write", role)`); `assignPromotionAction` uses `allowed("promotions.assign")`; delete `assignPromotion` from `promociones/actions.ts`. Extend `guard.test.ts` so every exported action in `src/app/admin/**/actions.ts` must call `requireRole` or `assertCan` (accept both).
- [ ] **Step 7: Verify** `grep -rn 'role [!=]== "marketing"' src --include=*.ts --include=*.tsx | grep -v test` → empty; `npm run lint && npm run typecheck && npm run dup && npm run knip` → exit 0; `npx vitest run src/app src/lib` → PASS through `scripts/with-test-db.sh` with `--hookTimeout=60000 --testTimeout=60000`.
- [ ] **Step 8: Commit** `feat(auth): gate CMS controls through a single permission matrix`

### Task 3: Prototype shell for `/admin` (worker: Claude Opus, `impeccable` skill)

Requires ADR-007 approved and Task 1 merged (role labels).

**Files:**
- Create: `src/app/admin/_shell/sidebar.tsx`, `src/app/admin/_shell/admin-topbar.tsx`, `src/app/admin/_shell/navigation.ts`, `src/app/admin/_shell/role-label.ts`, `public/favicon-megatravel.png` (copied from `prototipos-mega-web/cms-prototipo/public/`; the logo already exists as `public/megatravel-logo.png`, same file)
- Modify: `src/app/admin/_shell/shell.tsx`, `src/app/admin/_shell/top-bar.tsx` (becomes the CMS topbar content: search + «Nuevo programa», D1), `src/app/admin/layout.tsx`, `src/app/globals.css` (additive tokens, R8), `src/app/layout.tsx` or `src/app/admin/layout.tsx` for `next/font/google` DM Sans and Manrope as CSS variables, `package.json`/`package-lock.json` via `npm install --save-exact lucide-react@0.511.0`
- Test: `src/app/admin/_shell/shell.test.tsx`

**Interfaces:**
- Consumes: `Role` (Task 1), `can` (Task 2) for «Nuevo programa».
- Produces:
  - `type NavItem = { label: string; href: string; icon: LucideIcon; match: "exact" | "section"; section?: string }` and `type NavGroup = { title: string; items: NavItem[] }` in `navigation.ts`, plus `CMS_NAVIGATION: NavGroup[]` with the table of `ux.md` UX-2.
  - `Sidebar({ groups, footerLinks, user, retirementCount }: { groups: NavGroup[]; footerLinks: NavItem[]; user: { email: string; role: Role }; retirementCount?: Promise<number | null> })`
  - `AdminTopbar({ trail, page, actions, user }: { trail: { label: string; href: string }[]; page: string; actions?: ReactNode; user: { email: string; role: Role } })`
  - `roleLabel(role: Role): string` in `role-label.ts`.

- [ ] **Step 1: Write failing tests** in `shell.test.tsx`: renders the 3 group titles and 6 entries of UX-2 with their hrefs; `aria-current="page"` on «Programas (MTPE)» for `/admin/programas/abc`; toggling collapse sets `aria-expanded="false"` and every link keeps an accessible name; at < 640 px Escape collapses and focuses the toggle; topbar trail for `/admin/programas/abc` is `CMS › Programas (MTPE) › Editar programa`; avatar shows the email initials and the menu has «Cerrar sesión»; footer shows the email and `roleLabel(role)`; «Nuevo programa» hidden for `ventas`.
- [ ] **Step 2: Run** `npx vitest run src/app/admin/_shell` → FAIL.
- [ ] **Step 3: Install** `npm install --save-exact lucide-react@0.511.0` (if the lockfile hook blocks it, stop and report the exact hook message).
- [ ] **Step 4: Implement** tokens (copy names and values from `cms-prototipo/src/theme.css` `@theme static` block and `:root` sidebar widths), fonts (`next/font/google` `DM_Sans` and `Manrope` exposed as `--font-admin-body` and `--font-heading`, applied only under `.mt-cms`), the sidebar and topbar matching `ux.md` UX-1 to UX-4 and the prototype files pixel for pixel, keeping 44 px targets and the skip link.
- [ ] **Step 5: Run** `npx vitest run src/app/admin` → PASS; `npm run lint && npm run typecheck && npm run dup && npm run knip` → exit 0; `npm run build` → exit 0.
- [ ] **Step 6: Commit** `feat(admin): adopt the prototype shell for the CMS`

### Task 4: Visual QA against the prototype (worker: Claude Opus, `impeccable` skill)

**Files:**
- Modify: only `src/app/admin/_shell/*` and the token block in `src/app/globals.css` to fix differences found.
- Create: `docs/specs/014-base-roles-marco-visual/qa.md` with the captures table.

- [ ] **Step 1:** Run the app (`npm run dev`, needs `DATABASE_URL`) on a free port and the prototype on `http://localhost:3000`; log in as Administrador and as a `ventas` user.
- [ ] **Step 2:** Capture with the Orca browser at 360, 768 and 1280 px: `/admin`, `/admin/programas`, a program editor, `/admin/catalogos/paises`, sidebar collapsed and expanded, avatar menu open; the same views in the prototype. Capture `/` and one `/programas/[codigo]` before (from `develop`) and after.
- [ ] **Step 3:** List every visible difference in the shell (spacing, sizes, colors, fonts, icons, states) in `qa.md`; fix each one in the shell files; recapture.
- [ ] **Step 4:** Keyboard pass (Tab order, skip link, collapse, Escape, avatar menu) and axe on `/admin`; record results in `qa.md`.
- [ ] **Step 5: Verify** `npx vitest run src/app/admin` → PASS and `npm run build` → exit 0.
- [ ] **Step 6: Commit** `fix(admin): match prototype shell details` (only if there were fixes) and `docs(014): add shell QA report`

## Order and parallelism

T1 → (T2 ∥ T3) → T4. T2 and T3 touch `src/app/admin/layout.tsx` and `top-bar.tsx`; T3 starts from T2's branch or rebases on it before Step 4, whichever finishes first is merged first into the integration branch `feat/014-base-roles-marco-visual`.
