import { labelKey } from "./catalogs";
import type { WordElement } from "./document";
import { wordBlock, wordIssue, type WordHotel, type WordIssue, type WordRate } from "./types";

const hotelColumns = {
  country: /^pais$/,
  city: /^(?:ciudad|localidad|destino)$/,
  hotel: /^(?:hotel(?:es?)?(?: previstos?)?(?: o similar(?:es)?)?|nombre|nombre del hotel)$/,
  hotelCategory: /^(?:categoria|categoria hotelera|categoria del hotel)$/,
};

export const usd = /(?:\busd\b|\bus\s*\$|\bd[oó]lares(?: estadounidenses| americanos)?\b)/i;
export const otherCurrency = /\b(?:eur|pen|mxn|cop|brl|clp|ars|euros?|soles|pesos)\b|€|s\/\.?\s*(?=\d)/i;
export const departureColumn = /^(?:fechas?|(?:fechas? (?:de )?)?salidas?(?:\s*(?:[/\p{Pd}−]| y )\s*(?:fechas? (?:de )?)?retorno)?)$/u;
export const pricedHotelColumn = /^hotel(?:es?)? (?:previstos?(?: o similar(?:es)?)?|o similar(?:es)?)$/;
export const fareCategoryColumn = /^(?:hoteles|categoria|regimen|cabina)$/;
export const roomColumns = {
  double: /^doble(?:\s*\/+\s*(?:\/\s*)?triple)?$/,
  triple: /^triple$/,
  single: /^(?:sencilla|simple)$/,
  child: /^(?:ninos?|chd)\b/,
};
const rateColumns = {
  label: /^(?:concepto|descripcion|tipo de habitacion|habitacion|servicio)$/,
  amount: /^(?:importe|monto|tarifa|precio|valor|usd)(?: (?:en )?\(?(?:usd|us\$|dolares|eur|pen|euros|soles)\)?)?$/,
};
const itineraryColumns = {
  day: /^(?:dia|numero de dia)$/,
  title: /^(?:titulo|actividad)$/,
  body: /^(?:texto|descripcion|detalle|itinerario)$/,
};

function headerIndexes<K extends string>(header: string[], columns: Record<K, RegExp>, optional: readonly NoInfer<K>[] = []) {
  const names = header.map(labelKey);
  const keys = Object.keys(columns) as K[];
  const indexes = keys.map((key) => names.flatMap((name, index) => columns[key].test(name) ? [index] : []));
  if (indexes.some((matches, i) => matches.length > 1 || !matches.length && !optional.includes(keys[i]))) return undefined;
  const present = indexes.flat();
  if (!present.length || new Set(present).size !== present.length) return undefined;
  return Object.fromEntries(keys.map((key, i) => [key, indexes[i][0]])) as Record<K, number | undefined>;
}

export function tableSection(table: string[][]) {
  // Skip an optional spanning title row at the top of a Word table.
  for (const header of table.slice(0, 2)) {
    if (headerIndexes(header, hotelColumns, ["country"])) return "hotels";
    if (headerIndexes(header, rateColumns)) return "rates";
    if (headerIndexes(header, itineraryColumns)) return "itinerary";
    const labels = header.map(labelKey);
    if (labels.some((label) => departureColumn.test(label) || fareCategoryColumn.test(label) || pricedHotelColumn.test(label))
      && labels.some((label) => Object.values(roomColumns).some((pattern) => pattern.test(label)))) return "rates";
    if (labels.some((label) => departureColumn.test(label))) return "departures";
  }
  return undefined;
}

export function* tableRows<K extends string>(
  table: Extract<WordElement, string[][]>, columns: Record<K, RegExp>, checkTime: () => void,
  optional: readonly NoInfer<K>[] = [], inherit: readonly NoInfer<K>[] = [],
) {
  let indexes: Record<K, number | undefined> | undefined;
  let labels: Record<K, string> | undefined;
  const read = (row: typeof table[number], useMerged: boolean) => Object.fromEntries(
    (Object.keys(columns) as K[]).map((field) => {
      const column = indexes?.[field] ?? -1;
      const value = useMerged && inherit.includes(field) ? row.merged?.get(column)?.text ?? row[column] : row[column];
      return [field, value?.trim() ?? ""];
    }),
  ) as Record<K, string>;
  for (const row of table) {
    checkTime();
    const found = headerIndexes(row, columns, optional);
    if (found) {
      indexes = found;
      labels = read(row, false);
    } else if (indexes && labels && row.some(Boolean)) {
      yield { fields: read(row, true), labels, cells: row, indexes };
    }
  }
}

export function itineraryTable(table: Extract<WordElement, string[][]>, checkTime: () => void) {
  return tableRows(table, itineraryColumns, checkTime);
}

export function reviewHotelCountries(rows: WordHotel[], issues: WordIssue[]) {
  const missing = [...new Set(rows.filter((row) => !row.country).map((row) => row.city || row.hotel))];
  if (missing.length) issues.push({ ...wordIssue("missing", "country"), detail: missing.join(", ") });
}

export function hotelCandidate(
  elements: WordElement[],
  checkTime: () => void,
  pricedHotels: string[] = [],
  cities: string[] = [],
) {
  const rows: WordHotel[] = [];
  const issues: WordIssue[] = [];
  let row = 0;
  for (const element of elements) {
    if (!Array.isArray(element)) continue;
    for (const { fields, labels, cells } of tableRows(element, hotelColumns, checkTime, ["country"], ["country", "city"])) {
      if (cells.filter(Boolean).length === 1 && !fields.hotel) continue;
      row++;
      const missing = (Object.keys(fields) as (keyof typeof fields)[]).filter((field) => labels[field] && !fields[field]);
      if (missing.length) {
        issues.push(...missing.map((field) => wordIssue("missing", field, row)));
        continue;
      }
      fields.city = fields.city.replace(/\s+/g, " ");
      fields.hotel = fields.hotel.replace(/^\s*\/\s*/, "").replace(/\s+/g, " ");
      fields.hotelCategory = fields.hotelCategory.replace(/\s+/g, " ");
      rows.push(fields);
    }
  }
  const existing = new Set(rows.map(({ hotel }) => labelKey(hotel)));
  for (const hotel of pricedHotels) {
    checkTime();
    if (existing.has(labelKey(hotel))) continue;
    const city = cities.length === 1 && !/\so\s/i.test(cities[0]) ? cities[0] : "";
    rows.push({ city, hotel, country: "", hotelCategory: "" });
    if (!city) issues.push({ ...wordIssue("ambiguous", "city", rows.length), detail: hotel });
    issues.push(wordIssue("missing", "hotelCategory", rows.length));
  }
  reviewHotelCountries(rows, issues);
  return wordBlock(rows, rows.length > 0, issues);
}

export function amount(text: string) {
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
