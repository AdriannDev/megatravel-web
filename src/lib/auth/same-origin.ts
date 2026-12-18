export function isSameOrigin(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site === "cross-site" || site === "same-site") return false;
  const origin = request.headers.get("origin");
  if (origin === null) return site === "same-origin";
  if (origin === new URL(request.url).origin) return true;

  // The HTTPS proxy can give Next an internal request URL.
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const protocol = request.headers.get("x-forwarded-proto");
  if (!host || /[\s,/@?#\\%]/.test(host) || (protocol !== "https" && protocol !== "http")) return false;
  return origin === URL.parse(`${protocol}://${host}`)?.origin;
}
