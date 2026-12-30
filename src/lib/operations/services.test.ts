import { eq, sql } from "drizzle-orm";
import { updateTag } from "next/cache";
import { beforeAll, beforeEach, expect, test, vi } from "vitest";
import { getDb } from "../../db/client";
import { alertReads, bookings, departureOperations, departures, operationAudit, passengerDocuments, programs, quotaHistory, quotaMovements, stateChanges, users } from "../../db/schema";
import { registerTestSchema } from "../../db/test-schema";
import type { Role } from "../auth/session";
import { PUBLIC_CATALOG_TAG } from "../content/cache";
import { markAlertsRead } from "./alerts";
import { addPassenger, cancelBooking, cancelPassenger, completeSeparation, createBookingInTransaction, listBookings, updatePassenger, updateSeparation } from "./bookings";
import { saveBooking, saveOperation } from "./composite";
import { addDeadline, closeAirDeadline, closeDeadline } from "./deadlines";
import { addNote, listNotes } from "./notes";
import { addMovement, setOperationalState, updateOperation } from "./quota";

registerTestSchema();

const validate = vi.hoisted(() => vi.fn());
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: "operations-test-session" }) }) }));
vi.mock(import("../auth/session"), async (original) => {
  const session = await original();
  return { ...session, validateSessionToken: validate };
});
vi.mock("next/cache", () => ({ updateTag: vi.fn() }));

const roles = ["administrador", "producto", "marketing", "reservas", "ventas"] as const;
const userIds = new Map<Role, string>();
const as = (role: Role) => validate.mockResolvedValue({ userId: userIds.get(role), role });
const db = () => getDb();
let programId: string;

beforeAll(async () => {
  const passwordHash = "$argon2id$v=19$m=19456,t=2,p=1$" + "Q".repeat(21) + "A$" + "Q".repeat(42) + "A";
  const people = await db().insert(users).values(roles.map((role) => ({ role, email: role + "@ops.test", passwordHash }))).returning();
  for (const person of people) userIds.set(person.role, person.id);
  [{ id: programId }] = await db().insert(programs).values({ mtpeCode: 16000, title: "Operaciones", days: 5, nights: 4 }).returning();
});

beforeEach(() => {
  as("reservas");
  vi.mocked(updateTag).mockClear();
});

async function departure(initialQuota = 10, date = "2099-03-15") {
  const [row] = await db().insert(departures).values({
    programId, date, quota: initialQuota, quotaVisible: true, priceDouble: "1000", state: "publicado",
  }).returning();
  await db().insert(departureOperations).values({ departureId: row.id, type: "bloqueo", opState: "abierta", initialQuota, airLeadDays: 10 });
  return row.id;
}
const publicRow = async (id: string) => (await db().select().from(departures).where(eq(departures.id, id)))[0];
const history = (id: string) => db().select().from(quotaHistory).where(eq(quotaHistory.departureId, id)).orderBy(quotaHistory.changedAt);
const audit = (id: string) => db().select().from(operationAudit).where(eq(operationAudit.entityId, id)).orderBy(operationAudit.at);
const validation = { error: "validation" };
const forbidden = { error: "forbidden" };
const conflict = { error: "conflict" };
const validBooking = { agency: "Agencia", advisor: "Julia", externalId: "0001" };
const travelerWithDni = (name: string) => ({ name, documents: [{ type: "dni", number: "01234567", status: "ok" }] } as const);

async function readBooking(departureId: string, kind: typeof bookings.$inferSelect.kind) {
  const result = await listBookings(departureId);
  if ("error" in result) throw new Error(result.error);
  const booking = result.bookings.find((entry) => entry.kind === kind);
  if (!booking) throw new Error("Expected a booking of kind " + kind);
  return booking;
}

test.each([
  [0, "No quedan cupos en esta salida"],
  [1, "Solo queda 1 cupo en esta salida"],
  [2, "Solo quedan 2 cupos en esta salida"],
])("rejects a quota return with %i seats available", async (available, message) => {
  const departureId = await departure(4);
  expect(await saveBooking({ departureId, agency: "Agencia", kind: "separacion", heldSeats: 4 - available })).toEqual({ ok: true });

  expect(await addMovement({ departureId, kind: "devuelto", delta: -(available + 1), reason: "Ajuste" }))
    .toEqual({ error: "validation", message });
});

test("holds seats against sales and other holds and releases them on return", async () => {
  const departureId = await departure(9);
  expect(await saveBooking({ departureId, ...validBooking, passengers: ["Viajera A", "Viajero B"].map(travelerWithDni) })).toEqual({ ok: true });
  const input = { departureId, agency: "Agencia", kind: "separacion", heldSeats: 3 } as const;
  expect(await saveBooking({ ...input, heldSeats: 8 })).toEqual({ error: "validation", message: "Solo quedan 7 cupos en esta salida" });
  expect(await saveBooking({ ...input, externalId: "PRUEBA-001" })).toEqual(validation);
  expect(await saveBooking({ ...input, passengers: [{ name: "Viajera C" }] })).toEqual(validation);
  expect(await saveBooking(input)).toEqual({ ok: true });
  const hold = await readBooking(departureId, "separacion");
  const target = { bookingId: hold.id, version: hold.version };
  expect(await publicRow(departureId)).toMatchObject({ quota: 4 });
  expect(await saveBooking({ ...input, heldSeats: 5 })).toEqual({ error: "validation", message: "Solo quedan 4 cupos en esta salida" });
  expect(await saveBooking({
    departureId, ...validBooking, agency: "Otra agencia",
    passengers: Array.from({ length: 5 }, () => travelerWithDni("Pasajero")),
  })).toEqual({ error: "validation", message: "Solo quedan 4 cupos en esta salida" });
  expect(await updateSeparation({ ...target, heldSeats: 8 })).toEqual({ error: "validation", message: "Solo quedan 4 cupos en esta salida" });
  expect(await addPassenger({ ...target, ...travelerWithDni("Viajera C") })).toEqual(validation);
  expect(await addMovement({ departureId, kind: "devuelto", delta: -5, reason: "Ajuste" }))
    .toEqual({ error: "validation", message: "Solo quedan 4 cupos en esta salida" });
  as("producto");
  expect(await updateOperation({ departureId, version: 1, initialQuota: 4 }))
    .toMatchObject({ error: "validation", message: "El cupo total no puede ser menor que los vendidos y separados (5)" });
  as("reservas");
  const edited = await updateSeparation({ ...target, heldSeats: 4, advisor: "Asesor A" });
  expect(edited).toMatchObject({ booking: { heldSeats: 4, advisor: "ASESOR A", version: target.version + 1 } });
  expect(await publicRow(departureId)).toMatchObject({ quota: 3 });
  expect(await cancelBooking({ ...target, reason: "Devuelta" })).toEqual(conflict);
  expect(await cancelBooking({ ...target, version: target.version + 1, reason: "" })).toEqual(validation);
  expect(await cancelBooking({ ...target, version: target.version + 1, reason: "Devuelta" }))
    .toMatchObject({ booking: { status: "anulada", kind: "separacion", heldSeats: 4 } });
  expect(await publicRow(departureId)).toMatchObject({ quota: 7 });
  expect(await audit(target.bookingId)).toMatchObject([
    { action: "alta" }, { action: "cambio" }, { action: "anulacion", after: { cancelReason: "Devuelta" } },
  ]);
});

test.each([[3, 3], [6, 0]])("completes a hold of five with %i passengers and leaves %i available", async (count, quota) => {
  const departureId = await departure(6);
  expect(await saveBooking({ departureId, agency: "Agencia", kind: "separacion", heldSeats: 5 })).toEqual({ ok: true });
  const hold = await readBooking(departureId, "separacion");
  const target = { bookingId: hold.id, version: hold.version, externalId: "0002", advisor: "Julia" };
  const travelers = (length: number) => Array.from({ length }, () => travelerWithDni("Pasajero"));
  expect(await completeSeparation({ ...target, passengers: travelers(7) })).toEqual({ error: "validation", message: "Solo queda 1 cupo en esta salida" });
  as("ventas");
  expect(await completeSeparation({ ...target, passengers: travelers(count) })).toEqual(forbidden);
  as("reservas");
  expect(await completeSeparation({ ...target, passengers: travelers(count) })).toMatchObject({
    booking: { kind: "reserva", heldSeats: null, externalId: target.externalId },
    passengers: travelers(count),
  });
  expect(await completeSeparation({ ...target, passengers: travelers(count) })).toEqual(conflict);
  expect(await publicRow(departureId)).toMatchObject({ quota });
});

test("validates passenger documents and replaces them only when explicitly edited", async () => {
  const departureId = await departure();
  const passport = { type: "pasaporte", number: "PX000001", status: "ok", expiresOn: "2099-04-30" } as const;
  const dni = { type: "dni", number: "00000001", status: "pendiente" } as const;
  const input = { departureId, ...validBooking };
  for (const documents of [[dni, passport], [dni, dni], [{ ...dni, expiresOn: passport.expiresOn }],
    [{ ...dni, type: "carnet_extranjeria" as const, number: "CE1234567", expiresOn: passport.expiresOn }]]) {
    expect(await saveBooking({ ...input, passengers: [{ name: "Viajera A", documents }] })).toEqual(validation);
  }
  expect(await saveBooking({ ...input, passengers: [{ name: "Viajera A", documents: [passport] }] })).toEqual({ ok: true });
  const created = await readBooking(departureId, "reserva");
  const [traveler] = created.passengers;
  const target = { passengerId: traveler.id, version: traveler.version };
  const listed = () => listBookings(departureId);
  expect(await listed()).toMatchObject({ bookings: [{ passengers: [{ documents: [passport] }] }] });
  expect(await updatePassenger({ ...target, documents: [dni, passport] })).toEqual(validation);
  const actor = traveler.createdBy;
  await db().insert(passengerDocuments).values({ ...dni, passengerId: traveler.id, createdBy: actor, updatedBy: actor });
  expect(await updatePassenger({ ...target, name: "Viajera B" })).toMatchObject({ passenger: { version: 2 } });
  expect(await listed()).toMatchObject({ bookings: [{ passengers: [{ documents: [{ ...dni, expiresOn: null }, passport] }] }] });
  expect(await updatePassenger({ ...target, documents: [] })).toEqual(conflict);
  expect(await updatePassenger({ ...target, version: 2, documents: [passport] }))
    .toMatchObject({ passenger: { documents: [passport], version: 3 } });
  expect(await listed()).toMatchObject({ bookings: [{ passengers: [{ documents: [passport] }] }] });
  expect((await audit(traveler.id)).at(-1)).toMatchObject({
    action: "cambio", before: { documents: [dni, passport] }, after: { documents: [passport] },
  });
  expect(await updatePassenger({ ...target, version: 3, documents: [] })).toMatchObject({ error: "validation" });
  expect(await listed()).toMatchObject({ bookings: [{ passengers: [{ documents: [passport] }] }] });
});

test("lists passengers in booking order and appends later arrivals", async () => {
  const departureId = await departure();
  const initial = ["Luis", "Ana", "Carla"].map(travelerWithDni);
  expect(await saveBooking({ departureId, ...validBooking, passengers: initial })).toEqual({ ok: true });
  const created = await readBooking(departureId, "reserva");
  const { id: bookingId } = created;
  const expected = { bookings: [{ id: bookingId, passengers: initial }] };
  expect(await listBookings(departureId)).toMatchObject(expected);
  expect(await listBookings(departureId)).toMatchObject(expected);

  const fourth = travelerWithDni("Beatriz");
  expect(await addPassenger({ bookingId, ...fourth })).toHaveProperty("passenger");
  expect(await listBookings(departureId)).toMatchObject({
    bookings: [{ id: bookingId, passengers: [...initial, fourth] }],
  });
});

test("R3 stores available seats, history and audit before invalidating public cache", async () => {
  const departureId = await departure();
  let committed: ReturnType<typeof publicRow> | undefined;
  vi.mocked(updateTag).mockImplementationOnce(() => { committed = publicRow(departureId); });
  expect(await saveBooking({ departureId, ...validBooking, passengers: ["Ana", "Luis"].map(travelerWithDni) })).toEqual({ ok: true });
  const created = await readBooking(departureId, "reserva");
  expect(await committed).toMatchObject({ quota: 8, version: 2 });
  expect(updateTag).toHaveBeenLastCalledWith(PUBLIC_CATALOG_TAG);
  expect(await audit(created.id)).toMatchObject([{ action: "alta", before: null, after: { agency: "AGENCIA" } }]);

  const passenger = created.passengers[0];
  expect(await cancelPassenger({ passengerId: passenger.id, version: 1, reason: "Cambio" }))
    .toMatchObject({ passenger: { status: "anulado" } });
  expect(await history(departureId)).toMatchObject([
    { oldQuota: 10, newQuota: 8, source: "operaciones", actor: userIds.get("reservas") },
    { oldQuota: 8, newQuota: 9, source: "operaciones" },
  ]);
  expect(await audit(passenger.id)).toMatchObject([
    { before: { status: "activo" }, after: { status: "anulado", cancelReason: "Cambio" } },
  ]);
  expect(await addMovement({ departureId, kind: "devuelto", delta: -10, reason: "Devuelto" }))
    .toEqual({ error: "validation", message: "Solo quedan 9 cupos en esta salida" });
  expect(await publicRow(departureId)).toMatchObject({ quota: 9, version: 3 });
  expect(await history(departureId)).toHaveLength(2);
  expect(updateTag).toHaveBeenCalledTimes(2);
});

test.each([4, 3])("R1/R2: four bookings started together share a quota of %i", async (quota) => {
  const departureId = await departure(quota);
  const actor = userIds.get("reservas")!;
  const start = Promise.withResolvers<void>();
  const observed: { version: number; connection: number }[] = [];
  const results = await Promise.all(["Ana", "Luis", "Carla", "Beatriz"].map((name) =>
    db().transaction(async (tx) => {
      const [snapshot] = await tx.select({ version: departures.version, connection: sql<number>`pg_backend_pid()` })
        .from(departures).where(eq(departures.id, departureId));
      observed.push(snapshot);
      if (observed.length === 4) start.resolve();
      await start.promise;
      return createBookingInTransaction(tx, actor, { departureId, ...validBooking, passengers: [travelerWithDni(name)] });
    })));
  expect(observed.map(({ version }) => version)).toEqual([1, 1, 1, 1]);
  expect(new Set(observed.map(({ connection }) => connection)).size).toBe(4);
  const accepted = results.filter((result) => "booking" in result);
  expect(accepted).toHaveLength(quota);
  expect(results.filter((result) => "error" in result)).toEqual(
    quota === 4 ? [] : [{ error: "validation", message: "No quedan cupos en esta salida" }],
  );
  const listed = await listBookings(departureId);
  expect(listed).toHaveProperty("bookings", expect.arrayContaining(accepted.map(({ booking }) =>
    expect.objectContaining({ id: booking.id, passengers: [expect.objectContaining({ status: "activo" })] }))));
  if ("bookings" in listed) expect(listed.bookings).toHaveLength(quota);
  expect(await publicRow(departureId)).toMatchObject({ quota: 0, version: quota + 1 });
  expect(await history(departureId)).toHaveLength(quota);
  for (const { booking } of accepted) expect(await audit(booking.id)).toMatchObject([{ action: "alta", actor }]);
});

test("concurrent passenger adds to different bookings compete for the same quota", async () => {
  const departureId = await departure(1);
  const legacyBookings = await db().insert(bookings).values(["Primera", "Segunda"]
    .map((agency) => ({ ...validBooking, departureId, agency }))).returning();
  const results = await Promise.all(legacyBookings.map(({ id }) =>
    addPassenger({ bookingId: id, ...travelerWithDni("Ana") })));
  expect(results.filter((result) => !("error" in result))).toHaveLength(1);
  expect(results).toContainEqual({ error: "validation", message: "No quedan cupos en esta salida" });
  expect(await publicRow(departureId)).toMatchObject({ quota: 0 });
  expect(await history(departureId)).toHaveLength(1);
});

test("rejects invalid limits and keeps a failed CMS transaction atomic", async () => {
  const departureId = await departure(9999);
  const input = { departureId, kind: "ampliacion", delta: 1, reason: "Más" } as const;
  expect(await addMovement(input)).toEqual(validation);
  expect(await addMovement({ ...input, kind: "devuelto" })).toEqual(validation);
  expect(await addMovement({ ...input, kind: "no_devuelto", delta: 0, reason: "x".repeat(381) })).toEqual(validation);
  expect(await saveBooking({ departureId, ...validBooking, agency: "x".repeat(81), passengers: [travelerWithDni("Ana")] })).toMatchObject(validation);
  expect(await saveBooking({ departureId, ...validBooking, passengers: [{ ...travelerWithDni("Ana"), birthDate: "2026-02-30" }] }))
    .toEqual(validation);

  const abort = new Error("abort CMS update");
  let movementId = "";
  await expect(db().transaction(async (tx) => {
    const result = await addMovement({ ...input, kind: "devuelto", delta: -1, origin: "cms", version: 1 }, tx);
    if ("error" in result) throw new Error(result.error);
    expect(result.quota).toBe(9998);
    movementId = result.movement.id;
    throw abort;
  })).rejects.toBe(abort);
  expect(await publicRow(departureId)).toMatchObject({ quota: 9999, version: 1 });
  expect(await history(departureId)).toEqual([]);
  expect(await audit(movementId)).toEqual([]);
  expect(await db().select().from(quotaMovements).where(eq(quotaMovements.departureId, departureId))).toEqual([]);
  expect(updateTag).not.toHaveBeenCalled();
});

test.each(["cerrada", "anulada"] as const)("blocks adding active passengers when %s and records web state", async (opState) => {
  const departureId = await departure();
  expect(await saveBooking({ departureId, ...validBooking, passengers: [travelerWithDni("Ana")] })).toEqual({ ok: true });
  const existing = await readBooking(departureId, "reserva");
  as("producto");
  expect(await setOperationalState({ departureId, version: 1, opState })).toEqual(validation);
  expect(await setOperationalState({ departureId, version: 1, opState, reason: "Terminó" })).toMatchObject({ operation: { opState, version: 2 } });
  expect(await setOperationalState({ departureId, version: 1, opState: "abierta" })).toEqual(conflict);
  expect(await publicRow(departureId)).toMatchObject({ state: "retirado", version: 3 });
  as("reservas");
  expect(await addPassenger({ bookingId: existing.id, ...travelerWithDni("Ana") })).toEqual(validation);
  expect(await saveBooking({ departureId, ...validBooking, passengers: [travelerWithDni("Ana")] })).toEqual(validation);
  as("producto");
  expect(await setOperationalState({ departureId, version: 2, opState: "abierta" })).toMatchObject({ operation: { opState: "abierta" } });
  expect(await publicRow(departureId)).toMatchObject({ state: "publicado", version: 4 });
  expect(await db().select().from(stateChanges).where(eq(stateChanges.entityId, departureId)).orderBy(stateChanges.changedAt))
    .toMatchObject([{ toState: "retirado", reason: "Terminó", source: "operaciones" }, { toState: "publicado", source: "operaciones" }]);
});

test("reopening beyond the retirement date leaves the website state retired", async () => {
  const departureId = await departure(10, "2000-03-15");
  as("producto");
  await setOperationalState({ departureId, version: 1, opState: "cerrada", reason: "Cierre" });
  expect(await setOperationalState({ departureId, version: 2, opState: "reduccion" })).toMatchObject({ operation: { opState: "reduccion" } });
  expect(await publicRow(departureId)).toMatchObject({ state: "retirado", version: 2 });
});

test("enforces per-role access, optimistic versions and audits updates", async () => {
  const departureId = await departure(11);
  expect(await saveBooking({ departureId, ...validBooking, passengers: [travelerWithDni("Luis")] })).toEqual({ ok: true });
  const created = await readBooking(departureId, "reserva");
  const bookingId = created.id;
  as("marketing");
  expect(await listBookings(departureId)).toEqual(forbidden);
  expect(await saveBooking({ departureId, bookingId, bookingVersion: 1, advisor: "Carla" })).toEqual(forbidden);
  expect(await addPassenger({ bookingId, name: "Ana" })).toEqual(forbidden);
  expect(await listNotes(departureId)).toEqual(forbidden);
  expect(await addNote({ departureId, body: "Nota" })).toEqual(forbidden);

  for (const role of ["producto", "ventas"] as const) {
    as(role);
    expect(await listBookings(departureId)).toMatchObject({ bookings: [{ id: bookingId }] });
    expect(await cancelBooking({ bookingId, version: 1, reason: "Anular" })).toEqual(forbidden);
  }
  expect(await addMovement({ departureId, kind: "ampliacion", delta: 1, reason: "Más" })).toEqual(forbidden);
  as("reservas");
  expect(await updateOperation({ departureId, version: 1, initialQuota: 1 })).toEqual(forbidden);
  expect(await addMovement({ departureId, kind: "ampliacion", delta: 1, reason: "Más" })).toMatchObject({ quota: 11, version: 3 });
  expect(await addMovement({ departureId, kind: "no_devuelto", delta: 0, reason: "Retenido" })).toMatchObject({ quota: 11, version: 4 });
  expect(await addMovement({ departureId, kind: "no_devuelto", delta: 0, reason: "Retenido", origin: "cms", version: 3 })).toEqual(conflict);
  expect(await history(departureId)).toHaveLength(2);
  expect(await saveBooking({ departureId, bookingId, bookingVersion: 1, advisor: "Carla" })).toEqual({ ok: true });
  expect(await listBookings(departureId)).toMatchObject({ bookings: [{ id: bookingId, version: 2 }] });
  expect(await saveBooking({ departureId, bookingId, bookingVersion: 1, advisor: "María" })).toEqual({ ...conflict, conflict: { record: "booking", id: bookingId } });
  expect(await audit(bookingId)).toMatchObject([
    { before: null, after: { advisor: "JULIA" } }, { before: { advisor: "JULIA" }, after: { advisor: "CARLA" } },
  ]);
  const added = await addPassenger({ bookingId, ...travelerWithDni("Ana") });
  if ("error" in added) throw new Error(added.error);
  expect(await updatePassenger({ passengerId: added.passenger.id, version: 1, room: "Doble" }))
    .toMatchObject({ passenger: { room: "Doble", version: 2 } });
  expect(await cancelBooking({ bookingId, version: 2, reason: "Anular" }))
    .toMatchObject({ booking: { status: "anulada", version: 3 } });
  expect(await publicRow(departureId)).toMatchObject({ quota: 12 });
});

test("updates PT quantities as trimmed text and rejects values over 80 characters", async () => {
  const departureId = await departure();
  as("producto");
  expect(await updateOperation({ departureId, version: 1, pt: "  PT Madrid  ", ptQty: "  AB12-X  " }))
    .toMatchObject({ operation: { pt: "PT Madrid", ptQty: "AB12-X", version: 2 } });
  expect(await updateOperation({ departureId, version: 2, ptQty: "0045" }))
    .toMatchObject({ operation: { pt: "PT Madrid", ptQty: "0045", version: 3 } });
  expect(await updateOperation({ departureId, version: 3, ptQty: "X".repeat(81) })).toEqual(validation);
  expect(await updateOperation({ departureId, version: 3, pt: "  ", ptQty: "  " }))
    .toMatchObject({ operation: { pt: null, ptQty: null, version: 4 } });
});

test("updates operation data, closes deadlines, appends notes and reads alerts idempotently", async () => {
  const departureId = await departure();
  as("producto");
  expect(await updateOperation({ departureId, version: 1, initialQuota: 12, lastSeatsThreshold: 4, internalPrice: 2399.5 }))
    .toMatchObject({ operation: { initialQuota: 12, lastSeatsThreshold: 4, internalPrice: "2399.50", version: 2 } });
  expect(await publicRow(departureId)).toMatchObject({ quota: 12 });
  const created = await addDeadline({ departureId, label: "Pago", dueOn: "2099-02-15" });
  if ("error" in created) throw new Error(created.error);
  const deadlineId = created.deadline.id;
  expect(await saveOperation({ departureId, deadlines: [{ deadlineId, version: 1, dueOn: "2099-02-20" }] })).toEqual({ ok: true });
  expect(await closeDeadline({ deadlineId, version: 2, resolution: "Pagado" })).toEqual(forbidden);
  as("reservas");
  expect(await closeDeadline({ deadlineId, version: 1, resolution: "Pagado" })).toEqual(conflict);
  expect(await closeDeadline({ deadlineId, version: 2, resolution: "Pagado" })).toMatchObject({ deadline: { dueOn: "2099-02-20", closedBy: userIds.get("reservas") } });
  const air = await closeAirDeadline({ departureId, version: 2, dueOn: "2099-03-05", resolution: "Emitido" });
  expect(air).toMatchObject({ deadline: { label: "T/L aéreo", dueOn: "2099-03-05" } });
  if ("error" in air) throw new Error(air.error);
  expect(await audit(air.deadline.id)).toMatchObject([
    { before: { dueOn: "2099-03-05" }, after: { resolution: "Emitido" } },
  ]);
  expect(await closeAirDeadline({ departureId, version: 3, dueOn: "2099-03-05", resolution: "Emitido" })).toEqual(conflict);
  expect(await addNote({ departureId, body: "  Confirmado  " })).toMatchObject({ note: { body: "Confirmado" } });
  expect(await listNotes(departureId)).toMatchObject({ notes: [{ body: "Confirmado" }] });

  as("marketing");
  const key = [departureId, deadlineId, "done"].join(":");
  const userId = userIds.get("marketing")!;
  expect(await markAlertsRead(userIds.get("ventas")!, [key])).toEqual(forbidden);
  expect(await markAlertsRead(userId, [key, key])).toEqual({ marked: 1 });
  expect(await markAlertsRead(userId, [key])).toEqual({ marked: 0 });
  expect(await db().select().from(alertReads).where(eq(alertReads.userId, userId))).toMatchObject([{ alertKey: key }]);
});
