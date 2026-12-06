import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import sharp from "sharp";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import * as actions from "../../app/admin/medios/actions";
import { getDb } from "../../db/client";
import * as s from "../../db/schema";
import { confirmVideoUpload, listMediaAssets, uploadImage } from "./assets";
import * as storage from "./storage";

const url = process.env.TEST_DATABASE_URL;
if (!url) throw new Error("TEST_DATABASE_URL is required for database tests");
const own = `megatravel_test_assets_${process.pid}`;
const server = drizzle({ connection: url });
const whoami = vi.hoisted(() => vi.fn());
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: "t" }) }) }));
vi.mock(import("../auth/session"), async (real) => ({ ...(await real()), validateSessionToken: whoami }));
vi.mock(import("./storage"), async (real) => ({ ...(await real()), putMediaObject: vi.fn(async () => {}), deleteMediaObject: vi.fn(async () => {}),
  headAndSniffObject: vi.fn(), createVideoUploadUrl: vi.fn(async () => "https://r2.test/put") }));
const S3 = [storage.putMediaObject, storage.deleteMediaObject, storage.headAndSniffObject, storage.createVideoUploadUrl];
const HASH = `$argon2id$v=19$m=19456,t=2,p=1$${"E".repeat(21)}A$${"E".repeat(42)}A`;
const KEY = /^develop\/programas\/[0-9a-f-]{36}\.webp$/;
let user = "";
const actAs = (role: string | null) => whoami.mockResolvedValue(role && { userId: user, role });
const count = () => getDb().$count(s.mediaAssets);

beforeAll(async () => {
  for (const ddl of [`drop database if exists "${own}"`, `create database "${own}"`]) await server.execute(sql.raw(ddl));
  vi.stubEnv("DATABASE_URL", Object.assign(new URL(url), { pathname: `/${own}` }).href);
  vi.stubEnv("RAILWAY_ENVIRONMENT_NAME", "develop");
  vi.stubEnv("R2_PUBLIC_BASE_URL", "https://media.test");
  await migrate(getDb(), { migrationsFolder: "./drizzle" });
});
beforeEach(async () => {
  vi.clearAllMocks();
  await getDb().execute(sql`truncate ${s.mediaAssets}, ${s.users} cascade`);
  [{ id: user }] = await getDb().insert(s.users).values({ role: "producto", email: "p@assets.test", passwordHash: HASH }).returning();
  actAs("producto");
});
afterAll(async () => {
  await getDb().$client.end();
  await server.execute(sql.raw(`drop database "${own}"`));
  await server.$client.end();
  vi.unstubAllEnvs();
});
const video = (key = "develop/banners/00000000-0000-4000-8000-000000000000.mp4") => ({ folder: "banners", objectKey: key, title: "V", mimeType: "video/mp4", bytes: 10 });

test("R7: no session redirects and Producto in banners is forbidden, before any database or R2 call", async () => {
  const [{ id }] = await getDb().insert(s.mediaAssets).values({ ...video(), kind: "video", source: "r2", folder: "banners" }).returning();
  const calls = [actions.requestVideoUploadAction, actions.confirmVideoUploadAction, actions.createExternalVideoAction];
  for (const call of calls) expect(await call({ ...video(), externalUrl: "https://youtu.be/abc" })).toEqual({ error: "forbidden" });
  expect(await actions.updateMediaAssetAction({ id, title: "X" })).toEqual({ error: "forbidden" });
  // A banner and a missing id look alike to Producto; the banner is untouched.
  expect(await actions.updateMediaAssetAction({ id: "00000000-0000-4000-8000-0000000000ff", title: "X" })).toEqual({ error: "forbidden" });
  expect((await listMediaAssets("banners"))[0].title).toBe("V");
  actAs(null);
  for (const call of [...calls, actions.updateMediaAssetAction, actions.saveProgramMediaAction]) await expect(call(video())).rejects.toThrow("NEXT_REDIRECT");
  for (const fn of S3) expect(fn).not.toHaveBeenCalled();
  expect(await count()).toBe(1);
});

test("R2: a real PNG becomes a WebP row at {env}/{folder}/{uuid}.webp; SVG or a forged image touches neither R2 nor the database", async () => {
  const png = await sharp({ create: { width: 2000, height: 1000, channels: 3, background: "#f00" } }).png().toBuffer();
  const row = await uploadImage(png, "programas", { title: " Roma ", tags: "Italia, roma" }, user);
  expect(row).toMatchObject({ objectKey: expect.stringMatching(KEY), width: 1600, height: 800, mimeType: "image/webp", title: "Roma", tags: ["italia", "roma"] });
  expect(storage.putMediaObject).toHaveBeenCalledExactlyOnceWith(expect.stringMatching(KEY), expect.any(Buffer), "image/webp");
  vi.clearAllMocks();
  for (const file of [Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'/>"), Buffer.from([0x89, 0x50, 0x4e, 0x47, 1, 2])])
    expect(await uploadImage(file, "programas", { title: "x" }, user)).toEqual({ error: "validation" });
  expect(storage.putMediaObject).not.toHaveBeenCalled();
  expect(await listMediaAssets("programas", "ITALIA")).toHaveLength(1);
});

const signVideo = async (mimeType = "video/mp4", bytes = 9) =>
  (await actions.requestVideoUploadAction({ folder: "programas", mimeType, bytes })) as { objectKey: string };
const confirmVideo = (objectKey: string) => actions.confirmVideoUploadAction({ ...video(objectKey), folder: "programas" });
const MP4_OK = { bytes: 9, contentType: "video/mp4", mime: "video/mp4" } as const;

test("R3: video request signs If-None-Match; an invalid upload burns its ticket and is deleted from R2; YouTube is stored as external", async () => {
  expect(await actions.requestVideoUploadAction({ folder: "programas", mimeType: "video/mp4", bytes: 104_857_601 })).toEqual({ error: "validation" });
  expect(await signVideo("video/webm")).toMatchObject({
    expiresInSeconds: 300, alreadyExistsStatus: 412, requiredHeaders: { "Content-Type": "video/webm", "Content-Length": "9", "If-None-Match": "*" } });
  const bad = (await signVideo()).objectKey;
  vi.mocked(storage.headAndSniffObject).mockResolvedValueOnce({ ...MP4_OK, mime: null });
  expect(await confirmVideo(bad)).toEqual({ error: "validation" });
  expect(storage.deleteMediaObject).toHaveBeenCalledExactlyOnceWith(bad, expect.any(AbortSignal));
  vi.mocked(storage.headAndSniffObject).mockResolvedValue(MP4_OK);
  expect(await confirmVideo(bad)).toEqual({ error: "validation" }); // burnt: the 300 s PUT URL cannot refill it
  const key = (await signVideo()).objectKey;
  expect(await confirmVideo(key)).toMatchObject({ kind: "video", bytes: 9, objectKey: key });
  expect(storage.headAndSniffObject).toHaveBeenCalledTimes(2);
  for (const externalUrl of ["http://youtu.be/abc", "javascript:alert(1)", "https://www.tiktok.com/@a/video/1"])
    expect(await actions.createExternalVideoAction({ folder: "programas", externalUrl, title: "T" })).toEqual({ error: "validation" });
  expect(await actions.createExternalVideoAction({ folder: "programas", externalUrl: "https://youtu.be/abc", title: "T" }))
    .toMatchObject({ source: "external", provider: "YouTube", externalUrl: "https://www.youtube-nocookie.com/embed/abc", objectKey: null });
  expect(storage.putMediaObject).not.toHaveBeenCalled();
});

test("R3: a ticket is consumed once, even by concurrent confirmations; unsigned, deleted or another user's keys never reach R2", async () => {
  vi.mocked(storage.headAndSniffObject).mockResolvedValue(MP4_OK);
  const { objectKey } = await signVideo();
  const results = await Promise.all([1, 2, 3].map(() => confirmVideo(objectKey)));
  expect(results.filter((result) => "id" in result)).toHaveLength(1);
  expect(results.filter((result) => "error" in result)).toEqual([{ error: "validation" }, { error: "validation" }]);
  await getDb().delete(s.mediaAssets); // as if deleted while its DeleteObject is still in flight
  const other = (await signVideo()).objectKey;
  const [{ id: stranger }] = await getDb().insert(s.users).values({ role: "producto", email: "q@assets.test", passwordHash: HASH }).returning();
  vi.clearAllMocks();
  for (const key of [objectKey, "develop/programas/00000000-0000-4000-8000-000000000002.mp4"]) expect(await confirmVideo(key)).toEqual({ error: "validation" });
  expect(await confirmVideoUpload({ ...video(other), folder: "programas" }, stranger)).toEqual({ error: "validation" });
  expect(storage.headAndSniffObject).not.toHaveBeenCalled();
  expect(storage.deleteMediaObject).not.toHaveBeenCalled();
  expect(await count()).toBe(0);
});

test("metadata edits and program media go through their actions; a stale program version is a conflict", async () => {
  const [{ id }] = await getDb().insert(s.mediaAssets).values({ ...video(), kind: "video", source: "r2", folder: "programas" }).returning();
  expect(await actions.updateMediaAssetAction({ id, alt: "Mar", tags: ["Playa"] })).toEqual({ id });
  expect(await actions.updateMediaAssetAction({ id })).toEqual({ error: "validation" });
  const [program] = await getDb().insert(s.programs).values({ mtpeCode: 30001, title: "Roma", days: 5, nights: 4 }).returning();
  for (const bad of [{ programId: [program.id] }, { programId: { toString: () => program.id } }, { version: "1" }, { items: "[]" }])
    expect(await actions.saveProgramMediaAction({ programId: program.id, version: 1, items: [], ...bad })).toEqual({ error: "validation" });
  expect(await actions.saveProgramMediaAction({ programId: program.id, version: 1, items: [] })).toEqual({ version: 2 });
  expect(await actions.saveProgramMediaAction({ programId: program.id, version: 1, items: [] })).toEqual({ error: "conflict" });
});
