"use server";

import { ForbiddenError, requireRole } from "../../../lib/auth/dal";
import { redactDbErrors } from "../../../lib/auth/session";
import { invalidateOnSuccess } from "../../../lib/content/cache";
import { type Action, can, PERMISSIONS } from "../../../lib/content/permissions";
import { type ContentError, VALIDATION, isId, isVersion } from "../../../lib/content/programs";
import * as assets from "../../../lib/media/assets";
import { clearDownload, setDownloadLink, setProgramDownloadAuto } from "../../../lib/media/downloads";
import { LIBRARY_PAGE_SIZE, deleteMediaAsset, listLibrary, mediaUsage } from "../../../lib/media/library";
import { saveProgramMedia, saveProgramMediaSlot } from "../../../lib/media/program-media";
import { isMediaFolder } from "../../../lib/media/rules";

// Spec 005 R3, R4 and R7: session and permission before any database or R2 call; errors are codes (spec 002 §9).
const FORBIDDEN: ContentError = { error: "forbidden" };
const record = (raw: unknown) => typeof raw === "object" && raw !== null && !Array.isArray(raw) ? raw as Record<string, unknown> : null;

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

export async function listLibraryAction(input: unknown = {}) {
  if (!await allowed("media.read")) return FORBIDDEN;
  const opts = record(input);
  if (!opts) return VALIDATION;
  const { folder, search, page = 1, ...rest } = opts;
  if (Object.keys(rest).length
    || (folder !== undefined && (typeof folder !== "string" || !isMediaFolder(folder)))
    || (search !== undefined && (typeof search !== "string" || search.length > 200 || search.includes("\0")))
    || !isVersion(page) || (page - 1) * LIBRARY_PAGE_SIZE > 2_147_483_647) return VALIDATION;
  return redactDbErrors("listLibrary", () => listLibrary({ folder, search, page }));
}

export async function mediaUsageAction(assetId: unknown) {
  if (!await allowed("media.read")) return FORBIDDEN;
  if (!isId(assetId)) return VALIDATION;
  return redactDbErrors("mediaUsage", () => mediaUsage(assetId));
}

export async function deleteMediaAssetAction(assetId: unknown) {
  const session = await allowed("media.delete");
  if (!session) return FORBIDDEN;
  if (!isId(assetId)) return VALIDATION;
  return invalidateOnSuccess(redactDbErrors("deleteMediaAsset", () => deleteMediaAsset(assetId, session)));
}

export async function saveProgramMediaSlotAction(input: unknown) {
  const session = await allowed("program_media.write");
  if (!session) return FORBIDDEN;
  const { programId, version, slot, items } = record(input) ?? {};
  if (!isId(programId) || !isVersion(version)) return VALIDATION;
  return invalidateOnSuccess(redactDbErrors("saveProgramMediaSlot", () => saveProgramMediaSlot(programId, version, slot, items, session.userId)));
}

export async function setDownloadLinkAction(input: unknown) {
  const session = await allowed("program_media.write");
  if (!session) return FORBIDDEN;
  const { programId, version, kind, url, mode } = record(input) ?? {};
  return invalidateOnSuccess(redactDbErrors("setDownloadLink", () => setDownloadLink({ programId, version, kind, url, mode }, session.userId)));
}

export async function clearDownloadAction(input: unknown) {
  const session = await allowed("program_media.write");
  if (!session) return FORBIDDEN;
  const { programId, version, kind } = record(input) ?? {};
  return invalidateOnSuccess(redactDbErrors("clearDownload", () => clearDownload({ programId, version, kind }, session.userId)));
}

export async function setProgramDownloadAutoAction(programId: unknown, version: unknown, kind: unknown) {
  const session = await allowed("program_media.write");
  if (!session) return FORBIDDEN;
  return invalidateOnSuccess(redactDbErrors("setProgramDownloadAuto", () => setProgramDownloadAuto({ programId, version, kind }, session.userId)));
}
