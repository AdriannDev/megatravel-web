import type { OperationRow } from "../../../../../lib/operations/rows";

/** Test fixture: one Operations row with overrides. */
export const operationRow = (overrides: Partial<OperationRow> = {}): OperationRow => ({
  departureId: "dep-1", programId: "prog-1", mtpe: "MTPE-0101", programName: "Europa Clásica",
  tier: null,
  zone: { id: "zone-eu", name: "Europa" }, airline: { iata: "IB", name: "Iberia" }, route: "LIM-MAD-LIM",
  date: "2027-02-10", days: 15, nights: 13, type: "bloqueo", opState: "abierta", stateReason: null,
  initialQuota: 20, guaranteed: 20, sold: 5, held: 0, available: 15, status: "abierta", alertLevel: "amber",
  airDeadline: "2027-01-01", ptDeadline: null, internalPrice: 2490, pt: null, ptQty: null, threshold: 3,
  webVisible: true, webLabel: "15 disponibles", notesCount: 0, attachmentsCount: 0, departureVersion: 1, operationVersion: 1,
  ...overrides,
});
