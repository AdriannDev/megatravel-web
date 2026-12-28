import { AsyncLocalStorage } from "node:async_hooks";
import { eq, sql } from "drizzle-orm";
import { beforeAll, beforeEach, expect, test, vi } from "vitest";
import {
  alertReads, bookings, cmsAuditEvents, departures, mediaVideoUploads, operationDeadlines,
  passengers, programs, quotaHistory, sessions, userRole, users,
} from "../../../../../db/schema";
import { registerTestSchema } from "../../../../../db/test-schema";
import { listAdminAudit, listAdminAuditOptions, recordCmsAudit } from "../../../../../lib/admin/audit";
import { hashPassword, verifyPassword } from "../../../../../lib/auth/password";
import { createSession, SESSION_COOKIE, validateSessionToken, type Role } from "../../../../../lib/auth/session";
import { listAdminUsers } from "../../../../../lib/auth/users";
import {
  changeAdminUserRoleAction, createAdminUserAction, deleteAdminUserAction, resetAdminUserPasswordAction,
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
let adminId: string;
let programCode = 73500;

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
  await db.delete(alertReads);
  await db.delete(passengers);
  await db.delete(bookings);
  await db.delete(operationDeadlines);
  await db.delete(users);
  adminId = await addUser("admin@example.test", "administrador");
  await signIn(adminId);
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
  expect(await deleteAdminUserAction(adminId)).toEqual(denied);
  expect(await db.$count(cmsAuditEvents)).toBe(auditCount);
});

test("deletion rejects malformed IDs, missing accounts and the signed-in account", async () => {
  expect(await deleteAdminUserAction("invalid-id")).toEqual({ error: "validation" });
  expect(await deleteAdminUserAction("00000000-0000-4000-8000-000000000001")).toEqual({ error: "conflict" });
  expect(await deleteAdminUserAction(adminId.toUpperCase())).toEqual({ error: "self" });
  expect(await db.$count(users)).toBe(1);
  expect(await db.$count(cmsAuditEvents)).toBe(auditCount);
});

test("concurrent cross-deletions keep the last permanent administrator", async () => {
  const second = await addUser("second@example.test", "administrador");
  const temporary = await addUser("temporary@example.test", "administrador", true);
  const { token } = await createSession(second);
  const results = await Promise.allSettled([
    deleteAdminUserAction(second),
    requestToken.run(token, () => deleteAdminUserAction(adminId)),
  ]);
  expect(results).toContainEqual({ status: "fulfilled", value: success });
  // The losing session may disappear before verifySession reads it.
  const redirect = results.find((result) => result.status === "rejected");
  if (redirect) {
    expect(redirect.reason).toMatchObject({
      message: "NEXT_REDIRECT",
      digest: expect.stringMatching(/^NEXT_REDIRECT;(push|replace);\/admin\/login;307;$/),
    });
  } else {
    expect(results).toContainEqual({ status: "fulfilled", value: { error: "forbidden" } });
  }
  const permanent = (await db.select().from(users)).filter((user) => !user.mustChangePassword);
  expect(permanent).toHaveLength(1);
  expect(permanent[0]).toMatchObject({ role: "administrador", active: true });
  expect(await db.$count(users, eq(users.id, temporary))).toBe(1);
  await signIn(permanent[0].id);
  expect(await setAdminUserActiveAction(permanent[0].id, false)).toEqual(lastAdmin);
  expect(await db.$count(cmsAuditEvents)).toBe(auditCount + 1);
});

async function addContent(id: string) {
  const [program] = await db.insert(programs).values({ mtpeCode: ++programCode, title: "Lima", days: 2, nights: 1, createdBy: id }).returning();
  const [departure] = await db.insert(departures).values({ programId: program.id, date: "2027-05-07", priceDouble: "50", quotaVisible: true }).returning();
  return { program, departure };
}

test.each(["booking", "passenger", "deadline", "video upload"] as const)("deletion preserves a referenced %s and all account data", async (reference) => {
  const id = await addUser(account.email, "reservas");
  const { token } = await createSession(id);
  const { departure } = await addContent(id);
  await db.insert(alertReads).values({ userId: id, alertKey: "own" });
  const booking = { departureId: departure.id, agency: "Agencia" };
  const closedAt = new Date();
  const cancelled = { cancelledBy: id, cancelledAt: closedAt, cancelReason: "Fixture" };
  if (reference === "booking") {
    await db.insert(bookings).values({ ...booking, ...cancelled, status: "anulada" });
  } else if (reference === "passenger") {
    const [stored] = await db.insert(bookings).values(booking).returning();
    await db.insert(passengers).values({ bookingId: stored.id, name: "Pasajero", ...cancelled, status: "anulado" });
  } else if (reference === "deadline") {
    await db.insert(operationDeadlines).values({ departureId: departure.id, label: "Plazo", dueOn: "2027-05-01", closedBy: id, closedAt, resolution: "Fixture" });
  } else {
    await db.insert(mediaVideoUploads).values({ objectKey: "test/programas/pending.mp4", folder: "programas", mimeType: "video/mp4",
      bytes: 256, expiresAt: new Date("2099-01-01"), createdBy: id });
  }
  expect(await deleteAdminUserAction(id)).toEqual({ error: "in_use" });
  expect(await validateSessionToken(token)).toEqual({ userId: id, role: "reservas" });
  expect(await db.$count(alertReads, eq(alertReads.userId, id))).toBe(1);
  expect(await db.$count(cmsAuditEvents)).toBe(auditCount);
});

test("deletion frees the email, revokes sessions and removes only the account's own alert reads", async () => {
  const id = await addUser(account.email, "marketing");
  const { token } = await createSession(id);
  await db.insert(alertReads).values([{ userId: id, alertKey: "shared" }, { userId: adminId, alertKey: "shared", createdBy: id }]);

  expect(await deleteAdminUserAction(id)).toEqual(success);
  expect(await db.$count(users, eq(users.id, id))).toBe(0);
  expect(await db.$count(sessions, eq(sessions.userId, id))).toBe(0);
  expect(await validateSessionToken(token)).toBeNull();
  expect(await db.select().from(alertReads)).toMatchObject([{ userId: adminId, alertKey: "shared", createdBy: null }]);
  expect(await createAdminUserAction(account)).toMatchObject({ id: expect.any(String), temporaryPassword: expect.any(String) });
});

test("history keeps a deleted user's name for both the actor and the affected account", async () => {
  const id = await addUser(account.email, "producto");
  const displayName = "Responsable de programas";
  await db.update(users).set({ displayName }).where(eq(users.id, id));
  const { program, departure } = await addContent(id);
  const entity = { entity: "user" as const, entityId: id, actor: adminId };
  await db.insert(cmsAuditEvents).values({ ...entity, action: "alta" });
  await db.transaction((tx) => recordCmsAudit(tx, { actor: id, action: "alta", entity: "program", entityId: program.id }));
  await db.insert(quotaHistory).values({ departureId: departure.id, newQuota: 0, source: "manual", actor: id, createdBy: id });

  expect(await deleteAdminUserAction(id)).toEqual(success);
  expect(await db.select().from(programs).where(eq(programs.id, program.id))).toMatchObject([{ title: "Lima", createdBy: null }]);
  expect(await db.select().from(cmsAuditEvents).where(eq(cmsAuditEvents.entityId, id))).toContainEqual(expect.objectContaining({
    ...entity, action: "baja", record: displayName,
  }));
  const admin = { userId: adminId, role: "administrador" } as const;
  const authored = await listAdminAudit({ ...admin, role: "producto" }, { actor: id });
  expect(authored.total).toBe(2);
  expect(authored.items).toEqual(expect.arrayContaining(["alta", "cupo"].map((action) =>
    expect.objectContaining({ action, actor: displayName }))));
  expect(await listAdminAuditOptions(admin)).toMatchObject({ actors: expect.arrayContaining([{ value: id, label: displayName }]) });
  const affected = await listAdminAudit(admin, { record: displayName });
  expect(affected.total).toBe(2);
  expect(affected.items).toEqual(expect.arrayContaining(["alta", "baja"].map((action) =>
    expect.objectContaining({ action, record: displayName }))));
});

test("an audit failure rolls back deletion, including sessions and alert reads", async () => {
  const id = await addUser(account.email, "marketing");
  const { token } = await createSession(id);
  await db.insert(alertReads).values({ userId: id, alertKey: "own" });
  await db.execute(sql`alter table ${cmsAuditEvents} add constraint reject_user_delete check (entity <> 'user' or action <> 'baja') not valid`);
  try {
    await expect(deleteAdminUserAction(id)).rejects.toThrow(/^adminUser: database error 23514$/);
  } finally {
    await db.execute(sql`alter table ${cmsAuditEvents} drop constraint reject_user_delete`);
  }
  expect(await db.$count(users, eq(users.id, id))).toBe(1);
  expect(await validateSessionToken(token)).toEqual({ userId: id, role: "marketing" });
  expect(await db.$count(alertReads, eq(alertReads.userId, id))).toBe(1);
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
