import { TransactionRollbackError, and, desc, eq, inArray, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "../../db/client";
import { bannerSlot, banners, mediaAssets, settings } from "../../db/schema";
import { PUBLIC_CATALOG_TAG } from "../content/cache";
import type { ContentState } from "../content/rules";
import { type ContentError, VALIDATION, isId, isVersion } from "../content/programs";
import { addDays, hoursSince } from "../content/time";
import { type BannerSlot, visibleBanners } from "./rules";
import { publicMediaUrl } from "./storage";
import { safeLinkUrl } from "./validate";

// Server-only. Spec 005 R5 (ADR-005). Callers check banners.write / banners.state first (permissions.ts).

const CONFLICT: ContentError = { error: "conflict" };
const STATES: readonly ContentState[] = ["borrador", "publicado", "retirado"];

export type BannerInput = Pick<typeof banners.$inferInsert, "slot" | "title" | "subtitle" | "mediaAssetId" | "linkUrl" | "countdownEndsAt" | "startsOn" | "endsOn" | "position"> & { mediaAssetId: string };
export type ReorderItem = { id: string; version: number; position: number };

export const isBannerSlot = (value: unknown): value is BannerSlot => (bannerSlot.enumValues as readonly unknown[]).includes(value);
export const isBannerState = (value: unknown): value is ContentState => STATES.includes(value as ContentState);
const isDate = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && addDays(value, 0) === value;
const isPosition = (value: unknown): value is number => isVersion(value);
const text = (value: unknown, max: number) => (typeof value === "string" && value.trim().length <= max ? value.trim() : null);
// ISO 8601 instant with a real date and an explicit offset, so the result never depends on the server TZ.
const ISO_INSTANT = /^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):[0-5]\d(:[0-5]\d(\.\d{1,3})?)?(Z|[+-](0\d|1[0-3]):[0-5]\d|[+-]14:00)$/;
const instant = (value: unknown) => {
  const match = typeof value === "string" ? ISO_INSTANT.exec(value) : null;
  return match && isDate(match[1]) ? new Date(match[0]) : null;
};
export const asRecord = (raw: unknown): Record<string, unknown> => (typeof raw === "object" && raw !== null && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {});

/** R5: every editable field, no others. Safe link (https:// or /...), startsOn <= endsOn, countdown only in inicio_grilla. */
export function parseBannerInput(raw: unknown): BannerInput | null {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return null;
  const { slot, title, subtitle = null, mediaAssetId, linkUrl = null, countdownEndsAt = null, startsOn = null, endsOn = null, position = 1, ...rest } =
    raw as Record<string, unknown>;
  const cleanTitle = text(title, 160);
  const cleanSubtitle = subtitle === null ? "" : text(subtitle, 240);
  const link = linkUrl === null || linkUrl === "" ? null : safeLinkUrl(typeof linkUrl === "string" ? linkUrl : null);
  const countdown = countdownEndsAt === null ? null : instant(countdownEndsAt);
  if (Object.keys(rest).length > 0 || !isBannerSlot(slot) || !cleanTitle || cleanSubtitle === null || !isId(mediaAssetId) || !isPosition(position)) return null;
  if ((linkUrl !== null && linkUrl !== "" && !link) || (countdownEndsAt !== null && (!countdown || slot !== "inicio_grilla"))) return null;
  if ((startsOn !== null && !isDate(startsOn)) || (endsOn !== null && !isDate(endsOn)) || (startsOn && endsOn && startsOn > endsOn)) return null;
  return {
    slot, title: cleanTitle, subtitle: cleanSubtitle || null, mediaAssetId: mediaAssetId.toLowerCase(), linkUrl: link,
    countdownEndsAt: countdown, startsOn: startsOn as string | null, endsOn: endsOn as string | null, position,
  };
}

/** Non-empty `{ id, version, position }` items with distinct ids; null when any is malformed. */
export function parseReorderItems(raw: unknown): ReorderItem[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const items = raw.map(asRecord);
  if (!items.every(({ id, version, position }) => isId(id) && isVersion(version) && isPosition(position))) return null;
  const valid = items.map(({ id, version, position }) => ({ id: (id as string).toLowerCase(), version: version as number, position: position as number }));
  return new Set(valid.map(({ id }) => id)).size === valid.length ? valid : null;
}

type Tx = Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0];

// R5: a 16:9 image (1200 × 675) or a promotional video; KEY SHARE blocks its deletion until commit.
async function validAsset(tx: Tx, id: string) {
  const [asset] = await tx.select({ kind: mediaAssets.kind, width: mediaAssets.width, height: mediaAssets.height })
    .from(mediaAssets).where(eq(mediaAssets.id, id)).for("key share");
  return !!asset && (asset.kind === "video" || (asset.width === 1200 && asset.height === 675));
}

/** Creates the banner in `borrador`. */
export function createBanner(input: BannerInput, actor: string) {
  return getDb().transaction(async (tx) => {
    if (!(await validAsset(tx, input.mediaAssetId))) return VALIDATION;
    const [created] = await tx.insert(banners).values({ ...input, createdBy: actor, updatedBy: actor })
      .returning({ id: banners.id, version: banners.version });
    return created;
  });
}

const bump = (actor: string) => ({ updatedBy: actor, version: sql`${banners.version} + 1` });
const current = (id: string, version: number) => and(eq(banners.id, id), eq(banners.version, version));

/** Replaces every editable field; a stale version or missing banner is a conflict (ADR-005), checked before the media. */
export function updateBanner(id: string, version: number, input: BannerInput, actor: string) {
  return getDb().transaction(async (tx) => {
    const [locked] = await tx.select({ id: banners.id }).from(banners).where(current(id, version)).for("update");
    if (!locked) return CONFLICT;
    if (!(await validAsset(tx, input.mediaAssetId))) return VALIDATION;
    const [updated] = await tx.update(banners).set({ ...input, ...bump(actor) }).where(eq(banners.id, id))
      .returning({ id: banners.id, version: banners.version });
    return updated;
  });
}

/** borrador, publicado or retirado; a stale version or missing banner is a conflict. */
export async function setBannerState(id: string, version: number, state: ContentState, actor: string) {
  const [updated] = await getDb().update(banners).set({ state, ...bump(actor) }).where(current(id, version))
    .returning({ id: banners.id, state: banners.state, version: banners.version });
  return updated ?? CONFLICT;
}

/** New positions inside one slot, all or nothing: any banner missing, in another slot or stale is a conflict. */
export function reorderBanners(slot: BannerSlot, items: ReorderItem[], actor: string) {
  return getDb().transaction(async (tx) => {
    // Locks in id order so concurrent reorders of the same banners cannot deadlock (40P01).
    await tx.select({ id: banners.id }).from(banners).where(inArray(banners.id, items.map(({ id }) => id))).orderBy(banners.id).for("update");
    for (const { id, version, position } of items) {
      const updated = await tx.update(banners).set({ position, ...bump(actor) }).where(and(current(id, version), eq(banners.slot, slot)))
        .returning({ id: banners.id });
      if (updated.length === 0) tx.rollback();
    }
    return { updated: items.length };
  }).catch((error: unknown) => {
    if (error instanceof TransactionRollbackError) return CONFLICT;
    throw error;
  });
}

/** R5: published banners active today in settings.timezone, by slot and position (UX R5/R10 A limits), with public media URL. */
export async function getActiveBanners(now: Date = new Date()) {
  const db = getDb();
  const [[config], rows] = await Promise.all([
    db.select({ timezone: settings.timezone }).from(settings),
    db.select({
      id: banners.id, slot: banners.slot, title: banners.title, subtitle: banners.subtitle, linkUrl: banners.linkUrl,
      countdownEndsAt: banners.countdownEndsAt, startsOn: banners.startsOn, endsOn: banners.endsOn, position: banners.position,
      state: banners.state, updatedAt: banners.updatedAt, kind: mediaAssets.kind, objectKey: mediaAssets.objectKey,
      externalUrl: mediaAssets.externalUrl, alt: mediaAssets.alt, width: mediaAssets.width, height: mediaAssets.height,
    }).from(banners).innerJoin(mediaAssets, eq(mediaAssets.id, banners.mediaAssetId)).where(eq(banners.state, "publicado"))
      .orderBy(banners.position, desc(banners.updatedAt), banners.id),
  ]);
  const resolved = rows.flatMap(({ objectKey, externalUrl, kind, alt, width, height, countdownEndsAt, ...banner }) => {
    const url = objectKey === null ? externalUrl : publicMediaUrl(objectKey);
    if (url === null) return [];
    return [{ ...banner, countdownEndsAt: banner.slot === "inicio_grilla" ? countdownEndsAt : null, media: { kind, url, alt, width, height } }];
  });
  return visibleBanners(resolved, { timezone: config?.timezone ?? "America/Lima", now });
}

/**
 * Spec 005 §11.3 (R12): `getActiveBanners` for `/`, cached ≤ 60 s under the public tag. No arguments, so no `Date` in the
 * cache key: the instant is read through time.ts, like `loadPublishedCatalogSnapshot`.
 */
export async function getPublicActiveBanners() {
  "use cache";
  cacheTag(PUBLIC_CATALOG_TAG);
  cacheLife({ stale: 30, revalidate: 60, expire: 60 });
  return getActiveBanners(new Date(Math.round(hoursSince(new Date(0)) * 3_600_000)));
}
