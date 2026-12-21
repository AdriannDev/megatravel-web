import { eq, sql } from "drizzle-orm";
import { updateTag } from "next/cache";
import { beforeAll, beforeEach, expect, test, vi } from "vitest";
import { getDb } from "../../db/client";
import { bookings, departureOperations, departures, operationAudit, operationDeadlines, passengers, programs, quotaHistory, stateChanges, users } from "../../db/schema";
import { registerTestSchema } from "../../db/test-schema";
import { completeSeparationAction, createBookingListItemAction, saveBookingAction } from "../../app/admin/operaciones/salidas/[id]/[[...vista]]/actions";
import type { Role } from "../auth/session";
import { createBookingInTransaction, listBookings } from "./bookings";
import { saveBooking, saveOperation } from "./composite";

registerTestSchema();
const session = vi.hoisted(() => ({ role: "administrador" as Role, userId: crypto.randomUUID() }));
vi.mock(import("../auth/dal"), async (original) => {
  const dal = await original();
  return { ...dal, requireRole: async (...allowed: Role[]) => {
    if (!allowed.includes(session.role)) throw new dal.ForbiddenError();
    return session;
  } };
});
vi.mock("next/cache", () => ({ updateTag: vi.fn(), revalidatePath: vi.fn() }));

const validHeader = { agency: "Agencia", advisor: "María", externalId: "0001" };
const validTraveler = (name: string) => ({ name, documents: [{ type: "dni", number: "01234567", status: "ok" }] } as const);

let programId: string;
beforeAll(async () => {
  await getDb().insert(users).values({
    id: session.userId, role: "administrador", email: "composite@ops.test",
    passwordHash: "$argon2id$v=19$m=19456,t=2,p=1$" + "Q".repeat(21) + "A$" + "Q".repeat(42) + "A",
  });
  [{ id: programId }] = await getDb().insert(programs).values({
    mtpeCode: 19001, title: "Andes", days: 5, nights: 4, state: "publicado",
  }).returning();
});
beforeEach(() => {
  session.role = "administrador";
  vi.mocked(updateTag).mockClear();
});

async function publishedDeparture() {
  const db = getDb();
  const [departure] = await db.insert(departures).values({
    programId, date: "2099-04-10", quota: 5, quotaVisible: true, priceDouble: "1000", state: "publicado",
  }).returning();
  await db.insert(departureOperations).values({ departureId: departure.id, initialQuota: 5, opState: "abierta", type: "bloqueo" });
  return departure.id;
}

test("booking actions reject invalid fields, and accept corrected values", async () => {
  const departureId = await publishedDeparture();
  const input = { departureId, ...validHeader, agencyCity: "San Martín", passengers: [validTraveler("María José")] };
  for (const [fields, patch] of [
    ["externalId", { externalId: "12A" }],
    ["externalId", { externalId: "1".repeat(21) }],
    ["advisor", { advisor: "Asesor 2" }],
    ["agencyCity", { agencyCity: "Lima2" }],
    ["passengers.0.name", { passengers: [validTraveler("A1")] }],
  ] as const) {
    expect(await saveBookingAction({ ...input, ...patch })).toMatchObject({ error: "validation", fields: { [fields]: expect.any(String) } });
  }
  for (const [type, accepted, rejected] of [
    ["dni", "01234567", ["1234567", "123456789"]],
    ["carnet_extranjeria", "AB1234567890", ["AB123456", "AB12345678901"]],
    ["pasaporte", "PA1234", ["PA123", "PA12345678901"]],
  ] as const) {
    const traveler = (number: string) => ({ name: "María José", documents: [{ type, number, status: "ok" }] } as const);
    for (const number of rejected) {
      expect(await saveBookingAction({ ...input, passengers: [traveler(number)] }))
        .toMatchObject({ error: "validation", fields: { "passengers.0.documentNumber": expect.any(String) } });
    }
    expect(await saveBookingAction({ ...input, passengers: [traveler(accepted)] })).toEqual({ ok: true });
  }
  for (const heldSeats of [0, 1.5, 10000]) {
    expect(await saveBookingAction({ departureId, agency: "Agencia", kind: "separacion", heldSeats }))
      .toMatchObject({ error: "validation", fields: { heldSeats: expect.any(String) } });
  }
  expect(await saveBookingAction({ departureId, agency: "Agencia", kind: "separacion", heldSeats: 1 })).toEqual({ ok: true });
});

test("a legacy reservation and a separation require their missing fields before saving", async () => {
  const db = getDb();
  const departureId = await publishedDeparture();
  const [legacy, hold] = await db.insert(bookings).values([
    { departureId, agency: "Agencia", externalId: "0002" },
    { departureId, agency: "Agencia", kind: "separacion", heldSeats: 1 },
  ]).returning();
  const [traveler] = await db.insert(passengers).values({ bookingId: legacy.id, name: "Araceli" }).returning();
  const edit = { departureId, bookingId: legacy.id, bookingVersion: legacy.version };
  expect(await saveBookingAction({ ...edit, agencyCity: "Lima" })).toMatchObject({
    error: "validation", fields: { advisor: expect.any(String), "passengers.0.documentType": expect.any(String) },
  });
  expect(await db.select().from(bookings).where(eq(bookings.id, legacy.id))).toEqual([legacy]);
  expect(await saveBookingAction({
    ...edit, advisor: "María", passengers: [{ passengerId: traveler.id, version: traveler.version, ...validTraveler("Araceli") }],
  })).toEqual({ ok: true });
  const completion = { bookingId: hold.id, version: hold.version, externalId: "0003", passengers: [validTraveler("Juan")] };
  expect(await completeSeparationAction(completion)).toMatchObject({ error: "validation", fields: { advisor: expect.any(String) } });
  const advisor = await createBookingListItemAction("advisor", "María");
  if (!("item" in advisor)) throw new Error("Expected an advisor to select");
  expect(await completeSeparationAction({ ...completion, advisorId: advisor.item.id })).toEqual({ ok: true });
});

test("two simultaneous bookings on separate connections create one agency identity", async () => {
  const db = getDb();
  const departureIds = [await publishedDeparture(), await publishedDeparture()];
  const ready = Promise.withResolvers<void>();
  const connections = new Set<number>();
  const results = await Promise.all(departureIds.map((departureId, index) => db.transaction(async (tx) => {
    const { rows: [row] } = await tx.execute<{ connection: number }>(sql`select pg_backend_pid() as connection`);
    connections.add(row.connection);
    if (connections.size === 2) ready.resolve();
    await ready.promise;
    return createBookingInTransaction(tx, session.userId, {
      departureId, ...validHeader, agency: index === 0 ? "Proyección Andina" : " proyeccion  andina ",
      passengers: [validTraveler("Juan")],
    });
  })));
  expect(connections.size).toBe(2);
  const ids = results.map((result) => "booking" in result ? result.booking.agencyId : null);
  expect(ids).toEqual([expect.any(String), ids[0]]);
  expect((await db.execute(sql`select id from agencies where normalized_key = 'PROYECCION ANDINA'`)).rows).toEqual([{ id: ids[0] }]);
});

test("a stale deadline rolls back the operation, quota, public state and audit", async () => {
  const db = getDb();
  const departureId = await publishedDeparture();
  const [deadline] = await db.insert(operationDeadlines).values({
    departureId, label: "Hotel", dueOn: "2099-03-01", version: 2,
  }).returning();
  expect(await saveOperation({
    departureId, operationVersion: 1, initialQuota: 7, opState: "cerrada", reason: "Fin de ventas",
    deadlines: [{ label: "Transporte", dueOn: "2099-03-02" }, { deadlineId: deadline.id, version: 1, label: "Hotel nuevo", dueOn: "2099-03-02" }],
  })).toEqual({ error: "conflict", conflict: { record: "deadline", id: deadline.id } });
  expect(await db.select().from(departures).where(eq(departures.id, departureId))).toMatchObject([{ state: "publicado", quota: 5, version: 1 }]);
  expect(await db.select().from(departureOperations).where(eq(departureOperations.departureId, departureId)))
    .toMatchObject([{ initialQuota: 5, opState: "abierta", version: 1 }]);
  expect(await db.select().from(operationDeadlines).where(eq(operationDeadlines.departureId, departureId))).toEqual([deadline]);
  expect(await db.$count(operationAudit, eq(operationAudit.entityId, departureId))).toBe(0);
  expect(await db.$count(quotaHistory, eq(quotaHistory.departureId, departureId))).toBe(0);
  expect(await db.$count(stateChanges, eq(stateChanges.entityId, departureId))).toBe(0);
  expect(updateTag).not.toHaveBeenCalled();
});

test("saves PT quantities verbatim in a composite operation edit", async () => {
  const departureId = await publishedDeparture();
  const read = () => getDb().select({ ptQty: departureOperations.ptQty, version: departureOperations.version })
    .from(departureOperations).where(eq(departureOperations.departureId, departureId));
  expect(await saveOperation({ departureId, operationVersion: 1, ptQty: "  0045  " })).toEqual({ ok: true });
  expect(await read()).toEqual([{ ptQty: "0045", version: 2 }]);
  expect(await saveOperation({ departureId, operationVersion: 2, ptQty: "  AB12-X  " })).toEqual({ ok: true });
  expect(await read()).toEqual([{ ptQty: "AB12-X", version: 3 }]);
  expect(await saveOperation({ departureId, operationVersion: 3, ptQty: "X".repeat(81) })).toEqual({ error: "validation" });
  expect(await read()).toEqual([{ ptQty: "AB12-X", version: 3 }]);
  expect(await saveOperation({ departureId, operationVersion: 3, ptQty: " " })).toEqual({ ok: true });
  expect(await read()).toEqual([{ ptQty: null, version: 4 }]);
});

test("closing retires and reopening republishes in the CMS", async () => {
  const db = getDb();
  const departureId = await publishedDeparture();
  expect(await saveOperation({ departureId, operationVersion: 1, opState: "cerrada", reason: "Fin de ventas", internalPrice: 500 }))
    .toEqual({ ok: true });
  expect(await db.select().from(departures).where(eq(departures.id, departureId))).toMatchObject([{ state: "retirado" }]);
  const [operation] = await db.select().from(departureOperations).where(eq(departureOperations.departureId, departureId));
  expect(operation).toMatchObject({ internalPrice: "500.00", stateReason: "Fin de ventas" });
  expect(await saveOperation({ departureId, operationVersion: operation.version, opState: "abierta" })).toEqual({ ok: true });
  expect(await db.select().from(departures).where(eq(departures.id, departureId))).toMatchObject([{ state: "publicado" }]);
});

test("appends passengers in the order supplied in a single booking edit", async () => {
  const departureId = await publishedDeparture();
  const first = validTraveler("Ada");
  expect(await saveBooking({ departureId, ...validHeader, passengers: [first] })).toEqual({ ok: true });
  const [booking] = await getDb().select().from(bookings).where(eq(bookings.departureId, departureId));

  const added = ["Luis", "Carla", "Beatriz"].map(validTraveler);
  expect(await saveBooking({
    departureId, bookingId: booking.id, bookingVersion: booking.version, agency: "Agencia", passengers: added,
  })).toEqual({ ok: true });
  expect(await listBookings(departureId)).toMatchObject({
    bookings: [{ id: booking.id, passengers: [first, ...added] }],
  });
});

test("R3: parallel booking saves only conflict when they edit the same passenger", async () => {
  const db = getDb();
  const departureId = await publishedDeparture();
  expect(await saveBooking({ departureId, ...validHeader, passengers: ["Ada", "Luis"].map(validTraveler) })).toEqual({ ok: true });
  const [booking] = await db.select().from(bookings).where(eq(bookings.departureId, departureId));
  const [ada, luis] = await db.select().from(passengers).where(eq(passengers.bookingId, booking.id)).orderBy(passengers.name);
  const target = { departureId, bookingId: booking.id };
  const edit = (passenger: typeof ada, name: string) =>
    saveBooking({ ...target, passengers: [{ passengerId: passenger.id, version: passenger.version, name }] });

  const same = await Promise.all([edit(ada, "Ana"), edit(ada, "Alba")]);
  expect(same).toContainEqual({ ok: true });
  expect(same).toContainEqual({ error: "conflict", conflict: { record: "passenger", id: ada.id } });
  const [current] = await db.select().from(passengers).where(eq(passengers.id, ada.id));
  expect(current.version).toBe(2);
  expect(await Promise.all([
    edit(current, "Ada"), edit(luis, "Lucas"),
    saveBooking({ ...target, passengers: [validTraveler("Carlos")] }),
    saveBooking({ ...target, bookingVersion: booking.version, agency: "Nueva" }),
  ])).toEqual(Array(4).fill({ ok: true }));
  expect(await listBookings(departureId)).toMatchObject({ bookings: [{
    agency: "NUEVA", version: 2,
    passengers: [{ name: "Ada", version: 3 }, { name: "Lucas", version: 2 }, { name: "Carlos", version: 1 }],
  }] });
});

test("R3/R4: a stale shared version blocks changing total quota while deadline-only saves succeed", async () => {
  const departureId = await publishedDeparture();
  const [deadline] = await getDb().insert(operationDeadlines).values({
    departureId, label: "Hotel", dueOn: "2099-03-01",
  }).returning();
  expect(await saveOperation({ departureId, operationVersion: 1, initialQuota: 7 })).toEqual({ ok: true });
  expect(await Promise.all([
    saveOperation({ departureId, operationVersion: 1, initialQuota: 8 }),
    saveOperation({ departureId, deadlines: [{ deadlineId: deadline.id, version: 1, dueOn: "2099-03-04" }] }),
    saveOperation({ departureId, deadlines: [{ label: "Transporte", dueOn: "2099-03-03" }] }),
  ])).toEqual([{ error: "conflict", conflict: { record: "departure", id: departureId } }, { ok: true }, { ok: true }]);
  expect(await getDb().select().from(departures).where(eq(departures.id, departureId))).toMatchObject([{ quota: 7 }]);
});

test("a stale passenger rolls back booking edits, passenger additions and available quota", async () => {
  const db = getDb();
  const departureId = await publishedDeparture();
  expect(await saveBooking({ departureId, ...validHeader, passengers: [validTraveler("Ada")] })).toEqual({ ok: true });
  const [booking] = await db.select().from(bookings).where(eq(bookings.departureId, departureId));
  const [passenger] = await db.select().from(passengers).where(eq(passengers.bookingId, booking.id));
  expect(await saveBooking({
    departureId, bookingId: booking.id, bookingVersion: booking.version, agency: "Otra",
    passengers: [validTraveler("Luis"), { passengerId: passenger.id, version: passenger.version + 1, name: "Ana" }],
  })).toEqual({ error: "conflict", conflict: { record: "passenger", id: passenger.id } });
  expect(await db.select().from(bookings).where(eq(bookings.id, booking.id))).toEqual([booking]);
  expect(await db.select().from(passengers).where(eq(passengers.bookingId, booking.id))).toEqual([passenger]);
  expect(await db.select().from(departures).where(eq(departures.id, departureId))).toMatchObject([{ quota: 4, version: 2 }]);

  expect(await saveBooking({
    departureId, bookingId: booking.id, bookingVersion: booking.version, agency: "Otra",
    passengers: [validTraveler("Luis"), { passengerId: passenger.id, version: passenger.version, name: "Ana" }],
  })).toEqual({ ok: true });
  expect(await db.select({ name: passengers.name }).from(passengers).where(eq(passengers.bookingId, booking.id)).orderBy(passengers.name))
    .toEqual([{ name: "Ana" }, { name: "Luis" }]);
});

test("checks that edited deadlines, bookings and passengers belong to the selected parent", async () => {
  const db = getDb();
  const departureId = await publishedDeparture();
  const otherDepartureId = await publishedDeparture();
  const [deadline] = await db.insert(operationDeadlines).values({
    departureId: otherDepartureId, label: "Hotel", dueOn: "2099-03-01",
  }).returning();
  const [booking, otherBooking] = await db.insert(bookings).values([
    { departureId, agency: "Agencia" }, { departureId: otherDepartureId, agency: "Privada" },
  ]).returning();
  const [passenger] = await db.insert(passengers).values({ bookingId: otherBooking.id, name: "Ada" }).returning();

  expect(await saveOperation({ departureId, operationVersion: 1, initialQuota: 6, deadlines: [
    { deadlineId: deadline.id, version: deadline.version, label: "Transporte", dueOn: "2099-03-05" },
  ] })).toEqual({ error: "conflict", conflict: { record: "deadline", id: deadline.id } });
  expect(await saveBooking({ departureId, bookingId: otherBooking.id, bookingVersion: otherBooking.version, agency: "Otra" }))
    .toEqual({ error: "conflict", conflict: { record: "booking", id: otherBooking.id } });
  expect(await saveBooking({ departureId, bookingId: booking.id, bookingVersion: booking.version, agency: "Otra", passengers: [
    { passengerId: passenger.id, version: passenger.version, name: "Ana" },
  ] })).toEqual({ error: "conflict", conflict: { record: "passenger", id: passenger.id } });
  expect(await db.select().from(operationDeadlines).where(eq(operationDeadlines.id, deadline.id))).toEqual([deadline]);
  expect(await db.select().from(bookings).where(eq(bookings.id, booking.id))).toEqual([booking]);
  expect(await db.select().from(passengers).where(eq(passengers.id, passenger.id))).toEqual([passenger]);
  expect(updateTag).not.toHaveBeenCalled();
});

test.each([
  ["producto", true, false], ["marketing", false, false], ["reservas", false, true], ["ventas", false, false],
] as const)("%s can perform only the allowed composite saves", async (role, operation, booking) => {
  const departureId = await publishedDeparture();
  session.role = role;
  expect(await saveOperation({ departureId, operationVersion: 1, internalPrice: 600 }))
    .toEqual(operation ? { ok: true } : { error: "forbidden" });
  expect(await saveBooking({ departureId, ...validHeader, passengers: [validTraveler("Ana")] }))
    .toEqual(booking ? { ok: true } : { error: "forbidden" });
});
