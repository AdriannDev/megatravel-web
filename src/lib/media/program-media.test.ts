import { eq, sql } from "drizzle-orm";
import { beforeAll, beforeEach, expect, test, vi } from "vitest";
import { getDb } from "../../db/client";
import { registerTestSchema } from "../../db/test-schema";
import * as s from "../../db/schema";
import { saveBlock } from "../content/blocks";
import { getProgramCardImages, getProgramMedia, getProgramMediaForEditor, saveProgramMedia, saveProgramMediaSlot, saveVisualResource } from "./program-media";

registerTestSchema();
const db = () => getDb();

let ACTOR: string;
let program: string;
let other: string;
const asset: Record<string, string> = {};

const image = (key: string, folder: "programas" | "experiencias_pasajeros" = "programas") => ({
  folder, kind: "image" as const, source: "r2" as const, objectKey: key, mimeType: "image/webp", bytes: 10, width: 10, height: 10,
  sha256: "a".repeat(64), title: key, alt: `Alt ${key}`,
});

beforeAll(() => {
  vi.stubEnv("R2_PUBLIC_BASE_URL", "https://media.test");
});

beforeEach(async () => {
  await db().execute(sql`truncate ${s.programs}, ${s.mediaAssets}, ${s.users} cascade`);
  const hash = `$argon2id$v=19$m=19456,t=2,p=1$${"C".repeat(21)}A$${"C".repeat(42)}A`;
  [{ id: ACTOR }] = await db().insert(s.users).values({ role: "producto", email: "producto@media.test", passwordHash: hash }).returning();
  [{ id: program }, { id: other }] = await db().insert(s.programs)
    .values([{ mtpeCode: 20001, title: "Roma", days: 5, nights: 4 }, { mtpeCode: 20002, title: "Lima", days: 3, nights: 2 }]).returning();
  for (const name of ["hero", "card", "g1", "g2", "visual", "it1", "unsafe"])
    [{ id: asset[name] }] = await db().insert(s.mediaAssets).values(image(name === "unsafe" ? "develop/../x" : `develop/programas/${name}`)).returning();
  [{ id: asset.pax }] = await db().insert(s.mediaAssets).values(image("develop/experiencias_pasajeros/pax", "experiencias_pasajeros")).returning();
  [{ id: asset.video }] = await db().insert(s.mediaAssets).values({
    folder: "programas", kind: "video", source: "external", externalUrl: "https://youtu.be/x", mimeType: "video/mp4", bytes: 0, title: "v",
  }).returning();
});

const ITEMS = () => [
  { mediaAssetId: asset.hero, slot: "hero", position: 0 },
  { mediaAssetId: asset.card, slot: "card", position: 0 },
  { mediaAssetId: asset.g2, slot: "gallery", position: 1 },
  { mediaAssetId: asset.g1, slot: "gallery", position: 0 },
  { mediaAssetId: asset.unsafe, slot: "gallery", position: 2 },
  { mediaAssetId: asset.visual, slot: "visual", position: 0 },
  { mediaAssetId: asset.it1, slot: "itinerary", position: 0, caption: " Día 1 " },
  { mediaAssetId: asset.pax, slot: "passenger", position: 0, caption: "Grupo de marzo" },
];
const version = async (id: string) => (await db().select({ v: s.programs.version }).from(s.programs).where(eq(s.programs.id, id)))[0].v;
const img = (key: string, folder = "programas") => ({ url: `https://media.test/develop/${folder}/${key}`, alt: `Alt develop/${folder}/${key}` });

test("R2: switches block 4 modes in one version and keeps the gallery, reel and library assets", async () => {
  const reelUrl = "https://www.instagram.com/reel/legacy/";
  await db().update(s.programs).set({ reelUrl }).where(eq(s.programs.id, program));
  await saveProgramMedia(program, 1, ITEMS(), ACTOR);
  const embedUrl = "https://vimeo.com/12345/ab12cd34ef";
  expect(await saveVisualResource(program, 2, { mode: "link", url: ` ${embedUrl} ` }, ACTOR)).toEqual({ version: 3, embedUrl });
  expect((await getProgramMedia(program)).media.visualImage).toEqual(img("visual"));
  expect(await saveVisualResource(program, 3, { mode: "image", mediaAssetId: asset.hero }, ACTOR)).toEqual({ version: 4, embedUrl: null });
  expect((await getProgramMedia(program)).media.visualImage).toEqual(img("hero"));

  const [{ id: video }] = await db().insert(s.mediaAssets).values({
    folder: "programas", kind: "video", source: "r2", objectKey: "develop/programas/upload.mp4", mimeType: "video/mp4", bytes: 42, title: "MP4",
  }).returning();
  const mp4 = "https://media.test/develop/programas/upload.mp4";
  expect(await saveVisualResource(program, 4, { mode: "video", mediaAssetId: video }, ACTOR)).toEqual({ version: 5, embedUrl: mp4 });
  expect((await getProgramMediaForEditor(program)).visual).toMatchObject([{ mediaAssetId: video, kind: "video", url: mp4 }]);
  expect((await getProgramMedia(program)).media.visualImage).toBeNull();

  expect(await saveVisualResource(program, 5, { mode: "link", url: embedUrl }, ACTOR)).toEqual({ version: 6, embedUrl });
  expect((await getProgramMediaForEditor(program)).visual).toEqual([]);
  await saveVisualResource(program, 6, { mode: "image", mediaAssetId: asset.visual }, ACTOR);
  expect(await saveVisualResource(program, 7, { mode: "hidden" }, ACTOR)).toEqual({ version: 8, embedUrl: null });
  expect((await getProgramMedia(program)).media).toMatchObject({ visualImage: null, gallery: [img("g1"), img("g2")] });
  expect(await db().select({ reelUrl: s.programs.reelUrl }).from(s.programs).where(eq(s.programs.id, program))).toEqual([{ reelUrl }]);
  for (const id of [video, asset.visual]) {
    expect(await db().select({ id: s.mediaAssets.id }).from(s.mediaAssets).where(eq(s.mediaAssets.id, id))).toEqual([{ id }]);
  }
});

test("R2: saves, replaces and clears a link cover atomically", async () => {
  const url = "https://youtube.com/shorts/xyz";
  const link = { mode: "link", url, mediaAssetId: asset.visual };
  expect(await saveVisualResource(program, 1, link, ACTOR)).toEqual({ version: 2, embedUrl: url });
  expect((await getProgramMedia(program)).media.visualImage).toEqual(img("visual"));
  const save = (v: number, mediaAssetId: string | null) => saveVisualResource(program, v, { ...link, mediaAssetId }, ACTOR);
  expect(await save(2, asset.video)).toEqual({ error: "validation" });
  expect(await save(2, "bad")).toEqual({ error: "validation" });
  expect(await save(2, asset.hero)).toEqual({ version: 3, embedUrl: url });
  expect(await save(2, null)).toEqual({ error: "conflict" });
  expect((await getProgramMedia(program)).media.visualImage).toEqual(img("hero"));
  expect(await save(3, null)).toEqual({ version: 4, embedUrl: url });
  expect((await getProgramMedia(program)).media.visualImage).toBeNull();
});

test("R2: invalid or stale block 4 saves keep both stored fields and the version", async () => {
  await saveProgramMedia(program, 1, ITEMS(), ACTOR);
  const legacy = "https://legacy.test/visual";
  await db().update(s.programs).set({ embedUrl: legacy }).where(eq(s.programs.id, program));
  expect(await saveVisualResource(program, 1, { mode: "hidden" }, ACTOR)).toEqual({ error: "conflict" });
  expect(await saveVisualResource(program, 2, { mode: "video", mediaAssetId: asset.video }, ACTOR)).toEqual({ error: "validation" });
  expect(await saveVisualResource(program, 2, { mode: "image", mediaAssetId: asset.video }, ACTOR)).toEqual({ error: "validation" });
  expect(await saveVisualResource(program, 2, { mode: "link", url: "https://fb.watch/abc" }, ACTOR)).toEqual({ error: "full_link_required" });
  expect(await saveVisualResource(program, 2, { mode: "link", url: "<iframe></iframe>" }, ACTOR)).toEqual({ error: "invalid_embed_url" });
  expect(await db().select({ embedUrl: s.programs.embedUrl }).from(s.programs).where(eq(s.programs.id, program))).toEqual([{ embedUrl: legacy }]);
  expect((await getProgramMedia(program)).media.visualImage).toEqual(img("visual"));
  expect(await version(program)).toBe(2);
});

test("R4: save replaces the rows, bumps the version and loads the exact component shapes in order", async () => {
  expect(await saveProgramMedia(program, 1, ITEMS(), ACTOR)).toEqual({ version: 2 });
  expect(await getProgramMedia(program)).toEqual({
    cardImage: img("card"),
    media: { heroImage: img("hero"), gallery: [img("g1"), img("g2")], visualImage: img("visual"), itineraryPhotos: [{ ...img("it1"), caption: "Día 1" }] },
    passengerPhotos: [{ ...img("pax", "experiencias_pasajeros"), caption: "Grupo de marzo" }],
  });
  expect(await saveProgramMedia(program, 2, [{ mediaAssetId: asset.g1, slot: "gallery", position: 0 }], ACTOR)).toEqual({ version: 3 });
  expect(await getProgramMedia(program)).toEqual({
    cardImage: null, media: { heroImage: null, gallery: [img("g1")], visualImage: null, itineraryPhotos: [] }, passengerPhotos: [],
  });
  expect(await db().select({ by: s.programMedia.createdBy }).from(s.programMedia)).toEqual([{ by: ACTOR }]);
});

test("R4: loaders take one argument and leave out assets with an unsafe key", async () => {
  expect([getProgramMedia.length, getProgramCardImages.length]).toEqual([1, 1]);
  await saveProgramMedia(program, 1, [{ mediaAssetId: asset.unsafe, slot: "card", position: 0 }], ACTOR);
  expect((await getProgramMedia(program)).cardImage).toBeNull();
  expect(await getProgramCardImages([program])).toEqual(new Map());
});

test("R4: the same asset id in different case counts once", async () => {
  const items = [{ mediaAssetId: asset.g1, slot: "gallery", position: 0 }, { mediaAssetId: asset.g1.toUpperCase(), slot: "itinerary", position: 0 }];
  expect(await saveProgramMedia(program, 1, items, ACTOR)).toEqual({ version: 2 });
  expect(await db().$count(s.programMedia)).toBe(2);
});

test("ADR-005: a stale version is a conflict and nothing changes", async () => {
  await saveProgramMedia(program, 1, ITEMS(), ACTOR);
  expect(await saveProgramMedia(program, 1, [], ACTOR)).toEqual({ error: "conflict" });
  expect(await saveProgramMedia("00000000-0000-4000-8000-000000000000", 1, [], ACTOR)).toEqual({ error: "conflict" });
  expect(await version(program)).toBe(2);
  expect(await db().$count(s.programMedia)).toBe(ITEMS().length);
});

test.each([
  ["a video asset", [{ mediaAssetId: "video", slot: "visual", position: 0 }]],
  ["a missing asset", [{ mediaAssetId: "00000000-0000-4000-8000-000000000000", slot: "gallery", position: 0 }]],
  ["two heroes", [{ mediaAssetId: "hero", slot: "hero", position: 0 }, { mediaAssetId: "g1", slot: "hero", position: 1 }]],
  ["an unknown slot", [{ mediaAssetId: "hero", slot: "banner", position: 0 }]],
  ["a negative position", [{ mediaAssetId: "hero", slot: "gallery", position: -1 }]],
  ["an extra field", [{ mediaAssetId: "hero", slot: "gallery", position: 0, url: "https://flagcdn.com/pe.svg" }]],
  ["a non-array", "hero"],
])("%s is validation and nothing changes", async (_, raw) => {
  const items = Array.isArray(raw) ? raw.map((item) => ({ ...item, mediaAssetId: asset[item.mediaAssetId] ?? item.mediaAssetId })) : raw;
  expect(await saveProgramMedia(program, 1, items, ACTOR)).toEqual({ error: "validation" });
  expect([await version(program), await db().$count(s.programMedia)]).toEqual([1, 0]);
});

test("getProgramCardImages returns the card image per program and leaves out programs without one", async () => {
  await saveProgramMedia(program, 1, ITEMS(), ACTOR);
  await saveProgramMedia(other, 1, [{ mediaAssetId: asset.hero, slot: "card", position: 0 }], ACTOR);
  const third = (await db().insert(s.programs).values({ mtpeCode: 20003, title: "Cusco", days: 2, nights: 1 }).returning())[0].id;
  expect(await getProgramCardImages([program, other, third])).toEqual(new Map([[program, img("card")], [other, img("hero")]]));
  expect(await getProgramCardImages([])).toEqual(new Map());
});

test("010 B3: saving the gallery preserves the other five slots and publishes array order", async () => {
  await saveProgramMedia(program, 1, ITEMS(), ACTOR);
  const before = await getProgramMedia(program);
  const updated = await saveProgramMediaSlot(program, 2, "gallery", [{ mediaAssetId: asset.g2 }, { mediaAssetId: asset.g1 }], ACTOR);
  expect(updated).toEqual({ version: 3 });
  expect(await getProgramMedia(program)).toEqual({ ...before, media: { ...before.media, gallery: [img("g2"), img("g1")] } });
  expect(await getProgramMediaForEditor(program)).toMatchObject({
    gallery: [
      { ...img("g2"), mediaAssetId: asset.g2, caption: "", position: 0 },
      { ...img("g1"), mediaAssetId: asset.g1, caption: "", position: 1 },
    ],
  });
  expect(await saveProgramMediaSlot(program, 2, "gallery", [], ACTOR)).toEqual({ error: "conflict" });
  expect((await getProgramMedia(program)).media.gallery).toHaveLength(2);
  const events = await db().select().from(s.cmsAuditEvents).where(eq(s.cmsAuditEvents.entityId, program));
  expect(events).toHaveLength(2);
  expect(events).toContainEqual(expect.objectContaining({
    actor: ACTOR, entity: "program", action: "cambio", summary: { fields: ["gallery"] },
  }));
});

test("010 B3: rejects video and long captions, and uses the title for a new passenger photo", async () => {
  expect(await saveProgramMediaSlot(program, 1, "passenger", [{ mediaAssetId: asset.video }], ACTOR)).toEqual({ error: "validation" });
  expect(await saveProgramMediaSlot(program, 1, "passenger", [{ mediaAssetId: asset.pax, caption: "a".repeat(161) }], ACTOR)).toEqual({ error: "validation" });
  expect(await saveProgramMediaSlot(program, 1, "passenger", [{ mediaAssetId: asset.pax }], ACTOR)).toEqual({ version: 2 });
  expect((await getProgramMediaForEditor(program)).passenger).toMatchObject([{ caption: "develop/experiencias_pasajeros/pax", title: "develop/experiencias_pasajeros/pax" }]);
});

test("R15: saves, reorders and removes itinerary photos independently of days and other slots", async () => {
  const firstDays = [{ day: 1, title: "Llegada", body: "Traslado" }];
  const nextDays = [{ day: 1, title: "Llegada", body: "Paseo" }];
  const getDays = () => db().select({ day: s.itineraryDays.day, title: s.itineraryDays.title, body: s.itineraryDays.body })
    .from(s.itineraryDays).where(eq(s.itineraryDays.programId, program));
  expect(await saveProgramMedia(program, 1, ITEMS(), ACTOR)).toEqual({ version: 2 });
  expect(await saveBlock(program, 2, "itinerary", firstDays, ACTOR)).toEqual({ version: 3 });
  const before = await getProgramMedia(program);
  expect(before.media.itineraryPhotos).toEqual([{ ...img("it1"), caption: "Día 1" }]);

  const save = (v: number, items: unknown) => saveProgramMediaSlot(program, v, "itinerary", items, ACTOR);
  const first = { mediaAssetId: asset.it1, caption: "Llegada" };
  const second = { mediaAssetId: asset.g2, caption: "a".repeat(160) };
  expect(await save(3, [first, second])).toEqual({ version: 4 });
  expect(await save(4, [second, first])).toEqual({ version: 5 });
  expect(await save(4, [])).toEqual({ error: "conflict" });
  for (const invalid of [[first, { ...first, mediaAssetId: first.mediaAssetId.toUpperCase() }],
    [{ ...first, caption: "a".repeat(161) }], [{ mediaAssetId: asset.video }]]) {
    expect(await save(5, invalid)).toEqual({ error: "validation" });
  }
  expect((await getProgramMediaForEditor(program)).itinerary).toMatchObject([
    { ...second, position: 0 }, { ...first, position: 1 },
  ]);
  const reordered = { ...before, media: { ...before.media, itineraryPhotos: [
    { ...img("g2"), caption: second.caption }, { ...img("it1"), caption: first.caption },
  ] } };
  expect(await getProgramMedia(program)).toEqual(reordered);
  expect(await getDays()).toEqual(firstDays);
  expect(await saveBlock(program, 5, "itinerary", nextDays, ACTOR)).toEqual({ version: 6 });
  expect(await getProgramMedia(program)).toEqual(reordered);
  expect(await save(6, [second])).toEqual({ version: 7 });
  expect(await getDays()).toEqual(nextDays);
  expect(await getProgramMedia(program)).toEqual({ ...before, media: { ...before.media, itineraryPhotos: reordered.media.itineraryPhotos.slice(0, 1) } });
});
