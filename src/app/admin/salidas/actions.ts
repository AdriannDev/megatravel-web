"use server";

import { ForbiddenError, requireRole } from "../../../lib/auth/dal";
import { redactDbErrors } from "../../../lib/auth/session";
import { invalidateOnSuccess } from "../../../lib/content/cache";
import type { Role } from "../../../lib/auth/session";
import * as batch from "../../../lib/content/batch";
import { parseMtpeCode } from "../../../lib/content/clone";
import * as remove from "../../../lib/content/delete";
import { type Action, PERMISSIONS, can } from "../../../lib/content/permissions";
import { type ContentError, VALIDATION, isId, isVersion } from "../../../lib/content/programs";
import { assignPromotion, parseTargets } from "../../../lib/content/promotions";

// Spec 009 §8 (R6–R8, R19): batch and quick add. Errors are codes, never UI text; DB errors keep only operation + SQLSTATE (A-01).
// `targets` is a non-empty array of { id, version } (the versions shown, ADR-005); every action is all or nothing.
const FORBIDDEN: ContentError = { error: "forbidden" };

// Same check as assertCan, literal requireRole because guard.test.ts looks for it in action files. Marketing gets null (R19).
const authorizedSession = (...roles: Role[]) =>
  requireRole(...roles).catch((error: unknown) => {
    if (error instanceof ForbiddenError) return null;
    throw error;
  });
const admitted = async (...roles: Role[]) => (await authorizedSession(...roles))?.userId ?? null;
const allowed = (action: Action) => admitted(...PERMISSIONS[action]);

/** Spec 016 R4: apply the same available quota with a reason, and optionally set «Últimas plazas». */
export async function updateQuotasAction(targets: unknown, quota: unknown, reason: unknown, lastSeats?: unknown) {
  const userId = await allowed("operations.movements");
  if (!userId) return FORBIDDEN;
  const parsed = parseTargets(targets);
  if (!parsed || (lastSeats !== undefined && typeof lastSeats !== "boolean")) return VALIDATION;
  return invalidateOnSuccess(redactDbErrors("updateQuotas", () => batch.updateQuotas(parsed, quota, reason, lastSeats, userId)));
}

/** R7: `reason` is the text logged in state_changes (the chosen option, or the free text of «Otro»); blank is validation. */
export async function retireDeparturesAction(targets: unknown, reason: unknown) {
  const userId = await allowed("departures.state");
  if (!userId) return FORBIDDEN;
  const parsed = parseTargets(targets);
  if (!parsed) return VALIDATION;
  return invalidateOnSuccess(redactDbErrors("retireDepartures", () => batch.retireDepartures(parsed, reason, userId)));
}

/** Spec 018 T3: batch «Publicar» from Salidas; same permission as a single state change. */
export async function publishDeparturesAction(targets: unknown) {
  const userId = await allowed("departures.state");
  if (!userId) return FORBIDDEN;
  const parsed = parseTargets(targets);
  if (!parsed) return VALIDATION;
  return invalidateOnSuccess(redactDbErrors("publishDepartures", () => batch.publishDepartures(parsed, userId)));
}

/**
 * R8/R21: `mtpeCode` `MTPE-10038`, `10038` or 10038 (parseMtpeCode); a malformed or unknown code is validation, nothing created.
 * `dates` accepts ISO dates or rows that override `data`. Publishing and assigning promotions each require their own permission.
 */
export async function createDeparturesAction(mtpeCode: unknown, dates: unknown, data: unknown, publish: unknown) {
  const session = await authorizedSession(...PERMISSIONS["departures.write"]);
  if (!session || (publish === true && !can("departures.state", session.role))) return FORBIDDEN;
  const code = parseMtpeCode(mtpeCode);
  if (!code || typeof publish !== "boolean") return VALIDATION;
  return invalidateOnSuccess(redactDbErrors("createDepartures", () =>
    batch.createDeparturesByCode(code, dates, data, publish, session.userId, can("promotions.assign", session.role))));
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

/** Sets (`promotionId` UUID) or clears (`null`) the promotion on 1+ departures (spec 014 R5). */
export async function assignPromotionAction(targets: unknown, promotionId: unknown) {
  const userId = await allowed("promotions.assign");
  if (!userId) return FORBIDDEN;
  const parsed = parseTargets(targets);
  if (!parsed || (promotionId !== null && !isId(promotionId))) return VALIDATION;
  const targetPromotion = promotionId === null ? null : promotionId.toLowerCase();
  return invalidateOnSuccess(redactDbErrors("assignPromotion", () => assignPromotion(parsed, targetPromotion, userId)));
}
