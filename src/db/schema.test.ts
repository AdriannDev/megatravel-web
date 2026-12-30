import { execFileSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { eq, getTableColumns, sql } from "drizzle-orm";
import { beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import { resolveBookingListItem } from "../lib/operations/booking-lists";
import { getDb } from "./client";
import { createTestSchema, registerTestSchema } from "./test-schema";
import {
  airlines,
  bannerSlides,
  banners,
  blogPosts,
  blogSyncRuns,
  contentState,
  countries,
  cruiseLines,
  departures,
  mediaAssets,
  mediaVideoUploads,
  programCountries,
  programMedia,
  programRelated,
  programZones,
  programs,
  promotions,
  sessions,
  settings,
  stateChangeSource,
  tourCatalog,
  users,
  zones,
} from "./schema";
import { hashPassword, verifyPassword } from "../lib/auth/password";

registerTestSchema();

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
});

beforeEach(async () => {
  await getDb().execute(sql`truncate ${users} cascade`);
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
    ["active", "consolidatedColumns", "createdAt", "displayName", "email", "failedAttempts", "id", "lastLoginAt", "lockedUntil",
      "mustChangePassword", "passwordHash", "role", "updatedAt"],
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

test("accepts the ventas and reservas roles", async () => {
  const inserted = await getDb()
    .insert(users)
    .values([
      { email: "ventas@megatravel.test", passwordHash: PASSWORD_HASH, role: "ventas" },
      { email: "reservas@megatravel.test", passwordHash: PASSWORD_HASH, role: "reservas" },
    ])
    .returning({ role: users.role });

  expect(inserted.map(({ role }) => role).sort()).toEqual(["reservas", "ventas"]);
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
  programs: ["id", "mtpe_code", "state", "title", "days", "nights", "destination_id", "destination", "category_id", "tier", "cities", "flight_label", "flight_label_typed", "air_route", "booking_url", "description_url", "reel_url", "reel_caption", "origin", "hotel_notes", "rate_notes", "supplement_notes", "use_global_conditions", "legal_notice", "related_subtitle", "embed_url", "cruise_line_id", "new_badge_enabled", "new_badge_label", "new_badge_ends_on", "version"],
  departures: ["id", "program_id", "date", "retirement_lead_days", "price_condition", "priority", "quota", "quota_visible", "last_seats", "price_double", "price_previous", "state", "promotion_id", "version"],
  program_rates: ["id", "program_id", "label", "amount", "position"],
  supplements: ["id", "program_id", "label", "amount", "position"],
  itinerary_days: ["id", "program_id", "day", "title", "body"],
  program_list_items: ["id", "program_id", "kind", "body", "position"],
  program_hotels: ["id", "program_id", "country", "city", "hotel", "hotel_category", "position"],
  optional_tours: ["id", "program_id", "name", "body", "amount", "position", "media_asset_id"],
  quota_history: ["id", "departure_id", "old_quota", "new_quota", "changed_at", "source", "actor"],
  state_changes: ["id", "entity", "entity_id", "from_state", "to_state", "reason", "source", "actor", "changed_at"],
  settings: ["id", "timezone", "contact_label", "default_conditions", "default_hotel_notes", "default_rate_notes", "default_supplement_notes", "whatsapp", "legal_notice", "general_terms_url", "version"],
  zones: ["id", "name"],
  destinations: ["id", "name"],
  countries: ["id", "name", "iso2", "flag_key", "cities"],
  categories: ["id", "name"],
  airlines: ["id", "name", "iata", "color", "logo_key", "logo_bg"],
  hotel_categories: ["id", "name"],
  program_countries: ["program_id", "country_id"],
  program_airlines: ["program_id", "airline_id"],
  promotions: ["id", "name", "label", "color", "starts_on", "ends_on", "style", "design", "version"],
  origins: ["id", "name"],
  cruise_lines: ["id", "name"],
  tour_catalog: ["id", "name", "body", "amount", "city", "media_asset_id"],
  program_related: ["program_id", "related_id", "position"],
  media_assets: ["id", "folder", "kind", "source", "object_key", "external_url", "mime_type", "bytes", "width", "height", "sha256", "title", "alt", "tags"],
  program_media: ["id", "program_id", "media_asset_id", "slot", "position", "caption"],
  banners: ["id", "slot", "title", "alt", "subtitle", "media_asset_id", "mobile_media_asset_id", "link_url", "eyebrow", "button_label", "countdown_enabled", "countdown_ends_at", "popup_format", "popup_kind", "popup_frequency", "popup_delay_seconds", "starts_on", "ends_on", "position", "state", "version"],
  banner_slides: ["id", "banner_id", "position", "media_asset_id", "eyebrow", "title", "message", "link_url", "button_label"],
  blog_posts: ["id", "guid", "title", "summary", "category", "article_url", "image_key", "published_at", "position", "synced_at"],
  blog_sync_runs: ["id", "status", "source", "actor", "items_count", "error_code", "ran_at"],
  departure_operations: ["departure_id", "type", "op_state", "state_reason", "initial_quota", "last_seats_threshold", "internal_price", "air_lead_days", "pt_lead_days", "pt", "pt_qty", "version"],
  quota_movements: ["id", "departure_id", "kind", "delta", "reason", "origin"],
  operation_deadlines: ["id", "departure_id", "label", "due_on", "resolution", "closed_at", "closed_by", "version"],
  bookings: ["id", "departure_id", "advisor", "advisor_id", "agency", "agency_id", "agency_city", "external_id", "booked_on", "status", "kind", "held_seats", "reservation_status", "cancel_reason", "cancelled_at", "cancelled_by", "version"],
  passengers: ["id", "booking_id", "name", "title", "birth_date", "passport", "passport_expires", "passport_status", "room", "assist_card", "document", "observations", "advisor", "status", "cancel_reason", "cancelled_at", "cancelled_by", "version"],
  passenger_documents: ["id", "passenger_id", "type", "number", "expires_on", "status", "version"],
  operation_notes: ["id", "departure_id", "body"],
  operation_attachments: ["id", "departure_id", "storage_key", "name", "mime", "bytes", "width", "height"],
  operation_audit: ["id", "entity", "entity_id", "action", "actor", "at", "before", "after"],
  alert_reads: ["user_id", "alert_key", "read_at"],
};
const AUDIT_COLUMNS = ["created_at", "updated_at", "created_by", "updated_by"];

type ColumnRow = { column_name: string; data_type: string };

async function columnTypes(table: string, db: Pick<ReturnType<typeof getDb>, "execute"> = getDb()): Promise<Record<string, string>> {
  const { rows } = await db.execute<ColumnRow>(
    sql`select column_name, data_type from information_schema.columns where table_schema = current_schema() and table_name = ${table}`,
  );
  return Object.fromEntries(rows.map((row: ColumnRow) => [row.column_name, row.data_type]));
}

test.each(Object.entries(CATALOG_COLUMNS))("creates catalog table %s with its columns", async (table, columns) => {
  expect(Object.keys(await columnTypes(table)).sort()).toEqual([...columns, ...AUDIT_COLUMNS].sort());
});

test.each(["agencies", "advisors"])("creates booking list table %s with its columns", async (table) => {
  expect(Object.keys(await columnTypes(table)).sort()).toEqual(["id", "name", "normalized_key"]);
});

test("024 R6: rejects an invalid program tier at the database boundary", async () => {
  expect(await constraintOf(getDb().execute(sql`
    INSERT INTO programs (mtpe_code, title, days, nights, tier) VALUES (10016, 'Circuito', 5, 4, 'superior')
  `))).toBe("programs_tier_valid");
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
  // The old MTPE sequence (dropped by 0004) was the only one in the schema: ids are uuid.
  // Catalog queries filter by current_schema(): suites running in parallel share the cluster.
  const { rows: sequences } = await getDb().execute(sql`select sequencename from pg_sequences where schemaname = current_schema()`);
  const { rows: columns } = await getDb().execute<{ column_default: string | null; is_nullable: string }>(
    sql`select column_default, is_nullable from information_schema.columns where table_schema = current_schema() and table_name = 'programs' and column_name = 'mtpe_code'`,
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

// A schema of its own (shared helper), and a copy of drizzle/ whose journal keeps only the first `migrations` entries.
function ownSchema(migrations: number) {
  const fixture = createTestSchema();
  const migrationsFolder = mkdtempSync(`${tmpdir()}/megatravel-migrations-`);
  cpSync("drizzle", migrationsFolder, { recursive: true });
  const journal = JSON.parse(readFileSync("drizzle/meta/_journal.json", "utf8")) as { entries: { tag: string }[] };
  const limitJournal = (count: number) =>
    writeFileSync(`${migrationsFolder}/meta/_journal.json`, JSON.stringify({ ...journal, entries: journal.entries.slice(0, count) }));
  limitJournal(migrations);
  const migrateNext = async () => {
    limitJournal(migrations + 1);
    await fixture.migrate(migrationsFolder);
  };
  const dispose = async () => {
    try {
      await fixture.drop();
    } finally {
      rmSync(migrationsFolder, { recursive: true, force: true });
    }
  };
  return { ...fixture, migrationsFolder, migrateNext, dispose };
}

test("0015 backfills legacy travel fields once, validates new labels and rolls back without rewriting audit history", async () => {
  const { db, create, migrate, migrateNext, migrationsFolder, rewriteSql, dispose } = ownSchema(15);
  try {
    await create();
    await migrate(migrationsFolder);
    await db.execute(sql`
      INSERT INTO zones (name) VALUES ('Destino compartido');
      INSERT INTO destinations (name) VALUES ('Destino compartido');
      INSERT INTO categories (name) VALUES ('Categoría previa');
      INSERT INTO programs (mtpe_code, state, title, days, nights, destination_id, flight_label, version)
      SELECT 21001, 'publicado', 'Programa', 2, 1, id, E'  INCLÚYE\t VUELO ', 8 FROM destinations;
      INSERT INTO programs (mtpe_code, state, title, days, nights, category_id, flight_label)
      SELECT 21002, 'retirado', 'Retirado', 2, 1, id, 'Sujeto a confirmación' FROM categories;
      INSERT INTO programs (mtpe_code, title, days, nights) VALUES (21003, 'Borrador', 2, 1)
    `);
    await migrateNext();

    const fields = () => db.execute(sql`
      SELECT p.mtpe_code, p.destination, p.flight_label_typed, p.version, z.name AS zone
      FROM programs p LEFT JOIN program_zones pz ON pz.program_id = p.id
      LEFT JOIN zones z ON z.id = pz.zone_id ORDER BY p.mtpe_code
    `);
    const eventCount = async () => (await db.execute(sql`
      SELECT count(*)::int AS count FROM cms_audit_events WHERE actor = 'migration-021'
    `)).rows[0]?.count;
    const expanded = [
      { mtpe_code: 21001, destination: "Destino compartido", flight_label_typed: "Vuelo incluido", version: 9, zone: "Destino compartido" },
      { mtpe_code: 21002, destination: null, flight_label_typed: null, version: 2, zone: null },
      { mtpe_code: 21003, destination: null, flight_label_typed: null, version: 1, zone: null },
    ];
    expect((await fields()).rows).toEqual(expanded);
    expect(await eventCount()).toBe(2);

    const migration = readFileSync("drizzle/0015_program_adjustments_expand.sql", "utf8");
    const backfill = migration.split("--> statement-breakpoint").at(-1)!;
    await db.execute(sql.raw(rewriteSql(backfill)));
    expect((await fields()).rows).toEqual(expanded);
    expect(await eventCount()).toBe(2);
    expect(await constraintOf(db.execute(sql`
      UPDATE programs SET flight_label_typed = 'vuelo incluido' WHERE mtpe_code = 21001
    `))).toBe("programs_flight_label_typed_valid");

    const rollback = readFileSync("drizzle/rollback/0015_program_adjustments_expand.down.sql", "utf8");
    await db.transaction(async (tx) => {
      for (const statement of rollback.split("--> statement-breakpoint")) {
        await tx.execute(sql.raw(rewriteSql(statement)));
      }
    });
    expect(await columnTypes("programs", db)).not.toHaveProperty("flight_label_typed");
    expect((await db.execute(sql`SELECT * FROM program_zones`)).rows).toEqual([]);
    expect(await eventCount()).toBe(4);

    await migrateNext();
    expect((await fields()).rows).toEqual([
      { ...expanded[0], version: 10 },
      { ...expanded[1], version: 3 },
      expanded[2],
    ]);
    expect(await eventCount()).toBe(6);
  } finally {
    await dispose();
  }
}, 60_000);

// Own schema: the rollback changes the schema, and the other test files share TEST_DATABASE_URL.
test(
  "the 0004 rollback keeps existing codes, lets the old insert work and is re-applied by the next migrate (002 §6)",
  async () => {
    // The 0004 rollback applies only while 0004 is the latest migration: migrate from a copy whose journal ends at 0004.
    const { db, create, migrate: migrateFixture, rewriteSql, migrationsFolder, dispose } = ownSchema(5);
    const down = readFileSync("drizzle/rollback/0004_mtpe_code_assigned.down.sql", "utf8").split("--> statement-breakpoint");
    const rollback = () =>
      db.transaction(async (tx) => {
        for (const statement of down) await tx.execute(sql.raw(rewriteSql(statement)));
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
      await migrateFixture(migrationsFolder);
      await db.execute(sql`truncate programs cascade`);
    };
    const expectCleanAfter0004 = async () => {
      const { rows: sequences } = await db.execute(sql`select 1 from pg_sequences where schemaname = current_schema()`);
      const { rows: functions } = await db.execute(sql`select proname from pg_proc where pronamespace = to_regnamespace(current_schema())`);
      const { rows: triggers } = await db.execute(
        sql`select tgname from pg_trigger where tgrelid = 'programs'::regclass and not tgisinternal`,
      );
      const { rows: columns } = await db.execute(
        sql`select column_default from information_schema.columns
          where table_schema = current_schema() and table_name = 'programs' and column_name = 'mtpe_code'`,
      );

      expect(columns).toEqual([{ column_default: null }]);
      expect(sequences).toEqual([]);
      expect(functions).toEqual([]);
      expect(triggers).toEqual([]);
    };
    try {
      await create();
      await reset();
      await seed(10038, 20500);
      await rollback();
      const applied = await db.execute(sql.raw(rewriteSql('select 1 from "drizzle"."__drizzle_migrations"')));

      expect(applied.rows).toHaveLength(4);
      expect(await oldInsert()).toBe(20501);
      // The new build keeps running until the app rollback and sends company codes: the old insert skips them.
      await seed(20502);
      expect(await oldInsert()).toBe(20503);
      expect(await codes()).toEqual([10038, 20500, 20501, 20502, 20503]);

      await migrateFixture(migrationsFolder);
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
      await migrateFixture(migrationsFolder);
      await expectCleanAfter0004();
      expect(await codes()).toEqual([20500, 20501, 20502]);
    } finally {
      await dispose();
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

  expect(await getDb().select().from(settings)).toMatchObject([{ id: 1, timezone: "America/Lima" }]);
  expect(await constraintOf(getDb().insert(settings).values({ id: 2 }))).toBe("settings_single_row");
});

const PROMOTION = { name: "Black Friday 2027", label: "Black Friday", color: "#E11D48", startsOn: "2027-11-26", endsOn: "2027-11-30" };

test("stores a promotion with label, hex color and a date range (R14)", async () => {
  const [promotion] = await getDb().insert(promotions).values(PROMOTION).returning();
  const types = await columnTypes("promotions");

  expect(promotion).toMatchObject(PROMOTION);
  expect([types.starts_on, types.ends_on]).toEqual(["date", "date"]);
  const [undated] = await getDb().insert(promotions).values({ ...PROMOTION, startsOn: null, endsOn: null }).returning();
  expect(undated).toMatchObject({ startsOn: null, endsOn: null });
  expect(await constraintOf(getDb().insert(promotions).values({ ...PROMOTION, color: "red" }))).toBe("promotions_color_hex");
  expect(await constraintOf(getDb().insert(promotions).values({ ...PROMOTION, endsOn: "2027-11-25" }))).toBe(
    "promotions_range_ordered",
  );
});

test("links programs to zones and departures to promotions; linked rows cannot be deleted", async () => {
  const [zone] = await getDb().insert(zones).values({ name: "Europa" }).returning();
  const [promotion] = await getDb().insert(promotions).values(PROMOTION).returning();
  const [program] = await getDb().insert(programs).values({ mtpeCode: 10001, title: "Perú", days: 8, nights: 7 }).returning();
  await getDb().insert(programZones).values({ programId: program.id, zoneId: zone.id, position: 1 });
  const departure = { programId: program.id, date: "2027-03-01", quotaVisible: true, priceDouble: "1999.00" };
  await getDb().insert(departures).values({ ...departure, promotionId: promotion.id });

  const missing = "00000000-0000-0000-0000-000000000000";
  expect(await constraintOf(getDb().insert(departures).values({ ...departure, promotionId: missing }))).toBe(
    "departures_promotion_id_promotions_id_fk",
  );
  expect(await constraintOf(getDb().delete(zones))).toBe("program_zones_zone_id_zones_id_fk");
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
  await getDb().insert(programs).values({ mtpeCode: 10001, title: "Caribe", days: 8, nights: 7, cruiseLineId: line.id });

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

const R2_IMAGE = { folder: "programas", kind: "image", source: "r2", objectKey: "develop/programas/0b9c8f1e.webp", mimeType: "image/webp",
  bytes: 48_213, width: 1200, height: 675, sha256: "a".repeat(64), title: "Machu Picchu" } as const;
const EXTERNAL_VIDEO = { folder: "experiencias_pasajeros", kind: "video", source: "external", externalUrl: "https://www.youtube.com/watch?v=abc123",
  mimeType: "video/youtube", bytes: 0, title: "Testimonio" } as const;

async function enumValues(name: string, db: Pick<ReturnType<typeof getDb>, "execute"> = getDb()) {
  const { rows } = await db.execute<{ values: string[] }>(sql`select enum_range(null::${sql.identifier(name)})::text[] as values`);
  return rows[0].values;
}

describe("spec 016 R1", () => {
  test("creates the Operations enums and extends the catalog history sources", async () => {
    const enums = {
      operation_type: ["bloqueo", "tarifa_publicada"],
      operation_state: ["abierta", "reduccion", "cerrada", "anulada"],
      quota_movement_kind: ["ampliacion", "devuelto", "no_devuelto"],
      quota_movement_origin: ["operaciones", "cms"],
      booking_status: ["activa", "anulada"],
      passenger_title: ["MR", "MRS", "CHD", "INF"],
      passport_status: ["pendiente", "ok", "vencido"],
      assist_card_status: ["pendiente", "emitida"],
      passenger_status: ["activo", "anulado"],
      operation_audit_entity: ["booking", "passenger", "movement", "deadline", "note", "attachment", "operation"],
      operation_audit_action: ["alta", "cambio", "anulacion", "cierre"],
      quota_source: ["manual", "drive", "operaciones"],
      state_change_source: ["manual", "automatico", "operaciones"],
    };
    for (const [name, values] of Object.entries(enums)) {
      expect(await enumValues(name), name).toEqual(values);
    }
  });

  test("rejects invalid operational ranges, state reasons and movement signs", async () => {
    const db = getDb();
    await db.execute(sql`
      with program as (
        insert into programs (mtpe_code, title, days, nights) values (16001, 'Perú', 8, 7) returning id
      ), departure as (
        insert into departures (program_id, date, quota, quota_visible, price_double)
        select id, '2027-01-10', 0, true, 999 from program returning id
      )
      insert into departure_operations (departure_id, type, op_state, initial_quota)
      select id, 'bloqueo', 'abierta', 0 from departure
    `);

    await db.execute(sql`update departure_operations set initial_quota = 9999, last_seats_threshold = 0, air_lead_days = 0, pt_lead_days = 0, op_state = 'cerrada', state_reason = 'Cierre'`);
    for (const set of [
      "initial_quota = -1", "initial_quota = 10000", "last_seats_threshold = -1", "air_lead_days = -1",
      "pt_lead_days = -1", "op_state = 'cerrada', state_reason = null", "op_state = 'anulada', state_reason = '  '",
    ]) {
      await expect(db.execute(sql`update departure_operations set ${sql.raw(set)}`), set).rejects.toMatchObject({ cause: { code: "23514" } });
    }

    await db.execute(sql`
      insert into quota_movements (departure_id, kind, delta, reason, origin)
      select id, 'ampliacion'::quota_movement_kind, 1, 'Ampliación', 'cms'::quota_movement_origin from departures union all
      select id, 'devuelto', -1, 'Devolución', 'operaciones' from departures union all
      select id, 'no_devuelto', 0, 'Registro', 'operaciones' from departures
    `);
    for (const set of [
      "kind = 'ampliacion', delta = 0", "kind = 'ampliacion', delta = -1", "kind = 'devuelto', delta = 0",
      "kind = 'devuelto', delta = 1", "kind = 'no_devuelto', delta = 1", "kind = 'no_devuelto', delta = -1", "reason = '  '",
    ]) {
      await expect(db.execute(sql`update quota_movements set ${sql.raw(set)}`), set).rejects.toMatchObject({ cause: { code: "23514" } });
    }
    const { rows: [{ id: bookingId }] } = await db.execute<{ id: string }>(sql`
      insert into bookings (departure_id, agency) select id, 'Agencia' from departures returning id
    `);
    await expect(db.execute(sql`update bookings set agency = '  ' where id = ${bookingId}`))
      .rejects.toMatchObject({ cause: { code: "23514", constraint: "bookings_agency_required" } });
    await expect(db.execute(sql`insert into passengers (booking_id, name) values (${bookingId}, '  ')`))
      .rejects.toMatchObject({ cause: { code: "23514", constraint: "passengers_name_required" } });
    await expect(db.execute(sql`
      insert into operation_attachments (departure_id, storage_key, name, mime, bytes, width, height)
      select id, 'private/file.png', 'file.png', 'image/png', 10, 1, 1 from departures
    `)).rejects.toMatchObject({ cause: { code: "23514", constraint: "operation_attachments_jpeg" } });
  });

  test("enforces field limits and required booking, passenger and movement text", async () => {
    const db = getDb();
    const limits = [
      ["departure_operations", "state_reason", 200],
      ["departure_operations", "pt", 80],
      ["departure_operations", "pt_qty", 80],
      ["quota_movements", "reason", 380],
      ["operation_deadlines", "label", 80],
      ["operation_deadlines", "resolution", 550],
      ["bookings", "advisor", 80],
      ["bookings", "agency", 80],
      ["bookings", "agency_city", 80],
      ["bookings", "external_id", 50],
      ["bookings", "reservation_status", 500],
      ["passengers", "name", 100],
      ["passengers", "passport", 35],
      ["passengers", "room", 80],
      ["operation_notes", "body", 1500],
    ] as const;
    type Column = { table_name: string; column_name: string; character_maximum_length: number | null; is_nullable: string; numeric_precision: number | null; numeric_scale: number | null };
    const { rows } = await db.execute<Column>(sql`
      select table_name, column_name, character_maximum_length, is_nullable, numeric_precision, numeric_scale
      from information_schema.columns where table_schema = current_schema()
    `);
    const columns = new Map<string, Column>(rows.map((row: Column) => [`${row.table_name}.${row.column_name}`, row]));
    for (const [table, column, limit] of limits) {
      const name = `${table}.${column}`;
      expect(columns.get(name)?.character_maximum_length, name).toBe(limit);
    }
    for (const field of ["quota_movements.reason", "bookings.agency", "passengers.name", "departures.quota"]) {
      expect(columns.get(field)?.is_nullable, field).toBe("NO");
    }
    expect(columns.get("departure_operations.internal_price")).toMatchObject({ numeric_precision: 10, numeric_scale: 2, is_nullable: "YES" });
  });

  test("protects operational parents and gives each operation and user alert a unique key", async () => {
    const { rows: keys } = await getDb().execute(sql`
      select keys.table_name, keys.column_name, target.table_name as target_table, target.column_name as target_column,
        refs.delete_rule from information_schema.key_column_usage keys
      join information_schema.referential_constraints refs using (constraint_schema, constraint_name)
      join information_schema.constraint_column_usage target using (constraint_schema, constraint_name)
      where keys.table_schema = current_schema()
    `);
    expect(keys).toEqual(expect.arrayContaining([
      ...["departure_operations", "quota_movements", "operation_deadlines", "bookings", "operation_notes", "operation_attachments"].map(
        (table_name) => ({ table_name, column_name: "departure_id", target_table: "departures", target_column: "id", delete_rule: "RESTRICT" }),
      ),
      { table_name: "passengers", column_name: "booking_id", target_table: "bookings", target_column: "id", delete_rule: "RESTRICT" },
      { table_name: "passenger_documents", column_name: "passenger_id", target_table: "passengers", target_column: "id", delete_rule: "RESTRICT" },
      { table_name: "alert_reads", column_name: "user_id", target_table: "users", target_column: "id", delete_rule: "RESTRICT" },
      { table_name: "operation_deadlines", column_name: "closed_by", target_table: "users", target_column: "id", delete_rule: "RESTRICT" },
      ...["bookings", "passengers"].map(
        (table_name) => ({ table_name, column_name: "cancelled_by", target_table: "users", target_column: "id", delete_rule: "RESTRICT" }),
      ),
    ]));
    const { rows: primaryKeys } = await getDb().execute(sql`
      select keys.table_name, array_agg(keys.column_name::text order by keys.ordinal_position) as columns
      from information_schema.key_column_usage keys join information_schema.table_constraints constraints
        using (constraint_schema, constraint_name, table_schema, table_name)
      where keys.table_schema = current_schema() and constraints.constraint_type = 'PRIMARY KEY'
        and keys.table_name in ('departure_operations', 'alert_reads')
      group by keys.table_name order by keys.table_name
    `);
    expect(primaryKeys).toEqual([
      { table_name: "alert_reads", columns: ["user_id", "alert_key"] },
      { table_name: "departure_operations", columns: ["departure_id"] },
    ]);
  });

  test("migrates a populated 0009 schema and preserves quota, thresholds and manual overrides", async () => {
    const { db, create, migrate: migrateFixture, migrationsFolder, migrateNext, dispose } = ownSchema(10);
    try {
      await create();
      await migrateFixture(migrationsFolder);
      const { rows: [{ id }] } = await db.execute<{ id: string }>(sql`
        insert into programs (mtpe_code, title, days, nights) values (16001, 'Perú', 8, 7) returning id
      `);
      await db.execute(sql`
        insert into departures (program_id, date, quota, quota_visible, last_seats, last_seats_threshold, price_double) values
        (${id}, '2027-01-10', 8, true, true, 5, 999), (${id}, '2027-02-10', null, true, false, null, 999), (${id}, '2027-03-10', 0, false, false, 0, 999)
      `);

      await migrateNext();

      const { rows } = await db.execute(sql`
        select d.quota, d.last_seats, o.initial_quota, o.last_seats_threshold, o.type, o.op_state
        from departures d left join departure_operations o on o.departure_id = d.id order by d.date
      `);
      expect(rows).toEqual([
        { quota: 8, last_seats: true, initial_quota: 8, last_seats_threshold: 5, type: "bloqueo", op_state: "abierta" },
        { quota: 0, last_seats: false, initial_quota: 0, last_seats_threshold: 3, type: "bloqueo", op_state: "abierta" },
        { quota: 0, last_seats: false, initial_quota: 0, last_seats_threshold: 0, type: "bloqueo", op_state: "abierta" },
      ]);
      await expect(db.execute(sql`update departures set quota = null`)).rejects.toMatchObject({ cause: { code: "23502", column: "quota" } });
    } finally {
      await dispose();
    }
  });
});

test("spec 005 R1: creates the media enums with their exact values", async () => {
  expect(await enumValues("media_folder")).toEqual(["programas", "tours_opcionales", "experiencias_pasajeros", "aerolineas", "paises_banderas", "banners"]);
  expect(await enumValues("media_kind")).toEqual(["image", "video"]);
  expect(await enumValues("media_source")).toEqual(["r2", "external"]);
  expect(await enumValues("program_media_slot")).toEqual(["hero", "card", "gallery", "visual", "itinerary", "passenger"]);
  expect(await enumValues("banner_slot")).toEqual(["hero", "rompetrafico", "fin_catalogo", "fin_catalogo_contador", "popup"]);
  expect(await enumValues("sync_status")).toEqual(["ok", "error"]);
  // media.ts declares its own handles for these catalog.ts enums (import cycle): same type, same values.
  expect(getTableColumns(banners).state.enumValues).toEqual(contentState.enumValues);
  expect(getTableColumns(blogSyncRuns).source.enumValues).toEqual(stateChangeSource.enumValues);
  const types = await getDb().execute<{ udt_name: string }>(
    sql`select udt_name from information_schema.columns where table_schema = current_schema() and (table_name, column_name) in (('banners', 'state'), ('blog_sync_runs', 'source')) order by table_name`,
  );
  expect(types.rows).toEqual([{ udt_name: "content_state" }, { udt_name: "state_change_source" }]);
});

test("spec 005 R1: an asset lives in R2 by key or, only for videos, at an external URL", async () => {
  const [image] = await getDb().insert(mediaAssets).values(R2_IMAGE).returning();
  const [video] = await getDb().insert(mediaAssets).values(EXTERNAL_VIDEO).returning();
  const insert = (values: Record<string, unknown>) => getDb().insert(mediaAssets).values({ ...R2_IMAGE, objectKey: null, ...values } as never);

  expect(image).toMatchObject({ alt: "", tags: [], createdBy: null });
  expect(video).toMatchObject({ objectKey: null, width: null, sha256: null });
  for (const [values, constraint] of [
    [{ objectKey: R2_IMAGE.objectKey }, "media_assets_object_key_unique"],
    [{}, "media_assets_source_location"],
    [{ objectKey: "k", externalUrl: "https://example.test/a.webp" }, "media_assets_source_location"],
    [{ source: "external", externalUrl: "https://www.youtube.com/watch?v=x" }, "media_assets_source_location"],
    [{ source: "external", kind: "video", externalUrl: "https://vimeo.com/1", objectKey: "k" }, "media_assets_source_location"],
    [{ objectKey: "k2", bytes: -1 }, "media_assets_bytes_non_negative"],
    [{ objectKey: "k3", sha256: "A".repeat(64) }, "media_assets_sha256_hex"],
    [{ objectKey: "k5", width: null }, "media_assets_r2_image_metadata"],
    [{ objectKey: "k6", sha256: null }, "media_assets_r2_image_metadata"],
  ] as const)
    expect(await constraintOf(insert(values))).toBe(constraint);
  // R2 videos are signed uploads checked by HeadObject and their first 64 bytes (T5): no width or hash.
  await insert({ objectKey: "k7", kind: "video", mimeType: "video/mp4", width: null, height: null, sha256: null });
  await expect(insert({ objectKey: "k4", folder: "logos" })).rejects.toMatchObject({ cause: { code: "22P02" } });
});

test("spec 005 R1: program media keep one hero, card and visual per program and drop with the program", async () => {
  const [asset] = await getDb().insert(mediaAssets).values(R2_IMAGE).returning();
  const [program] = await getDb().insert(programs).values({ mtpeCode: 10001, title: "Perú", days: 8, nights: 7 }).returning();
  const link = (slot: "hero" | "card" | "gallery" | "visual" | "passenger", position = 0) =>
    getDb().insert(programMedia).values({ programId: program.id, mediaAssetId: asset.id, slot, position });
  for (const slot of ["hero", "card", "visual"] as const) await link(slot);
  await link("gallery", 0);
  await link("gallery", 1);
  const [passenger] = await link("passenger").returning();

  expect(passenger.caption).toBe("");
  for (const slot of ["hero", "card", "visual"] as const) expect(await constraintOf(link(slot, 1))).toBe("program_media_single_slot_idx");
  expect(await constraintOf(link("gallery", -1))).toBe("program_media_position_non_negative");
  expect(await constraintOf(getDb().delete(mediaAssets))).toBe("program_media_media_asset_id_media_assets_id_fk");
  await getDb().delete(programs);
  expect(await getDb().$count(programMedia)).toBe(0);
  expect(await getDb().$count(mediaAssets)).toBe(1);
});

test("spec 005 R1/R5: banners start as borrador v1, keep an ordered date range and block deleting their asset", async () => {
  const [asset] = await getDb().insert(mediaAssets).values({ ...R2_IMAGE, folder: "banners" }).returning();
  const banner = { slot: "fin_catalogo_contador", title: "Cyber Days", alt: "Cyber Days", mediaAssetId: asset.id } as const;
  const countdownEndsAt = new Date("2027-11-26T23:59:59-05:00");
  const [created] = await getDb().insert(banners).values({ ...banner, startsOn: "2027-11-26", endsOn: "2027-11-26", countdownEndsAt }).returning();
  const types = await columnTypes("banners");

  expect(created).toMatchObject({ state: "borrador", version: 1, position: 1, subtitle: null, linkUrl: null });
  expect([types.starts_on, types.ends_on, types.countdown_ends_at]).toEqual(["date", "date", "timestamp with time zone"]);
  await getDb().insert(banners).values({ ...banner, startsOn: "2027-11-26" });
  expect(await constraintOf(getDb().insert(banners).values({ ...banner, startsOn: "2027-11-27", endsOn: "2027-11-26" }))).toBe("banners_range_ordered");
  expect(await constraintOf(getDb().insert(banners).values({ ...banner, position: 0 }))).toBe("banners_position_positive");
  expect(await constraintOf(getDb().delete(mediaAssets))).toBe("banners_media_asset_id_media_assets_id_fk");
});

test("spec 005 R1/R6: blog posts hold positions 1 to 6 with unique guids; sync runs log status and source", async () => {
  const post = (guid: string, position: number) => ({ guid, title: "Qué ver en Estambul", summary: "Guía corta", articleUrl: `https://www.megatravel.pe/es/blog/${guid}`, position });
  const [first] = await getDb().insert(blogPosts).values(post("post-1", 1)).returning();
  const [run] = await getDb().insert(blogSyncRuns).values({ status: "error", source: "automatico", actor: "sync-mega-blog", errorCode: "no_items" }).returning();

  expect(first).toMatchObject({ category: "", imageKey: null, publishedAt: null });
  expect(first.syncedAt).toBeInstanceOf(Date);
  expect(run).toMatchObject({ itemsCount: 0, errorCode: "no_items" });
  expect(run.ranAt).toBeInstanceOf(Date);
  await getDb().insert(blogPosts).values(post("post-6", 6));
  expect(await constraintOf(getDb().insert(blogPosts).values(post("post-1", 2)))).toBe("blog_posts_guid_unique");
  for (const position of [0, 7]) expect(await constraintOf(getDb().insert(blogPosts).values(post(`p${position}`, position)))).toBe("blog_posts_position_range");
});

test("spec 005 R3: a video upload ticket is unique per key, checks type and size, is indexed by expiry and goes with its user", async () => {
  const [user] = await insertUser("video@megatravel.test");
  const ticket = { objectKey: "develop/programas/a.mp4", folder: "programas", mimeType: "video/mp4", bytes: 9, expiresAt: new Date(), createdBy: user.id } as const;
  const [created] = await getDb().insert(mediaVideoUploads).values(ticket).returning();
  const add = (values: Record<string, unknown>) => getDb().insert(mediaVideoUploads).values({ ...ticket, ...values } as never);

  expect(created.createdAt).toBeInstanceOf(Date);
  for (const [values, constraint] of [
    [{}, "media_video_uploads_pkey"],
    [{ objectKey: "k1", mimeType: "image/webp" }, "media_video_uploads_mime_type"],
    [{ objectKey: "k2", bytes: 0 }, "media_video_uploads_bytes_range"],
    [{ objectKey: "k3", bytes: 104_857_601 }, "media_video_uploads_bytes_range"],
  ] as const)
    expect(await constraintOf(add(values))).toBe(constraint);
  await add({ objectKey: "k4", mimeType: "video/webm", bytes: 104_857_600 });
  const { rows } = await getDb().execute(sql`select indexdef from pg_indexes where schemaname = current_schema() and indexname = 'media_video_uploads_expires_at_idx'`);
  expect(rows).toEqual([{ indexdef: expect.stringContaining("(expires_at)") }]);
  await getDb().delete(users);
  expect(await getDb().$count(mediaVideoUploads)).toBe(0);
});

// catalog.ts and taxonomy.ts import each other: each must load as the first module without a TDZ error.
test.each(["./schema.ts", "./schema/catalog.ts", "./schema/taxonomy.ts", "./schema/media.ts"])("%s loads as entry module", (path) => {
  const url = new URL(path, import.meta.url).href;
  expect(() => execFileSync(process.execPath, ["--no-warnings", "-e", `await import(${JSON.stringify(url)})`], { stdio: "pipe" })).not.toThrow();
});

// Own schema (shared helper): the public schema is shared with other test files that may run in parallel.
describe("spec 013 R1", () => {
  const { db } = registerTestSchema({ useAppDb: false });

  beforeEach(async () => {
    await db.execute(sql`truncate ${promotions}, ${programs}, ${banners}, ${mediaAssets} cascade`);
  });

  test("spec 013 R1: creates the promotion style and popup enums; promotions start as estandar v1", async () => {
    expect(await enumValues("promotion_style", db)).toEqual(["estandar", "flash_sale", "cinta", "triple_incentivo"]);
    expect(await enumValues("promotion_design", db)).toEqual(["generica", "fiestas_patrias", "semana_santa", "crucero_mega", "ano_nuevo", "san_valentin"]);
    expect(await enumValues("popup_format", db)).toEqual(["texto", "solo_imagen", "carrusel"]);
    expect(await enumValues("popup_kind", db)).toEqual(["promocion", "noticia"]);
    expect(await enumValues("popup_frequency", db)).toEqual(["sesion", "diaria"]);
    const promotion = { name: "Cyber 2027", label: "Cyber", color: "#ff7420", startsOn: "2027-01-01", endsOn: "2027-01-31" };
    const [created] = await db.insert(promotions).values(promotion).returning();

    expect(created).toMatchObject({ style: "estandar", design: "generica", version: 1 });
    await expect(db.insert(promotions).values({ ...promotion, style: "nuevo" } as never)).rejects.toMatchObject({ cause: { code: "22P02" } });
  });

  test("spec 013 R1: programs start without the Nuevo badge", async () => {
    const program = { title: "Turquía", days: 10, nights: 9 };
    const [created] = await db.insert(programs).values({ ...program, mtpeCode: 13001 }).returning();

    expect(created).toMatchObject({ newBadgeEnabled: false, newBadgeLabel: null, newBadgeEndsOn: null });
    await db.insert(programs).values({ ...program, mtpeCode: 13002, newBadgeEnabled: true, newBadgeLabel: "NUEVO", newBadgeEndsOn: "2027-03-31" });
    expect((await columnTypes("programs", db)).new_badge_ends_on).toBe("date");
  });

  test("spec 013 R1: only popups that are not solo_imagen may omit the image; mobile art blocks deleting its asset", async () => {
    const [asset] = await db.insert(mediaAssets).values({ ...R2_IMAGE, folder: "banners" }).returning();
    const add = (values: Omit<typeof banners.$inferInsert, "alt">) =>
      db.insert(banners).values({ alt: "Oferta", ...values }).returning();
    const [popup] = await add({ slot: "popup", popupFormat: "texto", popupKind: "noticia", popupFrequency: "diaria", popupDelaySeconds: 60 });
    await add({ slot: "popup", popupFormat: "carrusel", popupDelaySeconds: 0 });
    await add({ slot: "popup", popupFormat: "solo_imagen", mediaAssetId: asset.id });
    const [mobile] = await db.insert(mediaAssets).values({ ...R2_IMAGE, folder: "banners", objectKey: "develop/banners/movil.webp" }).returning();
    const [hero] = await add({ slot: "hero", mediaAssetId: asset.id, mobileMediaAssetId: mobile.id });

    expect(popup).toMatchObject({ mediaAssetId: null, countdownEnabled: false, eyebrow: null, buttonLabel: null });
    expect(hero).toMatchObject({ countdownEnabled: false, popupFormat: null, popupDelaySeconds: null });
    expect(await constraintOf(add({ slot: "hero" }))).toBe("banners_media_required");
    expect(await constraintOf(add({ slot: "popup", popupFormat: "solo_imagen" }))).toBe("banners_media_required");
    for (const popupDelaySeconds of [-1, 61]) expect(await constraintOf(add({ slot: "popup", popupFormat: "texto", popupDelaySeconds }))).toBe("banners_popup_delay_range");
    expect(await constraintOf(db.delete(mediaAssets).where(eq(mediaAssets.id, mobile.id)))).toBe("banners_mobile_media_asset_id_media_assets_id_fk");
  });

  test("spec 013 R1: a carrusel holds slides 1 to 3 once each, drops them with the banner and keeps their asset", async () => {
    const [asset] = await db.insert(mediaAssets).values({ ...R2_IMAGE, folder: "banners" }).returning();
    const [banner] = await db.insert(banners).values({ slot: "popup", title: "Verano", alt: "Verano", popupFormat: "carrusel" }).returning();
    const slide = (position: number) => db.insert(bannerSlides).values({ bannerId: banner.id, mediaAssetId: asset.id, position });
    for (const position of [1, 2, 3]) await slide(position);

    expect(await constraintOf(slide(1))).toBe("banner_slides_banner_id_position_idx");
    for (const position of [0, 4]) expect(await constraintOf(slide(position))).toBe("banner_slides_position_range");
    expect(await constraintOf(db.delete(mediaAssets))).toBe("banner_slides_media_asset_id_media_assets_id_fk");
    const { rows } = await db.execute(sql`select indexdef from pg_indexes where schemaname = current_schema() and indexname = 'banner_slides_media_asset_id_idx'`);
    expect(rows).toEqual([{ indexdef: expect.stringContaining("(media_asset_id)") }]);
    await db.delete(banners);
    expect(await db.$count(bannerSlides)).toBe(0);
    expect(await db.$count(mediaAssets)).toBe(1);
  });
});

// Own schema: it stops at 0006 to seed the banners that 0007 must backfill.
test(
  "spec 013 R1: migration 0007 keeps countdown_enabled on the banners that already had a countdown",
  async () => {
    const { db, create, migrate: migrateFixture, migrationsFolder: upTo0006, migrateNext, dispose } = ownSchema(7);
    try {
      await create();
      await migrateFixture(upTo0006);
      await db.execute(sql`insert into media_assets (id, folder, kind, source, object_key, mime_type, bytes, width, sha256, title)
        values ('00000000-0000-4000-8000-000000000001', 'banners', 'image', 'r2', 'k', 'image/webp', 1, 1, ${"a".repeat(64)}, 'Banner')`);
      await db.execute(sql`insert into banners (slot, title, media_asset_id, countdown_ends_at, position) values
        ('inicio_grilla', 'con contador', '00000000-0000-4000-8000-000000000001', '2027-11-26T23:59:59-05:00', 2),
        ('inicio_grilla', 'sin contador', '00000000-0000-4000-8000-000000000001', null, 1)`);
      await migrateNext();
      const { rows } = await db.execute(sql`select title, countdown_enabled, version from banners order by title`);

      expect(rows).toEqual([
        { title: "con contador", countdown_enabled: true, version: 1 },
        { title: "sin contador", countdown_enabled: false, version: 1 },
      ]);
    } finally {
      await dispose();
    }
  },
  30_000,
);

test("spec 015 R1: migrates a populated 0008 schema", async () => {
  const { db, create, migrate: migrateFixture, migrationsFolder, migrateNext, dispose } = ownSchema(9);
  try {
    await create();
    await migrateFixture(migrationsFolder);
    const [{ id: zoneId }] = (await db.execute<{ id: string }>(
      sql`insert into zones (name) values ('Europa') returning id`,
    )).rows;
    const [{ id: categoryId }] = (await db.execute<{ id: string }>(
      sql`insert into categories (name) values ('Circuito') returning id`,
    )).rows;
    const [{ id: programId }] = (await db.execute<{ id: string }>(sql`
      insert into programs (mtpe_code, title, days, nights, zone_id, retirement_lead_days, meganet_url, cafe_url, notes_conditions)
      values (15001, 'Europa', 8, 7, ${zoneId}, 12, 'https://example.test/booking', 'https://example.test/description', 'Condición propia')
      returning id
    `)).rows;
    await db.execute(sql`insert into program_categories (program_id, category_id) values (${programId}, ${categoryId})`);
    await db.execute(sql`update settings set notes_conditions_template = 'Condición global'`);
    await db.execute(sql`
      insert into departures (program_id, date, quota_visible, price_double)
      values (${programId}, '2027-01-10', false, 999), (${programId}, '2027-02-10', false, 999)
    `);
    await db.execute(sql`
      with legacy as (
        insert into programs (mtpe_code, title, days, nights, retirement_lead_days)
        values (15002, 'Retiro anticipado', 2, 1, 366) returning id
      )
      insert into departures (program_id, date, quota_visible, price_double)
      select id, '2027-02-10', false, 999 from legacy
    `);
    await db.execute(sql`insert into promotions (label, color, starts_on, ends_on) values ('Cyber', '#FF7420', '2027-01-01', '2027-01-31')`);
    const [{ id: assetId }] = (await db.execute<{ id: string }>(sql`
      insert into media_assets (folder, kind, source, object_key, mime_type, bytes, width, sha256, title)
      values ('banners', 'image', 'r2', 'banner.webp', 'image/webp', 1, 1, ${"a".repeat(64)}, 'Banners')
      returning id
    `)).rows;
    await db.execute(sql`
      insert into banners (slot, title, media_asset_id, position, countdown_enabled, countdown_ends_at) values
      ('inicio_grilla', 'Oferta', ${assetId}, 1, true, '2027-01-31T00:00:00Z'),
      ('inicio_grilla', 'Última oportunidad', ${assetId}, 2, true, '2027-01-31T00:00:00Z'),
      ('hero', 'Portada', ${assetId}, 1, false, null)
    `);

    await migrateNext();

    expect((await db.execute(sql`select slot, alt, countdown_enabled, countdown_ends_at is not null as has_date from banners order by title`)).rows).toEqual([
      { slot: "fin_catalogo", alt: "Oferta", countdown_enabled: false, has_date: false },
      { slot: "hero", alt: "Portada", countdown_enabled: false, has_date: false },
      { slot: "fin_catalogo_contador", alt: "Última oportunidad", countdown_enabled: true, has_date: true },
    ]);
    expect((await db.execute(sql`select * from program_zones`)).rows).toEqual([{ program_id: programId, zone_id: zoneId, position: 1 }]);
    expect((await db.execute(sql`select category_id, booking_url, description_url, use_global_conditions from programs where id = ${programId}`)).rows).toEqual([{
      category_id: categoryId,
      booking_url: "https://example.test/booking",
      description_url: "https://example.test/description",
      use_global_conditions: false,
    }]);
    expect((await db.execute(sql`select kind, body from program_list_items`)).rows).toEqual([{ kind: "condicion", body: "Condición propia" }]);
    expect((await db.execute(sql`select default_conditions from settings`)).rows).toEqual([{ default_conditions: ["Condición global"] }]);
    expect((await db.execute(sql`select retirement_lead_days from departures order by retirement_lead_days`)).rows).toEqual([
      { retirement_lead_days: 12 }, { retirement_lead_days: 12 }, { retirement_lead_days: 365 },
    ]);
    expect((await db.execute(sql`select name, label from promotions`)).rows).toEqual([{ name: "Cyber", label: "Cyber" }]);
    expect(await columnTypes("program_categories", db)).toEqual({});
  } finally {
    await dispose();
  }
});

test("spec 015 R1: stores ordered links and protects their referenced catalogs", async () => {
  const db = getDb();
  const [{ id: destinationId }] = (await db.execute<{ id: string }>(sql`insert into destinations (name) values ('Turquía') returning id`)).rows;
  const [category] = (await db.execute<{ id: string }>(sql`insert into categories (name) values ('Circuito') returning id`)).rows;
  const [zone] = await db.insert(zones).values({ name: "Europa" }).returning();
  const [program] = (await db.execute<{ id: string }>(sql`
    insert into programs (mtpe_code, title, days, nights, destination_id, category_id)
    values (15001, 'Europa', 8, 7, ${destinationId}, ${category.id}) returning id
  `)).rows;
  const [asset] = await db.insert(mediaAssets).values(R2_IMAGE).returning();
  const [tour] = (await db.execute<{ id: string }>(sql`
    insert into tour_catalog (name, body, city, media_asset_id) values ('Bósforo', 'Paseo', 'Estambul', ${asset.id}) returning id
  `)).rows;
  const [promotion] = (await db.execute<{ id: string }>(sql`
    insert into promotions (name, label, color) values ('Campaña interna', 'Cyber', '#FF7420') returning id
  `)).rows;
  await db.execute(sql`insert into departures (program_id, date, quota_visible, price_double, promotion_id)
    values (${program.id}, '2027-01-10', false, 999, ${promotion.id})`);
  for (const [table, target, id, position] of [
    ["program_zones", "zone_id", zone.id, 1],
    ["program_optional_tours", "tour_id", tour.id, 2],
    ["program_card_promotions", "promotion_id", promotion.id, 3],
  ] as const) {
    const insert = () => db.execute(sql`insert into ${sql.identifier(table)} (program_id, ${sql.identifier(target)}, position)
      values (${program.id}, ${id}, ${position}) returning position`);
    expect((await insert()).rows).toEqual([{ position }]);
    await expect(insert()).rejects.toMatchObject({ cause: { code: "23505" } });
    expect(Object.keys(await columnTypes(table)).sort()).toEqual(["position", "program_id", target].sort());
  }
  await db.execute(sql`delete from departures where program_id = ${program.id}`);
  for (const table of ["destinations", "categories", "zones", "tour_catalog", "promotions", "media_assets"]) {
    await expect(db.execute(sql`delete from ${sql.identifier(table)}`)).rejects.toMatchObject({ cause: { code: "23001" } });
  }
  await db.execute(sql`delete from programs`);
  for (const table of ["program_zones", "program_optional_tours", "program_card_promotions"]) {
    expect((await db.execute(sql`select 1 from ${sql.identifier(table)}`)).rows).toEqual([]);
  }
});

test("spec 015 R1: defaults and checks retirement, price condition and departure priority", async () => {
  const db = getDb();
  const { rows: [program] } = await db.execute<{ id: string }>(sql`
    insert into programs (mtpe_code, title, days, nights) values (15001, 'Europa', 8, 7)
    returning id, hotel_notes, rate_notes, supplement_notes, use_global_conditions
  `);
  expect(program).toMatchObject({ hotel_notes: [], rate_notes: [], supplement_notes: [], use_global_conditions: true });
  const { rows } = await db.execute(sql`
    insert into departures (program_id, date, quota_visible, price_double)
    values (${program.id}, '2027-01-10', false, 999)
    returning retirement_lead_days, price_condition, priority
  `);
  expect(rows).toEqual([{ retirement_lead_days: 30, price_condition: "Por persona en habitación doble", priority: null }]);
  await db.execute(sql`update departures set retirement_lead_days = 0, priority = 1`);
  await db.execute(sql`update departures set retirement_lead_days = 365`);
  await expect(db.execute(sql`update departures set retirement_lead_days = -1`)).rejects.toMatchObject({ cause: { code: "23514" } });
  await expect(db.execute(sql`update departures set retirement_lead_days = 366`)).rejects.toMatchObject({ cause: { code: "23514" } });
  await expect(db.execute(sql`update departures set priority = 0`)).rejects.toMatchObject({ cause: { code: "23514" } });
});

test("migration 0011 preserves existing settings and adds an optional terms URL", async () => {
  const { db, create, migrate: migrateFixture, migrationsFolder, migrateNext, dispose } = ownSchema(11);
  try {
    await create();
    await migrateFixture(migrationsFolder);
    await db.execute(sql`update settings set legal_notice = 'Aviso existente'`);
    await migrateNext();
    const [row] = await db.select({ notice: settings.legalNotice, url: settings.generalTermsUrl }).from(settings);
    expect(row).toStrictEqual({ notice: "Aviso existente", url: null });
    const url = "https://example.com/terminos";
    const [updated] = await db.update(settings).set({ generalTermsUrl: url }).returning({ url: settings.generalTermsUrl });
    expect(updated).toStrictEqual({ url });
  } finally {
    await dispose();
  }
});

test("0013 upgrades existing accounts, sessions and settings, then rolls back and reapplies", async () => {
  const { db, create, migrate, migrationsFolder, migrateNext, dispose, rewriteSql } = ownSchema(13);
  try {
    await create();
    await migrate(migrationsFolder);
    const { rows: [user] } = await db.execute<{ id: string }>(sql`
      insert into users (email, password_hash, role) values ('legacy@example.test', ${PASSWORD_HASH}, 'administrador') returning id
    `);
    const sessionId = "a".repeat(64);
    await db.execute(sql`insert into sessions (id, user_id, expires_at) values (${sessionId}, ${user.id}, now() + interval '8 hours')`);
    await db.execute(sql`update settings set legal_notice = 'Aviso existente', whatsapp = '51999999999'`);

    await migrateNext();
    const account = () => db.execute(sql`select active, must_change_password, display_name, last_login_at, password_hash from users where id = ${user.id}`);
    const expectedAccount = { active: true, must_change_password: false, display_name: null, last_login_at: null, password_hash: PASSWORD_HASH };
    expect((await account()).rows).toEqual([expectedAccount]);
    expect((await db.execute(sql`select version, legal_notice, whatsapp from settings`)).rows)
      .toEqual([{ version: 1, legal_notice: "Aviso existente", whatsapp: "51999999999" }]);
    expect((await db.execute(sql`select id from cms_audit_events`)).rows).toEqual([]);

    const down = readFileSync("drizzle/rollback/0013_administracion.down.sql", "utf8").split("--> statement-breakpoint");
    await db.transaction(async (tx) => {
      for (const statement of down) await tx.execute(sql.raw(rewriteSql(statement)));
    });
    expect((await db.execute(sql`select to_regclass('cms_audit_events') as table_name`)).rows).toEqual([{ table_name: null }]);
    expect((await db.execute(sql`select legal_notice from settings`)).rows).toEqual([{ legal_notice: "Aviso existente" }]);
    expect((await db.execute(sql`select id, user_id from sessions`)).rows).toEqual([{ id: sessionId, user_id: user.id }]);
    await migrateNext();
    expect((await account()).rows).toEqual([expectedAccount]);
  } finally {
    await dispose();
  }
});

test("0014 preserves legacy downloads, constrains automatic resources, and rolls back without deleting legacy uploads", async () => {
  const { db, create, migrate, migrationsFolder, migrateNext, dispose, rewriteSql } = ownSchema(14);
  try {
    await create();
    await migrate(migrationsFolder);
    const { rows: [program] } = await db.execute<{ id: string }>(sql`
      insert into programs (mtpe_code, title, days, nights) values (22014, 'Lima', 2, 1) returning id
    `);
    const id = program.id;
    const key = `develop/descargables/${id}/00000000-0000-4000-8000-000000000001.docx`;
    await db.execute(sql`insert into program_downloads (program_id, kind, mode, object_key, file_name, mime_type, bytes)
      values (${id}, 'word', 'upload', ${key}, 'lima.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 10)`);
    await db.execute(sql`insert into program_downloads (program_id, kind, mode, external_url)
      values (${id}, 'social', 'link', 'https://example.com/social')`);
    const resources = () => db.execute(sql`select kind, mode, object_key, external_url from program_downloads order by kind::text`);
    const legacy = (await resources()).rows;

    await migrateNext();
    expect((await resources()).rows).toEqual(legacy);
    expect(await constraintOf(db.execute(sql`update program_downloads set mode = 'auto' where kind = 'social'`)))
      .toBe("program_downloads_mode");
    expect(await constraintOf(db.execute(sql`update program_downloads set mode = 'auto' where kind = 'word'`)))
      .toBe("program_downloads_mode");
    await db.execute(sql`insert into program_downloads (program_id, kind, mode) values (${id}, 'pdf', 'auto'), (${id}, 'conditions', 'auto')`);
    expect(await constraintOf(db.execute(sql`update program_downloads set mode = 'upload', object_key = 'key',
      file_name = 'lima.docx', mime_type = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', bytes = 10
      where kind = 'conditions'`))).toBe("program_downloads_mode");
    await db.execute(sql`update program_downloads set mode = 'upload', object_key = 'conditions-key',
      file_name = 'lima.pdf', mime_type = 'application/pdf', bytes = 20971520 where kind = 'conditions'`);

    const down = readFileSync("drizzle/rollback/0014_documentos.down.sql", "utf8").split("--> statement-breakpoint");
    await db.transaction(async (tx) => {
      for (const statement of down) await tx.execute(sql.raw(rewriteSql(statement)));
    });
    expect((await resources()).rows).toEqual(legacy);
    await expect(db.execute(sql`insert into program_downloads (program_id, kind, mode) values (${id}, 'pdf', 'auto')`))
      .rejects.toMatchObject({ cause: { code: "22P02" } });
    await migrateNext();
    await db.execute(sql`insert into program_downloads (program_id, kind, mode) values (${id}, 'pdf', 'auto')`);
    expect((await resources()).rows).toEqual([{ kind: "pdf", mode: "auto", object_key: null, external_url: null }, ...legacy]);
  } finally {
    await dispose();
  }
});

test("0017 keeps Flash Sale, normalizes cinta without changing its version, and rolls back Triple Incentivo", async () => {
  const { db, create, migrate, migrationsFolder, migrateNext, dispose, rewriteSql } = ownSchema(17);
  try {
    await create();
    await migrate(migrationsFolder);
    await db.execute(sql`
      insert into promotions (name, label, color, style, version) values
        ('Anterior', 'Anterior', '#112233', 'cinta', 7),
        ('Flash', 'Flash', '#FF5420', 'flash_sale', 3)
    `);
    await migrateNext();
    expect((await db.execute(sql`select name, style, design, version from promotions order by name`)).rows).toEqual([
      { name: "Anterior", style: "estandar", design: "generica", version: 7 },
      { name: "Flash", style: "flash_sale", design: "generica", version: 3 },
    ]);
    await db.execute(sql`update promotions set style = 'triple_incentivo', design = 'san_valentin' where name = 'Anterior'`);
    const down = readFileSync("drizzle/rollback/0017_promotion_design.down.sql", "utf8").split("--> statement-breakpoint");
    await db.transaction(async (tx) => {
      for (const statement of down) await tx.execute(sql.raw(rewriteSql(statement)));
    });
    expect((await db.execute(sql`select name, style, version from promotions order by name`)).rows).toEqual([
      { name: "Anterior", style: "estandar", version: 7 },
      { name: "Flash", style: "flash_sale", version: 3 },
    ]);
    await expect(db.execute(sql`select design from promotions`)).rejects.toMatchObject({ cause: { code: "42703" } });
    expect((await db.execute(sql`select to_regtype('promotion_design') as design`)).rows).toEqual([{ design: null }]);
    await migrateNext();
    expect((await db.execute(sql`select distinct design from promotions`)).rows).toEqual([{ design: "generica" }]);
  } finally {
    await dispose();
  }
});

test("0018 adds optional tour images, preserves tours on rollback and reapplies the migration", async () => {
  const { db, create, migrate, migrationsFolder, migrateNext, dispose, rewriteSql } = ownSchema(18);
  try {
    await create();
    await migrate(migrationsFolder);
    const [program] = await db.insert(programs).values({ mtpeCode: 23001, title: "Programa de ejemplo", days: 2, nights: 1 }).returning();
    const [asset] = await db.insert(mediaAssets).values(R2_IMAGE).returning();
    await db.execute(sql`insert into optional_tours (program_id, name, body, position) values (${program.id}, 'Excursión de ejemplo', '', 0)`);

    await migrateNext();
    const tours = () => db.execute(sql`select name, media_asset_id from optional_tours`);
    expect((await tours()).rows).toEqual([{ name: "Excursión de ejemplo", media_asset_id: null }]);
    await db.execute(sql`update optional_tours set media_asset_id = ${asset.id}`);
    await expect(db.delete(mediaAssets).where(eq(mediaAssets.id, asset.id))).rejects.toMatchObject({ cause: { code: "23001" } });
    expect((await tours()).rows).toEqual([{ name: "Excursión de ejemplo", media_asset_id: asset.id }]);

    const down = readFileSync("drizzle/rollback/0018_optional_tour_image.down.sql", "utf8").split("--> statement-breakpoint");
    await db.transaction(async (tx) => {
      for (const statement of down) await tx.execute(sql.raw(rewriteSql(statement)));
    });
    await expect(tours()).rejects.toMatchObject({ cause: { code: "42703" } });
    expect(await db.$count(mediaAssets)).toBe(1);
    await migrateNext();
    expect((await tours()).rows).toEqual([{ name: "Excursión de ejemplo", media_asset_id: null }]);
  } finally {
    await dispose();
  }
});

test("0019 defaults existing accounts to no extra columns and preserves accounts on rollback", async () => {
  const { db, create, migrate, migrationsFolder, migrateNext, dispose, rewriteSql } = ownSchema(19);
  try {
    await create();
    await migrate(migrationsFolder);
    const [user] = (await db.execute(sql`insert into users (email, password_hash, role)
      values ('columns@example.test', ${PASSWORD_HASH}, 'reservas') returning id`)).rows;

    await migrateNext();
    const preferences = () => db.select({ columns: users.consolidatedColumns }).from(users);
    expect(await preferences()).toEqual([{ columns: [] }]);
    await db.update(users).set({ consolidatedColumns: ["duration"] });
    expect(await preferences()).toEqual([{ columns: ["duration"] }]);

    const down = readFileSync("drizzle/rollback/0019_consolidated_columns.down.sql", "utf8").split("--> statement-breakpoint");
    await db.transaction(async (tx) => {
      for (const statement of down) await tx.execute(sql.raw(rewriteSql(statement)));
    });
    await expect(preferences()).rejects.toMatchObject({ cause: { code: "42703" } });
    expect(await db.select({ id: users.id, role: users.role }).from(users)).toEqual([{ id: user.id, role: "reservas" }]);
    await migrateNext();
    expect(await preferences()).toEqual([{ columns: [] }]);
  } finally {
    await dispose();
  }
});

test("0020 migrates legacy passports, validates documents and holds, and rolls back", async () => {
  const { db, create, migrate, migrationsFolder, migrateNext, dispose, rewriteSql } = ownSchema(20);
  try {
    await create();
    await migrate(migrationsFolder);
    const [program] = (await db.execute(sql`
      insert into programs (mtpe_code, title, days, nights) values (22002, 'Prueba de documentos', 2, 1) returning id
    `)).rows;
    const [departure] = (await db.execute(sql`
      insert into departures (program_id, date, quota, quota_visible, price_double) values (${program.id}, '2099-04-01', 9, true, 100) returning id
    `)).rows;
    const [booking] = (await db.execute(sql`
      insert into bookings (departure_id, agency) values (${departure.id}, 'Agencia') returning id
    `)).rows;
    const [passenger] = (await db.execute(sql`
      insert into passengers (booking_id, name, passport, passport_expires, passport_status)
      values (${booking.id}, 'Viajera A', 'PX000001', '2099-04-30', 'ok'), (${booking.id}, 'Viajero B', null, null, 'pendiente')
      returning id
    `)).rows;
    const readDocuments = () => db.execute(sql`select passenger_id, type, number, expires_on::text, status from passenger_documents`);
    const legacy = () => db.execute(sql`select name, passport, passport_expires, passport_status from passengers order by name`);
    const original = (await legacy()).rows;
    await migrateNext();
    expect((await readDocuments()).rows).toEqual([{
      passenger_id: passenger.id, type: "pasaporte", number: "PX000001", expires_on: "2099-04-30", status: "ok",
    }]);
    expect((await db.execute(sql`select kind, held_seats from bookings`)).rows).toEqual([{ kind: "reserva", held_seats: null }]);
    await expect(db.execute(sql`insert into passenger_documents (passenger_id, type) values (${passenger.id}, 'pasaporte')`))
      .rejects.toMatchObject({ cause: { code: "23505" } });
    await expect(db.execute(sql`
      insert into passenger_documents (passenger_id, type, expires_on) values (${passenger.id}, 'dni', '2099-04-30')
    `)).rejects.toMatchObject({ cause: { code: "23514" } });
    await expect(db.execute(sql`update bookings set kind = 'separacion' where id = ${booking.id}`))
      .rejects.toMatchObject({ cause: { code: "23514" } });
    await expect(db.execute(sql`update bookings set held_seats = 0 where id = ${booking.id}`))
      .rejects.toMatchObject({ cause: { code: "23514" } });

    const down = readFileSync("drizzle/rollback/0020_passenger_documents_and_holds.down.sql", "utf8").split("--> statement-breakpoint");
    await db.transaction(async (tx) => {
      for (const statement of down) await tx.execute(sql.raw(rewriteSql(statement)));
    });
    await expect(readDocuments()).rejects.toMatchObject({ cause: { code: "42P01" } });
    await expect(db.execute(sql`select kind, held_seats from bookings`)).rejects.toMatchObject({ cause: { code: "42703" } });
    expect((await legacy()).rows).toEqual(original);
    await migrateNext();
    expect((await readDocuments()).rows).toHaveLength(1);
  } finally {
    await dispose();
  }
});

test("0021 links legacy booking variants to the same list items and rolls back without changing bookings", async () => {
  const { db, create, migrate, migrationsFolder, migrateNext, dispose, rewriteSql } = ownSchema(21);
  try {
    await create();
    await migrate(migrationsFolder);
    const [program] = (await db.execute(sql`
      insert into programs (mtpe_code, title, days, nights) values (22003, 'Prueba de listas', 2, 1) returning id
    `)).rows;
    const [departure] = (await db.execute(sql`
      insert into departures (program_id, date, quota_visible, price_double)
      values (${program.id}, '2099-04-01', true, 100) returning id
    `)).rows;
    const original: { id: string; agency: string; advisor: string | null }[] = (await db.execute(sql`
      insert into bookings (departure_id, agency, advisor) values
        (${departure.id}, 'agencia súr', 'Ána Núñez'),
        (${departure.id}, 'AGENCIA  SUR', 'ana nunez'),
        (${departure.id}, ' Agencia Sur ', null)
      returning id, agency, advisor
    `)).rows;

    await migrateNext();
    const { rows: agencies } = await db.execute(sql`select * from agencies`);
    const { rows: advisors } = await db.execute(sql`select * from advisors`);
    expect(agencies).toMatchObject([{ name: "AGENCIA SUR", normalized_key: "AGENCIA SUR" }]);
    expect(advisors).toMatchObject([{ name: "ANA NUNEZ", normalized_key: "ANA NUNEZ" }]);
    const read = () => db.execute(sql`select id, agency, advisor, agency_id, advisor_id from bookings`);
    expect((await read()).rows).toEqual(expect.arrayContaining(original.map((row) => ({
      ...row, agency_id: agencies[0].id, advisor_id: row.advisor === null ? null : advisors[0].id,
    }))));
    await db.transaction(async (tx) => {
      expect(await resolveBookingListItem(tx, "agency", { name: " \tAgencia SU\u0301R\u00a0 " })).toEqual({
        item: { id: agencies[0].id, name: "AGENCIA SUR" },
      });
      expect(await resolveBookingListItem(tx, "advisor", { name: "áNa Núñez" })).toEqual({
        item: { id: advisors[0].id, name: "ANA NUNEZ" },
      });
    });
    await expect(db.execute(sql`delete from agencies`)).rejects.toMatchObject({ cause: { code: "23001" } });

    const down = readFileSync("drizzle/rollback/0021_booking_lists.down.sql", "utf8").split("--> statement-breakpoint");
    await db.transaction(async (tx) => {
      for (const statement of down) await tx.execute(sql.raw(rewriteSql(statement)));
    });
    await expect(read()).rejects.toMatchObject({ cause: { code: "42703" } });
    await expect(db.execute(sql`select * from advisors`)).rejects.toMatchObject({ cause: { code: "42P01" } });
    expect((await db.execute(sql`select id, agency, advisor from bookings`)).rows).toEqual(expect.arrayContaining(original));
    await migrateNext();
    expect((await read()).rows).toHaveLength(3);
  } finally {
    await dispose();
  }
});

test("0022 preserves PT quantities as text and only rolls back when every value round-trips", async () => {
  const { db, create, migrate, migrationsFolder, migrateNext, dispose, rewriteSql } = ownSchema(22);
  try {
    await create();
    await migrate(migrationsFolder);
    await db.execute(sql`
      with program as (
        insert into programs (mtpe_code, title, days, nights) values (22004, 'Prueba de PT', 2, 1) returning id
      ), seeded as (
        insert into departures (program_id, date, quota_visible, price_double)
        select id, date, true, 100 from program cross join (values
          (date '2099-04-01'), (date '2099-04-02'), (date '2099-04-03'), (date '2099-04-04')
        ) as dates(date) returning id, date
      )
      insert into departure_operations (departure_id, type, op_state, initial_quota, pt_qty)
      select id, 'bloqueo', 'abierta', 5, case extract(day from date) when 1 then 4 when 2 then 0 when 3 then 2147483647 end
      from seeded
    `);

    const read = async () => (await db.execute(sql`
      select pt_qty from departure_operations join departures on departure_id = id order by date
    `)).rows.map(({ pt_qty }: { pt_qty: string | number | null }) => pt_qty);
    const set = (value: string) => db.execute(sql`
      update departure_operations set pt_qty = ${value} where departure_id = (select id from departures where date = '2099-04-01')
    `);
    await migrateNext();
    expect(await read()).toEqual(["4", "0", "2147483647", null]);
    const columns = await db.execute(sql`
      select data_type, character_maximum_length from information_schema.columns
      where table_schema = current_schema() and table_name = 'departure_operations' and column_name = 'pt_qty'
    `);
    expect(columns.rows).toEqual([{ data_type: "character varying", character_maximum_length: 80 }]);
    expect((await db.execute(sql`
      select conname from pg_constraint where conrelid = 'departure_operations'::regclass
        and conname = 'departure_operations_pt_qty_non_negative'
    `)).rows).toEqual([]);
    await set("X".repeat(80));
    await expect(set("X".repeat(81))).rejects.toMatchObject({ cause: { code: "22001" } });

    const down = readFileSync("drizzle/rollback/0022_pt_quantity_text.down.sql", "utf8");
    const journal = () => db.execute(sql.raw(rewriteSql('select created_at from "drizzle"."__drizzle_migrations" order by created_at')));
    const applied = (await journal()).rows;
    for (const invalid of ["AB12-X", "0045", "-1", "1.5", "2147483648", "9".repeat(80)]) {
      await set(invalid);
      await expect(db.execute(sql.raw(rewriteSql(down))))
        .rejects.toMatchObject({ cause: { message: expect.stringMatching(/pt_qty.*without data loss/) } });
      expect(await read()).toEqual([invalid, "0", "2147483647", null]);
      expect((await journal()).rows).toEqual(applied);
    }
    await set("4");
    await db.execute(sql.raw(rewriteSql(down)));
    expect(await read()).toEqual([4, 0, 2147483647, null]);
    await expect(set("-1")).rejects.toMatchObject({ cause: { code: "23514", constraint: "departure_operations_pt_qty_non_negative" } });
    expect((await journal()).rows).toEqual(applied.slice(0, -1));
    await migrateNext();
    expect(await read()).toEqual(["4", "0", "2147483647", null]);
  } finally {
    await dispose();
  }
}, 60_000);

test("spec 015 R1: defaults settings and country lists to empty arrays", async () => {
  const { rows: defaults } = await getDb().execute(sql`
    insert into settings default values
    returning contact_label, default_conditions, default_hotel_notes, default_rate_notes, default_supplement_notes
  `);
  expect(defaults).toEqual([{
    contact_label: null,
    default_conditions: [],
    default_hotel_notes: [],
    default_rate_notes: [],
    default_supplement_notes: [],
  }]);
  const { rows: countries } = await getDb().execute(sql`insert into countries (name) values ('Turquía') returning cities`);
  expect(countries).toEqual([{ cities: [] }]);
  await expect(getDb().execute(sql`update countries set cities = null`)).rejects.toMatchObject({ cause: { code: "23502" } });
});

test("spec 015 R1: a countdown is restricted to the countdown slot", async () => {
  const db = getDb();
  const [asset] = await db.insert(mediaAssets).values(R2_IMAGE).returning();
  const { rows } = await db.execute(sql`
    insert into banners (slot, alt, media_asset_id) values ('fin_catalogo', 'Oferta', ${asset.id})
    returning title, countdown_enabled, countdown_ends_at
  `);
  expect(rows).toEqual([{ title: null, countdown_enabled: false, countdown_ends_at: null }]);
  await expect(db.execute(sql`update banners set countdown_enabled = true`)).rejects.toMatchObject({ cause: { code: "23514" } });
  await expect(db.execute(sql`update banners set countdown_ends_at = '2027-01-31T00:00:00Z'`)).rejects.toMatchObject({ cause: { code: "23514" } });
  await db.execute(sql`update banners set slot = 'fin_catalogo_contador', countdown_enabled = true, countdown_ends_at = '2027-01-31T00:00:00Z'`);
  await expect(db.execute(sql`update banners set alt = null`)).rejects.toMatchObject({ cause: { code: "23502" } });
});
