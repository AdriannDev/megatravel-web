import { getDb } from "../../db/client";
import { invalidatePublicCatalog } from "../content/cache";
import { VALIDATION, type ContentError } from "../content/programs";
import { CONFLICT, FORBIDDEN, lockOperation, operationActor, validTarget } from "./audit";
import { addPassengerInTransaction, createBookingInTransaction, updateBookingInTransaction, updatePassenger, updatePassengerInTransaction, type BookingCreation, type PassengerDetails } from "./bookings";
import { addDeadlineInTransaction, updateDeadlineInTransaction } from "./deadlines";
import { setOperationalState, setOperationalStateInTransaction, updateOperation, updateOperationInTransaction } from "./quota";

type OperationFields = Omit<Parameters<typeof updateOperation>[0], "departureId" | "version">;
type DeadlineFields = { label: string; dueOn: string };
type DeadlineEdit = DeadlineFields & (
  { deadlineId?: never; version?: never } | { deadlineId: string; version: number }
);

export type SaveOperationInput = OperationFields & {
  departureId: string;
  operationVersion: number;
  opState?: Parameters<typeof setOperationalState>[0]["opState"];
  reason?: string | null;
  deadlines?: readonly DeadlineEdit[];
};

type BookingFields = Omit<BookingCreation, "departureId" | "version" | "passengers">;
type PassengerEdit = (PassengerDetails & { passengerId?: never; version?: never }) | Parameters<typeof updatePassenger>[0];

export type SaveBookingInput = BookingFields & { departureId: string } & (
  | { departureVersion: number; bookingId?: never; bookingVersion?: never; passengers?: readonly PassengerDetails[] }
  | { bookingId: string; bookingVersion: number; departureVersion?: never; passengers?: readonly PassengerEdit[] }
);

type Result = { ok: true } | ContentError;

// Returning a domain error from a transaction callback would commit the preceding writes.
class SaveRejected extends Error {
  constructor(readonly result: ContentError) {
    super(result.error);
  }
}

function saved<T extends object>(result: T | ContentError): T {
  if ("error" in result) throw new SaveRejected(result);
  return result;
}

export async function saveOperation(input: SaveOperationInput): Promise<Result> {
  const actor = await operationActor("operations.write");
  if (!actor) return FORBIDDEN;
  const {
    departureId, operationVersion, opState, reason, deadlines = [],
    type, initialQuota, lastSeatsThreshold, internalPrice, airLeadDays, ptLeadDays, pt, ptQty,
  } = input;
  if (!validTarget(departureId, operationVersion) || !Array.isArray(deadlines)) return VALIDATION;
  const fields = { type, initialQuota, lastSeatsThreshold, internalPrice, airLeadDays, ptLeadDays, pt, ptQty };

  let publishChanged: boolean;
  try {
    publishChanged = await getDb().transaction(async (tx) => {
      const locked = await lockOperation(tx, departureId);
      if (!locked || locked.operation.version !== operationVersion) throw new SaveRejected(CONFLICT);
      const changesState = opState !== undefined && opState !== locked.operation.opState;
      if (changesState && !await operationActor("operations.state")) throw new SaveRejected(FORBIDDEN);

      let version = operationVersion;
      let changed = false;
      if (Object.values(fields).some((value) => value !== undefined)) {
        const updated = await updateOperationInTransaction(tx, actor, { departureId, version, ...fields });
        if ("error" in updated) throw new SaveRejected(updated);
        version = updated.operation.version;
        changed = updated.publishChanged;
      }
      if (changesState) {
        const updated = saved(await setOperationalStateInTransaction(tx, actor, { departureId, version, opState, reason }));
        version = updated.operation.version;
        changed ||= updated.publishChanged;
      }
      for (const deadline of deadlines as readonly DeadlineEdit[]) {
        if (!deadline || typeof deadline !== "object") throw new SaveRejected(VALIDATION);
        if (deadline.deadlineId === undefined) {
          const added = saved(await addDeadlineInTransaction(tx, actor, { ...deadline, departureId, version }));
          version = added.operationVersion;
        } else {
          saved(await updateDeadlineInTransaction(tx, actor, deadline, departureId));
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
  const { departureId, bookingId, bookingVersion, passengers = [] } = input;
  if (!Array.isArray(passengers) || passengers.length > 9999) return VALIDATION;
  if (bookingId !== undefined && !validTarget(departureId, bookingVersion)) return VALIDATION;

  let quotaChanged: boolean;
  try {
    quotaChanged = await getDb().transaction(async (tx) => {
      if (input.bookingId === undefined) {
        const created = saved(await createBookingInTransaction(tx, actor, { ...input, version: input.departureVersion }));
        return created.booking.kind === "separacion" || created.passengers.length > 0;
      }

      const updated = saved(await updateBookingInTransaction(tx, actor, { ...input, version: input.bookingVersion }, departureId));
      let version = updated.booking.version;
      let added = false;
      for (const passenger of passengers as readonly PassengerEdit[]) {
        if (!passenger || typeof passenger !== "object") throw new SaveRejected(VALIDATION);
        if (passenger.passengerId === undefined) {
          const result = saved(await addPassengerInTransaction(tx, actor, { ...passenger, bookingId: input.bookingId, version }));
          version = result.booking.version;
          added = true;
        } else {
          saved(await updatePassengerInTransaction(tx, actor, passenger, input.bookingId));
        }
      }
      return added;
    });
  } catch (error) {
    if (error instanceof SaveRejected) return error.result;
    throw error;
  }
  if (quotaChanged) invalidatePublicCatalog();
  return { ok: true };
}
