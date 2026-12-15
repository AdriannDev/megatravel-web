import { labelKey } from "./catalogs";
import type { WordElement } from "./document";
import { wordBlock, wordIssue, type WordHotel, type WordIssue, type WordRate } from "./types";

const hotelColumns = {
  country: /^pais$/,
  city: /^(?:ciudad|localidad)$/,
  hotel: /^(?:hotel|nombre|nombre del hotel)$/,
  hotelCategory: /^(?:categoria|categoria hotelera|categoria del hotel)$/,
};

const usd = /(?:\busd\b|\bus\s*\$|\bd[oó]lares(?: estadounidenses| americanos)?\b)/i;
const otherCurrency = /\b(?:eur|pen|mxn|cop|brl|clp|ars|euros?|soles|pesos)\b|€|s\/\.?\s*(?=\d)/i;
const rateColumns = {
  label: /^(?:concepto|descripcion|tipo de habitacion|habitacion|servicio)$/,
  amount: /^(?:importe|monto|tarifa|precio|valor|usd)(?: (?:en )?\(?(?:usd|us\$|dolares|eur|pen|euros|soles)\)?)?$/,
};
const itineraryColumns = {
  day: /^(?:dia|numero de dia)$/,
  title: /^(?:titulo|actividad)$/,
  body: /^(?:texto|descripcion|detalle|itinerario)$/,
};

function headerIndexes<K extends string>(header: string[], columns: Record<K, RegExp>) {
  const names = header.map(labelKey);
  const keys = Object.keys(columns) as K[];
  const indexes = keys.map((key) => names.flatMap((name, index) => columns[key].test(name) ? [index] : []));
  if (indexes.some((matches) => matches.length !== 1) || new Set(indexes.map(([index]) => index)).size !== keys.length) return undefined;
  return Object.fromEntries(keys.map((key, i) => [key, indexes[i][0]])) as Record<K, number>;
}

export function tableSection(table: string[][]) {
  // Skip an optional spanning title row at the top of a Word table.
  for (const header of table.slice(0, 2)) {
    if (headerIndexes(header, hotelColumns)) return "hotels";
    if (headerIndexes(header, rateColumns)) return "rates";
    if (headerIndexes(header, itineraryColumns)) return "itinerary";
    if (header.some((cell) => /^(?:fecha de salida|fechas de salida)$/.test(labelKey(cell)))) return "departures";
  }
  return undefined;
}

function* tableRows<K extends string>(table: string[][], columns: Record<K, RegExp>, checkTime: () => void) {
  let indexes: Record<K, number> | undefined;
  let labels: Record<K, string> | undefined;
  const read = (row: string[], indexes: Record<K, number>) =>
    Object.fromEntries((Object.keys(columns) as K[]).map((field) => [field, row[indexes[field]]?.trim() ?? ""])) as Record<K, string>;
  for (const row of table) {
    checkTime();
    const found = headerIndexes(row, columns);
    if (found) {
      indexes = found;
      labels = read(row, found);
    } else if (indexes && labels && row.some(Boolean)) {
      yield { fields: read(row, indexes), labels };
    }
  }
}

export function itineraryTable(table: string[][], checkTime: () => void) {
  return tableRows(table, itineraryColumns, checkTime);
}

export function hotelCandidate(
  elements: WordElement[],
  checkTime: () => void,
  resolve?: (data: WordHotel, issues: WordIssue[], row: number) => void,
) {
  const rows: WordHotel[] = [];
  const issues: WordIssue[] = [];
  let row = 0;
  for (const element of elements) {
    if (!Array.isArray(element)) continue;
    for (const { fields } of tableRows(element, hotelColumns, checkTime)) {
      row++;
      const missing = (Object.keys(fields) as (keyof typeof fields)[]).filter((field) => !fields[field]);
      if (missing.length) {
        issues.push(...missing.map((field) => wordIssue("missing", field, row)));
        continue;
      }
      resolve?.(fields, issues, row);
      rows.push(fields);
    }
  }
  return wordBlock(rows, rows.length > 0, issues);
}

function amount(text: string) {
  const raw = text.replace(usd, "").replace(/^\s*\$\s*/, "").trim();
  let normalized = raw;
  if (/^\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?$/.test(raw)) normalized = raw.replaceAll(",", "");
  else if (/^\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?$/.test(raw)) normalized = raw.replaceAll(".", "").replace(",", ".");
  else if (/^\d+,\d{1,2}$/.test(raw)) normalized = raw.replace(",", ".");
  if (!/^\d{1,8}(?:\.\d{1,2})?$/.test(normalized)) return undefined;
  return Number(normalized);
}

export function rateCandidate(elements: WordElement[], checkTime: () => void) {
  const rows: WordRate[] = [];
  const issues: WordIssue[] = [];
  let row = 0;
  let sectionUsd = false;
  let sectionOther = false;
  for (const element of elements) {
    checkTime();
    if (!Array.isArray(element)) {
      if (element.heading) sectionUsd = sectionOther = false;
      sectionUsd ||= usd.test(element.text);
      sectionOther ||= otherCurrency.test(element.text);
      continue;
    }
    for (const { fields, labels } of tableRows(element, rateColumns, checkTime)) {
      row++;
      const context = labels.amount + " " + fields.amount;
      const ownUsd = usd.test(context);
      if (otherCurrency.test(context) || (!ownUsd && (!sectionUsd || sectionOther))) {
        issues.push(wordIssue("currency", "amount", row));
        continue;
      }
      const value = amount(fields.amount);
      if (value === undefined || !fields.label) {
        issues.push(wordIssue(value === undefined ? "invalid" : "missing", value === undefined ? "amount" : "label", row));
        continue;
      }
      rows.push({ label: fields.label, amount: value });
    }
  }
  return wordBlock(rows, rows.length > 0, issues);
}
