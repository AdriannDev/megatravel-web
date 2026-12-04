"use server";

import { ForbiddenError, requireRole } from "../../../lib/auth/dal";
import { redactDbErrors } from "../../../lib/auth/session";
import * as batch from "../../../lib/content/batch";
import { isQuota } from "../../../lib/content/departures";
import { type Action, PERMISSIONS } from "../../../lib/content/permissions";
import { type ContentError, VALIDATION, isId, isVersion } from "../../../lib/content/programs";
import { assignPromotion, parseTargets } from "../../../lib/content/promotions";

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
  if (!parsed) return VALIDATION;
  return redactDbErrors("retireDepartures", () => batch.retireDepartures(parsed, reason, userId));
}

/** R8: `dates` "YYYY-MM-DD" (1+, distinct) and `data` with the createDeparture fields except `date`; `publish` also needs departures.state. */
export async function createDeparturesAction(programId: unknown, dates: unknown, data: unknown, publish: unknown) {
  const userId = await allowed("departures.write");
  if (!userId || (publish === true && !(await allowed("departures.state")))) return FORBIDDEN;
  if (!isId(programId) || typeof publish !== "boolean") return VALIDATION;
  return redactDbErrors("createDepartures", () => batch.createDepartures(programId, dates, data, publish, userId));
}

/** R3/R7/R19: versioned single-departure manual state change (`publicado` | `retirado`) with mandatory reason. */
export async function setDepartureStateAction(id: unknown, version: unknown, state: unknown, reason: unknown) {
  const userId = await allowed("departures.state");
  if (!userId) return FORBIDDEN;
  if (!isId(id) || !isVersion(version)) return VALIDATION;
  return redactDbErrors("setDepartureState", () => batch.setDepartureStateVersioned(id.toLowerCase(), version, state, reason, userId));
}

/** R3/R6/R19: sets (`promotionId` UUID) or clears (`null`) the promotion on 1+ departures; rejects Marketing. */
export async function assignPromotionAction(targets: unknown, promotionId: unknown) {
  const userId = await allowed("departures.write");
  if (!userId) return FORBIDDEN;
  const parsed = parseTargets(targets);
  if (!parsed || (promotionId !== null && !isId(promotionId))) return VALIDATION;
  const targetPromotion = promotionId === null ? null : promotionId.toLowerCase();
  return redactDbErrors("assignPromotion", () => assignPromotion(parsed, targetPromotion, userId));
}
