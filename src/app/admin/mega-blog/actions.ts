"use server";

import { ForbiddenError, requireRole } from "../../../lib/auth/dal";
import { redactDbErrors } from "../../../lib/auth/session";
import { invalidatePublicCatalog } from "../../../lib/content/cache";
import { PERMISSIONS } from "../../../lib/content/permissions";
import { syncMegaBlog } from "../../../lib/media/blog";

/**
 * R6/R7 «Actualizar ahora»: session and `blog.sync` first, then the sync (60 s rate limit, no 120 h guard).
 * Only an `ok` run replaced `blog_posts`, so only then is the public tag expired (005 §11.3, R12).
 */
export async function syncMegaBlogAction() {
  const session = await requireRole(...PERMISSIONS["blog.sync"]).catch((error: unknown) => {
    if (error instanceof ForbiddenError) return null;
    throw error;
  });
  if (!session) return { error: "forbidden" as const };
  const result = await redactDbErrors("syncMegaBlog", () => syncMegaBlog({ source: "manual", actor: session.userId, force: true }));
  if (result.status === "ok") {
    invalidatePublicCatalog();
    return { status: "ok" as const, itemsCount: result.itemsCount, syncedAt: result.syncedAt.toISOString() };
  }
  return { error: result.status === "rate_limited" ? ("rate_limited" as const) : ("sync_failed" as const) };
}
