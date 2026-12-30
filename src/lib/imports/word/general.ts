import { formatTitle } from "../../content/title-case";
import { labelKey } from "./catalogs";
import type { WordElement } from "./document";
import { wordHeadingKey } from "./sections";
import { wordBlock, wordIssue, type WordGeneral, type WordGeneralBlock, type WordIssue, type WordListRow } from "./types";

const fields = {
  title: /^(?:titulo|titulo del programa|programa|nombre del programa|paquete)$/,
  mtpeCode: /^(?:mtpe|codigo mtpe|codigo de mtpe)$/,
  days: /^(?:dias|numero de dias)$/,
  nights: /^(?:noches|numero de noches)$/,
  duration: /^duracion$/,
  destination: /^(?:destino|destino principal)$/,
  recorrido: /^(?:recorrido|recorrido terrestre)$/,
  cities: /^(?:ciudades|ciudad|ciudades visitadas)$/,
  countries: /^(?:paises|pais|paises visitados)$/,
  airlines: /^aerolineas?$/,
  flightLabel: /^(?:vuelos?|etiqueta de vuelo|numero de vuelo)$/,
  airRoute: /^(?:ruta aerea|ruta de vuelo)$/,
};
type Field = keyof typeof fields;

function fieldFor(label: string) {
  const normalized = wordHeadingKey(label).replace(/\s*\($/, "");
  return (Object.keys(fields) as Field[]).find((key) => fields[key].test(normalized));
}
const maxInteger = 2_147_483_647;
const durationLine = /^\d+\s*d[ií]as?(?:\s*(?:\/|&|y)\s*\d+\s*noches?)?\.?$/i;

function durationValues(key: "days" | "nights", raw: string, fullDuration: boolean) {
  const unit = key === "days" ? "d[ií]as?" : "noches?";
  const expression = fullDuration ? "\\b(\\d+)\\s*" + unit + "\\b" : "^(\\d+)(?:\\s*" + unit + ")?$";
  return [...raw.matchAll(new RegExp(expression, "gi"))].map((match) => Number(match[1]));
}

function labeledNames(value: string, stripPeriod: boolean, splitCities = false) {
  const names = new Map<string, string>();
  const items = value.split(/[,;/\n•|]+|\s*[–—]\s*|\s+-\s*|\s*-\s+/);
  const cities = splitCities && items.length > 1 ? items.flatMap((item) => {
    const dash = item.indexOf("-");
    if (dash < 0) return [item];
    const first = item.slice(0, dash).trim();
    const second = item.slice(dash + 1).trim();
    return /\s/.test(first) || /\s/.test(second) ? [first, second] : [item];
  }) : items;
  for (const item of cities) {
    const trimmed = item.trim();
    const name = stripPeriod ? trimmed.replace(/\.$/, "") : trimmed;
    if (name) names.set(labelKey(name), name);
  }
  return [...names.values()];
}

function includedFlight(includes: WordListRow<"incluye">[], checkTime: () => void) {
  let route: string[] = [];
  const airlines = new Map<string, string>();
  for (const { body } of includes) {
    checkTime();
    const ticket = /^(?:boletos?|tiquetes?|tickets?)\s+a[eé]reos?\s+(?:en la ruta\s+)?(.+)$/i.exec(body)?.[1];
    if (!ticket || /(?:^|\bvuelo\s+|\(\s*)(?:intern[oa]s?|dom[eé]stic[oa]s?)\b/i.test(ticket)) continue;
    const [path] = ticket.split(/[,;]|(?:\s|[-–—])+(?:v[ií]a|en clase|con)\s+/i, 1);
    const legs = path.split(/\/{2,}/).map((part) =>
      part.split(/\s*[/–—]+\s*|\s+-\s*|\s*-\s+/).map((city) => city.trim().replace(/\.$/, "")));
    if (legs.some((leg) => leg.length < 2 || leg.some((city) => !city))) continue;

    const cities = legs.flat().filter((city, i, all) => i === 0 || labelKey(all[i - 1]) !== labelKey(city));
    if (cities.length < 2) continue;
    const start = labelKey(cities[0]);
    const connection = route.findLastIndex((city) => labelKey(city) === start);
    if (!route.length) route = cities;
    else if (connection === route.length - 1) route = route.concat(cities.slice(1));
    else if (connection >= 0 && labelKey(cities.at(-1) ?? "") === start) {
      const afterConnection = connection + 1;
      route = route.slice(0, afterConnection).concat(cities.slice(1), route.slice(afterConnection));
    }
    else continue;

    const carrier = /\b(?:v[ií]a|con)\s+(.+?)(?=[,.;(]|\s+(?:en clase|o code\s*share)\b|$)/i.exec(ticket)?.[1];
    const airline = carrier?.split(/\s+con\s+/i).at(-1);
    for (const entry of airline?.split(/\s+o\s+/i) ?? []) {
      const name = entry.trim();
      if (name) airlines.set(labelKey(name), name);
    }
  }
  const cities = route.map(formatTitle);
  return { origin: cities[0], route: cities.join(" - "), airlines: [...airlines.values()].join(", ") };
}

export function generalCandidate(
  elements: WordElement[],
  includes: WordListRow<"incluye">[],
  checkTime: () => void,
) {
  const values = new Map<Field, Set<string>>();
  const issues: WordIssue[] = [];
  const data: WordGeneral = {};
  let pending: Field | undefined;
  let nextIsTitle = false;
  let unlabelledTitle: string | undefined;
  let titleBeforeCode: string | undefined;
  const add = (field: Field, value: string) => {
    const entries = values.get(field) ?? new Set<string>();
    if (value.trim()) entries.add(value.trim());
    values.set(field, entries);
  };
  const line = (text: string, paragraph = false) => {
    const labelLine = text.replace(/^\s*i\s+/i, "");
    const match = /^([^:\t]+)[:\t]\s*([\s\S]*)$/.exec(labelLine)
      ?? /^((?:c[oó]digo(?: de)?\s+)?mtpe)\s*[-–—#]?\s*(\d+)$/i.exec(labelLine);
    const field = fieldFor(match?.[1] ?? text);
    const duration = paragraph && durationLine.test(text);
    if (paragraph && nextIsTitle && !field && !duration) unlabelledTitle ??= titleBeforeCode ?? text;
    if (paragraph && !field && !duration && !pending && values.size === 0) titleBeforeCode ??= text;
    nextIsTitle = paragraph && ((field === "mtpeCode" && !!match?.[2]) || (!field && pending === "mtpeCode"));
    if (field) {
      if (field === "mtpeCode" && titleBeforeCode) unlabelledTitle ??= titleBeforeCode;
      const value = match?.[2] ?? "";
      add(field, value);
      pending = value ? undefined : field;
    } else if (duration) {
      add("duration", text);
      pending = undefined;
    } else if (pending) {
      add(pending, text);
      pending = undefined;
    }
  };

  for (const element of elements) {
    checkTime();
    if (!Array.isArray(element)) line(element.text, true);
    else for (const row of element) {
      checkTime();
      for (let i = 0; i < row.length; i++) {
        const key = fieldFor(row[i]);
        if (key && i + 1 < row.length) add(key, row[++i]);
        else line(row[i]);
      }
    }
  }
  if (unlabelledTitle && !values.get("title")?.size) add("title", unlabelledTitle);

  const flight = includedFlight(includes, checkTime);
  if (flight.origin && !values.get("flightLabel")?.size) {
    add("flightLabel", "Vuelo incluido");
    if (!values.get("airRoute")?.size) add("airRoute", flight.route);
    if (flight.airlines && !values.get("airlines")?.size) add("airlines", flight.airlines);
    data.origin = flight.origin;
  }

  for (const field of ["mtpeCode", "days", "nights"] as const) {
    const own = [...(values.get(field) ?? [])];
    const duration = field === "mtpeCode" ? [] : [...(values.get("duration") ?? [])];
    const integers = new Set([
      ...own.flatMap((raw) => {
        if (field === "mtpeCode") return /^#?\s*\d+$/.test(raw) ? [Number(raw.replace(/^#\s*/, ""))] : [NaN];
        const matches = durationValues(field, raw, false);
        return matches.length ? matches : [NaN];
      }),
      ...duration.flatMap((raw) => durationValues(field as "days" | "nights", raw, true)),
    ]);
    if (integers.size > 1) issues.push(wordIssue("ambiguous", field));
    else {
      const [value] = integers;
      if (value === undefined) issues.push(wordIssue(own.length || duration.length ? "invalid" : "missing", field));
      else if (!Number.isInteger(value) || value < (field === "nights" ? 0 : 1) || value > maxInteger) {
        issues.push(wordIssue("invalid", field));
      } else data[field] = value;
    }
  }

  for (const field of ["title", "destination", "cities", "recorrido", "countries", "airlines", "airRoute"] as const) {
    const found = [...(values.get(field) ?? [])];
    const unique = new Map(found.map((value) => [labelKey(value), value]));
    if (unique.size > 1) {
      issues.push(wordIssue("ambiguous", field));
      continue;
    }
    const [value] = unique.values();
    if (!value) {
      if (field !== "destination" && field !== "airRoute" && (field !== "recorrido" || !data.cities)) {
        issues.push(wordIssue("missing", field));
      }
      continue;
    }
    if (field === "cities" || field === "countries" || field === "airlines") {
      const cleanValue = field === "cities" ? value.replace(/(?:^|[,;\n])\s*(?:crucero|barco|buque|nav[ií]o|en navegaci[oó]n)\b[^,;\n:]*:?/gi, (entry) => {
        issues.push({ ...wordIssue("ambiguous", field), detail: entry.replace(/^[,;\n]\s*/, "").trim() });
        return ", ";
      }) : value;
      const names = labeledNames(cleanValue, field !== "airlines", field === "cities");
      if (names.length) data[field] = names;
      else issues.push(wordIssue("invalid", field));
    } else data[field] = value;
  }

  const flightValues = [...(values.get("flightLabel") ?? [])];
  const flightLabels = new Set(flightValues.map((value) => {
    const key = labelKey(value);
    if (key === "vuelo incluido" || key === "incluye vuelo") return "Vuelo incluido";
    if (key === "vuelo no incluido" || key === "no incluye vuelo") return "Vuelo no incluido";
    return undefined;
  }));
  const [flightLabel] = flightLabels;
  const flightSource = flightValues.length ? flightValues.join("\n") : undefined;
  if (flightLabels.size === 1 && flightLabel) data.flightLabel = flightLabel;
  else if (flightSource) issues.push(wordIssue("flight_label_review", "flightLabel"));
  else issues.push(wordIssue("missing", "flightLabel"));

  const { title, cities } = data;
  if (data.title !== undefined) data.title = formatTitle(data.title);
  if (data.cities !== undefined) data.cities = data.cities.map(formatTitle);
  const block: WordGeneralBlock = wordBlock(data, Object.keys(data).some((key) => key !== "origin") || flightSource !== undefined, issues);
  if (title !== undefined || cities !== undefined || flightSource !== undefined) {
    block.source = { title, cities, ...(flightSource === undefined ? {} : { flightLabel: flightSource }) };
  }
  return block;
}
