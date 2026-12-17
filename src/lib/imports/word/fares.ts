import { formatShortDate } from "../../content/format";
import { addDays } from "../../content/time";
import { formatTitle } from "../../content/title-case";
import { labelKey } from "./catalogs";
import type { WordElement } from "./document";
import { amount, departureColumn, otherCurrency, rateCandidate, tableRows, tableSection, usd } from "./tables";
import { wordBlock, wordIssue, type WordIssue, type WordPreview, type WordRate } from "./types";

const columns = {
  departure: departureColumn,
  returning: /^(?:fecha (?:de )?)?retorno$/,
  double: /^doble(?:\s*\/\s*triple)?$/,
  triple: /^triple$/,
  single: /^sencilla$/,
  child: /^ninos?\b/,
};
const roomNames = { double: "Doble", triple: "Triple", single: "Sencilla", child: "Niño" };
type Room = keyof typeof roomNames;
type RoomAmounts = Partial<Record<Room, number>>;
const rooms = Object.keys(roomNames) as Room[];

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
  if (!labels.triple && /\btriple\b/i.test(labels.double)) cents.triple = cents.double;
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
  const tableDates = new Set<string>();
  const issues: WordIssue[] = [];
  const base: RoomAmounts = {};
  let child = roomNames.child;
  let previousRow: { date: string; cents: number } | undefined;
  let yearAdvanced = false;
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
    const inUsd = element.slice(0, 2).some((cells) => cells.length === 1 && usd.test(cells[0]));
    for (const { fields, labels, cells } of tableRows(element, columns, checkTime, ["returning", ...rooms])) {
      if (!rooms.some((room) => labels[room])) continue;
      row++;
      if (cells.length === 1) {
        notes.push(...tariffNotes(cells[0]));
        previousRow = undefined;
        continue;
      }
      const cents = prices(fields, labels, inUsd);
      if (/^suplemento\b/.test(labelKey(fields.departure))) {
        const groups = new Map<number, Set<Room>>();
        for (const room of rooms) {
          const value = cents[room];
          if (value !== undefined) groupSupplement(groups, value, room);
        }
        explicit.push(...supplementRows(groups, formatTitle(fields.departure) + " · "));
        previousRow = undefined;
        continue;
      }
      const [start, end] = dateValues(fields.departure);
      const returning = labels.returning ? dateValues(fields.returning)[0] : end;
      const returnText = fields.returning || (/\bretorno\b/i.test(labels.departure) ? fields.departure : "");
      sawDate ||= !!start;
      if (!start || !dateInYear(start, 2000)) {
        issues.push({ ...wordIssue("invalid", "date", row), detail: fields.departure });
        previousRow = undefined;
        continue;
      }
      tableDates.add(start);
      rows.push(cents);
      for (const room of rooms) {
        const value = cents[room];
        if (value !== undefined) base[room] = Math.min(base[room] ?? value, value);
      }
      const ages = /(\d+(?:[.,]\d+)?)\s*(?:a|[/\p{Pd}−])\s*(\d+(?:[.,]\d+)?)/u.exec(labels.child);
      if (ages) child = "Niño (" + ages[1].replace(",", ".") + " - " + ages[2].replace(",", ".") + " años)";
      if (cents.double === undefined) {
        issues.push(wordIssue(fields.double ? "invalid" : "missing", "priceDouble", row));
        previousRow = undefined;
        continue;
      }
      if (previousRow?.date === start && previousRow.cents === cents.double) {
        issues.push(wordIssue("departure_duplicate", "date", row));
        continue;
      }
      const previous = departures.at(-1)?.date;
      const date = nextDate(start, previous ?? today, !previous);
      if (!date) {
        issues.push({ ...wordIssue("invalid", "date", row), detail: fields.departure });
        continue;
      }
      const returnYear = Number(date.slice(0, 4)) + (returning && returning < start ? 1 : 0);
      const actual = returning ? dateInYear(returning, returnYear) : undefined;
      if (returnText && !actual) {
        issues.push({ ...wordIssue("invalid", "returnDate", row), detail: returnText });
        previousRow = undefined;
        continue;
      }
      previousRow = { date: start, cents: cents.double };
      if (previous && date.slice(0, 4) !== previous.slice(0, 4) && !yearAdvanced) {
        issues.push({ ...wordIssue("departure_year", "date", row), detail: date });
        yearAdvanced = true;
      }
      departures.push({ date, priceDouble: cents.double / 100 });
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
  }
  notes.push(...tariffNotes(noteParagraphs.join("\n")));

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
    rates: rates.length ? wordBlock(rates, true, []) : rateCandidate(elements, checkTime),
    supplements: wordBlock(supplements, supplements.length > 0, []),
    notes: wordBlock(notes, notes.length > 0, []),
    departures: wordBlock(departures, departures.length > 0, issues),
    sawDate: sawDate || listed.length > 0,
  };
}
