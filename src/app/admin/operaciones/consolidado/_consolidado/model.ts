import { formatShortDate, formatUsd } from "../../../../../lib/content/format";
import type { OperationRow } from "../../../../../lib/operations/rows";
import type { AlertLevel } from "../../../../../lib/operations/rules";
import { alertLevels } from "../../_ui/alert-level";

// Spec 019 «Consolidado» (operaciones-next/components/consolidated.tsx and lib/operations.ts), on real OperationRow data.
// Pure: filters, sort, stock cards, totals and CSV run in the client over every row (D7).

export const TYPE_LABELS = { bloqueo: "Bloqueo", tarifa_publicada: "Tarifa publicada" } as const satisfies Record<OperationRow["type"], string>;
export const OP_STATE_LABELS = { abierta: "Abierto", reduccion: "Reducción", cerrada: "Cerrado", anulada: "Anulado" } as const satisfies Record<OperationRow["opState"], string>;
export const STATUS_LABELS = { ...OP_STATE_LABELS, vendido: "Vendido", sin_cupo: "Sin cupo" } as const satisfies Record<OperationRow["status"], string>;
/** «Estatus» choices in the prototype order (open, closed, cancelled, reduction, sold). */
export const STATUS_CHOICES = (["abierta", "cerrada", "anulada", "reduccion", "vendido"] as const).map((key) => [key, STATUS_LABELS[key]] as const);

const ZONE_COLORS = new Map([
  ["mediooriente", "#fdb913"],
  ["europa", "#005baa"],
  ["caribe", "#32bcad"],
  ["suramerica", "#50b848"],
  ["sudamerica", "#50b848"],
  ["asia", "#b8292f"],
  ["centroamerica", "#a6ce39"],
  ["estadosunidos", "#32327f"],
  ["africa", "#e07e27"],
  ["canada", "#ed1b34"],
  ["cruceros", "#94b0be"],
  ["crucero", "#94b0be"],
  ["mexico", "#a6ce39"],
]);
export const zoneColor = (zone: string) => ZONE_COLORS.get(normalize(zone).replace(/\s+/g, "")) ?? "#687b95";

const normalize = (value: string) => value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
export const zoneName = (row: OperationRow) => row.zone?.name.trim() || "Por confirmar";
export const airlineName = (row: OperationRow) => row.airline?.name.trim() || "Por confirmar";
export const formatDate = (date: string | null) => date ? formatShortDate(date) : "—";
export const formatFare = (price: number | null) => price === null ? "—" : formatUsd(price);
const fullMonth = new Intl.DateTimeFormat("es-PE", { month: "long", year: "numeric", timeZone: "UTC" });
/** «Diciembre de 2026» for a YYYY-MM or YYYY-MM-DD key (prototype `formatMonth`). */
export function formatMonth(key: string) {
  const label = fullMonth.format(Date.parse(`${key.slice(0, 7)}-01`));
  return label.charAt(0).toUpperCase() + label.slice(1);
}
export const formatDuration = ({ days, nights }: Pick<OperationRow, "days" | "nights">) =>
  `${days} ${days === 1 ? "día" : "días"} / ${nights} ${nights === 1 ? "noche" : "noches"}`;

const DAY_MS = 86_400_000;
/** Days before departure of a computed deadline (the inverse of rules.ts `dateBefore`). */
export function leadDays(date: string, deadline: string | null): number | null {
  if (!deadline) return null;
  const days = (Date.parse(date) - Date.parse(deadline)) / DAY_MS;
  return Number.isInteger(days) && days >= 0 ? days : null;
}

/** The departure date `days` before; undefined when the days are not a whole number ≥ 0. */
export function dateBefore(date: string, days: number | null): string | undefined {
  if (days === null || !Number.isSafeInteger(days) || days < 0) return;
  const instant = Date.parse(date) - days * DAY_MS;
  if (Number.isFinite(instant) && instant >= Date.parse("0001-01-01")) return new Date(instant).toISOString().slice(0, 10);
}

/** Selling, not closed nor past: the seats it holds count as available (prototype `isOperational`). */
export const inOperation = (row: OperationRow, today: string) => row.opState !== "cerrada" && row.opState !== "anulada" && row.date >= today;

export type ColumnId =
  | "code" | "zone" | "name" | "tier" | "airline" | "date" | "type" | "fare" | "airDue" | "current" | "sold" | "free" | "status" | "urgency"
  | "duration" | "pt" | "ptQty" | "ptDue";
export type Column = {
  id: ColumnId;
  label: string;
  width: number;
  optional?: boolean;
  sort?: (row: OperationRow) => number | string;
  /** Plain text: the CSV cell and the default cell. */
  value: (row: OperationRow) => number | string;
};

const tierLabels = { estandar: "Estándar", confort: "Confort", plus: "Plus" } satisfies Record<NonNullable<OperationRow["tier"]>, string>;
export const tierChoices = Object.entries({ ...tierLabels, none: "Sin categoría" });
export const tierKey = (row: OperationRow) => row.tier ?? "none";

export const COLUMNS: readonly Column[] = [
  { id: "code", label: "MTPE", width: 112, value: (row) => row.mtpe },
  { id: "zone", label: "Zona", width: 92, value: zoneName },
  { id: "name", label: "Programa", width: 184, value: (row) => row.programName },
  { id: "tier", label: "Categoría", width: 96, value: (row) => row.tier ? tierLabels[row.tier] : "—" },
  { id: "airline", label: "Aerolínea", width: 96, value: airlineName },
  { id: "date", label: "Salida", width: 100, sort: (row) => row.date, value: (row) => formatDate(row.date) },
  { id: "type", label: "Tipo", width: 104, sort: (row) => row.type, value: (row) => TYPE_LABELS[row.type] },
  { id: "fare", label: "Regla de tarifa", width: 118, sort: (row) => row.internalPrice ?? -1, value: (row) => formatFare(row.internalPrice) },
  { id: "airDue", label: "T/L aéreo", width: 100, sort: (row) => row.airDeadline ?? "9999", value: (row) => formatDate(row.airDeadline) },
  { id: "current", label: "Garantizadas", width: 124, value: (row) => row.guaranteed },
  { id: "sold", label: "Vend.", width: 64, value: (row) => row.sold },
  { id: "free", label: "Disp.", width: 64, value: (row) => row.available },
  { id: "status", label: "Estatus", width: 92, value: (row) => STATUS_LABELS[row.status] },
  { id: "urgency", label: "Alerta", width: 96, value: (row) => row.alertLevel ? alertLevels[row.alertLevel].label : "—" },
  { id: "duration", label: "Duración", width: 120, optional: true, value: formatDuration },
  { id: "pt", label: "PT", width: 96, optional: true, value: (row) => row.pt || "—" },
  { id: "ptQty", label: "Cantidad PT", width: 96, optional: true, value: (row) => row.ptQty ?? "—" },
  { id: "ptDue", label: "T/L PT", width: 104, optional: true, sort: (row) => row.ptDeadline ?? "9999", value: (row) => formatDate(row.ptDeadline) },
];

export function optionalColumnIds(columns: readonly string[]): ColumnId[] {
  return COLUMNS.filter(({ id, optional }) => optional && columns.includes(id)).map(({ id }) => id);
}

export const EMPTY_FILTERS = { search: "", zone: "", airline: "", tier: "", month: "", status: "", type: "", urgency: "", from: "", to: "", public: "" };
export type Filters = typeof EMPTY_FILTERS;
export type StatusFilter = "" | "available" | "closed-group" | OperationRow["status"];

export const activeFilterCount = (filters: Filters) => Object.values(filters).filter(Boolean).length;

function passesStatus(row: OperationRow, filter: string) {
  if (!filter) return true;
  if (filter === "available") return row.status === "abierta" || row.status === "reduccion";
  if (filter === "closed-group") return row.status === "cerrada" || row.status === "anulada";
  return row.status === filter;
}

/** `scoped`: every filter but «Estatus» (the stock cards); `rows`: all filters. */
export function filterRows(all: readonly OperationRow[], filters: Filters) {
  const query = normalize(filters.search);
  const scoped = all.filter((row) =>
    (!query || normalize([row.mtpe, row.programName, row.zone?.name, row.route, row.airline?.name].join(" ")).includes(query)) &&
    (!filters.month || row.date.startsWith(filters.month)) &&
    (!filters.zone || zoneName(row) === filters.zone) &&
    (!filters.airline || airlineName(row) === filters.airline) &&
    (!filters.tier || tierKey(row) === filters.tier) &&
    (!filters.type || row.type === filters.type) &&
    (!filters.urgency || row.alertLevel === filters.urgency) &&
    (!filters.from || row.date >= filters.from) &&
    (!filters.to || row.date <= filters.to) &&
    (!filters.public || (row.webVisible ? "visible" : "hidden") === filters.public));
  return { scoped, rows: scoped.filter((row) => passesStatus(row, filters.status)) };
}

export type Sort = { key: ColumnId; direction: 1 | -1 };

export function sortRows(rows: readonly OperationRow[], { key, direction }: Sort) {
  const column = COLUMNS.find(({ id }) => id === key) ?? COLUMNS[4];
  const pick = column.sort ?? column.value;
  const options = key === "ptQty" ? { numeric: true } : undefined;
  return rows.toSorted((a, b) => {
    const x = pick(a), y = pick(b);
    return direction * (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "es", options))
      || a.date.localeCompare(b.date);
  });
}

/** Departures that open a new month in date order: the month separator goes before them. */
export function monthStarts(rows: readonly OperationRow[]) {
  return new Set(rows.filter((row, index) => index === 0 || rows[index - 1].date.slice(0, 7) !== row.date.slice(0, 7)).map(({ departureId }) => departureId));
}

export function stockStats(rows: readonly OperationRow[]) {
  const counts = { total: rows.length, available: 0, sold: 0, closed: 0, empty: 0 };
  for (const { status } of rows) {
    if (status === "cerrada" || status === "anulada") counts.closed++;
    else if (status === "vendido") counts.sold++;
    else if (status === "sin_cupo") counts.empty++;
    else counts.available++;
  }
  return counts;
}

export type StockTotal = { key: string; name: string; departures: number; sold: number; available: number };

export function groupStock(rows: readonly OperationRow[], by: "zone" | "airline", today: string): StockTotal[] {
  const groups = new Map<string, StockTotal>();
  for (const row of rows) {
    const name = by === "zone" ? zoneName(row) : airlineName(row);
    const key = normalize(name);
    const group = groups.get(key) ?? { key, name, departures: 0, sold: 0, available: 0 };
    group.departures++;
    group.sold += row.sold;
    if (inOperation(row, today)) group.available += row.available;
    groups.set(key, group);
  }
  return [...groups.values()].sort((a, b) => b.departures - a.departures || a.name.localeCompare(b.name, "es"));
}

/** Footer «Sillas de las salidas en operación · Incluye tarifa publicada». */
export function footerTotals(rows: readonly OperationRow[], today: string) {
  const totals = { guaranteed: 0, sold: 0, available: 0 };
  for (const row of rows) {
    if (!inOperation(row, today)) continue;
    totals.guaranteed += row.guaranteed;
    totals.sold += row.sold;
    totals.available += row.available;
  }
  return totals;
}

export const alertChoices = (Object.keys(alertLevels) as AlertLevel[]).map((key) => [key, alertLevels[key].label] as const);

// R9: a cell starting with = + - @ (after blanks), a tab or a carriage return is read as a formula by spreadsheets.
const FORMULA = /^(?:\s*[=+\-@]|[\t\r])/;
const csvCell = (value: string | number) => {
  const raw = String(value);
  return `"${(FORMULA.test(raw) ? "'" + raw : raw).replaceAll('"', '""')}"`;
};

/** R9: the visible rows and columns with «;», a UTF-8 BOM and the formula guard. Rows carry no passenger data. */
export function toCsv(rows: readonly OperationRow[], columns: readonly Column[]): string {
  const lines = [columns.map(({ label }) => csvCell(label)).join(";"), ...rows.map((row) => columns.map((column) => csvCell(column.value(row))).join(";"))];
  return "﻿" + lines.join("\r\n");
}

export const CSV_FILE_NAME = "Consolidado de salidas.csv";
