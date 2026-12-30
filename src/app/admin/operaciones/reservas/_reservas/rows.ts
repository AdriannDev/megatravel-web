import type { OperationRow } from "../../../../../lib/operations/rows";

/** What «Buscar salida» sends to the client: counters only, never passenger data (R2). */
export type BookingRow = Pick<OperationRow, "departureId" | "programName" | "mtpe" | "date" | "sold" | "notesCount" | "attachmentsCount"> & {
  airline: Pick<NonNullable<OperationRow["airline"]>, "name" | "logoUrl" | "logoBg"> | null;
};

/** Prototype `Reservations`: departures with bookings entered (sold seats), by departure date. */
export function bookingRows(rows: readonly OperationRow[]): BookingRow[] {
  return rows.filter(({ sold }) => sold > 0)
    .map(({ departureId, programName, mtpe, date, airline, sold, notesCount, attachmentsCount }) => ({
      departureId, programName, mtpe, date, sold, notesCount, attachmentsCount,
      airline: airline && { name: airline.name, logoUrl: airline.logoUrl, logoBg: airline.logoBg },
    }))
    .sort((a, b) => a.date.localeCompare(b.date) || a.mtpe.localeCompare(b.mtpe));
}
