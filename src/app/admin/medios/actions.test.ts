import { updateTag } from "next/cache";
import { beforeEach, expect, test, vi } from "vitest";
import { type Role, validateSessionToken } from "../../../lib/auth/session";
import { deleteMediaAsset, listLibrary, mediaUsage } from "../../../lib/media/library";
import { deleteMediaAssetAction, listLibraryAction, mediaUsageAction } from "./actions";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: "token" }) }) }));
vi.mock("next/navigation", () => ({ redirect: vi.fn(() => { throw new Error("NEXT_REDIRECT"); }) }));
vi.mock("next/cache", () => ({ updateTag: vi.fn() }));
vi.mock(import("../../../lib/auth/session"), async (load) => ({ ...await load(), validateSessionToken: vi.fn() }));
vi.mock(import("../../../lib/media/library"), async (load) => ({
  ...await load(), listLibrary: vi.fn(), mediaUsage: vi.fn(), deleteMediaAsset: vi.fn(),
}));

const ASSET = "00000000-0000-4000-8000-000000000001";
const USAGE = { programs: [], banners: [], tours: [] };
const ROLES: Role[] = ["administrador", "marketing", "producto", "ventas", "reservas"];

beforeEach(() => vi.resetAllMocks());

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
