import { spawnSync } from "node:child_process";
import { getTableName, is, sql } from "drizzle-orm";
import { getTableConfig, PgTable } from "drizzle-orm/pg-core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as s from "../src/db/schema";
import { createTestSchema } from "../src/db/test-schema";
import { connectResetDatabase, runReset, tablePolicies, type ResetStorage } from "./reset-develop";

it("rejects a Railway environment other than develop before connecting", () => {
  const result = spawnSync(process.execPath, ["--disable-warning=MODULE_TYPELESS_PACKAGE_JSON", "scripts/reset-develop.ts"], {
    env: { NODE_ENV: "test", RAILWAY_ENVIRONMENT_NAME: "production" },
    encoding: "utf8",
  });

  expect(result.status).toBe(1);
  expect(result.stderr.trim()).toBe("reset_error WRONG_ENVIRONMENT");
}, 15_000);

it("classifies every exported table and uses its actual primary key", () => {
  const tables = new Map(Object.values(s).filter((item) => is(item, PgTable))
    .map((table) => [getTableName(table), getTableConfig(table)]));
  expect(tablePolicies.map(([name]) => name).sort()).toEqual([...tables.keys()].sort());
  for (const [name, action, ...columns] of tablePolicies) {
    if (action === "keep") continue;
    const table = tables.get(name)!;
    const primary = table.primaryKeys.flatMap(({ columns }) => columns.map(({ name }) => name));
    primary.push(...table.columns.filter((column) => column.primary).map(({ name }) => name));
    expect(columns.length ? columns : ["id"], name).toEqual(primary);
  }
});

const KEEP = "admin-fixture@example.test";
const REMOVE = "booking-fixture@example.test";
const DOCUMENT = "PASSPORT-FIXTURE-123";
const SHARED = "develop/programas/shared.webp";
const UNUSED = "develop/programas/unreferenced.webp";
const FLAG = "develop/paises_banderas/flag.webp";
const LOGO = "develop/aerolineas/logo.webp";
const UNUSED_LOGO = "develop/aerolineas/unused.webp";
const UNTRACKED_LOGO = "develop/aerolineas/untracked.webp";
const BLOG = "develop/mega-blog/blog.webp";
const POSTER = "develop/banners/poster.webp";
const TICKET = "develop/programas/ticket.mp4";
const ORPHAN = "develop/odd-folder/orphan.webp";
const FOREIGN_PUBLIC = "production/programas/never-delete.webp";
const PRIVATE = "develop/operations/private.jpg";
const FOREIGN_PRIVATE = "production/operations/private.jpg";

async function seed(db: ReturnType<typeof createTestSchema>["db"]) {
  const passwordHash = `$argon2id$v=19$m=19456,t=2,p=1$${"A".repeat(22)}$${"A".repeat(43)}`;
  const [keep, remove] = await db.insert(s.users).values([
    { email: KEEP, passwordHash, role: "administrador", displayName: "Fixture Admin" },
    { email: REMOVE, passwordHash, role: "reservas", displayName: "Fixture Reservations" },
  ]).returning();
  const expiresAt = new Date("2099-01-01T00:00:00Z");
  await db.insert(s.sessions).values([
    { id: "a".repeat(64), userId: keep.id, expiresAt },
    { id: "b".repeat(64), userId: remove.id, expiresAt },
  ]);
  const thumbnail = { folder: "programas", kind: "image", source: "r2", mimeType: "image/webp", bytes: 12, width: 1, sha256: "c".repeat(64), title: "Fixture" } as const;
  const [shared, unused] = await db.insert(s.mediaAssets).values([
    { ...thumbnail, objectKey: SHARED },
    { ...thumbnail, objectKey: UNUSED },
    { ...thumbnail, objectKey: FLAG },
    { ...thumbnail, folder: "aerolineas", objectKey: UNUSED_LOGO },
  ]).returning();
  const [banner] = await db.insert(s.banners).values({
    slot: "hero", mediaAssetId: shared.id, alt: "Fixture", linkUrl: "/programas/101", createdBy: remove.id,
  }).returning();
  await db.insert(s.bannerSlides).values({
    bannerId: banner.id, position: 1, mediaAssetId: shared.id, linkUrl: "https://fixture.test/programas/102?from=slide",
  });
  const [zone] = await db.insert(s.zones).values({ name: "Fixture" }).returning();
  const [dest] = await db.insert(s.destinations).values({ name: "Fixture" }).returning();
  const [country] = await db.insert(s.countries).values({ name: "Fixture", iso2: "PE", flagKey: FLAG }).returning();
  const [category] = await db.insert(s.categories).values({ name: "Fixture" }).returning();
  const [airline] = await db.insert(s.airlines).values({ name: "Fixture", iata: "FX", logoKey: LOGO }).returning();
  await db.insert(s.hotelCategories).values({ name: "Fixture" });
  await db.insert(s.origins).values({ name: "Fixture" });
  const [line] = await db.insert(s.cruiseLines).values({ name: "Fixture" }).returning();
  const [promo] = await db.insert(s.promotions).values({ name: "Fixture", label: "Fixture", color: "#112233" }).returning();
  const [tour] = await db.insert(s.tourCatalog).values({ name: "Fixture", body: "Fixture", mediaAssetId: shared.id }).returning();
  await db.insert(s.blogPosts).values({ guid: "fixture", title: "Fixture", summary: "Fixture", articleUrl: "https://fixture.test/post", imageKey: BLOG, position: 1 });
  await db.insert(s.blogSyncRuns).values({ status: "ok", source: "manual", actor: "fixture" });
  await db.update(s.settings).set({ generalTermsUrl: `https://fixture.test/assets/${POSTER}` });
  await db.insert(s.cmsAuditEvents).values({ actor: REMOVE, entity: "user", entityId: remove.id, action: "alta" });
  const programFields = { title: "Fixture", days: 3, nights: 2, destinationId: dest.id, categoryId: category.id, cruiseLineId: line.id };
  const [program, related] = await db.insert(s.programs).values([
    { ...programFields, mtpeCode: 101 },
    { ...programFields, mtpeCode: 102 },
  ]).returning();
  const programId = program.id;
  const lineFields = { programId, position: 1 };
  const [departure] = await db.insert(s.departures).values({ programId, date: "2099-01-01", quotaVisible: true, priceDouble: "50.00" }).returning();
  const departureId = departure.id;
  for (const table of [s.programRates, s.supplements]) {
    await db.insert(table).values({ ...lineFields, label: "Fixture", amount: "10.00" });
  }
  await db.insert(s.itineraryDays).values({ programId, day: 1, title: "Fixture", body: "Fixture" });
  await db.insert(s.programListItems).values({ ...lineFields, kind: "incluye", body: "Fixture" });
  await db.insert(s.programHotels).values({ ...lineFields, country: "Fixture", city: "Fixture", hotel: "Fixture", hotelCategory: "Fixture" });
  await db.insert(s.optionalTours).values({ ...lineFields, name: "Fixture", body: "Fixture", mediaAssetId: unused.id });
  await db.insert(s.programOptionalTours).values({ ...lineFields, tourId: tour.id });
  await db.insert(s.programRelated).values({ ...lineFields, relatedId: related.id });
  await db.insert(s.programZones).values({ ...lineFields, zoneId: zone.id });
  await db.insert(s.programCardPromotions).values({ ...lineFields, promotionId: promo.id });
  await db.insert(s.programCountries).values({ programId, targetId: country.id });
  await db.insert(s.programAirlines).values({ programId, targetId: airline.id });
  await db.insert(s.quotaHistory).values({ departureId, oldQuota: 1, newQuota: 2, source: "manual", actor: "fixture" });
  await db.insert(s.stateChanges).values([
    { entity: "program", entityId: programId, fromState: "borrador", toState: "publicado", source: "manual", actor: "fixture" },
    { entity: "departure", entityId: departureId, fromState: "borrador", toState: "publicado", source: "manual", actor: "fixture" },
  ]);
  await db.insert(s.programMedia).values({ ...lineFields, slot: "hero", mediaAssetId: shared.id });
  const download = `develop/descargables/${programId}/${related.id}.pdf`;
  await db.insert(s.programDownloads).values({ programId, kind: "pdf", mode: "upload", objectKey: download, fileName: "fixture.pdf", mimeType: "application/pdf", bytes: 12 });
  await db.insert(s.mediaVideoUploads).values({ objectKey: TICKET, folder: "programas", mimeType: "video/mp4", bytes: 12, expiresAt, createdBy: keep.id });
  await db.insert(s.departureOperations).values({ departureId, type: "bloqueo", opState: "abierta", initialQuota: 1 });
  await db.insert(s.quotaMovements).values({ departureId, kind: "ampliacion", delta: 1, reason: "Fixture", origin: "operaciones" });
  await db.insert(s.operationDeadlines).values({ departureId, label: "Fixture", dueOn: "2099-01-01", closedBy: remove.id });
  await db.insert(s.operationNotes).values({ departureId, body: "Fixture" });
  const [agency] = await db.insert(s.agencies).values({ name: "Fixture", normalizedKey: "fixture" }).returning();
  const [advisor] = await db.insert(s.advisors).values({ name: "Fixture", normalizedKey: "fixture" }).returning();
  const [booking] = await db.insert(s.bookings).values({ departureId, agency: "Fixture", agencyId: agency.id, advisorId: advisor.id }).returning();
  const [passenger] = await db.insert(s.passengers).values({ bookingId: booking.id, name: "Passenger Fixture" }).returning();
  await db.insert(s.passengerDocuments).values({ passengerId: passenger.id, type: "pasaporte", number: DOCUMENT });
  const legacy = `operations/${departureId}/${related.id}.jpg`;
  await db.insert(s.operationAttachments).values([PRIVATE, legacy, FOREIGN_PRIVATE].map((storageKey) => ({
    departureId, storageKey, name: "Fixture", mime: "image/jpeg", bytes: 12, width: 1, height: 1,
  })));
  await db.insert(s.operationAudit).values({ entity: "booking", entityId: booking.id, action: "alta", actor: "fixture" });
  await db.insert(s.alertReads).values({ userId: remove.id, alertKey: "fixture" });
  return { keep, passwordHash, download, legacy };
}

describe("develop reset against a migrated PostgreSQL database", { timeout: 15_000 }, () => {
  let fixture: ReturnType<typeof createTestSchema>;
  let data: Awaited<ReturnType<typeof seed>>;
  let publicKeys: Set<string>;
  let privateKeys: Set<string>;
  let storage: ResetStorage;
  let beforeDelete: () => Promise<void>;
  let fail: string | undefined;

  beforeEach(async () => {
    fixture = createTestSchema();
    await fixture.create();
    await fixture.migrate();
    data = await seed(fixture.db);
    publicKeys = new Set([SHARED, UNUSED, FLAG, LOGO, UNUSED_LOGO, UNTRACKED_LOGO, BLOG, POSTER, TICKET, ORPHAN, FOREIGN_PUBLIC, data.download]);
    privateKeys = new Set([PRIVATE, data.legacy, FOREIGN_PRIVATE]);
    beforeDelete = async () => undefined;
    fail = undefined;
    storage = {
      identity: "fixture-storage",
      async *listPublic() {
        for (const key of publicKeys) yield { key, bytes: 12 };
      },
      deleteObject: vi.fn(async (target, key) => {
        await beforeDelete();
        if (key === fail) throw new Error("private failure details");
        const objects = target === "public" ? publicKeys : privateKeys;
        if (!objects.delete(key)) throw Object.assign(new Error("missing object"), { name: "NoSuchKey" });
      }),
    };
  });

  afterEach(async () => fixture?.drop());

  async function invoke(args: string[] = [], env: Record<string, string | undefined> = {}) {
    const output: string[] = [];
    const errors: string[] = [];
    const code = await runReset({
      args, env: { RAILWAY_ENVIRONMENT_NAME: "develop", RESET_KEEP_EMAIL: `  ${KEEP.toUpperCase()}  `, ...env },
      connect: () => connectResetDatabase(fixture.url),
      openStorage: async () => storage,
      output: (line) => output.push(line),
      error: (line) => errors.push(line),
    });
    const digest = /^reset_plan digest=([0-9a-f]{64})$/.exec(output.at(-1) ?? "")?.[1];
    return { code, output, errors, digest };
  }

  async function snapshot() {
    const actual: { rows: { name: string }[] } = await fixture.db.execute(sql`SELECT tablename AS name FROM pg_tables WHERE schemaname = current_schema() ORDER BY tablename`);
    expect(actual.rows.map(({ name }) => name)).toEqual(tablePolicies.map(([name]) => name).sort());
    return Object.fromEntries(await Promise.all(tablePolicies.map(async ([name]) => {
      const result: { rows: { row: Record<string, unknown> }[] } = await fixture.db.execute(
        sql`SELECT to_jsonb(t) AS row FROM ${sql.identifier(name)} t ORDER BY to_jsonb(t)::text`,
      );
      return [name, result.rows.map(({ row }) => row)] as const;
    })));
  }

  async function approvedDigest() {
    const plan = await invoke();
    expect(plan.errors).toEqual([]);
    expect(plan.code).toBe(0);
    expect(plan.digest).toMatch(/^[0-9a-f]{64}$/);
    return plan.digest;
  }

  it("reports counts, masks output and leaves every database row and object intact on dry run", async () => {
    const before = await snapshot();
    expect(Object.values(before).every((rows) => rows.length > 0)).toBe(true);
    const plan = await invoke();
    expect(plan.code).toBe(0);
    expect(plan.output).toHaveLength(tablePolicies.length + 13);
    expect(plan.output).toContain("table programs delete=2 keep=0");
    expect(plan.output).toContain("table media_assets delete=1 keep=3");
    expect(plan.output).toContain("table users delete=1 keep=1");
    expect(plan.output).toContain("public aerolineas delete=0 delete_bytes=0 keep=3 keep_bytes=36");
    expect(plan.output).toContain("public programas delete=2 delete_bytes=24 keep=1 keep_bytes=12");
    expect(plan.output).toContain("public otros delete=1 delete_bytes=12 keep=0 keep_bytes=0");
    expect(plan.output).toContain("private delete=2 keep=1");
    expect(plan.output).toContain("banners_with_program_links count=1");
    expect(plan.output).toContain('user keep administrador "Fixture Admin" a***@example.test');
    expect(plan.output).toContain('user delete reservas "Fixture Reservations" b***@example.test');
    for (const secret of [KEEP, REMOVE, DOCUMENT, SHARED, PRIVATE, data.legacy, "odd-folder", data.passwordHash, "https://fixture.test"]) {
      expect(plan.output.join("\n")).not.toContain(secret);
    }
    expect(plan.digest).toBe(await approvedDigest());
    expect(await snapshot()).toEqual(before);
    expect(storage.deleteObject).not.toHaveBeenCalled();
    expect(publicKeys.size).toBe(12);
    expect(privateKeys.size).toBe(3);
  });

  it("applies the full plan, keeps audit rows and the admin session, and deletes objects after SQL commit", async () => {
    const before = await snapshot();
    beforeDelete = async () => expect(await fixture.db.select().from(s.programs)).toEqual([]);
    const result = await invoke(["--apply"], { RESET_DIGEST: await approvedDigest() });
    expect(result.errors).toEqual([]);
    const after = await snapshot();
    for (const [name, policy] of tablePolicies) {
      if (policy === "delete" || policy === "program-history") expect(after[name], name).toEqual([]);
      if (policy === "keep" && name !== "banners") expect(after[name], name).toEqual(before[name]);
    }
    expect(after.banners).toEqual(before.banners.map((banner) => ({ ...banner, created_by: null })));
    expect(after.users).toEqual(before.users.filter(({ email }) => email === KEEP));
    expect(after.sessions).toEqual(before.sessions.filter(({ user_id }) => user_id === data.keep.id));
    expect(after.media_assets.map(({ object_key }) => object_key).sort()).toEqual([SHARED, FLAG, UNUSED_LOGO].sort());
    expect([...publicKeys].sort()).toEqual([SHARED, FLAG, LOGO, UNUSED_LOGO, UNTRACKED_LOGO, BLOG, POSTER, FOREIGN_PUBLIC].sort());
    expect([...privateKeys]).toEqual([FOREIGN_PRIVATE]);
    expect(result.output).toEqual(["reset_ok rows=38 public=4 private=2 failed=0 referenced=0"]);
    await expect(fixture.db.execute(sql`UPDATE cms_audit_events SET actor = 'changed'`)).rejects.toThrow();
    await expect(fixture.db.execute(sql`DELETE FROM cms_audit_events`)).rejects.toThrow();
    const rerun = await invoke();
    expect(rerun.code).toBe(0);
    expect(rerun.output).toContain("plan_totals rows=0 cleanup_pending=0");
  });

  it("rejects missing, inactive and non-admin keep users without writes", async () => {
    const before = await snapshot();
    for (const [email, code] of [["", "KEEP_EMAIL_REQUIRED"], ["missing@example.test", "KEEP_ADMIN_REQUIRED"], [REMOVE, "KEEP_ADMIN_REQUIRED"]]) {
      expect(await invoke([], { RESET_KEEP_EMAIL: email })).toMatchObject({ code: 1, errors: [`reset_error ${code}`] });
    }
    expect(await invoke(["--apply"])).toMatchObject({ code: 1, errors: ["reset_error RESET_DIGEST_REQUIRED"] });
    expect(await snapshot()).toEqual(before);
    await fixture.db.execute(sql`UPDATE users SET active = false WHERE email = ${KEEP}`);
    expect(await invoke()).toMatchObject({ code: 1, errors: ["reset_error KEEP_ADMIN_REQUIRED"] });
    expect(storage.deleteObject).not.toHaveBeenCalled();
  });

  it("rejects unclassified physical schema additions", async () => {
    await fixture.db.execute(sql`CREATE TABLE new_unclassified_table (id int PRIMARY KEY)`);
    expect(await invoke()).toMatchObject({ code: 1, errors: ["reset_error UNCLASSIFIED_SCHEMA"] });
  });

  it("rolls back when deletion identities change without a count change", async () => {
    const digest = await approvedDigest();
    await fixture.db.execute(sql`UPDATE operation_notes SET id = gen_random_uuid()`);
    const before = await snapshot();
    expect(await invoke(["--apply"], { RESET_DIGEST: digest })).toMatchObject({ code: 1, errors: ["reset_error PLAN_CHANGED"] });
    expect(await snapshot()).toEqual(before);
    expect(storage.deleteObject).not.toHaveBeenCalled();
  });

  it("rolls back SQL and the cleanup journal on a late delete failure", async () => {
    const digest = await approvedDigest();
    const before = await snapshot();
    await fixture.db.execute(sql`
      CREATE FUNCTION forbid_fixture_delete() RETURNS trigger LANGUAGE plpgsql
      AS $$ BEGIN RAISE EXCEPTION 'sensitive fixture error'; END; $$;
      CREATE TRIGGER forbid_fixture_delete BEFORE DELETE ON users FOR EACH ROW EXECUTE FUNCTION forbid_fixture_delete();
    `);
    expect(await invoke(["--apply"], { RESET_DIGEST: digest })).toMatchObject({ code: 1, errors: ["reset_error FAILED P0001"] });
    expect(await snapshot()).toEqual(before);
    expect(storage.deleteObject).not.toHaveBeenCalled();
  });

  it("blocks a concurrent insert while checking the plan and applying the SQL reset", async () => {
    const digest = await approvedDigest();
    const list = storage.listPublic;
    let blocked = false;
    storage.listPublic = async function* () {
      const writer = await connectResetDatabase(fixture.url);
      try {
        await writer.query("SET lock_timeout = '100ms'");
        await expect(writer.query("INSERT INTO zones (name) VALUES ('concurrent')")).rejects.toMatchObject({ code: "55P03" });
        blocked = true;
      } finally {
        await writer.close();
      }
      yield* list();
    };
    expect(await invoke(["--apply"], { RESET_DIGEST: digest })).toMatchObject({ code: 0 });
    expect(blocked).toBe(true);
  });

  it("continues after an object failure and resumes exact journaled keys idempotently", async () => {
    fail = data.legacy;
    const result = await invoke(["--apply"], { RESET_DIGEST: await approvedDigest() });
    expect(result).toMatchObject({ code: 1, errors: ["reset_error OBJECT_CLEANUP_PENDING rows=38 public=4 private=1 failed=1 referenced=0"] });
    expect([...privateKeys].sort()).toEqual([FOREIGN_PRIVATE, data.legacy].sort());
    expect(await fixture.db.select().from(s.programs)).toEqual([]);
    expect(storage.deleteObject).toHaveBeenCalledTimes(6);

    const newOrphan = "develop/programas/new-unplanned.webp";
    publicKeys.add(newOrphan);
    privateKeys.delete(data.legacy);
    fail = undefined;
    const retry = await invoke(["--objects-only"]);
    expect(retry).toMatchObject({ code: 0, output: ["reset_ok rows=0 public=0 private=1 failed=0 referenced=0"] });
    expect(storage.deleteObject).toHaveBeenLastCalledWith("private", data.legacy);
    expect(publicKeys.has(newOrphan)).toBe(true);
    expect(await invoke(["--objects-only"])).toMatchObject({ code: 0, output: ["reset_ok rows=0 public=0 private=0 failed=0 referenced=0"] });
    expect(storage.deleteObject).toHaveBeenCalledTimes(7);
  });

  it("keeps journaled public objects that are protected at retry time", async () => {
    fail = ORPHAN;
    expect(await invoke(["--apply"], { RESET_DIGEST: await approvedDigest() })).toMatchObject({ code: 1 });
    await fixture.db.update(s.settings).set({ generalTermsUrl: `https://fixture.test/${ORPHAN}` });
    // Simulate a pending deletion from a reset that did not yet protect airline logos.
    publicKeys.add(UNTRACKED_LOGO);
    await fixture.db.execute(sql`INSERT INTO reset_develop_object_cleanup (target, key, storage_identity)
      VALUES ('public', ${UNTRACKED_LOGO}, ${storage.identity})`);
    fail = undefined;
    expect(await invoke(["--objects-only"])).toMatchObject({
      code: 0,
      output: ["reset_ok rows=0 public=0 private=0 failed=0 referenced=2"],
    });
    expect(publicKeys.has(ORPHAN)).toBe(true);
    expect(publicKeys.has(UNTRACKED_LOGO)).toBe(true);
    expect(storage.deleteObject).toHaveBeenCalledTimes(6);
  });
});
