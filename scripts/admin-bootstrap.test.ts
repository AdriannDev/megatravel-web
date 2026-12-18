import { eq, sql } from "drizzle-orm";
import { beforeAll, beforeEach, describe, expect, test } from "vitest";
import { cmsAuditEvents, sessions, users } from "../src/db/schema";
import { registerTestSchema } from "../src/db/test-schema";
import { hashPassword, verifyPassword } from "../src/lib/auth/password";
import { runNpmScript } from "./run-npm-script-test";

const email = "ana@megatravel.test";
const ok = { code: 0, stdout: "admin:bootstrap ok\n", stderr: "" };
const previewPassword = "preview password fixture";
let previewHash: string;

beforeAll(async () => {
  previewHash = await hashPassword(previewPassword);
});

function adminBootstrap(
  email?: string,
  passwordHash?: string,
  databaseUrl?: string,
  environment = "develop",
  args: string[] = [],
) {
  return runNpmScript(["run", "--silent", "admin:bootstrap", "--", ...args], {
    ADMIN_BOOTSTRAP_EMAIL: email,
    ADMIN_BOOTSTRAP_PASSWORD_HASH: passwordHash,
    DATABASE_URL: databaseUrl,
    RAILWAY_ENVIRONMENT_NAME: environment,
  });
}

test("skips when either variable is absent or empty without a database URL", async () => {
  const skipped = { code: 0, stdout: "admin:bootstrap skipped\n", stderr: "" };

  const [bothAbsent, absentEmail, emptyEmail, absentHash, emptyHash] = await Promise.all([
    adminBootstrap(),
    adminBootstrap(undefined, previewHash),
    adminBootstrap("", previewHash),
    adminBootstrap(email),
    adminBootstrap(email, ""),
  ]);

  expect(bothAbsent).toEqual(skipped);
  expect(absentEmail).toEqual(skipped);
  expect(emptyEmail).toEqual(skipped);
  expect(absentHash).toEqual(skipped);
  expect(emptyHash).toEqual(skipped);
});

test("refuses production with valid credentials and no database URL", async () => {
  expect(await adminBootstrap(email, previewHash, undefined, "production")).toEqual({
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
    expect(await adminBootstrap("invalid-email", previewHash, url)).toEqual({
      code: 1,
      stdout: "",
      stderr: "admin:bootstrap INVALID_EMAIL\n",
    });
    expect(await db.$count(users)).toBe(0);
  });

  test("rejects a PHC hash with different Argon2 parameters without creating a row", async () => {
    expect(await adminBootstrap(email, previewHash.replace("t=2", "t=3"), url)).toEqual({
      code: 1,
      stdout: "",
      stderr: "admin:bootstrap INVALID_HASH\n",
    });
    expect(await db.$count(users)).toBe(0);
  });

  test("creates an Administrador with a normalized email and a verifiable hash", async () => {
    expect(await adminBootstrap("  Ana@MegaTravel.test  ", previewHash, url)).toEqual(ok);
    const rows = await db.select().from(users);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ email, passwordHash: previewHash, role: "administrador" });
    expect(await verifyPassword(previewPassword, rows[0].passwordHash)).toBe(true);
  });

  test("a repeated pre-deploy preserves CMS-managed role, activation, password and sessions", async () => {
    const [managed] = await db.insert(users).values({
      email, passwordHash: previewHash, role: "marketing", active: false, mustChangePassword: true,
      failedAttempts: 5, lockedUntil: new Date("2099-01-01T00:00:00Z"),
    }).returning();
    const [prior] = await db.insert(sessions).values({
      id: "a".repeat(64), userId: managed.id, expiresAt: new Date("2099-01-01T00:00:00Z"),
    }).returning();
    const otherHash = await hashPassword("other preview fixture");
    const result = await adminBootstrap(email, otherHash, url);
    expect(result.code).toBe(0);
    expect(result.stderr).toBe("");
    expect(await db.select().from(users)).toEqual([managed]);
    expect(await db.select().from(sessions)).toEqual([prior]);
    expect(await db.$count(cmsAuditEvents, eq(cmsAuditEvents.entityId, managed.id))).toBe(0);
  });

  test("explicit recovery reactivates and unlocks the same account and revokes its sessions", async () => {
    const passwordHash = previewHash;
    const [account] = await db.insert(users).values({ email, passwordHash, role: "marketing" }).returning();
    const [otherAdmin] = await db.insert(users).values({
      email: "other@megatravel.test",
      passwordHash,
      role: "administrador",
    }).returning();
    const [locked] = await db.update(users).set({
      role: "marketing",
      active: false,
      mustChangePassword: true,
      failedAttempts: 5,
      lockedUntil: new Date("2099-01-01T00:00:00Z"),
      updatedAt: new Date("2000-01-01T00:00:00Z"),
    }).where(eq(users.email, email)).returning();
    await db.insert(sessions).values([
      { id: "a".repeat(64), userId: account.id, expiresAt: new Date("2099-01-01T00:00:00Z") },
      { id: "b".repeat(64), userId: otherAdmin.id, expiresAt: new Date("2099-01-01T00:00:00Z") },
    ]);
    const newHash = await hashPassword("rotated password fixture");

    expect(await adminBootstrap(email, newHash, url, "develop", ["--recover"])).toEqual(ok);
    const rows = await db.select().from(users);
    expect(rows).toHaveLength(2);
    expect(rows).toContainEqual(otherAdmin);
    const updated = rows.find((user) => user.id === locked.id)!;
    expect(updated).toMatchObject({
      email,
      passwordHash: newHash,
      role: "administrador",
      active: true,
      mustChangePassword: false,
      failedAttempts: 0,
      lockedUntil: null,
    });
    expect(updated.updatedAt.getTime()).toBeGreaterThan(locked.updatedAt.getTime());
    expect(await db.select({ userId: sessions.userId }).from(sessions)).toEqual([{ userId: otherAdmin.id }]);
    expect(await db.select().from(cmsAuditEvents).where(eq(cmsAuditEvents.entityId, account.id))).toMatchObject([
      { actor: "admin-bootstrap", entity: "user", entityId: account.id, action: "recuperacion" },
    ]);
  });

  test("reports a database failure with only the SQLSTATE", async () => {
    const withoutUsers = new URL(url);
    withoutUsers.searchParams.set("options", "-csearch_path=pg_catalog");

    expect(await adminBootstrap(email, previewHash, withoutUsers.href)).toEqual({
      code: 1,
      stdout: "",
      stderr: "admin:bootstrap DATABASE_ERROR 42P01\n",
    });
  });
});
