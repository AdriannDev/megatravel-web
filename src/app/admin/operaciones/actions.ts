"use server";

import { revalidatePath } from "next/cache";
import { ForbiddenError, requireRole } from "../../../lib/auth/dal";
import { redactDbErrors, type Role } from "../../../lib/auth/session";
import { PERMISSIONS } from "../../../lib/content/permissions";
import type { ContentError } from "../../../lib/content/programs";
import { listAlerts } from "../../../lib/operations/alert-list";
import { markAlertsRead } from "../../../lib/operations/alerts";

// Spec 019 B5. Errors are codes, never UI text; DB errors keep only operation + SQLSTATE (A-01).
const FORBIDDEN: ContentError = { error: "forbidden" };

/** Literal requireRole because guard.test.ts looks for it in action files; a role without the action gets null. */
const allowedUser = (roles: readonly Role[]) =>
  requireRole(...roles).then(({ userId }) => userId, (error: unknown) => {
    if (error instanceof ForbiddenError) return null;
    throw error;
  });

const succeeded = (result: object) => !("error" in result);

/** The unread notices the bell counts (same filter as unreadAlerts). */
async function unreadKeys(userId: string) {
  const alerts = await listAlerts(userId);
  return alerts.filter(({ level, read }) => !read && level !== "done" && level !== "outside").map(({ key }) => key);
}

/**
 * R8: marks the user's notices read; the bell, the menu counter and every Operations view refresh.
 * `keys` is the list of alert keys, or "all" for «Marcar como leídos» (every unread notice, not only the 5 shown).
 */
export async function markAlertsReadAction(keys: unknown) {
  const userId = await allowedUser(PERMISSIONS["operations.alerts.read"]);
  if (!userId) return FORBIDDEN;
  const result = await redactDbErrors("markAlertsRead", async () =>
    markAlertsRead(userId, keys === "all" ? await unreadKeys(userId) : keys as readonly string[]));
  // Validation of the keys stays in markAlertsRead. The bell lives in the CMS top bar too, so the whole /admin layout is revalidated.
  if (succeeded(result)) revalidatePath("/admin", "layout");
  return result;
}
