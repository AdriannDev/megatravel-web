import { eq, sql } from "drizzle-orm";
import { beforeEach, expect, test, vi } from "vitest";
import { confirmDelete, previewDelete } from "../../app/admin/programas/actions";
import { deleteDeparturesAction, previewDeleteDeparturesAction } from "../../app/admin/salidas/actions";
import { getDb } from "../../db/client";
import { registerTestSchema } from "../../db/test-schema";
import * as s from "../../db/schema";
import type { Role } from "../auth/session";
import { confirmVideoUpload, requestVideoUpload } from "../media/assets";
import { deleteMediaObject, headAndSniffObject } from "../media/storage";

registerTestSchema();
// Real requireRole; the session is replaced.
const whoami = vi.hoisted(() => vi.fn());
vi.mock("next/headers", async () => {
  const { SESSION_COOKIE } = await vi.importActual<typeof import("../auth/session")>("../auth/session");
  const store = new Map([[SESSION_COOKIE, { value: "del" }]]);
  return { cookies: () => Promise.resolve(store) };
});
vi.mock(import("../auth/session"), async (real) => ({ ...(await real()), validateSessionToken: whoami }));
vi.mock(import("../media/storage"), async (real) => ({ ...(await real()), deleteMediaObject: vi.fn(async () => {}), headAndSniffObject: vi.fn(),
  createVideoUploadUrl: vi.fn(async () => "https://r2.test/put") }));

const HASHED = `$argon2id$v=19$m=19456,t=2,p=1$${"D".repeat(21)}A$${"D".repeat(42)}A`;
const team: Partial<Record<Role, string>> = {};
const q = () => getDb();
const actAs = (role: Role) => whoami.mockResolvedValue({ userId: team[role]!, role });
const sizes = () => Promise.all([s.programs, s.departures, s.quotaHistory, s.programRates, s.programCountries, s.promotions].map((x) => q().$count(x)));
let [program, departure, country, promotion] = ["", "", "", ""];

// A program with 2 departures (one with 2 quota changes), 1 rate and 1 country link.
const PROGRAM_CASCADE = { programs: 1, departures: 2, quota_history: 2, program_rates: 1, supplements: 0, itinerary_days: 0,
  program_list_items: 0, program_hotels: 0, optional_tours: 0, program_countries: 1, program_zones: 0, program_optional_tours: 0, program_card_promotions: 0, program_airlines: 0,
  program_related: 0 };

beforeEach(async () => {
  await q().execute(sql`truncate ${s.programs}, ${s.promotions}, ${s.countries}, ${s.zones}, ${s.cruiseLines}, ${s.origins}, ${s.tourCatalog}, ${s.banners}, ${s.mediaAssets}, ${s.users} cascade`);
  const rows = (["marketing", "producto", "administrador"] as const).map((role) => ({ email: `${role}@x.test`, passwordHash: HASHED, role }));
  for (const user of await q().insert(s.users).values(rows).returning()) team[user.role] = user.id;
  [{ id: promotion }] = await q().insert(s.promotions).values({ name: "Hot", label: "Hot", color: "#000000", startsOn: "2027-01-01", endsOn: "2027-01-02" }).returning();
  [{ id: country }] = await q().insert(s.countries).values({ name: "Italia" }).returning();
  [{ id: program }] = await q().insert(s.programs).values({ mtpeCode: 10001, title: "Roma", days: 5, nights: 4 }).returning();
  const base = { programId: program, quotaVisible: true, priceDouble: "500.00" };
  [{ id: departure }] = await q().insert(s.departures).values([{ ...base, date: "2027-05-01" }, { ...base, date: "2027-06-01" }]).returning();
  await q().insert(s.quotaHistory).values([10, 9].map((newQuota) => ({ departureId: departure, newQuota, source: "manual" as const, actor: "x" })));
  await q().insert(s.programRates).values({ programId: program, label: "Doble", amount: "500.00", position: 1 });
  await q().insert(s.programCountries).values({ programId: program, targetId: country });
  actAs("administrador");
});

test.each(["producto", "marketing"] as const)("%s cannot preview or delete: forbidden and nothing changes", async (role) => {
  actAs(role);
  const before = await sizes();
  expect(await previewDelete("program", program)).toEqual({ error: "forbidden" });
  expect(await confirmDelete("program", program, { counts: PROGRAM_CASCADE, token: "x" })).toEqual({ error: "forbidden" });
  expect(await sizes()).toEqual(before);
});

type Preview = { counts: Record<string, number>; token: string };
const preview = async (entity: string, id: string) => (await previewDelete(entity, id)) as Preview;

test("016 R6: a cancelled booking conflicts in departure, program and batch deletion", async () => {
  const targets = [{ id: departure, version: 1 }];
  const [issuedDeparture, issuedProgram, issuedBatch] = await Promise.all([
    preview("departure", departure), preview("program", program), previewDeleteDeparturesAction(targets),
  ]);
  await q().insert(s.bookings).values({ departureId: departure, agency: "Agencia", status: "anulada" });
  expect(await previewDelete("departure", departure)).toEqual({ error: "conflict" });
  expect(await previewDelete("program", program)).toEqual({ error: "conflict" });
  expect(await previewDeleteDeparturesAction(targets)).toEqual({ error: "conflict" });
  expect(await confirmDelete("departure", departure, issuedDeparture)).toEqual({ error: "conflict" });
  expect(await confirmDelete("program", program, issuedProgram)).toEqual({ error: "conflict" });
  expect(await deleteDeparturesAction(targets, issuedBatch)).toEqual({ error: "conflict" });
  expect(await q().$count(s.bookings)).toBe(1);
});

test("Administrador without confirmation gets only the count; a different count, token, entity or admin is a conflict", async () => {
  const before = await sizes();
  const issued = await preview("program", program);
  expect(issued).toEqual({ counts: PROGRAM_CASCADE, token: expect.any(String) });
  const { token } = issued;
  for (const counts of [{ ...PROGRAM_CASCADE, departures: 1 }, { programs: 1 }, { ...PROGRAM_CASCADE, users: 0 }])
    expect(await confirmDelete("program", program, { counts, token })).toEqual({ error: "conflict" });
  // R8: the count alone, without a server-issued preview, is not a confirmation.
  expect(await confirmDelete("program", program, { counts: PROGRAM_CASCADE, token: "forged" })).toEqual({ error: "conflict" });
  expect(await confirmDelete("program", program, PROGRAM_CASCADE)).toEqual({ error: "validation" });
  expect(await confirmDelete("departure", departure, { counts: (await preview("departure", departure)).counts, token })).toEqual({ error: "conflict" });
  whoami.mockResolvedValue({ userId: team.producto!, role: "administrador" }); // another administrador
  expect(await confirmDelete("program", program, issued)).toEqual({ error: "conflict" });
  expect(await sizes()).toEqual(before);
});

test("api.md §5: a forged or malformed token is a conflict before any lock, even while the row is locked", async () => {
  const [banner] = await q().insert(s.banners).values({ slot: "popup", alt: "Banner", popupFormat: "texto", popupKind: "noticia", popupFrequency: "sesion", popupDelaySeconds: 2, title: "B" }).returning();
  const issued = await preview("banner", banner.id);
  expect(issued.token).toMatch(/^1\.[\w-]{43}$/);
  const locked = Promise.withResolvers<void>(), release = Promise.withResolvers<void>();
  const holder = q().transaction(async (tx) => {
    await tx.select().from(s.banners).where(eq(s.banners.id, banner.id)).for("update");
    locked.resolve();
    await release.promise;
  });
  await locked.promise;
  try {
    const hmac = issued.token.slice(2);
    for (const token of ["forged", hmac, `2.${hmac}`, `.${hmac}`, `01.${hmac}`, `1.${hmac.slice(1)}x`, `${issued.token}.`])
      expect(await confirmDelete("banner", banner.id, { counts: issued.counts, token })).toEqual({ error: "conflict" });
  } finally {
    release.resolve();
    await holder;
  }
  expect(await confirmDelete("banner", banner.id, issued)).toEqual({ deleted: { banners: 1, banner_slides: 0 } });
});

test("the right confirmation deletes the program and its cascade; the state log stays", async () => {
  await q().insert(s.stateChanges).values({ entity: "program", entityId: program, fromState: "borrador", toState: "publicado", source: "manual", actor: "x" });
  expect(await confirmDelete("program", program, await preview("program", program))).toEqual({ deleted: PROGRAM_CASCADE });
  expect([...(await sizes()), await q().$count(s.stateChanges)]).toEqual([0, 0, 0, 0, 0, 1, 1]);
  const events = await q().select().from(s.cmsAuditEvents).where(eq(s.cmsAuditEvents.action, "baja"));
  expect(events).toContainEqual(expect.objectContaining({ entity: "program", entityId: program, record: expect.stringMatching(/^MTPE-/) }));
  expect(events).toContainEqual(expect.objectContaining({ entity: "departure", record: expect.stringMatching(/^MTPE-\d+ · \d{4}-/) }));
});

test("a quota change in flight during the confirmation is waited for and counted: conflict, nothing deleted", async () => {
  const issued = await preview("program", program);
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  let locked = () => {};
  const isLocked = new Promise<void>((resolve) => (locked = resolve));
  // Same steps as updateQuota: lock the departure, add history, commit later.
  const writer = q().transaction(async (tx) => {
    await tx.select().from(s.departures).where(eq(s.departures.id, departure)).for("update");
    await tx.insert(s.quotaHistory).values({ departureId: departure, newQuota: 8, source: "manual", actor: "x" });
    locked();
    await held;
  });
  await isLocked;
  const confirming = confirmDelete("program", program, issued);
  const waiting = sql`select count(*)::int as n from pg_stat_activity
    where wait_event_type = 'Lock' and application_name = current_setting('application_name')`;
  while (((await q().execute(waiting)).rows[0] as { n: number }).n === 0);
  release();
  await writer;
  expect(await confirming).toEqual({ error: "conflict" });
  expect(await sizes()).toEqual([1, 2, 3, 1, 1, 1]);
});

test("a departure goes with its quota history; a promotion or term in use is a conflict, once unused it deletes alone", async () => {
  const counts = { departures: 1, quota_history: 2 };
  expect(await confirmDelete("departure", departure, await preview("departure", departure))).toEqual({ deleted: counts });
  expect(await sizes()).toEqual([1, 1, 0, 1, 1, 1]);
  await q().update(s.departures).set({ promotionId: promotion });
  expect(await previewDelete("promotion", promotion)).toEqual({ error: "conflict" });
  expect(await previewDelete("country", country)).toEqual({ error: "conflict" });
  await q().update(s.departures).set({ promotionId: null });
  // 013 R2: assigned between the preview and the confirmation, it is still a conflict.
  const freed = await preview("promotion", promotion);
  await q().update(s.departures).set({ promotionId: promotion });
  expect(await confirmDelete("promotion", promotion, freed)).toEqual({ error: "conflict" });
  await q().update(s.departures).set({ promotionId: null });
  // T3a P1 (ADR-005): edited to v2 between the preview and the confirmation, with the same count, it is a conflict.
  const atV1 = await preview("promotion", promotion);
  await q().update(s.promotions).set({ label: "Hot 2", version: 2 });
  expect(await confirmDelete("promotion", promotion, atV1)).toEqual({ error: "conflict" });
  const unused = await preview("promotion", promotion);
  expect(unused.counts).toEqual({ promotions: 1 });
  expect(await confirmDelete("promotion", promotion, unused)).toEqual({ deleted: { promotions: 1 } });
  const [{ id: zone }] = await q().insert(s.zones).values({ name: "Europa" }).returning();
  expect(await confirmDelete("zone", zone, await preview("zone", zone))).toEqual({ deleted: { zones: 1 } });
});

// R19: role × action for the new catalog entities. Deleting stays Administrador only, as in 002.
const NEW_LEAVES = [
  ["origin", s.origins, { name: "CDMX" }, "origins"],
  ["cruiseLine", s.cruiseLines, { name: "MSC" }, "cruise_lines"],
  ["tour", s.tourCatalog, { name: "Capri", body: "Barco", amount: "90.00" }, "tour_catalog"],
] as const;
const ROLE_X_LEAF = (["producto", "marketing"] as const).flatMap((role) => NEW_LEAVES.map((leaf) => [role, ...leaf] as const));

test.each(ROLE_X_LEAF)("spec 009: %s cannot preview or delete a %s", async (role, entity, table, row, key) => {
  const [{ id }] = await q().insert(table).values(row as never).returning({ id: table.id });
  actAs(role);
  expect(await previewDelete(entity, id)).toEqual({ error: "forbidden" });
  expect(await confirmDelete(entity, id, { counts: { [key]: 1 }, token: "x" })).toEqual({ error: "forbidden" });
  expect(await q().$count(table)).toBe(1);
});

test("spec 009: a cruise line in use is a conflict; origins, tours and unused cruise lines delete alone", async () => {
  const [{ id: line }] = await q().insert(s.cruiseLines).values({ name: "MSC" }).returning();
  const [{ id: origin }] = await q().insert(s.origins).values({ name: "CDMX" }).returning();
  const [{ id: tour }] = await q().insert(s.tourCatalog).values({ name: "Capri", body: "Barco", amount: "90.00" }).returning();
  await q().update(s.programs).set({ cruiseLineId: line, origin: "CDMX" });
  await q().insert(s.optionalTours).values({ programId: program, name: "Capri", body: "Barco", position: 1 });
  expect(await previewDelete("cruiseLine", line)).toEqual({ error: "conflict" });
  expect(await confirmDelete("origin", origin, await preview("origin", origin))).toEqual({ deleted: { origins: 1 } });
  expect(await confirmDelete("tour", tour, await preview("tour", tour))).toEqual({ deleted: { tour_catalog: 1 } });
  await q().update(s.programs).set({ cruiseLineId: null });
  expect(await confirmDelete("cruiseLine", line, await preview("cruiseLine", line))).toEqual({ deleted: { cruise_lines: 1 } });
  expect(await q().$count(s.optionalTours)).toBe(1);
});

test("spec 009: a program's related links are counted and deleted from both sides", async () => {
  const others = await q().insert(s.programs).values([
    { mtpeCode: 10002, title: "Paris", days: 3, nights: 2 },
    { mtpeCode: 10003, title: "Lisboa", days: 3, nights: 2 },
  ]).returning();
  await q().insert(s.programRelated).values([
    { programId: program, relatedId: others[0].id, position: 1 },
    { programId: others[1].id, relatedId: program, position: 1 },
    { programId: others[0].id, relatedId: others[1].id, position: 1 },
  ]);
  const issued = await preview("program", program);
  expect(issued.counts).toEqual({ ...PROGRAM_CASCADE, program_related: 2 });
  expect(await confirmDelete("program", program, issued)).toEqual({ deleted: { ...PROGRAM_CASCADE, program_related: 2 } });
  expect(await q().$count(s.programRelated)).toBe(1);
});

test("bad entity, id or confirmation is validation; an unknown id is conflict", async () => {
  expect(await previewDelete("users", program)).toEqual({ error: "validation" });
  expect(await previewDelete("program", "1")).toEqual({ error: "validation" });
  expect(await confirmDelete("program", program, { counts: { programs: -1 }, token: "x" })).toEqual({ error: "validation" });
  expect(await confirmDelete("program", program, 3)).toEqual({ error: "validation" });
  expect(await previewDelete("program", "00000000-0000-4000-8000-000000000000")).toEqual({ error: "conflict" });
});

test("spec 005 R7: a media asset in use is a conflict; free, only the Administrador deletes it and then its R2 object", async () => {
  const key = "develop/paises_banderas/00000000-0000-4000-8000-000000000000.webp";
  const [asset] = await q().insert(s.mediaAssets).values({ folder: "paises_banderas", kind: "image", source: "r2", objectKey: key,
    mimeType: "image/webp", bytes: 1, width: 1, height: 1, sha256: "a".repeat(64), title: "Perú" }).returning();
  const [banner] = await q().insert(s.banners).values({ slot: "hero", alt: "Banner", title: "B", mediaAssetId: asset.id }).returning();
  await q().update(s.countries).set({ flagKey: key });
  expect(await previewDelete("mediaAsset", asset.id)).toEqual({ error: "conflict" });
  await q().update(s.countries).set({ flagKey: null });
  await q().insert(s.programMedia).values({ programId: program, mediaAssetId: asset.id, slot: "card", position: 0 });
  expect(await previewDelete("mediaAsset", asset.id)).toEqual({ error: "conflict" });
  await q().delete(s.programMedia);
  expect(await previewDelete("mediaAsset", asset.id)).toEqual({ error: "conflict" }); // still the banner's
  expect(await confirmDelete("banner", banner.id, await preview("banner", banner.id))).toEqual({ deleted: { banners: 1, banner_slides: 0 } });
  const issued = await preview("mediaAsset", asset.id);
  expect(issued.counts).toEqual({ media_assets: 1 });
  actAs("marketing");
  expect(await confirmDelete("mediaAsset", asset.id, issued)).toEqual({ error: "forbidden" });
  expect(deleteMediaObject).not.toHaveBeenCalled();
  actAs("administrador");
  expect(await confirmDelete("mediaAsset", asset.id, issued)).toEqual({ deleted: { media_assets: 1 } });
  expect(deleteMediaObject).toHaveBeenCalledExactlyOnceWith(key, expect.any(AbortSignal));
  expect(await q().$count(s.mediaAssets)).toBe(0);
});

test("spec 005 R3 and R7: after the 10 s R2 timeout the delete answers and confirming the same key cannot recreate the row", async () => {
  vi.mocked(headAndSniffObject).mockResolvedValue({ bytes: 9, contentType: "video/mp4", mime: "video/mp4" });
  const signedUpload = await requestVideoUpload({ folder: "programas", mimeType: "video/mp4", bytes: 9 }, team.administrador!);
  const key = (signedUpload as { objectKey: string }).objectKey;
  const confirm = () => confirmVideoUpload({ folder: "programas", objectKey: key, title: "V" }, team.administrador!);
  const asset = (await confirm()) as { id: string };
  const issued = await preview("mediaAsset", asset.id);
  let inR2 = true, finishR2 = () => {}, entered = () => {};
  const inFlight = new Promise<void>((resolve) => (entered = resolve));
  vi.mocked(deleteMediaObject).mockImplementationOnce(() => {
    entered();
    return new Promise<void>((resolve) => (finishR2 = () => { inR2 = false; resolve(); }));
  });
  const errors = vi.spyOn(console, "error").mockImplementation(() => {});
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  try {
    const deleting = confirmDelete("mediaAsset", asset.id, issued);
    await inFlight;
    await vi.advanceTimersByTimeAsync(10_000);
    expect(await deleting).toEqual({ deleted: { media_assets: 1 } });
  } finally {
    vi.useRealTimers();
  }
  expect(inR2).toBe(true); // DeleteObject still in flight
  vi.mocked(headAndSniffObject).mockClear();
  expect(await confirm()).toEqual({ error: "validation" });
  expect(headAndSniffObject).not.toHaveBeenCalled();
  finishR2();
  expect(await q().$count(s.mediaAssets)).toBe(0);
  expect(errors).toHaveBeenCalledWith(`media_r2_delete_orphan key=${key} error=TimeoutError`);
  errors.mockRestore();
});

test("spec 005 R7: 14 concurrent media deletes with R2 held over 3 s all reach R2 at once while the pool keeps answering", async () => {
  const assets = await q().insert(s.mediaAssets).values(Array.from({ length: 14 }, (_, i) => ({ folder: "programas" as const, kind: "video" as const,
    source: "r2" as const, objectKey: `local/programas/00000000-0000-4000-8000-0000000001${10 + i}.mp4`, mimeType: "video/mp4", bytes: 9, title: "V" }))).returning();
  const issued = await Promise.all(assets.map(({ id }) => preview("mediaAsset", id)));
  let entered = 0, released = false;
  const held = new Promise<void>((resolve) => setTimeout(() => { released = true; resolve(); }, 3_500));
  for (let i = assets.length; i > 0; i--) vi.mocked(deleteMediaObject).mockImplementationOnce(async () => { entered++; await held; });
  const deleting = Promise.all(assets.map(({ id }, i) => confirmDelete("mediaAsset", id, issued[i])));
  await vi.waitFor(() => expect(entered).toBe(assets.length), { timeout: 3_000, interval: 20 });
  const started = Date.now();
  expect((await q().execute(sql`select 1 as one`)).rows).toEqual([{ one: 1 }]);
  expect(Date.now() - started).toBeLessThan(1_000);
  expect(released).toBe(false);
  expect(await deleting).toEqual(assets.map(() => ({ deleted: { media_assets: 1 } })));
  expect(await q().$count(s.mediaAssets)).toBe(0);
}, 15_000);

const image = (name: string) => ({ folder: "banners" as const, kind: "image" as const, source: "r2" as const, objectKey: `develop/banners/${name}.webp`,
  mimeType: "image/webp", bytes: 1, width: 1, height: 1, sha256: "a".repeat(64), title: name });

test("025 R4: an image assigned to an own tour after preview blocks deletion", async () => {
  const [asset] = await q().insert(s.mediaAssets).values(image("tour-sample")).returning();
  const issued = await preview("mediaAsset", asset.id);
  await q().insert(s.optionalTours).values({ programId: program, name: "Excursión de ejemplo", body: "", position: 0, mediaAssetId: asset.id });
  expect(await previewDelete("mediaAsset", asset.id)).toEqual({ error: "conflict" });
  expect(await confirmDelete("mediaAsset", asset.id, issued)).toEqual({ error: "conflict" });
  expect(deleteMediaObject).not.toHaveBeenCalled();
});

test("013 R2: a banner goes with its slides and keeps its media; a slide change after the preview is a conflict", async () => {
  const [wide, square] = await q().insert(s.mediaAssets).values([image("wide"), image("square")]).returning();
  const [banner] = await q().insert(s.banners).values({ slot: "popup", alt: "Banner", popupFormat: "carrusel", title: "C" }).returning();
  await q().insert(s.bannerSlides).values([1, 2, 3].map((position) => ({ bannerId: banner.id, position, mediaAssetId: position === 2 ? square.id : wide.id })));
  const issued = await preview("banner", banner.id);
  expect(issued.counts).toEqual({ banners: 1, banner_slides: 3 });
  for (const role of ["marketing", "producto"] as const) {
    actAs(role);
    expect(await previewDelete("banner", banner.id)).toEqual({ error: "forbidden" });
    expect(await confirmDelete("banner", banner.id, issued)).toEqual({ error: "forbidden" });
  }
  actAs("administrador");
  await q().update(s.banners).set({ title: "C2", version: 2 });
  expect(await confirmDelete("banner", banner.id, issued)).toEqual({ error: "conflict" }); // edited, same count
  const atV2 = await preview("banner", banner.id);
  await q().delete(s.bannerSlides).where(eq(s.bannerSlides.position, 3));
  expect(await confirmDelete("banner", banner.id, atV2)).toEqual({ error: "conflict" });
  expect(await confirmDelete("banner", banner.id, await preview("banner", banner.id))).toEqual({ deleted: { banners: 1, banner_slides: 2 } });
  expect([await q().$count(s.banners), await q().$count(s.bannerSlides), await q().$count(s.mediaAssets)]).toEqual([0, 0, 2]);
  expect(await q().select().from(s.cmsAuditEvents).where(eq(s.cmsAuditEvents.entityId, banner.id))).toMatchObject([
    { entity: "banner", action: "baja", record: "C2", summary: { fields: ["slides"] } },
  ]);
  expect(deleteMediaObject).not.toHaveBeenCalled();
});

test.each(["mobile art", "carrusel slide"] as const)("013 R2: a media asset used as %s after the preview is a conflict at confirmation", async (use) => {
  const [free, other] = await q().insert(s.mediaAssets).values([image("free"), image("other")]).returning();
  const issued = await preview("mediaAsset", free.id);
  expect(issued.counts).toEqual({ media_assets: 1 });
  if (use === "mobile art") {
    await q().insert(s.banners).values({ slot: "hero", alt: "Banner", title: "H", mediaAssetId: other.id, mobileMediaAssetId: free.id });
  } else {
    const [popup] = await q().insert(s.banners).values({ slot: "popup", alt: "Banner", popupFormat: "carrusel", title: "C" }).returning();
    await q().insert(s.bannerSlides).values([free.id, other.id, other.id].map((mediaAssetId, i) => ({ bannerId: popup.id, position: i + 1, mediaAssetId })));
  }
  expect(await confirmDelete("mediaAsset", free.id, issued)).toEqual({ error: "conflict" });
  expect(await previewDelete("mediaAsset", free.id)).toEqual({ error: "conflict" });
  expect(await q().$count(s.mediaAssets)).toBe(2);
  expect(deleteMediaObject).not.toHaveBeenCalled();
});
