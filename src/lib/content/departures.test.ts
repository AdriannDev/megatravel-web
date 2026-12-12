import { eq, sql } from "drizzle-orm";
import { beforeEach, expect, test, vi } from "vitest";
import * as actions from "../../app/admin/programas/actions";
import { getDb } from "../../db/client";
import { registerTestSchema } from "../../db/test-schema";
import { departures, programs, quotaHistory, stateChanges, users } from "../../db/schema";
import type { Role } from "../auth/session";
import * as lib from "./departures";
import { showsLastSeats } from "./rules";

registerTestSchema();

// Real requireRole; only the cookie and the session lookup are faked.
const validate = vi.hoisted(() => vi.fn());
vi.mock("next/headers", async () => {
  const { SESSION_COOKIE } = await vi.importActual<typeof import("../auth/session")>("../auth/session");
  return { cookies: () => Promise.resolve(new Map([[SESSION_COOKIE, { value: "t" }]])) };
});
vi.mock(import("../auth/session"), async (original) => ({ ...(await original()), validateSessionToken: validate }));

const PASSWORD_HASH = `$argon2id$v=19$m=19456,t=2,p=1$${"Q".repeat(21)}A$${"Q".repeat(42)}A`;
const MARCH = { date: "2027-03-15", quotaVisible: true, priceDouble: 1899.5 };
const users_: Partial<Record<Role, string>> = {};
let programId = "";
const db = () => getDb();
const rows = () => db().select().from(departures);
const history = () => db().select().from(quotaHistory).orderBy(quotaHistory.changedAt);
const as = (role: Role) => validate.mockResolvedValue({ userId: users_[role]!, role });

async function departure(data: object = MARCH) {
  const result = await actions.createDeparture(programId, data);
  if ("error" in result) throw new Error(result.error);
  return result.id;
}

beforeEach(async () => {
  await db().execute(sql`truncate ${programs}, ${stateChanges}, ${users} cascade`);
  for (const role of ["marketing", "producto", "administrador"] as const) {
    const [user] = await db().insert(users).values({ email: `${role}@d.test`, passwordHash: PASSWORD_HASH, role }).returning();
    users_[role] = user.id;
  }
  [{ id: programId }] = await db().insert(programs).values({ mtpeCode: 10001, title: "Europa", days: 14, nights: 13 }).returning();
  as("producto");
});

test("createDeparture stores a borrador with money as numeric text; an initial quota leaves 1 history row", async () => {
  const id = await departure({ ...MARCH, quota: 20, pricePrevious: 2100 });
  await departure({ ...MARCH, date: "2027-04-01" });
  expect(await db().select().from(departures).where(eq(departures.id, id))).toMatchObject([
    { programId, state: "borrador", quota: 20, priceDouble: "1899.50", pricePrevious: "2100.00", version: 1, createdBy: users_.producto },
  ]);
  expect(await history()).toMatchObject([{ departureId: id, oldQuota: null, newQuota: 20, source: "manual", actor: users_.producto }]);
});

test.each([
  ["no date", { quotaVisible: true, priceDouble: 1 }],
  ["impossible date", { ...MARCH, date: "2027-02-30" }],
  ["negative price", { ...MARCH, priceDouble: -1 }],
  ["three decimals", { ...MARCH, priceDouble: 1.005 }],
  ["price as text", { ...MARCH, priceDouble: "1899" }],
  ["negative quota", { ...MARCH, quota: -1 }],
  ["366 retirement lead days", { ...MARCH, retirementLeadDays: 366 }],
  ["state", { ...MARCH, state: "publicado" }],
])("createDeparture with %s is a validation error and writes nothing", async (_case, data) => {
  expect(await actions.createDeparture(programId, data)).toEqual({ error: "validation" });
  expect(await actions.createDeparture("00000000-0000-4000-8000-000000000000", MARCH)).toEqual({ error: "validation" });
  expect(await rows()).toEqual([]);
});

test("R9: of two saves from the same version the first wins and the second is a conflict that changes nothing", async () => {
  const id = await departure();
  expect(await actions.updateDeparture(id, 1, { priceDouble: 1700, lastSeats: true })).toEqual({ version: 2 });
  expect(await actions.updateDeparture(id, 1, { priceDouble: 1500, date: "2027-03-16" })).toEqual({ error: "conflict" });
  expect(await rows()).toMatchObject([{ priceDouble: "1700.00", lastSeats: true, date: "2027-03-15", version: 2 }]);
});

test("015 R3: the new departure fields are validated and saved with the departure version", async () => {
  const id = await departure({ ...MARCH, retirementLeadDays: 8, priceCondition: "  Por cabina  ", priority: 7 });
  expect(await rows()).toMatchObject([{ retirementLeadDays: 8, priceCondition: "Por cabina", priority: 7, version: 1 }]);
  for (const bad of [{ retirementLeadDays: -1 }, { retirementLeadDays: 366 }, { priceCondition: " " }, { priority: 0 }, { priority: 1.5 }]) {
    expect(await actions.updateDeparture(id, 1, bad)).toEqual({ error: "validation" });
  }
  const updated = { retirementLeadDays: 0, priceCondition: "Por persona", priority: null };
  expect(await actions.updateDeparture(id, 1, updated)).toEqual({ version: 2 });
  expect(await actions.updateDeparture(id, 1, { priority: 10 })).toEqual({ error: "conflict" });
  expect(await rows()).toMatchObject([{ ...updated, version: 2 }]);
});

test("updateDeparture rejects quota (it goes through updateQuota), empty data and bad versions", async () => {
  const id = await departure();
  for (const [badId, version, data] of [
    [id, 1, { quota: 5 }],
    [id, 1, {}],
    [id, 0, { lastSeats: true }],
    ["x", 1, { lastSeats: true }],
  ]) {
    expect(await actions.updateDeparture(badId, version, data)).toEqual({ error: "validation" });
  }
  expect(await rows()).toMatchObject([{ quota: null, lastSeats: false, version: 1 }]);
});

test("R10: each quota change writes exactly 1 history row in its transaction; same quota or stale version writes nothing", async () => {
  const id = await departure();
  expect(await actions.updateQuota(id, 1, 12)).toEqual({ version: 2 });
  expect(await actions.updateQuota(id, 2, 12)).toEqual({ version: 2 });
  expect(await actions.updateQuota(id, 1, 3)).toEqual({ error: "conflict" });
  expect(await lib.updateQuota(id, 2, null, "drive", "drive-sync")).toEqual({ version: 3 });
  expect(await actions.updateQuota(id, 3, -1)).toEqual({ error: "validation" });
  expect(await rows()).toMatchObject([{ quota: null, version: 3, updatedBy: null }]);
  expect(await history()).toMatchObject([
    { oldQuota: null, newQuota: 12, source: "manual", actor: users_.producto },
    { oldQuota: 12, newQuota: null, source: "drive", actor: "drive-sync", createdBy: null },
  ]);
});

test("R10: if the history write fails, neither the quota nor the row stays", async () => {
  const id = await departure({ ...MARCH, quota: 10 });
  await db().execute(sql`alter table ${quotaHistory} add constraint test_fail check (new_quota <> 13)`);
  await expect(actions.updateQuota(id, 1, 13)).rejects.toThrow();
  await db().execute(sql`alter table ${quotaHistory} drop constraint test_fail`);
  expect(await rows()).toMatchObject([{ quota: 10, version: 1 }]);
  expect(await db().$count(quotaHistory)).toBe(1);
});

test("R11: reviewQuota renews the review time without changing the quota and bumps the version (ADR-005)", async () => {
  const id = await departure({ ...MARCH, quota: 7 });
  const before = new Date("2020-01-01T00:00:00Z");
  await db().update(departures).set({ quotaReviewedAt: before });
  expect(await actions.reviewQuota(id, 1)).toMatchObject({ version: 2, quotaReviewedAt: expect.any(Date) });
  const [row] = await rows();
  expect(row).toMatchObject({ quota: 7, version: 2 });
  expect(row.quotaReviewedAt!.getTime()).toBeGreaterThan(before.getTime());
  expect(Math.abs(row.quotaReviewedAt!.getTime() - Date.now())).toBeLessThan(60_000);
  expect(await db().$count(quotaHistory)).toBe(1);
  expect(await actions.updateQuota(id, 1, 9)).toEqual({ error: "conflict" });
  expect(await actions.updateDeparture(id, 1, { lastSeats: true })).toEqual({ error: "conflict" });
  expect(await actions.reviewQuota(id, 1)).toEqual({ error: "conflict" });
  expect(await rows()).toMatchObject([{ quota: 7, lastSeats: false, version: 2 }]);
  expect(await actions.reviewQuota("00000000-0000-4000-8000-000000000000", 1)).toEqual({ error: "conflict" });
  expect(await actions.reviewQuota(42, 1)).toEqual({ error: "validation" });
  expect(await actions.reviewQuota(id, "2")).toEqual({ error: "validation" });
});

test("R12: last_seats and its threshold persist on create and update and drive showsLastSeats", async () => {
  const manual = await departure({ ...MARCH, quota: 30, lastSeats: true });
  const threshold = await departure({ ...MARCH, quota: 8, lastSeatsThreshold: 5 });
  const soldOut = await departure({ ...MARCH, quota: 0, lastSeats: true, lastSeatsThreshold: 5 });
  const label = async (id: string) => showsLastSeats((await db().select().from(departures).where(eq(departures.id, id)))[0]);
  expect(await label(threshold)).toBe(false);
  expect(await actions.updateQuota(threshold, 1, 6)).toEqual({ version: 2 });
  expect(await label(threshold)).toBe(false);
  expect(await actions.updateDeparture(threshold, 2, { lastSeatsThreshold: 6 })).toEqual({ version: 3 });
  expect(await label(threshold)).toBe(true);
  expect(await label(manual)).toBe(true);
  expect(await label(soldOut)).toBe(false);
});

test.each([undefined, "", "  "])("R6: setDepartureState with reason %j is a validation error and nothing changes", async (reason) => {
  const id = await departure();

  expect(await actions.setDepartureState(id, "publicado", reason)).toEqual({ error: "validation" });

  expect(await rows()).toMatchObject([{ state: "borrador", version: 1 }]);
  expect(await db().$count(stateChanges)).toBe(0);
});

test("R6: with a reason the change is logged as manual with its author and bumps the version", async () => {
  const id = await departure();
  as("administrador");

  expect(await actions.setDepartureState(id, "publicado", "Lista")).toEqual({ version: 2 });
  expect(await actions.setDepartureState(id, "retirado", " Sin cupo aéreo ")).toEqual({ version: 3 });
  expect(await actions.setDepartureState(id, "retirado", "Otra vez")).toEqual({ error: "validation" });
  expect(await actions.setDepartureState(id, "borrador", "Volver")).toEqual({ error: "validation" });

  expect(await db().select().from(stateChanges).orderBy(stateChanges.changedAt)).toMatchObject([
    { entity: "departure", entityId: id, fromState: "borrador", toState: "publicado", reason: "Lista", source: "manual", actor: users_.administrador },
    { entity: "departure", entityId: id, fromState: "publicado", toState: "retirado", reason: "Sin cupo aéreo", source: "manual", actor: users_.administrador },
  ]);
  expect(await actions.updateDeparture(id, 1, { lastSeats: true })).toEqual({ error: "conflict" });
  expect(await actions.setDepartureState("00000000-0000-4000-8000-000000000000", "retirado", "M")).toEqual({ error: "conflict" });
});

test("R7: Marketing is rejected on the server and nothing is written", async () => {
  const id = await departure({ ...MARCH, quota: 5 });
  as("marketing");

  expect(await actions.createDeparture(programId, MARCH)).toEqual({ error: "forbidden" });
  expect(await actions.updateDeparture(id, 1, { lastSeats: true })).toEqual({ error: "forbidden" });
  expect(await actions.updateQuota(id, 1, 1)).toEqual({ error: "forbidden" });
  expect(await actions.reviewQuota(id, 1)).toEqual({ error: "forbidden" });
  expect(await actions.setDepartureState(id, "publicado", "M")).toEqual({ error: "forbidden" });

  expect(await rows()).toMatchObject([{ quota: 5, lastSeats: false, state: "borrador", quotaReviewedAt: null, version: 1 }]);
  expect(await db().$count(quotaHistory)).toBe(1);
});
