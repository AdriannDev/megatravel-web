import type { DashboardType } from "../../../../lib/operations/stats";

// Formats of the prototype (operaciones-next/lib/operations.ts `formatPct`, `formatMonth`), es-PE (UX6).
const months = new Intl.DateTimeFormat("es-PE", { month: "short", year: "numeric", timeZone: "UTC" });
const fullMonths = new Intl.DateTimeFormat("es-PE", { month: "long", year: "numeric", timeZone: "UTC" });
const percent = new Intl.NumberFormat("es-PE", { style: "percent", maximumFractionDigits: 1 });

export const formatPct = (value: number | null) => value === null ? "—" : percent.format(value);

/** `YYYY-MM` → «Marzo de 2027» (or «Mar 2027» when short). */
export function formatMonth(key: string, short = false) {
  const label = (short ? months : fullMonths).format(Date.parse(`${key.slice(0, 7)}-01`));
  return label[0].toUpperCase() + label.slice(1);
}

/** The `?mes=` of the page when it is one of the listed months; any other value means every month. */
export function pickMonth(value: string | string[] | undefined, keys: readonly string[]) {
  return typeof value === "string" && keys.includes(value) ? value : "";
}
export function dashboardFilters(params: Record<string, string | string[] | undefined>, months: readonly string[]) {
  const { tipo, ver } = params;
  const type: DashboardType = tipo === "bloqueo" || tipo === "tarifa_publicada" ? tipo : "todos";
  const dimension = ver === "categoria" || ver === "asesor" || ver === "zona" || ver === "agencia" ? ver : "aerolinea";
  return { type, dimension, month: pickMonth(params.mes, months) } as const;
}
