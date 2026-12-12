import type { programListItems } from "../../db/schema";
import type { ContentState } from "./rules";

// Pure and importable from Client Components (spec 009 §6, R9): type-only imports, no database.

type ListKind = (typeof programListItems.$inferSelect)["kind"];

/** Fields `completeness` reads; the result of getProgramForEditor (editor.ts) satisfies it. */
export type CompletenessInput = {
  program: { title: string; days: number; nights: number; cities: readonly string[]; useGlobalConditions: boolean };
  countries: readonly unknown[];
  zones: readonly unknown[];
  defaultConditions?: readonly string[];
  departures: readonly { state: ContentState }[];
  listItems: readonly { kind: ListKind }[];
  itinerary: readonly unknown[];
  rates: readonly unknown[];
  /** Spec 005 R4: blocks 3 and 8; without it both stay false as in 009. */
  media?: { hasPrimaryOrGallery: boolean; hasPassengerPhotos: boolean };
};
/** `blocks[0]` is block 1 of RF-31; `ready` is the X of «X/9». */
export type Completeness = { blocks: boolean[]; ready: number };

/** R9: ready state of the 9 editor blocks (§6). Blocks 3 and 8 need `media` (spec 005 R4). */
export function completeness({ program, countries: linked, zones, defaultConditions, departures: rows, listItems, itinerary, rates, media }: CompletenessInput): Completeness {
  const blocks = [
    program.title.trim() !== "" && program.days > 0 && program.nights >= 0 && zones.length > 0 &&
      linked.length > 0 && program.cities.length > 0,
    rows.some((departure) => departure.state !== "retirado"),
    media?.hasPrimaryOrGallery === true,
    listItems.some((item) => item.kind === "incluye"),
    itinerary.length > 0,
    rates.length > 0,
    // An empty list is shown as «Sin tours opcionales» (ux.md, block 7), so it always counts.
    true,
    media?.hasPassengerPhotos === true,
    program.useGlobalConditions ? Boolean(defaultConditions?.length) : listItems.some((item) => item.kind === "condicion"),
  ];
  return { blocks, ready: blocks.filter(Boolean).length };
}
