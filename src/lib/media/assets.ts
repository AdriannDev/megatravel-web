import { randomUUID } from "node:crypto";
import { and, arrayContains, desc, eq, gt, ilike, lte, ne, or, sql } from "drizzle-orm";
import { getDb } from "../../db/client";
import { mediaAssets, mediaVideoUploads as tickets } from "../../db/schema";
import { recordCmsAudit } from "../admin/audit";
import { embedProvider, visualResource } from "../content/embed";
import { type ContentError, VALIDATION, isId } from "../content/programs";
import { optimizeImage } from "./optimize";
import { type MediaFolder, isMediaFolder } from "./rules";
import { VIDEO_MAX_BYTES, boundedR2, createVideoUploadUrl, deleteMediaObject, headAndSniffObject, publicMediaUrl, putMediaObject } from "./storage";
import type { VideoMime } from "./validate";

// Server-only. Spec 005 R2 and R3 (§6 assets.ts). Callers check media.write first, and banners.write for the `banners` folder.

export const IMAGE_MAX_BYTES = 10 * 1024 * 1024;
const STORAGE_ERROR = { error: "storage" } as const;
const VIDEO_EXTENSIONS: Record<VideoMime, string> = { "video/mp4": "mp4", "video/webm": "webm" };
const isVideoMime = (value: unknown): value is VideoMime => value === "video/mp4" || value === "video/webm";
const isFolder = (value: unknown): value is MediaFolder => typeof value === "string" && isMediaFolder(value);

/** `{env}` of every key: Railway's environment name (`develop`, `production`), `local` outside Railway. */
const mediaEnv = () => process.env.RAILWAY_ENVIRONMENT_NAME?.trim().toLowerCase() || "local";
const record = (raw: unknown) => (typeof raw === "object" && raw !== null && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {});
const text = (value: unknown, min: number, max: number) =>
  typeof value === "string" && value.trim().length >= min && value.trim().length <= max ? value.trim() : null;
/** Up to 15 distinct lowercase tags of 1–40 characters, from an array, a JSON array or CSV; null when malformed. */
function parseTags(raw: unknown): string[] | null {
  const json = (value: string) => { try { return JSON.parse(value) as unknown; } catch { return null; } };
  const list = typeof raw === "string" ? (raw.trim().startsWith("[") ? json(raw) : raw.split(",")) : raw;
  if (!Array.isArray(list) || list.some((tag) => typeof tag !== "string")) return null;
  const tags = [...new Set((list as string[]).map((tag) => tag.trim().toLowerCase()).filter(Boolean))];
  return tags.length <= 15 && tags.every((tag) => tag.length <= 40) ? tags : null;
}
type Meta = { title: string; alt?: string; tags?: string[] };
/** title 1–160 (required unless `partial`), alt 0–240 and tags; a partial edit needs at least one of them. */
function parseMeta(raw: Record<string, unknown>, partial: boolean): Partial<Meta> | null {
  const meta: Partial<Meta> = {};
  if (!partial || raw.title !== undefined) meta.title = text(raw.title, 1, 160) ?? undefined;
  if (raw.alt !== undefined) meta.alt = text(raw.alt, 0, 240) ?? undefined;
  if (raw.tags !== undefined) meta.tags = parseTags(raw.tags) ?? undefined;
  const given = ["title", "alt", "tags"].filter((key) => key in meta);
  return given.some((key) => meta[key as keyof Meta] === undefined) || given.length === 0 ? null : meta;
}
type Asset = typeof mediaAssets.$inferSelect;
const view = ({ id, folder, kind, source, objectKey, externalUrl, mimeType, bytes, width, height, title, alt, tags }: Asset) => ({
  id, folder, kind, source, objectKey, externalUrl, url: objectKey === null ? externalUrl : publicMediaUrl(objectKey), mimeType, bytes, width, height, title, alt, tags,
});
type Tx = Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0];
function insert(values: typeof mediaAssets.$inferInsert, actor: string, transaction?: Tx) {
  const write = async (tx: Tx) => {
    const [asset] = await tx.insert(mediaAssets).values({ ...values, createdBy: actor, updatedBy: actor }).returning();
    const result = view(asset);
    await recordCmsAudit(tx, { entity: "media", entityId: asset.id, actor, action: "alta", record: asset.title,
      summary: { fields: ["title", "alt", "tags"] } });
    return result;
  };
  return transaction ? write(transaction) : getDb().transaction(write);
}
/** R2: validated (≤ 10 MB, magic bytes, ≤ 40 MP), optimised WebP at `{env}/{folder}/{uuid}.webp`, then its row. */
export async function uploadImage(file: Uint8Array, folder: unknown, raw: unknown, actor: string) {
  const meta = parseMeta(record(raw), false);
  if (!meta || !isFolder(folder) || file.byteLength > IMAGE_MAX_BYTES) return VALIDATION;
  const image = await optimizeImage(file, folder);
  if (!image) return VALIDATION;
  const objectKey = `${mediaEnv()}/${folder}/${randomUUID()}.webp`;
  if (!(await putMediaObject(objectKey, image.data, "image/webp").then(() => true, () => false))) return STORAGE_ERROR;
  const { width, height, bytes, sha256 } = image;
  return insert({ title: meta.title!, ...meta, folder, kind: "image", source: "r2", objectKey, mimeType: "image/webp", bytes, width, height, sha256 }, actor).catch(async (error: unknown) => {
    await deleteMediaObject(objectKey).catch(() => undefined);
    throw error;
  });
}

/**
 * R3 step 1: presigned PUT (300 s) for `{env}/{folder}/{uuid}.{mp4|webm}`, registered as a single-use ticket for 30 min.
 * The browser must send exactly `requiredHeaders` (`Content-Type`, `Content-Length` and `If-None-Match: *`, all signed);
 * an HTTP 412 answer means the object already exists, so the client confirms it instead of uploading again.
 */
export async function requestVideoUpload(raw: unknown, actor: string) {
  const { folder, mimeType, bytes } = record(raw);
  if (!isFolder(folder) || !isVideoMime(mimeType) || !Number.isInteger(bytes) || (bytes as number) < 1 || (bytes as number) > VIDEO_MAX_BYTES)
    return VALIDATION;
  await getDb().delete(tickets).where(lte(tickets.expiresAt, sql`now()`));
  const objectKey = `${mediaEnv()}/${folder}/${randomUUID()}.${VIDEO_EXTENSIONS[mimeType]}`;
  const uploadUrl = await createVideoUploadUrl(objectKey, mimeType, bytes as number);
  await getDb().insert(tickets).values({ objectKey, folder, mimeType, bytes: bytes as number, expiresAt: sql`now() + interval '30 minutes'`, createdBy: actor });
  const requiredHeaders = { "Content-Type": mimeType, "Content-Length": String(bytes), "If-None-Match": "*" };
  return { objectKey, uploadUrl, expiresInSeconds: 300, requiredHeaders, alreadyExistsStatus: 412 };
}

/** R3/R7: deletes an object outside any database work, within 10 s; a failure leaves an orphan, logged for later cleanup. */
export const removeR2Object = (objectKey: string) =>
  boundedR2((signal) => deleteMediaObject(objectKey, signal)).catch((error: unknown) => {
    const name = String((error as { name?: unknown } | null)?.name ?? "Error").replace(/[^\w.-]/g, "");
    console.error(`media_r2_delete_orphan key=${objectKey} error=${name || "Error"}`);
  });

/**
 * R3 step 2: only this actor's live ticket can be confirmed, and only once. HeadObject + first 64 bytes must match the
 * ticket's type and size; otherwise the ticket is burnt and the object deleted. No connection or lock is held during R2.
 */
export async function confirmVideoUpload(raw: unknown, actor: string) {
  const input = record(raw), { objectKey, folder } = input, meta = parseMeta(input, false);
  if (!meta || !isFolder(folder) || typeof objectKey !== "string") return VALIDATION;
  const live = and(eq(tickets.objectKey, objectKey), eq(tickets.folder, folder), eq(tickets.createdBy, actor), gt(tickets.expiresAt, sql`now()`));
  const [ticket] = await getDb().select().from(tickets).where(live);
  if (!ticket) return VALIDATION;
  const object = await boundedR2((signal) => headAndSniffObject(objectKey, signal));
  if (!object) return VALIDATION; // not uploaded yet: the ticket stays until it expires
  const { mime, contentType, bytes } = object;
  if (mime !== ticket.mimeType || contentType !== mime || bytes !== ticket.bytes) {
    // Burn first, so the 300 s PUT URL cannot refill the key; delete only if this call burnt it.
    if ((await getDb().delete(tickets).where(live).returning()).length > 0) await removeR2Object(objectKey);
    return VALIDATION;
  }
  return getDb().transaction(async (tx) => {
    if ((await tx.delete(tickets).where(live).returning()).length === 0) return VALIDATION; // consumed or expired meanwhile
    return insert({ title: meta.title!, ...meta, folder, kind: "video", source: "r2", objectKey, mimeType: ticket.mimeType, bytes }, actor, tx);
  });
}

/** R3: YouTube or Vimeo HTTPS link (visualResource), stored as its embed URL; nothing goes to R2. */
export async function createExternalVideo(raw: unknown, actor: string) {
  const input = record(raw), meta = parseMeta(input, false);
  const resource = typeof input.externalUrl === "string" ? visualResource(input.externalUrl) : undefined;
  const provider = resource && !resource.mp4 ? embedProvider(resource) : null;
  if (!meta || !isFolder(input.folder) || (provider !== "YouTube" && provider !== "Vimeo")) return VALIDATION;
  const values = { title: meta.title!, ...meta, folder: input.folder, kind: "video", source: "external", externalUrl: resource!.preview } as const;
  return { ...(await insert({ ...values, mimeType: "text/html", bytes: 0 }, actor)), provider };
}

/** Edits title, alt and tags; without `canBanners` (banners.write) `banners` is out of scope, so a banner and a missing id look alike. */
export async function updateMediaAsset(raw: unknown, actor: string, canBanners: boolean): Promise<ContentError | { id: string }> {
  const input = record(raw), meta = parseMeta(input, true);
  if (!meta || !isId(input.id)) return VALIDATION;
  const scope = and(eq(mediaAssets.id, input.id), canBanners ? undefined : ne(mediaAssets.folder, "banners"));
  return getDb().transaction(async (tx) => {
    const [found] = await tx.update(mediaAssets).set({ ...meta, updatedBy: actor }).where(scope)
      .returning({ id: mediaAssets.id, title: mediaAssets.title });
    if (!found) return { error: canBanners ? "conflict" : "forbidden" };
    await recordCmsAudit(tx, { entity: "media", entityId: found.id, actor, action: "cambio",
      record: found.title, summary: { fields: Object.keys(meta) } });
    return { id: found.id };
  });
}

/** Library listing, newest first, by folder and a search over the title or an exact tag. */
export async function listMediaAssets(folder?: MediaFolder, search = "") {
  const term = search.trim().toLowerCase();
  const matches = term ? or(ilike(mediaAssets.title, `%${term.replace(/[\\%_]/g, "\\$&")}%`), arrayContains(mediaAssets.tags, [term])) : undefined;
  const rows = await getDb().select().from(mediaAssets).where(and(folder && eq(mediaAssets.folder, folder), matches)).orderBy(desc(mediaAssets.createdAt)).limit(200);
  return rows.map(view);
}
