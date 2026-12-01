import { createHash, randomBytes } from "node:crypto";
import { eq, getTableColumns, sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { getDb } from "./client";
import { contentState, departures, programs, sessions, settings, users } from "./schema";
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

const CATALOG_COLUMNS: Record<string, string[]> = {
  programs: ["id", "mtpe_code", "state", "title", "days", "nights", "retirement_lead_days", "zone_id", "cities", "is_cruise", "flight_label", "air_route", "meganet_url", "cafe_url", "featured_label", "origin", "notes_keep_in_mind", "notes_conditions", "embed_url", "version"],
  departures: ["id", "program_id", "date", "quota", "quota_visible", "last_seats", "last_seats_threshold", "price_double", "price_previous", "state", "promotion_id", "quota_reviewed_at", "version"],
  program_rates: ["id", "program_id", "label", "amount", "position"],
  supplements: ["id", "program_id", "label", "amount", "position"],
  itinerary_days: ["id", "program_id", "day", "title", "body"],
  program_list_items: ["id", "program_id", "kind", "body", "position"],
  program_hotels: ["id", "program_id", "country", "city", "hotel", "hotel_category", "position"],
  optional_tours: ["id", "program_id", "name", "body", "amount", "position"],
  quota_history: ["id", "departure_id", "old_quota", "new_quota", "changed_at", "source", "actor"],
  state_changes: ["id", "entity", "entity_id", "from_state", "to_state", "reason", "source", "actor", "changed_at"],
  settings: ["id", "timezone", "quota_validity_hours", "notes_keep_in_mind_template", "notes_conditions_template", "whatsapp", "legal_notice"],
};
const AUDIT_COLUMNS = ["created_at", "updated_at", "created_by", "updated_by"];

type ColumnRow = { column_name: string; data_type: string };

async function columnTypes(table: string): Promise<Record<string, string>> {
  const { rows } = await getDb().execute<ColumnRow>(
    sql`select column_name, data_type from information_schema.columns where table_schema = 'public' and table_name = ${table}`,
  );
  return Object.fromEntries(rows.map((row: ColumnRow) => [row.column_name, row.data_type]));
}

function insertProgram(title = "Europa clásica") {
  return getDb().insert(programs).values({ title, days: 14, nights: 13 }).returning();
}

test.each(Object.entries(CATALOG_COLUMNS))("creates catalog table %s with its columns", async (table, columns) => {
  expect(Object.keys(await columnTypes(table)).sort()).toEqual([...columns, ...AUDIT_COLUMNS].sort());
});

test("uses only the states borrador, publicado and retirado", async () => {
  const { rows } = await getDb().execute<{ values: string[] }>(
    sql`select enum_range(null::content_state)::text[] as values`,
  );

  expect(contentState.enumValues).toEqual(["borrador", "publicado", "retirado"]);
  expect(rows[0].values).toEqual(["borrador", "publicado", "retirado"]);
});

test("stores the departure date without time and no return date (R17)", async () => {
  const departureTypes = await columnTypes("departures");
  const programTypes = await columnTypes("programs");

  expect(departureTypes.date).toBe("date");
  expect(programTypes.days).toBe("integer");
  expect(Object.keys(departureTypes).filter((column) => /return|regreso/.test(column))).toEqual([]);
});

test("assigns increasing MTPE codes from mtpe_code_seq, starting at 10001", async () => {
  const { rows } = await getDb().execute<{ start_value: string }>(
    sql`select start_value from pg_sequences where sequencename = 'mtpe_code_seq'`,
  );
  const [first] = await insertProgram();
  const [second] = await insertProgram("Turquía");

  expect(rows[0].start_value).toBe("10001");
  expect(second.mtpeCode).toBeGreaterThan(first.mtpeCode);
  expect(first).toMatchObject({ state: "borrador", version: 1, cities: [], notesKeepInMind: "" });
});

test("deleting a program deletes its departures; deleting a user keeps the content", async () => {
  const [user] = await insertUser("ana@megatravel.test");
  const [program] = await getDb()
    .insert(programs)
    .values({ title: "Perú", days: 8, nights: 7, createdBy: user.id })
    .returning();
  await getDb()
    .insert(departures)
    .values({ programId: program.id, date: "2027-03-01", quotaVisible: true, priceDouble: "1999.00" });

  await getDb().delete(users).where(eq(users.id, user.id));
  expect((await getDb().select().from(programs))[0].createdBy).toBeNull();

  await getDb().delete(programs).where(eq(programs.id, program.id));
  expect(await getDb().$count(departures)).toBe(0);
});

test("keeps settings as a single row with the Board defaults", async () => {
  await getDb().insert(settings).values({}).onConflictDoNothing();
  const [row] = await getDb().select().from(settings);

  expect(row).toMatchObject({ id: 1, timezone: "America/Lima", quotaValidityHours: 48 });
  expect(await constraintOf(getDb().insert(settings).values({ id: 2 }))).toBe("settings_single_row");
});

test("rejects a manual state change without a reason", async () => {
  const insert = getDb().execute(
    sql`insert into state_changes (entity, entity_id, from_state, to_state, reason, source, actor)
        values ('program', gen_random_uuid(), 'publicado', 'retirado', '  ', 'manual', 'ana')`,
  );

  expect(await constraintOf(insert)).toBe("state_changes_manual_reason");
});
