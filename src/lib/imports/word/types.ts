import type { ProgramJson } from "../../content/export";

type WordConfidence = "Alta" | "Revisar" | "No detectado";

const issueMessages = {
  missing: "Completa el dato que falta en el editor.",
  invalid: "Revisa el formato o el rango del dato en el editor.",
  ambiguous: "Hay varios valores posibles. Elige el correcto en el editor.",
  catalog_missing: "No se encontró una coincidencia en el catálogo.",
  catalog_ambiguous: "Hay varias coincidencias en el catálogo. Elige la correcta en el editor.",
  flight_label_review: "Revisa el texto de vuelo y elige la etiqueta en el editor.",
  duration_mismatch: "Los días de la cabecera difieren de los días del itinerario.",
  day_corrected: "Se ajustó un día repetido siguiendo la numeración del itinerario. Confirma el orden en el editor.",
  currency: "Comprueba que el importe esté expresado en USD.",
  tour_price_review: "Revisa el precio de la excursión en el editor.",
  not_detected: "No se encontró contenido aplicable para este bloque.",
  forbidden: "Tu rol no permite proponer este bloque.",
  departure_dates: "Se detectaron fechas de salida. Usa la plantilla CSV de salidas con el cupo inicial obligatorio.",
  departure_year: "A partir de esta salida se ha avanzado al año siguiente de la tabla.",
  departure_mismatch: "La lista de salidas difiere de la tabla de tarifas. Se usó la tabla.",
  departure_return: "La fecha de retorno del documento difiere de la que se calcula con los días de la cabecera.",
};

export type WordIssue = {
  code: keyof typeof issueMessages;
  field?: string;
  row?: number;
  message: string;
  detail?: string;
};

export function wordIssue(code: WordIssue["code"], field?: string, row?: number): WordIssue {
  return { code, message: issueMessages[code], ...(field ? { field } : {}), ...(row === undefined ? {} : { row }) };
}

export type WordBlock<T> = { data: T; confidence: WordConfidence; issues: WordIssue[] };
export type WordGeneral = {
  mtpeCode?: number;
  title?: string;
  days?: number;
  nights?: number;
  destination?: string;
  recorrido?: string;
  cities?: string[];
  countries?: string[];
  airlines?: string[];
  flightLabel?: NonNullable<ProgramJson["flightLabel"]>;
  airRoute?: string;
  origin?: string;
  countryIds?: string[];
  airlineIds?: string[];
};
export type WordGeneralBlock = WordBlock<WordGeneral> & { source?: Pick<WordGeneral, "title" | "cities"> & { flightLabel?: string } };
export type WordItineraryDay = { day: number; title: string; body: string };
export type WordListRow<K extends "incluye" | "no_incluye"> = { kind: K; body: string };
export type WordHotel = {
  country: string;
  city: string;
  hotel: string;
  hotelCategory: string;
  countryId?: string;
  hotelCategoryId?: string;
};
export type WordRate = { label: string; amount: number };

type WordBlocks = {
  general: WordGeneralBlock;
  includes: WordBlock<WordListRow<"incluye">[]>;
  excludes: WordBlock<WordListRow<"no_incluye">[]>;
  itinerary: WordBlock<WordItineraryDay[]>;
  hotels: WordBlock<WordHotel[]>;
  rates: WordBlock<WordRate[]>;
  supplements: WordBlock<WordRate[]>;
  notes: WordBlock<{ kind: "tarifa" | "suplemento"; body: string }[]>;
  departures: WordBlock<{ date: string; priceDouble: number }[]>;
  tours: WordBlock<{ name: string; body: string; amount: number | null }[]>;
  conditions: WordBlock<{ kind: "requisito" | "condicion"; body: string }[]>;
};

export type WordBlockId = keyof WordBlocks;
export type WordPreview = { blocks: WordBlocks; issues: WordIssue[] };
export type WordDepartureInput = WordBlocks["departures"]["data"][number] & { quota: number };

type CatalogItem = { id: string; name: string };
export type WordCatalogs = {
  countries: (CatalogItem & { iso2?: string | null; cities: string[] })[];
  airlines: (CatalogItem & { iata?: string | null })[];
  hotelCategories: CatalogItem[];
};

export function wordBlock<T>(data: T, detected: boolean, issues: WordIssue[]): WordBlock<T> {
  if (!detected) return { data, confidence: "No detectado", issues: issues.length ? issues : [wordIssue("not_detected")] };
  return { data, confidence: issues.length ? "Revisar" : "Alta", issues };
}
