import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { buildPublicMetadata, getPublicPageAnalytics, serializeJsonLd } from "./public-metadata";

beforeEach(() => vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://viajes.example/"));
afterEach(() => vi.unstubAllEnvs());

test("shares the same canonical URL and public HTTPS fallback for social metadata", () => {
  const fallback = { url: "https://viajes.example/seo-og.png", alt: "Megatravel", width: 1200, height: 630 };
  expect(buildPublicMetadata({
    title: "Megatravel", description: "Catálogo", path: "/", indexable: true,
    images: [{ url: "https://usuario:secreto@viajes.example/privada.webp", alt: "Privada" }],
  })).toMatchObject({
    alternates: { canonical: "https://viajes.example/" },
    openGraph: { url: "https://viajes.example/", locale: "es_PE", images: [fallback] },
    twitter: { card: "summary_large_image", images: [fallback] },
  });
});

test("omits canonical and institutional image without a valid public origin", () => {
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "http://viajes.example");
  const metadata = buildPublicMetadata({ title: "Megatravel", description: "Catálogo", path: "/", indexable: true });
  expect(metadata.alternates).toBeUndefined();
  expect(metadata.openGraph).toMatchObject({ locale: "es_PE" });
  expect(metadata.openGraph).not.toHaveProperty("url");
  expect(metadata.openGraph).not.toHaveProperty("images");
  expect(metadata.robots).toEqual({ index: false });
});

test("uses published alt text and never declares an unknown image dimension", () => {
  const metadata = buildPublicMetadata({
    title: "Megatravel", description: "Catálogo", path: "/", indexable: true,
    images: [{ url: "https://media.example/card.webp", alt: "Cusco", width: 800 }],
  });
  expect(metadata.openGraph?.images).toEqual([{ url: "https://media.example/card.webp", alt: "Cusco" }]);
});

test("preserves structured data while preventing a closing script tag in saved content", () => {
  const data = { "@context": "https://schema.org", "@type": "Organization", name: '</script><script>alert(1)</script>' };
  const json = serializeJsonLd(data);
  expect(json).not.toContain("<");
  expect(JSON.parse(json)).toEqual(data);
});

test("only passes GA4 configuration and eligible canonical page context to the public shell", () => {
  vi.stubEnv("ANALYTICS_PROVIDER", "ga4");
  vi.stubEnv("ANALYTICS_SITE_ID", "G-1234ABCDEF");
  const page = { kind: "program", mtpe: 10040, canonicalUrl: "https://viajes.example/programas/10040-peru" } as const;
  expect(getPublicPageAnalytics(true, page)).toEqual({ measurementId: "G-1234ABCDEF", page });
  expect(getPublicPageAnalytics(false, page)).toBeNull();
  expect(getPublicPageAnalytics(true, null)).toBeNull();
  vi.stubEnv("ANALYTICS_PROVIDER", "off");
  expect(getPublicPageAnalytics(true, page)).toBeNull();
});
