"use server";

import { userRole } from "../../../../../db/schema";
import { ForbiddenError, requireRole } from "../../../../../lib/auth/dal";
import { mutateAdminUser } from "../../../../../lib/auth/users";
import { PERMISSIONS } from "../../../../../lib/content/permissions";
import { isId } from "../../../../../lib/content/programs";

const EMAIL = /^(?=.{1,254}$)[^\s@\p{Cc}]+@[^\s@\p{Cc}]+\.[^\s@\p{Cc}]+$/u;
const forbidden = { error: "forbidden" } as const;
const validation = { error: "validation" } as const;

async function authorizeUserManagement() {
  try {
    return await requireRole(...PERMISSIONS["users.manage"]);
  } catch (error) {
    if (error instanceof ForbiddenError) return null;
    throw error;
  }
}

export async function createAdminUserAction(input: unknown) {
  const actor = await authorizeUserManagement();
  if (!actor) return forbidden;
  if (typeof input !== "object" || input === null) return validation;
  const data = input as { displayName?: unknown; email?: unknown; role?: unknown };
  const displayName = typeof data.displayName === "string" ? data.displayName.trim() : "";
  const email = typeof data.email === "string" ? data.email.trim().toLowerCase() : "";
  const role = userRole.enumValues.find((value) => value === data.role);
  if (!role || !EMAIL.test(email) || !displayName || /\p{Cc}/u.test(displayName)) return validation;
  return mutateAdminUser(actor.userId, { action: "alta", email, displayName, role });
}

export async function changeAdminUserRoleAction(id: unknown, newRole: unknown) {
  const actor = await authorizeUserManagement();
  if (!actor) return forbidden;
  const role = userRole.enumValues.find((value) => value === newRole);
  if (!isId(id) || !role) return validation;
  return mutateAdminUser(actor.userId, { action: "rol", id, role });
}

export async function setAdminUserActiveAction(id: unknown, active: unknown) {
  const actor = await authorizeUserManagement();
  if (!actor) return forbidden;
  if (!isId(id) || typeof active !== "boolean") return validation;
  return mutateAdminUser(actor.userId, { action: "acceso", id, active });
}

export async function resetAdminUserPasswordAction(id: unknown) {
  const actor = await authorizeUserManagement();
  if (!actor) return forbidden;
  if (!isId(id)) return validation;
  return mutateAdminUser(actor.userId, { action: "restablecimiento", id });
}

export async function unlockAdminUserAction(id: unknown) {
  const actor = await authorizeUserManagement();
  if (!actor) return forbidden;
  if (!isId(id)) return validation;
  return mutateAdminUser(actor.userId, { action: "desbloqueo", id });
}

export async function deleteAdminUserAction(id: unknown) {
  const actor = await authorizeUserManagement();
  if (!actor) return forbidden;
  if (!isId(id)) return validation;
  return mutateAdminUser(actor.userId, { action: "baja", id });
}
