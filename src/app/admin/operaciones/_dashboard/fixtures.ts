import type { AlertItem } from "../../../../lib/operations/alert-list";
import type { OperationRow } from "../../../../lib/operations/rows";

// Test fixtures shared by the Dashboard, Ventas and chart tests.
export const ROLES = ["producto", "administrador", "marketing", "reservas", "ventas"] as const;

export const operationRow = (overrides: Partial<OperationRow> = {}): OperationRow => ({
  departureId: "dep-1", programId: "prog-1", mtpe: "MTPE-10038", programName: "Turquía Clásica",
  tier: null,
  zone: { id: "z", name: "Europa" }, airline: { iata: "TK", name: "Turkish" }, route: "LIM-IST",
  date: "2027-03-10", days: 10, nights: 9, type: "bloqueo", opState: "abierta", stateReason: null,
  initialQuota: 20, guaranteed: 20, sold: 5, held: 0, available: 15, status: "abierta", alertLevel: "amber",
  airDeadline: "2027-01-10", ptDeadline: null, internalPrice: null, pt: null, ptQty: null, threshold: 3,
  webVisible: true, webLabel: "Visible en web", notesCount: 0, attachmentsCount: 0, departureVersion: 1, operationVersion: 1,
  ...overrides,
});

export const alertItem = (overrides: Partial<AlertItem> = {}): AlertItem => ({
  key: "dep-1:dl:red", departureId: "dep-1", mtpe: "MTPE-10038", programName: "Turquía Clásica", date: "2027-03-10",
  label: "T/L aéreo", dueOn: "2027-01-05", level: "red", daysLeft: 12, sold: 5, guaranteed: 20, available: 15,
  programType: "bloqueo", read: false,
  ...overrides,
});

/** Percent as the pages format it (es-PE, one decimal). */
export const pct = (value: number) => new Intl.NumberFormat("es-PE", { style: "percent", maximumFractionDigits: 1 }).format(value);
