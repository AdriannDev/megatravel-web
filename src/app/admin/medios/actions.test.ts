import { updateTag } from "next/cache";
import { beforeEach, expect, test, vi } from "vitest";
import { type Role, validateSessionToken } from "../../../lib/auth/session";
import { setProgramDownloadAuto } from "../../../lib/media/downloads";
import { deleteMediaAsset, listLibrary, mediaUsage } from "../../../lib/media/library";
import { saveProgramMediaSlot } from "../../../lib/media/program-media";
import { deleteMediaAssetAction, listLibraryAction, mediaUsageAction, saveProgramMediaSlotAction, setProgramDownloadAutoAction } from "./actions";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: "token" }) }) }));
vi.mock("next/navigation", () => ({ redirect: vi.fn(() => { throw new Error("NEXT_REDIRECT"); }) }));
vi.mock("next/cache", () => ({ updateTag: vi.fn() }));
vi.mock(import("../../../lib/auth/session"), async (load) => ({ ...await load(), validateSessionToken: vi.fn() }));
vi.mock(import("../../../lib/media/downloads"), async (load) => ({ ...await load(), setProgramDownloadAuto: vi.fn() }));
vi.mock(import("../../../lib/media/program-media"), async (load) => ({ ...await load(), saveProgramMediaSlot: vi.fn() }));
vi.mock(import("../../../lib/media/library"), async (load) => ({
  ...await load(), listLibrary: vi.fn(), mediaUsage: vi.fn(), deleteMediaAsset: vi.fn(),
}));

const ASSET = "00000000-0000-4000-8000-000000000001";
const USAGE = { programs: [], banners: [], tours: [] };
const ROLES: Role[] = ["administrador", "marketing", "producto", "ventas", "reservas"];

beforeEach(() => vi.resetAllMocks());

test.each(ROLES)("R15: itinerary photos follow program media permissions for %s", async (role) => {
  vi.mocked(validateSessionToken).mockResolvedValue({ role, userId: "user-id" });
  vi.mocked(saveProgramMediaSlot).mockResolvedValue({ version: 3 });
  const items = [{ mediaAssetId: ASSET, caption: "Llegada" }];
  const result = await saveProgramMediaSlotAction({ programId: ASSET, version: 2, slot: "itinerary", items });

  if (role === "ventas" || role === "reservas") {
    expect(result).toEqual({ error: "forbidden" });
    expect(saveProgramMediaSlot).not.toHaveBeenCalled();
    expect(updateTag).not.toHaveBeenCalled();
  } else {
    expect(result).toEqual({ version: 3 });
    expect(saveProgramMediaSlot).toHaveBeenCalledExactlyOnceWith(ASSET, 2, "itinerary", items, "user-id");
    expect(updateTag).toHaveBeenCalledExactlyOnceWith("public-catalog");
  }
});

test.each(ROLES)("010 A1/A3: %s can browse and read usage, admins alone can delete", async (role) => {
  const session = { role, userId: "user-id" };
  vi.mocked(validateSessionToken).mockResolvedValue(session);
  vi.mocked(mediaUsage).mockResolvedValue(USAGE);
  vi.mocked(deleteMediaAsset).mockResolvedValue({ ok: true });

  await listLibraryAction({ folder: "programas", search: "lima", page: 2 });
  expect(listLibrary).toHaveBeenCalledExactlyOnceWith({ folder: "programas", search: "lima", page: 2 });
  expect(await mediaUsageAction(ASSET)).toEqual(USAGE);
  expect(mediaUsage).toHaveBeenCalledExactlyOnceWith(ASSET);
  expect(updateTag).not.toHaveBeenCalled();

  const result = await deleteMediaAssetAction(ASSET);
  if (role === "administrador") {
    expect(result).toEqual({ ok: true });
    expect(deleteMediaAsset).toHaveBeenCalledExactlyOnceWith(ASSET, session);
    expect(updateTag).toHaveBeenCalledExactlyOnceWith("public-catalog");
  } else {
    expect(result).toEqual({ error: "forbidden" });
    expect(deleteMediaAsset).not.toHaveBeenCalled();
  }
});

test("010 A3: forwards the usages of an asset in use without invalidating the catalog", async () => {
  vi.mocked(validateSessionToken).mockResolvedValue({ role: "administrador", userId: "user-id" });
  const usage = { ...USAGE, programs: [{ id: ASSET, mtpe: "MTPE-001", title: "Lima", slot: "hero" }] };
  vi.mocked(deleteMediaAsset).mockResolvedValue({ error: "in_use", usage });
  expect(await deleteMediaAssetAction(ASSET)).toEqual({ error: "in_use", usage });
  expect(updateTag).not.toHaveBeenCalled();
});

test("010 A1/A3: input validation runs before querying the library", async () => {
  vi.mocked(validateSessionToken).mockResolvedValue({ role: "administrador", userId: "user-id" });
  expect(await listLibraryAction({ page: 0 })).toEqual({ error: "validation" });
  expect(await mediaUsageAction("invalid")).toEqual({ error: "validation" });
  expect(await deleteMediaAssetAction("invalid")).toEqual({ error: "validation" });
  expect(listLibrary).not.toHaveBeenCalled();
  expect(mediaUsage).not.toHaveBeenCalled();
  expect(deleteMediaAsset).not.toHaveBeenCalled();
});

test.each(["administrador", "producto", "marketing"] as const)("006 B2: %s can save Auto CMS and only success invalidates the catalog", async (role) => {
  vi.mocked(validateSessionToken).mockResolvedValue({ role, userId: "user-id" });
  vi.mocked(setProgramDownloadAuto).mockResolvedValueOnce({ error: "conflict" })
    .mockResolvedValueOnce({ version: 3, kind: "word", mode: "auto" });

  expect(await setProgramDownloadAutoAction(ASSET, 2, "word")).toEqual({ error: "conflict" });
  expect(updateTag).not.toHaveBeenCalled();
  expect(await setProgramDownloadAutoAction(ASSET, 2, "word")).toEqual({ version: 3, kind: "word", mode: "auto" });
  expect(setProgramDownloadAuto).toHaveBeenLastCalledWith({ programId: ASSET, version: 2, kind: "word" }, "user-id");
  expect(updateTag).toHaveBeenCalledExactlyOnceWith("public-catalog");
});

test("006 B2: Auto CMS denies read-only roles and redirects restricted or missing sessions", async () => {
  for (const role of ["ventas", "reservas"] as const) {
    vi.mocked(validateSessionToken).mockResolvedValueOnce({ role, userId: "user-id" });
    expect(await setProgramDownloadAutoAction(ASSET, 2, "conditions")).toEqual({ error: "forbidden" });
  }
  vi.mocked(validateSessionToken).mockResolvedValueOnce({ role: "administrador", userId: "user-id", mustChangePassword: true })
    .mockResolvedValueOnce(null);
  await expect(setProgramDownloadAutoAction(ASSET, 2, "conditions")).rejects.toThrow("NEXT_REDIRECT");
  await expect(setProgramDownloadAutoAction(ASSET, 2, "conditions")).rejects.toThrow("NEXT_REDIRECT");
  expect(setProgramDownloadAuto).not.toHaveBeenCalled();
  expect(updateTag).not.toHaveBeenCalled();
});
