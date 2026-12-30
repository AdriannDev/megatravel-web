import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { headers } from "next/headers";
import sitemap from "./sitemap";

const { loadSnapshot } = vi.hoisted(() => ({ loadSnapshot: vi.fn() }));
vi.mock("next/headers", () => ({ headers: vi.fn() }));
vi.mock("../lib/content/public-catalog", async (importOriginal) => ({
  ...await importOriginal<typeof import("../lib/content/public-catalog")>(),
  loadPublishedCatalogSnapshot: loadSnapshot,
}));

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://viajes.example");
  vi.stubEnv("SEO_INDEXABLE", "1");
  vi.stubEnv("RAILWAY_ENVIRONMENT_NAME", "");
  vi.stubEnv("HOME_DEMO_CATALOG", "0");
  vi.mocked(headers).mockResolvedValue(new Headers({ host: "viajes.example" }));
  loadSnapshot.mockReset().mockResolvedValue([]);
});

afterEach(() => vi.unstubAllEnvs());

test("uses the eligible snapshot for canonical URLs, saved lastmod and no duplicates", async () => {
  const lastModified = new Date("2026-11-03T09:20:00Z");
  const entry = { program: { code: 10040, title: "CRÚCERO & Perú" }, lastModified };
  loadSnapshot.mockResolvedValue([entry, { program: { code: 10041, title: "★" } }, entry]);
  expect(await sitemap()).toEqual([
    { url: "https://viajes.example/" },
    { url: "https://viajes.example/programas/10040-crucero-peru", lastModified },
    { url: "https://viajes.example/programas/10041-programa" },
  ]);
});

test("picks up publishing, title edits and retirement from the current snapshot", async () => {
  loadSnapshot
    .mockResolvedValueOnce([{ program: { code: 10040, title: "Perú" } }])
    .mockResolvedValueOnce([{ program: { code: 10040, title: "Perú esencial" } }])
    .mockResolvedValueOnce([]);
  const home = { url: "https://viajes.example/" };
  expect(await sitemap()).toEqual([home, { url: "https://viajes.example/programas/10040-peru" }]);
  expect(await sitemap()).toEqual([home, { url: "https://viajes.example/programas/10040-peru-esencial" }]);
  expect(await sitemap()).toEqual([home]);
});

test("does not read the catalogue for an alternate host or an unconfigured origin", async () => {
  vi.mocked(headers).mockResolvedValue(new Headers({ host: "preview.up.railway.app", "x-forwarded-host": "viajes.example" }));
  expect(await sitemap()).toEqual([]);
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
  vi.mocked(headers).mockResolvedValue(new Headers({ host: "viajes.example" }));
  expect(await sitemap()).toEqual([]);
  expect(loadSnapshot).not.toHaveBeenCalled();
});

test("lists the empty home with a stale catalog setting", async () => {
  vi.stubEnv("HOME_DEMO_CATALOG", "1");
  expect(await sitemap()).toEqual([{ url: "https://viajes.example/" }]);
});
