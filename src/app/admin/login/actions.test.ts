import { createHash } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { getDb } from "../../../db/client";
import { sessions, users } from "../../../db/schema";
import { ForbiddenError, requireRole, verifySession } from "../../../lib/auth/dal";
import { hashPassword } from "../../../lib/auth/password";
import * as auth from "../../../lib/auth/session";
import { login, logout } from "./actions";

const baseUrl = process.env.TEST_DATABASE_URL;
if (!baseUrl) throw new Error("TEST_DATABASE_URL is required for database tests");

// Own database for R4–R10: Vitest runs test files in parallel and schema.test.ts truncates the shared one.
const dbName = `megatravel_test_auth_${process.pid}`;
const maintenance = drizzle({ connection: baseUrl });

const jar = new Map<string, { value: string; [attribute: string]: unknown }>();
vi.mock("next/headers", () => ({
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
  passwordHash = await hashPassword(PASSWORD);
  await maintenance.execute(sql`drop database if exists ${sql.identifier(dbName)}`);
  await maintenance.execute(sql`create database ${sql.identifier(dbName)}`);
  vi.stubEnv("DATABASE_URL", Object.assign(new URL(baseUrl), { pathname: `/${dbName}` }).href);
  await migrate(getDb(), { migrationsFolder: "./drizzle" });
});

beforeEach(async () => {
  jar.clear();
  vi.useRealTimers();
  vi.restoreAllMocks();
  await getDb().execute(sql`truncate ${users} cascade`);
  await getDb().insert(users).values({ email: EMAIL, passwordHash, role: "marketing" });
});

afterAll(async () => {
  await getDb().$client.end();
  await maintenance.execute(sql`drop database ${sql.identifier(dbName)}`);
  await maintenance.$client.end();
  vi.unstubAllEnvs();
});

test("R4: correct credentials create an 8 h session, set the __Host- cookie and go to /admin", async () => {
  const start = Date.now();
  await expect(attempt(" Ana@Example.TEST ", PASSWORD)).rejects.toMatchObject(toAdmin);
  const cookie = jar.get(auth.SESSION_COOKIE)!;
  expect(cookie).toMatchObject({ httpOnly: true, secure: true, sameSite: "lax", path: "/" });
  const rows = await getDb().select().from(sessions);
  expect(rows).toHaveLength(1);
  expect(rows[0].id).toBe(createHash("sha256").update(cookie.value).digest("hex"));
  expect(rows[0].id).not.toBe(cookie.value);
  expect(Math.abs(rows[0].expiresAt.getTime() - start - 8 * 3600_000)).toBeLessThan(1000);
  expect(cookie.expires).toEqual(rows[0].expiresAt);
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
