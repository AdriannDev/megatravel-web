"use server";

import { ForbiddenError, requireRole } from "../../../lib/auth/dal";
import { redactDbErrors } from "../../../lib/auth/session";
import { invalidateOnSuccess } from "../../../lib/content/cache";
import { type ContentError, VALIDATION, isId } from "../../../lib/content/programs";
import * as promotions from "../../../lib/content/promotions";

// Errors are codes, never UI text (spec 002 §9); DB errors keep only operation + SQLSTATE (A-01). Spec 002 §8: marketing, producto and administrador (RF-25, RF-69).
const FORBIDDEN: ContentError = { error: "forbidden" };

const actor = () =>
  requireRole("marketing", "producto", "administrador").then((session) => session.userId, (error: unknown) => {
    if (error instanceof ForbiddenError) return null;
    throw error;
  });

/** `id` null creates; otherwise replaces label, color and date range. */
export async function upsertPromotion(id: unknown, data: unknown) {
  const userId = await actor();
  if (!userId) return FORBIDDEN;
  const input = promotions.parsePromotionInput(data);
  if ((id !== null && !isId(id)) || !input) return VALIDATION;
  return invalidateOnSuccess(redactDbErrors("upsertPromotion", () => promotions.upsertPromotion(id, input, userId)));
}

/** R14: 1 or more `{ id, version }` departures in one action, all or nothing; `promotionId` null removes the promotion. */
export async function assignPromotion(targets: unknown, promotionId: unknown) {
  const userId = await actor();
  if (!userId) return FORBIDDEN;
  const parsed = promotions.parseTargets(targets);
  if (!parsed || (promotionId !== null && !isId(promotionId))) return VALIDATION;
  return invalidateOnSuccess(redactDbErrors("assignPromotion", () => promotions.assignPromotion(parsed, promotionId, userId)));
}
