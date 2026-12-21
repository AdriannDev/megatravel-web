# Spec 029 · Booking field rules and booking lists Implementation Plan

> **For agentic workers:** Use Superpowers executing-plans task by task. The Orca dispatch assigns Backend and UI separately. Steps use checkboxes for tracking.

**Goal** Enforce the approved booking field rules and make agency and advisor identities shared across bookings, catalogs and the dashboard.

**Architecture** Expand the booking schema with two normalized lists and keep the current text columns. Use one PostgreSQL normalization implementation for migration and live writes, and one browser-safe field validation module for form and server. Preserve the lock, record version and transaction boundaries from 027.

**Tech stack** Next.js 16, React, TypeScript, Drizzle, PostgreSQL 18, Vitest.

**Spec** [029 · Reglas de campos y listas de agencias y asesores en Reservas](../../specs/029-reservas-reglas-y-agencias/spec.md).

## Global constraints

- One PR stacked on 027. Operations UI is desktop at 1280 and 1440 px.
- Use `bookings.write` for the booking lookup and create actions, and `taxonomies.write` for catalog changes. Keep the existing permission sets.
- Preserve 025–027 quota, cancellation, audit and record conflict behavior. Use Spanish field errors and keep drafts open after rejection.
- Use the existing Drizzle migration tooling, with forward SQL, rollback, journal and snapshot. Preserve the original text columns and values during backfill.
- Run pure tests with `npx vitest run <files>` and affected database tests with `bash scripts/with-test-db.sh npx vitest run <files> --hookTimeout=60000 --testTimeout=60000`. Run lint, typecheck, dup and knip in sequence before Backend handoff. Use only the isolated test database configured by the runner.

## Backend

### B1 · Add and backfill list identities (R6, R9)

Files `src/db/schema/operations.ts`, `drizzle/0021_booking_lists.sql`, `drizzle/meta/{_journal,0021_snapshot}.json`, `drizzle/rollback/0021_booking_lists.down.sql`, `src/db/schema.test.ts`.

- [ ] Write a migration test that starts at 0020, inserts `"agencia súr"`, `"AGENCIA  SUR"` and `" Agencia Sur "` plus advisor variants and a missing advisor, migrates and checks one agency identity, one advisor identity, all expected foreign keys and the original text. Verify rollback restores the original booking rows and removes new schema objects.
- [ ] Run the migration test and verify it detects the absent 0021 migration.
- [ ] Add `agencies` and `advisors` with UUID, `name` and unique `normalized_key`, and index nullable `bookings.agency_id` and `bookings.advisor_id` with restrictive foreign keys. Implement `booking_list_name(text)` and `booking_list_key(text)` in SQL. Collapse whitespace and uppercase the display label, then strip decomposable accents from the key. Use a deterministic display label for historical variants, preferring an accent-free variant when it exists. A missing advisor stays null. Apply normalization to both the grouping and link queries. Remove the new objects and journal entry on rollback.
- [ ] Run the migration test and commit `feat(db): add booking agency and advisor lists`.

### B2 · List lookup, atomic creation, catalog maintenance and dashboard (R5–R8, R10)

Files `src/lib/operations/booking-lists.ts`, `src/lib/operations/booking-lists.test.ts`, `src/lib/operations/booking-stats.ts`, `src/lib/operations/booking-stats.test.ts`, `src/app/admin/operaciones/salidas/[id]/[[...vista]]/actions.ts`, `src/app/admin/catalogos/actions.ts`.

- [ ] Test lookups and repeated creation for `"agencia sur"`, `" agencia súr "` and `"AGENCIA  SUR"`. Compare the app result against the ID populated by the real migration. Test permissions, rename and audit, duplicate rename refusal, merge, retained booking history and one dashboard row after merge. Verify failures before implementing.
- [ ] Implement lookup against the normalized key. Return the exact match separately from suggestions and return the server-computed uppercase creation label. Use the unique key and conflict handling with a lock on the returned catalog row for booking writes. Keep snapshots in sync when renaming or moving bookings. Catalog merge locks both rows in ID order, updates matching bookings, removes the source and writes one existing CMS catalog audit event in the transaction. Refresh the Catalogs and Operations layout after catalog mutations. Join the dashboard against the list IDs and group by ID with the canonical names.
- [ ] Run affected lookup and stats tests and commit `feat(operations): manage booking lists and group dashboard results`.

**Interfaces**

```ts
type BookingListKind = "agency" | "advisor";
type BookingListItem = { id: string; name: string };
type BookingListError = { error: "validation" | "forbidden" | "conflict"; message?: string };

// Operations departure actions.ts
searchBookingListAction(kind: BookingListKind, query: string): Promise<
  { items: BookingListItem[]; exact: BookingListItem | null; candidateName: string } | BookingListError>;
createBookingListItemAction(kind: BookingListKind, name: string): Promise<{ item: BookingListItem } | BookingListError>;

// Catalogs actions.ts
renameBookingListItemAction(kind: BookingListKind, id: string, name: string): Promise<{ item: BookingListItem } | BookingListError>;
mergeBookingListItemsAction(kind: BookingListKind, sourceId: string, targetId: string): Promise<{ item: BookingListItem } | BookingListError>;

// Server Component data loader in src/lib/operations/booking-lists.ts
listBookingItems(kind: BookingListKind): Promise<BookingListItem[]>;
```

The create action returns the canonical existing item for a variant. An invalid kind, name, same-ID merge or duplicate rename returns `validation`. A missing/removed item on rename or merge returns `conflict`. A denied action returns `forbidden`.

### B3 · Validate every booking write and persist list selections (R1, R2, R4–R7)

Files `src/lib/operations/booking-validation.ts`, `src/lib/operations/booking-validation.test.ts`, `src/lib/operations/bookings.ts`, `src/lib/operations/composite.ts`, and affected `services.test.ts`, `composite.test.ts`, `booking-lists.test.ts` and action tests.

- [ ] Add table-driven tests for required values and acceptable/invalid bounds. Examples are N.º ID `"0"`/20 digits and `"12A"`/21 digits, DNI 8 vs 7/9 digits, CE 9/12 vs 8/13 alphanumeric, passport 6/12 vs 5/13 alphanumeric, accented names vs digits, seats 1/9999 vs 0/10000/fraction. Exercise server action paths and a legacy partial edit that leaves a missing advisor or document. Test completing a separation with a selected advisor and valid documents. Start two real database transactions on different departures for the same normalized fresh agency and assert two bookings share one new ID. Update 025–027 success fixtures to include valid data while preserving their assertions.
- [ ] Run focused tests and verify the new cases fail because the current server accepts invalid data or lacks list IDs.
- [ ] Add a browser-safe field validator and field errors, keep `ContentError` and the 027 conflict target, and validate the final active booking and passenger data in the composite transaction. When a booking header is unchanged, allow the existing add-passenger path without requiring a booking version. Validate standalone passenger writes at their own boundary. Accept selected IDs and continue resolving name-based inputs under `bookings.write`. Sync text snapshots using canonical list names. Separations need only agency and seats, and completion may supply agency, advisor and agency city to correct legacy values.
- [ ] Run affected pure and database tests and commit `feat(operations): enforce booking field rules on writes`.

**Interfaces**

```ts
// src/lib/operations/booking-validation.ts
type BookingField = "agency" | "advisor" | "agencyCity" | "externalId" | "heldSeats" | "name" | "documentType" | "documentNumber";
type BookingDocumentType = "dni" | "pasaporte" | "carnet_extranjeria";
type BookingFieldErrors = Partial<Record<BookingField | "passengers" | `passengers.${number}.${"name" | "documentType" | "documentNumber"}`, string>>;
validateBookingField(field: BookingField, value: unknown, options?: {
  required?: boolean; documentType?: BookingDocumentType;
}): string | undefined;
```

`saveBookingAction(input: SaveBookingInput)` and `updateSeparationAction(input: Parameters<typeof updateSeparation>[0])` retain their shape and add `agencyId?: string; advisorId?: string | null` alongside text fields. `completeSeparationAction(input: Parameters<typeof completeSeparation>[0])` takes `{ bookingId: string; version: number; externalId?: string | null; agencyId?: string; advisorId?: string | null; agency?: string; advisor?: string | null; agencyCity?: string | null; passengers: readonly PassengerDetails[] }`. The three actions return `{ ok: true } | OperationWriteError`. `OperationWriteError` keeps `error`, optional `message`, the 027 `conflict?: { record, id }`, and adds `fields?: BookingFieldErrors`. Passenger paths use the zero-based active passenger order. Booking reads expose `agencyId` and `advisorId` alongside display names.

## UI

### U1 · Booking validation, comboboxes and draft retention (R1–R7)

Files `src/app/admin/operaciones/_editors/booking-editor.tsx`, `src/app/admin/operaciones/_editors/booking-editor.test.tsx` and the editor launch components that currently supply the advisor datalist.

- [ ] Extend the RTL tests with the B3 format matrix for each field and both invalid edges. Assert labels, input values, inline Spanish errors and the open draft after client or server validation. Exercise the no-advisor legacy booking until it saves with an advisor and valid documents; verify same behavior when completing a separation.
- [ ] Add combobox tests where search returns `{ items: [existing], exact: existing, candidateName: "AGENCIA SÚR" }` for all three spelling variants. Assert there is no create option, select the existing item and submit its ID. For a new name, assert the action returns `{ item }` and it becomes selected. Also exercise the advisor combobox and stale search responses.
- [ ] Run `npx vitest run src/app/admin/operaciones/_editors/booking-editor.test.tsx` and confirm the new cases fail on the old editor.
- [ ] Use B2's `searchBookingListAction` and `createBookingListItemAction` exactly as typed above, with separate selection and query state and accessible listbox keyboard navigation. Create on selection of «Crear agencia nueva: NOMBRE» or the advisor equivalent. Use the returned canonical label, preserve draft state on all errors, and ignore stale search results. Replace the datalist, initialize using booking IDs, allow completion to correct inherited values, and include selected IDs in the B3 actions. Keep patch-only payloads and the 027 version retry behavior.
- [ ] Use B3's `validateBookingField` before submission. Show local and `OperationWriteError.fields` messages adjacent to accessible fields and focus the first invalid field. For numerical inputs use `inputMode="numeric"` and filter non-digits. For document numbers use the current type's length and uppercase alphanumerics without spaces. Preserve the current optional fields, conflict highlights, stale refresh and quota feedback.
- [ ] Run the editor tests and verify at 1280 and 1440 px. Commit `feat(operations): validate booking fields and select list entries`.

### U2 · Agency and advisor Catalogs (R8)

Files `src/app/admin/catalogos/page.tsx`, `src/app/admin/catalogos/[tipo]/page.tsx`, `src/app/admin/catalogos/_catalogos/` and `src/app/admin/catalogos/catalogos.test.tsx`.

- [ ] Test that Catálogos shows «Agencias» and «Asesores», writable roles can rename or choose a distinct merge target, read-only roles cannot edit, and failure keeps the selection and typed name. Assert the source disappears after a successful merge and the retained item displays its canonical name.
- [ ] Run `npx vitest run src/app/admin/catalogos/catalogos.test.tsx` and confirm the new cases fail before changes.
- [ ] Load each catalog with `listBookingItems(kind)` using `"agency"` or `"advisor"` from B2 and render its entries within the existing shell. Wire `renameBookingListItemAction(kind, id, name)` and `mergeBookingListItemsAction(kind, sourceId, targetId)` per B2. Refresh on `{ item }`; use Spanish copy for `validation`, `forbidden`, and `conflict`. Confirm the target in a dialog that explains the affected bookings move to it. Base controls on `taxonomies.write`.
- [ ] Run the Catalogs tests and commit `feat(catalogs): maintain booking agencies and advisors`.

## Acceptance mapping

| Spec acceptance | Tasks |
| --- | --- |
| R1 required booking fields, valid separations | B3, U1 |
| R2 each field's valid value and invalid edges in form and server | B3, U1 |
| R3 typing assistance, inline errors and drafts | U1 |
| R4 direct server rejection and legacy edit blocked until corrected | B3, U1 |
| R5, R6, R7 combobox create and exact-match variants | B1–B3, U1 |
| Two concurrent bookings, one new agency | B3 |
| R8 rename and merge with audit, reservations moved and one dashboard row | B2, U2 |
| R9 backfill of variants, correct links and rollback | B1, B2 |
| R10 aggregation by list ID with uppercase label | B2 |
