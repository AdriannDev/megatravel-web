# Spec 007 · SEO and Analytics — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Use superpowers:test-driven-development in every task and superpowers:verification-before-completion before reporting. UI tasks also use the impeccable skill (audit + polish against 017). Steps use checkbox (`- [ ]`) syntax for tracking.

**Status:** Draft pending owner decisions in spec §7 and approval of ADR-012.

**Goal:** Make the catalog and available programs discoverable and shareable. Measure public interactions and provide the applicable choices for analytics cookies and social embeds.

**Architecture:** T1 resolves public paths and host eligibility at the request boundary. T2 emits metadata and discovery files from the cached public catalog. T3 handles the approved vendor and consent state. T4 wires the public UI and existing controls. T5 verifies fidelity if captures diverge. T6 checks the integrated build and documents activation. One PR for the spec.

**Tech Stack:** Next.js 16 App Router (Node 24), React 19.3, Tailwind v4 (`--color-mt-*` tokens), TypeScript, Drizzle + PostgreSQL 18, R2 and Vitest. One external script under ADR-012. No migrations or npm additions under the proposed options.

**Spec:** [spec.md](../../specs/007-seo-analitica/spec.md) and [ux.md](../../specs/007-seo-analitica/ux.md). See design §9–10, [017](../../specs/017-web-publica-prototipo/spec.md) and [ADR-012](../../arquitectura/adr/ADR-012-analitica-seo.md).

## Global Constraints

- Begin after the owner resolves spec §7 and approves the spec and ADR. If a choice changes the draft scope or file ownership, update the plan before assigning tasks. Use codebase-memory (`search_graph`, `get_code_snippet`, `trace_path`) and the code map before edits, and `detect_changes` after edits.
- Public web at 360, 768, 1280 and 1440 px. CMS desktop at 1280 and 1440 px only if Configuration is added (D6). Review default, accepted, rejected, settings, active embed, revoked and 404 states against 017 where applicable.
- Playwright is authorized for screenshots. Reuse Chromium at `C:/Users/KelingMireyaMachacua/AppData/Local/ms-playwright/chromium-1234/`. Keep captures and browser binaries outside the repo. Use synthetic data in screenshots and CI.
- Read and document variable names in `.env.example` only. Keep other `.env*` files and credentials out of commands and output. Use the [runbook](../../ops/runbook.md) wrapper with an isolated PostgreSQL 18 database. Run DB suites with `--hookTimeout=60000` and preserve the default 5 s for spawn-based tests and existing CI thresholds.
- **Reuse inventory:** `parseMtpe`, `loadPublishedCatalogSnapshot`, `getPublishedProgramDetail`, `invalidatePublicCatalog` and the availability HEAD probe; Next Metadata API, metadata routes and `next/script`; public media URL resolution, `getAgencyConfig`, `PublicShell`, dialog primitives, `VisualResource` and the embed sanitizer.

| Complejidad justificada | Reason |
|---|---|
| Resolve the canonical path in the existing request check | Serve true 301 and 404 before rendering. Related links, metadata and the sitemap share the path rules. |
| One explicit event contract and shared consent state | Keep the vendor away from disabled routes and consent-gated actions. Share decisions across the footer, notice and the detail and promo embeds. |

## Review Focus

1. Public path and lifecycle (R1): title changes, legacy links, one-hop responses, true 404, direct and client navigation, and unchanged numeric endpoints.
2. Indexability and previews (R2–R3): canonical agreement, R2 fallback, real version timestamps, indexable host, preview exclusions and cache refresh.
3. Analytics payload and consent (R4–R5): no prefetch or duplicate views, clean payloads, zero applicable third-party requests before the applicable action and zero collection after withdrawal.
4. Public UI (R5, UX1–UX8): button parity, keyboard, focus, provider links, independent embed actions and responsive screenshots.
5. Release quality (R6): validators, performance with vendor off/on, clean integrated CI and documented disable and recheck steps.

---

### Task 1 · Canonical routes and request policy (B1, request-side B3)

**Worker:** Backend · Codex `gpt-6.2-sol` high.

**Files (exclusive):** `src/proxy{,.test}.ts`, `src/lib/content/public-program-url{,.test}.ts`, `src/lib/content/public-origin{,.test}.ts`, `src/lib/content/public-{catalog,detail}{,.test}.ts`, `src/app/api/programas/disponibles/[codigo]/route{,.test}.ts`.

**Interfaces (consumes/produces):** Consumes existing MTPE, published snapshot, tags and deployment origin. Produces canonical local path, trusted indexable-origin policy, `X-Program-Canonical-Path` on successful availability HEAD and saved modification timestamps for T2. T2 owns page links and the rendered detail entry point.

- [ ] Test and implement the path rules and projection of saved timestamps. Keep the public JSON shape and numeric endpoints intact.
- [ ] Update the proxy for host exclusions, legacy redirects, status parity, untrusted path rejection and true 404 before streaming. Preserve CMS authentication, availability failure handling and prefetch behavior while applying host-wide `X-Robots-Tag`, including prefetch responses.
- [ ] Run targeted URL, proxy, HEAD and catalog/detail tests. Record changes to the shared interfaces for T2 and T3.

### Task 2 · Metadata, images and discovery (B2, B3)

**Worker:** Backend · Codex `gpt-6.2-sol` high.

**Files (exclusive):** `src/app/layout.tsx`, `src/app/page{,.test}.tsx`, `src/app/programas/[codigo]/page{,.test}.tsx`, `src/app/programas/no-disponible/page.tsx`, `src/app/{robots,sitemap}{,.test}.ts`, `public/seo-og.png`, `src/lib/content/public-metadata{,.test}.ts`.

**Interfaces (consumes/produces):** Consumes T1 path, host, timestamps and R2 media. Produces Next metadata, OG fallback, `Organization` and `BreadcrumbList`, robots and sitemap. Supplies the metadata helper to the optional T4 privacy page and passes analytics page context through the T3/T4 props contract.

- [ ] Add metadata and canonical links for home and detail, an institutional OG fallback using the brand mark, verified image dimensions and JSON-LD. Cover filters, unavailable state and the demo case. Set document language and verify bot-visible HTML.
- [ ] Emit one sitemap and robots policy from eligible data and a trusted origin. Use the catalog tag and lifetime for sitemap output and coordinate preview `404` with T1. Cover published, edited, retired and unindexable fixtures.
- [ ] Run focused metadata and route tests and check raw HTML, XML, asset fetches and header behavior on a built app.

### Task 3 · Analytics and consent state (B4, shared B5)

**Worker:** Backend · Codex `gpt-6.2-sol` high.

**Files (exclusive):** `.env.example`, `src/lib/content/public-analytics-config{,.test}.ts`, `src/components/public/analytics{,.test}.tsx`, `src/components/public/privacy-state{,.test}.tsx`.

**Interfaces (consumes/produces):** Consumes T1 origin policy, selected ADR and approved notice link. Produces sanitized public config, typed public event emitter and consent state for T4. Agree on the page-context and action interface with T2 and T4 before integration.

- [ ] Test and implement disabled defaults, ID validation, explicit view deduplication and event payload allowlist. Load the selected script with `afterInteractive` and require prior consent for GA4. Exercise failures and inspect the final network payload and headers.
- [ ] Implement versioned preferences and per-resource activation state. For GA4, stop collection on revocation and expire site-controlled analytics cookies. Follow the ADR allowlist with the effective deployment CSP.
- [ ] Run unit and browser-level consent tests with synthetic IDs and controlled network. Verify zero real collection from preview and CMS.

### Task 4 · Public consent, embeds and action wiring (B5, UX1–UX8)

**Worker:** UI · Codex `gpt-6.3-astra` high, impeccable and Playwright.

**Files (exclusive):** `src/components/public/{site-shell,whatsapp-contact,privacy-controls}{,.test}.tsx`, `src/lib/content/home-copy.ts`, `src/components/programs/{visual-resource,action-bar,program-detail,program-detail-sections,departures-calendar,program-card}{,.test}.tsx`, `src/components/programs/detail/{detail-dialogs,mobile-booking}{,.test}.tsx`, `src/components/promo/promo-popup{,.test}.tsx`, `src/app/privacidad/page.tsx` if approved.

**Interfaces (consumes/produces):** Consumes T2 metadata helper and T3 page context, consent state and event emitter. Produces accessible preferences and social click-to-load, notice link and annotated existing public interactions. Use the agreed props to integrate via PublicShell and keep CMS previews isolated.

- [ ] Add the footer controls, accessible notice and settings. Use approved privacy copy or the approved official link. Ensure the notice fits alongside mobile sticky controls.
- [ ] Reuse the sanitized source and existing click-to-mount behavior. Verify the per-resource action, fallbacks, withdrawal, first-party media and the editor preview guard.
- [ ] Connect existing download, contact and share actions and test keyboard, focus, natural link behavior and network failure. Capture responsive states at D6 widths outside the repo.

### Task 5 · Conditional fidelity review (UX1–UX8)

**Worker:** Claude Opus medium, only when T4 screenshots show divergences from 017 or the approved UI criteria.

**Files (exclusive):** Fidelity report file outside the repo.

**Interfaces (consumes/produces):** Consumes T4 screenshots and UX criteria. Produces a list of divergences at the affected widths for T4 to address.

- [ ] If triggered, review the affected states and record severity and evidence. Route any changes to the T4 owner.

### Task 6 · Integrated QA and activation notes (R1–R6)

**Worker:** QA · Codex `gpt-6.2-sol` high.

**Files (exclusive):** `docs/specs/007-seo-analitica/qa.md`, `docs/ops/runbook.md`, `docs/arquitectura/mapa-de-codigo.md` if a code area is added.

**Interfaces (consumes/produces):** Consumes integrated T1–T4 and T5 findings when applicable. Produces reproducible verification, environment activation and rollback notes, and the acceptance verdict.

- [ ] Exercise the R1–R5 HTTP, indexability, lifecycle and network matrix using synthetic data. Validate canonical matches, XML URLs, social previews and JSON-LD. Confirm cross-process retirement after normal catalog refresh and preserve JSON export, downloads and CMS permissions.
- [ ] Run R6 Lighthouse and Web Vitals comparisons, verify the D6 captures, run `npm run check` and `npm run build` per the runbook and record outcomes and evidence.
- [ ] Document the production host and vendor settings by name, privacy approval, alert-free activation checks, quota and retention ownership, and rollback to disabled analytics. Record field measurements when traffic permits. Send the evidence for owner review before any production activation.
