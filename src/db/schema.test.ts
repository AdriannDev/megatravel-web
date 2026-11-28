import { createHash, randomBytes } from "node:crypto";
import { eq, getTableColumns, sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { getDb } from "./client";
import { sessions, users } from "./schema";
import { hashPassword, verifyPassword } from "../lib/auth/password";

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (!testDatabaseUrl) {
  throw new Error("TEST_DATABASE_URL is required for database tests");
}

const PASSWORD = "correct horse battery staple";
let PASSWORD_HASH: string;

// Well-formed shape: 16-byte salt (22 chars) and 32-byte tag (43 chars), canonical unpadded base64.
const PREFIX = "$argon2id$v=19$m=19456,t=2,p=1$";
const SALT = "c2FsdHNhbHRzYWx0c2FsdA";
const TAG = "aGFzaGhhc2hoYXNoaGFzaGhhc2hoYXNoaGFzaGhhc2g";
const INVALID_PHC_HASHES = [
  "plain-password",
  "$argon2id$",
  PREFIX,
  `${PREFIX}c2FsdA$aGFzaA`, // round 1: 4-byte salt
  `$argon2i$v=19$m=19456,t=2,p=1$${SALT}$${TAG}`,
  `$argon2id$v=19$m=65536,t=3,p=4$${SALT}$${TAG}`, // not the ADR-003 parameters
  `${PREFIX}c2FsdHNhbHRzY$${TAG}`, // round 2: 13-char salt
  `${PREFIX}${SALT}h$${TAG}`, // 23-char salt
  `${PREFIX}${SALT}==$${TAG}`, // padded salt
  `${PREFIX}c2FsdHNhbHRzYWx0c2FsdB$${TAG}`, // non-canonical last salt char
  `${PREFIX}${SALT}$${TAG.slice(0, -1)}h`, // non-canonical last tag char
  `${PREFIX}${SALT}$${TAG.slice(0, -4)}`, // short tag
  `${PREFIX}${SALT.replace("c2", "c-")}$${TAG}`, // base64url alphabet
];

beforeAll(async () => {
  PASSWORD_HASH = await hashPassword(PASSWORD);
  vi.stubEnv("DATABASE_URL", testDatabaseUrl);
  await migrate(getDb(), { migrationsFolder: "./drizzle" });
});

beforeEach(async () => {
  await getDb().execute(sql`truncate ${users} cascade`);
});

afterAll(async () => {
  try {
    await getDb().$client.end();
  } finally {
    vi.unstubAllEnvs();
  }
});

function insertUser(email: string) {
  return getDb()
    .insert(users)
    .values({ email, passwordHash: PASSWORD_HASH, role: "marketing" })
    .returning();
}

function constraintOf(promise: Promise<unknown>) {
  return promise.then(
    () => undefined,
    (error: { cause?: { constraint?: string } }) => error.cause?.constraint,
  );
}

test("stores and reads back one user and one session", async () => {
  const [user] = await insertUser("ana@megatravel.test");
  const token = randomBytes(32).toString("base64url");
  const id = createHash("sha256").update(token).digest("hex");
  const expiresAt = new Date(Date.now() + 8 * 3600_000);

  await getDb().insert(sessions).values({ id, userId: user.id, expiresAt });
  const [session] = await getDb().select().from(sessions);

  expect(user).toMatchObject({ role: "marketing", failedAttempts: 0, lockedUntil: null });
  expect(user.createdAt).toBeInstanceOf(Date);
  expect(session).toMatchObject({ id, userId: user.id, expiresAt });
  expect(session.id).not.toBe(token);
});

test("keeps only the allowed columns: no plain password or token", () => {
  expect(Object.keys(getTableColumns(users)).sort()).toEqual(
    ["createdAt", "email", "failedAttempts", "id", "lockedUntil", "passwordHash", "role", "updatedAt"],
  );
  expect(Object.keys(getTableColumns(sessions)).sort()).toEqual(
    ["createdAt", "expiresAt", "id", "userId"],
  );
});

test("rejects a repeated email in any letter case", async () => {
  await insertUser("ana@megatravel.test");

  expect(await constraintOf(insertUser("ana@megatravel.test"))).toBe("users_email_unique");
  expect(await constraintOf(insertUser("Ana@MegaTravel.test"))).toBe("users_email_lowercase");
  expect(await getDb().$count(users)).toBe(1);
});

test("stores a generated argon2id hash that still verifies", async () => {
  await insertUser("ana@megatravel.test");
  const [{ passwordHash }] = await getDb().select({ passwordHash: users.passwordHash }).from(users);

  expect(await verifyPassword(PASSWORD, passwordHash)).toBe(true);
});

test.each(INVALID_PHC_HASHES)("rejects a password hash that is not a full argon2id PHC: %s", async (passwordHash) => {
  const insert = getDb()
    .insert(users)
    .values({ email: "eva@megatravel.test", passwordHash, role: "producto" });

  expect(await constraintOf(insert)).toBe("users_password_hash_phc");
});

test("rejects a session id that is not a SHA-256 hex digest", async () => {
  const [user] = await insertUser("ana@megatravel.test");
  const insert = getDb()
    .insert(sessions)
    .values({ id: "raw-token", userId: user.id, expiresAt: new Date() });

  expect(await constraintOf(insert)).toBe("sessions_id_sha256_hex");
});

test("deleting a user deletes their sessions", async () => {
  const [user] = await insertUser("ana@megatravel.test");
  const id = createHash("sha256").update("token").digest("hex");
  await getDb().insert(sessions).values({ id, userId: user.id, expiresAt: new Date() });

  await getDb().delete(users).where(eq(users.id, user.id));

  expect(await getDb().$count(sessions)).toBe(0);
});
