import { createHmac, hkdfSync, timingSafeEqual } from "node:crypto";
import { asc, eq, exists, getTableName, inArray, or, sql, type SQL } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import { getDb } from "../../db/client";
import * as t from "../../db/schema";
import { type CmsAuditEntry, recordCmsAudit, recordCmsAudits } from "../admin/audit";
import { removeR2Object } from "../media/assets";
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
  zone: [t.zones, t.programZones, t.programZones.zoneId],
  country: [t.countries, t.programCountries, t.programCountries.targetId],
  destination: [t.destinations, t.programs, t.programs.destinationId],
  category: [t.categories, t.programs, t.programs.categoryId],
  airline: [t.airlines, t.programAirlines, t.programAirlines.targetId],
  hotelCategory: [t.hotelCategories, null, null],
  // Spec 009 §6: programs.origin is free text.
  origin: [t.origins, null, null],
  cruiseLine: [t.cruiseLines, t.programs, t.programs.cruiseLineId],
  tour: [t.tourCatalog, t.programOptionalTours, t.programOptionalTours.tourId],
  // Spec 005 R7: deleting a banner keeps its media assets (cascade() adds its slides).
  banner: [t.banners, null, null],
} as const;
const PROGRAM_PARTS = [t.departures, t.programRates, t.supplements, t.itineraryDays, t.programListItems, t.programHotels, t.optionalTours,
  t.programCountries, t.programZones, t.programOptionalTours, t.programCardPromotions, t.programAirlines] as const;
// Operations records have restricted foreign keys. Only the baseline operation row can be removed with a departure.
const OPERATION_RECORDS = [t.bookings, t.quotaMovements, t.operationDeadlines, t.operationNotes, t.operationAttachments] as const;

async function hasOperationRecords(tx: Tx, where: (column: AnyPgColumn) => SQL) {
  const references = OPERATION_RECORDS.map((table) => exists(
    tx.select({ id: table.departureId }).from(table).where(where(table.departureId)),
  ));
  const { rows: [result] } = await tx.execute<{ blocked: boolean }>(sql`select ${or(...references)} as blocked`);
  return result.blocked;
}

const ENTITIES = ["program", "departure", "mediaAsset", ...(Object.keys(LEAVES) as (keyof typeof LEAVES)[])] as const;
export type Entity = (typeof ENTITIES)[number];
type Root = typeof t.programs | typeof t.departures | typeof t.mediaAssets | (typeof LEAVES)[keyof typeof LEAVES][0];
const ROOTS = { program: t.programs, departure: t.departures, mediaAsset: t.mediaAssets, ...Object.fromEntries(Object.entries(LEAVES).map(([k, v]) => [k, v[0]])) } as Record<Entity, Root>;

async function recordDeletion(tx: Tx, entity: Entity, id: string, actor: string, counts: Cascade) {
  const root = ROOTS[entity];
  const fields: string[] = [];
  if (entity === "program") {
    if (counts.departures) fields.push("departures");
    if (PROGRAM_PARTS.some((table) => table !== t.departures && counts[getTableName(table)]) || counts.program_related) fields.push("blocks");
    const [resources] = await tx.select({
      media: exists(tx.select({ id: t.programMedia.id }).from(t.programMedia).where(eq(t.programMedia.programId, id))),
      downloads: exists(tx.select({ programId: t.programDownloads.programId }).from(t.programDownloads).where(eq(t.programDownloads.programId, id))),
    }).from(t.programs).where(eq(t.programs.id, id));
    if (resources.media) fields.push("media");
    if (resources.downloads) fields.push("downloads");
  } else if (entity === "banner" && counts.banner_slides) fields.push("slides");
  let auditEntity: CmsAuditEntry["entity"] = "catalog";
  let title: SQL | undefined;
  if (entity === "program" || entity === "departure" || entity === "banner") auditEntity = entity;
  else if (entity === "mediaAsset") auditEntity = "media";
  else {
    if (entity === "promotion") auditEntity = "promotion";
    title = sql`name`;
  }
  const record = title
    ? (await tx.select({ title: sql<string>`${title}` }).from(root).where(eq(root.id, id)))[0]?.title
    : undefined;
  await recordCmsAudit(tx, { entity: auditEntity, entityId: id, actor, action: "baja", record, summary: { fields } });
}

/**
 * What deleting `id` removes and the version it was counted at (013: promotions and banners, ADR-005); null if it does not
 * exist or is still in use. Locks the row when `lock` is set.
 */
async function cascade(tx: Tx, entity: Entity, id: string, lock: boolean): Promise<{ counts: Cascade; version: number | null } | null> {
  const root = ROOTS[entity];
  const version = entity === "promotion" ? t.promotions.version : entity === "banner" ? t.banners.version : sql<null>`null`;
  const query = tx.select({ id: root.id, version }).from(root).where(eq(root.id, id));
  const [row] = await (lock ? query.for("update") : query);
  if (!row) return null;
  const counts: Cascade = { [getTableName(root)]: 1 };
  if (entity === "program") {
    // Block new Operations records and quota changes between counting and deleting.
    if (lock) await tx.select({ id: t.departures.id }).from(t.departures)
      .where(eq(t.departures.programId, id)).orderBy(asc(t.departures.id)).for("update");
    const ownDepartures = tx.select({ id: t.departures.id }).from(t.departures).where(eq(t.departures.programId, id));
    if (await hasOperationRecords(tx, (column) => inArray(column, ownDepartures))) return null;
    for (const part of PROGRAM_PARTS) counts[getTableName(part)] = await tx.$count(part, eq(part.programId, id));
    counts[getTableName(t.quotaHistory)] = await tx.$count(t.quotaHistory, inArray(t.quotaHistory.departureId, ownDepartures));
    // Spec 009 §6: related links cascade from both sides; the program row lock above keeps new links out (their FK needs it).
    const related = t.programRelated;
    counts[getTableName(related)] = await tx.$count(related, or(eq(related.programId, id), eq(related.relatedId, id)));
  } else if (entity === "departure") {
    if (await hasOperationRecords(tx, (column) => eq(column, id))) return null;
    counts[getTableName(t.quotaHistory)] = await tx.$count(t.quotaHistory, eq(t.quotaHistory.departureId, id));
  } else if (entity === "banner") {
    // Spec 013 R2: its carrusel slides cascade; updateBanner locks the same row, so they cannot change before the DELETE.
    counts[getTableName(t.bannerSlides)] = await tx.$count(t.bannerSlides, eq(t.bannerSlides.bannerId, id));
  } else if (entity === "mediaAsset") {
    // Spec 005 R7 and 013 R2: in use by a program, a banner, its mobile art or a slide (FK RESTRICT, held off by the row lock)
    // or a flag or logo key.
    const key = tx.select({ key: t.mediaAssets.objectKey }).from(t.mediaAssets).where(eq(t.mediaAssets.id, id));
    const references = [[t.programMedia, eq(t.programMedia.mediaAssetId, id)], [t.banners, eq(t.banners.mediaAssetId, id)],
      [t.banners, eq(t.banners.mobileMediaAssetId, id)], [t.bannerSlides, eq(t.bannerSlides.mediaAssetId, id)],
      [t.tourCatalog, eq(t.tourCatalog.mediaAssetId, id)], [t.countries, inArray(t.countries.flagKey, key)], [t.airlines, inArray(t.airlines.logoKey, key)]] as const;
    const blocked = references.map(([table, where]) => exists(tx.select({ id: table.id }).from(table).where(where)));
    const { rows: [result] } = await tx.execute<{ blocked: boolean }>(sql`select ${or(...blocked)} as blocked`);
    if (result.blocked) return null;
  } else {
    if (entity === "promotion" && await tx.$count(t.programCardPromotions, eq(t.programCardPromotions.promotionId, id))) return null;
    const [, users, column] = LEAVES[entity];
    if (users && column && (await tx.$count(users, eq(column, id))) > 0) return null;
  }
  return { counts, version: row.version };
}

// An edit between preview and confirmation changes the version, so the token no longer matches (T3a P1).
const versionKey = (id: string, version: number | null) => (version === null ? id : `${id}@${version}`);

// R8 evidence that the count was issued by previewDelete for this Administrador and entity: an HMAC only the server can make.
// Key derived from DATABASE_URL (server-only secret; T6 adds no configuration).
const sign = (actor: string, entity: Entity, id: string, counts: Cascade) =>
  createHmac("sha256", Buffer.from(hkdfSync("sha256", process.env.DATABASE_URL ?? "", "", "megatravel/delete-preview", 32)))
    .update(JSON.stringify([actor, entity, id, Object.entries(counts).sort(([a], [b]) => a.localeCompare(b))]))
    .digest("base64url");

export type Confirmation = { counts: Cascade; token: string };

// The token is `<version>.<hmac>` (no version for unversioned entities), so confirmDelete checks the HMAC before any lock (api.md §5).
const TOKEN = /^([1-9]\d{0,9})?\.([\w-]{43})$/;

/** Step 1: the count to show and to repeat (with its token) in confirmDelete. Writes nothing. */
export async function previewDelete(entity: Entity, id: string, actor: string) {
  const found = await getDb().transaction((tx) => cascade(tx, entity, id, false));
  return found ? { counts: found.counts, token: `${found.version ?? ""}.${sign(actor, entity, versionKey(id, found.version), found.counts)}` } : CONFLICT;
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

/** The version a well-formed token of this actor's preview was signed at (null when unversioned); undefined when it is not one. */
function signedVersion(actor: string, entity: Entity, id: string, { counts, token }: Confirmation) {
  const match = TOKEN.exec(token);
  const version = match?.[1] ? Number(match[1]) : null;
  return match && signed(actor, entity, versionKey(id, version), { counts, token: match[2] }) ? version : undefined;
}

/** Step 2: deletes in one transaction only if the token is this actor's preview of the current version and count. */
export async function confirmDelete(entity: Entity, id: string, confirmation: Confirmation, actor: string) {
  // api.md §5 step 2: the token is checked first; a forged one is a conflict without taking any lock.
  const version = signedVersion(actor, entity, id, confirmation);
  if (version === undefined) return CONFLICT;
  const result = await getDb().transaction(async (tx) => {
    const found = await cascade(tx, entity, id, true);
    if (!found || found.version !== version || !sameCounts(found.counts, confirmation.counts)) return CONFLICT;
    const { counts } = found;
    await recordDeletion(tx, entity, id, actor, counts);
    if (entity === "program") {
      const ownDepartures = await tx.select({ id: t.departures.id }).from(t.departures).where(eq(t.departures.programId, id));
      const ids = ownDepartures.map(({ id: departureId }) => departureId);
      await recordCmsAudits(tx, ids.map((entityId) => ({ entity: "departure", entityId, actor, action: "baja" })));
      await tx.delete(t.departureOperations).where(inArray(t.departureOperations.departureId, ids));
    } else if (entity === "departure") {
      await tx.delete(t.departureOperations).where(eq(t.departureOperations.departureId, id));
    }
    const [{ key } = { key: null }] = await tx.delete(ROOTS[entity]).where(eq(ROOTS[entity].id, id))
      .returning({ key: entity === "mediaAsset" ? t.mediaAssets.objectKey : sql<null>`null` });
    return { deleted: counts, key };
  });
  if ("error" in result) return result;
  // Spec 005 R7: R2 only after the DELETE commits and its connection is back in the pool (bounded, an orphan is logged).
  // confirmVideoUpload cannot register the key again: its single-use ticket was consumed when the row was created.
  if (result.key) await removeR2Object(result.key);
  return { deleted: result.deleted };
}

// Spec 009 R6 «Eliminar» en lote (R13: only the Administrador, callers check): same two steps over 1+ departures at the versions shown.
// The token covers every id@version, so a version that changes after the preview is a conflict too.
const batchKey = (targets: Target[]) => targets.map(({ id, version }) => `${id}@${version}`).sort().join(",");

/** Locks the targets (ADR-005 version check) and adds up their cascades; null (conflict) if any is missing or stale. */
async function batchCascade(tx: Tx, targets: Target[]): Promise<Cascade | null> {
  if (!(await lock(tx, targets))) return null;
  const total: Cascade = {};
  for (const { id } of targets) {
    const found = await cascade(tx, "departure", id, false);
    if (!found) return null;
    for (const [table, n] of Object.entries(found.counts)) total[table] = (total[table] ?? 0) + n;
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
    const ids = targets.map(({ id }) => id);
    await recordCmsAudits(tx, ids.map((entityId) => ({ entity: "departure", entityId, actor, action: "baja" })));
    await tx.delete(t.departureOperations).where(inArray(t.departureOperations.departureId, ids));
    await tx.delete(t.departures).where(inArray(t.departures.id, ids));
    return { deleted: counts };
  });
}

export const isEntity = (value: unknown): value is Entity => ENTITIES.includes(value as Entity);
