import { formatShortDate } from "../../content/format";
import { addDays } from "../../content/time";
import { formatTitle } from "../../content/title-case";
import { labelKey } from "./catalogs";
import type { WordElement } from "./document";
import { amount, departureColumn, fareCategoryColumn, otherCurrency, pricedHotelColumn, rateCandidate, roomColumns, tableRows, tableSection, usd } from "./tables";
import { wordBlock, wordIssue, type WordIssue, type WordPreview, type WordRate } from "./types";

const columns = {
  departure: departureColumn,
  returning: /^(?:fechas? (?:de )?)?retorno$/,
  category: fareCategoryColumn,
  hotel: pricedHotelColumn,
  ...roomColumns,
};
const roomNames = { double: "Doble", triple: "Triple", single: "Sencilla", child: "Niño" };
type Room = keyof typeof roomNames;
type RoomAmounts = Partial<Record<Room, number>>;
const rooms = Object.keys(roomNames) as Room[];
type DatedFare = { start: string; returning?: string; returnText: string; source: string; row: number; amount: number };

const months = "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split(" ");
const monthWords = [...months, "setiembre"].join("|");
const dates = new RegExp(
  "\\b(?:\\d{4}-(\\d{2})-(\\d{2})|(\\d{1,2})[./](\\d{1,2})|"
  + "(\\d{1,2})\\s+(?:de\\s+)?(" + monthWords + "))\\b", "g",
);
const monthLists = new RegExp("\\b(" + monthWords + ")\\s*:?\\s*(\\d{1,2}\\b(?:\\s*(?:,|;|/|\\by\\b|[-–—])\\s*\\d{1,2}\\b)*)", "g");
const twoDigits = (part: number) => String(part).padStart(2, "0");
const monthNumber = (name: string) => months.indexOf(name === "setiembre" ? "septiembre" : name) + 1;
const monthDay = (month: number, day: number) => twoDigits(month) + "-" + twoDigits(day);

function dateValues(text: string) {
  return Array.from(labelKey(text).matchAll(dates), ([, isoMonth, isoDay, numericDay, numericMonth, day, month]) =>
    monthDay(Number(isoMonth ?? numericMonth ?? monthNumber(month)), Number(isoDay ?? numericDay ?? day)));
}

function dateInYear(value: string, year: number) {
  const result = String(year).padStart(4, "0") + "-" + value;
  const day = new Date(result + "T00:00:00Z");
  return Number.isFinite(day.getTime()) && day.toISOString().slice(0, 10) === result ? result : undefined;
}

function nextDate(value: string, after: string, inclusive: boolean) {
  let year = Number(after.slice(0, 4));
  for (; year <= 9999; year++) {
    const date = dateInYear(value, year);
    if (date && (date > after || inclusive && date === after)) return date;
  }
  return undefined;
}

function listedDates(elements: WordElement[], checkTime: () => void) {
  const result = new Set<string>();
  for (const element of elements) {
    const values = Array.isArray(element) ? element.flat() : [element.text];
    for (const text of values) {
      checkTime();
      const key = labelKey(text);
      for (const value of dateValues(text)) result.add(value);
      // Remove day-first dates before looking for headings followed by lists of days.
      for (const [, month, days] of key.replace(dates, " ").matchAll(monthLists)) {
        for (const day of days.match(/\d+/g) ?? []) result.add(monthDay(monthNumber(month), Number(day)));
      }
    }
  }
  return [...result].filter((value) => dateInYear(value, 2000));
}

function prices(fields: Record<keyof typeof columns, string>, labels: typeof fields, inUsd: boolean) {
  const cents: RoomAmounts = {};
  for (const room of rooms) {
    const value = fields[room];
    const context = labels[room] + " " + value;
    if (!value || otherCurrency.test(context) || !inUsd && !usd.test(context)) continue;
    const parsed = amount(value);
    if (parsed !== undefined) cents[room] = Math.round(parsed * 100);
  }
  if (!labels.triple && cents.double !== undefined && /\btriple\b/i.test(labels.double)) cents.triple = cents.double;
  return cents;
}

function groupSupplement(groups: Map<number, Set<Room>>, cents: number, room: Room) {
  const group = groups.get(cents) ?? new Set<Room>();
  group.add(room);
  groups.set(cents, group);
}

function supplementRows(groups: Map<number, Set<Room>>, title = "") {
  return [...groups].sort(([a], [b]) => a - b).map(([cents, group]) => ({
    label: title + "Hab. " + rooms.filter((room) => group.has(room)).map((room) => roomNames[room]).join("/"),
    amount: cents / 100,
  }));
}

function tariffNotes(cell: string) {
  const notes: string[] = [];
  let label = "";
  for (const line of cell.split("\n").map((text) => text.trim().replace(/\s+/g, " ")).filter(Boolean)) {
    if (label) {
      notes.push(label + " " + line);
      label = "";
    } else if (line.length <= 80 && line.endsWith(":")) {
      label = line === line.toUpperCase()
        ? (line[0] + line.slice(1).toLowerCase()).replace(/\b(?:dbl|twin|mat|tpl)\b/gi, (word) => word.toUpperCase())
        : line;
    } else notes.push(line);
  }
  return notes.map((body) => ({ kind: "tarifa" as const, body }));
}

function displayDates(values: string[]) {
  return values.map((value) => value.slice(3) + "/" + value.slice(0, 2)).join(", ");
}

export function fareCandidates(
  elements: WordElement[], departureList: WordElement[], today: string, days: number | undefined, checkTime: () => void,
) {
  const departures: WordPreview["blocks"]["departures"]["data"] = [];
  const notes: WordPreview["blocks"]["notes"]["data"] = [];
  const explicit: WordRate[] = [];
  const rows: RoomAmounts[] = [];
  const dated: DatedFare[] = [];
  const hotelDates = new Map<string, DatedFare>();
  const hotels = new Map<string, { hotel: string; cents: number }>();
  const tableDates = new Set<string>();
  const issues: WordIssue[] = [];
  const base: RoomAmounts = {};
  let child = roomNames.child;
  let returnMismatch = false;
  let sawDate = false;
  let row = 0;
  let afterRatesTable = false;
  let noteParagraphs: string[] = [];

  for (const element of elements) {
    checkTime();
    if (!Array.isArray(element)) {
      if (element.heading) afterRatesTable = false;
      if (afterRatesTable) {
        const key = labelKey(element.text);
        const withoutDates = key.replace(dates, " ").replace(monthLists, " ");
        if (key === withoutDates || /[^\s,;/–—-]/.test(withoutDates)) noteParagraphs.push(element.text);
      }
      continue;
    }
    notes.push(...tariffNotes(noteParagraphs.join("\n")));
    noteParagraphs = [];
    afterRatesTable = tableSection(element) === "rates";
    if (!afterRatesTable) continue;
    const inUsd = element.slice(0, 2).some((cells) => cells.filter(Boolean).length === 1 && cells.some((cell) => usd.test(cell)));
    for (const { fields, labels, cells, indexes } of tableRows(element, columns, checkTime, Object.keys(columns) as (keyof typeof columns)[])) {
      if (!rooms.some((room) => labels[room]) || !(labels.departure || labels.category || labels.hotel)) continue;
      row++;
      const cents = prices(fields, labels, inUsd);
      const description = cells.find(Boolean) ?? "";
      if (/^suplemento\b/.test(labelKey(description)) && Object.keys(cents).length) {
        const groups = new Map<number, Set<Room>>();
        for (const room of rooms) {
          const value = cents[room];
          if (value !== undefined) groupSupplement(groups, value, room);
        }
        explicit.push(...supplementRows(groups, formatTitle(description) + " · "));
        continue;
      }
      if (!Object.keys(cents).length && cells.filter(Boolean).length === 1 && /^[*•\s]*\p{L}/u.test(cells[0])) {
        notes.push(...tariffNotes(description));
        continue;
      }
      if (labels.hotel && /\bcotice\b/i.test(fields.hotel || description)) continue;
      const starts = dateValues(fields.departure);
      const start = starts[0];
      sawDate ||= !!start;
      const mergedDeparture = !fields.departure && cells.merged?.has(indexes.departure ?? -1);
      if (labels.departure && !mergedDeparture && (!start || !dateInYear(start, 2000))) {
        issues.push({ ...wordIssue("invalid", "date", row), detail: fields.departure });
        continue;
      }
      if (labels.hotel && fields.hotel && cents.double !== undefined) {
        const hotel = fields.hotel.replace(/\s+/g, " ").replace(/\s*\/\s*/g, " / ");
        const key = labelKey(hotel);
        const previous = hotels.get(key);
        if (!previous || cents.double < previous.cents) hotels.set(key, { hotel: previous?.hotel ?? hotel, cents: cents.double });
      } else if (!labels.hotel) {
        rows.push(cents);
        for (const room of rooms) {
          const value = cents[room];
          if (value !== undefined) base[room] = Math.min(base[room] ?? value, value);
        }
      }
      const ages = /(\d+(?:[.,]\d+)?)\s*(?:a|[/\p{Pd}−])\s*(\d+(?:[.,]\d+)?)/u.exec(labels.child);
      if (ages) child = "Niño (" + ages[1].replace(",", ".") + " - " + ages[2].replace(",", ".") + " años)";
      const hasReturn = labels.returning || /\bretorno\b/i.test(labels.departure);
      const pairedDates = !labels.returning && (hasReturn || starts.length > 2);
      const stride = pairedDates ? 2 : Math.max(starts.length, 1);
      for (let i = 0; i < starts.length; i += stride) {
        const date = starts[i];
        tableDates.add(date);
        if (cents.double === undefined) {
          issues.push(wordIssue(/^(?:or|[-–—])?$/i.test(fields.double) ? "missing" : "invalid", "priceDouble", row));
          break;
        }
        const returning = labels.returning ? dateValues(fields.returning)[0] : starts[i + 1];
        const returnText = fields.returning || (hasReturn ? fields.departure : "");
        const entry = { start: date, returning, returnText, source: fields.departure, row, amount: cents.double };
        if (labels.hotel) {
          const key = date + " " + (returning ?? "");
          const previous = hotelDates.get(key);
          if (!previous) {
            hotelDates.set(key, entry);
            dated.push(entry);
          } else previous.amount = Math.min(previous.amount, entry.amount);
        } else {
          dated.push(entry);
        }
      }
    }
  }
  notes.push(...tariffNotes(noteParagraphs.join("\n")));

  for (const { start, returning, returnText, source, row, amount } of dated) {
    checkTime();
    const previous = departures.at(-1)?.date;
    const date = dateInYear(start, 2000) ? nextDate(start, previous ?? today, !previous) : undefined;
    if (!date) {
      issues.push({ ...wordIssue("invalid", "date", row), detail: source });
      continue;
    }
    const returnYear = Number(date.slice(0, 4)) + (returning && returning < start ? 1 : 0);
    const actual = returning ? dateInYear(returning, returnYear) : undefined;
    if (returnText && !actual) {
      issues.push({ ...wordIssue("invalid", "returnDate", row), detail: returnText });
      continue;
    }
    if (previous && date.slice(0, 4) !== previous.slice(0, 4)) {
      issues.push({ ...wordIssue("departure_year", "date", row), detail: date });
    }
    departures.push({ date, priceDouble: amount / 100 });
    if (actual && days && days <= 3_652_059 && !returnMismatch) {
      const expected = addDays(date, days - 1);
      if (expected !== actual) {
        issues.push({
          ...wordIssue("departure_return", "date", row),
          detail: `el Word indica el regreso el ${formatShortDate(actual)} y con los días de la cabecera sería el ${formatShortDate(expected)}.`,
        });
        returnMismatch = true;
      }
    }
  }

  const listed = listedDates(departureList, checkTime);
  if (listed.length && tableDates.size) {
    const list = new Set(listed);
    const onlyListed = listed.filter((date) => !tableDates.has(date));
    const onlyTable = [...tableDates].filter((date) => !list.has(date));
    const detail = [onlyListed.length ? "Solo en Salidas: " + displayDates(onlyListed) : "",
      onlyTable.length ? "Solo en la tabla: " + displayDates(onlyTable) : ""].filter(Boolean).join(". ");
    if (detail) issues.push({ ...wordIssue("departure_mismatch", "date"), detail });
  }

  const rates = rooms.flatMap((room) => {
    const value = base[room];
    return value === undefined ? [] : [{ label: room === "child" ? child : roomNames[room], amount: value / 100 }];
  });
  for (const { hotel, cents } of hotels.values()) rates.push({ label: "Doble · " + hotel, amount: cents / 100 });
  const differences = new Map<number, Set<Room>>();
  for (const amounts of rows) {
    checkTime();
    for (const room of rooms) {
      const value = amounts[room];
      const minimum = base[room];
      if (value !== undefined && minimum !== undefined && value > minimum) groupSupplement(differences, value - minimum, room);
    }
  }
  const supplements = supplementRows(differences);
  if (supplements.length) notes.push({ kind: "suplemento", body: "Los suplementos se suman a la tarifa base en algunas fechas de salida." });
  supplements.push(...explicit);
  return {
    hotelNames: [...hotels.values()].map(({ hotel }) => hotel),
    rates: rates.length ? wordBlock(rates, true, []) : rateCandidate(elements, checkTime),
    supplements: wordBlock(supplements, supplements.length > 0, []),
    notes: wordBlock(notes, notes.length > 0, []),
    departures: wordBlock(departures, departures.length > 0, issues),
    sawDate: sawDate || listed.length > 0,
  };
}
