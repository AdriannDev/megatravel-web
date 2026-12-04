import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { getDb } from "../../db/client";
import { departures, programs, promotions, quotaHistory, settings, stateChanges, zones } from "../../db/schema";
import { automationLog, indicators, listDepartures, listPromotions, retiringSoonCount, TABS, type Tab } from "./board";

const base = process.env.TEST_DATABASE_URL;
if (!base) throw new Error("TEST_DATABASE_URL is required for database tests");
const testDb = `megatravel_test_board_${process.pid}`;
const root = drizzle({ connection: base });
const conn = () => getDb();

// Fixed clock: 03:00 UTC on 2027-01-10 is still 2027-01-09 in Lima (settings.timezone), so the window is 01-09..01-16.
// Read in UTC instead, "a" would fall out of «Próximas» and "c" would fall in.
const NOW = new Date("2027-01-10T03:00:00Z");
const hoursAgo = (hours: number) => new Date(NOW.getTime() - hours * 3_600_000);
const ids: Record<string, string> = {};
let zoneId = "";
let promotionId = "";
const program: Record<"lima" | "sur", { id: string; mtpeCode: number }> = {} as never;

// name: [program, date, state, quotaReviewedAt]. «lima» has 0 lead days, «sur» 3.
const FIXTURE = {
  a: ["lima", "2027-01-09", "publicado", null], // retires today → próxima; never reviewed → por revisar
  b: ["lima", "2027-01-16", "publicado", hoursAgo(48)], // retires on day 7 → próxima; exactly 48 h → vigente
  c: ["lima", "2027-01-17", "publicado", hoursAgo(49)], // retires on day 8 → not próxima; 49 h → por revisar
  d: ["sur", "2027-01-12", "publicado", hoursAgo(1)], // retires 01-09 (lead 3) → próxima; with promotion
  e: ["sur", "2027-01-11", "publicado", NOW], // retired 01-08, cron pending → not próxima
  f: ["sur", "2027-02-05", "borrador", null], // draft: no quota review applies
  g: ["lima", "2027-01-12", "retirado", null],
} as const;
const EXPECTED: Record<Tab, string> = {
  publicadas: "abcde", proximas: "abd", por_revisar: "ac", borradores: "f", retiradas: "g", todas: "abcdefg",
};
const names = (rows: { id: string }[]) => rows.map((row) => Object.keys(ids).find((key) => ids[key] === row.id)).sort().join("");

// Own database: other test files truncate the catalog tables in the shared one.
beforeAll(async () => {
  for (const statement of [`drop database if exists "${testDb}"`, `create database "${testDb}"`]) await root.execute(sql.raw(statement));
  vi.stubEnv("DATABASE_URL", new URL(`/${testDb}`, base).href);
  await migrate(conn(), { migrationsFolder: "./drizzle" });
});

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: NOW });
  await conn().execute(sql`truncate ${programs}, ${promotions}, ${zones}, ${stateChanges} cascade`);
  await conn().update(settings).set({ timezone: "America/Lima", quotaValidityHours: 48 });
  [{ id: zoneId }] = await conn().insert(zones).values({ name: "Sudamérica" }).returning();
  [{ id: promotionId }] = await conn().insert(promotions).values({ label: "Verano", color: "#FF6600", startsOn: "2027-01-01", endsOn: "2027-01-31" }).returning();
  [program.lima, program.sur] = await conn().insert(programs).values([
    { mtpeCode: 10001, title: "Lima Gastronómica", days: 4, nights: 3 },
    { mtpeCode: 10002, title: "Perú Mágico", days: 8, nights: 7, retirementLeadDays: 3, zoneId },
  ]).returning({ id: programs.id, mtpeCode: programs.mtpeCode });
  for (const [name, [owner, date, state, quotaReviewedAt]] of Object.entries(FIXTURE)) {
    const price = String(1000 + date.charCodeAt(9) * 10 + name.charCodeAt(0));
    const [row] = await conn().insert(departures).values({
      programId: program[owner].id, date, state, quotaReviewedAt, quota: 10, quotaVisible: true, priceDouble: price,
      promotionId: name === "d" ? promotionId : null,
    }).returning();
    ids[name] = row.id;
  }
});

afterAll(async () => {
  vi.useRealTimers();
  await conn().$client.end();
  await root.execute(sql.raw(`drop database "${testDb}"`));
  await root.$client.end();
  vi.unstubAllEnvs();
});

test("R1/R5: with a fixed clock, each departure falls in its tabs (agency time zone, ≤ 7 days, quotaReviewStatus)", async () => {
  for (const tab of TABS) expect([tab, names(await listDepartures({ tab }))]).toEqual([tab, EXPECTED[tab]]);
  const [a] = await listDepartures({ tab: "proximas" });
  expect(a).toMatchObject({ id: ids.a, retirementDate: "2027-01-09", quotaReview: "por_revisar", priceDouble: expect.any(Number) });
});

test("R1: the indicators match the rows of their tabs; programs counts every program", async () => {
  const rows = async (tab: Tab) => (await listDepartures({ tab })).length;
  expect(await indicators()).toEqual({
    programs: 2, published: await rows("publicadas"), retiringSoon: await rows("proximas"), quotaReview: await rows("por_revisar"),
  });
  expect(await indicators()).toEqual({ programs: 2, published: 5, retiringSoon: 3, quotaReview: 2 });
});

test("R18: the menu badge equals the «Próximas a retirarse» tab, also after the agency day changes", async () => {
  expect(await retiringSoonCount()).toBe((await listDepartures({ tab: "proximas" })).length);
  vi.setSystemTime(new Date("2027-01-10T05:00:00Z")); // 2027-01-10 in Lima: "a" and "d" past their retirement date, "c" enters
  expect(names(await listDepartures({ tab: "proximas" }))).toBe("bc");
  expect(await retiringSoonCount()).toBe(2);
});

test("R1: filters by zone, promotion, month and text (MTPE or title, case and accents ignored)", async () => {
  expect(names(await listDepartures({ tab: "todas", zoneId }))).toBe("def");
  expect(names(await listDepartures({ tab: "todas", promotionId }))).toBe("d");
  expect(names(await listDepartures({ tab: "todas", month: "2027-02" }))).toBe("f");
  expect(names(await listDepartures({ tab: "publicadas", q: " PERU magico " }))).toBe("de");
  expect(names(await listDepartures({ tab: "todas", q: String(program.lima.mtpeCode) }))).toBe("abcg");
  expect(await listDepartures({ tab: "borradores", zoneId, month: "2027-01" })).toEqual([]);
});

test("R1: the grouped view has one group per MTPE, ordered by code, with the lowest double price of its rows", async () => {
  const flat = await listDepartures({ tab: "publicadas" });
  const groups = await listDepartures({ tab: "publicadas", group: true });
  expect(groups.map((group) => group.program.mtpeCode)).toEqual([program.lima.mtpeCode, program.sur.mtpeCode]);
  for (const group of groups) {
    const own = flat.filter((row) => row.program.id === group.program.id);
    expect(group.rows).toEqual(own);
    expect(group.minPrice).toBe(Math.min(...own.map((row) => row.priceDouble)));
  }
  expect(groups[1]).toMatchObject({ program: { zone: "Sudamérica", title: "Perú Mágico" }, rows: [{ date: "2027-01-11", promotion: null }, { date: "2027-01-12", promotion: { id: promotionId, label: "Verano" } }] });
});

test("R18: automationLog lists automatic retirements and quota changes of the last N days, newest first", async () => {
  const retire = (entity: "program" | "departure", entityId: string, hours: number, source: "automatico" | "manual" = "automatico") =>
    ({ entity, entityId, fromState: "publicado" as const, toState: "retirado" as const, reason: "Fecha de retiro", source, actor: "retire-departures", changedAt: hoursAgo(hours) });
  await conn().insert(stateChanges).values([
    retire("departure", ids.e, 30),
    retire("program", program.sur.id, 2),
    retire("departure", ids.g, 10),
    retire("departure", ids.c, 1, "manual"), // manual: not shown
    retire("departure", ids.a, 24 * 8), // older than 7 days: not shown
  ]);
  const change = (departureId: string, oldQuota: number | null, newQuota: number, hours: number) =>
    ({ departureId, oldQuota, newQuota, source: "manual" as const, actor: "user-1", changedAt: hoursAgo(hours) });
  await conn().insert(quotaHistory).values([change(ids.a, null, 10, 5), change(ids.a, 10, 4, 1), change(ids.b, 10, 8, 24 * 9)]);

  const { quotas, retirements } = await automationLog({ days: 7 });
  expect(retirements.map((row) => [row.entityId, row.date, row.mtpeCode])).toEqual([
    [program.sur.id, null, program.sur.mtpeCode],
    [ids.g, "2027-01-12", program.lima.mtpeCode],
    [ids.e, "2027-01-11", program.sur.mtpeCode],
  ]);
  expect(retirements.map((row) => row.changedAt.getTime())).toEqual([hoursAgo(2), hoursAgo(10), hoursAgo(30)].map(Number));
  expect(quotas.map((row) => [row.departureId, row.oldQuota, row.newQuota, row.source, row.actor])).toEqual([
    [ids.a, 10, 4, "manual", "user-1"],
    [ids.a, null, 10, "manual", "user-1"],
  ]);
});

test("R1/R3: listPromotions returns every catalog promotion (assigned or not) in consistent order", async () => {
  const [black, early] = await conn().insert(promotions).values([
    { label: "Black Friday", color: "#111111", startsOn: "2027-11-20", endsOn: "2027-11-30" },
    { label: "Verano", color: "#0099CC", startsOn: "2026-12-15", endsOn: "2027-01-10" },
  ]).returning();
  expect(await listPromotions()).toEqual([
    { id: black.id, label: "Black Friday", color: "#111111", startsOn: "2027-11-20", endsOn: "2027-11-30" },
    { id: early.id, label: "Verano", color: "#0099CC", startsOn: "2026-12-15", endsOn: "2027-01-10" },
    { id: promotionId, label: "Verano", color: "#FF6600", startsOn: "2027-01-01", endsOn: "2027-01-31" },
  ]);
});
