import { type SQL, TransactionRollbackError, and, desc, eq, inArray, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "../../db/client";
import { bannerSlides, bannerSlot, banners, mediaAssets, popupFormat, popupFrequency, popupKind, settings } from "../../db/schema";
import { recordCmsAudit, recordCmsAudits } from "../admin/audit";
import { PUBLIC_CATALOG_TAG } from "../content/cache";
import type { ContentState } from "../content/rules";
import { type ContentError, VALIDATION, isId, isVersion } from "../content/programs";
import { addDays, endOfDayIn, hoursSince } from "../content/time";
import { type BannerSlot, visibleBanners } from "./rules";
import { publicMediaUrl } from "./storage";
import { safeLinkUrl } from "./validate";

// Server-only. Spec 005 R5 and 013 R2 (ADR-005). Callers check banners.write / banners.state first (permissions.ts).

const CONFLICT: ContentError = { error: "conflict" };
const STATES: readonly ContentState[] = ["borrador", "publicado", "retirado"];

export type SlideInput = Pick<typeof bannerSlides.$inferInsert, "mediaAssetId" | "eyebrow" | "title" | "message" | "linkUrl" | "buttonLabel">;
export type BannerInput = Pick<typeof banners.$inferInsert, "slot" | "alt" | "title" | "subtitle" | "mediaAssetId" | "mobileMediaAssetId" | "linkUrl"
  | "eyebrow" | "buttonLabel" | "countdownEnabled" | "popupFormat" | "popupKind" | "popupFrequency" | "popupDelaySeconds"
  | "startsOn" | "endsOn" | "position"> & { slides: SlideInput[]; countdownEndsAt?: Date | string | null };
export type ReorderItem = { id: string; version: number; position: number };

const oneOf = <T extends string>(values: readonly T[], value: unknown): value is T => (values as readonly unknown[]).includes(value);
export const isBannerSlot = (value: unknown): value is BannerSlot => oneOf(bannerSlot.enumValues, value);
export const isBannerState = (value: unknown): value is ContentState => STATES.includes(value as ContentState);
const isDate = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && addDays(value, 0) === value;
const isPosition = (value: unknown): value is number => isVersion(value);
const text = (value: unknown, max: number) => (typeof value === "string" && value.trim().length <= max ? value.trim() : null);
/** Trimmed text up to `max`; null when absent or blank, undefined when invalid. */
const optionalText = (value: unknown, max: number) => {
  const clean = value === null || value === undefined ? "" : text(value, max);
  return clean === null ? undefined : clean || null;
};
/** Safe link (https:// or /...); null when absent, undefined when unsafe. */
const optionalLink = (value: unknown) => (value === null || value === undefined || value === "" ? null : safeLinkUrl(typeof value === "string" ? value : null) ?? undefined);
const optionalId = (value: unknown) => (value === null || value === undefined ? null : isId(value) ? value.toLowerCase() : undefined);
const COUNTDOWN_TIME = /^(\d{4}-\d{2}-\d{2})T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?(Z|[+-](?:0\d|1[0-3]):[0-5]\d|[+-]14:00)?$/;
const parseCountdown = (value: unknown) => {
  const match = typeof value === "string" ? COUNTDOWN_TIME.exec(value) : null;
  if (!match || !isDate(match[1])) return undefined;
  return match[2] ? new Date(match[0]) : match[0];
};
const agencyTimezone = sql`coalesce((select ${settings.timezone} from ${settings}), 'America/Lima')`;
const storedCountdown = (value: BannerInput["countdownEndsAt"]) =>
  typeof value === "string" ? sql`(${value}::timestamp at time zone ${agencyTimezone})` : value;
export const asRecord = (raw: unknown): Record<string, unknown> => (typeof raw === "object" && raw !== null && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {});

/** 013 R2: one carrusel slide; its image is required. */
function parseSlide(raw: unknown): SlideInput | null {
  const { mediaAssetId, eyebrow, title, message, linkUrl, buttonLabel, ...rest } = asRecord(raw);
  const slide = { mediaAssetId: optionalId(mediaAssetId), eyebrow: optionalText(eyebrow, 60), title: optionalText(title, 160),
    message: optionalText(message, 240), linkUrl: optionalLink(linkUrl), buttonLabel: optionalText(buttonLabel, 40) };
  return Object.keys(rest).length === 0 && slide.mediaAssetId && Object.values(slide).every((value) => value !== undefined) ? (slide as SlideInput) : null;
}

/**
 * 005 R5 and 013 R2 (api.md §5): every editable field, no others. Safe links, startsOn <= endsOn; eyebrow and button in the catalog-end slots
 * and popup texto; countdown in fin_catalogo_contador (omitted countdownEnabled = countdownEndsAt set);
 * popup settings only in popup; a carrusel has exactly 3 slides and no own media.
 */
export function parseBannerInput(raw: unknown): BannerInput | null {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return null;
  const { slot, alt, title, subtitle, mediaAssetId, mobileMediaAssetId, linkUrl, eyebrow, buttonLabel, countdownEnabled, countdownEndsAt = null,
    popupFormat: format, popupKind: kind, popupFrequency: frequency, popupDelaySeconds: delay, slides = [], startsOn = null, endsOn = null,
    position = 1, ...rest } = raw as Record<string, unknown>;
  if (Object.keys(rest).length > 0 || !isBannerSlot(slot) || !isPosition(position) || !Array.isArray(slides)) return null;
  const popup = slot === "popup";
  const popupFields = popup
    ? { popupFormat: format ?? "texto", popupFrequency: frequency ?? "sesion", popupDelaySeconds: delay ?? 2 }
    : { popupFormat: format ?? null, popupFrequency: frequency ?? null, popupDelaySeconds: delay ?? null };
  const texto = popup && popupFields.popupFormat === "texto";
  const popupKindValue = kind ?? (texto ? "promocion" : null);
  if (popup ? !oneOf(popupFormat.enumValues, popupFields.popupFormat) || !oneOf(popupFrequency.enumValues, popupFields.popupFrequency)
    || !Number.isInteger(popupFields.popupDelaySeconds) || (popupFields.popupDelaySeconds as number) < 0 || (popupFields.popupDelaySeconds as number) > 60
    : Object.values(popupFields).some((value) => value !== null)) return null;
  if (texto ? !oneOf(popupKind.enumValues, popupKindValue) : popupKindValue !== null) return null;
  const editorial = slot === "fin_catalogo" || slot === "fin_catalogo_contador" || texto;
  const counts = slot === "fin_catalogo_contador";
  const carrusel = popupFields.popupFormat === "carrusel";
  const parsedSlides = slides.map(parseSlide);
  const fields = {
    alt: text(alt, 160), title: optionalText(title, 160), subtitle: optionalText(subtitle, 240), mediaAssetId: optionalId(mediaAssetId),
    mobileMediaAssetId: optionalId(mobileMediaAssetId), linkUrl: optionalLink(linkUrl), eyebrow: optionalText(eyebrow, 60),
    buttonLabel: optionalText(buttonLabel, 40), countdownEndsAt: countdownEndsAt === null ? null : parseCountdown(countdownEndsAt),
    countdownEnabled: countdownEnabled ?? countdownEndsAt !== null,
  };
  if (!fields.alt || Object.values(fields).some((value) => value === undefined) || typeof fields.countdownEnabled !== "boolean") return null;
  if (!editorial && (fields.eyebrow !== null || fields.buttonLabel !== null)) return null;
  if ((fields.countdownEnabled || fields.countdownEndsAt !== null) && !counts) return null;
  if (fields.countdownEnabled && fields.countdownEndsAt === null && endsOn === null) return null;
  if (carrusel ? fields.mediaAssetId !== null || fields.mobileMediaAssetId !== null || parsedSlides.length !== 3 || parsedSlides.includes(null)
    : parsedSlides.length > 0 || (fields.mediaAssetId === null && !texto)) return null;
  if ((startsOn !== null && !isDate(startsOn)) || (endsOn !== null && !isDate(endsOn)) || (startsOn && endsOn && startsOn > endsOn)) return null;
  return {
    ...fields, ...popupFields, slot, alt: fields.alt, popupKind: popupKindValue,
    slides: parsedSlides as SlideInput[], startsOn: startsOn as string | null, endsOn: endsOn as string | null, position,
  } as BannerInput;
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

// 013 R2 / D2(a): any image, or a video except in solo_imagen, the mobile art and slides. Locked FOR KEY SHARE in id order
// so concurrent saves cannot deadlock and no asset can be deleted until commit.
async function validAssets(tx: Tx, input: BannerInput) {
  const imageOnly = new Map<string, boolean>();
  const add = (id: string | null | undefined, strict: boolean) => id && imageOnly.set(id, strict || (imageOnly.get(id) ?? false));
  add(input.mediaAssetId, input.popupFormat === "solo_imagen");
  add(input.mobileMediaAssetId, true);
  for (const { mediaAssetId } of input.slides) add(mediaAssetId, true);
  if (imageOnly.size === 0) return true;
  const found = await tx.select({ id: mediaAssets.id, kind: mediaAssets.kind }).from(mediaAssets)
    .where(inArray(mediaAssets.id, [...imageOnly.keys()])).orderBy(mediaAssets.id).for("key share");
  return found.length === imageOnly.size && found.every(({ id, kind }) => kind === "image" || !imageOnly.get(id));
}

const insertSlides = async (tx: Tx, bannerId: string, slides: SlideInput[], actor: string) => {
  if (slides.length > 0) await tx.insert(bannerSlides).values(slides.map((slide, index) => ({ ...slide, bannerId, position: index + 1, createdBy: actor, updatedBy: actor })));
};

/** Creates the banner in `borrador` with its slides, all or nothing. */
export function createBanner({ slides, ...input }: BannerInput, actor: string) {
  return getDb().transaction(async (tx) => {
    if (!(await validAssets(tx, { ...input, slides }))) return VALIDATION;
    const [created] = await tx.insert(banners).values({ ...input, countdownEndsAt: storedCountdown(input.countdownEndsAt), createdBy: actor, updatedBy: actor })
      .returning({ id: banners.id, version: banners.version });
    await insertSlides(tx, created.id, slides, actor);
    await recordCmsAudit(tx, { entity: "banner", entityId: created.id, actor, action: "alta",
      summary: { fields: [...Object.keys(input), ...(slides.length ? ["slides"] : [])] } });
    return created;
  });
}

const bump = (actor: string) => ({ updatedBy: actor, version: sql`${banners.version} + 1` });
const current = (id: string, version: number) => and(eq(banners.id, id), eq(banners.version, version));

/** Replaces every editable field and the slides; a stale version or missing banner is a conflict (ADR-005), checked before the media. */
export function updateBanner(id: string, version: number, { slides, ...input }: BannerInput, actor: string) {
  return getDb().transaction(async (tx) => {
    const [locked] = await tx.select({ id: banners.id }).from(banners).where(current(id, version)).for("update");
    if (!locked) return CONFLICT;
    if (!(await validAssets(tx, { ...input, slides }))) return VALIDATION;
    const [updated] = await tx.update(banners).set({ ...input, countdownEndsAt: storedCountdown(input.countdownEndsAt), ...bump(actor) })
      .where(eq(banners.id, id))
      .returning({ id: banners.id, version: banners.version });
    // The slides are replaced as a whole, so leaving carrusel drops them.
    await tx.delete(bannerSlides).where(eq(bannerSlides.bannerId, id));
    await insertSlides(tx, id, slides, actor);
    await recordCmsAudit(tx, { entity: "banner", entityId: id, actor, action: "cambio",
      summary: { fields: [...Object.keys(input), "slides"] } });
    return updated;
  });
}

/** borrador, publicado or retirado; a stale version or missing banner is a conflict. */
export function setBannerState(id: string, version: number, state: ContentState, actor: string) {
  return getDb().transaction(async (tx) => {
    const [updated] = await tx.update(banners).set({ state, ...bump(actor) }).where(current(id, version))
      .returning({ id: banners.id, state: banners.state, version: banners.version });
    if (!updated) return CONFLICT;
    await recordCmsAudit(tx, { entity: "banner", entityId: id, actor, action: "estado", summary: { fields: ["state"] } });
    return updated;
  });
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
    await recordCmsAudits(tx, items.map(({ id: entityId }) => ({
      entity: "banner", entityId, actor, action: "cambio", summary: { fields: ["position"] },
    })));
    return { updated: items.length };
  }).catch((error: unknown) => {
    if (error instanceof TransactionRollbackError) return CONFLICT;
    throw error;
  });
}

const mobileAssets = alias(mediaAssets, "mobile_media_assets");
const mediaColumns = (table: typeof mediaAssets | typeof mobileAssets) => ({ kind: table.kind, objectKey: table.objectKey,
  externalUrl: table.externalUrl, alt: table.alt, width: table.width, height: table.height });
type MediaRow = { kind: "image" | "video" | null; objectKey: string | null; externalUrl: string | null; alt: string | null; width: number | null; height: number | null };
type BannerMedia = { kind: "image" | "video"; url: string; alt: string; width: number | null; height: number | null };

/** 013 api.md §5: public banner shape, without the editor-only asset UUIDs. */
export type PublicPopupSlide = { position: 1 | 2 | 3; media: BannerMedia; eyebrow: string | null; title: string | null; message: string | null;
  linkUrl: string | null; buttonLabel: string | null };
export type PublicBanner = { id: string; slot: BannerSlot; alt: string; title: string | null; subtitle: string | null; eyebrow: string | null; buttonLabel: string | null;
  linkUrl: string | null; countdownEnabled: boolean; countdownEndsAt: Date | null; startsOn: string | null; endsOn: string | null; position: number;
  state: ContentState; version: number; updatedAt: Date; media: BannerMedia | null; mobileMedia: BannerMedia | null;
  popupFormat: (typeof popupFormat.enumValues)[number] | null; popupKind: (typeof popupKind.enumValues)[number] | null;
  popupFrequency: (typeof popupFrequency.enumValues)[number] | null; popupDelaySeconds: number | null; slides: PublicPopupSlide[] };
type WithMedia = PublicBanner & { media: BannerMedia };
export type PublicActiveBanners = { hero: WithMedia[]; rompetrafico: WithMedia[]; fin_catalogo: WithMedia[]; fin_catalogo_contador: WithMedia[]; popup: PublicBanner[] };

/** Public URL of the R2 object or the external video; null when there is no media or it cannot be resolved. */
function resolveMedia(media: MediaRow | null): BannerMedia | null {
  const url = !media?.kind ? null : media.objectKey === null ? media.externalUrl : publicMediaUrl(media.objectKey);
  return url ? { kind: media!.kind!, url, alt: media!.alt ?? "", width: media!.width, height: media!.height } : null;
}

/**
 * Banners (only published ones when `published`) with their media, mobile art and slides whose media resolves, and the asset
 * UUIDs the editor sends back (two assets may share a URL). Both reads share one snapshot, so the slides always belong to the
 * returned version and saving that version cannot overwrite a concurrent edit (ADR-005).
 */
function readBanners<T extends typeof banners.countdownEndsAt | SQL<string | null>>(published: boolean, countdownEndsAt: T) {
  const where = published ? eq(banners.state, "publicado") : undefined;
  return getDb().transaction(async (tx) => {
    const rows = await tx.select({
      id: banners.id, slot: banners.slot, alt: banners.alt, title: banners.title, subtitle: banners.subtitle, eyebrow: banners.eyebrow, buttonLabel: banners.buttonLabel,
      linkUrl: banners.linkUrl, countdownEnabled: banners.countdownEnabled, countdownEndsAt, startsOn: banners.startsOn,
      endsOn: banners.endsOn, position: banners.position, state: banners.state, version: banners.version, updatedAt: banners.updatedAt,
      popupFormat: banners.popupFormat, popupKind: banners.popupKind, popupFrequency: banners.popupFrequency, popupDelaySeconds: banners.popupDelaySeconds,
      mediaAssetId: banners.mediaAssetId, mobileMediaAssetId: banners.mobileMediaAssetId, media: mediaColumns(mediaAssets), mobile: mediaColumns(mobileAssets),
    }).from(banners).leftJoin(mediaAssets, eq(mediaAssets.id, banners.mediaAssetId)).leftJoin(mobileAssets, eq(mobileAssets.id, banners.mobileMediaAssetId))
      .where(where).orderBy(banners.slot, banners.position, desc(banners.updatedAt), banners.id);
    const slideRows = await tx.select({ bannerId: bannerSlides.bannerId, position: bannerSlides.position, mediaAssetId: bannerSlides.mediaAssetId,
      eyebrow: bannerSlides.eyebrow, title: bannerSlides.title, message: bannerSlides.message, linkUrl: bannerSlides.linkUrl,
      buttonLabel: bannerSlides.buttonLabel, media: mediaColumns(mediaAssets) })
      .from(bannerSlides).innerJoin(banners, eq(banners.id, bannerSlides.bannerId)).innerJoin(mediaAssets, eq(mediaAssets.id, bannerSlides.mediaAssetId))
      .where(where).orderBy(bannerSlides.position);
    // The asset UUIDs are for the editor only, not for the public page.
    return rows.map(({ media, mobile, mediaAssetId, mobileMediaAssetId, ...banner }) => ({
      ...banner, ...(published ? {} : { mediaAssetId, mobileMediaAssetId }), media: resolveMedia(media), mobileMedia: resolveMedia(mobile),
      slides: slideRows.flatMap(({ bannerId, media: slideMedia, mediaAssetId: slideAssetId, ...slide }) => {
        const resolved = bannerId === banner.id ? resolveMedia(slideMedia) : null;
        // banner_slides_position_range keeps position in 1..3.
        return resolved ? [{ ...slide, position: slide.position as PublicPopupSlide["position"], ...(published ? {} : { mediaAssetId: slideAssetId }), media: resolved }] : [];
      }),
    }));
  }, { isolationLevel: "repeatable read", accessMode: "read only" });
}

/** 013 api.md §5: every banner for /admin/banners, by slot and position, with its version. */
export const listBannersForAdmin = () => readBanners(false, sql<string | null>`to_char(${banners.countdownEndsAt}
  at time zone ${agencyTimezone}, 'YYYY-MM-DD"T"HH24:MI:SS.MS')`);

/** 013 api.md §5: the media to pick in /admin/banners (callers check the session), with its public URL; unresolvable ones left out. */
export async function listBannerMediaOptions() {
  const rows = await getDb().select({ id: mediaAssets.id, title: mediaAssets.title, folder: mediaAssets.folder, ...mediaColumns(mediaAssets) })
    .from(mediaAssets).orderBy(mediaAssets.folder, mediaAssets.title, mediaAssets.id);
  return rows.flatMap(({ id, title, folder, ...media }) => {
    const resolved = resolveMedia(media);
    return resolved ? [{ id, title, folder, ...resolved }] : [];
  });
}

/**
 * R5 and 013 R2: published banners active today in settings.timezone, by slot and position (SLOT_LIMITS), with public media URLs.
 * A banner whose required media does not resolve, or a carrusel without its 3 slides, is left out. The countdown end is
 * countdownEndsAt or the end of endsOn in settings.timezone.
 */
export async function getActiveBanners(now: Date = new Date()) {
  const [[config], rows] = await Promise.all([getDb().select({ timezone: settings.timezone }).from(settings), readBanners(true, banners.countdownEndsAt)]);
  const timezone = config?.timezone ?? "America/Lima";
  const usable = rows.flatMap(({ countdownEnabled, countdownEndsAt, ...banner }) => {
    if (banner.popupFormat === "carrusel" ? banner.slides.length !== 3 : !banner.media && banner.popupFormat !== "texto") return [];
    const counts = countdownEnabled && banner.slot === "fin_catalogo_contador";
    const endsAt = counts ? countdownEndsAt ?? (banner.endsOn ? endOfDayIn(banner.endsOn, timezone) : null) : null;
    return [{ ...banner, countdownEnabled: counts, countdownEndsAt: endsAt }];
  });
  const visible = visibleBanners(usable, { timezone, now });
  const withMedia = <T extends { media: BannerMedia | null }>(list: T[]) => list.filter((banner): banner is T & { media: BannerMedia } => banner.media !== null);
  return { ...visible, hero: withMedia(visible.hero), rompetrafico: withMedia(visible.rompetrafico), fin_catalogo: withMedia(visible.fin_catalogo),
    fin_catalogo_contador: withMedia(visible.fin_catalogo_contador) };
}

/**
 * Spec 005 §11.3 (R12): `getActiveBanners` for `/`, cached ≤ 60 s under the public tag. No arguments, so no `Date` in the
 * cache key: the instant is read through time.ts, like `loadPublishedCatalogSnapshot`.
 */
export async function getPublicActiveBanners(): Promise<PublicActiveBanners> {
  "use cache";
  cacheTag(PUBLIC_CATALOG_TAG);
  cacheLife({ stale: 30, revalidate: 60, expire: 60 });
  return getActiveBanners(new Date(Math.round(hoursSince(new Date(0)) * 3_600_000)));
}
