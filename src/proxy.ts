import { unstable_rethrow } from "next/navigation";
import { type NextRequest, NextResponse } from "next/server";
import { PASSWORD_CHANGE_PATH, SESSION_COOKIE, adminLandingPath, validateSessionToken } from "./lib/auth/session";
import { getPublicSiteOrigin, isIndexableHost } from "./lib/content/public-origin";
import { parsePublicProgramSegment } from "./lib/content/public-program-url";
import { logServerError } from "./lib/log-server-error";

const PROGRAM_PREFIX = "/programas/";
const UNAVAILABLE_PATH = "/programas/no-disponible";
const PROBE_TIMEOUT_MS = 3_000;
const NO_STORE = { "Cache-Control": "no-store" };
const NOINDEX = { "X-Robots-Tag": "noindex" };
const UNAVAILABLE_HEADERS = { ...NO_STORE, ...NOINDEX };

function continuePublicDocument(request: NextRequest, headers: Record<string, string>) {
  if (request.headers.get("user-agent")) return NextResponse.next({ headers });
  // Next skips htmlLimitedBots for an empty or absent User-Agent.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("user-agent", "Megatravel");
  return NextResponse.next({ headers, request: { headers: requestHeaders } });
}

/**
 * Resolve status and canonical path before streaming. The HEAD probe uses a fixed loopback origin.
 * A backend or transport failure lets page.tsx render and defer to error.tsx for a retry (UX-10).
 */
async function checkProgram(request: NextRequest, raw: string, headers: Record<string, string>, publicOrigin: string | null) {
  const code = parsePublicProgramSegment(raw);
  if (code !== null) {
    try {
      const probe = await fetch(`http://127.0.0.1:${process.env.PORT ?? "3000"}/api/programas/disponibles/${code}`, {
        method: "HEAD", cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
      });
      if (probe.status === 200) {
        const path = probe.headers.get("X-Program-Canonical-Path");
        if (path?.startsWith(`${PROGRAM_PREFIX}${code}-`) && parsePublicProgramSegment(path.slice(PROGRAM_PREFIX.length)) === code &&
            path !== request.nextUrl.pathname) {
          return NextResponse.redirect(new URL(path, publicOrigin ?? request.url), { status: 301, headers: { ...headers, ...NO_STORE } });
        }
      }
      if (probe.status !== 404) return continuePublicDocument(request, headers);
    } catch {
      return continuePublicDocument(request, headers);
    }
  }
  // R20/RNF-07: the static 404 would inherit `s-maxage=31536000`; availability may return within 60 s and the server cache
  // already spends that budget, so shared and browser caches must not keep the 404 at all.
  return NextResponse.rewrite(new URL(UNAVAILABLE_PATH, request.url), { headers: UNAVAILABLE_HEADERS });
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const indexableHost = isIndexableHost(request.headers.get("host"));
  if (!indexableHost && pathname === "/sitemap.xml") {
    return new NextResponse(null, { status: 404, headers: UNAVAILABLE_HEADERS });
  }

  // Direct requests to the 404 page use the same cache and indexing policy as rewrites.
  if (pathname === UNAVAILABLE_PATH) return NextResponse.next({ headers: UNAVAILABLE_HEADERS });

  const isAdmin = pathname === "/admin" || pathname.startsWith("/admin/");
  const restrictedPath = /^\/(?:api|operaciones)(?:\/|$)/.test(pathname) || /^\/programas\/[^/]+\/descargables(?:\/|$)/.test(pathname);
  const headers: Record<string, string> = !indexableHost || isAdmin || restrictedPath ? NOINDEX : {};
  const isDocument = request.method === "GET" || request.method === "HEAD";
  const program = /^\/programas\/([^/]+)$/.exec(pathname);
  const isPrefetch = request.headers.has("next-router-prefetch") || request.headers.get("purpose") === "prefetch";
  if (isDocument && program && !isPrefetch) {
    return checkProgram(request, program[1], headers, indexableHost ? getPublicSiteOrigin() : null);
  }
  if (isDocument && pathname === "/" && !isPrefetch) return continuePublicDocument(request, headers);

  if (isAdmin && isDocument && pathname !== "/admin/login") {
    const token = request.cookies.get(SESSION_COOKIE)?.value;
    let session;
    try {
      session = token ? await validateSessionToken(token) : null;
    } catch (error) {
      unstable_rethrow(error);
      logServerError("proxy.validateSessionToken", error, undefined);
      // The page's session check enforces access and lets the Panel show its error screen.
      return NextResponse.next({ headers });
    }
    if (!session) return NextResponse.redirect(new URL("/admin/login", request.url), { headers });
    if (session.mustChangePassword && pathname !== PASSWORD_CHANGE_PATH) {
      return NextResponse.redirect(new URL(PASSWORD_CHANGE_PATH, request.url), { headers });
    }
    if (!session.mustChangePassword && pathname === PASSWORD_CHANGE_PATH) {
      return NextResponse.redirect(new URL("/admin", request.url), { headers });
    }
    const landing = adminLandingPath(session.role);
    if (landing !== "/admin" && pathname !== PASSWORD_CHANGE_PATH && pathname !== "/admin/logout" &&
        pathname !== landing && !pathname.startsWith(`${landing}/`)) {
      return NextResponse.redirect(new URL(landing, request.url), { headers });
    }
  }

  return NextResponse.next({ headers });
}

export const config = {
  matcher: "/((?!_next/static/).*)",
};
