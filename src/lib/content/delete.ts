import { createHmac, hkdfSync, timingSafeEqual } from "node:crypto";
import { eq, getTableName, inArray, or, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { getDb } from "../../db/client";
import * as t from "../../db/schema";
import { objectKeyLockId } from "../media/assets";
import { deleteMediaObject } from "../media/storage";
import { lock } from "./batch";
import type { ContentError } from "./programs";
import type { Target } from "./promotions";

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
  // Spec 009 §6: programs.origin is free text and optional_tours are copies, so origins and tours are never in use.
  origin: [t.origins, null, null],
  cruiseLine: [t.cruiseLines, t.programs, t.programs.cruiseLineId],
  tour: [t.tourCatalog, null, null],
  // Spec 005 R7: deleting a banner keeps its media asset.
  banner: [t.banners, null, null],
} as const;
const PROGRAM_PARTS = [t.departures, t.programRates, t.supplements, t.itineraryDays, t.programListItems, t.programHotels, t.optionalTours,
  t.programCountries, t.programCategories, t.programAirlines] as const;

const ENTITIES = ["program", "departure", "mediaAsset", ...(Object.keys(LEAVES) as (keyof typeof LEAVES)[])] as const;
export type Entity = (typeof ENTITIES)[number];
type Root = typeof t.programs | typeof t.departures | typeof t.mediaAssets | (typeof LEAVES)[keyof typeof LEAVES][0];
const ROOTS = { program: t.programs, departure: t.departures, mediaAsset: t.mediaAssets, ...Object.fromEntries(Object.entries(LEAVES).map(([k, v]) => [k, v[0]])) } as Record<Entity, Root>;

/** What deleting `id` removes; null if it does not exist or is still in use. Locks the row when `lock` is set. */
async function cascade(tx: Tx, entity: Entity, id: string, lock: boolean): Promise<Cascade | null> {
  const root = ROOTS[entity];
  const query = tx.select({ id: root.id }).from(root).where(eq(root.id, id));
  const [row] = await (lock ? query.for("update") : query);
  if (!row) return null;
  const counts: Cascade = { [getTableName(root)]: 1 };
  if (entity === "program") {
    // Lock its departures too, so no quota change adds history between this count and the DELETE (new rows need these locks).
    if (lock) await tx.select({ id: t.departures.id }).from(t.departures).where(eq(t.departures.programId, id)).for("update");
    for (const part of PROGRAM_PARTS) counts[getTableName(part)] = await tx.$count(part, eq(part.programId, id));
    const ownDepartures = tx.select({ id: t.departures.id }).from(t.departures).where(eq(t.departures.programId, id));
    counts[getTableName(t.quotaHistory)] = await tx.$count(t.quotaHistory, inArray(t.quotaHistory.departureId, ownDepartures));
    // Spec 009 §6: related links cascade from both sides; the program row lock above keeps new links out (their FK needs it).
    const related = t.programRelated;
    counts[getTableName(related)] = await tx.$count(related, or(eq(related.programId, id), eq(related.relatedId, id)));
  } else if (entity === "departure") {
    counts[getTableName(t.quotaHistory)] = await tx.$count(t.quotaHistory, eq(t.quotaHistory.departureId, id));
  } else if (entity === "mediaAsset") {
    // Spec 005 R7: in use by a program, a banner (FK RESTRICT, held off by the row lock) or a flag or logo key.
    const key = tx.select({ key: t.mediaAssets.objectKey }).from(t.mediaAssets).where(eq(t.mediaAssets.id, id));
    for (const [table, where] of [[t.programMedia, eq(t.programMedia.mediaAssetId, id)], [t.banners, eq(t.banners.mediaAssetId, id)],
      [t.countries, inArray(t.countries.flagKey, key)], [t.airlines, inArray(t.airlines.logoKey, key)]] as const) {
      if ((await tx.$count(table, where)) > 0) return null;
    }
  } else {
    const [, users, column] = LEAVES[entity];
    if (users && column && (await tx.$count(users, eq(column, id))) > 0) return null;
  }
  return counts;
}

// R8 evidence that the count was issued by previewDelete for this Administrador and entity: an HMAC only the server can make.
// Key derived from DATABASE_URL (server-only secret; T6 adds no configuration).
const sign = (actor: string, entity: Entity, id: string, counts: Cascade) =>
  createHmac("sha256", Buffer.from(hkdfSync("sha256", process.env.DATABASE_URL ?? "", "", "megatravel/delete-preview", 32)))
    .update(JSON.stringify([actor, entity, id, Object.entries(counts).sort(([a], [b]) => a.localeCompare(b))]))
    .digest("base64url");

export type Confirmation = { counts: Cascade; token: string };

/** Step 1: the count to show and to repeat (with its token) in confirmDelete. Writes nothing. */
export async function previewDelete(entity: Entity, id: string, actor: string) {
  const counts = await getDb().transaction((tx) => cascade(tx, entity, id, false));
  return counts ? { counts, token: sign(actor, entity, id, counts) } : CONFLICT;
}

const sameCounts = (a: Cascade, b: Cascade) => Object.keys(a).length === Object.keys(b).length && Object.entries(a).every(([k, n]) => b[k] === n);

/** Accepts only `{ counts, token }` as previewDelete returns it: counts a plain object of table name → integer >= 0. */
export function parseConfirmation(raw: unknown): Confirmation | null {
  if (typeof raw !== "object" || raw === null) return null;
  const { counts, token } = raw as Record<string, unknown>;
  if (typeof token !== "string" || typeof counts !== "object" || counts === null || Array.isArray(counts)) return null;
  const entries = Object.entries(counts);
  return entries.length > 0 && entries.every(([, n]) => Number.isInteger(n) && n >= 0) ? { counts: counts as Cascade, token } : null;
}

const signed = (actor: string, entity: Entity, id: string, { counts, token }: Confirmation) => {
  const expected = Buffer.from(sign(actor, entity, id, counts));
  return expected.length === Buffer.byteLength(token) && timingSafeEqual(expected, Buffer.from(token));
};

/** Step 2: deletes in one transaction only if the token is this actor's preview and `counts` equals the current count. */
export async function confirmDelete(entity: Entity, id: string, confirmation: Confirmation, actor: string) {
  if (!signed(actor, entity, id, confirmation)) return CONFLICT;
  const remove = (db: Pick<ReturnType<typeof getDb>, "transaction">) => db.transaction(async (tx) => {
    const counts = await cascade(tx, entity, id, true);
    if (!counts || !sameCounts(counts, confirmation.counts)) return CONFLICT;
    await tx.delete(ROOTS[entity]).where(eq(ROOTS[entity].id, id));
    return { deleted: counts };
  });
  if (entity !== "mediaAsset") return remove(getDb());
  // Spec 005 §6 and R3: a session lock on the key keeps confirmVideoUpload out until R2 is done, all on one pooled connection.
  // R2 only after the DELETE commits, with a bounded wait; a failure leaves an orphan object (audited apart), never a broken reference.
  const client = await getDb().$client.connect();
  const db = drizzle({ client });
  let key: string | null | undefined;
  try {
    [{ key } = { key: null }] = await db.select({ key: t.mediaAssets.objectKey }).from(t.mediaAssets).where(eq(t.mediaAssets.id, id));
    if (!key) return await remove(db);
    await db.execute(sql`select pg_advisory_lock(${objectKeyLockId(key)})`);
    const result = await remove(db);
    if (!("error" in result)) await Promise.race([deleteMediaObject(key), new Promise((_, no) => setTimeout(no, 10_000, { name: "Timeout" }))])
      .catch((error: unknown) => console.error(`confirmDelete: R2 delete failed ${(error as { name?: unknown }).name ?? "Error"}`));
    return result;
  } finally {
    const unlock = key ? db.execute(sql`select pg_advisory_unlock(${objectKeyLockId(key)})`).then(() => undefined, (error: Error) => error) : undefined;
    client.release(await unlock); // an error discards the connection, and with it the lock
  }
}

// Spec 009 R6 «Eliminar» en lote (R13: only the Administrador, callers check): same two steps over 1+ departures at the versions shown.
// The token covers every id@version, so a version that changes after the preview is a conflict too.
const batchKey = (targets: Target[]) => targets.map(({ id, version }) => `${id}@${version}`).sort().join(",");

/** Locks the targets (ADR-005 version check) and adds up their cascades; null (conflict) if any is missing or stale. */
async function batchCascade(tx: Tx, targets: Target[]): Promise<Cascade | null> {
  if (!(await lock(tx, targets))) return null;
  const total: Cascade = {};
  for (const { id } of targets) {
    for (const [table, n] of Object.entries((await cascade(tx, "departure", id, false))!)) total[table] = (total[table] ?? 0) + n;
  }
  return total;
}

/** Step 1 for a batch: the aggregated count and its token. Writes nothing (the row locks end with the transaction). */
export async function previewDeleteDepartures(targets: Target[], actor: string) {
  const counts = await getDb().transaction((tx) => batchCascade(tx, targets));
  return counts ? { counts, token: sign(actor, "departure", batchKey(targets), counts) } : CONFLICT;
}

/** Step 2 for a batch: deletes every target in one transaction, or none (conflict) if the token, a version or the count changed. */
export function confirmDeleteDepartures(targets: Target[], confirmation: Confirmation, actor: string) {
  if (!signed(actor, "departure", batchKey(targets), confirmation)) return Promise.resolve(CONFLICT);
  return getDb().transaction(async (tx) => {
    const counts = await batchCascade(tx, targets);
    if (!counts || !sameCounts(counts, confirmation.counts)) return CONFLICT;
    await tx.delete(t.departures).where(inArray(t.departures.id, targets.map(({ id }) => id)));
    return { deleted: counts };
  });
}

export const isEntity = (value: unknown): value is Entity => ENTITIES.includes(value as Entity);
