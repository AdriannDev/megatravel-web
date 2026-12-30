export function getPublicSiteOrigin(): string | null {
  const value = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!value || !/^https:\/\/[^/?#\\@\s]+\/?$/i.test(value)) return null;
  return URL.parse(value)?.origin ?? null;
}

export function isIndexableHost(host: string | null): boolean {
  const environment = process.env.RAILWAY_ENVIRONMENT_NAME;
  if (!host || process.env.SEO_INDEXABLE !== "1" || (environment && environment !== "production")) return false;
  const origin = getPublicSiteOrigin();
  if (!origin) return false;
  const url = new URL(origin);
  if (url.hostname.endsWith(".up.railway.app")) return false;
  const servedHost = host.toLowerCase();
  return servedHost === url.host || (!url.port && servedHost === `${url.host}:443`);
}
