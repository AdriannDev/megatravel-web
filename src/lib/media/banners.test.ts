import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { drizzle } from "drizzle-orm/node-postgres";
import { cacheLife, cacheTag } from "next/cache";
import * as s from "../../db/schema";
import { getDb } from "../../db/client";
import { createBanner, getActiveBanners, getPublicActiveBanners, parseBannerInput, parseReorderItems, reorderBanners, setBannerState, updateBanner } from "./banners";

vi.mock("next/cache", () => ({ cacheTag: vi.fn(), cacheLife: vi.fn() }));

const url = process.env.TEST_DATABASE_URL;
if (!url) throw new Error("TEST_DATABASE_URL is required for database tests");
const bannersDb = `megatravel_test_banners_${process.pid}`;
const server = drizzle({ connection: url });
const db = () => getDb();
let actor: string;
const asset: Record<"wide" | "square" | "video", string> = { wide: "", square: "", video: "" };

const image = (name: string, width: number, height: number) => ({
  folder: "banners" as const, kind: "image" as const, source: "r2" as const, objectKey: `develop/banners/${name}.webp`,
  mimeType: "image/webp", bytes: 10, width, height, sha256: "a".repeat(64), title: name, alt: `Alt ${name}`,
});

beforeAll(async () => {
  for (const ddl of [`drop database if exists "${bannersDb}"`, `create database "${bannersDb}"`]) await server.execute(sql.raw(ddl));
  vi.stubEnv("R2_PUBLIC_BASE_URL", "https://media.test");
  vi.stubEnv("DATABASE_URL", Object.assign(new URL(url), { pathname: `/${bannersDb}` }).href);
  await migrate(db(), { migrationsFolder: "./drizzle" });
});

beforeEach(async () => {
  await db().execute(sql`truncate ${s.banners}, ${s.mediaAssets}, ${s.users} cascade`);
  await db().update(s.settings).set({ timezone: "America/Lima" });
  const hash = `$argon2id$v=19$m=19456,t=2,p=1$${"C".repeat(21)}A$${"C".repeat(42)}A`;
  [{ id: actor }] = await db().insert(s.users).values({ role: "marketing", email: "marketing@banners.test", passwordHash: hash }).returning();
  [{ id: asset.wide }, { id: asset.square }] = await db().insert(s.mediaAssets).values([image("wide", 1200, 675), image("square", 800, 800)]).returning();
  [{ id: asset.video }] = await db().insert(s.mediaAssets).values({
    folder: "banners", kind: "video", source: "external", externalUrl: "https://youtu.be/x", mimeType: "video/mp4", bytes: 0, title: "v",
  }).returning();
});

afterAll(async () => {
  vi.unstubAllEnvs();
  await db().$client.end();
  await server.execute(sql.raw(`drop database "${bannersDb}"`)).finally(() => server.$client.end());
});

const input = (extra: Record<string, unknown> = {}) => parseBannerInput({ slot: "hero", title: " Verano ", mediaAssetId: asset.wide, ...extra })!;
const create = async (extra: Record<string, unknown> = {}) => (await createBanner(input(extra), actor)) as { id: string; version: number };

test.each([
  ["javascript: link", { linkUrl: "javascript:alert(1)" }],
  ["protocol-relative link", { linkUrl: "//evil.test" }],
  ["http link", { linkUrl: "http://megatravel.pe" }],
  ["startsOn after endsOn", { startsOn: "2026-12-10", endsOn: "2026-12-09" }],
  ["impossible date", { startsOn: "2026-02-30" }],
  ["countdown outside inicio_grilla", { countdownEndsAt: "2026-12-10T05:00:00Z" }],
  ["countdown without offset", { slot: "inicio_grilla", countdownEndsAt: "2026-12-10T05:00:00" }],
  ["non-ISO countdown", { slot: "inicio_grilla", countdownEndsAt: "December 10, 2026 00:00:00Z" }],
  ["impossible countdown date", { slot: "inicio_grilla", countdownEndsAt: "2026-02-30T00:00:00Z" }],
  ["countdown offset out of range", { slot: "inicio_grilla", countdownEndsAt: "2026-12-10T00:00:00+24:00" }],
  ["unknown field", { state: "publicado" }],
  ["blank title", { title: "  " }],
  ["position 0", { position: 0 }],
])("R5: rejects %s", (_, extra) => {
  expect(parseBannerInput({ slot: "hero", title: "Verano", mediaAssetId: asset.wide, ...extra })).toBeNull();
});

test("R5: accepts safe links and the countdown of inicio_grilla", () => {
  expect(input({ linkUrl: "/programas/roma" }).linkUrl).toBe("/programas/roma");
  expect(input({ linkUrl: "https://megatravel.pe/x" }).linkUrl).toBe("https://megatravel.pe/x");
  for (const countdownEndsAt of ["2026-12-10T00:00:00-05:00", "2026-12-10T05:00Z", "2026-12-10T10:30:00.000+05:30"])
    expect(input({ slot: "inicio_grilla", countdownEndsAt }).countdownEndsAt).toEqual(new Date("2026-12-10T05:00:00Z"));
  expect(parseReorderItems([{ id: asset.wide, version: 1, position: 1 }, { id: asset.wide, version: 1, position: 2 }])).toBeNull();
});

test("R5: creates in borrador with a 16:9 image or a video; other images are validation", async () => {
  expect(await create({ title: "Video", mediaAssetId: asset.video })).toMatchObject({ version: 1 });
  expect(await createBanner(input({ mediaAssetId: asset.square }), actor)).toEqual({ error: "validation" });
  const { id } = await create();
  const [row] = await db().select().from(s.banners).where(sql`${s.banners.id} = ${id}`);
  expect(row).toMatchObject({ title: "Verano", state: "borrador", version: 1, createdBy: actor });
});

test("ADR-005: a stale version is a conflict in update, state and reorder", async () => {
  const { id } = await create();
  expect(await updateBanner(id, 1, input({ title: "Otoño" }), actor)).toEqual({ id, version: 2 });
  expect(await updateBanner(id, 1, input({ title: "Viejo" }), actor)).toEqual({ error: "conflict" });
  expect(await updateBanner(id, 1, input({ mediaAssetId: asset.square }), actor)).toEqual({ error: "conflict" });
  expect(await updateBanner(crypto.randomUUID(), 1, input({ mediaAssetId: crypto.randomUUID() }), actor)).toEqual({ error: "conflict" });
  expect(await setBannerState(id, 1, "publicado", actor)).toEqual({ error: "conflict" });
  expect(await setBannerState(id, 2, "publicado", actor)).toEqual({ id, state: "publicado", version: 3 });
  const other = await create({ position: 2 });
  expect(await reorderBanners("hero", [{ id: other.id, version: 1, position: 1 }, { id, version: 2, position: 2 }], actor)).toEqual({ error: "conflict" });
  expect(await reorderBanners("popup", [{ id, version: 3, position: 2 }], actor)).toEqual({ error: "conflict" });
  const positions = await db().select({ position: s.banners.position, version: s.banners.version }).from(s.banners).orderBy(s.banners.position);
  expect(positions).toEqual([{ position: 1, version: 3 }, { position: 2, version: 1 }]);
  expect(await reorderBanners("hero", [{ id: other.id, version: 1, position: 1 }, { id, version: 3, position: 2 }], actor)).toEqual({ updated: 2 });
});

test("ADR-005: two reorders of the same banners in reverse order do not deadlock", async () => {
  const pair = [await create(), await create({ position: 2 })];
  const locked = Promise.withResolvers<void>(), release = Promise.withResolvers<void>();
  const holder = db().transaction(async (tx) => {
    await tx.execute(sql`select id from ${s.banners} for update`);
    locked.resolve();
    await release.promise;
  });
  await locked.promise;
  const runs = [pair, [...pair].reverse()].map((order) =>
    reorderBanners("hero", order.map(({ id }, index) => ({ id, version: 1, position: index + 1 })), actor));
  await vi.waitFor(async () => {
    const { rows } = await db().execute(sql`select count(*)::int as n from pg_stat_activity where datname = current_database() and wait_event_type = 'Lock'`);
    expect(rows[0].n).toBe(2);
  });
  release.resolve();
  await holder;
  expect(await Promise.all(runs)).toEqual(expect.arrayContaining([{ updated: 2 }, { error: "conflict" }]));
});

const published = async (extra: Record<string, unknown>) => {
  const { id } = await create(extra);
  await setBannerState(id, 1, "publicado", actor);
  return id;
};

test("R5: public read by slot and position, without drafts, retired or expired, and the UX A limits", async () => {
  const second = await published({ title: "B", position: 2 });
  const first = await published({ title: "A", position: 1, mediaAssetId: asset.video });
  await create({ title: "Borrador" });
  const retired = await published({ title: "Retirado" });
  await setBannerState(retired, 2, "retirado", actor);
  await published({ title: "Vencido", endsOn: "2026-12-05" });
  for (const position of [3, 1, 2]) await published({ slot: "popup", title: `Popup ${position}`, position });
  await published({ slot: "inicio_grilla", title: "Grilla", countdownEndsAt: "2026-12-10T05:00:00Z" });
  await published({ slot: "rompetrafico", title: "Rompe", linkUrl: "/x" });

  const active = await getActiveBanners(new Date("2026-12-06T15:00:00Z"));
  expect(active.hero.map(({ id }) => id)).toEqual([first, second]);
  expect(active.hero[0].media).toEqual({ kind: "video", url: "https://youtu.be/x", alt: "", width: null, height: null });
  expect(active.hero[1].media.url).toBe("https://media.test/develop/banners/wide.webp");
  expect(active.popup.map(({ title }) => title)).toEqual(["Popup 1"]);
  expect(active.inicio_grilla[0].countdownEndsAt).toEqual(new Date("2026-12-10T05:00:00Z"));
  expect(active.rompetrafico[0]).toMatchObject({ title: "Rompe", linkUrl: "/x", countdownEndsAt: null });
});

test.each([
  ["2026-12-07T04:59:59Z", ["Termina el 6"]],
  ["2026-12-07T05:00:00Z", ["Empieza el 7"]],
])("RNF-14: at %s (Lima date borders) the active banners are %j", async (now, titles) => {
  await published({ title: "Termina el 6", endsOn: "2026-12-06" });
  await published({ title: "Empieza el 7", startsOn: "2026-12-07", endsOn: "2026-12-07" });
  expect((await getActiveBanners(new Date(now))).hero.map(({ title }) => title)).toEqual(titles);
});

test("R12: the public wrapper is cached ≤ 60 s under the public tag and reads the clock itself", async () => {
  await published({ title: "Termina el 6", endsOn: "2026-12-06" });
  await published({ title: "Empieza el 7", startsOn: "2026-12-07", endsOn: "2026-12-07" });
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-07T05:00:00Z") });
  try {
    expect((await getPublicActiveBanners()).hero.map(({ title }) => title)).toEqual(["Empieza el 7"]);
  } finally {
    vi.useRealTimers();
  }
  expect(cacheTag).toHaveBeenCalledWith("public-catalog");
  expect(cacheLife).toHaveBeenCalledWith({ stale: 30, revalidate: 60, expire: 60 });
  expect(getPublicActiveBanners).toHaveLength(0);
  expect(readFileSync(new URL("./banners.ts", import.meta.url), "utf8")).toMatch(/getPublicActiveBanners\(\) \{\s+"use cache";/);
});
