import { getDb } from "../../db/client";
import { invalidatePublicCatalog } from "../content/cache";
import { isId, isVersion, VALIDATION, type ContentError } from "../content/programs";
import { CONFLICT, FORBIDDEN, lockOperation, operationActor } from "./audit";
import type { BookingFieldErrors } from "./booking-validation";
import {
  addPassengerInTransaction, createBookingInTransaction, updateBookingInTransaction, updatePassenger,
  updatePassengerInTransaction, validateSavedBooking, type BookingCreation, type PassengerDetails,
} from "./bookings";
import { addDeadlineInTransaction, updateDeadlineInTransaction } from "./deadlines";
import { setOperationalState, setOperationalStateInTransaction, updateOperation, updateOperationInTransaction } from "./quota";

type OperationFields = Omit<Parameters<typeof updateOperation>[0], "departureId" | "version">;
type DeadlineFields = { label: string; dueOn: string };
type DeadlineEdit = (DeadlineFields & { deadlineId?: never; version?: never }) | Parameters<typeof updateDeadlineInTransaction>[2];

export type SaveOperationInput = OperationFields & {
  departureId: string;
  operationVersion?: number;
  opState?: Parameters<typeof setOperationalState>[0]["opState"];
  reason?: string | null;
  deadlines?: readonly DeadlineEdit[];
};

type BookingFields = Omit<BookingCreation, "departureId" | "passengers">;
type PassengerEdit = (PassengerDetails & { passengerId?: never; version?: never }) | Parameters<typeof updatePassenger>[0];

export type SaveBookingInput = { departureId: string } & (
  | (BookingFields & { bookingId?: never; bookingVersion?: never; passengers?: readonly PassengerDetails[] })
  | (Partial<Omit<BookingFields, "kind" | "heldSeats">> & { bookingId: string; bookingVersion?: number; passengers?: readonly PassengerEdit[] })
);

type ConflictTarget = { record: "departure" | "booking" | "passenger" | "deadline"; id: string };
export type OperationWriteError = ContentError & { message?: string; conflict?: ConflictTarget; fields?: BookingFieldErrors };
type Result = { ok: true } | OperationWriteError;

// Returning a domain error from a transaction callback would commit the preceding writes.
class SaveRejected extends Error {
  constructor(readonly result: OperationWriteError) {
    super(result.error);
  }
}

function saved<T extends object>(result: T | OperationWriteError, conflict?: ConflictTarget): Exclude<T, ContentError> {
  if ("error" in result) {
    throw new SaveRejected(result.error === "conflict" && conflict ? { ...result, conflict } : result);
  }
  return result as Exclude<T, ContentError>;
}

export async function saveOperation(input: SaveOperationInput): Promise<Result> {
  const actor = await operationActor("operations.write");
  if (!actor) return FORBIDDEN;
  const {
    departureId, operationVersion, opState, reason, deadlines = [],
    type, initialQuota, lastSeatsThreshold, internalPrice, airLeadDays, ptLeadDays, pt, ptQty,
  } = input;
  const fields = { type, initialQuota, lastSeatsThreshold, internalPrice, airLeadDays, ptLeadDays, pt, ptQty };
  const editsOperation = Object.values(fields).some((value) => value !== undefined);
  const checksVersion = editsOperation || opState !== undefined;
  if (!isId(departureId) || !Array.isArray(deadlines) || (checksVersion && !isVersion(operationVersion))) return VALIDATION;

  let publishChanged: boolean;
  try {
    publishChanged = await getDb().transaction(async (tx) => {
      const locked = await lockOperation(tx, departureId);
      const conflict = { record: "departure", id: departureId } as const;
      if (!locked || (checksVersion && locked.operation.version !== operationVersion)) {
        throw new SaveRejected({ ...CONFLICT, conflict });
      }
      const changesState = opState !== undefined && (opState !== locked.operation.opState ||
        (reason !== undefined && (reason?.trim() || null) !== locked.operation.stateReason));
      if (changesState && !await operationActor("operations.state")) throw new SaveRejected(FORBIDDEN);

      let version = locked.operation.version;
      let changed = false;
      if (editsOperation) {
        const updated = saved(await updateOperationInTransaction(tx, actor, { departureId, version, ...fields }), conflict);
        version = updated.operation.version;
        changed = updated.publishChanged;
      }
      if (changesState) {
        const updated = saved(await setOperationalStateInTransaction(tx, actor, { departureId, version, opState, reason }), conflict);
        changed ||= updated.publishChanged;
      }
      for (const deadline of deadlines as readonly DeadlineEdit[]) {
        if (!deadline || typeof deadline !== "object") throw new SaveRejected(VALIDATION);
        if (deadline.deadlineId === undefined) {
          saved(await addDeadlineInTransaction(tx, actor, { ...deadline, departureId }), conflict);
        } else {
          saved(await updateDeadlineInTransaction(tx, actor, deadline, departureId), { record: "deadline", id: deadline.deadlineId });
        }
      }
      return changed;
    });
  } catch (error) {
    if (error instanceof SaveRejected) return error.result;
    throw error;
  }
  if (publishChanged) invalidatePublicCatalog();
  return { ok: true };
}

export async function saveBooking(input: SaveBookingInput): Promise<Result> {
  const actor = await operationActor("bookings.write");
  if (!actor) return FORBIDDEN;
  const {
    departureId, bookingId, bookingVersion, passengers = [],
    agency, agencyId, advisor, advisorId, agencyCity, externalId, bookedOn, reservationStatus,
  } = input;
  if (!isId(departureId) || !Array.isArray(passengers) || passengers.length > 9999) return VALIDATION;
  const fields = { agency, agencyId, advisor, advisorId, agencyCity, externalId, bookedOn, reservationStatus };
  const editsBooking = Object.values(fields).some((value) => value !== undefined);
  if (bookingId !== undefined && (!isId(bookingId) || (editsBooking && !isVersion(bookingVersion)))) return VALIDATION;

  let quotaChanged: boolean;
  try {
    quotaChanged = await getDb().transaction(async (tx) => {
      if (input.bookingId === undefined) {
        const created = saved(await createBookingInTransaction(tx, actor, input), { record: "departure", id: departureId });
        return created.booking.kind === "separacion" || created.passengers.length > 0;
      }

      const conflict = { record: "booking", id: input.bookingId } as const;
      if (editsBooking && isVersion(bookingVersion)) {
        saved(await updateBookingInTransaction(tx, actor, { ...fields, bookingId: input.bookingId, version: bookingVersion }, departureId), conflict);
      }
      let added = false;
      for (const passenger of passengers as readonly PassengerEdit[]) {
        if (!passenger || typeof passenger !== "object") throw new SaveRejected(VALIDATION);
        if (passenger.passengerId === undefined) {
          saved(await addPassengerInTransaction(tx, actor, { ...passenger, bookingId: input.bookingId }, departureId), conflict);
          added = true;
        } else {
          saved(await updatePassengerInTransaction(tx, actor, passenger, input.bookingId, departureId), {
            record: "passenger", id: passenger.passengerId,
          });
        }
      }
      const invalid = await validateSavedBooking(tx, input.bookingId, departureId);
      if (invalid) saved(invalid, conflict);
      return added;
    });
  } catch (error) {
    if (error instanceof SaveRejected) return error.result;
    throw error;
  }
  if (quotaChanged) invalidatePublicCatalog();
  return { ok: true };
}
