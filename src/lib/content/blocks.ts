import { and, asc, eq, inArray, ne, sql } from "drizzle-orm";
import type { AnyPgColumn, PgTable } from "drizzle-orm/pg-core";
import { getDb } from "../../db/client";
import * as t from "../../db/schema";
import { recordCmsAudit, recordCmsAudits } from "../admin/audit";
import { assertCan, type Action } from "./permissions";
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
const amount: Field = (value) => {
  if (typeof value !== "number" || !(value >= 0 && value <= MAX_MONEY)) return BAD;
  const fixed = value.toFixed(2);
  return Number(fixed) === value ? fixed : BAD;
};
const day: Field = (value) => (Number.isInteger(value) && (value as number) >= 1 && (value as number) <= 366 ? value : BAD);
const kind: Field = (value) => (t.listItemKind.enumValues.find((known) => known === value) ?? BAD);
const city: Field = (value) => (value === undefined || value === null ? null : filled(value));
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
    { name: filled, body: anyText, city, amount: (value) => (value === null ? null : amount(value)), addToCatalog: optionalFlag },
    ({ name, body, amount: price }: Row, position) => ({ name, body, amount: price, position }),
  ),
  countries: bridge(t.programCountries, t.countries),
  zones: { action: "programs.write", table: t.programZones, parse: id, insert: (zoneId: string, index) => ({ zoneId, position: index + 1 }), refs: t.zones },
  sharedTours: { action: "programs.write", table: t.programOptionalTours, parse: id, insert: (tourId: string, position) => ({ tourId, position }), refs: t.tourCatalog },
  cardPromotions: { action: "promotions.assign", table: t.programCardPromotions, parse: id, insert: (promotionId: string, position) => ({ promotionId, position }), refs: t.promotions },
  airlines: bridge(t.programAirlines, t.airlines),
  related: { action: "programs.write", table: t.programRelated, parse: id, insert: (relatedId: string, position) => ({ relatedId, position }), refs: t.programs },
} satisfies Record<string, Spec>;

export type Block = keyof typeof BLOCKS;
export const isBlock = (value: unknown): value is Block => typeof value === "string" && Object.hasOwn(BLOCKS, value);
/** Returns the permission for the block so CMS actions can authorize a save. */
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
  const ids = rows.filter((row): row is string => typeof row === "string");
  if (block === "related" && ids.includes(id)) return VALIDATION;
  try {
    return await getDb().transaction(async (tx) => {
      const [updated] = await tx
        .update(t.programs)
        .set({ updatedBy: actor, version: sql`${t.programs.version} + 1` })
        .where(and(eq(t.programs.id, id), eq(t.programs.version, version)))
        .returning({ version: t.programs.version });
      if (!updated) return CONFLICT;
      if (refs && ids.length > 0) {
        const found = await tx.select({ id: refs.id }).from(refs).where(inArray(refs.id, ids)).orderBy(refs.id).for("key share");
        if (found.length !== ids.length) throw new ValidationRollback();
      }
      if (block === "cardPromotions" && ids.length > 0) {
        const departures = t.departures;
        const assigned = await tx.select({ promotionId: departures.promotionId }).from(departures)
          .where(and(eq(departures.programId, id), ne(departures.state, "retirado"), inArray(departures.promotionId, ids)))
          .orderBy(departures.id).for("share");
        if (new Set(assigned.map(({ promotionId }) => promotionId)).size !== ids.length) throw new ValidationRollback();
      }
      const audit = { createdBy: actor, updatedBy: actor };
      const created = rows.filter((row) => (row as Row).addToCatalog) as Row[];
      if (created.length > 0) {
        const inserted = await tx
          .insert(t.tourCatalog)
          .values(created.map(({ name, body, city, amount: price }) => ({ name, body, city, amount: price, ...audit }) as typeof t.tourCatalog.$inferInsert))
          .onConflictDoNothing({ target: t.tourCatalog.name })
          .returning({ id: t.tourCatalog.id, name: t.tourCatalog.name });
        if (inserted.length !== created.length) throw new ValidationRollback();
        await recordCmsAudits(tx, inserted.map(({ id: entityId, name }) => ({
          entity: "catalog", entityId, actor, action: "alta", record: name, summary: { fields: ["tours"] },
        })));
      }
      await tx.delete(table).where(eq(table.programId, id));
      if (rows.length > 0) {
        await tx.insert(table).values(rows.map((row, index) => ({ ...insert(row as never, index), programId: id, ...audit })));
      }
      await recordCmsAudit(tx, { entity: "program", entityId: id, actor, action: "cambio", summary: { fields: [block] } });
      return updated;
    });
  } catch (error) {
    if (error instanceof ValidationRollback) return VALIDATION;
    throw error;
  }
}

/** Links an existing shared tour; block saves replace and reorder the whole selection. */
export async function linkOptionalTour(programId: string, tourId: string, position: number) {
  const { userId: actor } = await assertCan("programs.write");
  if (!isId(programId) || !isId(tourId) || !Number.isInteger(position) || position < 0 || position > 2_147_483_647) return VALIDATION;
  return getDb().transaction(async (tx) => {
    const [program] = await tx.select({ version: t.programs.version }).from(t.programs)
      .where(eq(t.programs.id, programId)).for("update");
    if (!program) return VALIDATION;
    const [tour] = await tx.select({ id: t.tourCatalog.id }).from(t.tourCatalog)
      .where(eq(t.tourCatalog.id, tourId)).for("key share");
    if (!tour) return VALIDATION;
    await tx.insert(t.programOptionalTours).values({ programId, tourId, position })
      .onConflictDoUpdate({ target: [t.programOptionalTours.programId, t.programOptionalTours.tourId], set: { position } });
    const [updated] = await tx.update(t.programs).set({ updatedBy: actor, version: program.version + 1 })
      .where(eq(t.programs.id, programId)).returning({ version: t.programs.version });
    await recordCmsAudit(tx, { entity: "program", entityId: programId, actor, action: "cambio", summary: { fields: ["sharedTours"] } });
    return updated;
  });
}

/** Lists live catalog values alongside the program's private tours. */
export async function listProgramTours(programId: string) {
  if (!isId(programId)) return [];
  const db = getDb();
  const [own, shared] = await Promise.all([
    db.select({ id: t.optionalTours.id, name: t.optionalTours.name, body: t.optionalTours.body,
      amount: t.optionalTours.amount, position: t.optionalTours.position })
      .from(t.optionalTours).where(eq(t.optionalTours.programId, programId)),
    db.select({ id: t.tourCatalog.id, name: t.tourCatalog.name, body: t.tourCatalog.body,
      amount: t.tourCatalog.amount, position: t.programOptionalTours.position, city: t.tourCatalog.city, mediaAssetId: t.tourCatalog.mediaAssetId })
      .from(t.programOptionalTours).innerJoin(t.tourCatalog, eq(t.programOptionalTours.tourId, t.tourCatalog.id))
      .where(eq(t.programOptionalTours.programId, programId)).orderBy(asc(t.programOptionalTours.position)),
  ]);
  return [
    ...own.map((row) => ({ ...row, shared: false as const, city: null, mediaAssetId: null })),
    ...shared.map((row) => ({ ...row, shared: true as const })),
  ].sort((a, b) => a.position - b.position || a.id.localeCompare(b.id));
}
