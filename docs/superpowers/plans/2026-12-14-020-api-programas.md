# Spec 020 · Third-Party Programs API — Implementation Plan

> **For agentic workers:** Use superpowers:subagent-driven-development or superpowers:executing-plans to execute this plan. Use superpowers:test-driven-development for implementation and superpowers:verification-before-completion before reporting. Track steps with checkboxes.

**Status:** Approved by the owner (2026-12-14, spec D6). Resumed on 2026-12-18 with the update below, which wins over the rest of this plan.

**Goal:** Let the server for another Megatravel website publish eligible programs by MTPE and keep its catalog in sync with authenticated, versioned reads.

**Architecture:** T1 handles access and HTTP response policy. T2 builds read models from the public catalog and program resources. T3 assembles the two routes. T4 verifies the integrated contract and documents operations. One PR for the spec.

**Tech Stack:** Next.js 16 App Router, Node 24 `node:crypto`, TypeScript, existing Drizzle and PostgreSQL 18 data loaders, Vitest. No new dependencies or migrations.

**Spec:** [spec.md](../../specs/020-api-programas/spec.md) and [api.md](../../specs/020-api-programas/api.md). The API contract uses the [002 error envelope](../../specs/002-modelo-contenido/api.md) and consumes public links from [006](../../specs/006-documentos/spec.md) and [010](../../specs/010-medios-blog/spec.md).

## Update of 2026-12-18

- 007 is in `develop` (`3c61ffa`), with `buildPublicProgramPath`, `getPublicSiteOrigin` and `CatalogEntry.lastModified`.
- One worker runs Tasks 1 to 3 in order, one commit per task. The coordinator runs Task 4: HTTP contract on a production build, R5 measurements, `qa.md`. The worker writes the runbook section, with Task 3.
- The projection copies fields by name. `ProgramJson` and `PublicPromotion` carry internal `id` values and fields that are not in [api.md](../../specs/020-api-programas/api.md): never spread them.
- `tours` uses `listProgramTours` for the whole block, so text, order, city and image come from the same read. Image URLs go through `publicMediaUrl`, for assets of kind `image`.
- Resources have one cached loader per eligible program (`PUBLIC_CATALOG_TAG`, `programTag(code)`, 60 s). Await the snapshot outside that cache entry, as `getPublishedProgramDetail` does.
- `src/proxy.ts` now runs on `/api/*` and adds `X-Robots-Tag: noindex` only. It does not authorize.
- Add a contract test that lists the exact keys of a full detail, including nested objects. A new field in `ProgramJson` must not reach v1 unnoticed.

## Global Constraints

- Start implementation after 007 is merged into `develop`. Confirm that it includes `buildPublicProgramPath`, `getPublicSiteOrigin` and `CatalogEntry.lastModified?: Date` from `640a602` on `feat/007-seo-analitica`. The published loader must populate the timestamp for every returned entry.
- Use codebase-memory `search_graph`, `get_code_snippet` and `trace_path` before code changes. Run `detect_changes` after edits.
- Preserve 002 R15 (`GET /api/programas/<codigo>`), RF-50, public pages, downloads and CMS behavior. D6 defines the API projection for manually uploaded documents. No UI task.
- Use the [runbook](../../ops/runbook.md) wrapper and isolated PostgreSQL 18. Run DB suites with `--hookTimeout=60000` and the runbook test timeout for remote latency. Keep existing CI thresholds.
- Read or edit only `.env.example` among `.env*` files. Use synthetic tokens in fixtures and set deployment secrets through the authorized environment. Keep credentials out of evidence and command output.
- One instance serves both routes. Authorize every request, including conditional requests. Reuse public cache tags, and keep catalog reads independent of tokens and query combinations.

## Review Focus

1. Access and rotation (R1). Both routes, constant-time digest comparison, shared request budgets, `401`/`403`/`429`, bounded inputs and safe logs.
2. Visibility and identity (R2–R3). Parity with the catalog, local retirement boundary, exact MTPE, hidden quota and allowlisted media and document URLs without record IDs.
3. Synchronization (R2). Inclusive timestamps, cursor binding, stable paging, `409` recovery and full reconciliation of withdrawals and changes outside the timestamp.
4. Representation (R3–R4). Complete and selected detail shapes, canonical origin, validators, private caching and consistent errors.
5. Release evidence (R5, D5). Warm and cold query counts, p95 and bytes, legacy regression, rotation rehearsal and readiness independent of the v1 release.

---

### Task 1: Access and HTTP response policy (worker: Codex `gpt-6.2-sol`, high) — wave 1

**Files (exclusive):** `src/lib/content/programs-api-http.ts`, `src/lib/content/programs-api-http.test.ts`, `.env.example`.

**Interfaces (produces):**

- `checkProgramsApiAccess(request)` returns an allow decision or a standardized rejection. It takes server config, compares digests, accounts for the request group and applies the Origin rule. Both handlers use the same module state.
- Provide shared JSON error and conditional response functions for T3. The latter takes a resolved public representation and the request validator. Provide route-template outcome logging with no request data.

- [ ] Implement R1 and R4 transport rules using Node crypto and bounded in-process windows. Document the two variable names in `.env.example` without values.
- [ ] Verify credential parsing and rotation states, clock rollover, budget separation, `Retry-After`, malformed config, conditional tag lists and `*`, and that logs contain no inputs.

### Task 2: Catalog and detail read models (worker: Codex `gpt-6.2-sol`, high) — wave 1

**Files (exclusive):** `src/lib/content/programs-api-data.ts`, `src/lib/content/programs-api-data.test.ts`.

**Interfaces (consumes/produces):**

- Consume 007 helpers and `loadPublishedCatalogSnapshot`. Return the ordered, filterable summaries and a typed detail projection for an eligible MTPE. Use the origin from 007, independent of the incoming host.
- Resolve the internal program identity by published MTPE only when a requested section needs resources. Consume `getProgramMedia` and `getPublicProgramDownloads` for the one eligible detail, supplying the snapshot download context. Return the common fields and only the requested section fields, with nulls or empty arrays per the contract. T3 handles wire parsing, paging and status mappings.

- [ ] Implement B2–B4 against the current serializer and public eligibility. Load adjuncts in parallel when needed and cache by eligible program with existing tags and TTL. Exercise an actual invalidation path for both media and downloads.
- [ ] Verify past-retirement, sold-out, draft, withdrawn and mixed eligibility. Check stored-size images with alt text, generated and external document URLs, and nulls for manually uploaded URLs with embedded internal IDs. Check hidden quota, nested private fields and from-price, canonical URL and timestamp parity with 007.

### Task 3: Versioned list and detail routes (worker: Codex `gpt-6.2-sol`, high) — wave 2 after T1/T2

**Files (exclusive):** `src/app/api/v1/programas/{route.ts,route.test.ts,[codigo]/route.ts,[codigo]/route.test.ts}`, `src/lib/content/programs-api-query.ts` and its test.

**Interfaces (consumes/produces):**

- Consume T1 access, response and logging policy and T2 read models. The list handler accepts `modificadosDesde`, `limite` and `cursor` and returns `{ items, nextCursor }`. The detail handler takes a decimal MTPE and optional `secciones`.
- The route query functions normalize timestamps and sections, validate inputs and bind cursors to the filtered summary set. Return typed validation and conflict outcomes for the HTTP handlers.

- [ ] Cover R2–R4 at the route entry points. Prove inclusive milliseconds, equivalent offsets, cursor stability with the 50 default and 100 maximum, conflicts, invalid inputs, full detail by default and field selection.
- [ ] Verify that invalid access and inputs short-circuit data reads, that conditional requests still pass through access and visibility checks, and that no CORS headers are emitted.

### Task 4: Integration QA and operations (worker: Codex `gpt-6.2-sol`, high) — wave 3 after T3

**Files (exclusive):** `src/app/api/v1/programas/programs-api.integration.test.ts`, `docs/specs/020-api-programas/qa.md`, `docs/ops/runbook.md`.

**Interfaces (consumes/produces):**

- Exercise both HTTP contracts and the 002 export against an isolated seeded database. Return defects with R ID and minimal repro to the worker who owns the affected files.
- Record commands, result, query counts, warm p95, page bytes and the test environment. Document environment setup, activation, rotation, smoke checks, and the consumer reconciliation sequence in the runbook.

- [ ] Exercise authentication and rotation, paging and cursor recovery, incremental and full reconciliation, retirement and media changes, status/header contracts and the unchanged legacy route.
- [ ] Measure R5 on one production-mode instance using the approved synthetic fixture. Verify no token in app or deployment logs. Run `npm run check`, `npm run build` and codebase-memory `detect_changes`.
- [ ] Report readiness after confirming 007 in `develop`. Production activation requires the Board's release approval. Preserve the independent v1 release path.
