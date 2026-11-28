import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { getDb } from "../../db/client";
import { sessions, users } from "../../db/schema";
import { ForbiddenError, requireRole, verifySession } from "./dal";
import { hashPassword } from "./password";
import { SESSION_COOKIE, createSession, hashToken } from "./session";

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (!testDatabaseUrl) {
  throw new Error("TEST_DATABASE_URL is required for database tests");
}

// Own database per test file: Vitest runs files in parallel and schema.test.ts truncates tables.
const DB_NAME = `megatravel_test_dal_${process.pid}`;
const server = drizzle({ connection: testDatabaseUrl });

const cookieJar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (cookieJar.has(name) ? { name, value: cookieJar.get(name) } : undefined),
  }),
}));

const redirectsToLogin = { digest: expect.stringContaining(";/admin/login;") };

beforeAll(async () => {
  await server.execute(sql`drop database if exists ${sql.identifier(DB_NAME)}`);
  await server.execute(sql`create database ${sql.identifier(DB_NAME)}`);
  const url = new URL(testDatabaseUrl);
  url.pathname = `/${DB_NAME}`;
  vi.stubEnv("DATABASE_URL", url.toString());
  await migrate(getDb(), { migrationsFolder: "./drizzle" });
});

beforeEach(async () => {
  cookieJar.clear();
  vi.useRealTimers();
  await getDb().execute(sql`truncate ${users} cascade`);
});

afterAll(async () => {
  try {
    await getDb().$client.end();
    await server.execute(sql`drop database ${sql.identifier(DB_NAME)}`);
    await server.$client.end();
  } finally {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  }
});

async function signIn(role: (typeof users.$inferSelect)["role"]) {
  const [user] = await getDb()
    .insert(users)
    .values({ email: `${role}@example.test`, passwordHash: await hashPassword("pw"), role })
    .returning({ id: users.id });
  const { token } = await createSession(user.id);
  cookieJar.set(SESSION_COOKIE, token);
  return { userId: user.id, token };
}

test("R7: a valid session returns the user id and role", async () => {
  const { userId } = await signIn("producto");

  await expect(verifySession()).resolves.toEqual({ userId, role: "producto" });
});

test("R7: without a cookie it redirects to /admin/login", async () => {
  await expect(verifySession()).rejects.toMatchObject(redirectsToLogin);
});

test("R7: an unknown token redirects to /admin/login", async () => {
  await signIn("producto");
  cookieJar.set(SESSION_COOKIE, "unknown-token");

  await expect(verifySession()).rejects.toMatchObject(redirectsToLogin);
});

test("R7: an expired session redirects and its row is deleted", async () => {
  const { token } = await signIn("producto");
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(Date.now() + 8 * 60 * 60 * 1000);

  await expect(verifySession()).rejects.toMatchObject(redirectsToLogin);
  expect(await getDb().$count(sessions, eq(sessions.id, hashToken(token)))).toBe(0);
});

// Stand-in for a CMS Server Action that writes (R8).
async function createUserAsAdmin() {
  await requireRole("administrador");
  await getDb()
    .insert(users)
    .values({ email: "new@example.test", passwordHash: await hashPassword("pw"), role: "marketing" });
}

test("R8: a role outside the allowed list is rejected without writing", async () => {
  await signIn("marketing");
  const before = await getDb().$count(users);

  await expect(createUserAsAdmin()).rejects.toBeInstanceOf(ForbiddenError);
  expect(await getDb().$count(users)).toBe(before);
});

test("R8: an allowed role can write", async () => {
  await signIn("administrador");
  const before = await getDb().$count(users);

  await createUserAsAdmin();
  expect(await getDb().$count(users)).toBe(before + 1);
});

test("R8: without a session requireRole redirects before writing", async () => {
  await expect(createUserAsAdmin()).rejects.toMatchObject(redirectsToLogin);
  expect(await getDb().$count(users)).toBe(0);
});
