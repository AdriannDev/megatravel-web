import type { OperationRow } from "../../../../../lib/operations/rows";

/** Test-only Operations row (spec 019 B1 shape) with the values the Programas, Reservas and Alertas tests override. */
export function operationRow(overrides: Partial<OperationRow> = {}): OperationRow {
  return {
    departureId: "dep-1", programId: "prog-1", mtpe: "MTPE-101", programName: "Turquía Clásica",
    tier: null,
    zone: { id: "z-1", name: "Europa" }, airline: { iata: "TK", name: "Turkish Airlines" }, route: "LIM-IST",
    date: "2027-03-10", days: 10, nights: 9, type: "bloqueo", opState: "abierta", stateReason: null,
    initialQuota: 30, guaranteed: 30, sold: 14, held: 0, available: 16, status: "abierta", alertLevel: "red",
    airDeadline: "2027-01-05", ptDeadline: null, internalPrice: null, pt: null, ptQty: null, threshold: 3,
    webVisible: true, webLabel: "16 disponibles", notesCount: 2, attachmentsCount: 1, departureVersion: 1, operationVersion: 1,
    ...overrides,
  };
}
