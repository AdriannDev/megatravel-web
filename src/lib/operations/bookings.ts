import { and, eq, max } from "drizzle-orm";
import { getDb } from "../../db/client";
import { assistCardStatus, bookings, departures, passengers, passengerTitle, passportStatus } from "../../db/schema";
import { invalidatePublicCatalog } from "../content/cache";
import { isId, VALIDATION } from "../content/programs";
import { CONFLICT, FORBIDDEN, lockOperation, operationActor, optionalDate, optionalText, recordAudit, requiredText, validTarget, versionedBy, type OperationsTx } from "./audit";
import { quotaBalance, recalculateQuota } from "./quota";

type Booking = typeof bookings.$inferSelect;
type Passenger = typeof passengers.$inferSelect;
type BookingDetails = Pick<Booking, "agency"> & Partial<Pick<Booking, "advisor" | "agencyCity" | "externalId" | "bookedOn" | "reservationStatus">>;
type PassengerDetails = Pick<Passenger, "name"> & Partial<Pick<Passenger,
  "title" | "birthDate" | "passport" | "passportExpires" | "passportStatus" | "room" | "assistCard" | "document" | "observations" | "advisor">>;
type VersionedBooking = { bookingId: string; version: number };
type VersionedPassenger = { passengerId: string; version: number };
type BookingCreation = { departureId: string; version: number; passengers?: readonly PassengerDetails[] } & BookingDetails;

const stamps = (actor: string) => ({ createdBy: actor, updatedBy: actor });
const cancellation = (actor: string, version: number, reason: string) => ({
  cancelReason: reason.trim(), cancelledAt: new Date(), cancelledBy: actor, ...versionedBy(actor, version),
});

function parseBooking({ agency, advisor, agencyCity, externalId, bookedOn, reservationStatus }: Partial<BookingDetails>) {
  if ((agency !== undefined && !requiredText(agency, 80)) || !optionalText(advisor, 80) ||
      !optionalText(agencyCity, 80) || !optionalText(externalId, 50) || !optionalDate(bookedOn) ||
      !optionalText(reservationStatus, 500)) return null;
  const changes = {
    agency: agency?.trim(), advisor: advisor?.trim() ?? advisor, agencyCity: agencyCity?.trim() ?? agencyCity,
    externalId: externalId?.trim() ?? externalId, bookedOn, reservationStatus: reservationStatus?.trim() ?? reservationStatus,
  };
  return Object.values(changes).some((value) => value !== undefined) ? changes : null;
}

function parsePassenger(input: Partial<PassengerDetails>) {
  const { name, title, birthDate, passport, passportExpires, passportStatus: status, room, assistCard, document, observations, advisor } = input;
  if ((name !== undefined && !requiredText(name, 100)) || (title != null && !passengerTitle.enumValues.includes(title)) ||
      !optionalDate(birthDate) || !optionalText(passport, 35) || !optionalDate(passportExpires) ||
      (status !== undefined && !passportStatus.enumValues.includes(status)) || !optionalText(room, 80) ||
      (assistCard !== undefined && !assistCardStatus.enumValues.includes(assistCard)) ||
      ![document, observations, advisor].every((value) => optionalText(value))) return null;
  const changes = {
    name: name?.trim(), title, birthDate, passport: passport?.trim() ?? passport, passportExpires,
    passportStatus: status, room: room?.trim() ?? room, assistCard, document, observations, advisor,
  };
  return Object.values(changes).some((value) => value !== undefined) ? changes : null;
}

async function lockBooking(tx: OperationsTx, bookingId: string, expectedDepartureId?: string) {
  const [location] = await tx.select({ departureId: bookings.departureId }).from(bookings).where(eq(bookings.id, bookingId));
  if (!location || (expectedDepartureId !== undefined && location.departureId !== expectedDepartureId)) return null;
  const locked = await lockOperation(tx, location.departureId);
  if (!locked) return null;
  const [booking] = await tx.select().from(bookings).where(eq(bookings.id, bookingId));
  return booking ? { ...locked, booking } : null;
}

async function lockActiveBooking(tx: OperationsTx, { bookingId, version }: VersionedBooking, expectedDepartureId?: string) {
  const locked = await lockBooking(tx, bookingId, expectedDepartureId);
  return locked?.booking.version === version && locked.booking.status === "activa" ? locked : null;
}

async function lockPassenger(tx: OperationsTx, passengerId: string, expectedBookingId?: string) {
  const [location] = await tx.select({ bookingId: passengers.bookingId }).from(passengers).where(eq(passengers.id, passengerId));
  if (!location || (expectedBookingId !== undefined && location.bookingId !== expectedBookingId)) return null;
  const locked = await lockBooking(tx, location.bookingId);
  if (!locked) return null;
  const [passenger] = await tx.select().from(passengers).where(eq(passengers.id, passengerId));
  return passenger ? { ...locked, passenger } : null;
}

async function canAddSeats(tx: OperationsTx, { departure, operation }: NonNullable<Awaited<ReturnType<typeof lockOperation>>>, count: number) {
  if (count === 0) return true;
  if (operation.opState === "cerrada" || operation.opState === "anulada") return false;
  const { current, sold } = await quotaBalance(tx, departure.id, operation.initialQuota);
  return count <= current - sold;
}

export async function createBooking(input: BookingCreation) {
  const actor = await operationActor("bookings.write");
  if (!actor) return FORBIDDEN;
  const result = await getDb().transaction((tx) => createBookingInTransaction(tx, actor, input));
  if (!("error" in result) && result.passengers.length > 0) invalidatePublicCatalog();
  return result;
}

export async function createBookingInTransaction(tx: OperationsTx, actor: string, input: BookingCreation) {
  const { departureId, version, passengers: requested = [] } = input;
  if (!validTarget(departureId, version) || !Array.isArray(requested) || requested.length > 9999) return VALIDATION;
  const details = parseBooking(input);
  const travelers = Array.from<PassengerDetails>(requested).map((value) =>
    value && requiredText(value.name, 100) ? parsePassenger(value) : null);
  if (!details?.agency || travelers.some((value) => !value?.name)) return VALIDATION;

  const locked = await lockOperation(tx, departureId);
  if (!locked || locked.departure.version !== version) return CONFLICT;
  if (!await canAddSeats(tx, locked, travelers.length)) return VALIDATION;
  const [booking] = await tx.insert(bookings).values({ ...details, agency: details.agency!, departureId, ...stamps(actor) }).returning();
  const values = travelers.map((value, index) => {
    const createdAt = new Date(booking.createdAt.getTime() + index);
    return { ...value, name: value!.name!, bookingId: booking.id, createdAt, updatedAt: createdAt, ...stamps(actor) };
  });
  const created: Passenger[] = [];
  // Keep large groups within PostgreSQL's per-statement parameter limit.
  for (let i = 0; i < values.length; i += 1000) {
    created.push(...await tx.insert(passengers).values(values.slice(i, i + 1000)).returning());
  }
  if (created.length > 0) await recalculateQuota(tx, departureId, actor);
  else {
    await tx.update(departures).set(versionedBy(actor, version)).where(eq(departures.id, departureId));
  }
  await recordAudit(tx, { entity: "booking", entityId: booking.id, action: "alta", actor, before: null, after: { ...booking, passengers: created } });
  return { booking, passengers: created, departureVersion: version + 1 };
}

export async function updateBooking(input: VersionedBooking & Partial<BookingDetails>) {
  const actor = await operationActor("bookings.write");
  if (!actor) return FORBIDDEN;
  return getDb().transaction((tx) => updateBookingInTransaction(tx, actor, input));
}

export async function updateBookingInTransaction(tx: OperationsTx, actor: string, input: VersionedBooking & Partial<BookingDetails>, expectedDepartureId?: string) {
  const { bookingId, version } = input;
  const changes = parseBooking(input);
  if (!validTarget(bookingId, version) || !changes) return VALIDATION;

  const locked = await lockActiveBooking(tx, input, expectedDepartureId);
  if (!locked) return CONFLICT;
  const [booking] = await tx.update(bookings).set({ ...changes, ...versionedBy(actor, version) }).where(eq(bookings.id, bookingId)).returning();
  await recordAudit(tx, { entity: "booking", entityId: bookingId, action: "cambio", actor, before: locked.booking, after: booking });
  return { booking };
}

export async function cancelBooking(input: VersionedBooking & { reason: string }) {
  const actor = await operationActor("bookings.write");
  if (!actor) return FORBIDDEN;
  const { bookingId, version, reason } = input;
  if (!validTarget(bookingId, version) || !requiredText(reason)) return VALIDATION;

  const result = await getDb().transaction(async (tx) => {
    const locked = await lockActiveBooking(tx, input);
    if (!locked) return CONFLICT;
    const active = await tx.$count(passengers, and(eq(passengers.bookingId, bookingId), eq(passengers.status, "activo")));
    const [booking] = await tx.update(bookings).set({ status: "anulada", ...cancellation(actor, version, reason) })
      .where(eq(bookings.id, bookingId)).returning();
    if (active) await recalculateQuota(tx, booking.departureId, actor);
    await recordAudit(tx, { entity: "booking", entityId: bookingId, action: "anulacion", actor, before: locked.booking, after: booking });
    return { booking, departureVersion: locked.departure.version + Number(active > 0), quotaChanged: active > 0 };
  });
  if ("error" in result) return result;
  const { quotaChanged, ...cancelled } = result;
  if (quotaChanged) invalidatePublicCatalog();
  return cancelled;
}

export async function addPassenger(input: VersionedBooking & PassengerDetails) {
  const actor = await operationActor("bookings.write");
  if (!actor) return FORBIDDEN;
  const result = await getDb().transaction((tx) => addPassengerInTransaction(tx, actor, input));
  if (!("error" in result)) invalidatePublicCatalog();
  return result;
}

export async function addPassengerInTransaction(tx: OperationsTx, actor: string, input: VersionedBooking & PassengerDetails) {
  const { bookingId, version } = input;
  const details = parsePassenger(input);
  if (!validTarget(bookingId, version) || !details?.name) return VALIDATION;

  const locked = await lockActiveBooking(tx, input);
  if (!locked) return CONFLICT;
  if (!await canAddSeats(tx, locked, 1)) return VALIDATION;
  // With the departure locked, append after any existing passengers, including earlier inserts in this transaction.
  const [{ latest }] = await tx.select({ latest: max(passengers.createdAt) }).from(passengers)
    .where(eq(passengers.bookingId, bookingId));
  const createdAt = new Date(Math.max(Date.now(), (latest?.getTime() ?? 0) + 1));
  const [passenger] = await tx.insert(passengers).values({
    ...details, name: details.name!, bookingId, createdAt, updatedAt: createdAt, ...stamps(actor),
  }).returning();
  const [booking] = await tx.update(bookings).set(versionedBy(actor, version)).where(eq(bookings.id, bookingId)).returning();
  await recalculateQuota(tx, booking.departureId, actor);
  await recordAudit(tx, { entity: "passenger", entityId: passenger.id, action: "alta", actor, before: null, after: passenger });
  return { passenger, booking, departureVersion: locked.departure.version + 1 };
}

export async function updatePassenger(input: VersionedPassenger & Partial<PassengerDetails>) {
  const actor = await operationActor("bookings.write");
  if (!actor) return FORBIDDEN;
  return getDb().transaction((tx) => updatePassengerInTransaction(tx, actor, input));
}

export async function updatePassengerInTransaction(tx: OperationsTx, actor: string, input: VersionedPassenger & Partial<PassengerDetails>, expectedBookingId?: string) {
  const { passengerId, version } = input;
  const changes = parsePassenger(input);
  if (!validTarget(passengerId, version) || !changes) return VALIDATION;

  const locked = await lockPassenger(tx, passengerId, expectedBookingId);
  if (!locked || locked.passenger.version !== version || locked.passenger.status !== "activo" || locked.booking.status !== "activa") return CONFLICT;
  const [passenger] = await tx.update(passengers).set({ ...changes, ...versionedBy(actor, version) })
    .where(eq(passengers.id, passengerId)).returning();
  await recordAudit(tx, { entity: "passenger", entityId: passengerId, action: "cambio", actor, before: locked.passenger, after: passenger });
  return { passenger };
}

export async function cancelPassenger({ passengerId, version, reason }: VersionedPassenger & { reason: string }) {
  const actor = await operationActor("bookings.write");
  if (!actor) return FORBIDDEN;
  if (!validTarget(passengerId, version) || !requiredText(reason)) return VALIDATION;

  const result = await getDb().transaction(async (tx) => {
    const locked = await lockPassenger(tx, passengerId);
    if (!locked || locked.passenger.version !== version || locked.passenger.status !== "activo") return CONFLICT;
    const [passenger] = await tx.update(passengers).set({ status: "anulado", ...cancellation(actor, version, reason) })
      .where(eq(passengers.id, passengerId)).returning();
    const quotaChanged = locked.booking.status === "activa";
    if (quotaChanged) await recalculateQuota(tx, locked.departure.id, actor);
    await recordAudit(tx, { entity: "passenger", entityId: passengerId, action: "anulacion", actor, before: locked.passenger, after: passenger });
    return { passenger, departureVersion: locked.departure.version + Number(quotaChanged), quotaChanged };
  });
  if ("error" in result) return result;
  const { quotaChanged, ...cancelled } = result;
  if (quotaChanged) invalidatePublicCatalog();
  return cancelled;
}

export async function listBookings(departureId: string) {
  if (!await operationActor("bookings.view")) return FORBIDDEN;
  if (!isId(departureId)) return VALIDATION;

  const rows = await getDb().select({ booking: bookings, passenger: passengers }).from(bookings)
    .leftJoin(passengers, eq(passengers.bookingId, bookings.id)).where(eq(bookings.departureId, departureId))
    .orderBy(bookings.createdAt, bookings.id, passengers.createdAt, passengers.id);
  const byBooking = new Map<string, Booking & { passengers: Passenger[] }>();
  for (const { booking, passenger } of rows) {
    let entry = byBooking.get(booking.id);
    if (!entry) {
      entry = { ...booking, passengers: [] };
      byBooking.set(booking.id, entry);
    }
    if (passenger) entry.passengers.push(passenger);
  }
  return { bookings: [...byBooking.values()] };
}
