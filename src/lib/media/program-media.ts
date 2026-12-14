import { and, asc, eq, inArray, sql } from "drizzle-orm";
import type { ProgramCardImage } from "../../components/programs/program-card";
import type { PassengerPhoto, ProgramDetailMedia } from "../../components/programs/program-detail";
import { getDb } from "../../db/client";
import { recordCmsAudit } from "../admin/audit";
import { mediaAssets, programMedia, programMediaSlot, programs } from "../../db/schema";
import { type ContentError, isId, isVersion, VALIDATION } from "../content/programs";
import { publicMediaUrl } from "./storage";

// Server-only. Spec 005 R4 (ADR-005). Callers check program_media.write first (permissions.ts).

type Slot = (typeof programMediaSlot.enumValues)[number];
const EDITOR_SLOTS = ["hero", "card", "gallery", "passenger"] as const;
type EditorSlot = (typeof EDITOR_SLOTS)[number];
export type EditorSlotItem = { mediaAssetId: string; url: string | null; alt: string; title: string; caption: string; position: number };
type ProgramMediaItem = { mediaAssetId: string; slot: Slot; position: number; caption?: string };

const CONFLICT: ContentError = { error: "conflict" };
const SINGLE: readonly Slot[] = ["hero", "card", "visual"];
const isSlot = (value: unknown): value is Slot => (programMediaSlot.enumValues as readonly unknown[]).includes(value);

/** Items of `{ mediaAssetId, slot, position, caption? }`, at most 1 per single slot; null when any is malformed. */
function parseProgramMediaItems(raw: unknown): ProgramMediaItem[] | null {
  if (!Array.isArray(raw)) return null;
  const items: ProgramMediaItem[] = [];
  for (const item of raw as Record<string, unknown>[]) {
    if (typeof item !== "object" || item === null) return null;
    const { mediaAssetId, slot, position, caption = "", ...rest } = item;
    if (Object.keys(rest).length > 0 || !isId(mediaAssetId) || !isSlot(slot)) return null;
    if (!Number.isInteger(position) || (position as number) < 0 || (position as number) > 2_147_483_647 || typeof caption !== "string") return null;
    if (SINGLE.includes(slot) && items.some((other) => other.slot === slot)) return null;
    items.push({ mediaAssetId: mediaAssetId.toLowerCase(), slot, position: position as number, caption: caption.trim() });
  }
  return items;
}

/**
 * R4: replaces every program_media row of the program and bumps `programs.version`, in one transaction. A stale
 * version or missing program is a conflict; malformed items or an asset that is not an image, validation.
 */
export function saveProgramMedia(programId: string, version: number, raw: unknown, actor: string) {
  return replaceProgramMedia(programId, version, parseProgramMediaItems(raw), actor);
}

export function saveProgramMediaSlot(programId: string, version: number, slot: unknown, raw: unknown, actor: string) {
  if (!EDITOR_SLOTS.some((value) => value === slot) || !Array.isArray(raw)) return Promise.resolve(VALIDATION);
  const items = parseProgramMediaItems(raw.map((item: unknown, position) => {
    if (typeof item !== "object" || item === null || Array.isArray(item)) return null;
    const { mediaAssetId, caption, ...rest } = item as Record<string, unknown>;
    if (Object.keys(rest).length || (caption !== undefined && (typeof caption !== "string" || caption.includes("\0") || caption.trim().length > 160))) return null;
    return { mediaAssetId, slot, position, caption };
  }));
  if (!items || new Set(items.map(({ mediaAssetId }) => mediaAssetId)).size !== items.length) return Promise.resolve(VALIDATION);
  if (slot === "passenger") {
    for (const item of items) if (!item.caption) delete item.caption;
  }
  return replaceProgramMedia(programId, version, items, actor, slot as EditorSlot);
}

function replaceProgramMedia(programId: string, version: number, items: ProgramMediaItem[] | null, actor: string, slot?: EditorSlot) {
  if (!items || !isId(programId) || !isVersion(version)) return Promise.resolve(VALIDATION);
  return getDb().transaction(async (tx) => {
    const ids = [...new Set(items.map((item) => item.mediaAssetId))];
    const images = ids.length === 0 ? [] : await tx.select({ id: mediaAssets.id, title: mediaAssets.title }).from(mediaAssets)
      .where(and(inArray(mediaAssets.id, ids), eq(mediaAssets.kind, "image"))).for("key share");
    if (images.length !== ids.length) return VALIDATION;
    const [updated] = await tx
      .update(programs)
      .set({ updatedBy: actor, version: sql`${programs.version} + 1` })
      .where(and(eq(programs.id, programId), eq(programs.version, version)))
      .returning({ version: programs.version });
    if (!updated) return CONFLICT;
    await tx.delete(programMedia).where(and(eq(programMedia.programId, programId), slot && eq(programMedia.slot, slot)));
    if (items.length > 0) {
      const titles = new Map(images.map(({ id, title }) => [id, title]));
      await tx.insert(programMedia).values(items.map((item) => ({
        ...item, caption: item.caption ?? (titles.get(item.mediaAssetId) ?? "").slice(0, 160), programId, createdBy: actor, updatedBy: actor,
      })));
    }
    await recordCmsAudit(tx, { entity: "program", entityId: programId, actor, action: "cambio", summary: { fields: [slot ?? "slots"] } });
    return updated;
  });
}

const rows = (programIds: string[], slots?: Slot[]) =>
  getDb()
    .select({ programId: programMedia.programId, slot: programMedia.slot, caption: programMedia.caption, key: mediaAssets.objectKey,
      alt: mediaAssets.alt, title: mediaAssets.title, mediaAssetId: mediaAssets.id, position: programMedia.position })
    .from(programMedia)
    .innerJoin(mediaAssets, eq(mediaAssets.id, programMedia.mediaAssetId))
    .where(and(inArray(programMedia.programId, programIds), eq(mediaAssets.kind, "image"), slots && inArray(programMedia.slot, slots)))
    .orderBy(asc(programMedia.slot), asc(programMedia.position), asc(programMedia.id));

export async function getProgramMediaForEditor(programId: string): Promise<Record<EditorSlot, EditorSlotItem[]>> {
  const bySlot: Record<EditorSlot, EditorSlotItem[]> = { hero: [], card: [], gallery: [], passenger: [] };
  if (!isId(programId)) return bySlot;
  for (const { slot, key, mediaAssetId, alt, title, caption, position } of await rows([programId], [...EDITOR_SLOTS])) {
    if (slot === "visual" || slot === "itinerary") continue;
    bySlot[slot].push({ mediaAssetId, url: key ? publicMediaUrl(key) : null, alt, title, caption, position });
  }
  return bySlot;
}

const image = (key: string | null, alt: string): ProgramCardImage | null => {
  const href = key === null ? null : publicMediaUrl(key);
  return href === null ? null : { url: href, alt };
};

/** R4: the program's images for ProgramCard and ProgramDetail; assets with an unsafe key are left out. */
export async function getProgramMedia(programId: string) {
  const bySlot = new Map<Slot, PassengerPhoto[]>();
  for (const row of await rows([programId])) {
    const found = image(row.key, row.alt);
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
export async function getProgramCardImages(programIds: string[]): Promise<Map<string, ProgramCardImage>> {
  const images = new Map<string, ProgramCardImage>();
  if (programIds.length === 0) return images;
  for (const row of await rows(programIds, ["card"])) {
    const found = image(row.key, row.alt);
    if (found) images.set(row.programId, found);
  }
  return images;
}
