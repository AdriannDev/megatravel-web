"use client";

/** «Exportar CSV» of Salidas y cupos (spec 018 D4): the rows of the current view, built in the browser. */
import type { BoardRow } from "../../../lib/content/board";
import { formatMtpe } from "../../../lib/content/mtpe";
import { returnDate } from "../../../lib/content/rules";
import { encodeCsv } from "../../../lib/imports/csv";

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

export function editableCsv(rows: BoardRow[]) {
  return encodeCsv("departures", rows.map((row) => ({
    salida_id: row.id, version: row.version, mtpe: row.program.mtpeCode, fecha_salida: row.date,
    precio_doble: row.priceDouble, precio_anterior: row.pricePrevious, cupo_inicial: "",
    mostrar_cupo: row.quotaVisible, dias_antes_retiro: row.retirementLeadDays, condicion_precio: row.priceCondition,
  })));
}

export function downloadCsv(filename: string, csv: string) {
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
