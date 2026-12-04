import type { programListItems } from "../../db/schema";
import type { ContentState } from "./rules";

// Pure and importable from Client Components (spec 009 §6, R9): type-only imports, no database.

type ListKind = (typeof programListItems.$inferSelect)["kind"];

/** Fields `completeness` reads; the result of getProgramForEditor (editor.ts) satisfies it. */
export type CompletenessInput = {
  program: { title: string; days: number; nights: number; zoneId: string | null; cities: readonly string[]; notesConditions: string };
  countries: readonly unknown[];
  departures: readonly { state: ContentState }[];
  listItems: readonly { kind: ListKind }[];
  itinerary: readonly unknown[];
  rates: readonly unknown[];
};
/** `blocks[0]` is block 1 of RF-31; `ready` is the X of «X/9». */
export type Completeness = { blocks: boolean[]; ready: number };

/** R9: ready state of the 9 editor blocks (§6). Blocks 3 and 8 need media and are never ready in 009 (P3). */
export function completeness({ program, countries: linked, departures: rows, listItems, itinerary, rates }: CompletenessInput): Completeness {
  const blocks = [
    program.title.trim() !== "" && program.days > 0 && program.nights >= 0 && program.zoneId !== null &&
      linked.length > 0 && program.cities.length > 0,
    rows.some((departure) => departure.state !== "retirado"),
    false,
    listItems.some((item) => item.kind === "incluye"),
    itinerary.length > 0,
    rates.length > 0,
    // An empty list is shown as «Sin tours opcionales» (ux.md, block 7), so it always counts.
    true,
    false,
    program.notesConditions.trim() !== "",
  ];
  return { blocks, ready: blocks.filter(Boolean).length };
}
