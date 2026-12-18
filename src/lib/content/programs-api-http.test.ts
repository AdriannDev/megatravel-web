import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const active = Buffer.alloc(32, 1).toString("base64url");
const previous = Buffer.alloc(32, 2).toString("base64url");
const unknown = Buffer.alloc(32, 3).toString("base64url");
const origin = "https://catalog.example";

function request(authorization?: string, path = "/api/v1/programas", headers?: HeadersInit) {
  const all = new Headers(headers);
  if (authorization !== undefined) all.set("Authorization", authorization);
  return new Request(`https://incoming.example${path}`, { headers: all });
}

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("PROGRAMS_API_TOKEN", active);
  vi.stubEnv("PROGRAMS_API_TOKEN_PREVIOUS", "");
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", origin);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe("programs API access", () => {
  it.each([undefined, "Basic abc", "Bearer short", `Bearer ${active}=`, `Bearer ${active}, Bearer ${active}`, `Bearer ${unknown}`])(
    "rejects missing, malformed or unmatched credentials (%#)", async (authorization) => {
      const { checkProgramsApiAccess } = await import("./programs-api-http");
      const response = checkProgramsApiAccess(request(authorization));
      expect(response).toBeInstanceOf(Response);
      const denial = response as Response;
      expect(denial.status).toBe(401);
      expect(denial.headers.get("WWW-Authenticate")).toBe('Bearer realm="programas"');
      expect(denial.headers.get("Cache-Control")).toBe("no-store");
      expect(await denial.json()).toEqual({ error: { code: "UNAUTHORIZED", details: [] } });
    },
  );

  it("accepts both slots during rotation and only the new one after redeploy", async () => {
    vi.stubEnv("PROGRAMS_API_TOKEN_PREVIOUS", previous);
    const rotating = await import("./programs-api-http");
    expect(rotating.checkProgramsApiAccess(request(`bEaReR  ${active}`))).toEqual({ origin });
    expect(rotating.checkProgramsApiAccess(request(`Bearer ${previous}`))).toEqual({ origin });
    vi.stubEnv("PROGRAMS_API_TOKEN_PREVIOUS", undefined);
    vi.resetModules();
    const deployed = await import("./programs-api-http");
    expect(deployed.checkProgramsApiAccess(request(`Bearer ${active}`))).toEqual({ origin });
    expect(deployed.checkProgramsApiAccess(request(`Bearer ${previous}`))).toMatchObject({ status: 401 });
  });

  it.each([
    ["PROGRAMS_API_TOKEN", "", previous],
    ["PROGRAMS_API_TOKEN", "malformed", previous],
    ["PROGRAMS_API_TOKEN_PREVIOUS", "malformed", active],
    ["NEXT_PUBLIC_SITE_URL", "http://catalog.example", active],
    ["NEXT_PUBLIC_SITE_URL", "", active],
  ])("fails closed with invalid %s (%#)", async (name, value, token) => {
    vi.stubEnv("PROGRAMS_API_TOKEN_PREVIOUS", previous);
    vi.stubEnv(name, value);
    const { checkProgramsApiAccess } = await import("./programs-api-http");
    const response = checkProgramsApiAccess(request(`Bearer ${token}`)) as Response;
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: { code: "SERVICE_UNAVAILABLE", details: [] } });
  });

  it("rejects any Origin after credential validation and emits no CORS header", async () => {
    const { checkProgramsApiAccess } = await import("./programs-api-http");
    const browser = { Origin: "null" };
    expect(checkProgramsApiAccess(request(undefined, undefined, browser))).toMatchObject({ status: 401 });
    const response = checkProgramsApiAccess(request(`Bearer ${active}`, undefined, browser)) as Response;
    expect(response.status).toBe(403);
    expect(response.headers.get("Access-Control-Allow-Origin")).toBeNull();
  });

  it("shares budgets across paths and token slots, then opens fresh windows independently", async () => {
    vi.stubEnv("PROGRAMS_API_TOKEN_PREVIOUS", previous);
    const clock = vi.spyOn(performance, "now").mockReturnValue(1000);
    const { checkProgramsApiAccess: check } = await import("./programs-api-http");
    const list = request(`Bearer ${active}`);
    const detail = request(`Bearer ${previous}`, "/api/v1/programas/1");
    const browser = request(`Bearer ${active}`, undefined, { Origin: "null" });
    for (let attempt = 0; attempt < 59; attempt++) expect(check(browser)).toMatchObject({ status: 403 });
    expect(check(list)).toEqual({ origin });
    for (let attempt = 0; attempt < 60; attempt++) expect(check(detail)).toEqual({ origin });
    clock.mockReturnValue(1500);
    const missing = request();
    for (let attempt = 0; attempt < 60; attempt++) expect(check(missing)).toMatchObject({ status: 401 });
    expect((check(list) as Response).headers.get("Retry-After")).toBe("60");
    expect(check(detail)).toMatchObject({ status: 429 });
    expect(check(missing)).toMatchObject({ status: 429 });
    clock.mockReturnValue(60_999);
    expect((check(list) as Response).headers.get("Retry-After")).toBe("1");
    clock.mockReturnValue(61_000);
    expect(check(list)).toEqual({ origin });
    expect(check(missing)).toMatchObject({ status: 429 });
    clock.mockReturnValue(61_500);
    expect(check(missing)).toMatchObject({ status: 401 });
  });
});

describe("programs API HTTP responses", () => {
  it("hashes the serialized JSON and supports weak comparisons and wildcard revalidation", async () => {
    const { programsApiJson } = await import("./programs-api-http");
    const representation = { items: [], nextCursor: null };
    const json = JSON.stringify(representation);
    const response = programsApiJson(representation, null);
    const tag = response.headers.get("ETag")!;
    expect(tag).toBe(`W/"${createHash("sha256").update(json).digest("hex")}"`);
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("application/json");
    expect(await response.text()).toBe(json);
    for (const validator of [tag, `"unrelated,tag", ${tag.slice(2)}`, "*"]) {
      const revalidated = programsApiJson(representation, validator);
      expect(revalidated.status).toBe(304);
      expect(await revalidated.text()).toBe("");
      expect(revalidated.headers.get("ETag")).toBe(tag);
      expect(revalidated.headers.get("Cache-Control")).toBe("private, no-cache");
      expect(revalidated.headers.get("Vary")).toBe("Authorization, Origin");
    }
    expect(programsApiJson(representation, `*, ${tag}`).status).toBe(200);
    expect(programsApiJson({ items: [1], nextCursor: null }, tag).status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("private, no-cache");
    expect(response.headers.get("Vary")).toBe("Authorization, Origin");
  });

  it("logs only the fixed route template and outcome, status and duration", async () => {
    const { logProgramsApiResponse } = await import("./programs-api-http");
    const log = vi.spyOn(console, "info").mockImplementation(() => {});
    const template = "/api/v1/programas/[codigo]";
    const start = performance.now();
    logProgramsApiResponse(template, new Response(active, { status: 500 }), start);
    expect(log).toHaveBeenCalledOnce();
    expect(JSON.parse(String(log.mock.calls[0][0]))).toEqual({
      route: template, status: 500, durationMs: expect.any(Number), outcome: "INTERNAL_ERROR",
    });
  });
});
