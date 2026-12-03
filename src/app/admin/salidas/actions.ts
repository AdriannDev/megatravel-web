"use server";

import { ForbiddenError, requireRole } from "../../../lib/auth/dal";
import { redactDbErrors } from "../../../lib/auth/session";
import * as batch from "../../../lib/content/batch";
import { isQuota } from "../../../lib/content/departures";
import { type Action, PERMISSIONS } from "../../../lib/content/permissions";
import { type ContentError, VALIDATION, isId } from "../../../lib/content/programs";
import { parseTargets } from "../../../lib/content/promotions";

// Spec 009 §8 (R6–R8, R19): batch and quick add. Errors are codes, never UI text; DB errors keep only operation + SQLSTATE (A-01).
// `targets` is a non-empty array of { id, version } (the versions shown, ADR-005); every action is all or nothing.
const FORBIDDEN: ContentError = { error: "forbidden" };

// Same check as assertCan, literal requireRole because guard.test.ts looks for it in action files. Marketing gets null (R19).
const allowed = (action: Action) =>
  requireRole(...PERMISSIONS[action]).then((session) => session.userId, (error: unknown) => {
    if (error instanceof ForbiddenError) return null;
    throw error;
  });

/** R6: same quota (integer >= 0 or null) for all; `lastSeats` optional boolean sets «Últimas plazas» too. */
export async function updateQuotasAction(targets: unknown, quota: unknown, lastSeats?: unknown) {
  const userId = await allowed("quotas.write");
  if (!userId) return FORBIDDEN;
  const parsed = parseTargets(targets);
  if (!parsed || !isQuota(quota) || (lastSeats !== undefined && typeof lastSeats !== "boolean")) return VALIDATION;
  return redactDbErrors("updateQuotas", () => batch.updateQuotas(parsed, quota, lastSeats, userId));
}

/** R6 «Confirmar cupos». */
export async function reviewQuotasAction(targets: unknown) {
  const userId = await allowed("quotas.write");
  if (!userId) return FORBIDDEN;
  const parsed = parseTargets(targets);
  if (!parsed) return VALIDATION;
  return redactDbErrors("reviewQuotas", () => batch.reviewQuotas(parsed, userId));
}

/** R7: `reason` is the text logged in state_changes (the chosen option, or the free text of «Otro»); blank is validation. */
export async function retireDeparturesAction(targets: unknown, reason: unknown) {
  const userId = await allowed("departures.state");
  if (!userId) return FORBIDDEN;
  const parsed = parseTargets(targets);
  const why = typeof reason === "string" ? reason.trim() : "";
  if (!parsed || !why) return VALIDATION;
  return redactDbErrors("retireDepartures", () => batch.retireDepartures(parsed, why, userId));
}

/** R8: `dates` "YYYY-MM-DD" (1+, distinct) and `data` with the createDeparture fields except `date`; `publish` also needs departures.state. */
export async function createDeparturesAction(programId: unknown, dates: unknown, data: unknown, publish: unknown) {
  const userId = await allowed("departures.write");
  if (!userId || (publish === true && !(await allowed("departures.state")))) return FORBIDDEN;
  const inputs = batch.parseQuickDepartures(dates, data);
  if (!isId(programId) || !inputs || typeof publish !== "boolean") return VALIDATION;
  return redactDbErrors("createDepartures", () => batch.createDepartures(programId, inputs, publish, userId));
}
