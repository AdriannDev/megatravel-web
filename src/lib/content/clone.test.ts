import { asc, eq, sql } from "drizzle-orm";
import { beforeEach, expect, test, vi } from "vitest";
import { cloneProgramAction } from "../../app/admin/programas/actions";
import { getDb } from "../../db/client";
import { registerTestSchema } from "../../db/test-schema";
import * as t from "../../db/schema";
import type { Role } from "../auth/session";
import { cloneProgram } from "./clone";

registerTestSchema();
// Real requireRole, only the session lookup is faked (as blocks.test.ts).
const sessionOf = vi.hoisted(() => vi.fn());
vi.mock("next/headers", async () => {
  const { SESSION_COOKIE } = await vi.importActual<typeof import("../auth/session")>("../auth/session");
  return { cookies: () => Promise.resolve(new Map([[SESSION_COOKIE, { value: "cln" }]])) };
});
vi.mock(import("../auth/session"), async (real) => ({ ...(await real()), validateSessionToken: sessionOf }));

const HASH = `$argon2id$v=19$m=19456,t=2,p=1$${"C".repeat(21)}A$${"C".repeat(42)}A`;
const NOBODY = "00000000-0000-4000-8000-000000000000";
const ids = { source: "", relA: "", relB: "", zone: "", zone2: "", destination: "", tour: "", cruise: "", promo: "", c1: "", c2: "", cat: "", air: "" };
const staff: Partial<Record<Role, string>> = {};
const pg = () => getDb();
const signIn = (role: Role) => sessionOf.mockResolvedValue({ userId: staff[role]!, role });

async function snapshot(id: string) {
  const db = pg();
  const [program] = await db.select().from(t.programs).where(eq(t.programs.id, id));
  return {
    program,
    departures: await db.select().from(t.departures).where(eq(t.departures.programId, id)).orderBy(asc(t.departures.date)),
    rates: await db.select().from(t.programRates).where(eq(t.programRates.programId, id)).orderBy(asc(t.programRates.position)),
    supplements: await db.select().from(t.supplements).where(eq(t.supplements.programId, id)).orderBy(asc(t.supplements.position)),
    itinerary: await db.select().from(t.itineraryDays).where(eq(t.itineraryDays.programId, id)).orderBy(asc(t.itineraryDays.day)),
    lists: await db.select().from(t.programListItems).where(eq(t.programListItems.programId, id)).orderBy(asc(t.programListItems.position)),
    hotels: await db.select().from(t.programHotels).where(eq(t.programHotels.programId, id)).orderBy(asc(t.programHotels.position)),
    tours: await db.select().from(t.optionalTours).where(eq(t.optionalTours.programId, id)).orderBy(asc(t.optionalTours.position)),
    countries: await db.select().from(t.programCountries).where(eq(t.programCountries.programId, id)).orderBy(asc(t.programCountries.targetId)),
    zones: await db.select().from(t.programZones).where(eq(t.programZones.programId, id)).orderBy(asc(t.programZones.position)),
    shared: await db.select().from(t.programOptionalTours).where(eq(t.programOptionalTours.programId, id)),
    card: await db.select().from(t.programCardPromotions).where(eq(t.programCardPromotions.programId, id)),
    airlines: await db.select().from(t.programAirlines).where(eq(t.programAirlines.programId, id)).orderBy(asc(t.programAirlines.targetId)),
    related: await db.select().from(t.programRelated).where(eq(t.programRelated.programId, id)).orderBy(asc(t.programRelated.position)),
  };
}

beforeEach(async () => {
  const db = pg();
  await db.execute(sql`truncate ${t.programs}, ${t.zones}, ${t.destinations}, ${t.tourCatalog}, ${t.cruiseLines}, ${t.promotions}, ${t.countries}, ${t.categories}, ${t.airlines}, ${t.stateChanges}, ${t.users} cascade`);
  await db.insert(t.settings).values({
    id: 1,
    defaultHotelNotes: ["Plantilla global hoteles"],
    defaultConditions: ["Plantilla global condiciones"],
  }).onConflictDoNothing();
  for (const role of ["marketing", "producto", "administrador"] as const) {
    staff[role] = (await db.insert(t.users).values({ email: `${role}@clone.test`, passwordHash: HASH, role }).returning())[0].id;
  }
  ids.zone = (await db.insert(t.zones).values({ name: "Europa" }).returning())[0].id;
  [{ id: ids.zone2 }] = await db.insert(t.zones).values({ name: "Mediterraneo" }).returning();
  [{ id: ids.destination }] = await db.insert(t.destinations).values({ name: "Europa del sur" }).returning();
  [{ id: ids.tour }] = await db.insert(t.tourCatalog).values({ name: "Roma", body: "Centro", city: "Roma" }).returning();
  ids.cruise = (await db.insert(t.cruiseLines).values({ name: "MSC" }).returning())[0].id;
  ids.promo = (await db.insert(t.promotions).values({ name: "Cyber", label: "Cyber", color: "#E11D48", startsOn: "2026-11-01", endsOn: "2026-12-31" }).returning())[0].id;
  [{ id: ids.c1 }, { id: ids.c2 }] = await db.insert(t.countries).values([{ name: "España" }, { name: "Francia" }]).returning();
  ids.cat = (await db.insert(t.categories).values({ name: "Circuitos" }).returning())[0].id;
  ids.air = (await db.insert(t.airlines).values({ name: "Iberia" }).returning())[0].id;

  const admin = { createdBy: staff.administrador, updatedBy: staff.administrador };
  [{ id: ids.source }, { id: ids.relA }, { id: ids.relB }] = await db.insert(t.programs).values([
    {
      mtpeCode: 10038, state: "publicado", title: "EUROPA CLÁSICA", days: 12, nights: 10, tier: "plus",
      destinationId: ids.destination, categoryId: ids.cat, flightLabel: "Vuelo directo",
      destination: "Europa del sur", flightLabelTyped: "Vuelo incluido", cities: ["MADRID", "París"], airRoute: "LIM-MAD-LIM",
      bookingUrl: "https://meganet.test/10038", descriptionUrl: "https://cafe.test/10038", reelUrl: "https://media.test/clip", reelCaption: "Presentacion", relatedSubtitle: "Otros viajes",
      origin: "Lima", hotelNotes: ["Llevar pasaporte"], rateNotes: ["Vigencia"], supplementNotes: ["Seguro"], useGlobalConditions: false, legalNotice: "No reembolsable",
      embedUrl: "https://youtube.com/watch?v=abc", cruiseLineId: ids.cruise, version: 4, ...admin,
    },
    { mtpeCode: 10039, title: "Italia", days: 8, nights: 7, ...admin },
    { mtpeCode: 10040, title: "Grecia", days: 9, nights: 8, ...admin },
  ]).returning();

  const [depPub, depRetired] = await db.insert(t.departures).values([
    {
      programId: ids.source, date: "2027-03-10", retirementLeadDays: 5, priceCondition: "Por persona", priority: 7, quota: 12, quotaVisible: true, lastSeats: true,
      priceDouble: "1599.50", pricePrevious: "1799.00", state: "publicado", promotionId: ids.promo, version: 3, ...admin,
    },
    {
      programId: ids.source, date: "2027-04-15", quota: 0, quotaVisible: false, lastSeats: false,
      priceDouble: "1200.00", pricePrevious: null, state: "retirado", promotionId: null, version: 2, ...admin,
    },
  ]).returning();

  await db.insert(t.departureOperations).values([
    { departureId: depPub.id, type: "tarifa_publicada", opState: "reduccion", initialQuota: 20 },
    { departureId: depRetired.id, type: "bloqueo", opState: "abierta", initialQuota: 0 },
  ]);
  await db.insert(t.bookings).values({ departureId: depPub.id, agency: "Agencia" });
  await db.insert(t.quotaMovements).values({ departureId: depPub.id, kind: "devuelto", delta: -8, reason: "Ajuste", origin: "operaciones" });
  await db.insert(t.operationDeadlines).values({ departureId: depPub.id, label: "Pago", dueOn: "2027-02-01" });
  await db.insert(t.quotaHistory).values({ departureId: depPub.id, oldQuota: 20, newQuota: 12, source: "manual", actor: staff.administrador!, ...admin });
  await db.insert(t.stateChanges).values([
    { entity: "program", entityId: ids.source, fromState: "borrador", toState: "publicado", reason: "Listo", source: "manual", actor: staff.administrador!, ...admin },
    { entity: "departure", entityId: depPub.id, fromState: "borrador", toState: "publicado", reason: "Alta", source: "manual", actor: staff.administrador!, ...admin },
  ]);
  await db.insert(t.programRates).values([
    { programId: ids.source, label: "Doble", amount: "1599.50", position: 0, ...admin },
    { programId: ids.source, label: "Simple", amount: "2099.00", position: 1, ...admin },
  ]);
  await db.insert(t.supplements).values([
    { programId: ids.source, label: "Aéreo", amount: "350.00", position: 0, ...admin },
    { programId: ids.source, label: "Seguro", amount: "45.50", position: 1, ...admin },
  ]);
  await db.insert(t.itineraryDays).values([
    { programId: ids.source, day: 1, title: "Lima - Madrid", body: "Salida nocturna.", ...admin },
    { programId: ids.source, day: 2, title: "Madrid", body: "City tour.", ...admin },
  ]);
  await db.insert(t.programListItems).values([
    { programId: ids.source, kind: "incluye", body: "Boleto aéreo", position: 0, ...admin },
    { programId: ids.source, kind: "condicion", body: "Tarifas sujetas a cambio", position: 1, ...admin },
  ]);
  await db.insert(t.programHotels).values([
    { programId: ids.source, country: "España", city: "Madrid", hotel: "NH Atocha", hotelCategory: "4*", position: 0, ...admin },
    { programId: ids.source, country: "Francia", city: "París", hotel: "Ibis Bastille", hotelCategory: "3*", position: 1, ...admin },
  ]);
  await db.insert(t.optionalTours).values([
    { programId: ids.source, name: "Toledo", body: "Medio día", amount: "60.00", position: 0, ...admin },
    { programId: ids.source, name: "Versalles", body: "Palacio", amount: null, position: 1, ...admin },
  ]);
  await db.insert(t.programCountries).values([{ programId: ids.source, targetId: ids.c1, ...admin }, { programId: ids.source, targetId: ids.c2, ...admin }]);
  await db.insert(t.programZones).values([{ programId: ids.source, zoneId: ids.zone, position: 1 }, { programId: ids.source, zoneId: ids.zone2, position: 2 }]);
  await db.insert(t.programOptionalTours).values({ programId: ids.source, tourId: ids.tour, position: 2 });
  await db.insert(t.programCardPromotions).values({ programId: ids.source, promotionId: ids.promo, position: 0 });
  await db.insert(t.programAirlines).values({ programId: ids.source, targetId: ids.air, ...admin });
  await db.insert(t.programRelated).values([
    { programId: ids.source, relatedId: ids.relA, position: 0, ...admin },
    { programId: ids.source, relatedId: ids.relB, position: 1, ...admin },
    { programId: ids.relA, relatedId: ids.source, position: 0, ...admin }, // incoming link stays untouched
  ]);
  signIn("producto");
});

test("R12, R21: full clone copies all program fields, children, related and draft departures without history, leaving original intact", async () => {
  const before = await snapshot(ids.source);
  const res = await cloneProgramAction(ids.source.toUpperCase(), "  mtpe-20042  ");
  expect(res).toEqual({ id: expect.any(String), mtpeCode: 20042, version: 1 });
  if ("error" in res) throw new Error(res.error);
  expect(res.id).not.toBe(ids.source);

  const cloned = await snapshot(res.id);
  const byProd = { createdBy: staff.producto, updatedBy: staff.producto };
  expect(cloned.program).toMatchObject({
    id: res.id, mtpeCode: 20042, state: "borrador", version: 1, tier: "plus",
    title: "EUROPA CLÁSICA", days: 12, nights: 10,
    destinationId: null, categoryId: null, flightLabel: null,
    destination: "Europa del sur", flightLabelTyped: "Vuelo incluido", cities: ["MADRID", "París"], airRoute: "LIM-MAD-LIM",
    bookingUrl: "https://meganet.test/10038", descriptionUrl: "https://cafe.test/10038", reelUrl: "https://media.test/clip", reelCaption: "Presentacion", relatedSubtitle: "Otros viajes",
    origin: "Lima", hotelNotes: ["Llevar pasaporte"], rateNotes: ["Vigencia"], supplementNotes: ["Seguro"], useGlobalConditions: false, legalNotice: "No reembolsable",
    embedUrl: "https://youtube.com/watch?v=abc", cruiseLineId: ids.cruise, ...byProd,
  });
  expect(cloned.departures).toMatchObject([
    {
      programId: res.id, date: "2027-03-10", retirementLeadDays: 5, priceCondition: "Por persona", priority: 7, quota: 20, quotaVisible: true, lastSeats: true,
      priceDouble: "1599.50", pricePrevious: "1799.00", state: "borrador", promotionId: ids.promo, version: 1, ...byProd,
    },
    {
      programId: res.id, date: "2027-04-15", quota: 0, quotaVisible: false, lastSeats: false,
      priceDouble: "1200.00", pricePrevious: null, state: "borrador", promotionId: null, version: 1, ...byProd,
    },
  ]);
  expect(cloned.departures.map((d) => d.id)).not.toEqual(before.departures.map((d) => d.id));
  expect(await pg().select().from(t.departureOperations).where(eq(t.departureOperations.departureId, cloned.departures[0].id)))
    .toMatchObject([{ initialQuota: 20, type: "bloqueo", opState: "abierta" }]);
  expect(await pg().$count(t.departureOperations)).toBe(4);
  for (const table of [t.bookings, t.quotaMovements, t.operationDeadlines]) expect(await pg().$count(table)).toBe(1);
  expect(cloned.rates).toMatchObject([{ label: "Doble", amount: "1599.50", position: 0, ...byProd }, { label: "Simple", amount: "2099.00", position: 1, ...byProd }]);
  expect(cloned.supplements).toMatchObject([{ label: "Aéreo", amount: "350.00", position: 0, ...byProd }, { label: "Seguro", amount: "45.50", position: 1, ...byProd }]);
  expect(cloned.itinerary).toMatchObject([{ day: 1, title: "Lima - Madrid", body: "Salida nocturna.", ...byProd }, { day: 2, title: "Madrid", body: "City tour.", ...byProd }]);
  expect(cloned.lists).toMatchObject([{ kind: "incluye", body: "Boleto aéreo", position: 0, ...byProd }, { kind: "condicion", body: "Tarifas sujetas a cambio", position: 1, ...byProd }]);
  expect(cloned.hotels).toMatchObject([
    { country: "España", city: "Madrid", hotel: "NH Atocha", hotelCategory: "4*", position: 0, ...byProd },
    { country: "Francia", city: "París", hotel: "Ibis Bastille", hotelCategory: "3*", position: 1, ...byProd },
  ]);
  expect(cloned.tours).toMatchObject([{ name: "Toledo", body: "Medio día", amount: "60.00", position: 0, ...byProd }, { name: "Versalles", body: "Palacio", amount: null, position: 1, ...byProd }]);
  expect(cloned.countries.map((c) => c.targetId)).toEqual([ids.c1, ids.c2].sort());
  expect(cloned.zones).toMatchObject([{ zoneId: ids.zone, position: 1 }, { zoneId: ids.zone2, position: 2 }]);
  expect(cloned.shared).toMatchObject([{ tourId: ids.tour, position: 2 }]);
  expect(cloned.card).toEqual([]);
  expect(before.card).toHaveLength(1);
  expect(cloned.airlines).toMatchObject([{ targetId: ids.air, ...byProd }]);
  expect(cloned.related).toMatchObject([{ relatedId: ids.relA, position: 0, ...byProd }, { relatedId: ids.relB, position: 1, ...byProd }]);
  expect(await pg().$count(t.quotaHistory)).toBe(1);
  expect(await pg().$count(t.stateChanges)).toBe(2);
  expect(await snapshot(ids.source)).toEqual(before);
  expect(await pg().select({ relatedId: t.programRelated.relatedId }).from(t.programRelated).where(eq(t.programRelated.programId, ids.relA)))
    .toEqual([{ relatedId: ids.source }]);
});

test("025 R4: cloning copies the image on a program-owned optional tour", async () => {
  const db = getDb();
  const [tourImage] = await db.insert(t.mediaAssets).values({
    folder: "tours_opcionales", kind: "image", source: "r2", objectKey: "develop/tours_opcionales/sample.webp",
    mimeType: "image/webp", bytes: 10, width: 10, height: 10, sha256: "a".repeat(64), title: "Imagen de ejemplo",
  }).returning();
  const name = "Excursión de ejemplo";
  await db.insert(t.optionalTours).values({ programId: ids.relA, name, body: "", position: 0, mediaAssetId: tourImage.id });
  const cloned = await cloneProgram(ids.relA, 20042, staff.producto!);
  expect(cloned).toHaveProperty("id");
  if ("error" in cloned) throw new Error(cloned.error);
  const tours = await db.select().from(t.optionalTours).where(eq(t.optionalTours.programId, cloned.id));
  expect(tours).toMatchObject([{ name, mediaAssetId: tourImage.id }]);
});

test("R12: cloning a program with no children accepts numeric and plain text MTPE codes", async () => {
  expect(await cloneProgramAction(ids.relB, 20050)).toEqual({ id: expect.any(String), mtpeCode: 20050, version: 1 });
  expect(await cloneProgramAction(ids.relB, "20051")).toEqual({ id: expect.any(String), mtpeCode: 20051, version: 1 });
});

test("R15: cloning copies media in every slot with its order and captions", async () => {
  const db = pg();
  const [photo] = await db.insert(t.mediaAssets).values({
    folder: "programas", kind: "image", source: "r2", objectKey: "test/programas/clone.webp",
    mimeType: "image/webp", bytes: 10, width: 10, height: 10, sha256: "a".repeat(64), title: "Foto",
  }).returning();
  const slots = ["hero", "card", "gallery", "passenger", "visual", "itinerary"] as const;
  const media = slots.flatMap((slot) => (slot === "itinerary" ? [1, 0] : [0]).map((position) => ({
    mediaAssetId: photo.id, slot, position, caption: `Foto ${slot} ${position}`,
  })));
  await db.insert(t.programMedia).values(media.map((item) => ({ ...item, programId: ids.source })));
  const result = await cloneProgramAction(ids.source, 20052);
  if ("error" in result) throw new Error("expected clone to succeed");
  const copied = await db.select().from(t.programMedia).where(eq(t.programMedia.programId, result.id))
    .orderBy(asc(t.programMedia.position));
  expect(copied).toHaveLength(media.length);
  expect(copied).toEqual(expect.arrayContaining(media.map((item) => expect.objectContaining({
    ...item, createdBy: staff.producto, updatedBy: staff.producto,
  }))));
  expect(copied.filter(({ slot }) => slot === "itinerary").map(({ caption }) => caption))
    .toEqual(["Foto itinerary 0", "Foto itinerary 1"]);
});

test("R12: duplicate MTPE code returns DUPLICATE_CODE and writes nothing (including concurrent race)", async () => {
  expect(await cloneProgramAction(ids.source, 10038)).toEqual({ error: "DUPLICATE_CODE" });
  expect(await cloneProgramAction(ids.source, "MTPE-10039")).toEqual({ error: "DUPLICATE_CODE" });
  expect(await pg().$count(t.programs)).toBe(3);
  expect(await pg().$count(t.departures)).toBe(2);
  expect(await pg().$count(t.programRates)).toBe(2);

  const race = await Promise.all([cloneProgramAction(ids.source, 30001), cloneProgramAction(ids.source, "MTPE-30001")]);
  expect(race.filter((r) => "id" in r)).toHaveLength(1);
  expect(race.filter((r) => "error" in r)).toEqual([{ error: "DUPLICATE_CODE" }]);
  expect(await pg().$count(t.programs)).toBe(4);
});

test.each<unknown>(["", "   ", "MTPE-", "0", "-5", "10038a", "10038.5", "2147483648", 0, -1, 10038.5, 2_147_483_648, Number.NaN, null, undefined, {}])(
  "R12, R21: invalid mtpeCode %j returns validation and writes nothing",
  async (badCode) => {
    expect(await cloneProgramAction(ids.source, badCode)).toEqual({ error: "validation" });
    expect(await pg().$count(t.programs)).toBe(3);
  },
);

test("R12: invalid id or missing source program returns validation and writes nothing", async () => {
  for (const call of [
    cloneProgramAction("not-a-uuid", 20060), cloneProgramAction(NOBODY, 20060),
    cloneProgram("not-a-uuid", 20060, staff.producto!), cloneProgram(ids.source, 0, staff.producto!),
    cloneProgram(ids.source, -5, staff.producto!), cloneProgram(ids.source, 2_147_483_648, staff.producto!),
    cloneProgram(ids.source, "" as unknown as number, staff.producto!), cloneProgram(NOBODY, 20060, staff.producto!),
  ]) {
    expect(await call).toEqual({ error: "validation" });
  }
  expect(await pg().$count(t.programs)).toBe(3);
});

test("R19: role matrix — Administrador and Producto succeed, Marketing gets forbidden, unauthenticated redirects", async () => {
  signIn("administrador");
  expect(await cloneProgramAction(ids.relB, "MTPE-20070")).toEqual({ id: expect.any(String), mtpeCode: 20070, version: 1 });
  signIn("producto");
  expect(await cloneProgramAction(ids.relB, 20071)).toEqual({ id: expect.any(String), mtpeCode: 20071, version: 1 });
  signIn("marketing");
  expect(await cloneProgramAction(ids.source, 20072)).toEqual({ error: "forbidden" });
  expect(await cloneProgramAction("bad", 0)).toEqual({ error: "forbidden" });
  sessionOf.mockResolvedValue(null);
  await expect(cloneProgramAction(ids.source, 20073)).rejects.toThrow("NEXT_REDIRECT");
  expect(await pg().$count(t.programs)).toBe(5);
});

test("R12: preserves custom and blank source notes over global templates and rolls back everything if program_related fails", async () => {
  const db = pg();
  const custom = await cloneProgramAction(ids.source, 20080);
  const blank = await cloneProgramAction(ids.relB, 20081);
  if ("error" in custom || "error" in blank) throw new Error("expected clone to succeed");
  expect((await db.select().from(t.programs).where(eq(t.programs.id, custom.id)))[0]).toMatchObject({
    hotelNotes: ["Llevar pasaporte"],
    legalNotice: "No reembolsable",
  });
  expect((await db.select().from(t.programs).where(eq(t.programs.id, blank.id)))[0]).toMatchObject({
    hotelNotes: [],
    legalNotice: null,
  });

  await db.execute(sql`create or replace function fail_related_clone() returns trigger language plpgsql as $$ begin raise exception 'forced related failure' using errcode = 'P0001'; end; $$`);
  await db.execute(sql`create trigger trg_fail_related_clone before insert on program_related for each row execute function fail_related_clone()`);
  const counts = {
    programs: await db.$count(t.programs),
    departures: await db.$count(t.departures),
    rates: await db.$count(t.programRates),
    related: await db.$count(t.programRelated),
  };
  try {
    await expect(cloneProgramAction(ids.source, 20082)).rejects.toThrow("cloneProgram: database error P0001");
  } finally {
    await db.execute(sql`drop trigger if exists trg_fail_related_clone on program_related`);
    await db.execute(sql`drop function if exists fail_related_clone()`);
  }
  expect(await db.$count(t.programs)).toBe(counts.programs);
  expect(await db.$count(t.departures)).toBe(counts.departures);
  expect(await db.$count(t.programRates)).toBe(counts.rates);
  expect(await db.$count(t.programRelated)).toBe(counts.related);
  expect(await db.select().from(t.programs).where(eq(t.programs.mtpeCode, 20082))).toEqual([]);
});
