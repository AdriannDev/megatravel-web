"use client";

/** «Exportar CSV» of Salidas y cupos (spec 018 D4): the rows of the current view, built in the browser. */
import { Download } from "lucide-react";
import type { BoardRow } from "../../../lib/content/board";
import { formatMtpe } from "../../../lib/content/mtpe";
import { returnDate } from "../../../lib/content/rules";
import { buttonSecondary } from "../_ui/styles";
import { useToast as toasts } from "../_ui/toast";

const HEADER = ["MTPE", "Programa", "Destino", "Salida", "Regreso", "Precio", "PrecioAnterior", "Cupos", "UltimosCupos", "Promocion", "Retiro", "Estado"];

/** Quotes every text cell and neutralizes leading = + - @ so a spreadsheet never runs it as a formula. */
function cell(value: string | number | null) {
  if (value === null) return "";
  if (typeof value === "number") return String(value);
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function departuresCsv(rows: BoardRow[]) {
  const lines = rows.map((row) => [
    formatMtpe(row.program.mtpeCode), row.program.title, row.program.destination?.name ?? "", row.date,
    returnDate(row.date, row.program.days), row.priceDouble, row.pricePrevious, row.quota, row.lastSeats ? "SI" : "NO",
    row.promotion?.label ?? "", row.retirementDate, row.state,
  ].map(cell).join(","));
  return `\uFEFF${[HEADER.join(","), ...lines].join("\r\n")}`;
}

export function ExportCsv({ rows, view }: { rows: BoardRow[]; view: string }) {
  return <button type="button" className={buttonSecondary} onClick={() => {
    const url = URL.createObjectURL(new Blob([departuresCsv(rows)], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `megatravel-salidas-${view}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toasts().toast(`Exportadas ${rows.length} salidas a CSV`);
  }}>
    <Download className="size-3.5" aria-hidden="true" />
    Exportar CSV
  </button>;
}
