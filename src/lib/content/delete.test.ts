import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { confirmDelete, previewDelete } from "../../app/admin/programas/actions";
import { getDb } from "../../db/client";
import * as s from "../../db/schema";
import type { Role } from "../auth/session";

const pg = process.env.TEST_DATABASE_URL;
if (!pg) throw new Error("TEST_DATABASE_URL is required for database tests");

// One database for this file only (parallel files truncate users); requireRole is real, the session is replaced.
const own = `megatravel_test_delete_${process.pid}`;
const maintenance = drizzle({ connection: pg });
const whoami = vi.hoisted(() => vi.fn());
vi.mock("next/headers", async () => {
  const { SESSION_COOKIE } = await vi.importActual<typeof import("../auth/session")>("../auth/session");
  const store = new Map([[SESSION_COOKIE, { value: "del" }]]);
  return { cookies: () => Promise.resolve(store) };
});
vi.mock(import("../auth/session"), async (real) => ({ ...(await real()), validateSessionToken: whoami }));

const HASHED = `$argon2id$v=19$m=19456,t=2,p=1$${"D".repeat(21)}A$${"D".repeat(42)}A`;
const team: Partial<Record<Role, string>> = {};
const q = () => getDb();
const actAs = (role: Role) => whoami.mockResolvedValue({ userId: team[role]!, role });
const sizes = () => Promise.all([s.programs, s.departures, s.quotaHistory, s.programRates, s.programCountries, s.promotions].map((x) => q().$count(x)));
let [program, departure, country, promotion] = ["", "", "", ""];

// A program with 2 departures (one with 2 quota changes), 1 rate and 1 country link.
const PROGRAM_CASCADE = { programs: 1, departures: 2, quota_history: 2, program_rates: 1, supplements: 0, itinerary_days: 0,
  program_list_items: 0, program_hotels: 0, optional_tours: 0, program_countries: 1, program_categories: 0, program_airlines: 0 };

beforeAll(async () => {
  await maintenance.execute(sql.raw(`drop database if exists "${own}"`));
  await maintenance.execute(sql.raw(`create database "${own}"`));
  vi.stubEnv("DATABASE_URL", Object.assign(new URL(pg), { pathname: `/${own}` }).href);
  await migrate(q(), { migrationsFolder: "./drizzle" });
});

beforeEach(async () => {
  await q().execute(sql`truncate ${s.programs}, ${s.promotions}, ${s.countries}, ${s.zones}, ${s.users} cascade`);
  const rows = (["marketing", "producto", "administrador"] as const).map((role) => ({ email: `${role}@x.test`, passwordHash: HASHED, role }));
  for (const user of await q().insert(s.users).values(rows).returning()) team[user.role] = user.id;
  [{ id: promotion }] = await q().insert(s.promotions).values({ label: "Hot", color: "#000000", startsOn: "2027-01-01", endsOn: "2027-01-02" }).returning();
  [{ id: country }] = await q().insert(s.countries).values({ name: "Italia" }).returning();
  [{ id: program }] = await q().insert(s.programs).values({ title: "Roma", days: 5, nights: 4 }).returning();
  const base = { programId: program, quotaVisible: true, priceDouble: "500.00" };
  [{ id: departure }] = await q().insert(s.departures).values([{ ...base, date: "2027-05-01" }, { ...base, date: "2027-06-01" }]).returning();
  await q().insert(s.quotaHistory).values([10, 9].map((newQuota) => ({ departureId: departure, newQuota, source: "manual" as const, actor: "x" })));
  await q().insert(s.programRates).values({ programId: program, label: "Doble", amount: "500.00", position: 1 });
  await q().insert(s.programCountries).values({ programId: program, targetId: country });
  actAs("administrador");
});

afterAll(async () => {
  await q().$client.end();
  await maintenance.execute(sql.raw(`drop database "${own}"`));
  await maintenance.$client.end();
  vi.unstubAllEnvs();
});

test.each(["producto", "marketing"] as const)("%s cannot preview or delete: forbidden and nothing changes", async (role) => {
  actAs(role);
  const before = await sizes();
  expect(await previewDelete("program", program)).toEqual({ error: "forbidden" });
  expect(await confirmDelete("program", program, PROGRAM_CASCADE)).toEqual({ error: "forbidden" });
  expect(await sizes()).toEqual(before);
});

test("Administrador without confirmation gets only the count; a different number or table set is a conflict; nothing is deleted", async () => {
  const before = await sizes();
  expect(await previewDelete("program", program)).toEqual({ counts: PROGRAM_CASCADE });
  for (const wrong of [{ ...PROGRAM_CASCADE, departures: 1 }, { programs: 1 }, { ...PROGRAM_CASCADE, users: 0 }])
    expect(await confirmDelete("program", program, wrong)).toEqual({ error: "conflict" });
  expect(await sizes()).toEqual(before);
});

test("the right confirmation deletes the program and its cascade; the state log stays", async () => {
  await q().insert(s.stateChanges).values({ entity: "program", entityId: program, fromState: "borrador", toState: "publicado", source: "manual", actor: "x" });
  expect(await confirmDelete("program", program, PROGRAM_CASCADE)).toEqual({ deleted: PROGRAM_CASCADE });
  expect([...(await sizes()), await q().$count(s.stateChanges)]).toEqual([0, 0, 0, 0, 0, 1, 1]);
});

test("a departure goes with its quota history; a promotion or term in use is a conflict, once unused it deletes alone", async () => {
  const counts = { departures: 1, quota_history: 2 };
  expect(await previewDelete("departure", departure)).toEqual({ counts });
  expect(await confirmDelete("departure", departure, counts)).toEqual({ deleted: counts });
  expect(await sizes()).toEqual([1, 1, 0, 1, 1, 1]);
  await q().update(s.departures).set({ promotionId: promotion });
  expect(await previewDelete("promotion", promotion)).toEqual({ error: "conflict" });
  expect(await confirmDelete("country", country, { countries: 1 })).toEqual({ error: "conflict" });
  await q().update(s.departures).set({ promotionId: null });
  expect(await previewDelete("promotion", promotion)).toEqual({ counts: { promotions: 1 } });
  expect(await confirmDelete("promotion", promotion, { promotions: 1 })).toEqual({ deleted: { promotions: 1 } });
  const [{ id: zone }] = await q().insert(s.zones).values({ name: "Europa" }).returning();
  expect(await confirmDelete("zone", zone, { zones: 1 })).toEqual({ deleted: { zones: 1 } });
});

test("bad entity, id or confirmation is validation; an unknown id is conflict", async () => {
  expect(await previewDelete("users", program)).toEqual({ error: "validation" });
  expect(await previewDelete("program", "1")).toEqual({ error: "validation" });
  expect(await confirmDelete("program", program, { programs: -1 })).toEqual({ error: "validation" });
  expect(await confirmDelete("program", program, 3)).toEqual({ error: "validation" });
  expect(await previewDelete("program", "00000000-0000-4000-8000-000000000000")).toEqual({ error: "conflict" });
});
