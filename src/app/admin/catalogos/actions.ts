"use server";

import { ForbiddenError, requireRole } from "../../../lib/auth/dal";
import { redactDbErrors } from "../../../lib/auth/session";
import { invalidateOnSuccess } from "../../../lib/content/cache";
import * as catalogs from "../../../lib/content/catalogs";
import { PERMISSIONS } from "../../../lib/content/permissions";
import { type ContentError, VALIDATION, isId } from "../../../lib/content/programs";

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
