import { expect, test, vi } from "vitest";
import { getDb } from "../../db/client";
import { advisors, agencies as agencyList, bookings, departureOperations, departures, passengerDocuments, passengers, programs } from "../../db/schema";
import { registerTestSchema } from "../../db/test-schema";
import { bookingStats } from "./booking-stats";
import { topWithOthers } from "./stats";

registerTestSchema();
vi.mock("../auth/dal", () => ({ requireRole: async () => ({ role: "marketing", userId: "marketing" }) }));

test("counts active reservations, holds and distinct passengers with documents to review by departure month", async () => {
  vi.setSystemTime(new Date("2040-06-01T04:30:00Z")); // May 31 in Lima
  try {
    const db = getDb();
    const [{ id: programId }] = await db.insert(programs).values({
      mtpeCode: 19201, title: "Islas de prueba", days: 4, nights: 3,
    }).returning();
    const [past, today, future, closed, cancelled, publishedFare, closedFare, cancelledFare, manyAgencies] = await db.insert(departures)
      .values(["2040-05-30", "2040-05-31", "2040-06-01", "2040-06-02", "2040-06-03", "2040-06-04", "2040-06-05", "2040-06-06", "2040-07-01"]
        .map((date) => ({ programId, date, quotaVisible: true, priceDouble: "1000" }))).returning();
    await db.insert(departureOperations).values([
      ...[past, today, future, manyAgencies].map(({ id }) => ({ departureId: id, type: "bloqueo" as const, opState: "reduccion" as const, initialQuota: 30 })),
      { departureId: closed.id, type: "bloqueo", opState: "cerrada", initialQuota: 30, stateReason: "Prueba" },
      { departureId: cancelled.id, type: "bloqueo", opState: "anulada", initialQuota: 30, stateReason: "Prueba" },
      { departureId: publishedFare.id, type: "tarifa_publicada", opState: "abierta", initialQuota: 0 },
      { departureId: closedFare.id, type: "tarifa_publicada", opState: "cerrada", initialQuota: 0, stateReason: "Prueba" },
      { departureId: cancelledFare.id, type: "tarifa_publicada", opState: "anulada", initialQuota: 0, stateReason: "Prueba" },
    ]);

    const [advisor] = await db.insert(advisors).values({ name: "ANA PÉREZ", normalizedKey: "ANA PEREZ" }).returning();
    const [agency, ...additionalAgencies] = await db.insert(agencyList).values([
      { name: "VIAJES NORTE", normalizedKey: "VIAJES NORTE" },
      ...Array.from({ length: 12 }, (_, index) => ({ name: `AGENCIA ${index + 1}`, normalizedKey: `AGENCIA ${index + 1}` })),
    ]).returning();
    const listIds = { advisorId: advisor.id, agencyId: agency.id };
    const fareBooking = { departureId: publishedFare.id, advisor: advisor.name, agency: agency.name, ...listIds };
    const [first, second, annulled, sameDay, noAdvisor, fare, ...excluded] = await db.insert(bookings).values([
      { departureId: future.id, advisor: "Ana Pérez", agency: "Viajes Norte", ...listIds },
      { departureId: future.id, advisor: " ana   pérez ", agency: " viajes  norte ", ...listIds },
      { departureId: future.id, advisor: "Anulado", agency: "Anulada", status: "anulada" },
      { departureId: today.id, advisor: "Hoy", agency: "Hoy" },
      { departureId: future.id, advisor: null, agency: "\t" },
      fareBooking,
      ...[past, closed, cancelled, closedFare, cancelledFare].map(({ id }) => ({ departureId: id, advisor: "Excluido", agency: "Excluida" })),
    ]).returning();
    await db.insert(bookings).values([
      { departureId: future.id, advisor: "ANA PÉREZ", agency: "VIAJES NORTE", kind: "separacion", heldSeats: 2, ...listIds },
      { departureId: future.id, advisor: "Ana Pérez", agency: "Viajes Norte", kind: "separacion", heldSeats: 1, ...listIds },
      { departureId: future.id, advisor: " ", agency: "\t", kind: "separacion", heldSeats: 1 },
      { departureId: future.id, advisor: "Anulado", agency: "Anulada", kind: "separacion", heldSeats: 8, status: "anulada" },
      { ...fareBooking, kind: "separacion", heldSeats: 2 },
      { ...fareBooking, kind: "separacion", heldSeats: 8, status: "anulada" },
      ...additionalAgencies.map(({ id, name }, index) => ({
        departureId: manyAgencies.id, agency: name, agencyId: id, kind: "separacion" as const, heldSeats: index + 1,
      })),
    ]);

    const [twoIssues, expired, approved] = await db.insert(passengers).values([
      { bookingId: first.id, name: "Documentación pendiente" },
      { bookingId: first.id, name: "Documento vencido" },
      { bookingId: second.id, name: "Documento vigente" },
      { bookingId: second.id, name: "Sin documentos" },
      { bookingId: second.id, name: "Pasajero anulado", status: "anulado" },
      ...[annulled, sameDay, noAdvisor, fare, ...excluded].map(({ id }) => ({ bookingId: id, name: "Pasajero de prueba" })),
    ]).returning();
    await db.insert(passengerDocuments).values([
      { passengerId: twoIssues.id, type: "dni", status: "pendiente" },
      { passengerId: twoIssues.id, type: "pasaporte", status: "vencido" },
      { passengerId: expired.id, type: "pasaporte", status: "vencido" },
      { passengerId: expired.id, type: "dni", status: "ok" },
      { passengerId: approved.id, type: "dni", status: "ok" },
    ]);

    expect(await bookingStats({ month: "2040-06" })).toEqual({
      advisors: [
        { key: advisor.id, label: "ANA PÉREZ", sold: 4, held: 3, bookings: 2 },
        expect.objectContaining({ label: "Sin asesor", sold: 1, held: 1, bookings: 1 }),
      ],
      agencies: [
        { key: agency.id, label: "VIAJES NORTE", sold: 4, held: 3, bookings: 2 },
        expect.objectContaining({ label: "Sin agencia", sold: 1, held: 1, bookings: 1 }),
      ],
      activeBookings: 3, heldSeats: 4, documentsToReview: 4,
    });
    expect(await bookingStats({ month: "2040-05" })).toMatchObject({ activeBookings: 1, heldSeats: 0, documentsToReview: 0 });
    expect(await bookingStats({ month: "2040-08" })).toEqual({ advisors: [], agencies: [], activeBookings: 0, heldSeats: 0, documentsToReview: 0 });
    expect(await bookingStats({})).toMatchObject({ activeBookings: 4, heldSeats: 82, documentsToReview: 4 });
    expect(await bookingStats({ month: "2040-06", type: "tarifa_publicada" })).toEqual({
      advisors: [{ key: advisor.id, label: "ANA PÉREZ", sold: 1, held: 2, bookings: 1 }],
      agencies: [{ key: agency.id, label: "VIAJES NORTE", sold: 1, held: 2, bookings: 1 }],
      activeBookings: 1, heldSeats: 2, documentsToReview: 1,
    });
    expect(await bookingStats({ month: "2040-07", type: "tarifa_publicada" })).toMatchObject({ activeBookings: 0, documentsToReview: 0 });

    const { agencies } = await bookingStats({ month: "2040-07" });
    expect(agencies.map(({ held }) => held)).toEqual([12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1]);
    const chart = topWithOthers(agencies, 10);
    expect(chart).toHaveLength(11);
    expect(chart.at(-1)).toEqual({ key: "otros", label: "Otros", sold: 0, held: 3, bookings: 0 });
    expect(agencies).toHaveLength(12);
  } finally {
    vi.useRealTimers();
  }
});
