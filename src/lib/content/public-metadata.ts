import type { Metadata } from "next";
import type { AnalyticsPage } from "../../components/public/ga4-analytics";
import { safeHttpsUrl } from "./format";
import { getPublicAnalyticsConfig } from "./public-analytics-config";
import { getPublicSiteOrigin } from "./public-origin";

type SocialImage = { url: string; alt: string; width?: number | null; height?: number | null };
type PublicMetadataOptions = {
  title: string;
  description: string;
  path: string;
  indexable: boolean;
  images?: readonly (SocialImage | null | undefined)[];
};

export const unavailableProgramMetadata: Metadata = {
  title: "Programa no disponible | Megatravel",
  description: "No encontramos este programa con salidas disponibles.",
  robots: { index: false },
};

/** The path comes from the local page, never request headers or a query string. */
export function getPublicCanonicalUrl(path: string): string | null {
  const origin = getPublicSiteOrigin();
  return origin ? `${origin}${path}` : null;
}

function selectSocialImage(images: PublicMetadataOptions["images"] = [], alt: string) {
  for (const image of images) {
    if (!image) continue;
    const url = safeHttpsUrl(image.url);
    if (!url) continue;
    const { width, height } = image;
    const dimensions = width && height && width > 0 && height > 0 && Number.isInteger(width) && Number.isInteger(height)
      ? { width, height }
      : {};
    return { url, alt: image.alt.trim() || alt, ...dimensions };
  }
  const url = getPublicCanonicalUrl("/seo-og.png");
  return url ? { url, alt: "Megatravel", width: 1200, height: 630 } : null;
}

export function buildPublicMetadata({ title, description, path, indexable, images }: PublicMetadataOptions): Metadata {
  const url = getPublicCanonicalUrl(path);
  const image = selectSocialImage(images, title);
  const social = { title, description, ...(image ? { images: [image] } : {}) };
  return {
    title, description,
    ...(url ? { alternates: { canonical: url } } : {}),
    ...(indexable && url ? {} : { robots: { index: false } }),
    openGraph: { ...social, ...(url ? { url } : {}), type: "website", siteName: "Megatravel", locale: "es_PE" },
    twitter: { ...social, card: "summary_large_image" },
  };
}

export function serializeJsonLd(value: object): string {
  return JSON.stringify(value).replaceAll("<", "\\u003c");
}

export type PublicPageAnalytics = { measurementId: string; page: AnalyticsPage };

export function getPublicPageAnalytics(eligiblePublicHost: boolean, page: AnalyticsPage | null): PublicPageAnalytics | null {
  const measurementId = getPublicAnalyticsConfig(eligiblePublicHost);
  return measurementId && page ? { measurementId, page } : null;
}
