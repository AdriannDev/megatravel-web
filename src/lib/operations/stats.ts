import type { OperationRow } from "./rows";

type SaleSeats = Pick<OperationRow, "type" | "opState" | "guaranteed" | "sold" | "available">;
type DatedRow = Pick<OperationRow, "date">;

// Inputs come from the date-scoped Operations list. Keep calculations independent of the clock.
const activeBlock = (row: SaleSeats) => row.type === "bloqueo" && row.opState !== "cerrada" && row.opState !== "anulada";

export function seatStats(rows: readonly (SaleSeats & Pick<OperationRow, "alertLevel">)[]) {
  const stats = { current: 0, sold: 0, free: 0, urgent: 0, exposed: 0 };
  for (const row of rows.filter(activeBlock)) {
    stats.current += row.guaranteed;
    stats.sold += row.sold;
    stats.free += row.available;
    if (row.alertLevel === "red" || row.alertLevel === "black") {
      stats.urgent++;
      stats.exposed += row.available;
    }
  }
  return { ...stats, progress: stats.current > 0 ? stats.sold / stats.current : 0 };
}

export function monthlySeats(rows: readonly (SaleSeats & DatedRow)[]) {
  const months = new Map<string, { month: string; sold: number; available: number }>();
  for (const row of rows.filter(activeBlock)) {
    const month = row.date.slice(0, 7);
    const seats = months.get(month) ?? { month, sold: 0, available: 0 };
    seats.sold += row.sold;
    seats.available += row.available;
    months.set(month, seats);
  }
  return [...months.values()].sort((a, b) => a.month.localeCompare(b.month));
}

export function distribution(rows: readonly Pick<OperationRow, "status">[]) {
  const counts = { available: 0, sold: 0, closed: 0, noQuota: 0 };
  for (const { status } of rows) {
    if (status === "cerrada" || status === "anulada") counts.closed++;
    else if (status === "vendido") counts.sold++;
    else if (status === "sin_cupo") counts.noQuota++;
    else counts.available++;
  }
  return counts;
}

export function saleState({ guaranteed, sold }: Pick<OperationRow, "guaranteed" | "sold">) {
  if (guaranteed <= 0) return "Sin cupo";
  if (sold === guaranteed) return "Venta completa";
  return sold > 0 ? "En venta" : "Sin ventas";
}

export const monthKeys = (rows: readonly DatedRow[]) => [...new Set(rows.map(({ date }) => date.slice(0, 7)))].sort();

export function filterMonth<T extends DatedRow>(rows: readonly T[], month?: string): T[] {
  return month ? rows.filter(({ date }) => date.startsWith(month)) : [...rows];
}
