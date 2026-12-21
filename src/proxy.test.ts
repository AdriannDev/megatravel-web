import { getRewrittenUrl, isRewrite, unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { redirect } from "next/navigation";
import { NextRequest, type NextResponse } from "next/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import nextConfig from "../next.config";
import { SESSION_COOKIE, validateSessionToken } from "./lib/auth/session";
import { config, proxy } from "./proxy";

vi.mock(import("./lib/auth/session"), async (original) => ({
  ...(await original()), validateSessionToken: vi.fn(),
}));

const fetchMock = vi.fn<typeof fetch>();
const request = (path: string, init: { method?: string; cookie?: string; headers?: Record<string, string> } = {}) => new NextRequest(`http://evil.example:8080${path}`, {
  method: init.method ?? "GET", headers: { ...init.headers, ...(init.cookie ? { cookie: `${SESSION_COOKIE}=${init.cookie}` } : {}) },
});
const matches = (url: string, headers: Record<string, string> = {}) => unstable_doesMiddlewareMatch({ config, url, headers });
const isNext = (response: NextResponse) => response.headers.get("x-middleware-next") === "1";
const isUnavailable = (response: NextResponse) =>
  isRewrite(response) && new URL(getRewrittenUrl(response) ?? "").pathname === "/programas/no-disponible" &&
  response.headers.get("cache-control") === "no-store" && response.headers.get("x-robots-tag") === "noindex";

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("PORT", "4321");
  vi.stubEnv("__NEXT_NO_MIDDLEWARE_URL_NORMALIZE", nextConfig.skipProxyUrlNormalize ? "1" : undefined);
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://catalogo.example");
  vi.stubEnv("SEO_INDEXABLE", "1");
  vi.stubEnv("RAILWAY_ENVIRONMENT_NAME", undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.resetAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test("matcher applies the host policy even to prefetches, files and non-document routes", () => {
  for (const url of ["/", "/admin", "/admin/login", "/programas/10001", "/programas/1-x", "/programas/1/descargables/pdf", "/api/programas/10001", "/seo-og.png", "/sitemap.xml"]) {
    expect(matches(url), url).toBe(true);
  }
  expect(matches("/programas/10001", { "next-router-prefetch": "1" })).toBe(true);
  expect(matches("/programas/10001", { purpose: "prefetch" })).toBe(true);
  expect(matches("/admin", { "next-router-prefetch": "1" })).toBe(true);
  expect(matches("/_next/static/chunks/a.js")).toBe(false);
});

test("host-wide noindex uses the served Host and ignores spoofed forwarded hosts", async () => {
  const canonical = { host: "catalogo.example", "x-forwarded-host": "preview.example" };
  const preview = { host: "preview.example", "x-forwarded-host": "catalogo.example" };
  expect((await proxy(request("/", { headers: canonical }))).headers.get("x-robots-tag")).toBeNull();
  expect((await proxy(request("/", { headers: preview }))).headers.get("x-robots-tag")).toBe("noindex");
  expect((await proxy(request("/", { headers: { "x-forwarded-host": "catalogo.example" } }))).headers.get("x-robots-tag")).toBe("noindex");
  expect(validateSessionToken).not.toHaveBeenCalled();
});

test("public documents include initial metadata even without a user agent", async () => {
  fetchMock.mockResolvedValue(new Response(null, { status: 200 }));
  for (const path of ["/", "/programas/10001-peru"]) {
    for (const headers of [{}, { "user-agent": "" }] as Record<string, string>[]) {
      const response = await proxy(request(path, { headers }));
      const userAgent = response.headers.get("x-middleware-request-user-agent");
      expect(userAgent).toBeTruthy();
      expect(nextConfig.htmlLimitedBots?.test(userAgent ?? "")).toBe(true);
    }
    const response = await proxy(request(path, { headers: { "user-agent": "Twitterbot" } }));
    expect(response.headers.has("x-middleware-request-user-agent")).toBe(false);
  }
  expect((await proxy(request("/api/health"))).headers.has("x-middleware-request-user-agent")).toBe(false);
});

test("restricted paths and direct downloads emit noindex on the indexable host", async () => {
  for (const path of ["/admin", "/admin/login", "/admin/operaciones", "/operaciones", "/api/programas/1", "/programas/1/descargables/pdf", "/programas/no-disponible"]) {
    const response = await proxy(request(path, { headers: { host: "catalogo.example" } }));
    expect(response.headers.get("x-robots-tag"), path).toBe("noindex");
  }
  expect(fetchMock).not.toHaveBeenCalled();
});

test("the sitemap is 404 with noindex on alternate hosts", async () => {
  const response = await proxy(request("/sitemap.xml", { headers: { host: "preview.example" } }));
  expect(response.status).toBe(404);
  expect(response.headers.get("x-robots-tag")).toBe("noindex");
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(isNext(await proxy(request("/sitemap.xml", { headers: { host: "catalogo.example" } })))).toBe(true);
});

test.each([["next-router-prefetch", "1"], ["purpose", "prefetch"]])("prefetch preserves noindex and skips the availability probe with %s", async (header, value) => {
  const response = await proxy(request("/programas/10001-peru", { headers: { host: "preview.example", [header]: value } }));
  expect(isNext(response)).toBe(true);
  expect(response.headers.get("x-robots-tag")).toBe("noindex");
  expect(fetchMock).not.toHaveBeenCalled();
});

test("/admin without a valid session still redirects to login, and its exceptions still pass", async () => {
  vi.mocked(validateSessionToken).mockResolvedValueOnce(null);
  for (const response of [
    await proxy(request("/admin")),
    await proxy(request("/admin/ruta-desconocida")),
    await proxy(request("/admin/programas", { cookie: "bad" })),
  ]) {
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://evil.example:8080/admin/login");
  }
  expect(isNext(await proxy(request("/admin/login")))).toBe(true);
  expect(isNext(await proxy(request("/admin/programas", { method: "POST" })))).toBe(true);
  vi.mocked(validateSessionToken).mockResolvedValueOnce({ userId: "user", role: "administrador" });
  expect(isNext(await proxy(request("/admin", { cookie: "ok" })))).toBe(true);
  expect(fetchMock).not.toHaveBeenCalled();
});

test("an unavailable session lookup lets the Panel render its error with noindex", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const failure = Object.assign(new Error("private query and token"), { code: "ECONNREFUSED" });
  vi.mocked(validateSessionToken).mockRejectedValueOnce(failure);

  const response = await proxy(request("/admin/programas", { cookie: "private-token", headers: { host: "catalogo.example" } }));

  expect(isNext(response)).toBe(true);
  expect(response.headers.get("x-robots-tag")).toBe("noindex");
  expect(log.mock.calls).toEqual([["proxy.validateSessionToken Error ECONNREFUSED"]]);
});

test("a Next redirect from the session lookup still propagates", async () => {
  vi.mocked(validateSessionToken).mockImplementationOnce(async () => redirect("/admin/login"));

  await expect(proxy(request("/admin/programas", { cookie: "session-token" }))).rejects.toMatchObject({
    digest: expect.stringContaining(";/admin/login;"),
  });
});

test("restricted navigation redirects to the password change route without a loop", async () => {
  const restricted = { userId: "user", role: "administrador", mustChangePassword: true } as const;
  const target = "/admin/cambiar-contrasena";
  vi.mocked(validateSessionToken).mockResolvedValue(restricted);
  for (const path of ["/admin", "/admin/administracion", "/admin/programas/1"]) {
    const response = await proxy(request(path, { method: "HEAD", cookie: "temp" }));
    expect(response.headers.get("location")).toBe(`http://evil.example:8080${target}`);
  }
  expect(isNext(await proxy(request(target, { cookie: "temp" })))).toBe(true);
  vi.mocked(validateSessionToken).mockResolvedValue({ userId: "user", role: "administrador" });
  const response = await proxy(request(target, { cookie: "normal" }));
  expect(response.headers.get("location")).toBe("http://evil.example:8080/admin");
});

test.each(["reservas", "ventas"] as const)("%s can navigate Operations but is redirected from Panel documents", async (role) => {
  vi.mocked(validateSessionToken).mockResolvedValue({ userId: "user", role });
  for (const path of ["/admin", "/admin/programas/1", "/admin/configuracion", "/admin/operaciones-otro"]) {
    for (const method of ["GET", "HEAD"]) {
      const response = await proxy(request(path, { method, cookie: "ok" }));
      expect(new URL(response.headers.get("location")!).pathname).toBe("/admin/operaciones");
      expect(response.headers.get("x-robots-tag")).toBe("noindex");
    }
  }
  for (const path of ["/admin/operaciones", "/admin/operaciones/consolidado", "/admin/login", "/admin/logout"]) {
    expect(isNext(await proxy(request(path, { cookie: "ok" })))).toBe(true);
  }
  expect(isNext(await proxy(request("/admin/programas/1", { method: "POST", cookie: "ok" })))).toBe(true);
  const response = await proxy(request("/admin/cambiar-contrasena", { cookie: "ok" }));
  expect(new URL(response.headers.get("location")!).pathname).toBe("/admin");
  vi.mocked(validateSessionToken).mockResolvedValue({ userId: "user", role, mustChangePassword: true });
  const restricted = await proxy(request("/admin/operaciones", { cookie: "temp" }));
  expect(new URL(restricted.headers.get("location")!).pathname).toBe("/admin/cambiar-contrasena");
  expect(isNext(await proxy(request("/admin/cambiar-contrasena", { cookie: "temp" })))).toBe(true);
});

test("an invalid code is rewritten to no-disponible without any I/O", async () => {
  for (const raw of ["abc", "0123", "-1", "1.5", "12345678901", "10001--peru", "10001-pe%2Fru"]) {
    expect(isUnavailable(await proxy(request(`/programas/${raw}`))), raw).toBe(true);
  }
  expect(fetchMock).not.toHaveBeenCalled();
  expect(validateSessionToken).not.toHaveBeenCalled();
});

test("the canonical path asks the HEAD probe by code over strict loopback and continues", async () => {
  fetchMock.mockResolvedValue(new Response(null, { headers: { "X-Program-Canonical-Path": "/programas/10001-peru" } }));
  for (const method of ["GET", "HEAD"]) expect(isNext(await proxy(request("/programas/10001-peru", { method })))).toBe(true);
  expect(fetchMock).toHaveBeenCalledTimes(2);
  const [url, init] = fetchMock.mock.calls[0];
  expect(url).toBe("http://127.0.0.1:4321/api/programas/disponibles/10001");
  expect(init).toMatchObject({ method: "HEAD", cache: "no-store", redirect: "manual" });
  expect(JSON.stringify(fetchMock.mock.calls)).not.toContain("evil.example");
});

test.each(["GET", "HEAD"])("%s redirects numeric and older slugs in one local, uncached hop with no query", async (method) => {
  fetchMock.mockResolvedValue(new Response(null, { headers: { "X-Program-Canonical-Path": "/programas/10001-peru" } }));
  for (const path of ["/programas/10001?utm_source=email", "/programas/10001-old-slug?_rsc=abc"]) {
    const input = request(path, { method, headers: { "x-forwarded-host": "other.example" } });
    const response = await proxy(input);
    expect(response.status).toBe(301);
    expect(new URL(response.headers.get("location") ?? "", input.url).href).toBe("http://evil.example:8080/programas/10001-peru");
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-robots-tag")).toBe("noindex");
  }
});

test.each([
  "https://other.example/programas/10001-peru", "//other.example/programas/10001-peru", "/programas/10002-peru",
  "/programas/10001", "/programas/10001-peru?x=1", "/programas/10001-peru#x", "/programas/10001-pe%2fru", "/programas/10001-pe\\ru",
])("a malformed or mismatched probe path %j cannot redirect", async (path) => {
  fetchMock.mockResolvedValue(new Response(null, { headers: { "X-Program-Canonical-Path": path } }));
  expect(isNext(await proxy(request("/programas/10001")))).toBe(true);
});

test("a 404 from the probe rewrites to no-disponible keeping the visible URL", async () => {
  fetchMock.mockResolvedValue(new Response(null, { status: 404 }));
  for (const method of ["GET", "HEAD"]) expect(isUnavailable(await proxy(request("/programas/10002-retirado", { method })))).toBe(true);
});

test.each(["https", "http"])("unavailable programs rewrite within the router origin with forwarded proto %s", async (protocol) => {
  fetchMock.mockResolvedValue(new Response(null, { status: 404 }));
  const headers = { host: "catalogo.example", "x-forwarded-host": "other.example", "x-forwarded-proto": protocol };
  // Next builds this URL before Proxy runs. With TLS at the edge, its scheme
  // is HTTPS even though the socket receiving the request speaks HTTP.
  for (const method of ["GET", "HEAD"]) {
    for (const raw of ["10002", "10002-retirado", "10003-borrador", "malformado", "99999-desconocido"]) {
      const input = new NextRequest(`${protocol}://127.0.0.1:4321/programas/${raw}`, { method, headers });
      const response = await proxy(input);
      expect(isUnavailable(response), raw).toBe(true);
      expect(getRewrittenUrl(response), raw).toBe(`${protocol}://127.0.0.1:4321/programas/no-disponible`);
    }
  }
  expect(fetchMock).toHaveBeenCalledTimes(8);
});

test.each(["https", "http"])("alternate program URLs redirect to the configured public origin with forwarded proto %s", async (protocol) => {
  fetchMock.mockResolvedValue(new Response(null, { headers: { "X-Program-Canonical-Path": "/programas/10001-peru" } }));
  const headers = { host: "catalogo.example", "x-forwarded-host": "other.example", "x-forwarded-proto": protocol };
  for (const method of ["GET", "HEAD"]) {
    for (const segment of ["10001", "10001-old-slug"]) {
      const input = new NextRequest(`${protocol}://127.0.0.1:4321/programas/${segment}?utm_source=email`, { method, headers });
      const response = await proxy(input);
      expect(response.status).toBe(301);
      expect(response.headers.get("location")).toBe("https://catalogo.example/programas/10001-peru");
      expect(response.headers.get("cache-control")).toBe("no-store");
    }
  }
});

test("a 5xx, a network error or a timeout lets page.tsx render (next) for error.tsx", async () => {
  fetchMock.mockResolvedValueOnce(new Response(null, { status: 500 }));
  fetchMock.mockResolvedValueOnce(new Response(null, { status: 503 }));
  fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"));
  fetchMock.mockRejectedValueOnce(new DOMException("timeout", "TimeoutError"));
  for (let attempt = 0; attempt < 4; attempt++) expect(isNext(await proxy(request("/programas/10001")))).toBe(true);
});

test("only the rewritten 404 forbids caching; next() and the /admin redirect keep their headers", async () => {
  fetchMock.mockResolvedValue(new Response(null, { status: 200 }));
  vi.mocked(validateSessionToken).mockResolvedValueOnce(null);
  for (const response of [await proxy(request("/programas/10001")), await proxy(request("/admin"))]) {
    expect(response.headers.get("cache-control")).toBeNull();
  }
});

test("non-document methods and the no-disponible target itself are not checked", async () => {
  expect(isNext(await proxy(request("/programas/10001", { method: "POST" })))).toBe(true);
  expect(isNext(await proxy(request("/programas/no-disponible")))).toBe(true);
  expect(fetchMock).not.toHaveBeenCalled();
});

test("the no-disponible target also forbids caching on direct requests", async () => {
  for (const method of ["GET", "HEAD"]) {
    const response = await proxy(request("/programas/no-disponible", { method }));
    expect(isNext(response), method).toBe(true);
    expect(response.headers.get("cache-control"), method).toBe("no-store");
  }
  expect(fetchMock).not.toHaveBeenCalled();
});

test("without PORT the loopback defaults to next start's port 3000", async () => {
  vi.stubEnv("PORT", undefined);
  fetchMock.mockResolvedValue(new Response(null, { status: 200 }));
  await proxy(request("/programas/10001"));
  expect(fetchMock.mock.calls[0][0]).toBe("http://127.0.0.1:3000/api/programas/disponibles/10001");
});
