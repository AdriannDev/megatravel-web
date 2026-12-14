"use server";

import { revalidatePath } from "next/cache";
import { ForbiddenError, requireRole } from "../../../../../../lib/auth/dal";
import { redactDbErrors } from "../../../../../../lib/auth/session";
import { PERMISSIONS } from "../../../../../../lib/content/permissions";
import { VALIDATION, type ContentError } from "../../../../../../lib/content/programs";
import { uploadAttachment } from "../../../../../../lib/operations/attachments";
import { cancelBooking, cancelPassenger } from "../../../../../../lib/operations/bookings";
import { saveBooking, type SaveBookingInput } from "../../../../../../lib/operations/composite";
import { closeAirDeadline, closeDeadline } from "../../../../../../lib/operations/deadlines";
import { addNote } from "../../../../../../lib/operations/notes";
import { addMovement } from "../../../../../../lib/operations/quota";

// Spec 019 B5/B6 for the departure detail. Errors are codes, never UI text; DB errors keep only operation + SQLSTATE (A-01).
type Result = { ok: true } | ContentError;
/** Notes and images bump `departure_operations.version`: the next write of the same view chains on `operationVersion`. */
type VersionedResult = { ok: true; operationVersion: number } | ContentError;
const FORBIDDEN: ContentError = { error: "forbidden" };
const isObject = (input: unknown): input is object => typeof input === "object" && input !== null;
const blankField = (input: unknown, key: string) =>
  !isObject(input) || !(key in input) || typeof (input as Record<string, unknown>)[key] !== "string" ||
  ((input as Record<string, string>)[key]).trim() === "";
const blank = (input: unknown) => blankField(input, "reason");
/** D7: JPG, PNG or WebP up to 5 MB; 016 `uploadAttachment` sniffs the bytes again and stores a private JPEG (ADR-008). */
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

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
  if ("error" in result) return result as ContentError;
  revalidatePath("/admin/operaciones", "layout");
  return { ok: true };
}

/** `run` for writes on `departure_operations.version` (ADR-005): only the new version goes back to the client. */
async function runVersioned(operation: string, write: () => Promise<{ operationVersion: number } | ContentError>): Promise<VersionedResult> {
  const result = await redactDbErrors(operation, write);
  if ("error" in result) return result;
  revalidatePath("/admin/operaciones", "layout");
  return { ok: true, operationVersion: result.operationVersion };
}

/** D9: a booking with its new or edited passengers in one transaction, against `departureVersion` (new) or `bookingVersion` (R4). */
export async function saveBookingAction(input: SaveBookingInput): Promise<Result> {
  if (!await bookingsWriter()) return FORBIDDEN;
  if (!isObject(input)) return VALIDATION;
  return run("saveBooking", () => saveBooking(input));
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


/** «Guardar nota» (bookings.write) against `departure_operations.version`. */
export async function addNoteAction(input: { departureId: string; version: number; body: string }): Promise<VersionedResult> {
  if (!await bookingsWriter()) return FORBIDDEN;
  if (blankField(input, "body")) return VALIDATION;
  return runVersioned("addNote", () => addNote(input));
}

/** «Subir imágenes»: one image per call (`departureId`, `version`, `file`), chained on the returned `operationVersion` (R7). */
export async function uploadAttachmentAction(form: FormData): Promise<VersionedResult> {
  if (!await bookingsWriter()) return FORBIDDEN;
  if (!(form instanceof FormData)) return VALIDATION;
  const [departureId, version, file] = [form.get("departureId"), Number(form.get("version")), form.get("file")];
  if (typeof departureId !== "string" || !Number.isSafeInteger(version) || !(file instanceof File) ||
      !IMAGE_TYPES.includes(file.type) || file.size > MAX_IMAGE_BYTES) return VALIDATION;
  return runVersioned("uploadAttachment", () => uploadAttachment({ departureId, version, file }));
}

/** «Registrar movimiento» (operations.movements) against `departures.version`; the reason is required (R5). */
export async function addMovementAction(input: {
  departureId: string; version: number; kind: "ampliacion" | "devuelto" | "no_devuelto"; delta: number; reason: string;
}): Promise<Result> {
  if (!await movementsWriter()) return FORBIDDEN;
  if (blank(input)) return VALIDATION;
  const { departureId, version, kind, delta, reason } = input;
  return run("addMovement", () => addMovement({ departureId, version, kind, delta, reason }));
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
