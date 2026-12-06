"use server";

import { ForbiddenError, requireRole } from "../../../lib/auth/dal";
import { redactDbErrors } from "../../../lib/auth/session";
import { invalidateOnSuccess } from "../../../lib/content/cache";
import type { Role } from "../../../lib/auth/session";
import * as batch from "../../../lib/content/batch";
import { parseMtpeCode } from "../../../lib/content/clone";
import * as remove from "../../../lib/content/delete";
import { isQuota } from "../../../lib/content/departures";
import { type Action, PERMISSIONS } from "../../../lib/content/permissions";
import { type ContentError, VALIDATION, isId, isVersion } from "../../../lib/content/programs";
import { assignPromotion, parseTargets } from "../../../lib/content/promotions";

// Spec 009 §8 (R6–R8, R19): batch and quick add. Errors are codes, never UI text; DB errors keep only operation + SQLSTATE (A-01).
// `targets` is a non-empty array of { id, version } (the versions shown, ADR-005); every action is all or nothing.
const FORBIDDEN: ContentError = { error: "forbidden" };

// Same check as assertCan, literal requireRole because guard.test.ts looks for it in action files. Marketing gets null (R19).
const admitted = (...roles: Role[]) =>
  requireRole(...roles).then((session) => session.userId, (error: unknown) => {
    if (error instanceof ForbiddenError) return null;
    throw error;
  });
const allowed = (action: Action) => admitted(...PERMISSIONS[action]);

/** R6: same quota (integer >= 0 or null) for all; `lastSeats` optional boolean sets «Últimas plazas» too. */
export async function updateQuotasAction(targets: unknown, quota: unknown, lastSeats?: unknown) {
  const userId = await allowed("quotas.write");
  if (!userId) return FORBIDDEN;
  const parsed = parseTargets(targets);
  if (!parsed || !isQuota(quota) || (lastSeats !== undefined && typeof lastSeats !== "boolean")) return VALIDATION;
  return invalidateOnSuccess(redactDbErrors("updateQuotas", () => batch.updateQuotas(parsed, quota, lastSeats, userId)));
}

/** R6 «Confirmar cupos». */
export async function reviewQuotasAction(targets: unknown) {
  const userId = await allowed("quotas.write");
  if (!userId) return FORBIDDEN;
  const parsed = parseTargets(targets);
  if (!parsed) return VALIDATION;
  return invalidateOnSuccess(redactDbErrors("reviewQuotas", () => batch.reviewQuotas(parsed, userId)));
}

/** R7: `reason` is the text logged in state_changes (the chosen option, or the free text of «Otro»); blank is validation. */
export async function retireDeparturesAction(targets: unknown, reason: unknown) {
  const userId = await allowed("departures.state");
  if (!userId) return FORBIDDEN;
  const parsed = parseTargets(targets);
  if (!parsed) return VALIDATION;
  return invalidateOnSuccess(redactDbErrors("retireDepartures", () => batch.retireDepartures(parsed, reason, userId)));
}

/**
 * R8/R21: `mtpeCode` `MTPE-10038`, `10038` or 10038 (parseMtpeCode); a malformed or unknown code is validation, nothing created.
 * `dates` "YYYY-MM-DD" (1+, distinct) and `data` with the createDeparture fields except `date`; `publish` also needs departures.state.
 */
export async function createDeparturesAction(mtpeCode: unknown, dates: unknown, data: unknown, publish: unknown) {
  const userId = await allowed("departures.write");
  if (!userId || (publish === true && !(await allowed("departures.state")))) return FORBIDDEN;
  const code = parseMtpeCode(mtpeCode);
  if (!code || typeof publish !== "boolean") return VALIDATION;
  return invalidateOnSuccess(redactDbErrors("createDepartures", () => batch.createDeparturesByCode(code, dates, data, publish, userId)));
}

/** R6 «Eliminar» step 1, only the Administrador (R13): aggregated cascade of deleting all `targets` plus the token for step 2. */
export async function previewDeleteDeparturesAction(targets: unknown) {
  const userId = await admitted("administrador");
  if (!userId) return FORBIDDEN;
  const parsed = parseTargets(targets);
  if (!parsed) return VALIDATION;
  return redactDbErrors("previewDeleteDepartures", () => remove.previewDeleteDepartures(parsed, userId));
}

/** R6 «Eliminar» step 2: `confirmation` is the `{ counts, token }` of step 1 for the same targets; all deleted or none (`conflict`). */
export async function deleteDeparturesAction(targets: unknown, confirmation: unknown) {
  const userId = await admitted("administrador");
  if (!userId) return FORBIDDEN;
  const parsed = parseTargets(targets);
  const confirmed = remove.parseConfirmation(confirmation);
  if (!parsed || !confirmed) return VALIDATION;
  return invalidateOnSuccess(redactDbErrors("deleteDepartures", () => remove.confirmDeleteDepartures(parsed, confirmed, userId)));
}

/** R3/R7/R19: versioned single-departure manual state change (`publicado` | `retirado`) with mandatory reason. */
export async function setDepartureStateAction(id: unknown, version: unknown, state: unknown, reason: unknown) {
  const userId = await allowed("departures.state");
  if (!userId) return FORBIDDEN;
  if (!isId(id) || !isVersion(version)) return VALIDATION;
  return invalidateOnSuccess(redactDbErrors("setDepartureState", () => batch.setDepartureStateVersioned(id.toLowerCase(), version, state, reason, userId)));
}

/** R3/R6/R19: sets (`promotionId` UUID) or clears (`null`) the promotion on 1+ departures; rejects Marketing. */
export async function assignPromotionAction(targets: unknown, promotionId: unknown) {
  const userId = await allowed("departures.write");
  if (!userId) return FORBIDDEN;
  const parsed = parseTargets(targets);
  if (!parsed || (promotionId !== null && !isId(promotionId))) return VALIDATION;
  const targetPromotion = promotionId === null ? null : promotionId.toLowerCase();
  return invalidateOnSuccess(redactDbErrors("assignPromotion", () => assignPromotion(parsed, targetPromotion, userId)));
}
