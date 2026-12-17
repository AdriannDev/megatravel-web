import { wordCatalogReferences } from "./word/catalogs";
import { wordDocument } from "./word/document";
import { generalCandidate } from "./word/general";
import { readWordPackage, WordReadError, WORD_TIMEOUT_MS } from "./word/package";
import { wordSections } from "./word/sections";
import { hotelCandidate, rateCandidate } from "./word/tables";
import { itineraryCandidate, wordList } from "./word/text";
import { wordBlock, wordIssue, type WordCatalogs, type WordPreview } from "./word/types";

export { MAX_WORD_BYTES, WordReadError, WORD_TIMEOUT_MS } from "./word/package";
export type { WordBlockId, WordCatalogs, WordPreview } from "./word/types";

type WordReadOptions = {
  catalogs?: WordCatalogs;
  allowRates?: boolean;
  deadline?: number;
  now?: () => number;
};

export function resolveWordCatalogs(preview: WordPreview, catalogs: WordCatalogs, checkTime: () => void) {
  const resolve = wordCatalogReferences(catalogs, checkTime);
  const general = preview.blocks.general;
  resolve.general(general.data, general.issues, general.source?.cities);
  const detected = Object.keys(general.data).some((key) => key !== "origin") || general.source?.flightLabel !== undefined;
  preview.blocks.general = { ...general, ...wordBlock(general.data, detected, general.issues) };
  const hotels = preview.blocks.hotels;
  hotels.data.forEach((row, i) => {
    checkTime();
    resolve.hotel(row, hotels.issues, i + 1);
  });
  preview.blocks.hotels = wordBlock(hotels.data, hotels.data.length > 0, hotels.issues);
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
  const restrictedIssues = allowRates ? [] : [wordIssue("forbidden")];
  const includes = wordList(sections.includes, "incluye", checkTime);
  const general = generalCandidate(sections.general, includes.data, checkTime);
  const itinerary = itineraryCandidate(sections.itinerary, checkTime);
  const issues = departureDates ? [wordIssue("departure_dates")] : [];
  const { days } = general.data;
  if (days !== undefined && itinerary.data.length > 0 && days !== itinerary.data.length) {
    issues.push({ ...wordIssue("duration_mismatch", "days"), detail: `Cabecera: ${days} días. Itinerario: ${itinerary.data.length} días.` });
  }
  const preview = {
    blocks: {
      general,
      includes,
      excludes: wordList(sections.excludes, "no_incluye", checkTime),
      itinerary,
      hotels: allowRates ? hotelCandidate(sections.hotels, checkTime) : wordBlock([], false, restrictedIssues),
      rates: allowRates ? rateCandidate(sections.rates, checkTime) : wordBlock([], false, restrictedIssues),
      supplements: wordBlock([], false, restrictedIssues),
      notes: wordBlock([], false, restrictedIssues),
      departures: wordBlock([], false, restrictedIssues),
      tours: wordBlock([], false, []),
      conditions: wordBlock([], false, []),
    },
    issues,
  };
  checkTime();
  return options.catalogs ? resolveWordCatalogs(preview, options.catalogs, checkTime) : preview;
}
