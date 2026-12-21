import { and, eq, exists, gt, gte, inArray, notExists, notInArray, or, sql } from "drizzle-orm";
import { getDb } from "../../db/client";
import { advisors, agencies, bookings, departureOperations, departures, passengerDocuments, passengers } from "../../db/schema";
import { todayIn } from "../content/time";
import { operationActor } from "./audit";
import type { OperationRow } from "./rows";
import { compareSeatGroups } from "./stats";

export type Group = { key: string; label: string; sold: number; held: number; bookings: number };
type BookingStats = { advisors: Group[]; agencies: Group[]; activeBookings: number; heldSeats: number; documentsToReview: number };
type GroupCounts = Pick<Group, "sold" | "held" | "bookings">;
function addBooking(groups: Map<string, Group>, listId: string | null, label: string, counts: GroupCounts) {
  const key = listId ?? "";
  const group = groups.get(key) ?? { key, label, sold: 0, held: 0, bookings: 0 };
  group.sold += counts.sold;
  group.held += counts.held;
  group.bookings += counts.bookings;
  groups.set(key, group);
}

export async function bookingStats({ month, type = "bloqueo" }: { month?: string; type?: OperationRow["type"] }): Promise<BookingStats> {
  const stats: BookingStats = { advisors: [], agencies: [], activeBookings: 0, heldSeats: 0, documentsToReview: 0 };
  if (!await operationActor("operations.view")) return stats;

  const db = getDb();
  const today = todayIn("America/Lima");
  const activePassenger = and(eq(passengers.bookingId, bookings.id), eq(passengers.status, "activo"), eq(bookings.kind, "reserva"));
  const passengerDocument = eq(passengerDocuments.passengerId, passengers.id);
  const document = db.select({ id: passengerDocuments.id }).from(passengerDocuments).where(passengerDocument);
  const documentToReview = db.select({ id: passengerDocuments.id }).from(passengerDocuments).where(and(
    passengerDocument, inArray(passengerDocuments.status, ["pendiente", "vencido"]),
  ));
  const rows = await db.select({
    advisorId: bookings.advisorId, advisor: advisors.name, agencyId: bookings.agencyId, agency: agencies.name,
    kind: bookings.kind, heldSeats: bookings.heldSeats,
    sold: db.$count(passengers, activePassenger),
    documentsToReview: db.$count(passengers, and(activePassenger, gt(departures.date, today), or(notExists(document), exists(documentToReview)))),
  }).from(bookings)
    .innerJoin(departures, eq(departures.id, bookings.departureId))
    .innerJoin(departureOperations, eq(departureOperations.departureId, departures.id))
    .leftJoin(advisors, eq(advisors.id, bookings.advisorId))
    .leftJoin(agencies, eq(agencies.id, bookings.agencyId))
    .where(and(
      eq(bookings.status, "activa"), eq(departureOperations.type, type),
      notInArray(departureOperations.opState, ["cerrada", "anulada"]), gte(departures.date, today),
      month ? sql`to_char(${departures.date}, 'YYYY-MM') = ${month}` : undefined,
    ));

  const byAdvisor = new Map<string, Group>();
  const byAgency = new Map<string, Group>();
  for (const row of rows) {
    const counts = { sold: row.sold, held: row.heldSeats ?? 0, bookings: row.kind === "reserva" ? 1 : 0 };
    addBooking(byAdvisor, row.advisorId, row.advisor ?? "Sin asesor", counts);
    addBooking(byAgency, row.agencyId, row.agency ?? "Sin agencia", counts);
    stats.activeBookings += counts.bookings;
    stats.heldSeats += counts.held;
    stats.documentsToReview += row.documentsToReview;
  }
  return { ...stats, advisors: [...byAdvisor.values()].sort(compareSeatGroups), agencies: [...byAgency.values()].sort(compareSeatGroups) };
}
