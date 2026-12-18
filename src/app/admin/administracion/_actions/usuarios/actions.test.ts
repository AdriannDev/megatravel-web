import { AsyncLocalStorage } from "node:async_hooks";
import { eq, sql } from "drizzle-orm";
import { beforeAll, beforeEach, expect, test, vi } from "vitest";
import { cmsAuditEvents, userRole, users } from "../../../../../db/schema";
import { registerTestSchema } from "../../../../../db/test-schema";
import { hashPassword, verifyPassword } from "../../../../../lib/auth/password";
import { createSession, SESSION_COOKIE, validateSessionToken, type Role } from "../../../../../lib/auth/session";
import { listAdminUsers } from "../../../../../lib/auth/users";
import {
  changeAdminUserRoleAction, createAdminUserAction, resetAdminUserPasswordAction,
  setAdminUserActiveAction, unlockAdminUserAction,
} from "./actions";

const { db } = registerTestSchema();
const cookie = vi.hoisted(() => ({ value: undefined as string | undefined }));
const requestToken = new AsyncLocalStorage<string>();
vi.mock("next/headers", () => ({
  cookies: async () => new Map([[SESSION_COOKIE, { value: requestToken.getStore() ?? cookie.value }]]),
}));

const account = { email: "equipo@example.test", displayName: "Equipo de viaje", role: "marketing" };
const success = { ok: true };
const lastAdmin = { error: "last_admin" };
let passwordHash: string;
let auditCount: number;

async function addUser(email: string, role: Role, mustChangePassword = false) {
  const [user] = await db.insert(users).values({ email, role, passwordHash, mustChangePassword }).returning();
  return user.id;
}

async function signIn(userId: string) {
  cookie.value = (await createSession(userId)).token;
}

beforeAll(async () => { passwordHash = await hashPassword("existing fixture password"); });
beforeEach(async () => {
  auditCount = await db.$count(cmsAuditEvents);
  await db.delete(users);
  await signIn(await addUser("admin@example.test", "administrador"));
});

test.each(userRole.enumValues)("creates a %s with a server-issued password and lists only safe fields", async (role) => {
  const result = await createAdminUserAction({ ...account, email: " Equipo@Example.Test ", role });
  expect(result).toMatchObject({ id: expect.any(String), temporaryPassword: expect.stringMatching(/^[\w-]{32}$/) });
  if ("error" in result) return;
  const { id, temporaryPassword } = result;
  const [stored] = await db.select().from(users).where(eq(users.id, id));
  expect(await verifyPassword(temporaryPassword, stored.passwordHash)).toBe(true);
  expect((await listAdminUsers()).find((row) => row.id === id)).toEqual({
    ...account, id, role, active: true, mustChangePassword: true, lockedUntil: null, lastLoginAt: null,
  });
  const [event] = await db.select().from(cmsAuditEvents).where(eq(cmsAuditEvents.entityId, id));
  expect(event).toMatchObject({ entity: "user", entityId: id, action: "alta" });
  expect(JSON.stringify(event).includes(temporaryPassword)).toBe(false);
  expect(JSON.stringify(event).includes(stored.passwordHash)).toBe(false);
});

test.each(["producto", "marketing", "ventas", "reservas"] as const)("%s cannot read or mutate accounts", async (role) => {
  const id = await addUser(`${role}@example.test`, role);
  await signIn(id);
  await expect(listAdminUsers()).rejects.toMatchObject({ code: "FORBIDDEN" });
  const denied = { error: "forbidden" };
  expect(await createAdminUserAction(account)).toEqual(denied);
  expect(await changeAdminUserRoleAction(id, "administrador")).toEqual(denied);
  expect(await setAdminUserActiveAction(id, false)).toEqual(denied);
  expect(await resetAdminUserPasswordAction(id)).toEqual(denied);
  expect(await unlockAdminUserAction(id)).toEqual(denied);
  expect(await db.$count(cmsAuditEvents)).toBe(auditCount);
});

test("invalid input and a normalized duplicate return safe errors", async () => {
  await addUser(account.email, "marketing");
  expect(await createAdminUserAction({ ...account, role: "owner" })).toEqual({ error: "validation" });
  expect(await createAdminUserAction({ ...account, email: " Equipo@Example.Test " })).toEqual({ error: "conflict" });
  expect(await setAdminUserActiveAction("invalid-id", false)).toEqual({ error: "validation" });
  expect(await unlockAdminUserAction("00000000-0000-4000-8000-000000000001")).toEqual({ error: "conflict" });
  expect(await db.$count(cmsAuditEvents)).toBe(auditCount);
});

test("role change, deactivation and reset revoke sessions while reactivation does not restore them", async () => {
  const id = await addUser(account.email, "marketing");
  const { token: roleToken } = await createSession(id);
  expect(await changeAdminUserRoleAction(id, "producto")).toEqual(success);
  expect(await validateSessionToken(roleToken)).toBeNull();

  const { token: activeToken } = await createSession(id);
  expect(await setAdminUserActiveAction(id, false)).toEqual(success);
  expect(await setAdminUserActiveAction(id, true)).toEqual(success);
  expect(await validateSessionToken(activeToken)).toBeNull();

  const { token: resetToken } = await createSession(id);
  await db.update(users).set({ failedAttempts: 5, lockedUntil: new Date("2099-01-01") }).where(eq(users.id, id));
  expect(await unlockAdminUserAction(id)).toEqual(success);
  const reset = await resetAdminUserPasswordAction(id);
  expect(reset).toMatchObject({ id, temporaryPassword: expect.any(String) });
  if ("error" in reset) return;
  expect(await validateSessionToken(resetToken)).toBeNull();
  const [stored] = await db.select().from(users).where(eq(users.id, id));
  expect(stored).toMatchObject({ active: true, role: "producto", mustChangePassword: true, failedAttempts: 0, lockedUntil: null });
  expect(await verifyPassword(reset.temporaryPassword, stored.passwordHash)).toBe(true);
  const events = await db.select({ action: cmsAuditEvents.action }).from(cmsAuditEvents).where(eq(cmsAuditEvents.entityId, id));
  expect(events.map((event) => event.action).sort())
    .toEqual(["rol", "desactivacion", "reactivacion", "desbloqueo", "restablecimiento"].sort());
});

test("serializes concurrent removals of the last permanent administrators", async () => {
  const second = await addUser("second@example.test", "administrador");
  await addUser("temporary@example.test", "administrador", true);
  const [primary] = await db.select({ id: users.id }).from(users).where(eq(users.email, "admin@example.test"));
  await db.update(users).set({ lockedUntil: new Date("2099-01-01") }).where(eq(users.id, second));
  const { token } = await createSession(second);
  const results = await Promise.all([
    requestToken.run(token, () => setAdminUserActiveAction(second, false)),
    changeAdminUserRoleAction(primary.id, "producto"),
  ]);
  expect(results).toContainEqual(success);
  expect(results).toContainEqual(lastAdmin);
  const permanent = (await db.select().from(users)).filter((user) => user.active && !user.mustChangePassword && user.role === "administrador");
  expect(permanent).toHaveLength(1);
  await signIn(permanent[0].id);
  expect(await resetAdminUserPasswordAction(permanent[0].id)).toEqual(lastAdmin);
  expect(await db.$count(cmsAuditEvents)).toBe(auditCount + 1);
});

test("an audit failure rolls back the reset, including revocation, and exposes only the SQLSTATE", async () => {
  const id = await addUser(account.email, "marketing");
  const { token } = await createSession(id);
  await db.execute(sql`alter table ${cmsAuditEvents} add constraint reject_reset check (action <> 'restablecimiento') not valid`);
  try {
    await expect(resetAdminUserPasswordAction(id)).rejects.toThrow(/^adminUser: database error 23514$/);
  } finally {
    await db.execute(sql`alter table ${cmsAuditEvents} drop constraint reject_reset`);
  }
  const [stored] = await db.select().from(users).where(eq(users.id, id));
  expect(stored.passwordHash === passwordHash).toBe(true);
  expect(stored.mustChangePassword).toBe(false);
  expect(await validateSessionToken(token)).toEqual({ userId: id, role: "marketing" });
});
