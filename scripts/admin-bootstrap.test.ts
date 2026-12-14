import { eq, sql } from "drizzle-orm";
import { beforeEach, describe, expect, test } from "vitest";
import { users } from "../src/db/schema";
import { registerTestSchema } from "../src/db/test-schema";
import { hashPassword, verifyPassword } from "../src/lib/auth/password";
import { runNpmScript } from "./run-npm-script-test";

const email = "ana@megatravel.test";
const ok = { code: 0, stdout: "admin:bootstrap ok\n", stderr: "" };

function adminBootstrap(
  email?: string,
  passwordHash?: string,
  databaseUrl?: string,
  environment = "develop",
) {
  return runNpmScript(["run", "--silent", "admin:bootstrap"], {
    ADMIN_BOOTSTRAP_EMAIL: email,
    ADMIN_BOOTSTRAP_PASSWORD_HASH: passwordHash,
    DATABASE_URL: databaseUrl,
    RAILWAY_ENVIRONMENT_NAME: environment,
  });
}

test("skips when either variable is absent or empty without a database URL", async () => {
  const passwordHash = await hashPassword("preview password fixture");
  const skipped = { code: 0, stdout: "admin:bootstrap skipped\n", stderr: "" };

  expect(await adminBootstrap()).toEqual(skipped);
  expect(await adminBootstrap(undefined, passwordHash)).toEqual(skipped);
  expect(await adminBootstrap("", passwordHash)).toEqual(skipped);
  expect(await adminBootstrap(email)).toEqual(skipped);
  expect(await adminBootstrap(email, "")).toEqual(skipped);
});

test("refuses production with valid credentials and no database URL", async () => {
  const passwordHash = await hashPassword("preview password fixture");

  expect(await adminBootstrap(email, passwordHash, undefined, "production")).toEqual({
    code: 0,
    stdout: "admin:bootstrap refused in production\n",
    stderr: "",
  });
});

describe("admin bootstrap with PostgreSQL", () => {
  const { db, url } = registerTestSchema({ useAppDb: false });

  beforeEach(async () => {
    await db.execute(sql`truncate ${users} cascade`);
  });

  test("rejects an invalid email without creating a row", async () => {
    const passwordHash = await hashPassword("preview password fixture");

    expect(await adminBootstrap("invalid-email", passwordHash, url)).toEqual({
      code: 1,
      stdout: "",
      stderr: "admin:bootstrap INVALID_EMAIL\n",
    });
    expect(await db.$count(users)).toBe(0);
  });

  test("rejects a PHC hash with different Argon2 parameters without creating a row", async () => {
    const passwordHash = await hashPassword("preview password fixture");

    expect(await adminBootstrap(email, passwordHash.replace("t=2", "t=3"), url)).toEqual({
      code: 1,
      stdout: "",
      stderr: "admin:bootstrap INVALID_HASH\n",
    });
    expect(await db.$count(users)).toBe(0);
  });

  test("creates an Administrador with a normalized email and a verifiable hash", async () => {
    const password = "preview password fixture";
    const passwordHash = await hashPassword(password);

    expect(await adminBootstrap("  Ana@MegaTravel.test  ", passwordHash, url)).toEqual(ok);
    const rows = await db.select().from(users);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ email, passwordHash, role: "administrador" });
    expect(await verifyPassword(password, rows[0].passwordHash)).toBe(true);
  });

  test("rotates and unlocks the same account while preserving the other administrator", async () => {
    const passwordHash = await hashPassword("original password fixture");
    expect(await adminBootstrap(email, passwordHash, url)).toEqual(ok);
    const [otherAdmin] = await db.insert(users).values({
      email: "other@megatravel.test",
      passwordHash,
      role: "administrador",
    }).returning();
    const [locked] = await db.update(users).set({
      role: "marketing",
      failedAttempts: 5,
      lockedUntil: new Date("2099-01-01T00:00:00Z"),
      updatedAt: new Date("2000-01-01T00:00:00Z"),
    }).where(eq(users.email, email)).returning();
    const password = "rotated password fixture";
    const newHash = await hashPassword(password);

    expect(await adminBootstrap(email, newHash, url)).toEqual(ok);
    const rows = await db.select().from(users);
    expect(rows).toHaveLength(2);
    expect(rows).toContainEqual(otherAdmin);
    const updated = rows.find((user) => user.id === locked.id)!;
    expect(updated).toMatchObject({
      email,
      passwordHash: newHash,
      role: "administrador",
      failedAttempts: 0,
      lockedUntil: null,
    });
    expect(updated.updatedAt.getTime()).toBeGreaterThan(locked.updatedAt.getTime());
    expect(await verifyPassword(password, updated.passwordHash)).toBe(true);
  });

  test("reports a database failure with only the SQLSTATE", async () => {
    const passwordHash = await hashPassword("preview password fixture");
    const withoutUsers = new URL(url);
    withoutUsers.searchParams.set("options", "-csearch_path=pg_catalog");

    expect(await adminBootstrap(email, passwordHash, withoutUsers.href)).toEqual({
      code: 1,
      stdout: "",
      stderr: "admin:bootstrap DATABASE_ERROR 42P01\n",
    });
  });
});
