import type { Group } from "./booking-stats";
import type { OperationRow } from "./rows";

type SaleSeats = Pick<OperationRow, "type" | "opState" | "guaranteed" | "sold" | "available">;
type DatedRow = Pick<OperationRow, "date">;
type Dimension = "aerolinea" | "categoria" | "zona";
type DimensionRow = SaleSeats & Pick<OperationRow, "airline" | "tier" | "zone" | "held">;
type SeatGroup = { key: string; label: string; current: number; sold: number; held: number; available: number; progress: number };

const tierLabels = { estandar: "Estándar", confort: "Confort", plus: "Plus" } satisfies Record<NonNullable<OperationRow["tier"]>, string>;

// Inputs come from the date-scoped Operations list. Keep calculations independent of the clock.
const activeBlock = (row: SaleSeats) => row.type === "bloqueo" && row.opState !== "cerrada" && row.opState !== "anulada";

export function seatStats(rows: readonly (SaleSeats & Pick<OperationRow, "alertLevel" | "held">)[]) {
  const stats = { current: 0, sold: 0, held: 0, free: 0, urgent: 0, exposed: 0 };
  for (const row of rows.filter(activeBlock)) {
    stats.current += row.guaranteed;
    stats.sold += row.sold;
    stats.held += row.held;
    stats.free += row.available;
    if (row.alertLevel === "red" || row.alertLevel === "black") {
      stats.urgent++;
      stats.exposed += row.available;
    }
  }
  return { ...stats, progress: stats.current > 0 ? stats.sold / stats.current : 0 };
}

export function compareSeatGroups(a: Group | SeatGroup, b: Group | SeatGroup) {
  return (b.sold + b.held) - (a.sold + a.held) || a.label.localeCompare(b.label, "es") || a.key.localeCompare(b.key, "es");
}

function dimensionGroup({ airline, tier, zone }: DimensionRow, dimension: Dimension) {
  switch (dimension) {
    case "aerolinea": return { key: airline?.iata ?? "", label: airline?.name ?? "Sin aerolínea" };
    case "categoria": return { key: tier ?? "", label: tier ? tierLabels[tier] : "Sin categoría" };
    case "zona": return { key: zone?.id ?? "", label: zone?.name ?? "Sin zona" };
  }
}

export function seatsBy(rows: readonly DimensionRow[], dimension: Dimension): SeatGroup[] {
  const groups = new Map<string, SeatGroup>();
  for (const row of rows.filter(activeBlock)) {
    const { key, label } = dimensionGroup(row, dimension);
    const group = groups.get(key) ?? { key, label, current: 0, sold: 0, held: 0, available: 0, progress: 0 };
    group.current += row.guaranteed;
    group.sold += row.sold;
    group.held += row.held;
    group.available += row.available;
    group.progress = group.current > 0 ? group.sold / group.current : 0;
    groups.set(key, group);
  }
  return [...groups.values()].sort(compareSeatGroups);
}

export function topWithOthers(groups: readonly SeatGroup[], limit: number): SeatGroup[];
export function topWithOthers(groups: readonly Group[], limit: number): Group[];
export function topWithOthers(groups: readonly SeatGroup[] | readonly Group[], limit: number): (SeatGroup | Group)[];
export function topWithOthers(groups: readonly (SeatGroup | Group)[], limit: number): (SeatGroup | Group)[] {
  const sorted = [...groups].sort(compareSeatGroups);
  if (sorted.length <= limit) return sorted;

  const chart = sorted.slice(0, limit);
  const rest = sorted.slice(limit);
  let key = "otros";
  while (chart.some((group) => group.key === key)) key += "-";
  const others = { key, label: "Otros", sold: 0, held: 0 };
  let current = 0, available = 0, bookings = 0;
  for (const group of rest) {
    others.sold += group.sold;
    others.held += group.held;
    if ("current" in group) {
      current += group.current;
      available += group.available;
    } else {
      bookings += group.bookings;
    }
  }
  return [...chart, "current" in rest[0]
    ? { ...others, current, available, progress: current > 0 ? others.sold / current : 0 }
    : { ...others, bookings }];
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
