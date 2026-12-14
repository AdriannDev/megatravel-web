import { afterEach, expect, test, vi } from "vitest";
import { getDb } from "../../db/client";
import { bookings, departureOperations, departures, passengers, programs, quotaMovements } from "../../db/schema";
import { registerTestSchema } from "../../db/test-schema";
import { operationRowByDeparture, listOperationRows } from "./rows";
import { monthlySeats } from "./stats";

registerTestSchema();
vi.mock("../auth/dal", () => ({ requireRole: async () => ({ role: "marketing", userId: "marketing" }) }));
afterEach(() => vi.useRealTimers());

test("uses the Lima date floor in lists and charts, with prior dates available by ID or range", async () => {
  vi.setSystemTime(new Date("2040-06-01T04:30:00Z")); // May 31 at 23:30 in Lima
  const db = getDb();
  const [program] = await db.insert(programs).values({
    mtpeCode: 19001, title: "Andes", days: 5, nights: 4, state: "publicado",
  }).returning();
  const [yesterday, today, draft, retiredFromCatalog] = await db.insert(departures).values([
    { date: "2040-05-30", quota: 5, state: "publicado", retirementLeadDays: 0 },
    { date: "2040-05-31", quota: 5, state: "publicado", retirementLeadDays: 0 },
    { date: "2040-06-01", quota: 5, state: "borrador", retirementLeadDays: 0 },
    { date: "2040-06-02", quota: 5, state: "publicado", retirementLeadDays: 3 },
  ].map((row) => ({
    ...row, programId: program.id, quotaVisible: true, priceDouble: "1000",
  }) as typeof departures.$inferInsert)).returning();
  await db.insert(departureOperations).values([yesterday, today, draft, retiredFromCatalog].map(({ id }) => ({
    departureId: id, initialQuota: 5, opState: "abierta" as const, type: "bloqueo" as const,
  })));
  const rows = await listOperationRows();
  expect(rows.map(({ departureId, webVisible }) => [departureId, webVisible])).toEqual([
    [today.id, true], [draft.id, false], [retiredFromCatalog.id, false],
  ]);
  expect(monthlySeats(rows)).toEqual([{ month: "2040-05", sold: 0, available: 5 }, { month: "2040-06", sold: 0, available: 10 }]);
  expect(await operationRowByDeparture(yesterday.id)).toMatchObject({ departureId: yesterday.id });
  expect(await listOperationRows({ from: yesterday.date, to: yesterday.date })).toMatchObject([{ departureId: yesterday.id }]);
});

test("derives quota, sales and status using active passengers and signed movements", async () => {
  const db = getDb();
  const [program] = await db.insert(programs).values({ mtpeCode: 19002, title: "Selva", days: 8, nights: 7 }).returning();
  const [departure] = await db.insert(departures).values({
    programId: program.id, date: "2099-01-20", quota: 1, quotaVisible: true, priceDouble: "1000",
  }).returning();
  await db.insert(departureOperations).values({ departureId: departure.id, initialQuota: 4, opState: "reduccion", type: "bloqueo" });
  await db.insert(quotaMovements).values({ departureId: departure.id, kind: "devuelto", delta: -3, reason: "Prueba", origin: "operaciones" });
  const [active, cancelled] = await db.insert(bookings).values([
    { departureId: departure.id, agency: "Primera" },
    { departureId: departure.id, agency: "Segunda", status: "anulada" },
  ]).returning();
  await db.insert(passengers).values([
    { bookingId: active.id, name: "Viajera" },
    { bookingId: active.id, name: "Baja", status: "anulado" },
    { bookingId: cancelled.id, name: "Reserva anulada" },
  ]);
  expect(await operationRowByDeparture(departure.id)).toMatchObject({
    initialQuota: 4, guaranteed: 1, sold: 1, available: 0, status: "vendido", alertLevel: null, zone: null, airline: null,
  });
});
