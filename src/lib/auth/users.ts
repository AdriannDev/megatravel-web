import { randomBytes } from "node:crypto";
import { and, eq, ne, sql } from "drizzle-orm";
import { getDb } from "../../db/client";
import { sessions, users } from "../../db/schema";
import { recordCmsAudit } from "../admin/audit";
import { PERMISSIONS } from "../content/permissions";
import { requireRole } from "./dal";
import { hashPassword } from "./password";
import { redactDbErrors, type Role } from "./session";

const adminUserColumns = {
  id: users.id,
  email: users.email,
  displayName: users.displayName,
  role: users.role,
  lastLoginAt: users.lastLoginAt,
  active: users.active,
  mustChangePassword: users.mustChangePassword,
  lockedUntil: users.lockedUntil,
};

export type AdminUser = Pick<typeof users.$inferSelect, keyof typeof adminUserColumns>;

export async function listAdminUsers(): Promise<AdminUser[]> {
  await requireRole(...PERMISSIONS["users.manage"]);
  return redactDbErrors("listAdminUsers", () => getDb().select(adminUserColumns).from(users).orderBy(users.email));
}

type CreateUser = { action: "alta"; email: string; displayName: string; role: Role };
type ResetUser = { action: "restablecimiento"; id: string };
type UpdateUser =
  | { action: "rol"; id: string; role: Role }
  | { action: "acceso"; id: string; active: boolean }
  | { action: "desbloqueo"; id: string };
type MutationError = { error: "forbidden" | "conflict" | "last_admin" };
type TemporaryCredential = { id: string; temporaryPassword: string };
type MutationSuccess = { ok: true };
const releasedLock = { failedAttempts: 0, lockedUntil: null };

export function mutateAdminUser(actor: string, input: CreateUser | ResetUser): Promise<TemporaryCredential | MutationError>;
export function mutateAdminUser(actor: string, input: UpdateUser): Promise<MutationSuccess | MutationError>;
export async function mutateAdminUser(
  actor: string,
  input: CreateUser | ResetUser | UpdateUser,
): Promise<TemporaryCredential | MutationSuccess | MutationError> {
  const issuesPassword = input.action === "alta" || input.action === "restablecimiento";
  const temporaryPassword = issuesPassword ? randomBytes(24).toString("base64url") : "";
  const passwordHash = issuesPassword ? await hashPassword(temporaryPassword) : "";

  return redactDbErrors("adminUser", () => getDb().transaction(async (tx) => {
    // Shared with admin:create and preview recovery. The lock protects the permanent-admin count.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('megatravel:admin:create'))`);
    const [administrator] = await tx.select({ id: users.id }).from(users).where(and(
      eq(users.id, actor), eq(users.role, "administrador"), eq(users.active, true), eq(users.mustChangePassword, false),
    ));
    if (!administrator) return { error: "forbidden" };

    if (input.action === "alta") {
      const { email, displayName, role } = input;
      const [created] = await tx.insert(users).values({ email, displayName, role, passwordHash, mustChangePassword: true })
        .onConflictDoNothing({ target: users.email }).returning({ id: users.id });
      if (!created) return { error: "conflict" };
      await recordCmsAudit(tx, { actor, action: "alta", entity: "user", entityId: created.id });
      return { id: created.id, temporaryPassword };
    }

    const { id } = input;
    const targetId = eq(users.id, id);
    const [target] = await tx.select({ role: users.role, active: users.active, mustChangePassword: users.mustChangePassword })
      .from(users).where(targetId).for("update");
    if (!target) return { error: "conflict" };
    if (input.action === "rol" && input.role === target.role) return { ok: true };
    if (input.action === "acceso" && input.active === target.active) return { ok: true };

    const removesPermanentAccess = input.action === "restablecimiento"
      || (input.action === "rol" && input.role !== "administrador")
      || (input.action === "acceso" && !input.active);
    if (removesPermanentAccess && target.role === "administrador" && target.active && !target.mustChangePassword) {
      const others = await tx.$count(users, and(
        ne(users.id, id), eq(users.role, "administrador"), eq(users.active, true), eq(users.mustChangePassword, false),
      ));
      if (others === 0) return { error: "last_admin" };
    }

    let values: Partial<typeof users.$inferInsert>;
    switch (input.action) {
      case "rol":
        values = { role: input.role };
        break;
      case "acceso":
        values = { active: input.active };
        break;
      case "restablecimiento":
        if (actor === id) return { error: "forbidden" };
        values = { ...releasedLock, passwordHash, mustChangePassword: true };
        break;
      case "desbloqueo":
        values = releasedLock;
        break;
    }
    await tx.update(users).set(values).where(targetId);
    if (removesPermanentAccess || input.action === "rol") {
      await tx.delete(sessions).where(eq(sessions.userId, id));
    }
    const action = input.action === "acceso" ? (input.active ? "reactivacion" : "desactivacion") : input.action;
    await recordCmsAudit(tx, { actor, action, entity: "user", entityId: id });
    return input.action === "restablecimiento" ? { id, temporaryPassword } : { ok: true };
  }));
}
