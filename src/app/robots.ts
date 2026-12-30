import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { getPublicSiteOrigin, isIndexableHost } from "../lib/content/public-origin";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const origin = getPublicSiteOrigin();
  const host = (await headers()).get("host");
  if (!origin || !isIndexableHost(host)) return { rules: { userAgent: "*" } };
  return { rules: { userAgent: "*", allow: "/" }, sitemap: `${origin}/sitemap.xml` };
}
