import { eq, sql } from "drizzle-orm";
import { beforeEach, expect, test, vi } from "vitest";
import { createDeparturesAction, setDepartureStateAction } from "../../app/admin/salidas/actions";
import * as actions from "../../app/admin/programas/actions";
import { getDb } from "../../db/client";
import { registerTestSchema } from "../../db/test-schema";
import { bookings, cmsAuditEvents, departureOperations, departures, passengers, programs, quotaHistory, quotaMovements, stateChanges, users } from "../../db/schema";
import type { Role } from "../auth/session";
import { createDeparture } from "./departures";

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

function addDeparture({ date, ...common }: { date?: string; [key: string]: unknown }, code = 10001) {
  return createDeparturesAction(code, [date], common, false);
}

async function departure(data: typeof MARCH & Record<string, unknown> = MARCH) {
  const result = await addDeparture({ quota: 0, ...data });
  if ("error" in result) throw new Error(result.error);
  return result.departures[0].id;
}

beforeEach(async () => {
  await db().execute(sql`truncate ${programs}, ${stateChanges}, ${users} cascade`);
  for (const role of ["marketing", "producto", "reservas", "administrador"] as const) {
    const [user] = await db().insert(users).values({ email: `${role}@d.test`, passwordHash: PASSWORD_HASH, role }).returning();
    users_[role] = user.id;
  }
  [{ id: programId }] = await db().insert(programs).values({ mtpeCode: 10001, title: "Europa", days: 14, nights: 13 }).returning();
  as("producto");
});

test("Quick Add stores a borrador with money as numeric text; each initial quota initializes Operations and history", async () => {
  const id = await departure({ ...MARCH, quota: 20, pricePrevious: 2100 });
  const zero = await departure({ ...MARCH, date: "2027-04-01" });
  expect(await db().select().from(departures).where(eq(departures.id, id))).toMatchObject([
    { programId, state: "borrador", quota: 20, priceDouble: "1899.50", pricePrevious: "2100.00", version: 1, createdBy: users_.producto },
  ]);
  expect(await history()).toMatchObject([
    { departureId: id, oldQuota: null, newQuota: 20, source: "manual", actor: users_.producto },
    { departureId: zero, oldQuota: null, newQuota: 0, source: "manual", actor: users_.producto },
  ]);
  expect(await db().select().from(departureOperations).where(eq(departureOperations.departureId, zero)))
    .toMatchObject([{ type: "bloqueo", opState: "abierta", initialQuota: 0 }]);
  expect(await db().select().from(departureOperations).where(eq(departureOperations.departureId, id)))
    .toMatchObject([{ type: "bloqueo", opState: "abierta", initialQuota: 20 }]);
});

test("CSV departure creation writes a CMS audit entry", async () => {
  const result = await createDeparture(programId, { ...MARCH, priceDouble: "1899.50", quota: 20 }, users_.producto!);
  if ("error" in result) throw new Error(result.error);
  expect(await db().select().from(cmsAuditEvents).where(eq(cmsAuditEvents.entityId, result.id))).toMatchObject([
    { entity: "departure", action: "alta", actor: users_.producto, record: expect.stringMatching(/ · 2027-03-/) },
  ]);
});

test.each([
  ["no date", { quotaVisible: true, priceDouble: 1 }],
  ["impossible date", { ...MARCH, date: "2027-02-30" }],
  ["negative price", { ...MARCH, priceDouble: -1 }],
  ["three decimals", { ...MARCH, priceDouble: 1.005 }],
  ["price as text", { ...MARCH, priceDouble: "1899" }],
  ["negative quota", { ...MARCH, quota: -1 }],
  ["missing quota", MARCH],
  ["null quota", { ...MARCH, quota: null }],
  ["quota above 9999", { ...MARCH, quota: 10000 }],
  ["366 retirement lead days", { ...MARCH, retirementLeadDays: 366 }],
  ["state", { ...MARCH, state: "publicado" }],
])("Quick Add with %s is a validation error and writes nothing", async (_case, data) => {
  expect(await addDeparture(data)).toEqual({ error: "validation" });
  expect(await addDeparture({ ...MARCH, quota: 0 }, 10002)).toEqual({ error: "validation" });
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
  expect(await rows()).toMatchObject([{ quota: 0, lastSeats: false, version: 1 }]);
});

test("016 R4: a CMS quota change records one movement and one history row; same quota or stale version writes nothing", async () => {
  const id = await departure();
  expect(await actions.updateQuota(id, 1, 12, "  Cupos adicionales  ")).toEqual({ version: 2 });
  expect(await actions.updateQuota(id, 2, 12, "Sin cambios")).toEqual({ version: 2 });
  expect(await actions.updateQuota(id, 1, 3, "Desactualizado")).toEqual({ error: "conflict" });
  as("reservas");
  expect(await actions.updateQuota(id, 2, 0, "Liberamos el bloqueo")).toEqual({ version: 3 });
  expect(await actions.updateQuota(id, 3, -1, "Cupo negativo")).toEqual({ error: "validation" });
  expect(await actions.updateQuota(id, 3, 1, " ")).toEqual({ error: "validation" });
  expect(await rows()).toMatchObject([{ quota: 0, version: 3, updatedBy: users_.reservas }]);
  expect(await db().select().from(quotaMovements).orderBy(quotaMovements.createdAt)).toMatchObject([
    { kind: "ampliacion", delta: 12, reason: "Cupos adicionales", origin: "cms", createdBy: users_.producto },
    { kind: "devuelto", delta: -12, reason: "Liberamos el bloqueo", origin: "cms", createdBy: users_.reservas },
  ]);
  expect(await history()).toMatchObject([
    { oldQuota: null, newQuota: 0, source: "manual", actor: users_.producto },
    { oldQuota: 0, newQuota: 12, source: "operaciones", actor: users_.producto },
    { oldQuota: 12, newQuota: 0, source: "operaciones", actor: users_.reservas },
  ]);
});

test("025 R8: the single-cell action sets the total and rejects a target under sold seats", async () => {
  const id = await departure({ ...MARCH, quota: 9 });
  const [booking] = await db().insert(bookings).values({ departureId: id, agency: "Agencia de prueba" }).returning();
  await db().insert(passengers).values([{ bookingId: booking.id, name: "Pasajero A" }, { bookingId: booking.id, name: "Pasajero B" }]);
  await db().update(departures).set({ quota: 7 }).where(eq(departures.id, id));

  expect(await actions.updateQuota(id, 1, 16, "Cupos adicionales")).toEqual({ version: 2 });
  expect(await actions.updateQuota(id, 2, 16, "Sin cambios")).toEqual({ version: 2 });
  expect(await actions.updateQuota(id, 2, 1, "Devolución")).toMatchObject({ error: "quota_below_sold", sold: 2 });
  expect(await db().select().from(quotaMovements)).toMatchObject([{ delta: 7, kind: "ampliacion", origin: "cms" }]);
  expect(await rows()).toMatchObject([{ quota: 14, version: 2 }]);
});

test("R10: if the history write fails, neither the quota nor the row stays", async () => {
  const id = await departure({ ...MARCH, quota: 10 });
  await db().execute(sql`alter table ${quotaHistory} add constraint test_fail check (new_quota <> 13)`);
  await expect(actions.updateQuota(id, 1, 13, "Prueba de rollback")).rejects.toThrow();
  await db().execute(sql`alter table ${quotaHistory} drop constraint test_fail`);
  expect(await rows()).toMatchObject([{ quota: 10, version: 1 }]);
  expect(await db().$count(quotaHistory)).toBe(1);
  expect(await db().$count(quotaMovements)).toBe(0);
});

test.each([undefined, "", "  "])("R6: setDepartureState with reason %j is a validation error and nothing changes", async (reason) => {
  const id = await departure();

  expect(await setDepartureStateAction(id, 1, "publicado", reason)).toEqual({ error: "validation" });

  expect(await rows()).toMatchObject([{ state: "borrador", version: 1 }]);
  expect(await db().$count(stateChanges)).toBe(0);
});

test("R6: with a reason the change is logged as manual with its author and bumps the version", async () => {
  const id = await departure();
  as("administrador");

  expect(await setDepartureStateAction(id, 1, "publicado", "Lista")).toEqual({ version: 2 });
  expect(await setDepartureStateAction(id, 1, "retirado", "Versión anterior")).toEqual({ error: "conflict" });
  expect(await setDepartureStateAction(id, 2, "retirado", " Sin cupo aéreo ")).toEqual({ version: 3 });
  expect(await setDepartureStateAction(id, 3, "retirado", "Otra vez")).toEqual({ error: "validation" });
  expect(await setDepartureStateAction(id, 3, "borrador", "Volver")).toEqual({ error: "validation" });

  expect(await db().select().from(stateChanges).orderBy(stateChanges.changedAt)).toMatchObject([
    { entity: "departure", entityId: id, fromState: "borrador", toState: "publicado", reason: "Lista", source: "manual", actor: users_.administrador },
    { entity: "departure", entityId: id, fromState: "publicado", toState: "retirado", reason: "Sin cupo aéreo", source: "manual", actor: users_.administrador },
  ]);
  expect(await actions.updateDeparture(id, 1, { lastSeats: true })).toEqual({ error: "conflict" });
  expect(await setDepartureStateAction("00000000-0000-4000-8000-000000000000", 1, "retirado", "M")).toEqual({ error: "conflict" });
});

test.each(["cerrada", "anulada"] as const)("016 R4: a %s operation blocks CMS publication and stays retired when its program is published", async (opState) => {
  const id = await departure({ ...MARCH, quota: 5 });
  await db().update(departures).set({ state: "retirado" }).where(eq(departures.id, id));
  await db().update(departureOperations).set({ opState, stateReason: "Cierre" }).where(eq(departureOperations.departureId, id));
  const conflict = { error: "conflict", message: expect.stringContaining(opState) };
  expect(await setDepartureStateAction(id, 1, "publicado", "Lista")).toMatchObject(conflict);
  expect(await actions.setProgramState(programId, "publicado", "Lista")).toEqual({ version: 2 });
  expect(await rows()).toMatchObject([{ state: "retirado", version: 1 }]);
});

test("R7: Marketing is rejected on the server and nothing is written", async () => {
  const id = await departure({ ...MARCH, quota: 5 });
  as("marketing");

  expect(await addDeparture({ ...MARCH, quota: 1 })).toEqual({ error: "forbidden" });
  expect(await actions.updateDeparture(id, 1, { lastSeats: true })).toEqual({ error: "forbidden" });
  expect(await actions.updateQuota(id, 1, 1, "Ajuste")).toEqual({ error: "forbidden" });
  expect(await setDepartureStateAction(id, 1, "publicado", "M")).toEqual({ error: "forbidden" });

  expect(await rows()).toMatchObject([{ quota: 5, lastSeats: false, state: "borrador", version: 1 }]);
  expect(await db().$count(quotaHistory)).toBe(1);
});
