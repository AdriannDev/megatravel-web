import { eq, inArray, sql } from "drizzle-orm";
import { getDb } from "../../db/client";
import { advisors, agencies, bookings } from "../../db/schema";
import { recordCmsAudit } from "../admin/audit";
import { isUniqueViolation } from "../content/catalogs";
import { isId } from "../content/programs";
import { operationActor, optionalText, type OperationsTx } from "./audit";
import { validateBookingField } from "./booking-validation";

export type BookingListKind = "agency" | "advisor";
export type BookingListItem = { id: string; name: string };
type BookingListError = { error: "validation" | "forbidden" | "conflict"; message?: string };
type ItemResult = { item: BookingListItem } | BookingListError;
type SearchResult = { items: BookingListItem[]; exact: BookingListItem | null; candidateName: string } | BookingListError;

const lists = { agency: agencies, advisor: advisors };
const forbidden = { error: "forbidden" } as const;
const conflict = { error: "conflict" } as const;
const validation = { error: "validation" } as const;
const duplicateName = { ...validation, message: "Ya existe una entrada con ese nombre." };
const isList = (kind: unknown): kind is BookingListKind => kind === "agency" || kind === "advisor";

async function normalized(db: Pick<OperationsTx, "execute">, input: string) {
  const { rows: [row] } = await db.execute<{ name: string; normalizedKey: string }>(sql`
    select booking_list_name(${input}) as name, booking_list_key(${input}) as "normalizedKey"
  `);
  return row;
}

export async function searchBookingList(kind: BookingListKind, query: string): Promise<SearchResult> {
  if (!await operationActor("bookings.write")) return forbidden;
  if (!isList(kind) || typeof query !== "string" || !optionalText(query, 1000)) return validation;
  const db = getDb();
  const table = lists[kind];
  const { name: candidateName, normalizedKey } = await normalized(db, query);
  const rows = await db.select({ id: table.id, name: table.name, normalizedKey: table.normalizedKey })
    .from(table).where(sql`strpos(${table.normalizedKey}, ${normalizedKey}) > 0`)
    .orderBy(sql`(${table.normalizedKey} = ${normalizedKey}) desc`, table.name, table.id).limit(20);
  const items = rows.map(({ id, name }) => ({ id, name }));
  return { items, exact: rows[0]?.normalizedKey === normalizedKey ? items[0] : null, candidateName };
}

export async function listBookingItems(kind: BookingListKind): Promise<BookingListItem[]> {
  const table = lists[kind];
  return getDb().select({ id: table.id, name: table.name }).from(table).orderBy(table.name, table.id);
}

export async function resolveBookingListItem(
  tx: OperationsTx, kind: BookingListKind, input: { id?: string; name?: string },
): Promise<ItemResult> {
  const table = lists[kind];
  const columns = { id: table.id, name: table.name };
  if (input.id !== undefined) {
    if (!isId(input.id)) return validation;
    const [item] = await tx.select(columns).from(table).where(eq(table.id, input.id)).for("share");
    return item ? { item } : conflict;
  }
  if (typeof input.name !== "string" || !optionalText(input.name, 1000)) return validation;
  const values = await normalized(tx, input.name);
  const message = validateBookingField(kind, values.name, { required: true });
  if (!values.normalizedKey || message) return { ...validation, message };

  const [created] = await tx.insert(table).values(values).onConflictDoNothing({ target: table.normalizedKey }).returning(columns);
  if (created) return { item: created };
  // A new statement sees the committed winner after a concurrent insertion.
  const [existing] = await tx.select(columns).from(table).where(eq(table.normalizedKey, values.normalizedKey)).for("share");
  return existing ? { item: existing } : conflict;
}

export async function createBookingListItem(kind: BookingListKind, name: string): Promise<ItemResult> {
  if (!await operationActor("bookings.write")) return forbidden;
  if (!isList(kind)) return validation;
  return getDb().transaction((tx) => resolveBookingListItem(tx, kind, { name }));
}

export async function renameBookingListItem(kind: BookingListKind, id: string, name: string): Promise<ItemResult> {
  const actor = await operationActor("taxonomies.write");
  if (!actor) return forbidden;
  if (!isList(kind) || !isId(id) || typeof name !== "string" || !optionalText(name, 1000)) return validation;
  const table = lists[kind];
  try {
    return await getDb().transaction(async (tx) => {
      const values = await normalized(tx, name);
      const message = validateBookingField(kind, values.name, { required: true });
      if (!values.normalizedKey || message) return { ...validation, message };
      const [item] = await tx.update(table).set(values).where(eq(table.id, id))
        .returning({ id: table.id, name: table.name });
      if (!item) return conflict;
      await moveBookings(tx, kind, id, item, actor);
      await recordCmsAudit(tx, { actor, entity: "catalog", entityId: id, action: "cambio", record: item.name, summary: { fields: ["name"] } });
      return { item };
    });
  } catch (error) {
    if (isUniqueViolation(error)) return duplicateName;
    throw error;
  }
}

export async function mergeBookingListItems(kind: BookingListKind, sourceId: string, targetId: string): Promise<ItemResult> {
  const actor = await operationActor("taxonomies.write");
  if (!actor) return forbidden;
  if (!isList(kind) || !isId(sourceId) || !isId(targetId) || sourceId.toLowerCase() === targetId.toLowerCase()) return validation;
  const table = lists[kind];
  return getDb().transaction(async (tx) => {
    const rows = await tx.select({ id: table.id, name: table.name }).from(table)
      .where(inArray(table.id, [sourceId, targetId])).orderBy(table.id).for("update");
    const source = rows.find(({ id }) => id === sourceId.toLowerCase());
    const item = rows.find(({ id }) => id === targetId.toLowerCase());
    if (!source || !item) return conflict;
    if (validateBookingField(kind, item.name, { required: true })) return validation;
    await moveBookings(tx, kind, source.id, item, actor);
    await tx.delete(table).where(eq(table.id, source.id));
    await recordCmsAudit(tx, { actor, entity: "catalog", entityId: source.id, action: "baja", record: `${source.name} → ${item.name}` });
    return { item };
  });
}

async function moveBookings(tx: OperationsTx, kind: BookingListKind, sourceId: string, item: BookingListItem, actor: string) {
  const id = kind === "agency" ? bookings.agencyId : bookings.advisorId;
  const fields = kind === "agency" ? { agencyId: item.id, agency: item.name } : { advisorId: item.id, advisor: item.name };
  await tx.update(bookings).set({
    ...fields, updatedAt: sql`now()`, updatedBy: actor, version: sql`${bookings.version} + 1`,
  }).where(eq(id, sourceId));
}
