"use server";

import { revalidatePath } from "next/cache";
import { ForbiddenError, requireRole } from "../../../../../../lib/auth/dal";
import { redactDbErrors } from "../../../../../../lib/auth/session";
import { PERMISSIONS } from "../../../../../../lib/content/permissions";
import { VALIDATION, type ContentError } from "../../../../../../lib/content/programs";
import { createBookingListItem, searchBookingList, type BookingListKind } from "../../../../../../lib/operations/booking-lists";
import { cancelBooking, cancelPassenger, completeSeparation, updateSeparation } from "../../../../../../lib/operations/bookings";
import { saveBooking, type OperationWriteError, type SaveBookingInput } from "../../../../../../lib/operations/composite";
import { closeAirDeadline, closeDeadline } from "../../../../../../lib/operations/deadlines";
import { addNote } from "../../../../../../lib/operations/notes";
import { addMovement } from "../../../../../../lib/operations/quota";

// Spec 019 B5/B6 for the departure detail. DB errors keep only operation + SQLSTATE (A-01).
type Result = { ok: true } | OperationWriteError;
const FORBIDDEN: ContentError = { error: "forbidden" };
const isObject = (input: unknown): input is object => typeof input === "object" && input !== null;
const blankField = (input: unknown, key: string) =>
  !isObject(input) || !(key in input) || typeof (input as Record<string, unknown>)[key] !== "string" ||
  ((input as Record<string, string>)[key]).trim() === "";
const blank = (input: unknown) => blankField(input, "reason");

/** Literal requireRole because guard.test.ts looks for it in action files; Marketing never reaches bookings (R2). */
const bookingsWriter = () => requireRole(...PERMISSIONS["bookings.write"]).then(() => true, forbidden);
/** Quota movements are Producto's, Reservas' and Administrador's (`operations.movements`). */
const movementsWriter = () => requireRole(...PERMISSIONS["operations.movements"]).then(() => true, forbidden);
function forbidden(error: unknown) {
  if (error instanceof ForbiddenError) return false;
  throw error;
}

/** On success every Operations view, the bell and the menu counter refresh (R6); the result never carries passenger data. */
async function run(operation: string, write: () => Promise<object>): Promise<Result> {
  const result = await redactDbErrors(operation, write);
  if ("error" in result) return result as OperationWriteError;
  revalidatePath("/admin/operaciones", "layout");
  return { ok: true };
}

/** Save the booking and its passengers in one transaction. */
export async function saveBookingAction(input: SaveBookingInput): Promise<Result> {
  if (!await bookingsWriter()) return FORBIDDEN;
  if (!isObject(input)) return VALIDATION;
  return run("saveBooking", () => saveBooking(input));
}

export async function updateSeparationAction(input: Parameters<typeof updateSeparation>[0]): Promise<Result> {
  if (!await bookingsWriter()) return FORBIDDEN;
  if (!isObject(input)) return VALIDATION;
  return run("updateSeparation", () => updateSeparation(input));
}

export async function completeSeparationAction(input: Parameters<typeof completeSeparation>[0]): Promise<Result> {
  if (!await bookingsWriter()) return FORBIDDEN;
  if (!isObject(input)) return VALIDATION;
  return run("completeSeparation", () => completeSeparation(input));
}

export async function searchBookingListAction(kind: BookingListKind, query: string) {
  if (!await bookingsWriter()) return FORBIDDEN;
  return redactDbErrors("searchBookingList", () => searchBookingList(kind, query));
}

export async function createBookingListItemAction(kind: BookingListKind, name: string) {
  if (!await bookingsWriter()) return FORBIDDEN;
  return redactDbErrors("createBookingListItem", () => createBookingListItem(kind, name));
}

/** R5: cancels (never deletes) a booking with its reason; its passengers stop counting. */
export async function cancelBookingAction(input: { bookingId: string; version: number; reason: string }): Promise<Result> {
  if (!await bookingsWriter()) return FORBIDDEN;
  if (blank(input)) return VALIDATION;
  return run("cancelBooking", () => cancelBooking(input));
}

/** R5: cancels (never deletes) one passenger with its reason. */
export async function cancelPassengerAction(input: { passengerId: string; version: number; reason: string }): Promise<Result> {
  if (!await bookingsWriter()) return FORBIDDEN;
  if (blank(input)) return VALIDATION;
  return run("cancelPassenger", () => cancelPassenger(input));
}


/** «Guardar nota» (bookings.write). */
export async function addNoteAction(input: { departureId: string; body: string }): Promise<Result> {
  if (!await bookingsWriter()) return FORBIDDEN;
  if (blankField(input, "body")) return VALIDATION;
  const { departureId, body } = input;
  return run("addNote", () => addNote({ departureId, body }));
}

/** «Registrar movimiento» (operations.movements); the reason is required. */
export async function addMovementAction(input: {
  departureId: string; kind: "ampliacion" | "devuelto" | "no_devuelto"; delta: number; reason: string;
}): Promise<Result> {
  if (!await movementsWriter()) return FORBIDDEN;
  if (blank(input)) return VALIDATION;
  const { departureId, kind, delta, reason } = input;
  return run("addMovement", () => addMovement({ departureId, kind, delta, reason }));
}

/**
 * «Registrar acción» on a deadline (bookings.write): a stored one by `deadlineId` and its own version, or the computed T/L aéreo
 * by `departureId`, `departure_operations.version` and its `dueOn`. The resolution is required.
 */
export async function closeDeadlineAction(input: { deadlineId: string; version: number; resolution: string } |
  { departureId: string; version: number; dueOn: string; resolution: string }): Promise<Result> {
  if (!await bookingsWriter()) return FORBIDDEN;
  if (blankField(input, "resolution")) return VALIDATION;
  return "deadlineId" in input
    ? run("closeDeadline", () => closeDeadline(input))
    : run("closeAirDeadline", () => closeAirDeadline(input));
}
