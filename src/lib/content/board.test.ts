import { sql } from "drizzle-orm";
import { afterAll, beforeEach, expect, test, vi } from "vitest";
import { getDb } from "../../db/client";
import { registerTestSchema } from "../../db/test-schema";
import { departureOperations, departures, destinations, programs, promotions, programZones, quotaHistory, quotaMovements, settings, stateChanges, users, zones } from "../../db/schema";
import { automationLog, indicators, listDepartures, listPromotions, retiringSoonCount, TABS, type Tab, userEmail } from "./board";

registerTestSchema();
const conn = () => getDb();

// Fixed clock: 03:00 UTC on 2027-01-10 is still 2027-01-09 in Lima (settings.timezone), so the window is 01-09..01-16.
// Read in UTC instead, "a" would fall out of «Próximas» and "c" would fall in.
const NOW = new Date("2027-01-10T03:00:00Z");
const hoursAgo = (hours: number) => new Date(NOW.getTime() - hours * 3_600_000);
const ids: Record<string, string> = {};
let zoneId = "";
let promotionId = "";
const program: Record<"lima" | "sur", { id: string; mtpeCode: number }> = {} as never;

// name: [program, date, state]. «lima» has 0 lead days, «sur» 3.
const FIXTURE = {
  a: ["lima", "2027-01-09", "publicado"], // retires today → próxima
  b: ["lima", "2027-01-16", "publicado"], // retires on day 7 → próxima
  c: ["lima", "2027-01-17", "publicado"], // retires on day 8
  d: ["sur", "2027-01-12", "publicado"], // retires 01-09 (lead 3) → próxima with promotion
  e: ["sur", "2027-01-11", "publicado"], // retirement date 01-08, cron pending
  f: ["sur", "2027-02-05", "borrador"],
  g: ["lima", "2027-01-12", "retirado"],
} as const;
const EXPECTED: Record<Tab, string> = {
  publicadas: "abcde", proximas: "abd", borradores: "f", retiradas: "g", agotadas: "", todas: "abcdefg",
};
const names = (rows: { id: string }[]) => rows.map((row) => Object.keys(ids).find((key) => ids[key] === row.id)).sort().join("");

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: NOW });
  await conn().execute(sql`truncate ${programs}, ${promotions}, ${zones}, ${destinations}, ${stateChanges} cascade`);
  await conn().update(settings).set({ timezone: "America/Lima" });
  [{ id: zoneId }] = await conn().insert(zones).values({ name: "Sudamérica" }).returning();
  [{ id: promotionId }] = await conn().insert(promotions).values({ name: "Verano", label: "Verano", color: "#FF6600", startsOn: "2027-01-01", endsOn: "2027-01-31" }).returning();
  [program.lima, program.sur] = await conn().insert(programs).values([
    { mtpeCode: 10001, title: "Lima Gastronómica", days: 4, nights: 3 },
    { mtpeCode: 10002, title: "Perú Mágico", days: 8, nights: 7 },
  ]).returning({ id: programs.id, mtpeCode: programs.mtpeCode });
  await conn().insert(programZones).values({ programId: program.sur.id, zoneId, position: 1 });
  for (const [name, [owner, date, state]] of Object.entries(FIXTURE)) {
    const price = String(1000 + date.charCodeAt(9) * 10 + name.charCodeAt(0));
    const [row] = await conn().insert(departures).values({
      programId: program[owner].id, date, state, retirementLeadDays: owner === "sur" ? 3 : 0, quota: 10, quotaVisible: true, priceDouble: price,
      promotionId: name === "d" ? promotionId : null,
    }).returning();
    ids[name] = row.id;
  }
});

afterAll(() => vi.useRealTimers());

test("R1/R5: with a fixed clock, each departure falls in its tabs using the agency time zone and 7-day window", async () => {
  for (const tab of TABS) expect([tab, names(await listDepartures({ tab }))]).toEqual([tab, EXPECTED[tab]]);
  const [a] = await listDepartures({ tab: "proximas" });
  expect(a).toMatchObject({ id: ids.a, retirementDate: "2027-01-09", initialQuota: 10, priceDouble: expect.any(Number) });
});

test("018 B1: sold-out departures keep their tabs and the indicators count published programs", async () => {
  await conn().update(programs).set({ state: "publicado" }).where(sql`${programs.id} = ${program.lima.id}`);
  await conn().update(departures).set({ quota: 0 }).where(sql`${departures.id} = ${ids.a}`);
  expect(names(await listDepartures({ tab: "agotadas" }))).toBe("a");
  expect(names(await listDepartures({ tab: "proximas" }))).toBe("abd");
  expect(await indicators()).toMatchObject({
    programs: 2, publishedPrograms: 1, published: 5, retiringSoon: 3, soldOut: 1,
    tabCounts: { publicadas: 5, proximas: 3, borradores: 1, retiradas: 1, agotadas: 1, todas: 7 },
  });
});

test("018 B1: destination, duration and Operations settings drive the board rows", async () => {
  const [destination] = await conn().insert(destinations).values({ name: "Andes" }).returning();
  await conn().update(programs).set({ destinationId: destination.id }).where(sql`${programs.id} = ${program.lima.id}`);
  await conn().update(departures).set({ quota: 5 }).where(sql`${departures.id} = ${ids.a}`);
  await conn().update(departures).set({ lastSeats: true }).where(sql`${departures.id} = ${ids.b}`);
  await conn().insert(departureOperations).values({ departureId: ids.a, type: "bloqueo", opState: "reduccion", initialQuota: 20, lastSeatsThreshold: 5 });
  const filtered = await listDepartures({ tab: "publicadas", destinationId: destination.id, q: "andes" });
  expect(names(filtered)).toBe("abc");
  expect(filtered).toMatchObject([
    { program: { destination: { id: destination.id, name: "Andes" }, days: 4, nights: 3 }, quota: 5,
      initialQuota: 20, opState: "reduccion", lastSeats: true, lastSeatsSource: "automatic", lastSeatsThreshold: 5 },
    { lastSeats: true, lastSeatsSource: "forced", opState: null },
    { lastSeats: false, lastSeatsSource: null },
  ]);
  expect(await listDepartures({ tab: "todas", destinationId: destination.id, zoneId })).toEqual([]);
});

test("018 UX4: guaranteed seats are the initial quota plus every quota movement (016 D3)", async () => {
  await conn().insert(departureOperations).values({ departureId: ids.a, type: "bloqueo", opState: "abierta", initialQuota: 20 });
  await conn().insert(quotaMovements).values([
    { departureId: ids.a, kind: "ampliacion", delta: 4, reason: "Amplía la aerolínea", origin: "cms" },
    { departureId: ids.a, kind: "devuelto", delta: -1, reason: "Devolución", origin: "cms" },
    { departureId: ids.a, kind: "no_devuelto", delta: 0, reason: "Sin cambio", origin: "cms" },
  ]);
  const rows = await listDepartures({ tab: "todas" });
  expect(rows.find((row) => row.id === ids.a)).toMatchObject({ initialQuota: 20, guaranteed: 23 });
  expect(rows.find((row) => row.id === ids.b)).toMatchObject({ initialQuota: 10, guaranteed: 10 });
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
    { name: "Black Friday", label: "Black Friday", color: "#111111", startsOn: "2027-11-20", endsOn: "2027-11-30" },
    { name: "Verano", label: "Verano", color: "#0099CC", startsOn: "2026-12-15", endsOn: "2027-01-10" },
  ]).returning();
  expect(await listPromotions()).toEqual([
    { id: black.id, label: "Black Friday", color: "#111111", startsOn: "2027-11-20", endsOn: "2027-11-30" },
    { id: early.id, label: "Verano", color: "#0099CC", startsOn: "2026-12-15", endsOn: "2027-01-10" },
    { id: promotionId, label: "Verano", color: "#FF6600", startsOn: "2027-01-01", endsOn: "2027-01-31" },
  ]);
});

test("spec 014 D3: userEmail returns the email of the session user, or null when the user does not exist", async () => {
  await conn().execute(sql`truncate ${users} cascade`);
  const [{ id }] = await conn().insert(users)
    .values({ email: "ventas@megatravel.pe", passwordHash: `$argon2id$v=19$m=19456,t=2,p=1$${"B".repeat(21)}A$${"B".repeat(42)}A`, role: "ventas" }).returning({ id: users.id });

  expect(await userEmail(id)).toBe("ventas@megatravel.pe");
  expect(await userEmail("00000000-0000-4000-8000-000000000000")).toBeNull();
});
