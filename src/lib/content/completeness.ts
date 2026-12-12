import type { programListItems } from "../../db/schema";
import type { ContentState } from "./rules";

type ListKind = (typeof programListItems.$inferSelect)["kind"];
type SectionStatus = "complete" | "partial" | "empty";
type SectionKey = "general" | "departures" | "media-resources" | "includes" | "itinerary" | "tables" | "optionals" | "passengers" | "related-conditions";

/** Both editor read paths supply the collections used to measure completeness. */
export type CompletenessInput = {
  program: { mtpeCode: number; title: string; days: number; cities: readonly string[]; useGlobalConditions: boolean };
  countries: readonly unknown[];
  departures: readonly { state: ContentState }[];
  listItems: readonly { kind: ListKind }[];
  itinerary: readonly unknown[];
  hotels: readonly unknown[];
  rates: readonly unknown[];
  supplements: readonly unknown[];
  optionalTours: readonly unknown[];
  sharedTours: readonly unknown[];
};

/** `blocks` follows editor order and `ready` counts the complete sections. */
export type Completeness = { sections: Record<SectionKey, SectionStatus>; percentage: number; blocks: boolean[]; ready: number };

const status = (complete: boolean, partial: boolean): SectionStatus => complete ? "complete" : partial ? "partial" : "empty";

/** Spec 018 B4. Sections 3 and 8 await the media editor in spec 010. */
export function completeness({ program, countries, departures, listItems, itinerary, hotels, rates, supplements, optionalTours, sharedTours }: CompletenessInput): Completeness {
  const hasTitle = program.title.trim().length > 0;
  const hasCode = program.mtpeCode > 0;
  const includes = listItems.filter(({ kind }) => kind === "incluye").length;
  const excludes = listItems.filter(({ kind }) => kind === "no_incluye").length;
  const sections: Completeness["sections"] = {
    general: status(hasTitle && hasCode && countries.length > 0 && program.cities.length > 0 && program.days > 0, hasTitle || hasCode),
    departures: status(departures.some(({ state }) => state === "publicado"), departures.length > 0),
    "media-resources": "empty",
    includes: status(includes >= 3 && excludes >= 2, includes + excludes > 0),
    itinerary: status(itinerary.length >= 3, itinerary.length > 0),
    tables: status(hotels.length > 0 && rates.length > 0, hotels.length + rates.length + supplements.length > 0),
    optionals: optionalTours.length + sharedTours.length > 0 ? "complete" : "empty",
    passengers: "empty",
    // With no hand-picked related programs, the catalog selects them automatically by zone.
    "related-conditions": program.useGlobalConditions || listItems.some(({ kind }) => kind === "condicion") ? "complete" : "partial",
  };
  const blocks = Object.values(sections).map((section) => section === "complete");
  const ready = blocks.filter(Boolean).length;
  return { sections, blocks, ready, percentage: Math.round(100 * ready / blocks.length) };
}
