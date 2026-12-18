import { getRewrittenUrl, isRewrite, unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { NextRequest, type NextResponse } from "next/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import nextConfig from "../next.config";
import { SESSION_COOKIE, validateSessionToken } from "./lib/auth/session";
import { config, proxy } from "./proxy";

vi.mock(import("./lib/auth/session"), async (original) => ({
  ...(await original()), validateSessionToken: vi.fn(),
}));

const fetchMock = vi.fn<typeof fetch>();
const request = (path: string, init: { method?: string; cookie?: string } = {}) => new NextRequest(`http://evil.example:8080${path}`, {
  method: init.method ?? "GET", headers: init.cookie ? { cookie: `${SESSION_COOKIE}=${init.cookie}` } : {},
});
const matches = (url: string, headers: Record<string, string> = {}) => unstable_doesMiddlewareMatch({ config, url, headers });
const isNext = (response: NextResponse) => response.headers.get("x-middleware-next") === "1";
const isUnavailable = (response: NextResponse) =>
  isRewrite(response) && new URL(getRewrittenUrl(response) ?? "").pathname === "/programas/no-disponible" &&
  response.headers.get("cache-control") === "no-store";

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("PORT", "4321");
});

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test("matcher keeps /admin and adds single-segment /programas/:codigo document requests only", () => {
  for (const url of ["/admin", "/admin/login", "/admin/programas/1", "/programas/10001", "/programas/abc"]) {
    expect(matches(url), url).toBe(true);
  }
  for (const url of ["/", "/programas/1/extra", "/api/programas/disponibles/10001", "/api/programas/10001"]) {
    expect(matches(url), url).toBe(false);
  }
  expect(matches("/programas/10001", { "next-router-prefetch": "1" })).toBe(false);
  expect(matches("/programas/10001", { purpose: "prefetch" })).toBe(false);
  expect(matches("/admin", { "next-router-prefetch": "1" })).toBe(true);
});

test("/admin without a valid session still redirects to login, and its exceptions still pass", async () => {
  vi.mocked(validateSessionToken).mockResolvedValueOnce(null);
  for (const response of [await proxy(request("/admin")), await proxy(request("/admin/programas", { cookie: "bad" }))]) {
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://evil.example:8080/admin/login");
  }
  expect(isNext(await proxy(request("/admin/login")))).toBe(true);
  expect(isNext(await proxy(request("/admin/programas", { method: "POST" })))).toBe(true);
  vi.mocked(validateSessionToken).mockResolvedValueOnce({ userId: "user", role: "administrador" });
  expect(isNext(await proxy(request("/admin", { cookie: "ok" })))).toBe(true);
  expect(fetchMock).not.toHaveBeenCalled();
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
  for (const raw of ["abc", "0123", "-1", "1.5", "12345678901"]) {
    expect(isUnavailable(await proxy(request(`/programas/${raw}`))), raw).toBe(true);
  }
  expect(fetchMock).not.toHaveBeenCalled();
  expect(validateSessionToken).not.toHaveBeenCalled();
});

test("a numeric code asks the HEAD probe over strict loopback, never the client's Host", async () => {
  fetchMock.mockResolvedValue(new Response(null, { status: 200 }));
  for (const method of ["GET", "HEAD"]) expect(isNext(await proxy(request("/programas/10001", { method })))).toBe(true);
  expect(fetchMock).toHaveBeenCalledTimes(2);
  const [url, init] = fetchMock.mock.calls[0];
  expect(url).toBe("http://127.0.0.1:4321/api/programas/disponibles/10001");
  expect(init).toMatchObject({ method: "HEAD", cache: "no-store", redirect: "manual" });
  expect(JSON.stringify(fetchMock.mock.calls)).not.toContain("evil.example");
});

test.each(["https", "http"])("a probe 404 rewrites within the router origin with forwarded proto %s", async (protocol) => {
  // The Next.js router sets this flag from next.config before constructing the Proxy request.
  vi.stubEnv("__NEXT_NO_MIDDLEWARE_URL_NORMALIZE", nextConfig.skipProxyUrlNormalize ? "1" : undefined);
  fetchMock.mockResolvedValue(new Response(null, { status: 404 }));
  const origin = `${protocol}://127.0.0.1:4321`;
  for (const method of ["GET", "HEAD"]) {
    const input = new NextRequest(`${origin}/programas/10002`, { method, headers: { "x-forwarded-proto": protocol } });
    const response = await proxy(input);
    expect(isUnavailable(response), method).toBe(true);
    expect(getRewrittenUrl(response), method).toBe(`${origin}/programas/no-disponible`);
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

test("the no-disponible target forbids caching too, for when Next proxies the rewrite as external", async () => {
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
