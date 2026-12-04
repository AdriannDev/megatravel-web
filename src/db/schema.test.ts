import { execFileSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { eq, getTableColumns, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { getDb } from "./client";
import {
  airlines,
  contentState,
  countries,
  cruiseLines,
  departures,
  programCountries,
  programRelated,
  programs,
  promotions,
  sessions,
  settings,
  tourCatalog,
  users,
  zones,
} from "./schema";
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
  programs: ["id", "mtpe_code", "state", "title", "days", "nights", "retirement_lead_days", "zone_id", "cities", "is_cruise", "flight_label", "air_route", "meganet_url", "cafe_url", "featured_label", "origin", "notes_keep_in_mind", "notes_conditions", "embed_url", "cruise_line_id", "version"],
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
  zones: ["id", "name"],
  countries: ["id", "name", "iso2", "flag_key"],
  categories: ["id", "name"],
  airlines: ["id", "name", "iata", "color", "logo_key"],
  hotel_categories: ["id", "name"],
  program_countries: ["program_id", "country_id"],
  program_categories: ["program_id", "category_id"],
  program_airlines: ["program_id", "airline_id"],
  promotions: ["id", "label", "color", "starts_on", "ends_on"],
  origins: ["id", "name"],
  cruise_lines: ["id", "name"],
  tour_catalog: ["id", "name", "body", "amount"],
  program_related: ["program_id", "related_id", "position"],
};
const AUDIT_COLUMNS = ["created_at", "updated_at", "created_by", "updated_by"];

type ColumnRow = { column_name: string; data_type: string };

async function columnTypes(table: string): Promise<Record<string, string>> {
  const { rows } = await getDb().execute<ColumnRow>(
    sql`select column_name, data_type from information_schema.columns where table_schema = 'public' and table_name = ${table}`,
  );
  return Object.fromEntries(rows.map((row: ColumnRow) => [row.column_name, row.data_type]));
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

  expect(departureTypes.date).toBe("date");
  expect((await columnTypes("programs")).days).toBe("integer");
  expect(Object.keys(departureTypes).filter((column) => /return|regreso/.test(column))).toEqual([]);
});

test("the company's MTPE code is required and unique, with no sequence or default (R13)", async () => {
  // The old MTPE sequence (dropped by 0004) was the only one in public: ids are uuid.
  const { rows: sequences } = await getDb().execute(sql`select sequencename from pg_sequences where schemaname = 'public'`);
  const { rows: columns } = await getDb().execute<{ column_default: string | null; is_nullable: string }>(
    sql`select column_default, is_nullable from information_schema.columns where table_name = 'programs' and column_name = 'mtpe_code'`,
  );
  const insert = (mtpeCode: unknown) => getDb().execute(sql`insert into programs (mtpe_code, title, days, nights) values (${mtpeCode}, 'Perú', 8, 7)`);
  await insert(10038);

  expect(sequences).toEqual([]);
  expect(columns).toEqual([{ column_default: null, is_nullable: "NO" }]);
  expect(await constraintOf(insert(10038))).toBe("programs_mtpe_code_unique");
  await expect(getDb().execute(sql`insert into programs (title, days, nights) values ('Perú', 8, 7)`)).rejects.toMatchObject({
    cause: { code: "23502", column: "mtpe_code" },
  });
});

// Own database: the rollback changes the schema, and the other test files share TEST_DATABASE_URL.
test(
  "the 0004 rollback keeps existing codes, lets the old insert work and is re-applied by the next migrate (002 §6)",
  async () => {
    const name = `megatravel_test_rollback_${process.pid}`;
    const admin = drizzle({ connection: testDatabaseUrl });
    const own = new URL(testDatabaseUrl);
    own.pathname = `/${name}`;
    await admin.execute(sql.raw(`drop database if exists "${name}"`));
    await admin.execute(sql.raw(`create database "${name}"`));
    const db = drizzle({ connection: own.href });
    const down = readFileSync("drizzle/rollback/0004_mtpe_code_assigned.down.sql", "utf8").split("--> statement-breakpoint");
    const rollback = () =>
      db.transaction(async (tx) => {
        for (const statement of down) await tx.execute(sql.raw(statement));
      });
    const codes = () =>
      db.execute<{ mtpe_code: number }>(sql`select mtpe_code from programs order by mtpe_code`).then((r) => r.rows.map((row: { mtpe_code: number }) => row.mtpe_code));
    const seed = (...mtpeCodes: number[]) =>
      db.execute(sql.raw(`insert into programs (mtpe_code, title, days, nights) values ${mtpeCodes.map((c) => `(${c}, 'Perú', 8, 7)`).join(", ")}`));
    // The INSERT of the build before 0004 omits the code.
    const oldInsert = () =>
      db.execute<{ mtpe_code: number }>(sql`insert into programs (title, days, nights) values ('Chile', 6, 5) returning mtpe_code`).then((r) => r.rows[0].mtpe_code);
    // Back to the state after 0004, with no programs.
    const reset = async () => {
      await migrate(db, { migrationsFolder: "./drizzle" });
      await db.execute(sql`truncate programs cascade`);
    };
    const expectCleanAfter0004 = async () => {
      const { rows: sequences } = await db.execute(sql`select 1 from pg_sequences where schemaname = 'public'`);
      const { rows: functions } = await db.execute(sql`select proname from pg_proc where pronamespace = 'public'::regnamespace`);
      const { rows: triggers } = await db.execute(
        sql`select tgname from pg_trigger where tgrelid = '"public"."programs"'::regclass and not tgisinternal`,
      );
      const { rows: columns } = await db.execute(
        sql`select column_default from information_schema.columns where table_name = 'programs' and column_name = 'mtpe_code'`,
      );

      expect(columns).toEqual([{ column_default: null }]);
      expect(sequences).toEqual([]);
      expect(functions).toEqual([]);
      expect(triggers).toEqual([]);
    };
    try {
      await reset();
      await seed(10038, 20500);
      await rollback();
      const applied = await db.execute(sql`select 1 from drizzle.__drizzle_migrations`);

      expect(applied.rows).toHaveLength(4);
      expect(await oldInsert()).toBe(20501);
      // The new build keeps running until the app rollback and sends company codes: the old insert skips them.
      await seed(20502);
      expect(await oldInsert()).toBe(20503);
      expect(await codes()).toEqual([10038, 20500, 20501, 20502, 20503]);

      await migrate(db, { migrationsFolder: "./drizzle" });
      await expectCleanAfter0004();
      expect(await codes()).toEqual([10038, 20500, 20501, 20502, 20503]);

      // The highest code is the column's limit: the old insert wraps to the lowest free code instead of failing with 22003.
      await reset();
      await seed(1, 2147483647);
      await rollback();

      expect(await oldInsert()).toBe(2);
      expect(await codes()).toEqual([1, 2, 2147483647]);

      // A program created while the rollback runs: the rollback waits for it and the old insert does not reuse its code (23505).
      await reset();
      await seed(20500);
      const other = await db.$client.connect();
      try {
        await other.query("begin");
        await other.query("insert into programs (mtpe_code, title, days, nights) values (20501, 'Cuba', 5, 4)");
        const running = rollback();
        await vi.waitFor(async () => {
          const { rows } = await db.execute(sql`select 1 from pg_locks where relation = 'programs'::regclass and not granted`);
          expect(rows).toHaveLength(1);
        });
        await other.query("commit");
        await running;
      } finally {
        other.release();
      }

      expect(await oldInsert()).toBe(20502);
      expect(await codes()).toEqual([20500, 20501, 20502]);

      // After the rollback commits: conn 1 inserts the next sequence code explicitly (uncommitted) while conn 2 runs an old insert.
      await reset();
      await seed(20500);
      await rollback();
      const conn1 = await db.$client.connect();
      const conn2 = await db.$client.connect();
      let committed = false;
      try {
        await conn1.query("begin");
        await conn1.query("insert into programs (mtpe_code, title, days, nights) values (20501, 'Cuba', 5, 4)");
        const { rows } = await conn2.query<{ mtpe_code: number }>(
          "insert into programs (title, days, nights) values ('Chile', 6, 5) returning mtpe_code",
        );
        await conn1.query("commit");
        committed = true;

        expect(rows[0].mtpe_code).toBe(20502);
        expect(await codes()).toEqual([20500, 20501, 20502]);
      } finally {
        if (!committed) await conn1.query("rollback").catch(() => undefined);
        conn1.release();
        conn2.release();
      }

      // Re-applying 0004 after the concurrent window removes every rollback object without losing any code.
      await migrate(db, { migrationsFolder: "./drizzle" });
      await expectCleanAfter0004();
      expect(await codes()).toEqual([20500, 20501, 20502]);
    } finally {
      await db.$client.end();
      await admin.execute(sql.raw(`drop database "${name}"`));
      await admin.$client.end();
    }
  },
  30_000,
);

test("deleting a program deletes its departures, deleting a user keeps it", async () => {
  const [user] = await insertUser("ana@megatravel.test");
  const [first] = await getDb().insert(programs).values({ mtpeCode: 10001, title: "Perú", days: 8, nights: 7, createdBy: user.id }).returning();
  await getDb()
    .insert(departures)
    .values({ programId: first.id, date: "2027-03-01", quotaVisible: true, priceDouble: "1999.00" });

  expect(first).toMatchObject({ mtpeCode: 10001, state: "borrador", version: 1 });

  await getDb().delete(users).where(eq(users.id, user.id));
  expect((await getDb().select().from(programs).where(eq(programs.id, first.id)))[0].createdBy).toBeNull();
  await getDb().delete(programs).where(eq(programs.id, first.id));
  expect(await getDb().$count(departures)).toBe(0);
});

// beforeEach empties settings (truncate users cascade), so run the seed statement of migration 0001 again.
test("migration 0001 seeds settings as a single row with the Board defaults", async () => {
  const seed = readFileSync("drizzle/0001_catalog.sql", "utf8")
    .split("--> statement-breakpoint")
    .find((statement) => statement.includes('INSERT INTO "settings"'));
  expect(seed).toBeDefined();
  await getDb().execute(sql.raw(seed ?? ""));

  expect(await getDb().select().from(settings)).toMatchObject([{ id: 1, timezone: "America/Lima", quotaValidityHours: 48 }]);
  expect(await constraintOf(getDb().insert(settings).values({ id: 2 }))).toBe("settings_single_row");
});

const PROMOTION = { label: "Black Friday", color: "#E11D48", startsOn: "2027-11-26", endsOn: "2027-11-30" };

test("stores a promotion with label, hex color and a date range (R14)", async () => {
  const [promotion] = await getDb().insert(promotions).values(PROMOTION).returning();
  const types = await columnTypes("promotions");

  expect(promotion).toMatchObject(PROMOTION);
  expect([types.starts_on, types.ends_on]).toEqual(["date", "date"]);
  expect(await constraintOf(getDb().insert(promotions).values({ ...PROMOTION, color: "red" }))).toBe("promotions_color_hex");
  expect(await constraintOf(getDb().insert(promotions).values({ ...PROMOTION, endsOn: "2027-11-25" }))).toBe(
    "promotions_range_ordered",
  );
});

test("links programs to zones and departures to promotions; linked rows cannot be deleted", async () => {
  const [zone] = await getDb().insert(zones).values({ name: "Europa" }).returning();
  const [promotion] = await getDb().insert(promotions).values(PROMOTION).returning();
  const [program] = await getDb().insert(programs).values({ mtpeCode: 10001, title: "Perú", days: 8, nights: 7, zoneId: zone.id }).returning();
  const departure = { programId: program.id, date: "2027-03-01", quotaVisible: true, priceDouble: "1999.00" };
  await getDb().insert(departures).values({ ...departure, promotionId: promotion.id });

  const missing = "00000000-0000-0000-0000-000000000000";
  expect(await constraintOf(getDb().insert(departures).values({ ...departure, promotionId: missing }))).toBe(
    "departures_promotion_id_promotions_id_fk",
  );
  expect(await constraintOf(getDb().delete(zones))).toBe("programs_zone_id_zones_id_fk");
  expect(await constraintOf(getDb().delete(promotions))).toBe("departures_promotion_id_promotions_id_fk");
});

test("bridges: deleting a program drops its links; a linked country cannot be deleted", async () => {
  const [country] = await getDb().insert(countries).values({ name: "Turquía" }).returning();
  const [program] = await getDb().insert(programs).values({ mtpeCode: 10001, title: "Turquía", days: 10, nights: 9 }).returning();
  const link = { programId: program.id, targetId: country.id };
  await getDb().insert(programCountries).values(link);

  expect(await constraintOf(getDb().insert(programCountries).values(link))).toBe("program_countries_program_id_country_id_pk");
  expect(await constraintOf(getDb().insert(countries).values({ name: "Turquía" }))).toBe("countries_name_unique");
  expect(await constraintOf(getDb().delete(countries))).toBe("program_countries_country_id_countries_id_fk");
  await getDb().delete(programs);
  expect(await getDb().$count(programCountries)).toBe(0);
  expect(await getDb().$count(countries)).toBe(1);
});

test("spec 009: ISO and IATA codes are unique but optional; airline color is hex", async () => {
  await getDb().insert(countries).values([{ name: "Perú", iso2: "PE", flagKey: "flags/pe.svg" }, { name: "Chile" }, { name: "Bolivia" }]);
  await getDb().insert(airlines).values([{ name: "LATAM", iata: "LA", color: "#E3004F" }, { name: "Avianca" }, { name: "Iberia" }]);
  const types = await columnTypes("tour_catalog");

  expect(await constraintOf(getDb().insert(countries).values({ name: "Perú 2", iso2: "PE" }))).toBe("countries_iso2_unique");
  expect(await constraintOf(getDb().insert(airlines).values({ name: "LATAM 2", iata: "LA" }))).toBe("airlines_iata_unique");
  expect(await constraintOf(getDb().insert(airlines).values({ name: "Sky", color: "red" }))).toBe("airlines_color_hex");
  expect([(await columnTypes("countries")).iso2, (await columnTypes("airlines")).iata]).toEqual(["character", "character varying"]);
  const [tour] = await getDb().insert(tourCatalog).values({ name: "Tour Uros", body: "Lago Titicaca" }).returning();
  expect(tour.amount).toBeNull();
  expect(types.amount).toBe("numeric");
  expect(await constraintOf(getDb().insert(tourCatalog).values({ name: "Tour Uros", body: "" }))).toBe("tour_catalog_name_unique");
});

test("spec 009: a cruise line in use cannot be deleted", async () => {
  const [line] = await getDb().insert(cruiseLines).values({ name: "MSC" }).returning();
  await getDb().insert(programs).values({ mtpeCode: 10001, title: "Caribe", days: 8, nights: 7, isCruise: true, cruiseLineId: line.id });

  expect(await constraintOf(getDb().delete(cruiseLines))).toBe("programs_cruise_line_id_cruise_lines_id_fk");
});

test("spec 009: related programs are unique pairs, never self, and drop with either program", async () => {
  const [a, b, c] = await getDb()
    .insert(programs)
    .values(["Perú", "Chile", "Bolivia"].map((title, index) => ({ mtpeCode: 10001 + index, title, days: 8, nights: 7 })))
    .returning();
  await getDb().insert(programRelated).values([
    { programId: a.id, relatedId: b.id, position: 0 },
    { programId: a.id, relatedId: c.id, position: 1 },
    { programId: c.id, relatedId: a.id, position: 0 },
  ]);

  expect(await constraintOf(getDb().insert(programRelated).values({ programId: a.id, relatedId: b.id, position: 2 }))).toBe(
    "program_related_program_id_related_id_pk",
  );
  expect(await constraintOf(getDb().insert(programRelated).values({ programId: b.id, relatedId: b.id, position: 0 }))).toBe(
    "program_related_not_self",
  );
  await getDb().delete(programs).where(eq(programs.id, b.id));
  expect(await getDb().select({ relatedId: programRelated.relatedId }).from(programRelated).where(eq(programRelated.programId, a.id))).toEqual([
    { relatedId: c.id },
  ]);
  await getDb().delete(programs).where(eq(programs.id, a.id));
  expect(await getDb().$count(programRelated)).toBe(0);
});

// catalog.ts and taxonomy.ts import each other: each must load as the first module without a TDZ error.
test.each(["./schema.ts", "./schema/catalog.ts", "./schema/taxonomy.ts"])("%s loads as entry module", (path) => {
  const url = new URL(path, import.meta.url).href;
  expect(() => execFileSync(process.execPath, ["--no-warnings", "-e", `await import(${JSON.stringify(url)})`], { stdio: "pipe" })).not.toThrow();
});
