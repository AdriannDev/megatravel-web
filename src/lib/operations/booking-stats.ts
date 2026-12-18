import { and, eq, exists, gt, gte, inArray, notExists, notInArray, or, sql } from "drizzle-orm";
import { getDb } from "../../db/client";
import { bookings, departureOperations, departures, passengerDocuments, passengers } from "../../db/schema";
import { todayIn } from "../content/time";
import { operationActor } from "./audit";
import { compareSeatGroups } from "./stats";

export type Group = { key: string; label: string; sold: number; held: number; bookings: number };
type BookingStats = { advisors: Group[]; agencies: Group[]; activeBookings: number; heldSeats: number; documentsToReview: number };
type GroupCounts = Pick<Group, "sold" | "held" | "bookings">;
type GroupEntry = { group: Group; spellings: Map<string, number> };

function addBooking(groups: Map<string, GroupEntry>, value: string | null, missing: string, counts: GroupCounts) {
  const label = value?.trim().replace(/\s+/g, " ") ?? "";
  const key = label.toLowerCase();
  const entry = groups.get(key) ?? { group: { key, label: missing, sold: 0, held: 0, bookings: 0 }, spellings: new Map<string, number>() };
  entry.group.sold += counts.sold;
  entry.group.held += counts.held;
  entry.group.bookings += counts.bookings;
  if (label) entry.spellings.set(label, (entry.spellings.get(label) ?? 0) + 1);
  groups.set(key, entry);
}

function rankedGroups(groups: Map<string, GroupEntry>): Group[] {
  return [...groups.values()].map(({ group, spellings }) => {
    const [preferred] = [...spellings].sort(([a, aCount], [b, bCount]) => bCount - aCount || a.localeCompare(b, "es"));
    return { ...group, label: preferred?.[0] ?? group.label };
  }).sort(compareSeatGroups);
}

export async function bookingStats({ month }: { month?: string }): Promise<BookingStats> {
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
    advisor: bookings.advisor, agency: bookings.agency, kind: bookings.kind, heldSeats: bookings.heldSeats,
    sold: db.$count(passengers, activePassenger),
    documentsToReview: db.$count(passengers, and(activePassenger, gt(departures.date, today), or(notExists(document), exists(documentToReview)))),
  }).from(bookings)
    .innerJoin(departures, eq(departures.id, bookings.departureId))
    .innerJoin(departureOperations, eq(departureOperations.departureId, departures.id))
    .where(and(
      eq(bookings.status, "activa"), eq(departureOperations.type, "bloqueo"),
      notInArray(departureOperations.opState, ["cerrada", "anulada"]), gte(departures.date, today),
      month ? sql`to_char(${departures.date}, 'YYYY-MM') = ${month}` : undefined,
    ));

  const advisors = new Map<string, GroupEntry>();
  const agencies = new Map<string, GroupEntry>();
  for (const row of rows) {
    const counts = { sold: row.sold, held: row.heldSeats ?? 0, bookings: row.kind === "reserva" ? 1 : 0 };
    addBooking(advisors, row.advisor, "Sin asesor", counts);
    addBooking(agencies, row.agency, "Sin agencia", counts);
    stats.activeBookings += counts.bookings;
    stats.heldSeats += counts.held;
    stats.documentsToReview += row.documentsToReview;
  }
  return { ...stats, advisors: rankedGroups(advisors), agencies: rankedGroups(agencies) };
}
