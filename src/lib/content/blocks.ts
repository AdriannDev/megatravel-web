import { and, asc, eq, inArray, ne, sql } from "drizzle-orm";
import type { AnyPgColumn, PgTable } from "drizzle-orm/pg-core";
import { getDb } from "../../db/client";
import * as t from "../../db/schema";
import { recordCmsAudit, recordCmsAudits } from "../admin/audit";
import type { WordBlockId } from "../imports/word";
import { hasImageAssets } from "./catalogs";
import { parseMtpeCode } from "./clone";
import { importWordDepartures, parseWordDepartures } from "./departures";
import { assertCan, type Action } from "./permissions";
import { type ContentError, type ProgramInput, VALIDATION, createProgram, isId, parseProgramInput } from "./programs";

// Server-only. Spec 009 R10 and R17 (ADR-005): saving a block replaces all its rows and bumps the program version.
// Callers check permissions first (blockAction + permissions.ts).

const CONFLICT: ContentError = { error: "conflict" };
const MAX_MONEY = 99_999_999.99; // numeric(10, 2)
const BAD = Symbol("bad");
class ValidationRollback extends Error {}
type Field = (value: unknown) => unknown;
type Row = Record<string, unknown>;
type DbTx = Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0];

const isRow = (value: unknown): value is Row => typeof value === "object" && value !== null && !Array.isArray(value);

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
  if (!isRow(raw)) return BAD;
  if (Object.keys(raw).some((key) => !Object.hasOwn(fields, key))) return BAD;
  const row: Row = {};
  for (const [key, parse] of Object.entries(fields)) {
    row[key] = parse(raw[key]);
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
  hotels: spec("rates.write", t.programHotels, { country: anyText, city: filled, hotel: filled, hotelCategory: filled }),
  itinerary: spec("programs.write", t.itineraryDays, { day, title: filled, body: anyText }, (row: Row) => row),
  lists: spec("programs.write", t.programListItems, { kind, body: filled }),
  // R17: `addToCatalog: true` marks a tour created in the editor; it is also inserted in tour_catalog.
  tours: spec(
    "programs.write",
    t.optionalTours,
    {
      name: filled, body: anyText, city, amount: (value) => (value === null ? null : amount(value)),
      addToCatalog: optionalFlag, mediaAssetId: (value) => (value === undefined || value === null ? null : id(value)),
    },
    ({ name, body, amount: price, mediaAssetId }: Row, position) => ({ name, body, amount: price, position, mediaAssetId }),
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

const WORD_BLOCKS = ["general", "includes", "excludes", "itinerary", "hotels", "rates", "supplements", "notes", "departures", "tours", "conditions"] as const satisfies readonly WordBlockId[];
const WORD_GROUPS = ["itinerary", "hotels", "rates", "supplements", "tours", "lists", "countries", "airlines"] as const satisfies readonly Block[];
const WORD_NOTE_FIELDS = { tarifa: "rateNotes", suplemento: "supplementNotes" } as const;
type WordGroup = (typeof WORD_GROUPS)[number];
type WordGroups = Partial<Record<WordGroup, unknown[]>>;
type WordNotes = Pick<ProgramInput, (typeof WORD_NOTE_FIELDS)[keyof typeof WORD_NOTE_FIELDS]>;
type WordGeneralChanges = {
  general: Omit<ProgramInput, "flightLabelTyped"> & { flightLabel?: ProgramInput["flightLabelTyped"] };
  mtpeCode?: number;
};

export function isWordGroup(value: unknown): value is WordGroup {
  return WORD_GROUPS.some((group) => group === value);
}

export function wordPermissions(value: unknown): Action[] {
  if (!isRow(value)) return [];
  const permissions: Action[] = [];
  if (["hotels", "rates", "supplements", "notes"].some((block) => Object.hasOwn(value, block))) permissions.push("rates.write");
  if (Object.hasOwn(value, "departures")) permissions.push("departures.write");
  return permissions;
}

const WORD_GENERAL_FIELDS = ["title", "days", "nights", "destination", "cities", "flightLabel", "airRoute", "origin"];
const WORD_GENERAL_INFO = ["recorrido", "countries", "airlines"];
const WORD_REFERENCES = { countries: "countryIds", airlines: "airlineIds" } as const;

function wordGeneral(raw: unknown, groups: WordGroups): WordGeneralChanges | null {
  if (!isRow(raw)) return null;
  const keys = Object.keys(raw);
  const known = [...WORD_GENERAL_FIELDS, ...WORD_GENERAL_INFO, ...Object.values(WORD_REFERENCES), "mtpeCode"];
  if (keys.some((key) => !known.includes(key))) return null;

  const mtpeCode = raw.mtpeCode;
  if (mtpeCode !== undefined && (typeof mtpeCode !== "number" || parseMtpeCode(mtpeCode) === null)) return null;
  const fields = Object.fromEntries(keys.filter((key) => WORD_GENERAL_FIELDS.includes(key)).map((key) => [key, raw[key]]));
  if (Array.isArray(fields.cities) && fields.cities.length === 0) delete fields.cities;
  const general = Object.keys(fields).length ? parseProgramInput(fields, "update") : {};
  if (!general || Object.values(general).some((value) => value === null)) return null;

  for (const group of ["countries", "airlines"] as const) {
    const field = WORD_REFERENCES[group];
    if (!Object.hasOwn(raw, field)) continue;
    const rows = parseBlockRows(group, raw[field]);
    if (!rows) return null;
    if (rows.length) groups[group] = rows;
  }
  const { flightLabelTyped, ...normalized } = general;
  return {
    general: flightLabelTyped === undefined ? normalized : { ...normalized, flightLabel: flightLabelTyped },
    ...(typeof mtpeCode === "number" ? { mtpeCode } : {}),
  };
}

export function parseWordGroupRows(group: WordGroup, raw: unknown) {
  if (group === "tours" && Array.isArray(raw) && raw.some((row) =>
    isRow(row) && Object.keys(row).some((key) => !["name", "body", "amount"].includes(key)))) return null;
  const rows = parseBlockRows(group, raw);
  if (!rows?.length) return null;
  if (group === "itinerary" && new Set(rows.map((row) => (row as Row).day)).size !== rows.length) return null;
  return rows;
}

function withoutHotelReferences(row: unknown) {
  if (!isRow(row)) return row;
  const { countryId, hotelCategoryId, ...hotel } = row;
  if ([countryId, hotelCategoryId].some((value) => value !== undefined && !isId(value))) return null;
  return hotel;
}

function wordLists(selection: Row, currentLists: unknown) {
  const imported: Row[] = [];
  const replaced = new Set<unknown>();
  for (const [block, allowed] of [
    ["includes", ["incluye"]], ["excludes", ["no_incluye"]], ["conditions", ["requisito", "condicion"]],
  ] as const) {
    if (!Object.hasOwn(selection, block)) continue;
    const rows = parseWordGroupRows("lists", selection[block]) as Row[] | null;
    if (!rows || rows.some((row) => !allowed.some((value) => row.kind === value))) return null;
    rows.forEach((row) => replaced.add(row.kind));
    imported.push(...rows);
  }
  if (!replaced.size) return [];
  if (!Array.isArray(currentLists) || currentLists.some((row) => !isRow(row) || kind(row.kind) === BAD || typeof row.body !== "string")) return null;
  return [...imported, ...currentLists.filter((row: Row) => !replaced.has(row.kind)).map(({ kind, body }: Row) => ({ kind, body }))];
}

function wordNotes(raw: unknown): WordNotes | null {
  if (!Array.isArray(raw) || !raw.length) return null;
  const notes: Partial<Record<keyof WordNotes, string[]>> = {};
  for (const row of raw) {
    if (!isRow(row) || Object.keys(row).some((key) => key !== "kind" && key !== "body")) return null;
    const { kind, body } = row;
    if ((kind !== "tarifa" && kind !== "suplemento") || typeof body !== "string" || !body.trim()) return null;
    (notes[WORD_NOTE_FIELDS[kind]] ??= []).push(body);
  }
  return parseProgramInput(notes, "update");
}

/** Maps reviewed candidate data to the editor's group inputs, retaining unrelated local list edits. */
export function prepareWordBlocks(selection: unknown, currentLists: unknown = []) {
  if (!isRow(selection) || Object.keys(selection).some((key) => !WORD_BLOCKS.some((block) => block === key))) return null;
  const groups: WordGroups = {};
  const fields: WordGeneralChanges | null = Object.hasOwn(selection, "general") ? wordGeneral(selection.general, groups) : { general: {} };
  if (!fields) return null;

  const lists = wordLists(selection, currentLists);
  if (!lists) return null;
  if (lists.length) groups.lists = lists;

  for (const group of ["itinerary", "hotels", "rates", "supplements", "tours"] as const) {
    if (!Object.hasOwn(selection, group)) continue;
    const raw = selection[group];
    const input = group === "hotels" && Array.isArray(raw) ? raw.map(withoutHotelReferences) : raw;
    const rows = parseWordGroupRows(group, input);
    if (!rows) return null;
    // The editor takes numeric amounts. The block parser converts them to decimal text for Postgres.
    groups[group] = group === "rates" || group === "supplements"
      ? (rows as Row[]).map(({ label, amount }) => ({ label, amount: Number(amount) }))
      : group === "tours" ? (rows as Row[]).map(({ name, body, amount }) => ({ name, body, amount: amount === null ? null : Number(amount) })) : rows;
  }

  const notes = Object.hasOwn(selection, "notes") ? wordNotes(selection.notes) : undefined;
  const departures = Object.hasOwn(selection, "departures") ? parseWordDepartures(selection.departures) : undefined;
  if (notes === null || departures === null) return null;
  if (fields.mtpeCode === undefined && !Object.keys(fields.general).length && !Object.keys(groups).length && !notes && !departures) return null;
  return { ...fields, groups, ...(notes && { notes }),
    ...(departures && { departures: departures.map(({ date, priceDouble }) => ({ date, priceDouble: Number(priceDouble) })) }) };
}

export async function saveWordDraft(data: unknown, selection: unknown, actor: string) {
  const changes = prepareWordBlocks(selection);
  if (!changes || !isRow(data) || Object.keys(data).some((key) => key !== "mtpeCode" && !WORD_GENERAL_FIELDS.includes(key))) return VALIDATION;
  const code = changes.mtpeCode === undefined ? {} : { mtpeCode: changes.mtpeCode };
  const input = parseProgramInput({ ...code, ...changes.general, ...changes.notes, ...data }, "create");
  if (!input) return VALIDATION;
  try {
    return await getDb().transaction(async (tx) => {
      const draft = await createProgram(input, actor, { tx });
      if ("error" in draft) return draft;
      for (const group of WORD_GROUPS) {
        const raw = changes.groups[group];
        if (raw) {
          const rows = parseWordGroupRows(group, raw);
          if (!rows) throw new ValidationRollback();
          if (group === "lists" && rows.some((row) => (row as Row).kind === "condicion")) {
            await tx.delete(t.programListItems).where(and(eq(t.programListItems.programId, draft.id), eq(t.programListItems.kind, "condicion")));
          }
          await writeBlockRows(tx, draft.id, group, rows, actor, false);
        }
      }
      if (!changes.departures) return draft;
      const departures = parseWordDepartures(changes.departures);
      if (!departures) throw new ValidationRollback();
      return { ...draft, departures: await importWordDepartures(tx, draft.id, departures, actor) };
    });
  } catch (error) {
    if (error instanceof ValidationRollback) return VALIDATION;
    throw error;
  }
}

async function writeBlockRows(tx: DbTx, programId: string, block: Block, rows: unknown[], actor: string, replace: boolean) {
  const { refs, table, insert }: Spec = BLOCKS[block];
  const ids = rows.filter((row): row is string => typeof row === "string");
  if (refs && ids.length > 0) {
    const found = await tx.select({ id: refs.id }).from(refs).where(inArray(refs.id, ids)).orderBy(refs.id).for("key share");
    if (found.length !== ids.length) throw new ValidationRollback();
  }
  if (block === "cardPromotions" && ids.length > 0) {
    const departures = t.departures;
    const assigned = await tx.select({ promotionId: departures.promotionId }).from(departures)
      .where(and(eq(departures.programId, programId), ne(departures.state, "retirado"), inArray(departures.promotionId, ids)))
      .orderBy(departures.id).for("share");
    if (new Set(assigned.map(({ promotionId }) => promotionId)).size !== ids.length) throw new ValidationRollback();
  }
  if (block === "tours") {
    const imageIds = (rows as Row[]).map(({ mediaAssetId }) => mediaAssetId)
      .filter((mediaAssetId): mediaAssetId is string => typeof mediaAssetId === "string");
    if (!(await hasImageAssets(tx, imageIds))) throw new ValidationRollback();
  }
  const audit = { createdBy: actor, updatedBy: actor };
  const created = rows.filter((row) => (row as Row).addToCatalog) as Row[];
  if (created.length > 0) {
    const inserted = await tx
      .insert(t.tourCatalog)
      .values(created.map(({ name, body, city, amount: price, mediaAssetId }) => (
        { name, body, city, amount: price, mediaAssetId, ...audit } as typeof t.tourCatalog.$inferInsert
      )))
      .onConflictDoNothing({ target: t.tourCatalog.name })
      .returning({ id: t.tourCatalog.id, name: t.tourCatalog.name });
    if (inserted.length !== created.length) throw new ValidationRollback();
    await recordCmsAudits(tx, inserted.map(({ id: entityId, name }) => ({
      entity: "catalog", entityId, actor, action: "alta", record: name, summary: { fields: ["tours"] },
    })));
  }
  if (replace) await tx.delete(table).where(eq(table.programId, programId));
  if (rows.length > 0) {
    await tx.insert(table).values(rows.map((row, index) => ({ ...insert(row as never, index), programId, ...audit })));
  }
}

/** R10 (ADR-005): replaces every row of `block` if `version` is current; else conflict and nothing changes. */
export async function saveBlock(programId: string, version: number, block: Block, rows: unknown[], actor: string) {
  const id = programId.toLowerCase();
  if (block === "related" && rows.includes(id)) return VALIDATION;
  try {
    return await getDb().transaction(async (tx) => {
      const [updated] = await tx
        .update(t.programs)
        .set({ updatedBy: actor, version: sql`${t.programs.version} + 1` })
        .where(and(eq(t.programs.id, id), eq(t.programs.version, version)))
        .returning({ version: t.programs.version });
      if (!updated) return CONFLICT;
        await writeBlockRows(tx, id, block, rows, actor, true);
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
      amount: t.optionalTours.amount, position: t.optionalTours.position, mediaAssetId: t.optionalTours.mediaAssetId })
      .from(t.optionalTours).where(eq(t.optionalTours.programId, programId)),
    db.select({ id: t.tourCatalog.id, name: t.tourCatalog.name, body: t.tourCatalog.body,
      amount: t.tourCatalog.amount, position: t.programOptionalTours.position, city: t.tourCatalog.city, mediaAssetId: t.tourCatalog.mediaAssetId })
      .from(t.programOptionalTours).innerJoin(t.tourCatalog, eq(t.programOptionalTours.tourId, t.tourCatalog.id))
      .where(eq(t.programOptionalTours.programId, programId)).orderBy(asc(t.programOptionalTours.position)),
  ]);
  return [
    ...own.map((row) => ({ ...row, shared: false as const, city: null })),
    ...shared.map((row) => ({ ...row, shared: true as const })),
  ].sort((a, b) => a.position - b.position || a.id.localeCompare(b.id));
}
