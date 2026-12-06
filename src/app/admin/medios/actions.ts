"use server";

import { ForbiddenError, requireRole } from "../../../lib/auth/dal";
import { type Role, redactDbErrors } from "../../../lib/auth/session";
import { invalidateOnSuccess } from "../../../lib/content/cache";
import { type Action, PERMISSIONS } from "../../../lib/content/permissions";
import { type ContentError, VALIDATION, isId } from "../../../lib/content/programs";
import * as assets from "../../../lib/media/assets";
import { saveProgramMedia } from "../../../lib/media/program-media";

// Spec 005 R3, R4 and R7: session and permission before any database or R2 call; errors are codes (spec 002 §9).
const FORBIDDEN: ContentError = { error: "forbidden" };

const can = (action: Action, role: Role) => (PERMISSIONS[action] as readonly Role[]).includes(role);

/** Session allowed to do `action`, or null; without a session requireRole redirects to login. */
const allowed = (action: Action) =>
  requireRole(...PERMISSIONS[action]).catch((error: unknown) => {
    if (error instanceof ForbiddenError) return null;
    throw error;
  });

/** media.write, plus banners.write when the target folder is `banners`. */
async function folderActor(raw: unknown) {
  const session = await allowed("media.write");
  const folder = typeof raw === "object" && raw !== null ? (raw as { folder?: unknown }).folder : undefined;
  return session && (folder !== "banners" || can("banners.write", session.role)) ? session.userId : null;
}
export async function requestVideoUploadAction(input: unknown) {
  const userId = await folderActor(input);
  if (!userId) return FORBIDDEN;
  return redactDbErrors("requestVideoUpload", () => assets.requestVideoUpload(input, userId));
}
export async function confirmVideoUploadAction(input: unknown) {
  const userId = await folderActor(input);
  if (!userId) return FORBIDDEN;
  return redactDbErrors("confirmVideoUpload", () => assets.confirmVideoUpload(input, userId));
}
export async function createExternalVideoAction(input: unknown) {
  const userId = await folderActor(input);
  if (!userId) return FORBIDDEN;
  return redactDbErrors("createExternalVideo", () => assets.createExternalVideo(input, userId));
}
export async function updateMediaAssetAction(input: unknown) {
  const session = await allowed("media.write");
  if (!session) return FORBIDDEN;
  return invalidateOnSuccess(redactDbErrors("updateMediaAsset", () => assets.updateMediaAsset(input, session.userId, can("banners.write", session.role))));
}
/** R4: `{ programId, version, items }`, validated by saveProgramMedia; a stale version is a conflict. */
export async function saveProgramMediaAction(input: unknown) {
  const session = await allowed("program_media.write");
  if (!session) return FORBIDDEN;
  const { programId, version, items } = (typeof input === "object" && input !== null ? input : {}) as Record<string, unknown>;
  if (!isId(programId) || typeof version !== "number" || !Array.isArray(items)) return VALIDATION;
  return invalidateOnSuccess(redactDbErrors("saveProgramMedia", () => saveProgramMedia(programId, version, items, session.userId)));
}
