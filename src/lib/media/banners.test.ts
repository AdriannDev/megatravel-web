import { readFileSync } from "node:fs";
import { beforeAll, beforeEach, expect, expectTypeOf, test, vi } from "vitest";
import { sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import * as s from "../../db/schema";
import { getDb } from "../../db/client";
import { registerTestSchema } from "../../db/test-schema";
import { createBanner, getActiveBanners, getPublicActiveBanners, listBannerMediaOptions, listBannersForAdmin, parseBannerInput, parseReorderItems, reorderBanners, setBannerState,
  updateBanner, type PublicActiveBanners } from "./banners";

vi.mock("next/cache", () => ({ cacheTag: vi.fn(), cacheLife: vi.fn() }));

registerTestSchema();
const db = () => getDb();
let actor: string;
const asset: Record<"wide" | "square" | "video", string> = { wide: "", square: "", video: "" };

const image = (name: string, width: number, height: number) => ({
  folder: "banners" as const, kind: "image" as const, source: "r2" as const, objectKey: `develop/banners/${name}.webp`,
  mimeType: "image/webp", bytes: 10, width, height, sha256: "a".repeat(64), title: name, alt: `Alt ${name}`,
});

beforeAll(() => {
  vi.stubEnv("R2_PUBLIC_BASE_URL", "https://media.test");
});

beforeEach(async () => {
  await db().execute(sql`truncate ${s.banners}, ${s.mediaAssets}, ${s.users} cascade`);
  await db().insert(s.settings).values({ timezone: "America/Lima" })
    .onConflictDoUpdate({ target: s.settings.id, set: { timezone: "America/Lima" } });
  const hash = `$argon2id$v=19$m=19456,t=2,p=1$${"C".repeat(21)}A$${"C".repeat(42)}A`;
  [{ id: actor }] = await db().insert(s.users).values({ role: "marketing", email: "marketing@banners.test", passwordHash: hash }).returning();
  [{ id: asset.wide }, { id: asset.square }] = await db().insert(s.mediaAssets).values([image("wide", 1200, 675), image("square", 800, 800)]).returning();
  [{ id: asset.video }] = await db().insert(s.mediaAssets).values({
    folder: "banners", kind: "video", source: "external", externalUrl: "https://youtu.be/x", mimeType: "video/mp4", bytes: 0, title: "v",
  }).returning();
});

const input = (extra: Record<string, unknown> = {}) => parseBannerInput({ slot: "hero", alt: "Verano", title: " Verano ", mediaAssetId: asset.wide, ...extra })!;
const create = async (extra: Record<string, unknown> = {}) => (await createBanner(input(extra), actor)) as { id: string; version: number };

test.each([
  ["javascript: link", { linkUrl: "javascript:alert(1)" }],
  ["protocol-relative link", { linkUrl: "//evil.test" }],
  ["http link", { linkUrl: "http://megatravel.pe" }],
  ["startsOn after endsOn", { startsOn: "2026-12-10", endsOn: "2026-12-09" }],
  ["impossible date", { startsOn: "2026-02-30" }],
  ["countdown outside fin_catalogo_contador", { countdownEndsAt: "2026-12-10T05:00:00Z" }],
  ["invalid local countdown time", { slot: "fin_catalogo_contador", countdownEndsAt: "2026-12-10T24:00" }],
  ["non-ISO countdown", { slot: "fin_catalogo_contador", countdownEndsAt: "December 10, 2026 00:00:00Z" }],
  ["impossible countdown date", { slot: "fin_catalogo_contador", countdownEndsAt: "2026-02-30T00:00:00Z" }],
  ["countdown offset out of range", { slot: "fin_catalogo_contador", countdownEndsAt: "2026-12-10T00:00:00+24:00" }],
  ["unknown field", { state: "publicado" }],
  ["blank alt", { alt: "  " }],
  ["countdown in ordinary end banner", { slot: "fin_catalogo", countdownEnabled: true, endsOn: "2026-12-12" }],
  ["position 0", { position: 0 }],
  ["popup settings outside popup", { popupFrequency: "diaria" }],
  ["eyebrow outside fin_catalogo_contador and popup texto", { eyebrow: "Oferta" }],
  ["popupDelaySeconds 61", { slot: "popup", popupDelaySeconds: 61 }],
  ["countdown enabled without an end", { slot: "fin_catalogo_contador", countdownEnabled: true }],
  ["countdown in a popup noticia", { slot: "popup", popupKind: "noticia", countdownEnabled: true, endsOn: "2026-12-10" }],
  ["popupKind outside texto", { slot: "popup", popupFormat: "solo_imagen", popupKind: "noticia" }],
  ["slides outside carrusel", { slot: "popup", slides: [{ mediaAssetId: crypto.randomUUID() }] }],
  ["carrusel with its own media", { slot: "popup", popupFormat: "carrusel", slides: Array(3).fill({ mediaAssetId: crypto.randomUUID() }) }],
  ["carrusel with 2 slides", { slot: "popup", popupFormat: "carrusel", mediaAssetId: null, slides: Array(2).fill({ mediaAssetId: crypto.randomUUID() }) }],
  ["solo_imagen without media", { slot: "popup", popupFormat: "solo_imagen", mediaAssetId: null }],
])("R5: rejects %s", (_, extra) => {
  expect(parseBannerInput({ slot: "hero", alt: "Verano", title: "Verano", mediaAssetId: asset.wide, ...extra })).toBeNull();
});

test("R5: accepts safe links and the countdown of fin_catalogo_contador", () => {
  expect(input({ linkUrl: "/programas/roma" }).linkUrl).toBe("/programas/roma");
  expect(input({ linkUrl: "https://megatravel.pe/x" }).linkUrl).toBe("https://megatravel.pe/x");
  for (const countdownEndsAt of ["2026-12-10T00:00:00-05:00", "2026-12-10T05:00Z", "2026-12-10T10:30:00.000+05:30"])
    expect(input({ slot: "fin_catalogo_contador", countdownEndsAt }).countdownEndsAt).toEqual(new Date("2026-12-10T05:00:00Z"));
  expect(parseReorderItems([{ id: asset.wide, version: 1, position: 1 }, { id: asset.wide, version: 1, position: 2 }])).toBeNull();
});

test("018 B6: a local countdown round-trips in the configured time zone while public data uses the instant", async () => {
  const { id, version } = await create({ slot: "fin_catalogo_contador", countdownEndsAt: "2026-12-10T23:45" });
  expect((await listBannersForAdmin())[0].countdownEndsAt).toBe("2026-12-10T23:45:00.000");
  const [row] = await db().select().from(s.banners);
  expect(row.countdownEndsAt).toEqual(new Date("2026-12-11T04:45:00.000Z"));

  await db().update(s.settings).set({ timezone: "America/Phoenix" });
  expect(await updateBanner(id, version, input({ slot: "fin_catalogo_contador", countdownEndsAt: "2026-12-12T01:15:23.123" }), actor))
    .toEqual({ id, version: 2 });
  await setBannerState(id, 2, "publicado", actor);
  const active = await getActiveBanners(new Date("2026-12-11T12:00:00.000Z"));
  expect(active.fin_catalogo_contador[0].countdownEndsAt).toEqual(new Date("2026-12-12T08:15:23.123Z"));
  await db().update(s.settings).set({ timezone: "America/Lima" });
  expect((await listBannersForAdmin())[0].countdownEndsAt).toBe("2026-12-12T03:15:23.123");
});

test("013 R2: popup defaults, and an omitted countdownEnabled follows countdownEndsAt (005)", () => {
  expect(input({ slot: "popup" })).toMatchObject({ popupFormat: "texto", popupKind: "promocion", popupFrequency: "sesion", popupDelaySeconds: 2, slides: [] });
  expect(input({ slot: "fin_catalogo_contador", countdownEndsAt: "2026-12-10T05:00:00Z" }).countdownEnabled).toBe(true);
  expect(input({ slot: "fin_catalogo_contador" }).countdownEnabled).toBe(false);
  expect(input({ slot: "popup", mediaAssetId: null, eyebrow: " Hoy ", popupDelaySeconds: 0 })).toMatchObject({ mediaAssetId: null, eyebrow: "Hoy" });
});

test("R5 and 013 D2(a): creates in borrador with any image or a video; an unknown asset is validation", async () => {
  expect(await create({ title: "Video", mediaAssetId: asset.video })).toMatchObject({ version: 1 });
  expect(await create({ mediaAssetId: asset.square })).toMatchObject({ version: 1 });
  expect(await createBanner(input({ mediaAssetId: crypto.randomUUID() }), actor)).toEqual({ error: "validation" });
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
  const events = await db().select().from(s.cmsAuditEvents).where(sql`${s.cmsAuditEvents.entityId} = ${id}`);
  expect(events.map(({ action }) => action).sort()).toEqual(["alta", "cambio", "cambio", "estado"]);
  expect(events).toContainEqual(expect.objectContaining({ entity: "banner", record: "Otoño", summary: { fields: ["position"] } }));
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
    const { rows } = await db().execute(sql`select count(*)::int as n from pg_stat_activity
      where application_name = current_setting('application_name') and wait_event_type = 'Lock'`);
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
  await published({ slot: "fin_catalogo_contador", title: "Grilla", countdownEndsAt: "2026-12-10T05:00:00Z" });
  await published({ slot: "rompetrafico", title: "Rompe", linkUrl: "/x" });
  await published({ slot: "fin_catalogo", title: null, alt: "Oferta de cierre" });

  const active = await getActiveBanners(new Date("2026-12-06T15:00:00Z"));
  expect(active.hero.map(({ id }) => id)).toEqual([first, second]);
  expect(active.hero[0].media).toEqual({ kind: "video", url: "https://youtu.be/x", alt: "", width: null, height: null });
  expect(active.hero[1].media.url).toBe("https://media.test/develop/banners/wide.webp");
  expect(active.popup.map(({ title }) => title)).toEqual(["Popup 1"]);
  expect(active.fin_catalogo_contador[0].countdownEndsAt).toEqual(new Date("2026-12-10T05:00:00Z"));
  expect(active.fin_catalogo[0]).toMatchObject({ title: null, alt: "Oferta de cierre", countdownEnabled: false });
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
  expect(readFileSync(new URL("./banners.ts", import.meta.url), "utf8")).toMatch(/getPublicActiveBanners\(\): Promise<PublicActiveBanners> \{\s+"use cache";/);
});

test("013 api.md §5: the public banner type carries no asset UUIDs", () => {
  type Banners = Awaited<ReturnType<typeof getPublicActiveBanners>>;
  type Banner = Banners[keyof Banners][number];
  expectTypeOf<Banners>().toEqualTypeOf<PublicActiveBanners>();
  expectTypeOf<Extract<keyof Banner, "mediaAssetId" | "mobileMediaAssetId">>().toEqualTypeOf<never>();
  expectTypeOf<Extract<keyof Banner["slides"][number], "mediaAssetId">>().toEqualTypeOf<never>();
  expectTypeOf<Banner>().toHaveProperty("state");
  expectTypeOf<Banner>().toHaveProperty("version");
});

const carrusel = (extra: Record<string, unknown> = {}) => ({ slot: "popup", popupFormat: "carrusel", mediaAssetId: null,
  slides: [asset.wide, asset.square, asset.wide].map((mediaAssetId, i) => ({ mediaAssetId, title: `Slide ${i + 1}` })), ...extra });
const slideCount = () => db().$count(s.bannerSlides);

test("013 R2: video is validation in solo_imagen, mobile art and slides, and nothing is written", async () => {
  const video = (slides: unknown[]) => slides.map((slide, i) => (i === 2 ? { mediaAssetId: asset.video } : slide));
  for (const extra of [{ slot: "popup", popupFormat: "solo_imagen", mediaAssetId: asset.video }, { mobileMediaAssetId: asset.video },
    carrusel({ slides: video(carrusel().slides) })]) expect(await createBanner(input(extra), actor)).toEqual({ error: "validation" });
  expect([await db().$count(s.banners), await slideCount()]).toEqual([0, 0]);
});

test("013 R2: the carrusel and its 3 slides are saved, replaced and dropped with the banner version", async () => {
  const { id } = await create(carrusel());
  expect(await db().select({ position: s.bannerSlides.position, title: s.bannerSlides.title }).from(s.bannerSlides).orderBy(s.bannerSlides.position))
    .toEqual([1, 2, 3].map((position) => ({ position, title: `Slide ${position}` })));
  expect(await updateBanner(id, 1, input(carrusel({ slides: carrusel().slides.reverse() })), actor)).toEqual({ id, version: 2 });
  expect(await slideCount()).toBe(3);
  expect(await updateBanner(id, 2, input({ slot: "popup", popupFormat: "solo_imagen" }), actor)).toEqual({ id, version: 3 });
  expect(await slideCount()).toBe(0);
  const events = await db().select().from(s.cmsAuditEvents).where(sql`${s.cmsAuditEvents.entityId} = ${id}`);
  expect(events).toHaveLength(3);
  for (const event of events) expect(event.summary?.fields).toContain("slides");
});

test("013 R2: a failure while writing the slides rolls back the banner and every slide", async () => {
  const { id } = await create(carrusel());
  await db().execute(sql`create function fail_third_slide() returns trigger language plpgsql as
    $$ begin if new.position = 3 then raise exception 'slide 3'; end if; return new; end $$`);
  await db().execute(sql`create trigger fail_third_slide before insert on banner_slides for each row execute function fail_third_slide()`);
  try {
    await expect(updateBanner(id, 1, input(carrusel({ title: "Nuevo" })), actor)).rejects.toThrow();
    await expect(createBanner(input(carrusel({ title: "Otro" })), actor)).rejects.toThrow();
  } finally {
    await db().execute(sql`drop trigger fail_third_slide on banner_slides; drop function fail_third_slide()`);
  }
  expect(await db().select({ title: s.banners.title, version: s.banners.version }).from(s.banners)).toEqual([{ title: "Verano", version: 1 }]);
  expect(await slideCount()).toBe(3);
});

test("013 R2: public popups, mobile art and countdown to the end of endsOn in settings.timezone; admin list has every banner", async () => {
  await published(carrusel({ title: "Carrusel", position: 1 }));
  await published({ slot: "fin_catalogo_contador", title: "Grilla", mobileMediaAssetId: asset.square, eyebrow: "Hoy", buttonLabel: "Ver",
    countdownEnabled: true, endsOn: "2026-12-10" });
  const draft = await create({ slot: "popup", popupFormat: "texto", mediaAssetId: null, title: "Texto", position: 2 });
  const active = await getActiveBanners(new Date("2026-12-06T15:00:00Z"));
  expect(active.popup[0]).toMatchObject({ title: "Carrusel", media: null, popupFormat: "carrusel", countdownEnabled: false, countdownEndsAt: null });
  expect(active.popup[0].slides.map(({ position, media }) => [position, media.url])).toEqual([
    [1, "https://media.test/develop/banners/wide.webp"], [2, "https://media.test/develop/banners/square.webp"], [3, "https://media.test/develop/banners/wide.webp"]]);
  expect(active.fin_catalogo_contador[0]).toMatchObject({ eyebrow: "Hoy", buttonLabel: "Ver", countdownEnabled: true,
    countdownEndsAt: new Date("2026-12-11T04:59:59.999Z"), mobileMedia: { kind: "image", url: "https://media.test/develop/banners/square.webp" } });
  await db().delete(s.bannerSlides).where(sql`${s.bannerSlides.position} = 3`);
  expect((await getActiveBanners(new Date("2026-12-06T15:00:00Z"))).popup).toEqual([]);
  const admin = await listBannersForAdmin();
  expect(admin.map(({ slot, title, state, version }) => [slot, title, state, version])).toEqual([
    ["fin_catalogo_contador", "Grilla", "publicado", 2], ["popup", "Carrusel", "publicado", 2], ["popup", "Texto", "borrador", 1]]);
  expect(admin.find(({ id }) => id === draft.id)).toMatchObject({ media: null, mobileMedia: null, slides: [] });
});

test("ADR-005: the admin read pairs each version with its own slides, so saving it cannot overwrite a concurrent edit", async () => {
  const at = (n: number) => input(carrusel({ title: `v${n}`, slides: carrusel().slides.map((slide) => ({ ...slide, title: `v${n}` })) }));
  const { id } = (await createBanner(at(1), actor)) as { id: string };
  const consistent = async () => {
    const [banner] = await listBannersForAdmin();
    return banner.slides.every(({ title }) => title === `v${banner.version}`) && banner.title === `v${banner.version}`;
  };
  // Concurrent saves and admin reads: every read is one snapshot (banner version and slides of that same version).
  for (let version = 1; version <= 20; version++) {
    const [saved, ...reads] = await Promise.all([updateBanner(id, version, at(version + 1), actor), ...Array.from({ length: 5 }, consistent)]);
    expect(saved).toEqual({ id, version: version + 1 });
    expect(reads).toEqual(Array(5).fill(true));
  }
  // Two editors open version 21; the second save is a conflict and leaves the first editor's banner and slides untouched.
  const [opened] = await listBannersForAdmin();
  expect(await updateBanner(id, opened.version, at(100), actor)).toEqual({ id, version: 22 });
  expect(await updateBanner(id, opened.version, input(carrusel({ title: "Pisado" })), actor)).toEqual({ error: "conflict" });
  const [after] = await listBannersForAdmin();
  expect([after.version, after.title, ...after.slides.map(({ title }) => title)]).toEqual([22, "v100", "v100", "v100", "v100"]);
});

test("013 api.md §5: the admin read carries every asset UUID, so two videos with the same URL are kept apart", async () => {
  const [{ id: twin }] = await db().insert(s.mediaAssets).values({ folder: "banners", kind: "video", source: "external",
    externalUrl: "https://youtu.be/x", mimeType: "video/mp4", bytes: 0, title: "v2" }).returning();
  const { id } = await create({ mediaAssetId: twin, mobileMediaAssetId: asset.square });
  const popup = await create(carrusel({ slides: [asset.square, asset.wide, asset.square].map((mediaAssetId) => ({ mediaAssetId })) }));
  const admin = await listBannersForAdmin();
  const hero = admin.find((banner) => banner.id === id)!;
  expect(hero).toMatchObject({ mediaAssetId: twin, mobileMediaAssetId: asset.square, media: { kind: "video", url: "https://youtu.be/x" } });
  expect(admin.find((banner) => banner.id === popup.id)!.slides.map(({ mediaAssetId }) => mediaAssetId)).toEqual([asset.square, asset.wide, asset.square]);
  // Saving what the editor read keeps the twin, not the first asset with that URL.
  const { mediaAssetId, mobileMediaAssetId } = hero;
  expect(await updateBanner(id, hero.version, input({ title: "Editado", mediaAssetId, mobileMediaAssetId }), actor)).toEqual({ id, version: 2 });
  const [row] = await db().select({ media: s.banners.mediaAssetId }).from(s.banners).where(sql`${s.banners.id} = ${id}`);
  expect(row.media).toBe(twin);
  await setBannerState(id, 2, "publicado", actor);
  expect((await getActiveBanners()).hero[0]).not.toHaveProperty("mediaAssetId");
});

test("013 api.md §5: media options for /admin/banners carry the public URL, kind, folder, alt and size", async () => {
  expect(await listBannerMediaOptions()).toEqual([
    { id: asset.square, title: "square", folder: "banners", kind: "image", url: "https://media.test/develop/banners/square.webp", alt: "Alt square", width: 800, height: 800 },
    { id: asset.video, title: "v", folder: "banners", kind: "video", url: "https://youtu.be/x", alt: "", width: null, height: null },
    { id: asset.wide, title: "wide", folder: "banners", kind: "image", url: "https://media.test/develop/banners/wide.webp", alt: "Alt wide", width: 1200, height: 675 },
  ]);
});
