import { eq } from "drizzle-orm";
import { beforeAll, beforeEach, expect, test, vi } from "vitest";
import { getDb } from "../../db/client";
import { bannerSlides, banners, cmsAuditEvents, mediaAssets, optionalTours, programMedia, programs, tourCatalog } from "../../db/schema";
import { registerTestSchema } from "../../db/test-schema";
import { deleteMediaAsset, listLibrary, mediaUsage } from "./library";
import { deleteMediaObject } from "./storage";

vi.mock(import("./storage"), async (load) => ({ ...await load(), deleteMediaObject: vi.fn() }));
registerTestSchema();
const admin = { role: "administrador", userId: "00000000-0000-4000-8000-000000000001" } as const;
const image = { kind: "image", source: "r2", mimeType: "image/webp", bytes: 10, width: 10, height: 10, sha256: "a".repeat(64) } as const;
const asset = (key: string, title: string, folder: "programas" | "banners" = "programas") => ({
  ...image, folder, title, objectKey: `develop/${folder}/${key}.webp`,
});

beforeAll(() => vi.stubEnv("R2_PUBLIC_BASE_URL", "https://media.test"));
beforeEach(async () => {
  vi.resetAllMocks();
  await getDb().delete(programs);
  await getDb().delete(banners);
  await getDb().delete(tourCatalog);
  await getDb().delete(mediaAssets);
});

test("010 B1: paginates images, returns folder counts, and matches a literal substring in titles or tags", async () => {
  const db = getDb();
  const [tagged, title] = await db.insert(mediaAssets).values([
    { ...asset("tag", "Roma"), tags: ["VIAJE AL PERÚ"] },
    asset("title", "Cusco 50%_descuento", "banners"),
    { folder: "banners", kind: "video", source: "external", externalUrl: "https://example.com/video", mimeType: "text/html", bytes: 0, title: "Video" },
  ]).returning();
  await db.insert(mediaAssets).values(Array.from({ length: 49 }, (_, i) => ({ ...asset(`photo-${i}`, "Cusco"), createdAt: new Date(2020, 0, i + 1) })));
  const first = await listLibrary({ folder: "programas" });
  expect(first).toMatchObject({ nextPage: 2, counts: { programas: 50, banners: 1, aerolineas: 0 }, total: 50 });
  expect(first.items).toHaveLength(48);
  expect(first.items[0]).toMatchObject({ id: tagged.id, url: "https://media.test/develop/programas/tag.webp", usageCount: 0 });
  expect((await listLibrary({ folder: "programas", page: 2 })).items).toHaveLength(2);
  expect((await listLibrary({ search: "al per" })).items.map(({ id }) => id)).toEqual([tagged.id]);
  expect((await listLibrary({ search: "%_" })).items.map(({ id }) => id)).toEqual([title.id]);
});

test("010 B2: uses identify the program, banner slots, slides and tours and block deletion", async () => {
  const db = getDb();
  const [used] = await db.insert(mediaAssets).values(asset("used", "Usada")).returning();
  const [program] = await db.insert(programs).values({ mtpeCode: 22001, title: "Cusco", days: 4, nights: 3 }).returning();
  await db.insert(programMedia).values({ programId: program.id, mediaAssetId: used.id, slot: "hero", position: 0 });
  const [banner, popup] = await db.insert(banners).values([
    { slot: "hero", title: "Banner", alt: "Foto", mediaAssetId: used.id, mobileMediaAssetId: used.id },
    { slot: "popup", title: "Popup", alt: "Carrusel", popupFormat: "carrusel" },
  ]).returning();
  await db.insert(bannerSlides).values({ bannerId: popup.id, mediaAssetId: used.id, position: 1 });
  const [tour] = await db.insert(tourCatalog).values({ name: "Valle Sagrado", body: "Excursión", mediaAssetId: used.id }).returning();
  const usage = await mediaUsage(used.id);
  expect(usage.programs).toEqual([{ id: program.id, mtpe: "MTPE-22001", title: "Cusco", slot: "hero" }]);
  expect(usage.tours).toEqual([{ id: tour.id, name: "Valle Sagrado" }]);
  expect(usage.banners).toHaveLength(3);
  expect(usage.banners.filter(({ id }) => id === banner.id)).toHaveLength(2);
  expect(usage.banners).toContainEqual(expect.objectContaining({ id: popup.id }));
  expect((await listLibrary({})).items[0].usageCount).toBe(5);
  expect(await deleteMediaAsset(used.id, admin)).toEqual({ error: "in_use", usage });
  expect(await db.$count(mediaAssets)).toBe(1);
  expect(deleteMediaObject).not.toHaveBeenCalled();
});

test("025 R4: an image used only by an own tour lists its program and blocks deletion", async () => {
  const db = getDb();
  const [used] = await db.insert(mediaAssets).values(asset("tour-sample", "Imagen de ejemplo")).returning();
  const [program] = await db.insert(programs).values({ mtpeCode: 22001, title: "Programa de ejemplo", days: 4, nights: 3 }).returning();
  const [tour] = await db.insert(optionalTours).values({ programId: program.id, name: "Excursión de ejemplo", body: "", position: 0, mediaAssetId: used.id }).returning();
  const usage = await mediaUsage(used.id);
  expect(usage.programs).toEqual([{ id: program.id, mtpe: "MTPE-22001", title: program.title, slot: `Tour opcional 1 · ${tour.name}` }]);
  expect((await listLibrary({})).items[0].usageCount).toBe(1);
  expect(await deleteMediaAsset(used.id, admin)).toEqual({ error: "in_use", usage });
  expect(deleteMediaObject).not.toHaveBeenCalled();
});

test("010 B2: only an admin deletes, and a failed R2 cleanup logs the orphan after commit", async () => {
  const db = getDb();
  const [unused] = await db.insert(mediaAssets).values(asset("unused", "Libre")).returning();
  for (const role of ["marketing", "producto", "ventas", "reservas"] as const) {
    expect(await deleteMediaAsset(unused.id, { ...admin, role })).toEqual({ error: "forbidden" });
  }
  expect(deleteMediaObject).not.toHaveBeenCalled();
  vi.mocked(deleteMediaObject).mockImplementationOnce(async () => {
    expect(await db.$count(mediaAssets, eq(mediaAssets.id, unused.id))).toBe(0);
    expect(await db.select().from(cmsAuditEvents).where(eq(cmsAuditEvents.entityId, unused.id))).toMatchObject([
      { actor: admin.userId, entity: "media", action: "baja", record: "Libre" },
    ]);
    throw new Error("R2 unavailable");
  });
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    expect(await deleteMediaAsset(unused.id, admin)).toEqual({ ok: true });
    expect(log).toHaveBeenCalledWith(`media_r2_delete_orphan key=${unused.objectKey} error=Error`);
    expect(await db.$count(mediaAssets)).toBe(0);
  } finally {
    log.mockRestore();
  }
});
