import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { isHomeDemoEnabled } from "../lib/content/home-demo";
import { loadPublishedCatalogSnapshot } from "../lib/content/public-catalog";
import { getPublicSiteOrigin, isIndexableHost } from "../lib/content/public-origin";
import { buildPublicProgramPath } from "../lib/content/public-program-url";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = getPublicSiteOrigin();
  const host = (await headers()).get("host");
  if (!origin || !isIndexableHost(host)) return [];

  // The catalogue already caches eligible rows with its tag and expiry. Project the current snapshot for each host.
  const snapshot = await loadPublishedCatalogSnapshot();
  if (!snapshot.length && isHomeDemoEnabled()) return [];
  const programmes = new Map(snapshot.map(({ program, lastModified }) => {
    const url = `${origin}${buildPublicProgramPath(program.code, program.title)}`;
    return [program.code, lastModified ? { url, lastModified } : { url }] as const;
  }));
  return [{ url: `${origin}/` }, ...programmes.values()];
}
