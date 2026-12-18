import { type NextRequest, NextResponse } from "next/server";
import { PASSWORD_CHANGE_PATH, SESSION_COOKIE, adminLandingPath, validateSessionToken } from "./lib/auth/session";
import { parsePublicProgramCode } from "./lib/content/public-detail";

const PROGRAM_PREFIX = "/programas/";
const UNAVAILABLE_PATH = "/programas/no-disponible";
const PROBE_TIMEOUT_MS = 3_000;
const NO_STORE = { "Cache-Control": "no-store" };

/**
 * Spec 004 R16: real HTTP 404 before any HTML under `cacheComponents`. Invalid codes are rewritten without I/O; numeric
 * codes ask the HEAD probe over strict loopback (never the client's Host: no SSRF nor hairpinning). Only a 404 rewrites:
 * a 5xx, timeout or network error lets page.tsx render so error.tsx can offer a retry (UX-10).
 */
async function checkProgram(request: NextRequest, raw: string) {
  const code = parsePublicProgramCode(raw);
  if (code !== null) {
    try {
      const probe = await fetch(`http://127.0.0.1:${process.env.PORT ?? "3000"}/api/programas/disponibles/${code}`, {
        method: "HEAD", cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
      });
      if (probe.status !== 404) return NextResponse.next();
    } catch {
      return NextResponse.next();
    }
  }
  // R20/RNF-07: the static 404 would inherit `s-maxage=31536000`; availability may return within 60 s and the server cache
  // already spends that budget, so shared and browser caches must not keep the 404 at all.
  return NextResponse.rewrite(new URL(UNAVAILABLE_PATH, request.url), { headers: NO_STORE });
}

/**
 * Next normalizes every same-host rewrite to `localhost`, so with `next start --hostname 127.0.0.1` the rewrite above
 * becomes external and Next proxies a second request to this path, whose static headers win. Marking that request too
 * keeps `no-store` in every start mode and for any Host.
 */
const unavailable = () => NextResponse.next({ headers: NO_STORE });

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith(PROGRAM_PREFIX)) {
    const isDocument = request.method === "GET" || request.method === "HEAD";
    if (!isDocument) return NextResponse.next();
    return pathname === UNAVAILABLE_PATH ? unavailable() : checkProgram(request, pathname.slice(PROGRAM_PREFIX.length));
  }

  if (
    (request.method === "GET" || request.method === "HEAD") &&
    pathname !== "/admin/login"
  ) {
    const token = request.cookies.get(SESSION_COOKIE)?.value;
    const session = token ? await validateSessionToken(token) : null;
    if (!session) return NextResponse.redirect(new URL("/admin/login", request.url));
    if (session.mustChangePassword && pathname !== PASSWORD_CHANGE_PATH) {
      return NextResponse.redirect(new URL(PASSWORD_CHANGE_PATH, request.url));
    }
    if (!session.mustChangePassword && pathname === PASSWORD_CHANGE_PATH) {
      return NextResponse.redirect(new URL("/admin", request.url));
    }
    const landing = adminLandingPath(session.role);
    if (landing !== "/admin" && pathname !== PASSWORD_CHANGE_PATH && pathname !== "/admin/logout" &&
        pathname !== landing && !pathname.startsWith(`${landing}/`)) {
      return NextResponse.redirect(new URL(landing, request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    {
      source: "/programas/:codigo",
      missing: [{ type: "header", key: "next-router-prefetch" }, { type: "header", key: "purpose", value: "prefetch" }],
    },
  ],
};
