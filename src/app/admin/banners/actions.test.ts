import { updateTag } from "next/cache";
import { beforeEach, expect, test, vi } from "vitest";
import { type Role, validateSessionToken } from "../../../lib/auth/session";
import * as remove from "../../../lib/content/delete";
import * as banners from "../../../lib/media/banners";
import { confirmDelete, previewDelete } from "../programas/actions";
import { createBannerAction, reorderBannersAction, setBannerStateAction, updateBannerAction } from "./actions";

const cookie = vi.hoisted(() => ({ value: "token" as string | undefined }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => (cookie.value ? { value: cookie.value } : undefined) }) }));
vi.mock("next/navigation", () => ({ redirect: vi.fn(() => { throw new Error("NEXT_REDIRECT"); }) }));
vi.mock(import("../../../lib/auth/session"), async (importOriginal) => ({ ...(await importOriginal()), validateSessionToken: vi.fn() }));
vi.mock(import("../../../lib/media/banners"), async (importOriginal) => ({
  ...(await importOriginal()),
  createBanner: vi.fn(async () => ({ id: ID, version: 1 })),
  updateBanner: vi.fn(async () => ({ id: ID, version: 2 })),
  setBannerState: vi.fn(async () => ({ id: ID, state: "publicado" as const, version: 2 })),
  reorderBanners: vi.fn(async () => ({ updated: 1 })),
}));

vi.mock("next/cache", () => ({ updateTag: vi.fn() }));
vi.mock(import("../../../lib/content/delete"), async (importOriginal) => ({
  ...(await importOriginal()),
  previewDelete: vi.fn(async () => ({ counts: COUNTS, token: "signed" })),
  confirmDelete: vi.fn(async () => ({ deleted: COUNTS })),
}));

const COUNTS = { banners: 1, banner_slides: 3 };
const ID = "00000000-0000-4000-8000-000000000001";
const ASSET = "00000000-0000-4000-8000-000000000002";
const FIELDS = { slot: "hero", alt: "Playas en verano", title: "Verano", mediaAssetId: ASSET };
const ACTIONS = [
  ["createBannerAction", () => createBannerAction(FIELDS), banners.createBanner],
  ["updateBannerAction", () => updateBannerAction({ id: ID, version: 1, ...FIELDS }), banners.updateBanner],
  ["setBannerStateAction", () => setBannerStateAction({ id: ID, version: 1, state: "publicado" }), banners.setBannerState],
  ["reorderBannersAction", () => reorderBannersAction({ slot: "hero", items: [{ id: ID, version: 1, position: 2 }] }), banners.reorderBanners],
] as const;
const ROLES: [Role, boolean][] = [["marketing", true], ["producto", true], ["administrador", true], ["ventas", false], ["reservas", false]];

beforeEach(() => {
  vi.clearAllMocks();
  cookie.value = "token";
});

test.each(ROLES.flatMap(([role, allowed]) => ACTIONS.map(([name, run, service]) => [role, name, allowed, run, service] as const)))(
  "Spec 014 R2: %s → %s allowed=%s, checked before the service",
  async (role, _name, allowed, run, service) => {
    vi.mocked(validateSessionToken).mockResolvedValue({ userId: "user-id", role });
    const result = await run();
    if (allowed) expect(service).toHaveBeenCalledOnce();
    else expect([result, vi.mocked(service).mock.calls.length]).toEqual([{ error: "forbidden" }, 0]);
  },
);

test.each(ACTIONS)("R7: %s without a session redirects to login without touching the service", async (_name, run, service) => {
  cookie.value = undefined;
  await expect(run()).rejects.toThrow("NEXT_REDIRECT");
  expect(service).not.toHaveBeenCalled();
});

test("R5: malformed input is validation and never reaches the service", async () => {
  vi.mocked(validateSessionToken).mockResolvedValue({ userId: "user-id", role: "marketing" });
  expect(await createBannerAction({ ...FIELDS, linkUrl: "javascript:alert(1)" })).toEqual({ error: "validation" });
  expect(await updateBannerAction({ ...FIELDS, id: ID, version: 0 })).toEqual({ error: "validation" });
  expect(await createBannerAction({ ...FIELDS, slot: "popup", popupDelaySeconds: 61 })).toEqual({ error: "validation" });
  expect(await setBannerStateAction({ id: ID, version: 1, state: "archivado" })).toEqual({ error: "validation" });
  expect(await reorderBannersAction({ slot: "lateral", items: [{ id: ID, version: 1, position: 1 }] })).toEqual({ error: "validation" });
  expect(banners.createBanner).not.toHaveBeenCalled();
});

test.each(["marketing", "producto"] as const)("013 R2 (002 R8): %s cannot preview or confirm deleting a banner", async (role) => {
  vi.mocked(validateSessionToken).mockResolvedValue({ userId: "user-id", role });
  expect(await previewDelete("banner", ID)).toEqual({ error: "forbidden" });
  expect(await confirmDelete("banner", ID, { counts: COUNTS, token: "signed" })).toEqual({ error: "forbidden" });
  expect([remove.previewDelete, remove.confirmDelete, updateTag].map((fn) => vi.mocked(fn).mock.calls.length)).toEqual([0, 0, 0]);
});

test("013 R2: the Administrador confirms the banners + banner_slides count and invalidates the public catalog; a change is a conflict", async () => {
  vi.mocked(validateSessionToken).mockResolvedValue({ userId: "admin-id", role: "administrador" });
  const issued = await previewDelete("banner", ID);
  expect(issued).toEqual({ counts: COUNTS, token: "signed" });
  expect(await confirmDelete("banner", ID, issued)).toEqual({ deleted: COUNTS });
  expect(remove.confirmDelete).toHaveBeenCalledWith("banner", ID, issued, "admin-id");
  expect(updateTag).toHaveBeenCalledExactlyOnceWith("public-catalog");
  vi.mocked(remove.confirmDelete).mockResolvedValueOnce({ error: "conflict" });
  expect(await confirmDelete("banner", ID, issued)).toEqual({ error: "conflict" });
  expect(updateTag).toHaveBeenCalledOnce();
});
