import { and, eq, inArray, sql } from "drizzle-orm";
import type { AnyPgColumn, PgTable } from "drizzle-orm/pg-core";
import { getDb } from "../../db/client";
import * as t from "../../db/schema";
import type { Action } from "./permissions";
import { type ContentError, VALIDATION, isId } from "./programs";

// Server-only. Spec 009 R10 and R17 (ADR-005): saving a block replaces all its rows and bumps the program version.
// Callers check permissions first (blockAction + permissions.ts).

const CONFLICT: ContentError = { error: "conflict" };
const MAX_MONEY = 99_999_999.99; // numeric(10, 2)
const BAD = Symbol("bad");
class ValidationRollback extends Error {}
type Field = (value: unknown) => unknown;
type Row = Record<string, unknown>;

const filled: Field = (value) => (typeof value === "string" && value.trim() ? value.trim() : BAD);
const anyText: Field = (value) => (typeof value === "string" ? value.trim() : BAD);
// numeric(10, 2): a number >= 0 with at most 2 decimals, stored as text.
const amount: Field = (value) =>
  typeof value !== "number" || !(value >= 0 && value <= MAX_MONEY) || Math.abs(Math.round(value * 100) - value * 100) > 1e-6
    ? BAD
    : value.toFixed(2);
const day: Field = (value) => (Number.isInteger(value) && (value as number) >= 1 && (value as number) <= 366 ? value : BAD);
const kind: Field = (value) => (t.listItemKind.enumValues.find((known) => known === value) ?? BAD);
const optionalFlag: Field = (value) => (value === undefined || typeof value === "boolean" ? value === true : BAD);

/** Object rows: exactly these keys (missing optional keys read as undefined); unknown keys are invalid. */
const shape = (fields: Record<string, Field>) => (raw: unknown) => {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return BAD;
  if (Object.keys(raw).some((key) => !Object.hasOwn(fields, key))) return BAD;
  const row: Row = {};
  for (const [key, parse] of Object.entries(fields)) {
    row[key] = parse((raw as Row)[key]);
    if (row[key] === BAD) return BAD;
  }
  return row;
};
const id = (raw: unknown) => (isId(raw) ? raw.toLowerCase() : BAD);

type Table = PgTable & { programId: AnyPgColumn };
type Spec = {
  action: Action;
  table: Table;
  parse: (raw: unknown) => unknown;
  /** Columns of row `index` besides program_id and audit. */
  insert: (value: never, index: number) => Row;
  /** Id rows must exist in this table (no FK error mid-transaction). */
  refs?: PgTable & { id: AnyPgColumn };
};

const positioned = (row: Row, position: number) => ({ ...row, position });
const spec = (action: Action, table: Table, fields: Record<string, Field>, insert: Spec["insert"] = positioned): Spec =>
  ({ action, table, parse: shape(fields), insert });
const bridge = (table: Table & { targetId: AnyPgColumn }, refs: Spec["refs"]): Spec =>
  ({ action: "programs.write", table, parse: id, insert: (targetId: string) => ({ targetId }), refs });

const BLOCKS = {
  rates: spec("rates.write", t.programRates, { label: filled, amount }),
  supplements: spec("rates.write", t.supplements, { label: filled, amount }),
  hotels: spec("rates.write", t.programHotels, { country: filled, city: filled, hotel: filled, hotelCategory: filled }),
  itinerary: spec("programs.write", t.itineraryDays, { day, title: filled, body: anyText }, (row: Row) => row),
  lists: spec("programs.write", t.programListItems, { kind, body: filled }),
  // R17: `addToCatalog: true` marks a tour created in the editor; it is also inserted in tour_catalog.
  tours: spec(
    "programs.write",
    t.optionalTours,
    { name: filled, body: anyText, amount: (value) => (value === null ? null : amount(value)), addToCatalog: optionalFlag },
    ({ name, body, amount: price }: Row, position) => ({ name, body, amount: price, position }),
  ),
  countries: bridge(t.programCountries, t.countries),
  categories: bridge(t.programCategories, t.categories),
  airlines: bridge(t.programAirlines, t.airlines),
  related: { action: "programs.write", table: t.programRelated, parse: id, insert: (relatedId: string, position) => ({ relatedId, position }), refs: t.programs },
} satisfies Record<string, Spec>;

export type Block = keyof typeof BLOCKS;
export const isBlock = (value: unknown): value is Block => typeof value === "string" && Object.hasOwn(BLOCKS, value);
/** Rates, supplements and hotels need `rates.write`; the other blocks `programs.write` (spec 009 §6). */
export const blockAction = (block: Block): Action => BLOCKS[block].action;

/** Validates the full row list of a block by hand (as programs.ts). Ids and new tour names must not repeat. */
export function parseBlockRows(block: Block, raw: unknown): unknown[] | null {
  if (!Array.isArray(raw)) return null;
  const rows = Array.from(raw, BLOCKS[block].parse);
  if (rows.includes(BAD)) return null;
  const keys = rows.flatMap((row) =>
    typeof row === "string" ? [row] : (row as Row).addToCatalog ? [`tour:${(row as Row).name as string}`] : []);
  return new Set(keys).size === keys.length ? rows : null;
}

/** R10 (ADR-005): replaces every row of `block` if `version` is current; else conflict and nothing changes. */
export async function saveBlock(programId: string, version: number, block: Block, rows: unknown[], actor: string) {
  const id = programId.toLowerCase();
  const { refs, table, insert }: Spec = BLOCKS[block];
  try {
    return await getDb().transaction(async (tx) => {
      const ids = rows.filter((row): row is string => typeof row === "string");
      if (refs && ids.length > 0) {
        const found = await tx.$count(refs, inArray(refs.id, ids));
        if (found !== ids.length || (block === "related" && ids.includes(id))) return VALIDATION;
      }
      const newTours = rows.filter((row) => (row as Row).addToCatalog).map((row) => (row as Row).name as string);
      if (newTours.length > 0 && (await tx.$count(t.tourCatalog, inArray(t.tourCatalog.name, newTours))) > 0) return VALIDATION;
      const [updated] = await tx
        .update(t.programs)
        .set({ updatedBy: actor, version: sql`${t.programs.version} + 1` })
        .where(and(eq(t.programs.id, id), eq(t.programs.version, version)))
        .returning({ version: t.programs.version });
      if (!updated) return CONFLICT;
      const audit = { createdBy: actor, updatedBy: actor };
      if (newTours.length > 0) {
        const created = rows.filter((row) => (row as Row).addToCatalog) as Row[];
        const inserted = await tx
          .insert(t.tourCatalog)
          .values(created.map(({ name, body, amount: price }) => ({ name, body, amount: price, ...audit }) as typeof t.tourCatalog.$inferInsert))
          .onConflictDoNothing({ target: t.tourCatalog.name })
          .returning({ id: t.tourCatalog.id });
        if (inserted.length !== created.length) throw new ValidationRollback();
      }
      await tx.delete(table).where(eq(table.programId, id));
      if (rows.length > 0) {
        await tx.insert(table).values(rows.map((row, index) => ({ ...insert(row as never, index), programId: id, ...audit })));
      }
      return updated;
    });
  } catch (error) {
    if (error instanceof ValidationRollback) return VALIDATION;
    throw error;
  }
}
