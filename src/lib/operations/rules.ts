import type { departureOperations, operationDeadlines, passengers, bookings, quotaMovements } from "../../db/schema";

type Operation = typeof departureOperations.$inferSelect;
type Inventory = {
  initialQuota: number;
  movements: readonly Pick<typeof quotaMovements.$inferSelect, "delta">[];
  bookings: readonly (Pick<typeof bookings.$inferSelect, "status"> & Partial<Pick<typeof bookings.$inferSelect, "kind" | "heldSeats">> & {
    passengers: readonly Pick<typeof passengers.$inferSelect, "status">[];
  })[];
};
type DatedOperation = Pick<Operation, "opState"> & { date: string };
type Deadline = Pick<typeof operationDeadlines.$inferSelect, "id" | "dueOn" | "label"> & {
  resolution?: string | null;
  closedAt?: Date | string | null;
};
type AirSchedule = Pick<Operation, "airLeadDays"> & {
  id: string;
  date: string;
  deadlines: readonly Deadline[];
};
export type AlertLevel = "black" | "red" | "amber" | "gray" | "outside" | "done" | "missing";
export type DerivedStatus = ReturnType<typeof derivedStatus>;
type Alert = { key: string; departureId: string; deadline?: Deadline; level: AlertLevel };

export const AIR_DEADLINE_LABEL = "T/L aéreo";
const DAY_MS = 86_400_000;
const FIRST_DATE = Date.parse("0001-01-01");

export function soldSeats(row: Pick<Inventory, "bookings">): number {
  return row.bookings.reduce((total, booking) => {
    if (booking.status !== "activa" || booking.kind === "separacion") return total;
    return total + booking.passengers.filter((passenger) => passenger.status === "activo").length;
  }, 0);
}

export function currentQuota(row: Pick<Inventory, "initialQuota" | "movements">): number {
  return row.movements.reduce((total, movement) => total + movement.delta, row.initialQuota);
}

export function heldSeats(row: Pick<Inventory, "bookings">): number {
  return row.bookings.reduce((total, booking) =>
    total + (booking.status === "activa" && booking.kind === "separacion" ? booking.heldSeats ?? 0 : 0), 0);
}

export function availableSeats(row: Inventory): number {
  return Math.max(0, currentQuota(row) - soldSeats(row) - heldSeats(row));
}

export function derivedStatus(row: Inventory & Pick<Operation, "opState">): Operation["opState"] | "sin_cupo" | "vendido" {
  if (row.opState === "cerrada" || row.opState === "anulada") return row.opState;
  if (currentQuota(row) <= 0) return "sin_cupo";
  if (availableSeats(row) === 0) return "vendido";
  return row.opState;
}

export function isOperational(row: DatedOperation, today: string): boolean {
  return row.opState !== "cerrada" && row.opState !== "anulada" && row.date >= today;
}

function dateBefore(date: string, days: number | null): string | undefined {
  if (days === null || !Number.isInteger(days) || days < 0) return;
  const instant = Date.parse(date) - days * DAY_MS;
  if (instant >= FIRST_DATE) return new Date(instant).toISOString().slice(0, 10);
}

export function airDeadline(row: AirSchedule): Deadline | undefined {
  const dueOn = dateBefore(row.date, row.airLeadDays);
  if (!dueOn) return;
  const closure = row.deadlines.find((deadline) => deadline.label === AIR_DEADLINE_LABEL && deadline.dueOn === dueOn);
  return {
    id: "air:" + row.id + ":" + dueOn, label: AIR_DEADLINE_LABEL, dueOn,
    closedAt: closure?.closedAt, resolution: closure?.resolution,
  };
}

export function ptDeadline(row: Pick<Operation, "ptLeadDays"> & { date: string }): string | undefined {
  return dateBefore(row.date, row.ptLeadDays);
}

export function alertLevel(deadline: Pick<Deadline, "dueOn" | "closedAt">, today: string): Exclude<AlertLevel, "missing"> {
  if (deadline.closedAt) return "done";
  const days = (Date.parse(deadline.dueOn) - Date.parse(today)) / DAY_MS;
  if (days < 0) return "black";
  if (days <= 20) return "red";
  if (days <= 60) return "amber";
  if (days <= 120) return "gray";
  return "outside";
}

export function alertsFor(row: Inventory & DatedOperation & AirSchedule & Pick<Operation, "type">, today: string): Alert[] {
  if (row.type !== "bloqueo" || !isOperational(row, today) || availableSeats(row) <= 0) return [];
  const air = airDeadline(row);
  const deadlines = row.deadlines.filter((deadline) => deadline.label !== AIR_DEADLINE_LABEL);
  if (air) deadlines.push(air);
  const alerts: Alert[] = deadlines.toSorted((a, b) => a.dueOn.localeCompare(b.dueOn)).map((deadline) => {
    const level = alertLevel(deadline, today);
    const key = [row.id, deadline.id, level].join(":");
    return { key, departureId: row.id, deadline, level };
  });
  if (!air) alerts.push({ key: [row.id, "air", "missing"].join(":"), departureId: row.id, level: "missing" });
  return alerts;
}

export function showsLastSeats(row: Inventory & { lastSeats: boolean; lastSeatsThreshold?: number }): boolean {
  const available = availableSeats(row);
  return row.lastSeats || (available > 0 && available <= (row.lastSeatsThreshold ?? 3));
}
