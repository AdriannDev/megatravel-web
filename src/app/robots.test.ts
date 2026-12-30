import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { headers } from "next/headers";
import robots from "./robots";

vi.mock("next/headers", () => ({ headers: vi.fn() }));

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://viajes.example");
  vi.stubEnv("SEO_INDEXABLE", "1");
  vi.stubEnv("RAILWAY_ENVIRONMENT_NAME", "");
});

afterEach(() => vi.unstubAllEnvs());

test("announces the configured sitemap and leaves noindex responses crawlable on the public host", async () => {
  vi.mocked(headers).mockResolvedValue(new Headers({ host: "viajes.example" }));
  expect(await robots()).toEqual({ rules: { userAgent: "*", allow: "/" }, sitemap: "https://viajes.example/sitemap.xml" });
});

test.each(["preview.up.railway.app", "alternate.example"])("omits the sitemap on %s even with a forged forwarded host", async (host) => {
  vi.mocked(headers).mockResolvedValue(new Headers({ host, "x-forwarded-host": "viajes.example" }));
  expect(await robots()).toEqual({ rules: { userAgent: "*" } });
});

test("omits the sitemap while indexing is switched off", async () => {
  vi.stubEnv("SEO_INDEXABLE", "0");
  vi.mocked(headers).mockResolvedValue(new Headers({ host: "viajes.example" }));
  expect(await robots()).toEqual({ rules: { userAgent: "*" } });
});
