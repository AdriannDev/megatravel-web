import { and, asc, eq, inArray, sql } from "drizzle-orm";
import type { ProgramCardImage } from "../../components/programs/program-card";
import type { PassengerPhoto, ProgramDetailMedia } from "../../components/programs/program-detail";
import { getDb } from "../../db/client";
import { mediaAssets, programMedia, programMediaSlot, programs } from "../../db/schema";
import { type ContentError, VALIDATION } from "../content/programs";

// Server-only. Spec 005 R4 (ADR-005). Callers check program_media.write first (permissions.ts).

type Slot = (typeof programMediaSlot.enumValues)[number];
type ProgramMediaItem = { mediaAssetId: string; slot: Slot; position: number; caption: string };
/** Public URL of an R2 key, or null when unsafe; callers pass `publicMediaUrl` (storage.ts). */
export type MediaUrl = (objectKey: string) => string | null;

const CONFLICT: ContentError = { error: "conflict" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SINGLE: readonly Slot[] = ["hero", "card", "visual"];
const isSlot = (value: unknown): value is Slot => (programMediaSlot.enumValues as readonly unknown[]).includes(value);

/** Items of `{ mediaAssetId, slot, position, caption? }`, at most 1 per single slot; null when any is malformed. */
function parseProgramMediaItems(raw: unknown): ProgramMediaItem[] | null {
  if (!Array.isArray(raw)) return null;
  const items: ProgramMediaItem[] = [];
  for (const item of raw as Record<string, unknown>[]) {
    if (typeof item !== "object" || item === null) return null;
    const { mediaAssetId, slot, position, caption = "", ...rest } = item;
    if (Object.keys(rest).length > 0 || typeof mediaAssetId !== "string" || !UUID.test(mediaAssetId) || !isSlot(slot)) return null;
    if (!Number.isInteger(position) || (position as number) < 0 || (position as number) > 2_147_483_647 || typeof caption !== "string") return null;
    if (SINGLE.includes(slot) && items.some((other) => other.slot === slot)) return null;
    items.push({ mediaAssetId, slot, position: position as number, caption: caption.trim() });
  }
  return items;
}

/**
 * R4: replaces every program_media row of the program and bumps `programs.version`, in one transaction. A stale
 * version or missing program is a conflict; malformed items or an asset that is not an image, validation.
 */
export function saveProgramMedia(programId: string, version: number, raw: unknown, actor: string) {
  const items = parseProgramMediaItems(raw);
  if (!items || !UUID.test(programId) || !Number.isInteger(version) || version < 1 || version > 2_147_483_647) return Promise.resolve(VALIDATION);
  return getDb().transaction(async (tx) => {
    const ids = [...new Set(items.map((item) => item.mediaAssetId))];
    const images = ids.length === 0 ? 0 : await tx.$count(mediaAssets, and(inArray(mediaAssets.id, ids), eq(mediaAssets.kind, "image")));
    if (images !== ids.length) return VALIDATION;
    const [updated] = await tx
      .update(programs)
      .set({ updatedBy: actor, version: sql`${programs.version} + 1` })
      .where(and(eq(programs.id, programId), eq(programs.version, version)))
      .returning({ version: programs.version });
    if (!updated) return CONFLICT;
    await tx.delete(programMedia).where(eq(programMedia.programId, programId));
    if (items.length > 0)
      await tx.insert(programMedia).values(items.map((item) => ({ ...item, programId, createdBy: actor, updatedBy: actor })));
    return updated;
  });
}

const rows = (programIds: string[], slots?: Slot[]) =>
  getDb()
    .select({ programId: programMedia.programId, slot: programMedia.slot, caption: programMedia.caption, key: mediaAssets.objectKey, alt: mediaAssets.alt })
    .from(programMedia)
    .innerJoin(mediaAssets, eq(mediaAssets.id, programMedia.mediaAssetId))
    .where(and(inArray(programMedia.programId, programIds), eq(mediaAssets.kind, "image"), slots && inArray(programMedia.slot, slots)))
    .orderBy(asc(programMedia.slot), asc(programMedia.position), asc(programMedia.id));

const image = (url: MediaUrl, key: string | null, alt: string): ProgramCardImage | null => {
  const href = key === null ? null : url(key);
  return href === null ? null : { url: href, alt };
};

/** R4: the program's images for ProgramCard and ProgramDetail; assets whose URL is unsafe are left out. */
export async function getProgramMedia(programId: string, url: MediaUrl) {
  const bySlot = new Map<Slot, PassengerPhoto[]>();
  for (const row of await rows([programId])) {
    const found = image(url, row.key, row.alt);
    if (found) bySlot.set(row.slot, [...(bySlot.get(row.slot) ?? []), { ...found, caption: row.caption }]);
  }
  const list = (slot: Slot) => bySlot.get(slot) ?? [];
  const single = (slot: Slot): ProgramCardImage | null => list(slot).map(({ url, alt }) => ({ url, alt }))[0] ?? null;
  const media: ProgramDetailMedia = {
    heroImage: single("hero"),
    gallery: list("gallery").map(({ url, alt }) => ({ url, alt })),
    visualImage: single("visual"),
    itineraryPhotos: list("itinerary"),
  };
  return { cardImage: single("card"), media, passengerPhotos: list("passenger") };
}

/** R4: card image per program id in one query (003 part 2); programs without one are absent. */
export async function getProgramCardImages(programIds: string[], url: MediaUrl): Promise<Map<string, ProgramCardImage>> {
  const images = new Map<string, ProgramCardImage>();
  if (programIds.length === 0) return images;
  for (const row of await rows(programIds, ["card"])) {
    const found = image(url, row.key, row.alt);
    if (found) images.set(row.programId, found);
  }
  return images;
}
