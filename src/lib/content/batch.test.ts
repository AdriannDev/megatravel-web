import { and, eq, sql } from "drizzle-orm";
import { updateTag } from "next/cache";
import { beforeEach, expect, test, vi } from "vitest";
import * as salidas from "../../app/admin/salidas/actions";
import { getDb } from "../../db/client";
import { bookings, cmsAuditEvents, departureOperations, departures, passengers, programs, promotions, quotaHistory, quotaMovements, stateChanges, users } from "../../db/schema";
import { registerTestSchema } from "../../db/test-schema";
import { type Role, SESSION_COOKIE } from "../auth/session";
import { PUBLISH_REASON, QUICK_ADD_REASON, type QuickDepartureCommon, type QuickDepartureDate, createDepartures, publishDepartures, retireDepartures, setDepartureStateVersioned } from "./batch";
import * as permissions from "./permissions";

registerTestSchema();

// Keep the real role checks and stub the cookie and session lookup.
const session = vi.hoisted(() => vi.fn());
vi.mock("next/headers", () => ({ cookies: async () => new Map([[SESSION_COOKIE, { value: "batch" }]]) }));
vi.mock(import("../auth/session"), async (real) => ({ ...(await real()), validateSessionToken: session }));

vi.mock("next/cache", () => ({ updateTag: vi.fn() }));

const HASH = `$argon2id$v=19$m=19456,t=2,p=1$${"B".repeat(21)}A$${"B".repeat(42)}A`;
const COMMON = { quota: 0, quotaVisible: true, priceDouble: 1499 } satisfies QuickDepartureCommon;
const NOBODY = "00000000-0000-4000-8000-000000000000";
const staff: Partial<Record<Role, string>> = {};
let mtpe = ""; // program id
const CODE = "MTPE-10001";
let promo = "";
const pg = () => getDb();
const signIn = (role: Role) => session.mockResolvedValue({ userId: staff[role]!, role });
const all = () => pg().select().from(departures).orderBy(departures.date);
const quotaLog = () => pg().select().from(quotaHistory).orderBy(quotaHistory.newQuota);
const stateLog = () => pg().select().from(stateChanges).orderBy(stateChanges.changedAt);
type Created = { departures: { id: string; version: number }[] };

/** 3 borrador departures (initial quota zero) through the action under test. */
async function three() {
  const result = await salidas.createDeparturesAction(CODE, ["2027-05-01", "2027-05-08", "2027-05-15"], COMMON, false);
  return (result as Created).departures;
}

beforeEach(async () => {
  await pg().execute(sql`truncate ${programs}, ${promotions}, ${stateChanges}, ${users} cascade`);
  for (const role of ["marketing", "producto", "reservas", "ventas", "administrador"] as const) {
    staff[role] = (await pg().insert(users).values({ email: `${role}@batch.test`, passwordHash: HASH, role }).returning())[0].id;
  }
  mtpe = (await pg().insert(programs).values({ mtpeCode: 10001, title: "Asia", days: 10, nights: 9 }).returning())[0].id;
  promo = (await pg().insert(promotions).values({ name: "Verano", label: "Verano", color: "#FF6600", startsOn: "2027-01-01", endsOn: "2027-12-31" }).returning())[0].id;
  signIn("producto");
});

test("R6: updateQuotas sets quota and «Últimas plazas» on all, bumps versions and logs 1 quota_history row per change", async () => {
  const [a, b, c] = await three();
  await pg().update(departures).set({ quota: 4 }).where(sql`${departures.id} = ${c.id}`);
  await pg().update(departureOperations).set({ initialQuota: 4 }).where(eq(departureOperations.departureId, c.id));
  vi.mocked(updateTag).mockClear();
  const result = await salidas.updateQuotasAction([a, b, c], 4, "  Ajuste en lote  ", true);
  expect(updateTag).toHaveBeenCalledOnce();
  expect(result).toEqual({ departures: expect.arrayContaining([{ id: a.id, version: 2 }, { id: b.id, version: 2 }, { id: c.id, version: 2 }]) });
  expect(await all()).toMatchObject([{ quota: 4, lastSeats: true }, { quota: 4, lastSeats: true }, { quota: 4, lastSeats: true }]);
  // c already had 4: no history row, as updateQuota.
  const log = (await quotaLog()).filter((row) => row.source === "operaciones");
  expect(log).toHaveLength(2);
  expect(log).toEqual(expect.arrayContaining([a.id, b.id].map((departureId) =>
    expect.objectContaining({ departureId, oldQuota: 0, newQuota: 4, source: "operaciones", actor: staff.producto }))));
  expect(await pg().select().from(quotaMovements)).toMatchObject([
    { kind: "ampliacion", delta: 4, reason: "Ajuste en lote", origin: "cms" },
    { kind: "ampliacion", delta: 4, reason: "Ajuste en lote", origin: "cms" },
  ]);
  expect(await salidas.updateQuotasAction([{ ...a, version: 2 }], 0, "Devolución")).toMatchObject({ departures: [{ version: 3 }] });
  expect((await all())[0]).toMatchObject({ quota: 0, lastSeats: true });
  const events = await pg().select().from(cmsAuditEvents).where(and(
    eq(cmsAuditEvents.actor, staff.producto!), eq(cmsAuditEvents.action, "cambio"),
  ));
  expect(events.map(({ entityId }) => entityId).sort()).toEqual([a.id, b.id, c.id].sort());
  for (const event of events) expect(event).toMatchObject({ entity: "departure", action: "cambio", summary: { fields: ["lastSeats"] } });
});

test("R6: one stale version in the batch is a conflict and nothing changes in any action", async () => {
  const [a, b] = await three();
  expect(await salidas.updateQuotasAction([a, b], 9, "Ajuste")).toMatchObject({ departures: expect.any(Array) });
  const stale = [{ ...a, version: 2 }, b];
  expect(await salidas.updateQuotasAction(stale, 1, "Ajuste", true)).toEqual({ error: "conflict" });
  expect(await salidas.retireDeparturesAction(stale, "Sin stock")).toEqual({ error: "conflict" });
  expect(await salidas.updateQuotasAction([{ id: NOBODY, version: 1 }], 1, "Ajuste")).toEqual({ error: "conflict" });
  expect(await all()).toMatchObject([
    { quota: 9, lastSeats: false, state: "borrador", version: 2 },
    { quota: 9, lastSeats: false, state: "borrador", version: 2 },
    { quota: 0, version: 1 },
  ]);
  expect(await pg().$count(quotaHistory)).toBe(5);
  expect(await pg().$count(stateChanges)).toBe(0);
});

test("025 R8: sets the same total for departures with different sales", async () => {
  const [a, b] = await three();
  for (const [target, sold] of [[a, 2], [b, 1]] as const) {
    await pg().update(departureOperations).set({ initialQuota: 9 }).where(eq(departureOperations.departureId, target.id));
    await pg().update(departures).set({ quota: 9 - sold }).where(eq(departures.id, target.id));
    const [booking] = await pg().insert(bookings).values({ departureId: target.id, agency: "Agencia de prueba" }).returning();
    await pg().insert(passengers).values(Array.from({ length: sold }, () => ({ bookingId: booking.id, name: "Pasajero" })));
  }
  expect(await salidas.updateQuotasAction([a, b], 16, "Ajuste")).toMatchObject({ departures: expect.any(Array) });
  expect((await all()).slice(0, 2)).toMatchObject([{ quota: 14 }, { quota: 15 }]);
  expect(await pg().select().from(quotaMovements)).toMatchObject([
    { delta: 7, kind: "ampliacion" }, { delta: 7, kind: "ampliacion" },
  ]);
});

test("025 R8: a departure without operation data rejects a quota change and still allows a last-seats edit", async () => {
  const [target] = await three();
  const [departure] = await pg().select({ quota: departures.quota }).from(departures).where(eq(departures.id, target.id));
  await pg().delete(departureOperations).where(eq(departureOperations.departureId, target.id));
  expect(await salidas.updateQuotasAction([target], departure.quota + 1, "Ajuste")).toEqual({ error: "conflict" });
  expect(await salidas.updateQuotasAction([target], departure.quota, "Ajuste", true))
    .toEqual({ departures: [{ id: target.id, version: target.version + 1 }] });
  expect(await pg().$count(quotaMovements)).toBe(0);
});

test("025 R12: a total below sold and held seats rolls back the batch and leaves the catalog cache untouched", async () => {
  const [a, b] = await three();
  const last = a.id < b.id ? b : a;
  await pg().update(departureOperations).set({ initialQuota: 9 }).where(eq(departureOperations.departureId, last.id));
  await pg().update(departures).set({ quota: 4 }).where(eq(departures.id, last.id));
  const [booking] = await pg().insert(bookings).values({ departureId: last.id, agency: "Agencia" }).returning();
  await pg().insert(passengers).values([{ bookingId: booking.id, name: "Pasajero A" }, { bookingId: booking.id, name: "Pasajero B" }]);
  await pg().insert(bookings).values({ departureId: last.id, agency: "Agencia", kind: "separacion", heldSeats: 3 });
  const before = await all();
  vi.mocked(updateTag).mockClear();
  expect(await salidas.updateQuotasAction([a, b], 4, "Ajuste", true)).toEqual({
    error: "quota_below_sold", sold: 2, message: "El cupo total no puede ser menor que los vendidos y separados (5)",
  });
  expect(await all()).toEqual(before);
  expect(await pg().$count(quotaHistory)).toBe(3);
  expect(await pg().$count(quotaMovements)).toBe(0);
  expect(updateTag).not.toHaveBeenCalled();
});

test.each([undefined, "", "   ", 3])("R7: retiring with reason %j is a validation error and nothing changes", async (reason) => {
  const [a, b] = await three();
  expect(await salidas.retireDeparturesAction([a, b], reason)).toEqual({ error: "validation" });
  // The module validates too: a direct call cannot retire without a reason.
  expect(await retireDepartures([a, b], reason, staff.producto!)).toEqual({ error: "validation" });
  expect(await all()).toMatchObject([{ state: "borrador", version: 1 }, { state: "borrador", version: 1 }, { state: "borrador" }]);
  expect(await pg().$count(stateChanges)).toBe(0);
});

test("R7: with a reason each departure is retired with 1 manual state_changes row; retiring again is validation", async () => {
  const [a, b] = await three();
  await pg().update(departures).set({ state: "publicado" }).where(sql`${departures.id} = ${b.id}`);
  expect(await salidas.retireDeparturesAction([a, b], " Solicitud del área ")).toMatchObject({ departures: expect.any(Array) });
  const log = await stateLog();
  expect(log).toHaveLength(2);
  expect(log).toEqual(expect.arrayContaining([
    expect.objectContaining({ entity: "departure", entityId: a.id, fromState: "borrador", toState: "retirado", reason: "Solicitud del área", source: "manual", actor: staff.producto }),
    expect.objectContaining({ entityId: b.id, fromState: "publicado", toState: "retirado", source: "manual" }),
  ]));
  expect(await salidas.retireDeparturesAction([{ ...a, version: 2 }], "Otro")).toEqual({ error: "validation" });
  expect(await pg().$count(stateChanges)).toBe(2);
});

test("018 T3: publishDepartures publishes every target with 1 manual state_changes row each and invalidates once", async () => {
  const [a, b] = await three();
  vi.mocked(updateTag).mockClear();
  expect(await salidas.publishDeparturesAction([a, b])).toEqual({
    departures: expect.arrayContaining([{ id: a.id, version: 2 }, { id: b.id, version: 2 }]),
  });
  expect(await all()).toMatchObject([{ state: "publicado", version: 2 }, { state: "publicado", version: 2 }, { state: "borrador", version: 1 }]);
  expect(await stateLog()).toEqual(expect.arrayContaining([
    expect.objectContaining({ entityId: a.id, fromState: "borrador", toState: "publicado", reason: PUBLISH_REASON, source: "manual", actor: staff.producto }),
    expect.objectContaining({ entityId: b.id, fromState: "borrador", toState: "publicado", source: "manual" }),
  ]));
  expect(await pg().$count(stateChanges)).toBe(2);
  expect(updateTag).toHaveBeenCalledOnce();
  vi.mocked(updateTag).mockClear();
  expect(await salidas.publishDeparturesAction([{ ...a, version: 2 }])).toEqual({ error: "validation" });
  expect(updateTag).not.toHaveBeenCalled();
});

test("018 T3: publishing in batch with a stale version or a departure closed in Operations changes nothing", async () => {
  const [a, b] = await three();
  expect(await salidas.publishDeparturesAction([a, { ...b, version: 9 }])).toEqual({ error: "conflict" });
  await pg().update(departureOperations).set({ opState: "cerrada", stateReason: "Vuelo cancelado" }).where(eq(departureOperations.departureId, b.id));
  expect(await publishDepartures([a, b], staff.producto!)).toEqual({
    error: "conflict", message: "La salida está cerrada o anulada. Reábrela en Operaciones antes de publicarla.",
  });
  expect(await all()).toMatchObject([{ state: "borrador", version: 1 }, { state: "borrador", version: 1 }, { state: "borrador" }]);
  expect(await pg().$count(stateChanges)).toBe(0);
  expect(await salidas.publishDeparturesAction([])).toEqual({ error: "validation" });
});

test("R8: quick add creates every date in borrador in one go, with quota history for an initial quota", async () => {
  const result = await salidas.createDeparturesAction(CODE, ["2027-06-01", "2027-06-15"], { ...COMMON, quota: 12 }, false);
  expect((result as Created).departures).toHaveLength(2);
  expect(await all()).toMatchObject([
    { programId: mtpe, date: "2027-06-01", state: "borrador", quota: 12, priceDouble: "1499.00", version: 1, createdBy: staff.producto },
    { programId: mtpe, date: "2027-06-15", state: "borrador", quota: 12 },
  ]);
  expect(await pg().select().from(departureOperations)).toMatchObject([
    { type: "bloqueo", opState: "abierta", initialQuota: 12 },
    { type: "bloqueo", opState: "abierta", initialQuota: 12 },
  ]);
  expect(await pg().$count(quotaHistory)).toBe(2);
  expect(await pg().$count(stateChanges)).toBe(0);
});

test("R8: quick add published logs 1 state_changes row per departure with the fixed reason", async () => {
  await salidas.createDeparturesAction(CODE, ["2027-07-01", "2027-07-15"], COMMON, true);
  expect(await all()).toMatchObject([{ state: "publicado" }, { state: "publicado" }]);
  expect(await stateLog()).toMatchObject([
    { entity: "departure", fromState: "borrador", toState: "publicado", reason: QUICK_ADD_REASON, source: "manual", actor: staff.producto },
    { entity: "departure", fromState: "borrador", toState: "publicado", reason: QUICK_ADD_REASON, source: "manual", actor: staff.producto },
  ]);
});

test("018 B2: quick add combines shared fields, per-date overrides and an explicit promotion clear", async () => {
  const dates: QuickDepartureDate[] = ["2027-08-01", {
    date: "2027-08-02", priceDouble: 1700, pricePrevious: 1800, quota: 7, promotionId: null,
    priceCondition: "Por persona", priority: 2, retirementLeadDays: 9,
  }];
  const result = await salidas.createDeparturesAction(CODE, dates, { ...COMMON, promotionId: promo.toUpperCase() }, true);
  expect(result).toMatchObject({ departures: [{ version: 1 }, { version: 1 }] });
  const [first, second] = await all();
  expect(first).toMatchObject({ quota: 0, priceDouble: "1499.00", promotionId: promo, state: "publicado" });
  expect(second).toMatchObject({ quota: 7, priceDouble: "1700.00", pricePrevious: "1800.00", promotionId: null,
    priceCondition: "Por persona", priority: 2, retirementLeadDays: 9, state: "publicado" });
  expect(await pg().select().from(departureOperations).where(eq(departureOperations.departureId, second.id))).toMatchObject([{ initialQuota: 7 }]);
  expect(await quotaLog()).toMatchObject([{ newQuota: 0 }, { newQuota: 7 }]);
  expect(await stateLog()).toHaveLength(2);
});

test.each(["producto", "administrador", "marketing", "reservas", "ventas"] as const)(
  "018 B2: action access when %s assigns a promotion during quick add", async (role) => {
    signIn(role);
    const result = await salidas.createDeparturesAction(CODE, [{ date: "2027-08-01", promotionId: promo }], COMMON, false);
    if (role === "producto" || role === "administrador") {
      expect(result).toMatchObject({ departures: [{ version: 1 }] });
      expect(await all()).toMatchObject([{ promotionId: promo, createdBy: staff[role] }]);
    } else {
      expect(result).toEqual({ error: "forbidden" });
      expect(await all()).toEqual([]);
    }
  },
);

test("018 B2: departures.write alone cannot assign a promotion or create any part of the batch", async () => {
  const can = permissions.can;
  const check = vi.spyOn(permissions, "can").mockImplementation((action, role) => action !== "promotions.assign" && can(action, role));
  try {
    const result = await salidas.createDeparturesAction(CODE, ["2027-08-01", { date: "2027-08-02", promotionId: promo }], COMMON, true);
    expect(result).toEqual({ error: "forbidden" });
    expect(await pg().$count(departures)).toBe(0);
    expect(await pg().$count(departureOperations)).toBe(0);
    expect(await pg().$count(quotaHistory)).toBe(0);
    expect(await pg().$count(stateChanges)).toBe(0);
  } finally {
    check.mockRestore();
  }
});

test.each([
  ["one impossible date", ["2027-06-01", "2027-02-30"], COMMON, false],
  ["no dates", [], COMMON, false],
  ["a repeated date", ["2027-06-01", "2027-06-01"], COMMON, false],
  ["a repeated date across both formats", ["2027-06-01", { date: "2027-06-01", quota: 1 }], COMMON, false],
  ["an unknown promotion in one row", ["2027-06-01", { date: "2027-06-02", promotionId: NOBODY }], COMMON, true],
  ["a malformed promotion in one row", ["2027-06-01", { date: "2027-06-02", promotionId: 42 }], COMMON, false],
  ["a shared-only field in one row", ["2027-06-01", { date: "2027-06-02", lastSeats: true }], COMMON, false],
  ["a date inside data", ["2027-06-01"], { ...COMMON, date: "2027-06-02" }, false],
  ["missing quota", ["2027-06-01"], { quotaVisible: true, priceDouble: 1499 }, false],
  ["quota above 9999", ["2027-06-01"], { ...COMMON, quota: 10000 }, false],
  ["missing price", ["2027-06-01"], { quotaVisible: true }, false],
  ["366 retirement lead days", ["2027-06-01"], { ...COMMON, retirementLeadDays: 366 }, false],
  ["publish not boolean", ["2027-06-01"], COMMON, "yes"],
])("R8: quick add with %s is a validation error and creates nothing", async (_case, dates, data, publish) => {
  expect(await salidas.createDeparturesAction(CODE, dates, data, publish)).toEqual({ error: "validation" });
  if (typeof publish === "boolean") expect(await createDepartures(mtpe, dates, data, publish, staff.producto!, true)).toEqual({ error: "validation" });
  expect(await pg().$count(departures)).toBe(0);
});

test.each(["MTPE-10002", "MTPE-", "10001a", "0", -5, 10001.5, NOBODY, null])(
  "R8/R21: quick add with the unknown or malformed MTPE code %j is a validation error and creates nothing",
  async (code) => {
    expect(await salidas.createDeparturesAction(code, ["2027-06-01"], COMMON, false)).toEqual({ error: "validation" });
    expect(await pg().$count(departures)).toBe(0);
  },
);

test("R8/R21: MTPE-10038, 10038 and 10038 as a number add departures to the same program", async () => {
  const [{ id }] = await pg().insert(programs).values({ mtpeCode: 10038, title: "Japón", days: 8, nights: 7 }).returning();
  for (const [code, date] of [["MTPE-10038", "2027-06-01"], [" mtpe-10038 ", "2027-06-02"], ["10038", "2027-06-03"], [10038, "2027-06-04"]] as const) {
    expect(await salidas.createDeparturesAction(code, [date], COMMON, false)).toMatchObject({ departures: [{ version: 1 }] });
  }
  expect(await all()).toMatchObject(["01", "02", "03", "04"].map((day) => ({ programId: id, date: `2027-06-${day}` })));
});

type Preview = { counts: Record<string, number>; token: string };
const previewAll = async (targets: { id: string; version: number }[]) => (await salidas.previewDeleteDeparturesAction(targets)) as Preview;

test("R6 «Eliminar»: the Administrador previews the aggregated cascade and deletes every target in one go", async () => {
  const [a, b, c] = await three();
  signIn("administrador");
  const targets = [a, b];
  const preview = await previewAll(targets);
  expect(preview).toEqual({ counts: { departures: 2, quota_history: 2 }, token: expect.any(String) });
  expect(await pg().$count(departures)).toBe(3);
  expect(await salidas.deleteDeparturesAction([b, a], preview)).toEqual({ deleted: preview.counts });
  expect(await all()).toMatchObject([{ id: c.id }]);
  expect(await pg().$count(quotaHistory)).toBe(1);
  expect(await pg().select().from(departureOperations)).toMatchObject([{ departureId: c.id }]);
  expect(await salidas.deleteDeparturesAction(targets, preview)).toEqual({ error: "conflict" });
  const events = await pg().select().from(cmsAuditEvents).where(eq(cmsAuditEvents.actor, staff.administrador!));
  expect(events.map(({ entityId }) => entityId).sort()).toEqual([a.id, b.id].sort());
  for (const event of events) expect(event).toMatchObject({ entity: "departure", action: "baja", record: expect.stringMatching(/^MTPE-10001 · /) });
});

test("R6 «Eliminar»: a stale version, another count, token or target set is a conflict and nothing is deleted", async () => {
  const [a, b, c] = await three();
  signIn("administrador");
  const preview = await previewAll([a, b]);
  expect(await salidas.previewDeleteDeparturesAction([{ ...a, version: 2 }, b])).toEqual({ error: "conflict" });
  expect(await salidas.previewDeleteDeparturesAction([{ id: NOBODY, version: 1 }])).toEqual({ error: "conflict" });
  for (const confirmation of [
    { ...preview, counts: { departures: 1, quota_history: 0 } },
    { ...preview, counts: { departures: 2, quota_history: 1 } },
    { ...preview, token: "x" },
  ]) expect(await salidas.deleteDeparturesAction([a, b], confirmation)).toEqual({ error: "conflict" });
  expect(await salidas.deleteDeparturesAction([a, b, c], preview)).toEqual({ error: "conflict" });
  expect(await salidas.deleteDeparturesAction([a, b], { counts: {}, token: "x" })).toEqual({ error: "validation" });
  expect(await salidas.deleteDeparturesAction([], preview)).toEqual({ error: "validation" });
  // The cascade grows after the preview at the same versions: the count no longer matches.
  await pg().insert(quotaHistory).values({ departureId: a.id, newQuota: 3, source: "manual", actor: "x" });
  expect(await salidas.deleteDeparturesAction([a, b], preview)).toEqual({ error: "conflict" });
  await pg().delete(quotaHistory).where(eq(quotaHistory.newQuota, 3));
  // A version that changes after the preview: the token no longer matches and no departure is deleted.
  expect(await salidas.updateQuotasAction([b], 5, "Ajuste")).toMatchObject({ departures: [{ id: b.id, version: 2 }] });
  expect(await salidas.deleteDeparturesAction([a, b], preview)).toEqual({ error: "conflict" });
  expect(await salidas.deleteDeparturesAction([a, { ...b, version: 2 }], preview)).toEqual({ error: "conflict" });
  expect(await pg().$count(departures)).toBe(3);
});

test.each(["producto", "marketing"] as const)("R13: %s cannot preview or delete in batch: forbidden and nothing is deleted", async (role) => {
  const [a, b] = await three();
  signIn("administrador");
  const preview = await previewAll([a, b]);
  signIn(role);
  expect(await salidas.previewDeleteDeparturesAction([a, b])).toEqual({ error: "forbidden" });
  expect(await salidas.deleteDeparturesAction([a, b], preview)).toEqual({ error: "forbidden" });
  expect(await pg().$count(departures)).toBe(3);
});

test("batch targets must be a non-empty list of distinct { id, version } requires valid targets, a quota and a reason", async () => {
  const [a] = await three();
  for (const targets of [[], [a, a], [{ id: "x", version: 1 }], a]) {
    expect(await salidas.updateQuotasAction(targets, 1, "Ajuste")).toEqual({ error: "validation" });
  }
  for (const quota of [-1, null, 10000]) {
    expect(await salidas.updateQuotasAction([a], quota, "Ajuste")).toEqual({ error: "validation" });
  }
  expect(await salidas.updateQuotasAction([a], 1, "Ajuste", "true")).toEqual({ error: "validation" });
  expect(await salidas.updateQuotasAction([a], 1, " ")).toEqual({ error: "validation" });
  expect(await pg().$count(quotaHistory)).toBe(3);
  expect(await pg().$count(quotaMovements)).toBe(0);
});

test("R8: createDepartures(programId, dates, common, publish) creates every date; one invalid date creates none", async () => {
  expect(await createDepartures(mtpe, ["2027-09-01", "2027-13-01"], COMMON, true, staff.producto!)).toEqual({ error: "validation" });
  expect(await pg().$count(departures)).toBe(0);
  expect(await pg().$count(stateChanges)).toBe(0);
  const result = await createDepartures(mtpe, ["2027-09-01", "2027-09-15"], COMMON, true, staff.producto!);
  expect((result as Created).departures).toHaveLength(2);
  expect(await all()).toMatchObject([{ date: "2027-09-01", state: "publicado" }, { date: "2027-09-15", state: "publicado" }]);
  expect(await pg().$count(stateChanges)).toBe(2);
});

test("R3/R7: setDepartureStateAction enforces version, valid transitions, reason and logs manual state_changes", async () => {
  const [a] = await three();
  expect(await salidas.setDepartureStateAction(a.id.toUpperCase(), 1, "publicado", " Listo ")).toEqual({ version: 2 });
  expect(await salidas.setDepartureStateAction(a.id, 1, "retirado", "Stale")).toEqual({ error: "conflict" });
  expect(await salidas.setDepartureStateAction(NOBODY, 1, "publicado", "Missing")).toEqual({ error: "conflict" });
  for (const [id, version, state, reason] of [
    [a.id, 2, "publicado", "Mismo estado"], [a.id, 2, "borrador", "No manual"],
    [a.id, 2, "retirado", "   "], ["bad-id", 2, "retirado", "Ok"], [a.id, 0, "retirado", "Ok"],
  ] as const) expect(await salidas.setDepartureStateAction(id, version, state, reason)).toEqual({ error: "validation" });
  expect(await setDepartureStateVersioned(a.id, 2, "borrador", "", staff.producto!)).toEqual({ error: "validation" });
  expect(await salidas.setDepartureStateAction(a.id, 2, "retirado", "Sin cupo")).toEqual({ version: 3 });
  expect(await salidas.setDepartureStateAction(a.id, 3, "publicado", "Reapertura")).toEqual({ version: 4 });
  expect(await stateLog()).toMatchObject([
    { entity: "departure", entityId: a.id, fromState: "borrador", toState: "publicado", reason: "Listo", source: "manual", actor: staff.producto },
    { entity: "departure", entityId: a.id, fromState: "publicado", toState: "retirado", reason: "Sin cupo", source: "manual" },
    { entity: "departure", entityId: a.id, fromState: "retirado", toState: "publicado", reason: "Reapertura", source: "manual" },
  ]);
});

test("R3/R6: assignPromotionAction assigns or clears promotions with version check and validation", async () => {
  const [a, b] = await three();
  expect(await salidas.assignPromotionAction([a, b], promo.toUpperCase())).toEqual({
    departures: expect.arrayContaining([{ id: a.id, version: 2 }, { id: b.id, version: 2 }]),
  });
  expect(await all()).toMatchObject([{ promotionId: promo, version: 2 }, { promotionId: promo, version: 2 }, { promotionId: null, version: 1 }]);
  expect(await salidas.assignPromotionAction([{ ...a, version: 2 }, b], null)).toEqual({ error: "conflict" });
  for (const [targets, promotionId] of [[[], promo], [[{ ...a, version: 2 }], "bad"], [[{ ...a, version: 2 }], NOBODY]] as const) {
    expect(await salidas.assignPromotionAction(targets, promotionId)).toEqual({ error: "validation" });
  }
  expect(await salidas.assignPromotionAction([{ ...a, version: 2 }], null)).toEqual({ departures: [{ id: a.id, version: 3 }] });
  expect((await all())[0]).toMatchObject({ promotionId: null, version: 3 });
});

test("R19: setDepartureStateAction and assignPromotionAction redirect without a session", async () => {
  const [a] = await three();
  session.mockResolvedValueOnce(null);
  await expect(salidas.setDepartureStateAction(a.id, 1, "publicado", "Sin sesión")).rejects.toThrow("NEXT_REDIRECT");
  session.mockResolvedValueOnce(null);
  await expect(salidas.assignPromotionAction([a], promo)).rejects.toThrow("NEXT_REDIRECT");
  expect((await all())[0]).toMatchObject({ state: "borrador", promotionId: null, version: 1 });
});

const WRITES = {
  updateQuotasAction: (t: { id: string; version: number }[]) => salidas.updateQuotasAction(t, 2, "Ajuste", true),
  retireDeparturesAction: (t: { id: string; version: number }[]) => salidas.retireDeparturesAction(t, "Cambio de precio"),
  createDeparturesAction: () => salidas.createDeparturesAction(CODE, ["2027-08-01"], COMMON, true),
  setDepartureStateAction: (t: { id: string; version: number }[]) => salidas.setDepartureStateAction(t[0].id, t[0].version, "publicado", "Publicar"),
  assignPromotionAction: (t: { id: string; version: number }[]) => salidas.assignPromotionAction(t, promo),
  publishDeparturesAction: (t: { id: string; version: number }[]) => salidas.publishDeparturesAction(t),
};
const ROLES: [Role, boolean][] = [["marketing", false], ["reservas", false], ["producto", true], ["administrador", true]];

test.each(ROLES.flatMap(([role, can]) => Object.keys(WRITES).map((name) => [role, name, can || (role === "reservas" && name === "updateQuotasAction")] as const)))(
  "R19: %s calling %s → allowed %s; a rejected role writes nothing",
  async (role, name, can) => {
    const targets = await three();
    signIn(role);
    const result = await WRITES[name as keyof typeof WRITES](targets);
    if (can) expect(result).not.toHaveProperty("error");
    else expect(result).toEqual({ error: "forbidden" });
    if (!can) {
      expect(await all()).toMatchObject(targets.map(() => ({ state: "borrador", quota: 0, promotionId: null, version: 1 })));
      expect(await pg().$count(stateChanges)).toBe(0);
    }
  },
);
