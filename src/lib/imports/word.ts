import { todayIn } from "../content/time";
import { wordCatalogReferences } from "./word/catalogs";
import { conditionCandidate } from "./word/conditions";
import { wordDocument } from "./word/document";
import { fareCandidates } from "./word/fares";
import { generalCandidate } from "./word/general";
import { readWordPackage, WordReadError, WORD_TIMEOUT_MS } from "./word/package";
import { wordSections } from "./word/sections";
import { hotelCandidate, reviewHotelCountries } from "./word/tables";
import { itineraryCandidate, wordList } from "./word/text";
import { tourCandidate } from "./word/tours";
import { wordBlock, wordIssue, type WordCatalogs, type WordPreview } from "./word/types";

export { MAX_WORD_BYTES, WordReadError, WORD_TIMEOUT_MS } from "./word/package";
export type { WordBlockId, WordCatalogs, WordPreview } from "./word/types";

type WordReadOptions = {
  catalogs?: WordCatalogs;
  allowRates?: boolean;
  allowDepartures?: boolean;
  deadline?: number;
  now?: () => number;
  today?: string;
};

export function resolveWordCatalogs(preview: WordPreview, catalogs: WordCatalogs, checkTime: () => void) {
  const resolve = wordCatalogReferences(catalogs, checkTime);
  const general = preview.blocks.general;
  resolve.general(general.data, general.issues, general.source?.cities);
  const detected = Object.keys(general.data).some((key) => key !== "origin") || general.source?.flightLabel !== undefined;
  preview.blocks.general = { ...general, ...wordBlock(general.data, detected, general.issues) };
  const hotels = preview.blocks.hotels;
  const hotelIssues = hotels.issues.filter(({ code, field, row }) => code !== "missing" || field !== "country" || row !== undefined);
  hotels.data.forEach((row, i) => {
    checkTime();
    resolve.hotel(row, hotelIssues, i + 1);
  });
  reviewHotelCountries(hotels.data, hotelIssues);
  preview.blocks.hotels = wordBlock(hotels.data, hotels.data.length > 0, hotelIssues);
  checkTime();
  return preview;
}

/** Reads the OOXML from memory on Node.js and produces editable candidates. */
export function readWord(bytes: Uint8Array, options: WordReadOptions = {}): WordPreview {
  const now = options.now ?? (() => performance.now());
  const deadline = options.deadline ?? (now() + WORD_TIMEOUT_MS);
  const checkTime = () => { if (now() >= deadline) throw new WordReadError("timeout"); };
  const { elements, parser } = wordDocument();
  readWordPackage(bytes, parser, checkTime);
  const { sections, departureDates } = wordSections(elements, checkTime);
  const allowRates = options.allowRates !== false;
  const allowDepartures = options.allowDepartures !== false;
  const restricted = wordBlock([], false, [wordIssue("forbidden")]);
  const includes = wordList(sections.includes, "incluye", checkTime);
  const general = generalCandidate(sections.general, includes.data, checkTime);
  const itinerary = itineraryCandidate(sections.itinerary, checkTime);
  const { days } = general.data;
  const fares = allowRates || allowDepartures
    ? fareCandidates(sections.rates, sections.departures, options.today ?? todayIn("America/Lima"), days, checkTime)
    : undefined;
  const issues = allowDepartures && (departureDates || fares?.sawDate) && !fares?.departures.data.length
    ? [wordIssue("departure_dates")]
    : [];
  if (days !== undefined && itinerary.data.length > 0 && days !== itinerary.data.length) {
    issues.push({ ...wordIssue("duration_mismatch", "days"), detail: `Cabecera: ${days} días. Itinerario: ${itinerary.data.length} días.` });
  }
  const preview = {
    blocks: {
      general,
      includes,
      excludes: wordList(sections.excludes, "no_incluye", checkTime),
      itinerary,
      hotels: allowRates ? hotelCandidate(sections.hotels, checkTime, fares?.hotelNames, general.data.cities) : restricted,
      rates: allowRates && fares ? fares.rates : restricted,
      supplements: allowRates && fares ? fares.supplements : restricted,
      notes: allowRates && fares ? fares.notes : restricted,
      departures: allowDepartures && fares ? fares.departures : restricted,
      tours: tourCandidate(sections.visits, checkTime),
      conditions: conditionCandidate(sections.conditions, checkTime),
    },
    issues,
  };
  checkTime();
  return options.catalogs ? resolveWordCatalogs(preview, options.catalogs, checkTime) : preview;
}
