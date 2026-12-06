import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { getDb } from "../../db/client";
import * as s from "../../db/schema";
import { getProgramCardImages, getProgramMedia, saveProgramMedia } from "./program-media";

const url = process.env.TEST_DATABASE_URL;
if (!url) throw new Error("TEST_DATABASE_URL is required for database tests");
const mediaDb = `megatravel_test_program_media_${process.pid}`;
const server = drizzle({ connection: url });
const db = () => getDb();

let ACTOR: string;
let program: string;
let other: string;
const asset: Record<string, string> = {};

const image = (key: string, folder: "programas" | "experiencias_pasajeros" = "programas") => ({
  folder, kind: "image" as const, source: "r2" as const, objectKey: key, mimeType: "image/webp", bytes: 10, width: 10, height: 10,
  sha256: "a".repeat(64), title: key, alt: `Alt ${key}`,
});

beforeAll(async () => {
  for (const ddl of [`drop database if exists "${mediaDb}"`, `create database "${mediaDb}"`]) await server.execute(sql.raw(ddl));
  vi.stubEnv("R2_PUBLIC_BASE_URL", "https://media.test");
  vi.stubEnv("DATABASE_URL", Object.assign(new URL(url), { pathname: `/${mediaDb}` }).href);
  await migrate(db(), { migrationsFolder: "./drizzle" });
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

afterAll(async () => {
  await db().$client.end();
  await server.execute(sql.raw(`drop database "${mediaDb}"`));
  await server.$client.end();
  vi.unstubAllEnvs();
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
