import { createHash } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { beforeAll, beforeEach, expect, test, vi } from "vitest";
import * as dbClient from "../../../db/client";
import { registerTestSchema } from "../../../db/test-schema";
import { cmsAuditEvents, sessions, users } from "../../../db/schema";
import { ForbiddenError, requireRole, verifySession } from "../../../lib/auth/dal";
import * as passwords from "../../../lib/auth/password";
import * as auth from "../../../lib/auth/session";
import { login, logout } from "./actions";

const { getDb } = dbClient;
registerTestSchema();

const jar = new Map<string, { value: string; [attribute: string]: unknown }>();
let requestHeaders: Headers;
vi.mock("next/headers", () => ({
  headers: async () => requestHeaders,
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name)!.value } : undefined),
    set: (name: string, value: string, options: object) => jar.set(name, { value, ...options }),
    delete: ({ name }: { name: string }) => jar.delete(name),
  }),
}));

const EMAIL = "ana@example.test";
const PASSWORD = "correct horse battery staple";
const WRONG = "wrong password";
const LOGIN_FAILED = { error: "INVALID_CREDENTIALS" };
const toAdmin = { digest: expect.stringContaining(";/admin;") };
const toLogin = { digest: expect.stringContaining(";/admin/login;") };
const toPasswordChange = { digest: expect.stringContaining(";/admin/cambiar-contrasena;") };
let passwordHash: string;

function form(email: string, password: string) {
  const data = new FormData();
  data.set("email", email);
  data.set("password", password);
  return data;
}
const attempt = (email: string, password: string) => login(undefined, form(email, password));
const sessionCount = () => getDb().$count(sessions);
const failedAttempts = async () =>
  (await getDb().select().from(users).where(eq(users.email, EMAIL)))[0].failedAttempts;

async function signIn(role: (typeof users.$inferSelect)["role"]) {
  const [user] = await getDb().select().from(users).where(eq(users.email, EMAIL));
  await getDb().update(users).set({ role }).where(eq(users.id, user.id));
  const { token } = await auth.createSession(user.id);
  jar.set(auth.SESSION_COOKIE, { value: token });
  return { userId: user.id, token };
}

beforeAll(async () => {
  passwordHash = await passwords.hashPassword(PASSWORD);
});

beforeEach(async () => {
  jar.clear();
  requestHeaders = new Headers();
  vi.useRealTimers();
  vi.restoreAllMocks();
  await getDb().execute(sql`truncate ${users} cascade`);
  await getDb().insert(users).values({ email: EMAIL, passwordHash, role: "marketing" });
});

test("R4: correct credentials create an 8 h session, set the __Host- cookie and go to /admin", async () => {
  const start = Date.now();
  await expect(attempt(" Ana@Example.TEST ", PASSWORD)).rejects.toMatchObject(toAdmin);
  const completedAt = Date.now();
  const cookie = jar.get(auth.SESSION_COOKIE)!;
  expect(cookie).toMatchObject({ httpOnly: true, secure: true, sameSite: "lax", path: "/" });
  const rows = await getDb().select().from(sessions);
  expect(rows).toHaveLength(1);
  expect(rows[0].id).toBe(createHash("sha256").update(cookie.value).digest("hex"));
  expect(rows[0].id).not.toBe(cookie.value);
  const issuedAt = rows[0].expiresAt.getTime() - 8 * 3600_000;
  expect(issuedAt).toBeGreaterThanOrEqual(start);
  expect(issuedAt).toBeLessThanOrEqual(completedAt);
  expect(cookie.expires).toEqual(rows[0].expiresAt);
  const [user] = await getDb().select({ lastLoginAt: users.lastLoginAt }).from(users);
  expect(user.lastLoginAt?.getTime()).toBeGreaterThanOrEqual(start);
});

test.each(["reservas", "ventas"] as const)("%s lands in Operations after login", async (role) => {
  await getDb().update(users).set({ role }).where(eq(users.email, EMAIL));
  await expect(attempt(EMAIL, PASSWORD)).rejects.toMatchObject({ digest: expect.stringContaining(";/admin/operaciones;") });
  await getDb().update(users).set({ mustChangePassword: true }).where(eq(users.email, EMAIL));
  await expect(attempt(EMAIL, PASSWORD)).rejects.toMatchObject(toPasswordChange);
});

test("disabled accounts deny login without creating a session or incrementing failures", async () => {
  const { token } = await signIn("marketing");
  await getDb().update(users).set({ active: false });
  await expect(attempt(EMAIL, PASSWORD)).resolves.toEqual(LOGIN_FAILED);
  await expect(attempt(EMAIL, WRONG)).resolves.toEqual(LOGIN_FAILED);
  await expect(auth.validateSessionToken(token)).resolves.toBeNull();
  expect(await sessionCount()).toBe(1);
  expect(await failedAttempts()).toBe(0);
});

test("login refuses a credential verified just before a reset", async () => {
  const replacementHash = await passwords.hashPassword("replacement fixture");
  const verify = passwords.verifyPassword;
  vi.spyOn(passwords, "verifyPassword").mockImplementationOnce(async (value, hash) => {
    const valid = await verify(value, hash);
    await getDb().update(users).set({ passwordHash: replacementHash, mustChangePassword: true });
    return valid;
  });

  await expect(attempt(EMAIL, PASSWORD)).resolves.toEqual(LOGIN_FAILED);
  expect(await sessionCount()).toBe(0);
  expect(jar.size).toBe(0);
});

test("a temporary login only admits password change or logout and does not record a normal login", async () => {
  await getDb().update(users).set({ mustChangePassword: true });
  await expect(attempt(EMAIL, PASSWORD)).rejects.toMatchObject(toPasswordChange);
  const token = jar.get(auth.SESSION_COOKIE)!.value;
  await expect(verifySession()).rejects.toMatchObject(toPasswordChange);
  await expect(requireRole("marketing")).rejects.toMatchObject(toPasswordChange);
  await expect(verifySession({ passwordChangeOnly: true })).resolves.toMatchObject({
    role: "marketing", mustChangePassword: true,
  });
  const [user] = await getDb().select({ lastLoginAt: users.lastLoginAt }).from(users);
  expect(user.lastLoginAt).toBeNull();
  await expect(logout()).rejects.toMatchObject(toLogin);
  await expect(auth.validateSessionToken(token)).resolves.toBeNull();
  expect(jar.has(auth.SESSION_COOKIE)).toBe(false);
  expect(await sessionCount()).toBe(0);
});

test("a required password change rotates all sessions and rejects the old credential", async () => {
  const { changeRequiredPasswordAction } = await import("../cambiar-contrasena/actions");
  const { userId, token: old } = await signIn("marketing");
  await getDb().update(users).set({ mustChangePassword: true });
  const { token: other } = await auth.createSession(userId);
  const nextPassword = "new permanent fixture password";
  const fields = new FormData();
  fields.set("password", nextPassword);
  fields.set("confirmation", "different confirmation");
  await expect(changeRequiredPasswordAction(undefined, fields)).resolves.toEqual({ error: "validation" });
  fields.set("password", PASSWORD);
  fields.set("confirmation", PASSWORD);
  await expect(changeRequiredPasswordAction(undefined, fields)).resolves.toEqual({ error: "validation" });
  fields.set("password", nextPassword);
  fields.set("confirmation", nextPassword);

  await expect(changeRequiredPasswordAction(undefined, fields)).rejects.toMatchObject(toAdmin);
  expect(jar.get(auth.SESSION_COOKIE)?.value === old).toBe(false);
  await expect(verifySession()).resolves.toEqual({ userId, role: "marketing" });
  await expect(auth.validateSessionToken(old)).resolves.toBeNull();
  await expect(auth.validateSessionToken(other)).resolves.toBeNull();
  expect(await sessionCount()).toBe(1);
  const [user] = await getDb().select().from(users).where(eq(users.id, userId));
  expect(user.lastLoginAt).toBeInstanceOf(Date);
  expect(user.mustChangePassword).toBe(false);
  const [audit] = await getDb().select().from(cmsAuditEvents).where(eq(cmsAuditEvents.entityId, userId));
  expect(audit).toMatchObject({ actor: userId, entityId: userId, entity: "user", action: "contrasena" });
  await expect(attempt(EMAIL, PASSWORD)).resolves.toEqual(LOGIN_FAILED);
  await expect(attempt(EMAIL, nextPassword)).rejects.toMatchObject(toAdmin);
});

test("R5: unknown email and wrong password get the same state, no session, +1 failure", async () => {
  const unknown = await attempt("nobody@example.test", PASSWORD);
  expect(unknown).toEqual(LOGIN_FAILED);
  expect(await attempt(EMAIL, WRONG)).toEqual(unknown);
  expect(await sessionCount()).toBe(0);
  expect(await failedAttempts()).toBe(1);
  expect(jar.size).toBe(0);
});

test.each([
  ["email without @", form("ana.example.test", PASSWORD)],
  ["empty password", form(EMAIL, "")],
  ["missing fields", new FormData()],
])("validates input on the server: %s", async (_case, data) => {
  await expect(login(undefined, data)).resolves.toEqual({ error: "VALIDATION_ERROR" });
  expect(await failedAttempts()).toBe(0);
});

test("R6: 5 failures lock the account for 15 min, even with the right password", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-11-28T10:00:00Z"));
  for (let i = 0; i < 5; i++) await expect(attempt(EMAIL, WRONG)).resolves.toEqual(LOGIN_FAILED);
  await expect(attempt(EMAIL, PASSWORD)).resolves.toEqual(LOGIN_FAILED);
  expect(await sessionCount()).toBe(0);
  expect(await failedAttempts()).toBe(5);
  vi.setSystemTime(new Date("2026-11-28T10:15:01Z"));
  await expect(attempt(EMAIL, PASSWORD)).rejects.toMatchObject(toAdmin);
  expect(await failedAttempts()).toBe(0);
  expect(await sessionCount()).toBe(1);
});

test("R7: verifySession returns the session, or redirects without cookie, unknown or expired", async () => {
  await expect(verifySession()).rejects.toMatchObject(toLogin);
  const { userId, token } = await signIn("producto");
  await expect(verifySession()).resolves.toEqual({ userId, role: "producto" });
  jar.set(auth.SESSION_COOKIE, { value: "unknown-token" });
  await expect(verifySession()).rejects.toMatchObject(toLogin);
  jar.set(auth.SESSION_COOKIE, { value: token });
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(Date.now() + 8 * 3600_000);
  await expect(verifySession()).rejects.toMatchObject(toLogin);
  expect(await sessionCount()).toBe(0); // the expired row is deleted
});

test("blocks the 31st origin attempt before accessing the database or verifying a password", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  const start = Date.now();
  requestHeaders.set("X-Real-IP", "192.0.2.1");
  const verify = vi.spyOn(passwords, "verifyPassword").mockImplementation(async (password) => password === PASSWORD);

  for (let i = 0; i < 29; i++) await expect(attempt("unknown@example.test", WRONG)).resolves.toEqual(LOGIN_FAILED);
  await expect(attempt(EMAIL, "")).resolves.toEqual({ error: "VALIDATION_ERROR" });
  await expect(attempt(EMAIL, PASSWORD)).rejects.toMatchObject(toAdmin);
  await expect(attempt("unknown@example.test", WRONG)).resolves.toEqual(LOGIN_FAILED);
  expect(verify).toHaveBeenCalledTimes(31);

  const database = vi.spyOn(dbClient, "getDb");
  vi.setSystemTime(start + 15 * 60_000 - 1);
  await expect(attempt(EMAIL, PASSWORD)).resolves.toEqual(LOGIN_FAILED);
  expect(database).not.toHaveBeenCalled();
  expect(verify).toHaveBeenCalledTimes(31);

  requestHeaders.set("X-Real-IP", "2001:db8::1");
  await expect(attempt(EMAIL, PASSWORD)).rejects.toMatchObject(toAdmin);
  requestHeaders.set("X-Real-IP", "192.0.2.1");
  vi.setSystemTime(start + 15 * 60_000);
  await expect(attempt(EMAIL, PASSWORD)).rejects.toMatchObject(toAdmin);
});

test.each([undefined, "192.0.2.1, 192.0.2.2", "invalid-ip"])(
  "skips origin limiting when X-Real-IP is %s even with X-Forwarded-For",
  async (origin) => {
    if (origin) requestHeaders.set("X-Real-IP", origin);
    requestHeaders.set("X-Forwarded-For", "192.0.2.3");
    vi.spyOn(passwords, "verifyPassword").mockImplementation(async (password) => password === PASSWORD);

    for (let i = 0; i < 30; i++) await expect(attempt("unknown@example.test", WRONG)).resolves.toEqual(LOGIN_FAILED);
    await expect(attempt(EMAIL, PASSWORD)).rejects.toMatchObject(toAdmin);
  },
);

test("blocks new attempts while an earlier authentication is still in flight", async () => {
  requestHeaders.set("X-Real-IP", "192.0.2.4");
  const started = Promise.withResolvers<void>();
  const pending = Promise.withResolvers<boolean>();
  vi.spyOn(passwords, "verifyPassword").mockResolvedValue(false).mockImplementationOnce(() => {
    started.resolve();
    return pending.promise;
  });
  const inFlight = attempt("unknown@example.test", WRONG);
  try {
    await started.promise;
    for (let i = 0; i < 30; i++) await expect(attempt("unknown@example.test", WRONG)).resolves.toEqual(LOGIN_FAILED);
    const database = vi.spyOn(dbClient, "getDb");
    await expect(attempt(EMAIL, WRONG)).resolves.toEqual(LOGIN_FAILED);
    expect(database).not.toHaveBeenCalled();
  } finally {
    pending.resolve(false);
    await inFlight;
  }
});

test("successful login purges expired sessions across users and keeps live sessions", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  const [other] = await getDb().insert(users)
    .values({ email: "other@example.test", passwordHash, role: "producto" }).returning({ id: users.id });
  await signIn("marketing");
  await auth.createSession(other.id);
  vi.setSystemTime(Date.now() + 8 * 3600_000);
  const { token: live } = await auth.createSession(other.id);

  await expect(attempt(EMAIL, PASSWORD)).rejects.toMatchObject(toAdmin);

  const rows = await getDb().select({ id: sessions.id }).from(sessions);
  expect(rows.map(({ id }) => id).sort()).toEqual([
    auth.hashToken(live), auth.hashToken(jar.get(auth.SESSION_COOKIE)!.value),
  ].sort());
});

test("a failed purge logs safe diagnostics and still issues the session", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const failure = new Error("private query and tokens", { cause: { code: "08006" } });
  vi.spyOn(getDb(), "delete").mockImplementationOnce(() => { throw failure; });

  await expect(attempt(EMAIL, PASSWORD)).rejects.toMatchObject(toAdmin);
  expect(jar.has(auth.SESSION_COOKIE)).toBe(true);
  expect(await sessionCount()).toBe(1);
  expect(log.mock.calls).toEqual([["purgeExpiredSessions Error 08006"]]);
});

// Stand-in for a CMS Server Action that writes (R8).
async function revokeAllSessionsAsAdmin() {
  await requireRole("administrador");
  await getDb().delete(sessions);
}

test("R8: requireRole rejects other roles and missing sessions without writing", async () => {
  await expect(revokeAllSessionsAsAdmin()).rejects.toMatchObject(toLogin);
  await signIn("marketing");
  await expect(revokeAllSessionsAsAdmin()).rejects.toBeInstanceOf(ForbiddenError);
  expect(await sessionCount()).toBe(1);
  await signIn("administrador");
  await revokeAllSessionsAsAdmin();
  expect(await sessionCount()).toBe(0);
});

test("R9: logout deletes the session row and the cookie; the old token goes to /admin/login", async () => {
  await expect(attempt(EMAIL, PASSWORD)).rejects.toMatchObject(toAdmin);
  const token = jar.get(auth.SESSION_COOKIE)!.value;
  await expect(logout()).rejects.toMatchObject(toLogin);
  expect(jar.has(auth.SESSION_COOKIE)).toBe(false);
  expect(await sessionCount()).toBe(0);
  jar.set(auth.SESSION_COOKIE, { value: token });
  await expect(verifySession()).rejects.toMatchObject(toLogin);
});

test("R7: logout without a valid session only redirects: no rows or cookies touched", async () => {
  const { token } = await signIn("producto");
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(Date.now() + 8 * 3600_000);
  for (const value of ["unknown-token", token]) {
    jar.set(auth.SESSION_COOKIE, { value });
    await expect(logout()).rejects.toMatchObject(toLogin);
    expect(jar.get(auth.SESSION_COOKIE)?.value).toBe(value);
  }
  jar.clear();
  await expect(logout()).rejects.toMatchObject(toLogin);
  expect(await sessionCount()).toBe(1); // the expired row survives
});

test("R10: login never writes passwords, tokens, hashes or emails to the console or the state", async () => {
  const methods = ["log", "info", "warn", "error", "debug", "trace"] as const;
  const spies = methods.map((method) => vi.spyOn(console, method).mockImplementation(() => {}));
  const states: unknown[] = [];
  await expect(attempt(EMAIL, PASSWORD)).rejects.toMatchObject(toAdmin);
  const token = jar.get(auth.SESSION_COOKIE)!.value;
  for (let i = 0; i < 5; i++) states.push(await attempt(EMAIL, WRONG));
  states.push(await attempt(EMAIL, PASSWORD)); // locked
  const output = JSON.stringify([states, spies.map((spy) => spy.mock.calls)]);
  for (const secret of [EMAIL, PASSWORD, WRONG, token, auth.hashToken(token), passwordHash])
    expect(output).not.toContain(secret);
  expect(states.at(-1)).toEqual(LOGIN_FAILED);
});

test("R10: database errors keep the SQLSTATE but drop query params", async () => {
  const cause = Object.assign(new Error("duplicate key"), { code: "23505" });
  const leak = () => Promise.reject(new Error(`Failed query ... params: ${EMAIL}`, { cause }));
  await expect(auth.redactDbErrors("login", leak)).rejects.toThrow(/^login: database error 23505$/);
});
