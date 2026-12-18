import { createHash, timingSafeEqual } from "node:crypto";
import { getPublicSiteOrigin } from "./public-origin";

const outcomes = {
  200: "OK",
  304: "NOT_MODIFIED",
  400: "VALIDATION",
  401: "UNAUTHORIZED",
  403: "FORBIDDEN",
  404: "NOT_FOUND",
  409: "CATALOG_CHANGED",
  429: "RATE_LIMITED",
  500: "INTERNAL_ERROR",
  503: "SERVICE_UNAVAILABLE",
} as const;

type ErrorStatus = Exclude<keyof typeof outcomes, 200 | 304>;
type RouteTemplate = "/api/v1/programas" | "/api/v1/programas/[codigo]";

export function programsApiError(status: ErrorStatus, headers?: HeadersInit): Response {
  const responseHeaders = new Headers(headers);
  responseHeaders.set("Cache-Control", "no-store");
  return Response.json({ error: { code: outcomes[status], details: [] } }, { status, headers: responseHeaders });
}

const digest = (value: string) => createHash("sha256").update(value).digest();
const validToken = (value: string) => /^[A-Za-z0-9_-]{42}[AEIMQUYcgkosw048]$/.test(value);
const active = process.env.PROGRAMS_API_TOKEN ?? "";
const previous = process.env.PROGRAMS_API_TOKEN_PREVIOUS ?? "";
const configured = validToken(active) && (previous === "" || validToken(previous));
const activeDigest = digest(active);
const previousDigest = previous ? digest(previous) : Buffer.alloc(32);

const windowMs = 60_000;
const authenticated = { until: 0, used: 0, limit: 120 };
const unauthenticated = { until: 0, used: 0, limit: 60 };

export function checkProgramsApiAccess(request: Request): { origin: string } | Response {
  const origin = getPublicSiteOrigin();
  if (!configured || !origin) return programsApiError(503);

  const token = /^Bearer +([A-Za-z0-9_-]{43})$/i.exec(request.headers.get("Authorization") ?? "")?.[1];
  let accepted = false;
  if (token && validToken(token)) {
    const candidate = digest(token);
    const matchesActive = timingSafeEqual(candidate, activeDigest);
    const matchesPrevious = timingSafeEqual(candidate, previousDigest);
    accepted = matchesActive || (previous !== "" && matchesPrevious);
  }

  const budget = accepted ? authenticated : unauthenticated;
  const now = performance.now();
  if (now >= budget.until) {
    budget.until = now + windowMs;
    budget.used = 0;
  }
  if (budget.used >= budget.limit) {
    return programsApiError(429, { "Retry-After": String(Math.max(1, Math.ceil((budget.until - now) / 1000))) });
  }
  budget.used++;

  if (!accepted) return programsApiError(401, { "WWW-Authenticate": 'Bearer realm="programas"' });
  if (request.headers.has("Origin")) return programsApiError(403);
  return { origin };
}

function matchesValidator(value: string, tag: string): boolean {
  if (value.trim() === "*") return true;
  const entry = /[ \t]*(?:(?:W\/)?("[\x21\x23-\x7e\x80-\xff]*")[ \t]*)?(,|$)/gy;
  let matches = false;
  while (entry.lastIndex < value.length) {
    const parsed = entry.exec(value);
    if (!parsed) return false;
    matches ||= parsed[1] === tag;
  }
  return matches;
}

export function programsApiJson(representation: object, ifNoneMatch: string | null): Response {
  const json = JSON.stringify(representation);
  const tag = `"${digest(json).toString("hex")}"`;
  const headers = {
    "Cache-Control": "private, no-cache",
    Vary: "Authorization, Origin",
    ETag: `W/${tag}`,
  };
  if (ifNoneMatch !== null && matchesValidator(ifNoneMatch, tag)) {
    return new Response(null, { status: 304, headers });
  }
  return new Response(json, { headers: { ...headers, "Content-Type": "application/json" } });
}

export function logProgramsApiResponse(route: RouteTemplate, response: Response, start: number): void {
  const status = response.status as keyof typeof outcomes;
  console.info(JSON.stringify({ route, status, durationMs: performance.now() - start, outcome: outcomes[status] }));
}
