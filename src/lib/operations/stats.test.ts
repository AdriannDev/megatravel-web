import { expect, test } from "vitest";
import type { OperationRow } from "./rows";
import { distribution, filterMonth, monthlySeats, monthKeys, saleState, seatStats, seatsBy, topWithOthers } from "./stats";

type StatsRow = Pick<OperationRow, "date" | "type" | "opState" | "guaranteed" | "sold" | "held" | "available" | "status" | "alertLevel" | "airline" | "tier" | "zone">;

function block(fields: Partial<StatsRow>): StatsRow {
  return { date: "2040-06-01", type: "bloqueo", opState: "abierta", guaranteed: 10, sold: 4, held: 0, available: 6,
    status: "abierta", alertLevel: null, airline: null, tier: null, zone: null, ...fields };
}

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

test.each([
  [0, 0, "Sin cupo"], [10, 10, "Venta completa"], [10, 4, "En venta"], [10, 0, "Sin ventas"],
])("classifies %i guaranteed and %i sold", (guaranteed, sold, expected) => {
  expect(saleState({ guaranteed, sold })).toBe(expected);
});
