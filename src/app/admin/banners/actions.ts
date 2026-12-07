"use server";

import { ForbiddenError, requireRole } from "../../../lib/auth/dal";
import { redactDbErrors } from "../../../lib/auth/session";
import { invalidateOnSuccess } from "../../../lib/content/cache";
import { PERMISSIONS } from "../../../lib/content/permissions";
import { type ContentError, VALIDATION, isId, isVersion } from "../../../lib/content/programs";
import * as banners from "../../../lib/media/banners";

// Spec 005 R5/R7 and 013 R2: Marketing and Administrador; the session and role are checked before any database access.
// Only the Administrador deletes, through previewDelete/confirmDelete in programas/actions.ts (002 R8).
const FORBIDDEN: ContentError = { error: "forbidden" };

const actor = (action: "banners.write" | "banners.state") =>
  requireRole(...PERMISSIONS[action]).then((session) => session.userId, (error: unknown) => {
    if (error instanceof ForbiddenError) return null;
    throw error;
  });

const write = <T>(operation: string, run: () => Promise<T>) => invalidateOnSuccess(redactDbErrors(operation, run));

/** The BannerInput fields (013 api.md §5, slides of a carrusel included, saved atomically); born in `borrador`. */
export async function createBannerAction(data: unknown) {
  const userId = await actor("banners.write");
  if (!userId) return FORBIDDEN;
  const input = banners.parseBannerInput(data);
  if (!input) return VALIDATION;
  return write("createBanner", () => banners.createBanner(input, userId));
}

/** `{ id, version, ...every create field }`: replaces the editable fields. */
export async function updateBannerAction(data: unknown) {
  const userId = await actor("banners.write");
  if (!userId) return FORBIDDEN;
  const { id, version, ...fields } = banners.asRecord(data);
  const input = banners.parseBannerInput(fields);
  if (!isId(id) || !isVersion(version) || !input) return VALIDATION;
  return write("updateBanner", () => banners.updateBanner(id, version, input, userId));
}

/** `{ id, version, state }`. */
export async function setBannerStateAction(data: unknown) {
  const userId = await actor("banners.state");
  if (!userId) return FORBIDDEN;
  const { id, version, state } = banners.asRecord(data);
  if (!isId(id) || !isVersion(version) || !banners.isBannerState(state)) return VALIDATION;
  return write("setBannerState", () => banners.setBannerState(id, version, state, userId));
}

/** `{ slot, items: [{ id, version, position }] }`, all or nothing. */
export async function reorderBannersAction(data: unknown) {
  const userId = await actor("banners.write");
  if (!userId) return FORBIDDEN;
  const { slot, items } = banners.asRecord(data);
  const parsed = banners.parseReorderItems(items);
  if (!banners.isBannerSlot(slot) || !parsed) return VALIDATION;
  return write("reorderBanners", () => banners.reorderBanners(slot, parsed, userId));
}
