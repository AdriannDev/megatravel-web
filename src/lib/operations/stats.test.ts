import { expect, test } from "vitest";
import type { OperationRow } from "./rows";
import { countByType, dashboardGroups, dashboardInventory, distribution, filterMonth, monthlySeats, monthKeys, saleState, seatStats, seatsBy, topWithOthers } from "./stats";

type StatsRow = Pick<OperationRow, "date" | "type" | "opState" | "guaranteed" | "sold" | "held" | "available" | "status" | "alertLevel" | "airline" | "tier" | "zone">;

function block(fields: Partial<StatsRow>): StatsRow {
  return { date: "2040-06-01", type: "bloqueo", opState: "abierta", guaranteed: 10, sold: 4, held: 0, available: 6,
    status: "abierta", alertLevel: null, airline: null, tier: null, zone: null, ...fields };
}

const mixed = [
  block({ held: 2, available: 4, alertLevel: "black" }),
  block({ type: "tarifa_publicada", guaranteed: 9, sold: 2, held: 1, available: 6, alertLevel: "red" }),
  ...(["bloqueo", "tarifa_publicada"] as const).flatMap((type) =>
    (["cerrada", "anulada"] as const).map((opState) => block({ type, opState, status: opState }))),
  block({ date: "2040-07-01" }),
];

test("sums sold and held seats while keeping active inventory and priorities separate", () => {
  const { seats } = dashboardInventory(filterMonth(mixed, "2040-06"), "todos");
  expect(seats.bloqueo).toEqual({ current: 10, sold: 4, held: 2, free: 4, urgent: 1, exposed: 4, progress: 4 / 10 });
  expect(seats.tarifa_publicada).toEqual({ current: 9, sold: 2, held: 1, free: 6, urgent: 0, exposed: 0, progress: 2 / 9 });
  expect(countByType("todos", seats.bloqueo.sold, seats.tarifa_publicada.sold)).toEqual({ total: 6, bloqueo: 4, tarifa_publicada: 2 });
  expect(countByType("todos", seats.bloqueo.held, seats.tarifa_publicada.held)).toEqual({ total: 3, bloqueo: 2, tarifa_publicada: 1 });
  expect(countByType("tarifa_publicada", 4, 2)).toEqual({ total: 2, bloqueo: 0, tarifa_publicada: 2 });
});

test("preserves the block seat totals and timeline from the original mixed dashboard", () => {
  const { seats, monthly } = dashboardInventory(mixed, "bloqueo");
  expect(seats.bloqueo).toEqual(seatStats(mixed));
  expect(monthly.map(({ month, bloqueo }) => ({ month, ...bloqueo }))).toEqual(monthlySeats(mixed));
});

test("keeps independent monthly series and omits months outside the selected type", () => {
  expect(dashboardInventory(mixed, "todos").monthly).toEqual([
    { month: "2040-06", bloqueo: { sold: 4, available: 4 }, tarifa_publicada: { sold: 2, available: 6 } },
    { month: "2040-07", bloqueo: { sold: 4, available: 6 }, tarifa_publicada: { sold: 0, available: 0 } },
  ]);
  expect(dashboardInventory(mixed, "tarifa_publicada").monthly).toEqual([
    { month: "2040-06", bloqueo: { sold: 0, available: 0 }, tarifa_publicada: { sold: 2, available: 6 } },
  ]);
});

test("preserves the descriptive closed and cancelled counts in each distribution view", () => {
  const rows = filterMonth(mixed, "2040-06");
  expect(dashboardInventory(rows, "todos").distribution).toEqual({
    counts: distribution(rows), totals: { total: 6, bloqueo: 3, tarifa_publicada: 3 },
  });
  expect(dashboardInventory(rows, "bloqueo").distribution).toEqual({
    counts: distribution(rows.filter(({ type }) => type === "bloqueo")),
    totals: { total: 3, bloqueo: 3, tarifa_publicada: 0 },
  });
  expect(dashboardInventory(rows, "tarifa_publicada").distribution).toEqual({
    counts: { available: 1, sold: 0, closed: 2, noQuota: 0 },
    totals: { total: 3, bloqueo: 0, tarifa_publicada: 3 },
  });
});

test("calculates dashboard and sales aggregates from operational blocks", () => {
  const rows = [
    block({ date: "2040-07-01", guaranteed: 2, sold: 2, available: 0, status: "vendido" }),
    block({ alertLevel: "black", held: 2, available: 4 }),
    block({ date: "2040-06-04", guaranteed: 4, sold: 1, available: 3, alertLevel: "red" }),
    block({ date: "2040-06-02", type: "tarifa_publicada" }),
    block({ opState: "cerrada", status: "cerrada", held: 4 }),
    block({ guaranteed: 0, sold: 0, available: 0, status: "sin_cupo" }),
  ];
  expect(seatStats(rows)).toEqual({ current: 16, sold: 7, held: 2, free: 7, urgent: 2, exposed: 7, progress: 7 / 16 });
  expect(monthlySeats(rows)).toEqual([{ month: "2040-06", sold: 5, available: 7 }, { month: "2040-07", sold: 2, available: 0 }]);
  expect(distribution(rows)).toEqual({ available: 3, sold: 1, closed: 1, noQuota: 1 });
  expect(monthKeys(rows)).toEqual(["2040-06", "2040-07"]);
  expect(filterMonth(rows, "2040-07")).toEqual([rows[0]]);
  expect(filterMonth(rows)).toEqual(rows);
  expect(seatStats([]).progress).toBe(0);
});

test("groups active blocks by primary airline, tier and zone for the selected month", () => {
  const airline = { iata: "A1", name: "Aerolínea Ámbar" };
  const zone = { id: "valle", name: "Valle" };
  const rows = [
    block({ airline, zone, tier: "estandar", held: 1, available: 5 }),
    block({ airline, zone, tier: "estandar", guaranteed: 5, sold: 0, held: 3, available: 2, opState: "reduccion" }),
    block({ guaranteed: 0, sold: 0, available: 0 }),
    block({ date: "2040-07-01", airline, zone }),
    block({ opState: "cerrada", airline, zone }),
    block({ opState: "anulada", airline, zone }),
    block({ type: "tarifa_publicada", airline, zone }),
  ];
  const view = filterMonth(rows, "2040-06");
  const totals = { current: 15, sold: 4, held: 4, available: 7, progress: 4 / 15 };

  expect(seatsBy(view, "aerolinea")).toEqual([
    { key: "A1", label: airline.name, ...totals },
    expect.objectContaining({ label: "Sin aerolínea", progress: 0 }),
  ]);
  expect(seatsBy(view, "categoria")).toEqual([
    { key: "estandar", label: "Estándar", ...totals },
    expect.objectContaining({ label: "Sin categoría", progress: 0 }),
  ]);
  expect(seatsBy(view, "zona")).toEqual([
    { key: zone.id, label: zone.name, ...totals },
    expect.objectContaining({ label: "Sin zona", progress: 0 }),
  ]);

  const empty = filterMonth(rows, "2040-08");
  expect(seatStats(empty)).toEqual({ current: 0, sold: 0, held: 0, free: 0, urgent: 0, exposed: 0, progress: 0 });
  expect(topWithOthers(seatsBy(empty, "zona"), 10)).toEqual([]);
});

test("combines the remaining inventory into Otros using total seats for ordering and weighted progress", () => {
  const rows = [
    block({ zone: { id: "ventas", name: "Ventas" }, sold: 4, available: 6 }),
    block({ zone: { id: "reservas", name: "Reservas" }, sold: 1, held: 5, available: 4 }),
    block({ zone: { id: "cupo", name: "Cupo" }, guaranteed: 2, sold: 1, available: 1 }),
  ];
  const groups = seatsBy(rows, "zona");
  expect(groups.map(({ key }) => key)).toEqual(["reservas", "ventas", "cupo"]);
  expect(topWithOthers([...groups].reverse(), 1)).toEqual([
    groups[0],
    { key: "otros", label: "Otros", current: 12, sold: 5, held: 0, available: 7, progress: 5 / 12 },
  ]);
  expect(groups).toHaveLength(3);
});

test.each(["aerolinea", "categoria", "zona"] as const)("combines %s by key while retaining independent inventory", (dimension) => {
  const rows = filterMonth(mixed, "2040-06");
  const bloqueo = seatsBy(rows, dimension);
  const tarifa_publicada = seatsBy(rows, dimension, "tarifa_publicada");
  const blocks = dashboardGroups({ bloqueo, tarifa_publicada }, "bloqueo");
  expect(blocks.table.map((group) => group.bloqueo)).toEqual(bloqueo);
  expect(blocks.chart.map((group) => group.bloqueo)).toEqual(topWithOthers(bloqueo, 10));
  expect(blocks.table.every((group) => group.tarifa_publicada === null)).toBe(true);

  const { table } = dashboardGroups({ bloqueo, tarifa_publicada }, "todos");
  expect(table).toEqual([{
    key: "", label: bloqueo[0].label, sold: 6, held: 3,
    bloqueo: expect.objectContaining({ current: 10, sold: 4, held: 2, available: 4, progress: 4 / 10 }),
    tarifa_publicada: expect.objectContaining({ current: 9, sold: 2, held: 1, available: 6, progress: 2 / 9 }),
  }]);
});

test("orders mixed groups by sales plus holds and totals each type in chart-only Otros", () => {
  const bloqueo = Array.from({ length: 12 }, (_, index) => ({
    key: index === 0 ? "otros" : String(index), label: `Agencia ${index}`, sold: 12 - index, held: 1, bookings: 2,
  }));
  const tarifa_publicada = [
    { key: "9", label: "Agencia 9", sold: 12, held: 0, bookings: 3 },
    { key: "10", label: "Agencia 10", sold: 0, held: 1, bookings: 1 },
  ];
  const { table, chart } = dashboardGroups({ bloqueo, tarifa_publicada }, "todos");
  expect(table).toHaveLength(12);
  expect(chart).toHaveLength(11);
  expect(table[0]).toMatchObject({ key: "9", sold: 15, held: 1, bloqueo: bloqueo[9], tarifa_publicada: tarifa_publicada[0] });
  expect(chart.at(-1)).toMatchObject({
    key: "otros-", label: "Otros", sold: 3, held: 3,
    bloqueo: { sold: 3, held: 2, bookings: 4 }, tarifa_publicada: { sold: 0, held: 1, bookings: 1 },
  });
  expect(table.map(({ key }) => key)).not.toContain("otros-");
});

test.each([
  [0, 0, "Sin cupo"], [10, 10, "Venta completa"], [10, 4, "En venta"], [10, 0, "Sin ventas"],
])("classifies %i guaranteed and %i sold", (guaranteed, sold, expected) => {
  expect(saleState({ guaranteed, sold })).toBe(expected);
});
