import { eq, getTableName, inArray } from "drizzle-orm";
import { getDb } from "../../db/client";
import * as t from "../../db/schema";
import type { ContentError } from "./programs";

// Server-only. Spec 002 R8 (RF-58): only the Administrador deletes (callers check); preview the cascade, then delete only if it is repeated.

const CONFLICT: ContentError = { error: "conflict" };

export type Cascade = Record<string, number>; // SQL table name → rows deleted, the entity itself included
type Tx = Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0];

// Taxonomy terms and promotions do not cascade: while something still uses them the FK is RESTRICT, so they are a conflict.
const LEAVES = {
  promotion: [t.promotions, t.departures, t.departures.promotionId],
  zone: [t.zones, t.programs, t.programs.zoneId],
  country: [t.countries, t.programCountries, t.programCountries.targetId],
  category: [t.categories, t.programCategories, t.programCategories.targetId],
  airline: [t.airlines, t.programAirlines, t.programAirlines.targetId],
  hotelCategory: [t.hotelCategories, null, null],
} as const;
const PROGRAM_PARTS = [t.departures, t.programRates, t.supplements, t.itineraryDays, t.programListItems, t.programHotels, t.optionalTours,
  t.programCountries, t.programCategories, t.programAirlines] as const;

const ENTITIES = ["program", "departure", ...(Object.keys(LEAVES) as (keyof typeof LEAVES)[])] as const;
export type Entity = (typeof ENTITIES)[number];
type Root = typeof t.programs | typeof t.departures | (typeof LEAVES)[keyof typeof LEAVES][0];
const ROOTS = { program: t.programs, departure: t.departures, ...Object.fromEntries(Object.entries(LEAVES).map(([k, v]) => [k, v[0]])) } as Record<Entity, Root>;

/** What deleting `id` removes; null if it does not exist or is still in use. Locks the row when `lock` is set. */
async function cascade(tx: Tx, entity: Entity, id: string, lock: boolean): Promise<Cascade | null> {
  const root = ROOTS[entity];
  const query = tx.select({ id: root.id }).from(root).where(eq(root.id, id));
  const [row] = await (lock ? query.for("update") : query);
  if (!row) return null;
  const counts: Cascade = { [getTableName(root)]: 1 };
  if (entity === "program") {
    for (const part of PROGRAM_PARTS) counts[getTableName(part)] = await tx.$count(part, eq(part.programId, id));
    const ownDepartures = tx.select({ id: t.departures.id }).from(t.departures).where(eq(t.departures.programId, id));
    counts[getTableName(t.quotaHistory)] = await tx.$count(t.quotaHistory, inArray(t.quotaHistory.departureId, ownDepartures));
  } else if (entity === "departure") {
    counts[getTableName(t.quotaHistory)] = await tx.$count(t.quotaHistory, eq(t.quotaHistory.departureId, id));
  } else {
    const [, users, column] = LEAVES[entity];
    if (users && column && (await tx.$count(users, eq(column, id))) > 0) return null;
  }
  return counts;
}

/** Step 1: the count to show and to repeat in confirmDelete. Writes nothing. */
export async function previewDelete(entity: Entity, id: string) {
  const counts = await getDb().transaction((tx) => cascade(tx, entity, id, false));
  return counts ? { counts } : CONFLICT;
}

const sameCounts = (a: Cascade, b: Cascade) => Object.keys(a).length === Object.keys(b).length && Object.entries(a).every(([k, n]) => b[k] === n);

/** Accepts only a plain object of table name → integer >= 0, as previewDelete returns it. */
export function parseCascade(raw: unknown): Cascade | null {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return null;
  const entries = Object.entries(raw);
  return entries.length > 0 && entries.every(([, n]) => Number.isInteger(n) && n >= 0) ? (raw as Cascade) : null;
}

/** Step 2: deletes in one transaction only if `confirmation` equals the current count; otherwise nothing changes. */
export function confirmDelete(entity: Entity, id: string, confirmation: Cascade) {
  return getDb().transaction(async (tx) => {
    const counts = await cascade(tx, entity, id, true);
    if (!counts || !sameCounts(counts, confirmation)) return CONFLICT;
    const root = ROOTS[entity];
    await tx.delete(root).where(eq(root.id, id));
    return { deleted: counts };
  });
}

export const isEntity = (value: unknown): value is Entity => ENTITIES.includes(value as Entity);
