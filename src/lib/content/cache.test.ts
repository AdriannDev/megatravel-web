import { updateTag } from "next/cache";
import { beforeEach, expect, test, vi } from "vitest";
import { createBannerAction } from "../../app/admin/banners/actions";
import { upsertCatalogItemAction } from "../../app/admin/catalogos/actions";
import { saveProgramMediaAction } from "../../app/admin/medios/actions";
import { syncMegaBlogAction } from "../../app/admin/mega-blog/actions";
import { setProgramState } from "../../app/admin/programas/actions";
import { assignPromotion } from "../../app/admin/promociones/actions";
import { retireDeparturesAction } from "../../app/admin/salidas/actions";
import { ForbiddenError, requireRole } from "../auth/dal";
import * as banners from "../media/banners";
import { syncMegaBlog } from "../media/blog";
import * as programMedia from "../media/program-media";
import * as batch from "./batch";
import { PUBLIC_CATALOG_TAG, invalidatePublicCatalog, programTag } from "./cache";
import * as catalogs from "./catalogs";
import * as programs from "./programs";
import * as promotions from "./promotions";

vi.mock("next/cache", () => ({ updateTag: vi.fn() }));
vi.mock(import("../auth/dal"), async (original) => ({ ...(await original()), requireRole: vi.fn() }));
vi.mock(import("./programs"), async (original) => ({ ...(await original()), setProgramState: vi.fn() }));
vi.mock(import("./batch"), async (original) => ({ ...(await original()), retireDepartures: vi.fn() }));
vi.mock(import("./promotions"), async (original) => ({ ...(await original()), assignPromotion: vi.fn() }));
vi.mock(import("./catalogs"), async (original) => ({ ...(await original()), upsertCatalogItem: vi.fn() }));
vi.mock(import("../media/banners"), async (original) => ({ ...(await original()), createBanner: vi.fn() }));
vi.mock(import("../media/program-media"), async (original) => ({ ...(await original()), saveProgramMedia: vi.fn() }));
vi.mock(import("../media/blog"), async (original) => ({ ...(await original()), syncMegaBlog: vi.fn() }));

const ID = "00000000-0000-4000-8000-000000000001";
const TARGETS = [{ id: ID, version: 1 }];

beforeEach(() => {
  vi.mocked(updateTag).mockReset();
  vi.mocked(requireRole).mockReset().mockResolvedValue({ userId: "user", role: "administrador" });
});

test("tags of the public cached loaders", () => {
  expect(PUBLIC_CATALOG_TAG).toBe("public-catalog");
  expect(programTag(10038)).toBe("public-program-10038");
});

test("invalidatePublicCatalog calls updateTag and only tolerates running outside Next.js", () => {
  invalidatePublicCatalog();
  expect(updateTag).toHaveBeenCalledWith("public-catalog");
  vi.mocked(updateTag).mockImplementationOnce(() => {
    throw new Error("updateTag can only be called from within a Server Action. To invalidate…");
  });
  expect(() => invalidatePublicCatalog()).not.toThrow();
  vi.mocked(updateTag).mockImplementationOnce(() => {
    throw new Error("boom");
  });
  expect(invalidatePublicCatalog).toThrow("boom");
});

test("invalidatePublicCatalog propagates the missing-context error inside a Next.js server (e.g. a Route Handler)", () => {
  vi.stubEnv("NEXT_RUNTIME", "nodejs");
  try {
    vi.mocked(updateTag).mockImplementationOnce(() => {
      throw new Error("updateTag can only be called from within a Server Action. To invalidate…");
    });
    expect(invalidatePublicCatalog).toThrow("updateTag can only be called from within a Server Action");
  } finally {
    vi.unstubAllEnvs();
  }
});

// One write per CMS action zone (013 R5: the 6 zones, mega-blog below): `write` mocks the content function, `run(valid)` calls the action.
const zones = [
  { zone: "programas", write: vi.mocked(programs.setProgramState), run: (ok: boolean) => setProgramState(ID, "publicado", ok ? "Listo" : " ") },
  { zone: "salidas", write: vi.mocked(batch.retireDepartures), run: (ok: boolean) => retireDeparturesAction(ok ? TARGETS : [], "Agotada") },
  { zone: "promociones", write: vi.mocked(promotions.assignPromotion), run: (ok: boolean) => assignPromotion(ok ? TARGETS : [], null) },
  { zone: "banners", write: vi.mocked(banners.createBanner), run: (ok: boolean) => createBannerAction({ slot: "hero", title: "B", mediaAssetId: ok ? ID : null }) },
  { zone: "medios", write: vi.mocked(programMedia.saveProgramMedia), run: (ok: boolean) => saveProgramMediaAction({ programId: ID, version: 1, items: ok ? [] : null }) },
  { zone: "catalogos", write: vi.mocked(catalogs.upsertCatalogItem), run: (ok: boolean) => upsertCatalogItemAction(ok ? "zone" : "nope", null, { name: "Asia" }) },
] as const;

test.each(zones)("$zone: invalidates only after a successful write", async ({ write, run }) => {
  (write as ReturnType<typeof vi.fn>).mockResolvedValue({ id: ID, version: 2 });
  await expect(run(true)).resolves.toEqual({ id: ID, version: 2 });
  expect(updateTag).toHaveBeenCalledExactlyOnceWith("public-catalog");
  vi.mocked(updateTag).mockClear();

  (write as ReturnType<typeof vi.fn>).mockResolvedValue({ error: "conflict" });
  await expect(run(true)).resolves.toEqual({ error: "conflict" });
  await expect(run(false)).resolves.toEqual({ error: "validation" });
  vi.mocked(requireRole).mockRejectedValue(new ForbiddenError());
  await expect(run(true)).resolves.toEqual({ error: "forbidden" });
  expect(updateTag).not.toHaveBeenCalled();
});

test("mega-blog: syncMegaBlogAction invalidates only when the sync result is ok (005 §11.3, R12)", async () => {
  vi.mocked(syncMegaBlog).mockResolvedValue({ status: "ok", itemsCount: 6, syncedAt: new Date("2026-12-07T05:15:00Z") });
  await expect(syncMegaBlogAction()).resolves.toEqual({ status: "ok", itemsCount: 6, syncedAt: "2026-12-07T05:15:00.000Z" });
  expect(updateTag).toHaveBeenCalledExactlyOnceWith("public-catalog");
  vi.mocked(updateTag).mockClear();

  for (const result of [
    { status: "error", errorCode: "TIMEOUT" }, { status: "rate_limited" }, { status: "skipped", lastOkAt: new Date() },
  ] as const) {
    vi.mocked(syncMegaBlog).mockResolvedValueOnce(result);
    await expect(syncMegaBlogAction()).resolves.toHaveProperty("error");
  }
  vi.mocked(requireRole).mockRejectedValue(new ForbiddenError());
  await expect(syncMegaBlogAction()).resolves.toEqual({ error: "forbidden" });
  expect(updateTag).not.toHaveBeenCalled();
});
