import { and, eq, max } from "drizzle-orm";
import { getDb } from "../../db/client";
import { assistCardStatus, bookingKind, bookings, departures, documentType, passengerDocuments, passengers, passengerTitle, passportStatus } from "../../db/schema";
import { invalidatePublicCatalog } from "../content/cache";
import { isQuota } from "../content/departures";
import { isId, VALIDATION } from "../content/programs";
import { CONFLICT, FORBIDDEN, lockOperation, operationActor, optionalDate, optionalText, recordAudit, requiredText, validTarget, versionedBy, type OperationsTx } from "./audit";
import { insufficientSeatsMessage, quotaBalance, recalculateQuota } from "./quota";

type Booking = typeof bookings.$inferSelect;
// The expand migration retains these columns for rollback.
const passengerColumns = {
  id: passengers.id, bookingId: passengers.bookingId, name: passengers.name, title: passengers.title, birthDate: passengers.birthDate,
  room: passengers.room, assistCard: passengers.assistCard, document: passengers.document, observations: passengers.observations,
  advisor: passengers.advisor, status: passengers.status, cancelReason: passengers.cancelReason, cancelledAt: passengers.cancelledAt,
  cancelledBy: passengers.cancelledBy, version: passengers.version, createdAt: passengers.createdAt, updatedAt: passengers.updatedAt,
  createdBy: passengers.createdBy, updatedBy: passengers.updatedBy,
};
const documentColumns = {
  type: passengerDocuments.type, number: passengerDocuments.number, expiresOn: passengerDocuments.expiresOn, status: passengerDocuments.status,
};
export type PassengerDocument = Pick<typeof passengerDocuments.$inferSelect, keyof typeof documentColumns>;
type DocumentInput = Pick<PassengerDocument, "type" | "status"> & Partial<Pick<PassengerDocument, "number" | "expiresOn">>;
type Passenger = Pick<typeof passengers.$inferSelect, keyof typeof passengerColumns> & { documents: PassengerDocument[] };
type BookingDetails = Pick<Booking, "agency"> & Partial<Pick<Booking, "advisor" | "agencyCity" | "externalId" | "bookedOn" | "reservationStatus">>;
type SeparationFields = Omit<BookingDetails, "externalId" | "bookedOn"> & { externalId?: never; bookedOn?: never };
export type PassengerDetails = Pick<Passenger, "name"> & Partial<Pick<Passenger,
  "title" | "birthDate" | "room" | "assistCard" | "document" | "observations" | "advisor">> & { documents?: readonly DocumentInput[] };
type VersionedBooking = { bookingId: string; version: number };
type VersionedPassenger = { passengerId: string; version: number };
export type BookingCreation = { departureId: string; passengers?: readonly PassengerDetails[] } &
  BookingDetails & { kind?: Booking["kind"]; heldSeats?: number };
type SeparationUpdate = VersionedBooking & Partial<SeparationFields> & { heldSeats?: number };
type SeparationCompletion = VersionedBooking & Pick<BookingDetails, "externalId"> & { passengers: readonly PassengerDetails[] };

const stamps = (actor: string) => ({ createdBy: actor, updatedBy: actor });
const cancellation = (actor: string, version: number, reason: string) => ({
  cancelReason: reason.trim(), cancelledAt: new Date(), cancelledBy: actor, ...versionedBy(actor, version),
});

function parseBooking({ agency, advisor, agencyCity, externalId, bookedOn, reservationStatus }: Partial<BookingDetails>) {
  if ((agency !== undefined && !requiredText(agency, 80)) || !optionalText(advisor, 80) ||
      !optionalText(agencyCity, 80) || !optionalText(externalId, 50) || !optionalDate(bookedOn) ||
      !optionalText(reservationStatus, 500)) return null;
  return {
    agency: agency?.trim(), advisor: advisor?.trim() ?? advisor, agencyCity: agencyCity?.trim() ?? agencyCity,
    externalId: externalId?.trim() ?? externalId, bookedOn, reservationStatus: reservationStatus?.trim() ?? reservationStatus,
  };
}

function parsePassenger(input: Partial<PassengerDetails>) {
  const { name, title, birthDate, room, assistCard, document, observations, advisor } = input;
  const documents = input.documents === undefined ? undefined : parseDocuments(input.documents);
  if ((name !== undefined && !requiredText(name, 100)) || (title != null && !passengerTitle.enumValues.includes(title)) ||
      documents === null || !optionalDate(birthDate) || !optionalText(room, 80) ||
      (assistCard !== undefined && !assistCardStatus.enumValues.includes(assistCard)) ||
      ![document, observations, advisor].every((value) => optionalText(value))) return null;
  const changes = {
    name: name?.trim(), title, birthDate, documents, room: room?.trim() ?? room, assistCard, document, observations, advisor,
  };
  return Object.values(changes).some((value) => value !== undefined) ? changes : null;
}

function parseDocuments(input: readonly DocumentInput[]): PassengerDocument[] | null {
  if (!Array.isArray(input) || input.length > 1) return null;
  if (!input.length) return [];
  const [item] = input;
  if (!item || !documentType.enumValues.includes(item.type) ||
      !passportStatus.enumValues.includes(item.status) || !optionalText(item.number, 35) ||
      !optionalDate(item.expiresOn) || (item.type !== "pasaporte" && item.expiresOn != null)) return null;
  return [{
    type: item.type, number: item.number?.trim() || null, expiresOn: item.expiresOn ?? null, status: item.status,
  }];
}

function parseTravelers(requested: readonly PassengerDetails[]) {
  if (!Array.isArray(requested) || requested.length > 9999) return null;
  const travelers = [];
  for (const value of requested as readonly PassengerDetails[]) {
    const details = value && parsePassenger(value);
    if (!details?.name) return null;
    const { documents = [], ...fields } = details;
    travelers.push({ fields: { ...fields, name: details.name }, documents });
  }
  return travelers;
}

function passengerDocumentValues(passengerId: string, documents: readonly PassengerDocument[], actor: string) {
  return documents.map((document) => ({ ...document, passengerId, ...stamps(actor) }));
}

async function insertTravelers(tx: OperationsTx, booking: Booking, actor: string, travelers: NonNullable<ReturnType<typeof parseTravelers>>) {
  const created: Passenger[] = [];
  // Keep groups within PostgreSQL's per-statement parameter limit.
  for (let i = 0; i < travelers.length; i += 1000) {
    const batch = travelers.slice(i, i + 1000);
    const rows = await tx.insert(passengers).values(batch.map(({ fields }, index) => {
      const createdAt = new Date(booking.updatedAt.getTime() + i + index);
      return { ...fields, bookingId: booking.id, createdAt, updatedAt: createdAt, ...stamps(actor) };
    })).returning(passengerColumns);
    const withDocuments = rows.map((row, index) => ({ ...row, documents: batch[index].documents }));
    const documents = withDocuments.flatMap((row) => passengerDocumentValues(row.id, row.documents, actor));
    if (documents.length) await tx.insert(passengerDocuments).values(documents);
    created.push(...withDocuments);
  }
  return created;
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

async function lockPassenger(tx: OperationsTx, passengerId: string, expectedBookingId?: string, expectedDepartureId?: string) {
  const [location] = await tx.select({ bookingId: passengers.bookingId }).from(passengers).where(eq(passengers.id, passengerId));
  if (!location || (expectedBookingId !== undefined && location.bookingId !== expectedBookingId)) return null;
  const locked = await lockBooking(tx, location.bookingId, expectedDepartureId);
  if (!locked) return null;
  const [passenger] = await tx.select(passengerColumns).from(passengers).where(eq(passengers.id, passengerId));
  return passenger ? { ...locked, passenger } : null;
}

async function checkAvailableSeats(tx: OperationsTx, { departure, operation }: NonNullable<Awaited<ReturnType<typeof lockOperation>>>, count: number, credit = 0) {
  if (count <= 0) return null;
  if (operation.opState === "cerrada" || operation.opState === "anulada") return VALIDATION;
  const { current, sold, held } = await quotaBalance(tx, departure.id, operation.initialQuota);
  const available = current - sold - held;
  if (count <= available + credit) return null;
  return { ...VALIDATION, message: insufficientSeatsMessage(available) };
}

export async function createBooking(input: BookingCreation) {
  const actor = await operationActor("bookings.write");
  if (!actor) return FORBIDDEN;
  const result = await getDb().transaction((tx) => createBookingInTransaction(tx, actor, input));
  if (!("error" in result) && (result.booking.kind === "separacion" || result.passengers.length > 0)) invalidatePublicCatalog();
  return result;
}

export async function createBookingInTransaction(tx: OperationsTx, actor: string, input: BookingCreation) {
  const { departureId, kind = "reserva", heldSeats, passengers: requested = [] } = input;
  if (!isId(departureId) || !bookingKind.enumValues.includes(kind)) return VALIDATION;
  const details = parseBooking(input);
  const travelers = parseTravelers(requested);
  if (!details?.agency || !travelers) return VALIDATION;
  if (kind === "separacion") {
    if (!isQuota(heldSeats) || heldSeats === 0 || travelers.length || input.externalId != null || input.bookedOn != null) return VALIDATION;
  } else if (heldSeats !== undefined) return VALIDATION;

  const locked = await lockOperation(tx, departureId);
  if (!locked) return CONFLICT;
  const { version } = locked.departure;
  const occupied = heldSeats ?? travelers.length;
  const seatError = await checkAvailableSeats(tx, locked, occupied);
  if (seatError) return seatError;
  const [booking] = await tx.insert(bookings)
    .values({ ...details, agency: details.agency, departureId, kind, heldSeats, ...stamps(actor) }).returning();
  const created = await insertTravelers(tx, booking, actor, travelers);
  if (occupied > 0) await recalculateQuota(tx, departureId, actor);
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
  if (!validTarget(bookingId, version) || !changes || !Object.values(changes).some((value) => value !== undefined)) return VALIDATION;

  const locked = await lockActiveBooking(tx, input, expectedDepartureId);
  if (!locked) return CONFLICT;
  if (locked.booking.kind !== "reserva") return VALIDATION;
  const [booking] = await tx.update(bookings).set({ ...changes, ...versionedBy(actor, version) }).where(eq(bookings.id, bookingId)).returning();
  await recordAudit(tx, { entity: "booking", entityId: bookingId, action: "cambio", actor, before: locked.booking, after: booking });
  return { booking };
}

export async function updateSeparation(input: SeparationUpdate) {
  const actor = await operationActor("bookings.write");
  if (!actor) return FORBIDDEN;
  const { bookingId, version, heldSeats } = input;
  const changes = parseBooking(input);
  if (!validTarget(bookingId, version) || (heldSeats !== undefined && (!isQuota(heldSeats) || heldSeats === 0)) || !changes ||
      input.externalId != null || input.bookedOn != null) return VALIDATION;

  const result = await getDb().transaction(async (tx) => {
    const locked = await lockActiveBooking(tx, input);
    if (!locked || locked.booking.kind !== "separacion") return CONFLICT;
    const delta = heldSeats === undefined ? 0 : heldSeats - (locked.booking.heldSeats ?? 0);
    const seatError = await checkAvailableSeats(tx, locked, delta);
    if (seatError) return seatError;
    const [booking] = await tx.update(bookings).set({ ...changes, heldSeats, ...versionedBy(actor, version) })
      .where(eq(bookings.id, bookingId)).returning();
    if (delta !== 0) await recalculateQuota(tx, booking.departureId, actor);
    await recordAudit(tx, { entity: "booking", entityId: bookingId, action: "cambio", actor, before: locked.booking, after: booking });
    return { booking, quotaChanged: delta !== 0 };
  });
  if ("error" in result) return result;
  if (result.quotaChanged) invalidatePublicCatalog();
  return { booking: result.booking };
}

export async function completeSeparation(input: SeparationCompletion) {
  const actor = await operationActor("bookings.write");
  if (!actor) return FORBIDDEN;
  const { bookingId, version, externalId } = input;
  const travelers = parseTravelers(input.passengers);
  if (!validTarget(bookingId, version) || !travelers?.length || !optionalText(externalId, 50)) return VALIDATION;

  const result = await getDb().transaction(async (tx) => {
    const locked = await lockActiveBooking(tx, input);
    if (!locked || locked.booking.kind !== "separacion") return CONFLICT;
    const seatError = await checkAvailableSeats(tx, locked, travelers.length, locked.booking.heldSeats ?? 0);
    if (seatError) return seatError;
    const [booking] = await tx.update(bookings).set({
      kind: "reserva", heldSeats: null, externalId: externalId?.trim() ?? externalId, ...versionedBy(actor, version),
    }).where(eq(bookings.id, bookingId)).returning();
    const created = await insertTravelers(tx, booking, actor, travelers);
    await recalculateQuota(tx, booking.departureId, actor);
    await recordAudit(tx, {
      entity: "booking", entityId: bookingId, action: "cambio", actor, before: locked.booking, after: { ...booking, passengers: created },
    });
    return { booking, passengers: created, departureVersion: locked.departure.version + 1 };
  });
  if (!("error" in result)) invalidatePublicCatalog();
  return result;
}

export async function cancelBooking(input: VersionedBooking & { reason: string }) {
  const actor = await operationActor("bookings.write");
  if (!actor) return FORBIDDEN;
  const { bookingId, version, reason } = input;
  if (!validTarget(bookingId, version) || !requiredText(reason)) return VALIDATION;

  const result = await getDb().transaction(async (tx) => {
    const locked = await lockActiveBooking(tx, input);
    if (!locked) return CONFLICT;
    const quotaChanged = locked.booking.kind === "separacion" ||
      await tx.$count(passengers, and(eq(passengers.bookingId, bookingId), eq(passengers.status, "activo"))) > 0;
    const [booking] = await tx.update(bookings).set({ status: "anulada", ...cancellation(actor, version, reason) })
      .where(eq(bookings.id, bookingId)).returning();
    if (quotaChanged) await recalculateQuota(tx, booking.departureId, actor);
    await recordAudit(tx, { entity: "booking", entityId: bookingId, action: "anulacion", actor, before: locked.booking, after: booking });
    return { cancelled: { booking, departureVersion: locked.departure.version + Number(quotaChanged) }, quotaChanged };
  });
  if ("error" in result) return result;
  if (result.quotaChanged) invalidatePublicCatalog();
  return result.cancelled;
}

export async function addPassenger(input: { bookingId: string } & PassengerDetails) {
  const actor = await operationActor("bookings.write");
  if (!actor) return FORBIDDEN;
  const result = await getDb().transaction((tx) => addPassengerInTransaction(tx, actor, input));
  if (!("error" in result)) invalidatePublicCatalog();
  return result;
}

export async function addPassengerInTransaction(
  tx: OperationsTx, actor: string, input: Parameters<typeof addPassenger>[0], expectedDepartureId?: string,
) {
  const { bookingId } = input;
  const details = parsePassenger(input);
  if (!isId(bookingId) || !details?.name) return VALIDATION;

  const locked = await lockBooking(tx, bookingId, expectedDepartureId);
  if (!locked || locked.booking.status !== "activa") return CONFLICT;
  const { booking } = locked;
  if (booking.kind !== "reserva") return VALIDATION;
  const seatError = await checkAvailableSeats(tx, locked, 1);
  if (seatError) return seatError;
  // With the departure locked, append after any existing passengers, including earlier inserts in this transaction.
  const [{ latest }] = await tx.select({ latest: max(passengers.createdAt) }).from(passengers)
    .where(eq(passengers.bookingId, bookingId));
  const createdAt = new Date(Math.max(Date.now(), (latest?.getTime() ?? 0) + 1));
  const { documents = [], ...fields } = details;
  const [row] = await tx.insert(passengers).values({
    ...fields, name: details.name, bookingId, createdAt, updatedAt: createdAt, ...stamps(actor),
  }).returning(passengerColumns);
  if (documents.length) await tx.insert(passengerDocuments).values(passengerDocumentValues(row.id, documents, actor));
  const passenger = { ...row, documents };
  await recalculateQuota(tx, booking.departureId, actor);
  await recordAudit(tx, { entity: "passenger", entityId: passenger.id, action: "alta", actor, before: null, after: passenger });
  return { passenger, booking, departureVersion: locked.departure.version + 1 };
}

export async function updatePassenger(input: VersionedPassenger & Partial<PassengerDetails>) {
  const actor = await operationActor("bookings.write");
  if (!actor) return FORBIDDEN;
  return getDb().transaction((tx) => updatePassengerInTransaction(tx, actor, input));
}

export async function updatePassengerInTransaction(
  tx: OperationsTx, actor: string, input: VersionedPassenger & Partial<PassengerDetails>, expectedBookingId?: string, expectedDepartureId?: string,
) {
  const { passengerId, version } = input;
  const changes = parsePassenger(input);
  if (!validTarget(passengerId, version) || !changes) return VALIDATION;

  const locked = await lockPassenger(tx, passengerId, expectedBookingId, expectedDepartureId);
  if (!locked || locked.passenger.version !== version || locked.passenger.status !== "activo" || locked.booking.status !== "activa") return CONFLICT;
  const { documents, ...fields } = changes;
  const previousDocuments = await tx.select(documentColumns).from(passengerDocuments)
    .where(eq(passengerDocuments.passengerId, passengerId)).orderBy(passengerDocuments.type);
  if (documents !== undefined) {
    await tx.delete(passengerDocuments).where(eq(passengerDocuments.passengerId, passengerId));
    if (documents.length) await tx.insert(passengerDocuments).values(passengerDocumentValues(passengerId, documents, actor));
  }
  const [row] = await tx.update(passengers).set({ ...fields, ...versionedBy(actor, version) })
    .where(eq(passengers.id, passengerId)).returning(passengerColumns);
  const passenger = { ...row, documents: documents ?? previousDocuments };
  await recordAudit(tx, {
    entity: "passenger", entityId: passengerId, action: "cambio", actor,
    before: { ...locked.passenger, documents: previousDocuments }, after: passenger,
  });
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
      .where(eq(passengers.id, passengerId)).returning(passengerColumns);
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

  const rows = await getDb().select({ booking: bookings, passenger: passengerColumns, document: documentColumns }).from(bookings)
    .leftJoin(passengers, eq(passengers.bookingId, bookings.id))
    .leftJoin(passengerDocuments, eq(passengerDocuments.passengerId, passengers.id))
    .where(eq(bookings.departureId, departureId))
    .orderBy(bookings.createdAt, bookings.id, passengers.createdAt, passengers.id, passengerDocuments.type);
  const byBooking = new Map<string, Booking & { passengers: Passenger[] }>();
  for (const { booking, passenger, document } of rows) {
    let entry = byBooking.get(booking.id);
    if (!entry) {
      entry = { ...booking, passengers: [] };
      byBooking.set(booking.id, entry);
    }
    if (passenger) {
      const previous = entry.passengers.at(-1);
      const current = previous?.id === passenger.id ? previous : { ...passenger, documents: [] as PassengerDocument[] };
      if (current !== previous) entry.passengers.push(current);
      if (document) current.documents.push(document);
    }
  }
  return { bookings: [...byBooking.values()] };
}
