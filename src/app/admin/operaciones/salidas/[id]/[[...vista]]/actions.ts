"use server";

import { revalidatePath } from "next/cache";
import { ForbiddenError, requireRole } from "../../../../../../lib/auth/dal";
import { redactDbErrors } from "../../../../../../lib/auth/session";
import { PERMISSIONS } from "../../../../../../lib/content/permissions";
import { VALIDATION, type ContentError } from "../../../../../../lib/content/programs";
import { cancelBooking, cancelPassenger } from "../../../../../../lib/operations/bookings";
import { saveBooking, type SaveBookingInput } from "../../../../../../lib/operations/composite";

// Spec 019 B5/B6 for the departure detail. Errors are codes, never UI text; DB errors keep only operation + SQLSTATE (A-01).
type Result = { ok: true } | ContentError;
const FORBIDDEN: ContentError = { error: "forbidden" };
const isObject = (input: unknown): input is object => typeof input === "object" && input !== null;
const blank = (input: unknown) => !isObject(input) || !("reason" in input) || typeof input.reason !== "string" || input.reason.trim() === "";

/** Literal requireRole because guard.test.ts looks for it in action files; Marketing never reaches bookings (R2). */
const bookingsWriter = () => requireRole(...PERMISSIONS["bookings.write"]).then(() => true, (error: unknown) => {
  if (error instanceof ForbiddenError) return false;
  throw error;
});

/** On success every Operations view, the bell and the menu counter refresh (R6); the result never carries passenger data. */
async function run(operation: string, write: () => Promise<object>): Promise<Result> {
  const result = await redactDbErrors(operation, write);
  if ("error" in result) return result as ContentError;
  revalidatePath("/admin/operaciones", "layout");
  return { ok: true };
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

