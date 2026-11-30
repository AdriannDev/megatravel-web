import { execFile } from "node:child_process";
import { randomBytes } from "node:crypto";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";
import { users } from "../src/db/schema";
import { hashPassword, verifyPassword } from "../src/lib/auth/password";

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (!testDatabaseUrl) {
  throw new Error("TEST_DATABASE_URL is required for database tests");
}

// Own throwaway database: other test files truncate `users` on TEST_DATABASE_URL in parallel.
const dbName = `admin_create_${randomBytes(6).toString("hex")}`;
const dbUrl = new URL(testDatabaseUrl);
dbUrl.pathname = `/${dbName}`;

const server = drizzle(testDatabaseUrl);
const db = drizzle(dbUrl.href);

beforeAll(async () => {
  await server.execute(sql.raw(`create database "${dbName}"`));
  await migrate(db, { migrationsFolder: "./drizzle" });
});

beforeEach(async () => {
  await db.execute(sql`truncate ${users} cascade`);
});

afterAll(async () => {
  await db.$client.end();
  await server.execute(sql.raw(`drop database if exists "${dbName}" with (force)`));
  await server.$client.end();
});

type Run = { code: number; stdout: string; stderr: string };

function adminCreate(...args: string[]) {
  return new Promise<Run>((resolve) => {
    execFile(
      "npm",
      ["run", "--silent", "admin:create", "--", ...args],
      { env: { ...process.env, DATABASE_URL: dbUrl.href } },
      (error, stdout, stderr) => resolve({ code: error ? Number(error.code) : 0, stdout, stderr }),
    );
  });
}

const allUsers = () => db.select().from(users);

test("creates one Administrador once, shows its password once and refuses a second run", async () => {
  const first = await adminCreate("Ana@MegaTravel.test");
  const password = first.stdout.trim();

  expect(first).toMatchObject({ code: 0, stderr: "" });
  expect(password).toMatch(/^[A-Za-z0-9_-]{20,}$/);
  const [admin, ...rest] = await allUsers();
  expect(rest).toHaveLength(0);
  expect(admin).toMatchObject({ email: "ana@megatravel.test", role: "administrador" });
  expect(admin.passwordHash).not.toContain(password);
  expect(await verifyPassword(password, admin.passwordHash)).toBe(true);

  const second = await adminCreate("otra@megatravel.test");

  expect(second.code).not.toBe(0);
  expect(second).toMatchObject({ stdout: "", stderr: "admin:create ADMIN_EXISTS\n" });
  expect(await allUsers()).toEqual([admin]);
}, 20_000);

test("the password is not written to any file of the repository", async () => {
  const { stdout } = await adminCreate("ana@megatravel.test");
  const password = stdout.trim();

  const grep = await new Promise<number>((resolve) => {
    execFile("git", ["grep", "-I", "-l", "--untracked", "-F", "-e", password], (error) =>
      resolve(error ? Number(error.code) : 0),
    );
  });

  expect(password.length).toBeGreaterThanOrEqual(20);
  expect(grep).toBe(1); // git grep: 1 = no match
}, 20_000);

test("concurrent runs create exactly one Administrador", async () => {
  const runs = await Promise.all([adminCreate("a@b.test"), adminCreate("c@d.test")]);

  expect(runs.map((run) => run.code).sort()).toEqual([0, 1]);
  expect(await db.$count(users)).toBe(1);
}, 20_000);

test.each([
  [[], 2, "USAGE"],
  [["a@b.test", "c@d.test"], 2, "USAGE"],
  [["not-an-email"], 1, "INVALID_EMAIL"],
])("rejects %j with %i %s and changes nothing", async (args, code, error) => {
  expect(await adminCreate(...args)).toEqual({ code, stdout: "", stderr: `admin:create ${error}\n` });
  expect(await db.$count(users)).toBe(0);
}, 20_000);

test("refuses an email that already belongs to another user", async () => {
  const passwordHash = await hashPassword("correct horse battery staple");
  await db.insert(users).values({ email: "ana@megatravel.test", passwordHash, role: "marketing" });

  const run = await adminCreate("ANA@megatravel.test");

  expect(run).toMatchObject({ code: 1, stdout: "", stderr: "admin:create EMAIL_TAKEN\n" });
  expect(await allUsers()).toMatchObject([{ email: "ana@megatravel.test", role: "marketing" }]);
}, 20_000);
