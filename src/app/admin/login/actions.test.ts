import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { afterAll, afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { getDb } from "../../../db/client";
import { sessions, users } from "../../../db/schema";
import { verifySession } from "../../../lib/auth/dal";
import { hashPassword } from "../../../lib/auth/password";
import { SESSION_COOKIE, hashToken } from "../../../lib/auth/session";
import { login, logout } from "./actions";

const baseUrl = process.env.TEST_DATABASE_URL;
if (!baseUrl) {
  throw new Error("TEST_DATABASE_URL is required for database tests");
}

// Isolated database: Vitest runs test files in parallel and other files truncate the shared one.
const dbName = `megatravel_test_login_${process.pid}`;
const maintenance = drizzle({ connection: baseUrl });

type StoredCookie = { value: string; [attribute: string]: unknown };
const jar = new Map<string, StoredCookie>();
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
let passwordHash: string;

const LOGIN_FAILED = { error: "INVALID_CREDENTIALS" };
const toAdmin = { digest: expect.stringContaining(";/admin;") };
const toLogin = { digest: expect.stringContaining(";/admin/login;") };

function form(email: string, password: string) {
  const data = new FormData();
  data.set("email", email);
  data.set("password", password);
  return data;
}

const attempt = (email: string, password: string) => login(undefined, form(email, password));
const sessionCount = () => getDb().$count(sessions);

async function failedAttempts() {
  const [user] = await getDb()
    .select({ failedAttempts: users.failedAttempts })
    .from(users)
    .where(eq(users.email, EMAIL));
  return user.failedAttempts;
}

beforeAll(async () => {
  passwordHash = await hashPassword(PASSWORD);
  await maintenance.execute(sql`drop database if exists ${sql.identifier(dbName)}`);
  await maintenance.execute(sql`create database ${sql.identifier(dbName)}`);
  const url = new URL(baseUrl);
  url.pathname = `/${dbName}`;
  vi.stubEnv("DATABASE_URL", url.toString());
  await migrate(getDb(), { migrationsFolder: "./drizzle" });
});

beforeEach(async () => {
  jar.clear();
  await getDb().execute(sql`truncate ${users} cascade`);
  await getDb().insert(users).values({ email: EMAIL, passwordHash, role: "marketing" });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

afterAll(async () => {
  try {
    await getDb().$client.end();
    await maintenance.execute(sql`drop database ${sql.identifier(dbName)}`);
    await maintenance.$client.end();
  } finally {
    vi.unstubAllEnvs();
  }
});

test("R4: correct credentials create an 8 h session, set the __Host- cookie and go to /admin", async () => {
  const start = Date.now();
  await expect(attempt(" Ana@Example.TEST ", PASSWORD)).rejects.toMatchObject(toAdmin);

  const cookie = jar.get(SESSION_COOKIE)!;
  expect(cookie).toMatchObject({ httpOnly: true, secure: true, sameSite: "lax", path: "/" });
  const rows = await getDb().select().from(sessions);
  expect(rows).toHaveLength(1);
  expect(rows[0].id).not.toBe(cookie.value);
  expect(rows[0].id).toBe(hashToken(cookie.value));
  const ttl = rows[0].expiresAt.getTime() - start;
  expect(ttl).toBeGreaterThanOrEqual(8 * 60 * 60 * 1000 - 1000);
  expect(ttl).toBeLessThanOrEqual(8 * 60 * 60 * 1000 + 1000);
  expect(cookie.expires).toEqual(rows[0].expiresAt);
});

test("R5: unknown email and wrong password get the same state, no session, +1 failure", async () => {
  const unknown = await attempt("nobody@example.test", PASSWORD);
  const wrong = await attempt(EMAIL, WRONG);

  expect(unknown).toEqual(LOGIN_FAILED);
  expect(wrong).toEqual(unknown);
  expect(await sessionCount()).toBe(0);
  expect(await failedAttempts()).toBe(1);
  expect(jar.size).toBe(0);
});

test.each([
  ["empty email", form("", PASSWORD)],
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
  for (let i = 0; i < 5; i++) {
    await expect(attempt(EMAIL, WRONG)).resolves.toEqual(LOGIN_FAILED);
  }

  await expect(attempt(EMAIL, PASSWORD)).resolves.toEqual(LOGIN_FAILED);
  expect(await sessionCount()).toBe(0);
  expect(await failedAttempts()).toBe(5);

  vi.setSystemTime(new Date("2026-11-28T10:15:01Z"));
  await expect(attempt(EMAIL, PASSWORD)).rejects.toMatchObject(toAdmin);
  expect(await failedAttempts()).toBe(0);
  expect(await sessionCount()).toBe(1);
});

test("R9: logout deletes the session row and the cookie; the old token goes to /admin/login", async () => {
  await expect(attempt(EMAIL, PASSWORD)).rejects.toMatchObject(toAdmin);
  const token = jar.get(SESSION_COOKIE)!.value;

  await expect(logout()).rejects.toMatchObject(toLogin);

  expect(jar.has(SESSION_COOKIE)).toBe(false);
  expect(await getDb().$count(sessions, eq(sessions.id, hashToken(token)))).toBe(0);
  jar.set(SESSION_COOKIE, { value: token });
  await expect(verifySession()).rejects.toMatchObject(toLogin);
});

test("R10: login never writes passwords, tokens, hashes or emails to the console or the state", async () => {
  const methods = ["log", "info", "warn", "error", "debug", "trace"] as const;
  const spies = methods.map((method) => vi.spyOn(console, method).mockImplementation(() => {}));
  const states: unknown[] = [];

  await expect(attempt(EMAIL, PASSWORD)).rejects.toMatchObject(toAdmin);
  const token = jar.get(SESSION_COOKIE)!.value;
  for (let i = 0; i < 5; i++) states.push(await attempt(EMAIL, WRONG));
  states.push(await attempt(EMAIL, PASSWORD)); // locked

  const output = JSON.stringify([states, spies.map((spy) => spy.mock.calls)]);
  for (const secret of [EMAIL, PASSWORD, WRONG, token, hashToken(token), passwordHash]) {
    expect(output).not.toContain(secret);
  }
  expect(states.at(-1)).toEqual(LOGIN_FAILED);
});
