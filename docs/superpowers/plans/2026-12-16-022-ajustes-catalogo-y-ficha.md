# Spec 022 · Catalog and Program Page Adjustments — Implementation Plan

**Goal:** Show results sooner in the catalog, show program content better, and fix blocked social links, the missing previous price, the invisible arrow and itinerary photos.

**Architecture:** Two lanes with disjoint files. Lane A: task 1 (catalog), then task 4 (itinerary photos). Lane B: task 2 (social post and departures), then task 3 (rest of the page). Integration in `AdriannDev/022-ajustes-web`, then QA and one PR to `develop`.

**Tech stack:** Next.js 16, React 19, TypeScript, Tailwind v4, Drizzle, Vitest. No new dependencies, no migration.

**Spec:** [022](../../specs/022-ajustes-catalogo-y-ficha/spec.md)

## Global constraints

- Reuse existing components. No new abstractions, no lockfile changes.
- Test first. DB suites with `bash scripts/with-test-db.sh npx vitest run <paths> --hookTimeout=60000 --testTimeout=60000`.
- Sensors: `npm run lint && npm run typecheck && npm run dup && npm run knip`, then `npm run build`.
- Delete code that becomes unused.

## Review focus

1. A date typed by hand passes through years like `0002`: it must not navigate until the year is complete (task 1).
2. A main banner with video and no mobile image: hidden on mobile (task 1).
3. A single passenger photo at 1440 px: the row is full and the loop has no jump (task 3).
4. Itinerary days and photos edited together: each save goes to its own group (task 4).
5. A previous price equal to or lower than the current one: not shown (task 2).

## Task 1 · Catalog (R1–R6)

**Files:** `src/app/page.tsx`, `src/components/programs/{catalog-date,catalog-filters,program-card}.tsx`, `src/components/promo/{home-hero-banner,promo-banner-strip,promo-popup}.tsx`, `src/app/admin/banners/_banners/banner-form.tsx`, `src/lib/content/public-catalog.ts`, `src/lib/content/public-catalog-params.ts`, `src/lib/content/home-demo.ts` and their tests.

- [ ] R1: render only banners with `mobileMedia` up to 760 px. No request for hidden art, no layout shift, correct without JavaScript. The CMS previews keep working.
- [ ] R2: remove the gradient of the `overlay` variant. Text gets its own bounded background.
- [ ] R3: one predicate over the parsed query (`q`, the seven lists, `crucero`, `desde`, `hasta`), not over `orden`, `vista` or `pagina`.
- [ ] R4: `<input type="date">` in `CatalogDate`; delete `Calendar`. On change, submit when the value is a date with year 2000 or later, or when it is empty and `validity.badInput` is false. `hasta` gets `min={desde}` and the form `noValidate`, so the current messages stay. Chips show `formatShortDate`.
- [ ] R5: distribute free space inside the info block; `LastSeats` is untouched.
- [ ] R6: remove countries and airlines from `ProgramCard` and the `display` data if nothing else uses it.

## Task 2 · Social post and departures (R7–R10)

**Files:** `src/lib/content/embed.ts`, `src/components/programs/{social-post,visual-resource,departures-calendar,program-detail-sections}.tsx` and their tests.

- [ ] R7: add `allow-popups-to-escape-sandbox` to `sandbox`. Never `allow-top-navigation`.
- [ ] R8: Instagram card.
- [ ] R9: size from the height of the section: `clamp(current, 90%, 780px)`, width by aspect ratio, at most the column.
- [ ] R10: `<del>` in `DepartureRow` when `pricePrevious > priceDouble`.

## Task 3 · Rest of the program page (R11–R14)

**Files:** `src/components/programs/{program-detail,program-detail-sections}.tsx`, `src/components/programs/detail/{index,carousel,gallery,experiences,detail-dialogs}.tsx` and their tests.

- [ ] R11: `bg-home-surface text-home-navy` of `iconButton` win over the blue variant in the generated CSS. Remove the conflict instead of forcing it with `!important`.
- [ ] R12, R13, R14 as specified. Remove `RelatedDetailsButton` and `RelatedSummary`.
- [ ] R15 (page part): remove the «Foto: …» tag of the itinerary photos.

## Task 4 · Itinerary photos in the CMS (R15)

**Files:** `src/lib/media/program-media.ts`, `src/app/admin/programas/[id]/page.tsx`, `src/app/admin/programas/[id]/_editor/{media-slots,block-5,editor}.tsx` and their tests.

- [ ] The database slot is `itinerary` and already exists. The editor draft group is `itineraryPhotos`, because `itinerary` is the group of the days: `isMediaSlot("itinerary")` must stay false.
- [ ] Generalize `PassengerSlot` (order, caption, remove, library with upload) instead of copying it. Library context `programas`.
- [ ] Tests: save photos and days together, stale version, role without permission, clone keeps the photos.

## Task 5 · Integration and QA

- [ ] Merge both lanes, full suite, sensors and build.
- [ ] Browser check of R1–R15 and «No debe cambiar», with synthetic data. `qa.md` in the spec folder.
- [ ] Captures for the owner, then the PR.
