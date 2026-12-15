import { formatTitle } from "../../content/title-case";
import { labelKey } from "./catalogs";
import type { WordElement } from "./document";
import { wordBlock, wordIssue, type WordGeneral, type WordGeneralBlock, type WordIssue } from "./types";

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
  const normalized = labelKey(label);
  return (Object.keys(fields) as Field[]).find((key) => fields[key].test(normalized));
}
const maxInteger = 2_147_483_647;

function durationValues(key: "days" | "nights", raw: string, fullDuration: boolean) {
  const unit = key === "days" ? "d[ií]as?" : "noches?";
  const expression = fullDuration ? "\\b(\\d+)\\s*" + unit + "\\b" : "^(\\d+)(?:\\s*" + unit + ")?$";
  return [...raw.matchAll(new RegExp(expression, "gi"))].map((match) => Number(match[1]));
}

function labeledNames(value: string) {
  const names = new Map<string, string>();
  for (const item of value.split(/[,;/\n•|]+|\s+[-–—]\s+/)) {
    const name = item.trim();
    if (name) names.set(labelKey(name), name);
  }
  return [...names.values()];
}

export function generalCandidate(
  elements: WordElement[],
  checkTime: () => void,
  resolve?: (data: WordGeneral, issues: WordIssue[]) => void,
) {
  const values = new Map<Field, Set<string>>();
  const issues: WordIssue[] = [];
  const data: WordGeneral = {};
  let pending: Field | undefined;
  const add = (field: Field, value: string) => {
    const entries = values.get(field) ?? new Set<string>();
    if (value.trim()) entries.add(value.trim());
    values.set(field, entries);
  };
  const line = (text: string) => {
    const match = /^([^:\t]+)[:\t]\s*([\s\S]*)$/.exec(text) ?? /^((?:c[oó]digo(?: de)?\s+)?mtpe)\s*#?\s*(\d+)$/i.exec(text);
    const field = fieldFor(match?.[1] ?? text);
    if (field) {
      const value = match?.[2] ?? "";
      add(field, value);
      pending = value ? undefined : field;
    } else if (pending) {
      add(pending, text);
      pending = undefined;
    }
  };

  for (const element of elements) {
    checkTime();
    if (!Array.isArray(element)) line(element.text);
    else for (const row of element) {
      checkTime();
      for (let i = 0; i < row.length; i++) {
        const key = fieldFor(row[i]);
        if (key && i + 1 < row.length) add(key, row[++i]);
        else line(row[i]);
      }
    }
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

  for (const field of ["title", "destination", "recorrido", "cities", "countries", "airlines", "airRoute"] as const) {
    const found = [...(values.get(field) ?? [])];
    const unique = new Map(found.map((value) => [labelKey(value), value]));
    if (unique.size > 1) {
      issues.push(wordIssue("ambiguous", field));
      continue;
    }
    const [value] = unique.values();
    if (!value) {
      if (field !== "destination" && field !== "airRoute") issues.push(wordIssue("missing", field));
      continue;
    }
    if (field === "cities" || field === "countries" || field === "airlines") {
      const names = labeledNames(value);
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
  resolve?.(data, issues);
  if (data.title !== undefined) data.title = formatTitle(data.title);
  if (data.cities !== undefined) data.cities = data.cities.map(formatTitle);
  const block: WordGeneralBlock = wordBlock(data, Object.keys(data).length > 0 || flightSource !== undefined, issues);
  if (title !== undefined || cities !== undefined || flightSource !== undefined) {
    block.source = { title, cities, ...(flightSource === undefined ? {} : { flightLabel: flightSource }) };
  }
  return block;
}
