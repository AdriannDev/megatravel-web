import { hasRemoteMatch } from "next/dist/shared/lib/match-remote-pattern";
import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

it("applies the security headers to every path and disables the framework header", async () => {
  const { default: config } = await import("./next.config");
  expect(await config.headers?.()).toEqual([{
    source: "/:path*",
    headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
      { key: "Strict-Transport-Security", value: "max-age=31536000" },
    ],
  }]);
  expect(config.poweredByHeader).toBe(false);
});

it.each([
  ["https://media.example.test:8443/images/", [
    "http://media.example.test:8443/images/photo.webp",
    "https://media.example.test/images/photo.webp",
    "https://other.example.test:8443/images/photo.webp",
    "https://media.example.test:8443/images",
    "https://media.example.test:8443/images-other/photo.webp",
  ]],
  ["https://media-{one,two}.example.test/images/", [
    "https://media-one.example.test/images/photo.webp",
  ]],
  ["https://media.example.test/album[1-2]/", [
    "https://media.example.test/album1/photo.webp",
  ]],
])("matches the literal HTTPS base %s", async (base, denied) => {
  vi.stubEnv("R2_PUBLIC_BASE_URL", base);
  const { default: config } = await import("./next.config");
  const patterns = config.images?.remotePatterns ?? [];

  for (const url of denied) {
    expect(hasRemoteMatch([], patterns, new URL(url)), url).toBe(false);
  }
  expect(hasRemoteMatch([], patterns, new URL("nested/photo.webp", base))).toBe(true);
});

it.each([
  ["https://media.example.test", ["/photo.webp", "/nested/photo.webp"], [
    "https://media.example.test/",
    "https://other.example.test/photo.webp",
  ]],
  ["https://media.example.test/media", ["/media/photo.webp", "/media/nested/photo.webp"], [
    "https://media.example.test/media",
    "https://media.example.test/media/",
    "https://media.example.test/media-other/photo.webp",
    "https://media.example.test/photo.webp",
  ]],
])("matches direct and nested images under %s", async (base, allowed, denied) => {
  vi.stubEnv("R2_PUBLIC_BASE_URL", base);
  const { default: config } = await import("./next.config");
  const patterns = config.images?.remotePatterns ?? [];

  for (const pathname of allowed) {
    expect(hasRemoteMatch([], patterns, new URL(pathname, base)), pathname).toBe(true);
  }
  for (const url of denied) {
    expect(hasRemoteMatch([], patterns, new URL(url)), url).toBe(false);
  }
});

it.each([
  "http://media.example.test/images/",
  "https://*.example.test/images/",
  "https://media.example.test/images/**/",
])("rejects invalid base %s", async (base) => {
  vi.stubEnv("R2_PUBLIC_BASE_URL", base);
  await expect(import("./next.config")).rejects.toThrow("R2_PUBLIC_BASE_URL");
});
