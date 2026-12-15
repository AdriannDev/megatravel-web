import { eq } from "drizzle-orm";
import type { AnyPgColumn, PgTable } from "drizzle-orm/pg-core";
import { getDb } from "../../db/client";
import * as t from "../../db/schema";
import { initializeDepartureOperations } from "./departures";
import { parseMtpe } from "./mtpe";
import { VALIDATION, createProgram, isId, programColumns } from "./programs";

// Server-only. Spec 009 R12, R21: clones a program and all its children in one transaction with a user-supplied MTPE code.
// Callers check permissions first (permissions.ts: `programs.write`).

const MAX_INT = 2_147_483_647; // PostgreSQL integer (mtpe_code)

const PROGRAM_META = ["id", "mtpeCode", "state", "version", "createdAt", "updatedAt", "createdBy", "updatedBy"] as const;
const DEPARTURE_META = ["id", "programId", "state", "version", "createdAt", "updatedAt", "createdBy", "updatedBy"] as const;
const CHILD_META = ["id", "programId", "createdAt", "updatedAt", "createdBy", "updatedBy"] as const;

// Non-departure tables from delete.ts PROGRAM_PARTS plus program_related (spec 009 §6).
// Departures are copied separately so they reset to borrador/version 1 without copying quota_history or state_changes.
type ChildTable = PgTable & { programId: AnyPgColumn };
const CLONE_PARTS: readonly ChildTable[] = [
  t.programRates, t.supplements, t.itineraryDays, t.programListItems, t.programHotels,
  t.optionalTours, t.programCountries, t.programZones, t.programOptionalTours, t.programAirlines, t.programRelated,
];

const isMtpeCode = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= MAX_INT;

/** Accepts a positive 32-bit integer or `MTPE-10038` / `10038` text (R21). */
export function parseMtpeCode(value: unknown): number | null {
  if (typeof value === "string") return parseMtpe(value);
  return isMtpeCode(value) ? value : null;
}

function omit<T extends Record<string, unknown>, const K extends readonly (keyof T)[]>(row: T, keys: K): Omit<T, K[number]> {
  const copy = { ...row };
  for (const key of keys) delete copy[key];
  return copy;
}

/**
 * R12: clones `id` into a new `borrador` program (version 1) with `mtpeCode` in one transaction.
 * Copies all PROGRAM_PARTS and program_related; departures reset to `borrador` (version 1) with no quota_history or state_changes.
 */
export async function cloneProgram(id: string, mtpeCode: number, actor: string) {
  if (!isId(id) || !isMtpeCode(mtpeCode)) return VALIDATION;
  const sourceId = id.toLowerCase();
  const audit = { createdBy: actor, updatedBy: actor };
  return getDb().transaction(async (tx) => {
    // Share lock matches createDeparture/createDepartures: blocks concurrent delete/edits while cloning.
    const [source] = await tx.select(programColumns).from(t.programs).where(eq(t.programs.id, sourceId)).for("share");
    if (!source) return VALIDATION;
    const created = await createProgram({ ...omit(source, PROGRAM_META), mtpeCode }, actor, { tx, preserveNotes: true });
    if ("error" in created) return created;

    const sourceDepartures = await tx.select({ departure: t.departures, initialQuota: t.departureOperations.initialQuota })
      .from(t.departures).leftJoin(t.departureOperations, eq(t.departureOperations.departureId, t.departures.id))
      .where(eq(t.departures.programId, sourceId));
    if (sourceDepartures.length > 0) {
      const copies = await tx.insert(t.departures).values(sourceDepartures.map(({ departure, initialQuota }) => ({
        ...omit(departure, DEPARTURE_META), quota: initialQuota ?? departure.quota,
        programId: created.id, state: "borrador" as const, version: 1, ...audit,
      }))).returning({ id: t.departures.id, quota: t.departures.quota });
      await initializeDepartureOperations(tx, copies, actor);
    }

    for (const part of CLONE_PARTS) {
      const rows = await tx.select().from(part).where(eq(part.programId, sourceId));
      if (rows.length > 0) {
        await tx.insert(part).values(rows.map((row) => ({ ...omit(row, CHILD_META), programId: created.id, ...audit })));
      }
    }

    return created;
  });
}
