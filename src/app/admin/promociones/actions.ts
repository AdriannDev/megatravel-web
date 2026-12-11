"use server";

import { ForbiddenError, requireRole } from "../../../lib/auth/dal";
import { redactDbErrors } from "../../../lib/auth/session";
import { invalidateOnSuccess } from "../../../lib/content/cache";
import { PERMISSIONS } from "../../../lib/content/permissions";
import { type ContentError, VALIDATION, isId, isVersion } from "../../../lib/content/programs";
import * as promotions from "../../../lib/content/promotions";

// Errors are codes, never UI text (spec 002 §9); DB errors keep only operation + SQLSTATE (A-01).
// Spec 013 R2 (002 R8): Marketing and Administrador create and edit promotions (RF-25, RF-69).
const FORBIDDEN: ContentError = { error: "forbidden" };

const userIdOrNull = (session: Promise<{ userId: string }>) =>
  session.then((granted) => granted.userId, (error: unknown) => {
    if (error instanceof ForbiddenError) return null;
    throw error;
  });

/** `id` null creates (no `version`); otherwise replaces label, color, range and style if `version` is current (ADR-005). */
export async function upsertPromotion(id: unknown, data: unknown, version?: unknown) {
  const userId = await userIdOrNull(requireRole(...PERMISSIONS["promotions.write"]));
  if (!userId) return FORBIDDEN;
  const input = promotions.parsePromotionInput(data);
  if (!input) return VALIDATION;
  if (id === null) {
    if (version !== undefined) return VALIDATION;
    return invalidateOnSuccess(redactDbErrors("upsertPromotion", () => promotions.upsertPromotion(null, input, null, userId)));
  }
  if (!isId(id) || !isVersion(version)) return VALIDATION;
  return invalidateOnSuccess(redactDbErrors("upsertPromotion", () => promotions.upsertPromotion(id, input, version, userId)));
}
