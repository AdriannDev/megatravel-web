# Spec 007 · SEO and Analytics — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Use superpowers:test-driven-development in every task and superpowers:verification-before-completion before reporting. UI tasks also use the impeccable skill (audit + polish against 017). Steps use checkbox (`- [ ]`) syntax for tracking.

**Status:** Approved by the owner (2026-12-14, spec D8; ADR-012 option B accepted).

**Goal:** Make the catalog and available programs discoverable and shareable. Measure public interactions and provide the applicable choices for analytics cookies and social embeds.

**Architecture:** T1 resolves public paths and host eligibility at the request boundary. T2 emits metadata and discovery files from the cached public catalog. T3 owns the GA4 loader and consent state. T4 owns the consent banner, preferences and public actions. T5 verifies fidelity if captures diverge. T6 checks the integrated build and documents activation. One PR for the spec.

**Tech Stack:** Next.js 16 App Router (Node 24), React 19.3, Tailwind v4 (`--color-mt-*` tokens), TypeScript, Drizzle + PostgreSQL 18, R2 and Vitest. One external GA4 script under ADR-012, with no migrations or npm additions.

**Spec:** [spec.md](../../specs/007-seo-analitica/spec.md) and [ux.md](../../specs/007-seo-analitica/ux.md). See design §9–10, [017](../../specs/017-web-publica-prototipo/spec.md) and [ADR-012](../../arquitectura/adr/ADR-012-analitica-seo.md).

## Global Constraints

- Use codebase-memory (`search_graph`, `get_code_snippet`, `trace_path`) and the code map before edits, and `detect_changes` after edits.
- Public web at 360, 768, 1280 and 1440 px. Review default, accepted, rejected, settings, active embed, revoked and 404 states against 017 where applicable. Preserve CMS behavior at the D6 desktop widths.
- Playwright is authorized for screenshots. Reuse Chromium at `C:/Users/KelingMireyaMachacua/AppData/Local/ms-playwright/chromium-1234/`. Keep captures and browser binaries outside the repo. Use synthetic data in screenshots and CI.
- Read and document variable names in `.env.example` only. Keep other `.env*` files and credentials out of commands and output. Use the [runbook](../../ops/runbook.md) wrapper with an isolated PostgreSQL 18 database. Run DB suites with `--hookTimeout=60000` and preserve the default 5 s for spawn-based tests and existing CI thresholds.
- **Reuse inventory:** `parseMtpe`, `loadPublishedCatalogSnapshot`, `getPublishedProgramDetail`, `invalidatePublicCatalog` and the availability HEAD probe; Next Metadata API, metadata routes and `next/script`; public media URL resolution, `getAgencyConfig`, `PublicShell`, dialog primitives, `VisualResource` and the embed sanitizer.

| Complejidad justificada | Reason |
|---|---|
| Resolve the canonical path in the existing request check | Serve true 301 and 404 before rendering. Related links, metadata and the sitemap share the path rules. |
| One explicit event contract and shared consent state | Keep the vendor away from disabled routes and consent-gated actions. Share decisions across the footer, notice and the detail and promo embeds. |

## Review Focus

1. Public path and lifecycle (R1): title changes, legacy links, one-hop 301 responses, true 404 on loss of availability, direct and client navigation, and the numeric `GET /api/programas/<codigo>` contract from 002 R15.
2. Indexability and previews (R2–R3): canonical agreement, R2 fallback, real version timestamps, indexable host, preview exclusions and cache refresh.
3. Analytics payload and consent (R4–R5): explicit events, no prefetch or duplicate views, clean payloads, zero GA4 requests and cookies before acceptance and zero collection after withdrawal.
4. Public UI (R5, UX1–UX8): button parity, permanent footer preferences, keyboard, focus, provider links, independent embed actions and responsive screenshots.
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
- [ ] Emit one sitemap and robots policy from eligible data and the configured HTTPS site origin. Include `/privacidad` only once published. Use the catalog tag and lifetime for sitemap output and coordinate preview `404` with T1. Cover published, edited, retired and unindexable fixtures.
- [ ] Run focused metadata and route tests and check raw HTML, XML, asset fetches and header behavior on a built app.

### Task 3 · GA4 loader and consent state (B4, shared B5)

**Worker:** Backend · Codex `gpt-6.2-sol` high.

**Files (exclusive):** `.env.example`, `src/lib/content/public-analytics-config{,.test}.ts`, `src/components/public/ga4-analytics{,.test}.tsx`, `src/components/public/privacy-state{,.test}.tsx`.

**Interfaces (consumes/produces):** Consumes T1 origin policy and ADR-012 option B. Produces sanitized public config, the GA4 loader, a typed event emitter and shared consent state. T4 mounts the supplied loader through PublicShell and owns the banner and preferences UI. Agree on the page-context and action interface with T2 and T4 before integration.

- [ ] Implement disabled defaults and validate the deployment measurement ID. Mount GA4 with `afterInteractive` only after consent on the eligible public host. Keep advertising consent denied, suppress automatic views and discard events before acceptance.
- [ ] Implement explicit view deduplication and the R4 event allowlist. Inspect actual GA4 payloads for personal data, contact data, `user_id` and raw URLs. Exercise script failures without blocking user actions.
- [ ] Implement versioned preferences and per-resource activation state. Stop GA4 collection on revocation before clearing its first-party cookies. Verify no requests or new cookies in disallowed states and no collection after withdrawal, including the next navigation. Verify that a new acceptance resumes collection without replaying events. Test the GA4 allowlist with report-only CSP first per ADR-012.

### Task 4 · Public consent, embeds and action wiring (B5, UX1–UX8)

**Worker:** UI · Codex `gpt-6.3-astra` high, impeccable and Playwright.

**Files (exclusive):** `src/components/public/{site-shell,whatsapp-contact,privacy-controls}{,.test}.tsx`, `src/lib/content/home-copy.ts`, `src/components/programs/{visual-resource,action-bar,program-detail,program-detail-sections,departures-calendar,program-card}{,.test}.tsx`, `src/components/programs/detail/{detail-dialogs,mobile-booking}{,.test}.tsx`, `src/components/promo/promo-popup{,.test}.tsx`, `src/app/privacidad/page.tsx` when the text is approved.

**Interfaces (consumes/produces):** Consumes the T2 metadata helper and the T3 loader, page context, consent state and event emitter. Owns the public consent banner, accessible preferences, contextual social consent, privacy link and event wiring. Integrate through PublicShell and keep CMS previews isolated.

- [ ] Add the banner with equal «Aceptar» and «Rechazar» controls, settings for independent consent and the permanent «Preferencias de cookies» footer link. Check the banner alongside mobile sticky controls. Publish `/privacidad` when the agency’s designee approves Marketing’s text.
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
- [ ] Keep `ANALYTICS_PROVIDER=off` until the agency confirms the HTTPS origin, publishes the approved privacy text and reviews the activation evidence. Document the deployment variables, disabled Google signals and enhanced measurement, report-only CSP results, quota and retention ownership and rollback. Record field measurements when traffic permits.
