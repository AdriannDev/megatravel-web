import { expect, test } from "vitest";
import type { OperationRow } from "./rows";
import { distribution, filterMonth, monthlySeats, monthKeys, saleState, seatStats } from "./stats";

type StatsRow = Pick<OperationRow, "date" | "type" | "opState" | "guaranteed" | "sold" | "available" | "status" | "alertLevel">;

function block(fields: Partial<StatsRow>): StatsRow {
  return { date: "2040-06-01", type: "bloqueo", opState: "abierta", guaranteed: 10, sold: 4, available: 6,
    status: "abierta", alertLevel: null, ...fields };
}

test("calculates dashboard and sales aggregates from operational blocks", () => {
  const rows = [
    block({ date: "2040-07-01", guaranteed: 2, sold: 2, available: 0, status: "vendido" }),
    block({ alertLevel: "black" }),
    block({ date: "2040-06-04", guaranteed: 4, sold: 1, available: 3, alertLevel: "red" }),
    block({ date: "2040-06-02", type: "tarifa_publicada" }),
    block({ opState: "cerrada", status: "cerrada" }),
    block({ guaranteed: 0, sold: 0, available: 0, status: "sin_cupo" }),
  ];
  expect(seatStats(rows)).toEqual({ current: 16, sold: 7, free: 9, urgent: 2, exposed: 9, progress: 7 / 16 });
  expect(monthlySeats(rows)).toEqual([{ month: "2040-06", sold: 5, available: 9 }, { month: "2040-07", sold: 2, available: 0 }]);
  expect(distribution(rows)).toEqual({ available: 3, sold: 1, closed: 1, noQuota: 1 });
  expect(monthKeys(rows)).toEqual(["2040-06", "2040-07"]);
  expect(filterMonth(rows, "2040-07")).toEqual([rows[0]]);
  expect(filterMonth(rows)).toEqual(rows);
  expect(seatStats([]).progress).toBe(0);
});

test.each([
  [0, 0, "Sin cupo"], [10, 10, "Venta completa"], [10, 4, "En venta"], [10, 0, "Sin ventas"],
])("classifies %i guaranteed and %i sold", (guaranteed, sold, expected) => {
  expect(saleState({ guaranteed, sold })).toBe(expected);
});
