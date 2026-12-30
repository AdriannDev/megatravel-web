import { and, count, desc, eq, ilike, or, sql } from "drizzle-orm";
import { getDb } from "../../db/client";
import { recordCmsAudit } from "../admin/audit";
import { bannerSlides, banners, mediaAssets, optionalTours, programMedia, programs, tourCatalog } from "../../db/schema";
import type { Session } from "../auth/session";
import { formatMtpe } from "../content/mtpe";
import { can } from "../content/permissions";
import { isId } from "../content/programs";
import { removeR2Object } from "./assets";
import { FOLDER_PROFILES, type MediaFolder } from "./rules";
import { publicMediaUrl } from "./storage";

export type LibraryAsset = {
  id: string;
  folder: MediaFolder;
  title: string;
  alt: string;
  tags: string[];
  url: string | null;
  width: number | null;
  height: number | null;
  createdAt: string;
  usageCount: number;
};

export type MediaUsage = {
  programs: { id: string; mtpe: string; title: string; slot: string }[];
  banners: { id: string; slot: string; title: string | null }[];
  tours: { id: string; name: string }[];
};

export const LIBRARY_PAGE_SIZE = 48;

export function mediaSearch(search: string | undefined) {
  const query = search?.trim();
  if (!query) return undefined;
  const pattern = `%${query.replace(/[\\%_]/g, "\\$&")}%`;
  return or(ilike(mediaAssets.title, pattern),
    sql`exists (select 1 from unnest(${mediaAssets.tags}) as tag(value) where tag.value ilike ${pattern})`);
}

export async function listLibrary({ folder, search, page = 1 }: { folder?: MediaFolder; search?: string; page?: number }):
Promise<{ items: LibraryAsset[]; nextPage: number | null; counts: Record<MediaFolder, number>; total: number }> {
  const db = getDb();
  const images = and(eq(mediaAssets.kind, "image"), mediaSearch(search));
  const references = sql`
    (select count(*) from ${programMedia} where ${programMedia.mediaAssetId} = ${mediaAssets.id}) +
    (select count(*) from ${banners} where ${banners.mediaAssetId} = ${mediaAssets.id}) +
    (select count(*) from ${banners} where ${banners.mobileMediaAssetId} = ${mediaAssets.id}) +
    (select count(*) from ${bannerSlides} where ${bannerSlides.mediaAssetId} = ${mediaAssets.id}) +
    (select count(*) from ${tourCatalog} where ${tourCatalog.mediaAssetId} = ${mediaAssets.id}) +
    (select count(*) from ${optionalTours} where ${optionalTours.mediaAssetId} = ${mediaAssets.id})
  `;
  const [rows, byFolder] = await Promise.all([
    db.select({
      id: mediaAssets.id, folder: mediaAssets.folder, title: mediaAssets.title, alt: mediaAssets.alt,
      tags: mediaAssets.tags, objectKey: mediaAssets.objectKey, width: mediaAssets.width, height: mediaAssets.height,
      createdAt: mediaAssets.createdAt, usageCount: sql<number>`${references}`.mapWith(Number),
    }).from(mediaAssets).where(and(images, folder ? eq(mediaAssets.folder, folder) : undefined))
      .orderBy(desc(mediaAssets.createdAt), desc(mediaAssets.id)).limit(LIBRARY_PAGE_SIZE + 1).offset((page - 1) * LIBRARY_PAGE_SIZE),
    db.select({ folder: mediaAssets.folder, total: count() }).from(mediaAssets).where(images).groupBy(mediaAssets.folder),
  ]);
  const totals = new Map(byFolder.map((row) => [row.folder, row.total]));
  const folders = Object.keys(FOLDER_PROFILES) as MediaFolder[];
  const counts = Object.fromEntries(folders.map((name) => [name, totals.get(name) ?? 0])) as Record<MediaFolder, number>;
  return {
    items: rows.slice(0, LIBRARY_PAGE_SIZE).map(({ createdAt, objectKey, ...asset }) => ({
      ...asset, createdAt: createdAt.toISOString(), url: objectKey ? publicMediaUrl(objectKey) : null,
    })),
    nextPage: rows.length > LIBRARY_PAGE_SIZE ? page + 1 : null,
    counts,
    total: folder ? counts[folder] : byFolder.reduce((total, row) => total + row.total, 0),
  };
}

async function readUsage(db: Pick<ReturnType<typeof getDb>, "select">, assetId: string): Promise<MediaUsage> {
  const programRows = await db.select({ id: programs.id, mtpeCode: programs.mtpeCode, title: programs.title, slot: programMedia.slot })
    .from(programMedia).innerJoin(programs, eq(programMedia.programId, programs.id))
    .where(eq(programMedia.mediaAssetId, assetId)).orderBy(programs.mtpeCode, programMedia.slot, programMedia.position);
  const bannerRows = await db.select({ id: banners.id, slot: banners.slot, title: banners.title, desktop: banners.mediaAssetId, mobile: banners.mobileMediaAssetId })
    .from(banners).where(or(eq(banners.mediaAssetId, assetId), eq(banners.mobileMediaAssetId, assetId))).orderBy(banners.slot, banners.id);
  const slides = await db.select({ id: banners.id, slot: banners.slot, title: sql<string | null>`coalesce(${bannerSlides.title}, ${banners.title})`, position: bannerSlides.position })
    .from(bannerSlides).innerJoin(banners, eq(bannerSlides.bannerId, banners.id))
    .where(eq(bannerSlides.mediaAssetId, assetId)).orderBy(banners.id, bannerSlides.position);
  const tours = await db.select({ id: tourCatalog.id, name: tourCatalog.name }).from(tourCatalog)
    .where(eq(tourCatalog.mediaAssetId, assetId)).orderBy(tourCatalog.name, tourCatalog.id);
  const ownTours = await db.select({
    id: programs.id, mtpeCode: programs.mtpeCode, title: programs.title, name: optionalTours.name, position: optionalTours.position,
  }).from(optionalTours).innerJoin(programs, eq(optionalTours.programId, programs.id))
    .where(eq(optionalTours.mediaAssetId, assetId)).orderBy(programs.mtpeCode, optionalTours.position, optionalTours.id);
  return {
    programs: [
      ...programRows.map(({ mtpeCode, ...program }) => ({ ...program, mtpe: formatMtpe(mtpeCode) })),
      ...ownTours.map(({ mtpeCode, name, position, ...program }) => ({
        ...program, mtpe: formatMtpe(mtpeCode), slot: `Tour opcional ${position + 1} · ${name}`,
      })),
    ],
    banners: [
      ...bannerRows.flatMap(({ id, slot, title, desktop, mobile }) => [
        ...(desktop === assetId ? [{ id, slot, title }] : []),
        ...(mobile === assetId ? [{ id, slot: `${slot}:mobile`, title }] : []),
      ]),
      ...slides.map(({ position, slot, ...slide }) => ({ ...slide, slot: `${slot}:slide:${position}` })),
    ],
    tours,
  };
}

export async function mediaUsage(assetId: string): Promise<MediaUsage> {
  return isId(assetId) ? readUsage(getDb(), assetId.toLowerCase()) : { programs: [], banners: [], tours: [] };
}

export async function deleteMediaAsset(assetId: string, actor: Session):
Promise<{ ok: true } | { error: "forbidden" | "validation" | "conflict" } | { error: "in_use"; usage: MediaUsage }> {
  if (!can("media.delete", actor.role)) return { error: "forbidden" };
  if (!isId(assetId)) return { error: "validation" };
  const result = await getDb().transaction(async (tx) => {
    // The foreign keys take a key-share lock before adding a reference.
    const [asset] = await tx.select({ objectKey: mediaAssets.objectKey, title: mediaAssets.title }).from(mediaAssets)
      .where(eq(mediaAssets.id, assetId)).for("update");
    if (!asset) return { error: "conflict" } as const;
    const usage = await readUsage(tx, assetId.toLowerCase());
    if (usage.programs.length || usage.banners.length || usage.tours.length) return { error: "in_use", usage } as const;
    await tx.delete(mediaAssets).where(eq(mediaAssets.id, assetId));
    await recordCmsAudit(tx, { entity: "media", entityId: assetId, actor: actor.userId, action: "baja", record: asset.title });
    return asset;
  });
  if ("error" in result) return result;
  if (result.objectKey) await removeR2Object(result.objectKey);
  return { ok: true };
}
