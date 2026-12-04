import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { assignPromotion, upsertPromotion } from "../../app/admin/promociones/actions";
import { getDb } from "../../db/client";
import { departures, programs, promotions, users } from "../../db/schema";
import type { Role } from "../auth/session";
import { isPromotionActive } from "./rules";

const base = process.env.TEST_DATABASE_URL;
if (!base) throw new Error("TEST_DATABASE_URL is required for database tests");
// Separate database per file (parallel files truncate users in a shared one). Real requireRole; only the session is stubbed.
const testDb = `megatravel_test_promotions_${process.pid}`;
const root = drizzle({ connection: base });
const lookup = vi.hoisted(() => vi.fn());
vi.mock("next/headers", async () => {
  const { SESSION_COOKIE } = await vi.importActual<typeof import("../auth/session")>("../auth/session");
  return { cookies: async () => new Map([[SESSION_COOKIE, { value: "promo" }]]) };
});
vi.mock(import("../auth/session"), async (load) => ({ ...(await load()), validateSessionToken: lookup }));

const ARGON = `$argon2id$v=19$m=19456,t=2,p=1$${"C".repeat(21)}A$${"C".repeat(42)}A`;
const SUMMER = { label: "Verano", color: "#FF6600", startsOn: "2027-01-01", endsOn: "2027-01-31" };
const MISSING = "00000000-0000-4000-8000-000000000000";
const people: Partial<Record<Role, string>> = {};
let trips: string[] = [];
const conn = () => getDb();
const login = (role: Role) => lookup.mockResolvedValue({ userId: people[role]!, role });
const trip = () => conn().select().from(departures).orderBy(departures.date);
const promotion = async () => ((await upsertPromotion(null, SUMMER)) as { id: string }).id;

beforeAll(async () => {
  await root.execute(sql.raw(`drop database if exists "${testDb}"`));
  await root.execute(sql.raw(`create database "${testDb}"`));
  vi.stubEnv("DATABASE_URL", Object.assign(new URL(base), { pathname: `/${testDb}` }).href);
  await migrate(conn(), { migrationsFolder: "./drizzle" });
});

beforeEach(async () => {
  await conn().execute(sql`truncate ${programs}, ${promotions}, ${users} cascade`);
  const staff = (["marketing", "producto", "administrador"] as const).map((role) => ({ email: `${role}@p.test`, passwordHash: ARGON, role }));
  (await conn().insert(users).values(staff).returning()).forEach((user) => (people[user.role] = user.id));
  const [program] = await conn().insert(programs).values({ mtpeCode: 10001, title: "Caribe", days: 6, nights: 5 }).returning();
  const rows = ["2027-01-10", "2027-02-10", "2027-03-10"].map((date) => ({ programId: program.id, date, quotaVisible: true, priceDouble: "999.00" }));
  trips = (await conn().insert(departures).values(rows).returning()).map((row) => row.id);
  login("marketing");
});

afterAll(async () => {
  await conn().$client.end();
  await root.execute(sql.raw(`drop database "${testDb}"`));
  await root.$client.end();
  vi.unstubAllEnvs();
});

test("upsertPromotion creates and then replaces label, color and range; a missing id is a conflict", async () => {
  const id = await promotion();
  expect(await upsertPromotion(id, { ...SUMMER, label: " Invierno ", endsOn: "2027-02-28" })).toEqual({ id });
  const replaced = { label: "Invierno", color: "#FF6600", startsOn: "2027-01-01", endsOn: "2027-02-28", createdBy: people.marketing };
  expect(await conn().select().from(promotions)).toMatchObject([replaced]);
  expect(await upsertPromotion(MISSING, SUMMER)).toEqual({ error: "conflict" });
});

test("upsertPromotion rejects short color, missing field, impossible date, inverted range, unknown field; writes nothing", async () => {
  const bad = [{ color: "#F60" }, { label: undefined }, { endsOn: "2027-02-30" }, { startsOn: "2027-02-01" }, { extra: 1 }];
  for (const change of bad) expect(await upsertPromotion(null, { ...SUMMER, ...change })).toEqual({ error: "validation" });
  expect(await conn().$count(promotions)).toBe(0);
});

test("a saved range is shown on its first and last day only (isPromotionActive, agency zone)", async () => {
  const [row] = await conn().select().from(promotions).where(eq(promotions.id, await promotion()));
  const at = (iso: string) => isPromotionActive(row, { timezone: "America/Lima", now: new Date(iso) });
  const edges /* Lima is UTC-5: 2027-01-01T04:59Z is still 2026-12-31 there */ = ["2027-01-01T04:59:00Z", "2027-01-01T05:00:00Z", "2027-02-01T04:59:00Z", "2027-02-01T05:00:00Z"];
  expect(edges.map(at)).toEqual([false, true, true, false]);
});

const v1 = (...ids: string[]) => ids.map((id) => ({ id, version: 1 }));

test("assignPromotion sets 1 departure, or several in one action, and bumps their version", async () => {
  const id = await promotion();
  expect(await assignPromotion(v1(trips[0]), id)).toEqual({ departures: [{ id: trips[0], version: 2 }] });
  expect(await assignPromotion(v1(trips[1], trips[2]), id)).toMatchObject({ departures: { length: 2 } });
  expect((await trip()).map((row) => [row.promotionId, row.updatedBy])).toEqual(Array(3).fill([id, people.marketing]));
  await assignPromotion(trips.map((trip) => ({ id: trip, version: 2 })), null);
  expect((await trip()).map((row) => row.promotionId)).toEqual([null, null, null]);
});

test("assignPromotion is all or nothing; a stale version (ADR-005) or missing departure is conflict; bad input is validation", async () => {
  const [id, other] = [await promotion(), await promotion()];
  expect(await assignPromotion(v1(trips[0]), id)).toMatchObject({ departures: [{ version: 2 }] });
  const before = await trip();
  // A second editor still holding version 1 of trips[0] must not overwrite the first assignment.
  expect(await assignPromotion(v1(...trips), other)).toEqual({ error: "conflict" });
  expect(await assignPromotion(v1(trips[1], MISSING), id)).toEqual({ error: "conflict" });
  expect(await assignPromotion(v1(trips[1]), MISSING)).toEqual({ error: "validation" });
  for (const bad of [[], v1("x"), v1(trips[1], trips[1]), [{ id: trips[1] }], [trips[1]]])
    expect(await assignPromotion(bad, null)).toEqual({ error: "validation" });
  expect(await trip()).toEqual(before);
});

test("producto and administrador may manage promotions; any other role is forbidden", async () => {
  for (const role of ["producto", "administrador"] as const) {
    login(role);
    await promotion();
  }
  lookup.mockResolvedValue({ userId: people.marketing!, role: "otro" });
  expect(await upsertPromotion(null, SUMMER)).toEqual({ error: "forbidden" });
  expect(await assignPromotion(v1(...trips), null)).toEqual({ error: "forbidden" });
  expect(await conn().$count(promotions)).toBe(2);
});
