import { asc, eq, sql } from "drizzle-orm";
import { beforeEach, expect, test, vi } from "vitest";
import { saveBlockAction } from "../../app/admin/programas/actions";
import { getDb } from "../../db/client";
import { registerTestSchema } from "../../db/test-schema";
import * as t from "../../db/schema";
import type { Role } from "../auth/session";
import { type Block, blockAction, listProgramTours } from "./blocks";
import { upsertCatalogItem } from "./catalogs";
import { previewDelete } from "./delete";
import { getProgramForEditor } from "./editor";

registerTestSchema();
// Real requireRole, only the session lookup is faked (as batch.test.ts).
const sessionOf = vi.hoisted(() => vi.fn());
vi.mock("next/headers", async () => {
  const cookie = (await vi.importActual<typeof import("../auth/session")>("../auth/session")).SESSION_COOKIE;
  return { cookies: () => Promise.resolve(new Map([[cookie, { value: "blk" }]])) };
});
vi.mock(import("../auth/session"), async (real) => ({ ...(await real()), validateSessionToken: sessionOf }));

const HASH = `$argon2id$v=19$m=19456,t=2,p=1$${"K".repeat(21)}A$${"K".repeat(42)}A`;
const NOBODY = "00000000-0000-4000-8000-000000000000";
const staff: Partial<Record<Role, string>> = {};
const pg = () => getDb();
const signIn = (role: Role) => sessionOf.mockResolvedValue({ userId: staff[role]!, role });
let program = "";
let other = "";
const ref: Record<"country" | "country2" | "zone" | "tour" | "promo" | "airline", string> = { country: "", country2: "", zone: "", tour: "", promo: "", airline: "" };
const version = async () => (await pg().select({ v: t.programs.version }).from(t.programs).where(eq(t.programs.id, program)))[0].v;

// Two valid row lists per block (first, then the replacement) and the stored columns to compare.
const CASES: Record<Block, () => { first: unknown[]; second: unknown[]; read: () => Promise<unknown[]>; stored: unknown[] }> = {
  rates: () => ({ first: [{ label: "Doble", amount: 1499 }, { label: "Triple", amount: 1399.5 }], second: [{ label: "Simple", amount: 1999.99 }],
    read: () => pg().select({ label: t.programRates.label, amount: t.programRates.amount, position: t.programRates.position }).from(t.programRates),
    stored: [{ label: "Simple", amount: "1999.99", position: 0 }] }),
  supplements: () => ({ first: [{ label: "Aéreo", amount: 300 }], second: [{ label: "Seguro", amount: 45 }, { label: "Tren", amount: 0 }],
    read: () => pg().select({ label: t.supplements.label, position: t.supplements.position }).from(t.supplements).orderBy(asc(t.supplements.position)),
    stored: [{ label: "Seguro", position: 0 }, { label: "Tren", position: 1 }] }),
  hotels: () => ({ first: [{ country: "España", city: "Madrid", hotel: "NH", hotelCategory: "4*" }], second: [{ country: "Francia", city: "París", hotel: "Ibis", hotelCategory: "3*" }],
    read: () => pg().select({ city: t.programHotels.city, hotelCategory: t.programHotels.hotelCategory }).from(t.programHotels),
    stored: [{ city: "París", hotelCategory: "3*" }] }),
  itinerary: () => ({ first: [{ day: 1, title: "Lima", body: "Vuelo." }, { day: 2, title: "Madrid", body: "" }], second: [{ day: 1, title: "Cusco", body: "City tour." }],
    read: () => pg().select({ day: t.itineraryDays.day, title: t.itineraryDays.title, body: t.itineraryDays.body }).from(t.itineraryDays),
    stored: [{ day: 1, title: "Cusco", body: "City tour." }] }),
  lists: () => ({ first: [{ kind: "incluye", body: "Vuelos" }], second: [{ kind: "no_incluye", body: "Propinas" }, { kind: "requisito", body: "Pasaporte" }],
    read: () => pg().select({ kind: t.programListItems.kind, position: t.programListItems.position }).from(t.programListItems).orderBy(asc(t.programListItems.position)),
    stored: [{ kind: "no_incluye", position: 0 }, { kind: "requisito", position: 1 }] }),
  tours: () => ({ first: [{ name: "Toledo", body: "Medio día", amount: 60 }], second: [{ name: "Segovia", body: "", amount: null }],
    read: () => pg().select({ name: t.optionalTours.name, amount: t.optionalTours.amount }).from(t.optionalTours),
    stored: [{ name: "Segovia", amount: null }] }),
  countries: () => ({ first: [ref.country, ref.country2], second: [ref.country2],
    read: () => pg().select({ id: t.programCountries.targetId }).from(t.programCountries), stored: [{ id: ref.country2 }] }),
  zones: () => ({ first: [ref.zone], second: [], read: () => pg().select().from(t.programZones), stored: [] }),
  sharedTours: () => ({ first: [ref.tour], second: [], read: () => pg().select().from(t.programOptionalTours), stored: [] }),
  cardPromotions: () => ({ first: [ref.promo], second: [], read: () => pg().select().from(t.programCardPromotions), stored: [] }),
  airlines: () => ({ first: [], second: [ref.airline],
    read: () => pg().select({ id: t.programAirlines.targetId, by: t.programAirlines.createdBy }).from(t.programAirlines),
    stored: [{ id: ref.airline, by: staff.producto }] }),
  related: () => ({ first: [other], second: [other.toUpperCase()],
    read: () => pg().select({ id: t.programRelated.relatedId, position: t.programRelated.position }).from(t.programRelated),
    stored: [{ id: other, position: 0 }] }),
};
const BLOCKS = Object.keys(CASES) as Block[];

beforeEach(async () => {
  await pg().execute(sql`truncate ${t.programs}, ${t.countries}, ${t.zones}, ${t.promotions}, ${t.airlines}, ${t.tourCatalog}, ${t.mediaAssets}, ${t.users} cascade`);
  for (const role of ["marketing", "producto", "administrador"] as const) {
    staff[role] = (await pg().insert(t.users).values({ email: `${role}@blocks.test`, passwordHash: HASH, role }).returning())[0].id;
  }
  [{ id: program }, { id: other }] = await pg()
    .insert(t.programs)
    .values([
      { mtpeCode: 10001, title: "Europa", days: 10, nights: 9 },
      { mtpeCode: 10002, title: "Asia", days: 8, nights: 7 },
    ])
    .returning();
  [{ id: ref.country }, { id: ref.country2 }] = await pg().insert(t.countries).values([{ name: "España" }, { name: "Francia" }]).returning();
  [{ id: ref.zone }] = await pg().insert(t.zones).values({ name: "Europa" }).returning();
  [{ id: ref.tour }] = await pg().insert(t.tourCatalog).values({ name: "Barcelona", body: "" }).returning();
  [{ id: ref.promo }] = await pg().insert(t.promotions).values({ name: "Interna", label: "Oferta", color: "#112233" }).returning();
  await pg().insert(t.departures).values({ programId: program, date: "2027-02-10", quotaVisible: false, promotionId: ref.promo, priceDouble: "499" });
  ref.airline = (await pg().insert(t.airlines).values({ name: "Iberia" }).returning())[0].id;
  signIn("producto");
});

test.each(BLOCKS)("R10: saving «%s» replaces all its rows and bumps the program version", async (block) => {
  const { first, second, read, stored } = CASES[block]();
  expect(await saveBlockAction(program, 1, block, first)).toEqual({ version: 2 });
  expect(await read()).toHaveLength(first.length);
  expect(await saveBlockAction(program, 2, block, second)).toEqual({ version: 3 });
  expect(await read()).toEqual(stored);
});

test.each(BLOCKS)("R10: a stale version on «%s» is a conflict and nothing changes", async (block) => {
  const { first, second, read } = CASES[block]();
  await saveBlockAction(program, 1, block, first);
  const before = await read();
  expect(await saveBlockAction(program, 1, block, second)).toEqual({ error: "conflict" });
  expect(await saveBlockAction(NOBODY, 1, block, second)).toEqual({ error: "conflict" });
  expect(await read()).toEqual(before);
  expect(await version()).toBe(2);
});

test.each<[Block, unknown]>([
  ["rates", [{ label: "Doble", amount: -1 }]], ["rates", [{ label: "Doble", amount: 10.001 }]], ["rates", [{ label: " ", amount: 10 }]],
  ["rates", [{ label: "Doble", amount: 10.000000001 }]], ["rates", [{ label: "Doble", amount: 10.005 }]], ["rates", [{ label: "Doble", amount: 10.123 }]],
  ["supplements", [{ label: "Aéreo", amount: "300" }]], ["hotels", [{ country: "España", city: "Madrid", hotel: "NH" }]],
  ["itinerary", [{ day: 0, title: "Lima", body: "" }]], ["itinerary", [{ day: 1, title: "Lima", body: "", photo: "x" }]],
  ["lists", [{ kind: "otro", body: "Vuelos" }]], ["tours", [{ name: "Toledo", body: "", amount: 60, addToCatalog: "sí" }]],
  ["tours", [{ name: "Toledo", body: "", amount: 10.000000001 }]],
  ["tours", [{ name: "Toledo", body: "", amount: 1, addToCatalog: true }, { name: "Toledo", body: "", amount: 2, addToCatalog: true }]],
  ["countries", ["España"]], ["countries", [NOBODY]], ["airlines", [NOBODY]], ["related", "not-a-list"], ["unknown" as Block, []],
])("R10: invalid «%s» rows are validation and nothing changes", async (block, rows) => {
  expect(await saveBlockAction(program, 1, block, rows)).toEqual({ error: "validation" });
  expect(await version()).toBe(1);
});

test("R10: valid monetary amounts with up to 2 decimals are saved and formatted", async () => {
  const rows = [
    { label: "Cero", amount: 0 },
    { label: "Entero", amount: 10 },
    { label: "Uno", amount: 10.5 },
    { label: "Dos", amount: 10.99 },
    { label: "Máximo", amount: 99_999_999.99 },
  ];
  expect(await saveBlockAction(program, 1, "rates", rows)).toEqual({ version: 2 });
  expect(await pg().select({ amount: t.programRates.amount }).from(t.programRates).orderBy(asc(t.programRates.position)))
    .toEqual([{ amount: "0.00" }, { amount: "10.00" }, { amount: "10.50" }, { amount: "10.99" }, { amount: "99999999.99" }]);
});

test("015 R3: edits to a shared tour reach all linked programs and an in-use tour cannot be deleted", async () => {
  expect(await saveBlockAction(program, 1, "sharedTours", [ref.tour])).toEqual({ version: 2 });
  expect(await saveBlockAction(other, 1, "sharedTours", [ref.tour])).toEqual({ version: 2 });
  expect(await saveBlockAction(program, 2, "tours", [{ name: "Toledo", body: "", amount: null }])).toEqual({ version: 3 });

  signIn("administrador");
  const changed = { name: "Barcelona histórica", body: "Centro", city: "Barcelona", amount: "19.00" };
  expect(await upsertCatalogItem("tour", ref.tour, changed)).toEqual({ id: ref.tour });
  const tours = await listProgramTours(program);
  expect(tours).toHaveLength(2);
  expect(tours).toEqual(expect.arrayContaining([
    expect.objectContaining({ name: "Toledo", position: 0, shared: false }),
    expect.objectContaining({ ...changed, id: ref.tour, position: 0, shared: true }),
  ]));
  expect(await listProgramTours(other)).toMatchObject([{ ...changed, id: ref.tour, position: 0, shared: true }]);
  expect(await previewDelete("tour", ref.tour, staff.administrador!)).toEqual({ error: "conflict" });
});

test("025 R4: an image-only edit is versioned, audited and returned to the editor", async () => {
  const [image] = await pg().insert(t.mediaAssets).values({
    folder: "tours_opcionales", kind: "image", source: "r2", objectKey: "develop/tours_opcionales/sample.webp",
    mimeType: "image/webp", bytes: 10, width: 10, height: 10, sha256: "a".repeat(64), title: "Imagen de ejemplo",
  }).returning();
  const tour = { name: "Excursión de ejemplo", body: "", amount: null };
  expect(await saveBlockAction(program, 1, "tours", [tour])).toEqual({ version: 2 });
  const audit = () => pg().$count(t.cmsAuditEvents, eq(t.cmsAuditEvents.entityId, program));
  const before = await audit();
  expect(await saveBlockAction(program, 2, "tours", [{ ...tour, mediaAssetId: image.id.toUpperCase() }])).toEqual({ version: 3 });
  expect((await getProgramForEditor(program))?.optionalTours).toMatchObject([{ ...tour, mediaAssetId: image.id, shared: false }]);
  expect(await audit()).toBe(before + 1);
  expect(await pg().select({ summary: t.cmsAuditEvents.summary }).from(t.cmsAuditEvents).where(eq(t.cmsAuditEvents.entityId, program)))
    .toEqual([{ summary: { fields: ["tours"] } }, { summary: { fields: ["tours"] } }]);
  expect(await saveBlockAction(program, 3, "tours", [{ ...tour, mediaAssetId: null }])).toEqual({ version: 4 });
  expect(await listProgramTours(program)).toMatchObject([{ ...tour, mediaAssetId: null }]);
});

test("025 R4: missing and video assets abort the save without changing either catalog or program", async () => {
  const [video] = await pg().insert(t.mediaAssets).values({
    folder: "banners", kind: "video", source: "external", externalUrl: "https://example.test/video",
    mimeType: "text/html", bytes: 0, title: "Vídeo de ejemplo",
  }).returning();
  const tour = { name: "Excursión de ejemplo", body: "", amount: null };
  expect(await saveBlockAction(program, 1, "tours", [tour])).toEqual({ version: 2 });
  const saved = await listProgramTours(program);
  for (const mediaAssetId of [NOBODY, video.id, "invalid"]) {
    expect(await saveBlockAction(program, 2, "tours", [{ ...tour, name: "Otra excursión", addToCatalog: true, mediaAssetId }]))
      .toEqual({ error: "validation" });
    expect(await version()).toBe(2);
    expect(await listProgramTours(program)).toEqual(saved);
    expect(await pg().$count(t.tourCatalog)).toBe(1);
  }
});

test("015 R3: a card promotion needs a non-retired departure from its own program", async () => {
  expect(await saveBlockAction(other, 1, "cardPromotions", [ref.promo])).toEqual({ error: "validation" });
  expect(await saveBlockAction(program, 1, "cardPromotions", [ref.promo])).toEqual({ version: 2 });
  await pg().update(t.departures).set({ state: "retirado" }).where(eq(t.departures.programId, program));
  expect(await saveBlockAction(program, 2, "cardPromotions", [ref.promo])).toEqual({ error: "validation" });
  expect(await version()).toBe(2);
  expect(await pg().select().from(t.programCardPromotions)).toMatchObject([{ programId: program, promotionId: ref.promo, position: 0 }]);
});

test("R10: ids must exist and not repeat; a program is not related to itself; bad program id or version is validation", async () => {
  expect(await saveBlockAction(program, 1, "countries", [ref.country, ref.country])).toEqual({ error: "validation" });
  expect(await saveBlockAction(program, 1, "countries", [ref.country, NOBODY])).toEqual({ error: "validation" });
  expect(await saveBlockAction(program, 1, "related", [program])).toEqual({ error: "validation" });
  expect(await saveBlockAction(program.toUpperCase(), 1, "related", [program.toUpperCase()])).toEqual({ error: "validation" });
  expect(await saveBlockAction("x", 1, "rates", [])).toEqual({ error: "validation" });
  expect(await saveBlockAction(program, 0, "rates", [])).toEqual({ error: "validation" });
  expect(await pg().select().from(t.programCountries)).toEqual([]);
  expect(await version()).toBe(1);
});

test("R10: saving a block only replaces rows of that program", async () => {
  expect(await saveBlockAction(other, 1, "rates", [{ label: "Asia Doble", amount: 2100 }])).toEqual({ version: 2 });
  expect(await saveBlockAction(program, 1, "rates", [{ label: "Europa Doble", amount: 1500 }])).toEqual({ version: 2 });
  expect(await saveBlockAction(program, 2, "rates", [])).toEqual({ version: 3 });
  expect(await pg().select({ programId: t.programRates.programId, label: t.programRates.label }).from(t.programRates))
    .toEqual([{ programId: other, label: "Asia Doble" }]);
});

test("R17: a new tour is saved in tour_catalog and optional_tours in the same transaction; a taken name or conflict changes nothing", async () => {
  const [image] = await pg().insert(t.mediaAssets).values({
    folder: "tours_opcionales", kind: "image", source: "r2", objectKey: "develop/tours_opcionales/catalog-sample.webp",
    mimeType: "image/webp", bytes: 10, width: 10, height: 10, sha256: "a".repeat(64), title: "Imagen de ejemplo",
  }).returning();
  const rows = [
    { name: "Toledo", body: "Medio día", amount: 60, addToCatalog: true, mediaAssetId: image.id },
    { name: "Ávila", body: "Del catálogo", amount: null },
  ];
  expect(await saveBlockAction(program, 1, "tours", rows)).toEqual({ version: 2 });
  expect(await pg().select().from(t.tourCatalog).where(eq(t.tourCatalog.name, "Toledo")))
    .toMatchObject([{ name: "Toledo", body: "Medio día", amount: "60.00", createdBy: staff.producto, mediaAssetId: image.id }]);
  const tours = () => pg().select({ name: t.optionalTours.name, position: t.optionalTours.position }).from(t.optionalTours).orderBy(asc(t.optionalTours.position));
  expect(await tours()).toEqual([{ name: "Toledo", position: 0 }, { name: "Ávila", position: 1 }]);
  // Repeating the same addToCatalog request with stale version 1 must be conflict, not validation, and write nothing.
  expect(await saveBlockAction(program, 1, "tours", rows)).toEqual({ error: "conflict" });
  // Same name again as new (even alongside a fresh tour): already in the catalog, so validation and full rollback.
  expect(await saveBlockAction(program, 2, "tours", [{ ...rows[0], body: "Otro" }, { name: "Cuenca", body: "", amount: 50, addToCatalog: true }]))
    .toEqual({ error: "validation" });
  // Stale version with a brand-new catalog tour: conflict and tour_catalog stays untouched.
  expect(await saveBlockAction(program, 1, "tours", [{ name: "Segovia", body: "Día", amount: 80, addToCatalog: true }])).toEqual({ error: "conflict" });
  expect(await pg().$count(t.tourCatalog)).toBe(2);
  expect(await tours()).toHaveLength(2);
  expect(await version()).toBe(2);
  // Concurrent race adding the same tour name on two programs: one wins, the other rolls back to validation.
  const race = [{ name: "Córdoba", body: "Excursión", amount: 75, addToCatalog: true }];
  const outcomes = await Promise.all([saveBlockAction(program, 2, "tours", race), saveBlockAction(other, 1, "tours", race)]);
  expect(outcomes.filter((res) => "version" in res)).toHaveLength(1);
  expect(outcomes.filter((res) => "error" in res)).toEqual([{ error: "validation" }]);
  expect(await pg().$count(t.tourCatalog)).toBe(3);
  const events = await pg().select().from(t.cmsAuditEvents).where(eq(t.cmsAuditEvents.actor, staff.producto!));
  expect(events).toHaveLength(4);
  expect(events).toEqual(expect.arrayContaining([
    expect.objectContaining({ entity: "catalog", action: "alta", record: "Toledo", summary: { fields: ["tours"] } }),
    expect.objectContaining({ entity: "program", entityId: program, action: "cambio", summary: { fields: ["tours"] } }),
    expect.objectContaining({ entity: "catalog", action: "alta", record: "Córdoba" }),
  ]));
});

test("R19: role × block — Marketing is forbidden on every block; Producto and Administrador save", async () => {
  expect(BLOCKS.map((block) => [block, blockAction(block)])).toEqual([
    ["rates", "rates.write"], ["supplements", "rates.write"], ["hotels", "rates.write"],
    ...["itinerary", "lists", "tours", "countries", "zones", "sharedTours"].map((block) => [block, "programs.write"]),
    ["cardPromotions", "promotions.assign"], ["airlines", "programs.write"], ["related", "programs.write"],
  ]);
  let current = 1;
  for (const role of ["marketing", "producto", "administrador"] as const) {
    signIn(role);
    for (const block of BLOCKS) {
      const result = await saveBlockAction(program, current, block, CASES[block]().first);
      if (role === "marketing") expect(result, block).toEqual({ error: "forbidden" });
      else expect(result, `${role} ${block}`).toEqual({ version: ++current });
    }
  }
  signIn("marketing");
  expect(await saveBlockAction(program, current, "unknown", [])).toEqual({ error: "forbidden" });
  sessionOf.mockResolvedValue(null);
  await expect(saveBlockAction(program, current, "rates", [])).rejects.toThrow("NEXT_REDIRECT");
  expect(await version()).toBe(current);
});
