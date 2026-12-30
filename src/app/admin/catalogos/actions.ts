"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb } from "../../../db/client";
import { mediaAssets } from "../../../db/schema";
import { ForbiddenError, requireRole } from "../../../lib/auth/dal";
import { redactDbErrors } from "../../../lib/auth/session";
import { invalidateOnSuccess } from "../../../lib/content/cache";
import * as catalogs from "../../../lib/content/catalogs";
import { PERMISSIONS } from "../../../lib/content/permissions";
import { type ContentError, VALIDATION, isId } from "../../../lib/content/programs";
import { updateContentSettings } from "../../../lib/content/settings";
import { mergeBookingListItems, renameBookingListItem, type BookingListKind } from "../../../lib/operations/booking-lists";

// Errors are codes, never UI text (spec 002 §9). Spec 009 §6: catalogs need taxonomies.write (Marketing reads only, R19).
// Deleting a catalog entry is previewDelete/confirmDelete in programas/actions.ts (Administrador only).
const FORBIDDEN: ContentError = { error: "forbidden" };

// Same check as assertCan; the call stays literal here because guard.test.ts looks for requireRole in action files.
// upsertCatalogItem checks it again and takes the audited actor from that same session.
const allowed = () =>
  requireRole(...PERMISSIONS["taxonomies.write"]).then(() => true, (error: unknown) => {
    if (error instanceof ForbiddenError) return false;
    throw error;
  });

/** R16: `id` null creates an entry of `kind`; otherwise sets the given fields. Duplicate name or code → validation. */
export async function upsertCatalogItemAction(kind: unknown, id: unknown, data: unknown) {
  if (!(await allowed())) return FORBIDDEN;
  if (!catalogs.isCatalogKind(kind) || (id !== null && !isId(id))) return VALIDATION;
  if (kind === "airline" && data && typeof data === "object" && "logoAssetId" in data) {
    const { logoAssetId, ...fields } = data;
    if ("logoKey" in fields || (logoAssetId !== null && !isId(logoAssetId))) return VALIDATION;
    if (logoAssetId === null) data = { ...fields, logoKey: null };
    else {
      const [asset] = await redactDbErrors("airlineLogo", () => getDb().select({ key: mediaAssets.objectKey }).from(mediaAssets)
        .where(and(eq(mediaAssets.id, logoAssetId), eq(mediaAssets.folder, "aerolineas"), eq(mediaAssets.kind, "image"))));
      if (!asset?.key) return VALIDATION;
      data = { ...fields, logoKey: asset.key };
    }
  }
  const input = catalogs.parseCatalogInput(kind, data, id === null ? "create" : "update");
  if (!input) return VALIDATION;
  // The role may change between both checks; the second denial is still forbidden, not a redacted database error (R19).
  return invalidateOnSuccess(redactDbErrors("upsertCatalogItem", () =>
    catalogs.upsertCatalogItem(kind, id, input).catch((error: unknown) => {
      if (error instanceof ForbiddenError) return FORBIDDEN;
      throw error;
    }),
  ));
}

export async function updateContentSettingsAction(input: unknown) {
  try {
    await requireRole(...PERMISSIONS["settings.write"]);
  } catch (error) {
    if (error instanceof ForbiddenError) return FORBIDDEN;
    throw error;
  }
  const result = await invalidateOnSuccess(redactDbErrors("updateContentSettings", () => updateContentSettings(input)));
  return "error" in result ? result : { version: result.version };
}

export async function renameBookingListItemAction(kind: BookingListKind, id: string, name: string) {
  if (!(await allowed())) return FORBIDDEN;
  const result = await redactDbErrors("renameBookingListItem", () => renameBookingListItem(kind, id, name));
  if ("item" in result) refreshBookingLists();
  return result;
}

export async function mergeBookingListItemsAction(kind: BookingListKind, sourceId: string, targetId: string) {
  if (!(await allowed())) return FORBIDDEN;
  const result = await redactDbErrors("mergeBookingListItems", () => mergeBookingListItems(kind, sourceId, targetId));
  if ("item" in result) refreshBookingLists();
  return result;
}

function refreshBookingLists() {
  revalidatePath("/admin/catalogos", "layout");
  revalidatePath("/admin/operaciones", "layout");
}
