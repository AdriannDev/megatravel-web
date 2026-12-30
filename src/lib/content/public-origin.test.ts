import { afterEach, expect, test, vi } from "vitest";
import { getPublicSiteOrigin, isIndexableHost } from "./public-origin";

afterEach(() => vi.unstubAllEnvs());

test("only the configured authority can be indexed when indexing is enabled", () => {
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://catalogo.example:8443/");
  vi.stubEnv("SEO_INDEXABLE", "1");
  vi.stubEnv("RAILWAY_ENVIRONMENT_NAME", "production");
  expect(getPublicSiteOrigin()).toBe("https://catalogo.example:8443");
  expect(isIndexableHost("CATALOGO.example:8443")).toBe(true);
  expect(isIndexableHost("catalogo.example")).toBe(false);
  expect(isIndexableHost("catalogo.example:8443, preview.example")).toBe(false);
  expect(isIndexableHost(null)).toBe(false);

  vi.stubEnv("SEO_INDEXABLE", "0");
  expect(isIndexableHost("catalogo.example:8443")).toBe(false);
});

test("Railway preview remains excluded even when the index flag and origin match", () => {
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://preview.example");
  vi.stubEnv("SEO_INDEXABLE", "1");
  vi.stubEnv("RAILWAY_ENVIRONMENT_NAME", "develop");
  expect(isIndexableHost("preview.example")).toBe(false);

  vi.stubEnv("RAILWAY_ENVIRONMENT_NAME", "production");
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://preview.up.railway.app");
  expect(isIndexableHost("preview.up.railway.app")).toBe(false);
});

test.each([
  undefined, "", "http://catalogo.example", "https://catalogo.example/peru", "https://catalogo.example/a/..",
  "https://catalogo.example/?", "https://catalogo.example/#", "https://user@catalogo.example", "https://catalogo.example\\",
])("no public origin is available for %j", (origin) => {
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", origin);
  vi.stubEnv("SEO_INDEXABLE", "1");
  expect(getPublicSiteOrigin()).toBeNull();
  expect(isIndexableHost("catalogo.example")).toBe(false);
});
