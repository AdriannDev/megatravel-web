import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { PROGRAMS_API_SECTIONS } from "../../../../../lib/content/programs-api-data";

const { loadDetail } = vi.hoisted(() => ({ loadDetail: vi.fn() }));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("../../../../../lib/content/programs-api-data", async (original) => ({
  ...await original<typeof import("../../../../../lib/content/programs-api-data")>(),
  loadProgramsApiDetail: loadDetail,
}));

const token = Buffer.alloc(32, 7).toString("base64url");
const origin = "https://catalog.example";
const summary = { code: 42, title: "Viaje sintético", fromPrice: 42, canonicalUrl: `${origin}/programas/42-viaje-sintetico`,
  lastModified: "2030-02-02T12:30:00.123Z" };

beforeEach(() => {
  vi.resetModules();
  vi.resetAllMocks();
  vi.stubEnv("PROGRAMS_API_TOKEN", token);
  vi.stubEnv("PROGRAMS_API_TOKEN_PREVIOUS", "");
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", origin);
  vi.spyOn(console, "info").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

async function get(code = "42", query = "", headers?: Record<string, string>) {
  const { GET } = await import("./route");
  const request = new Request(`https://incoming.example/api/v1/programas/${code}${query}`, {
    headers: { Authorization: `Bearer ${token}`, Host: "incoming.example", ...headers },
  });
  return GET(request, { params: Promise.resolve({ codigo: code }) });
}

test("validates access, MTPE and then query without data reads on rejection", async () => {
  expect((await get("0042", "?invalid=", { Authorization: "", "If-None-Match": "*" })).status).toBe(401);
  expect((await get("0042", "?invalid=", { Origin: "null" })).status).toBe(403);
  for (const invalid of ["0", "0042", "-1", "2147483648", "MTPE-42", "42-sintetico", "４２"]) {
    const response = await get(invalid, "?invalid=");
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: { code: "NOT_FOUND", details: [] } });
  }
  for (const query of ["?secciones=", "?secciones=general,foo", "?secciones=general&secciones=medios", "?limite=1"]) {
    expect((await get("42", query)).status).toBe(400);
  }
  expect(loadDetail).not.toHaveBeenCalled();
});

test("loads the full detail by default and normalizes selected sections independently of the incoming host", async () => {
  const selected = { ...summary, rates: [], itinerary: [] };
  loadDetail.mockResolvedValueOnce({ status: 200, detail: { ...selected, includes: [] } }).mockResolvedValue({ status: 200, detail: selected });
  const full = await get();
  expect(loadDetail).toHaveBeenLastCalledWith(42, origin, PROGRAMS_API_SECTIONS);
  expect(full.headers.get("Access-Control-Allow-Origin")).toBeNull();
  expect(full.headers.get("Cache-Control")).toBe("private, no-cache");
  expect(full.headers.get("Vary")).toBe("Authorization, Origin");
  const partial = await get("42", "?secciones=itinerario,precios", { "If-None-Match": full.headers.get("ETag")! });
  expect(partial.status).toBe(200);
  expect(await partial.json()).toEqual(selected);
  expect(loadDetail).toHaveBeenLastCalledWith(42, origin, ["precios", "itinerario"]);
  const cached = await get("42", "?secciones=precios,itinerario", { "If-None-Match": partial.headers.get("ETag")! });
  expect(cached.status).toBe(304);
  expect(await cached.text()).toBe("");
  expect(cached.headers.get("ETag")).toBe(partial.headers.get("ETag"));
  expect(cached.headers.get("Cache-Control")).toBe("private, no-cache");
  expect(cached.headers.get("Vary")).toBe("Authorization, Origin");
});

test("resolves visibility and configuration before conditional requests", async () => {
  loadDetail.mockResolvedValueOnce({ status: 404 }).mockResolvedValueOnce({ status: 503 });
  const headers = { "If-None-Match": "*" };
  expect((await get("42", "", headers)).status).toBe(404);
  expect((await get("42", "", headers)).status).toBe(503);
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://catalog.example/path");
  expect((await get("42", "", headers)).status).toBe(503);
  expect(loadDetail).toHaveBeenCalledTimes(2);
});
