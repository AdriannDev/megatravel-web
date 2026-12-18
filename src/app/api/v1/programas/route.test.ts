import { afterEach, beforeEach, expect, test, vi } from "vitest";

const { summaries, detail } = vi.hoisted(() => ({ summaries: vi.fn(), detail: vi.fn() }));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("../../../../lib/content/programs-api-data", async (original) => ({
  ...await original<typeof import("../../../../lib/content/programs-api-data")>(),
  loadProgramsApiSummaries: summaries,
  loadProgramsApiDetail: detail,
}));

const token = Buffer.alloc(32, 4).toString("base64url");
const previous = Buffer.alloc(32, 5).toString("base64url");
const origin = "https://catalog.example";
const listing = Array.from({ length: 52 }, (_, index) => ({
  code: index + 1, title: `Programa sintético ${index + 1}`, canonicalUrl: `${origin}/programas/${index + 1}-sintetico`,
  fromPrice: index + 99, lastModified: "2030-02-02T12:30:00.123Z",
}));

function request(query = "", bearer = token, headers?: Record<string, string>) {
  return new Request(`https://incoming.example/api/v1/programas${query}`, {
    headers: { Authorization: `Bearer ${bearer}`, Host: "incoming.example", ...headers },
  });
}

beforeEach(() => {
  vi.resetModules();
  vi.resetAllMocks();
  vi.stubEnv("PROGRAMS_API_TOKEN", token);
  vi.stubEnv("PROGRAMS_API_TOKEN_PREVIOUS", previous);
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", origin);
  vi.spyOn(console, "info").mockImplementation(() => {});
  summaries.mockResolvedValue(listing);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

test("rejects invalid access and inputs before loading the catalog", async () => {
  const { GET } = await import("./route");
  const wrong = Buffer.alloc(32, 6).toString("base64url");
  const cases = [
    [request("?limite=0", wrong, { "If-None-Match": "*" }), 401, "UNAUTHORIZED"],
    [request("?limite=0", token, { Origin: "null" }), 403, "FORBIDDEN"],
    [request("?limite=0"), 400, "VALIDATION"],
    [request("?limite=1&limite=1"), 400, "VALIDATION"],
    [request("?cursor=abcd"), 400, "VALIDATION"],
  ] as const;
  for (const [input, status, code] of cases) {
    const response = await GET(input);
    expect(response.status).toBe(status);
    expect(response.headers.get("Access-Control-Allow-Origin")).toBeNull();
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toEqual({ error: { code, details: [] } });
  }
  expect(summaries).not.toHaveBeenCalled();
});

test("serves two stable pages at the default limit and rejects a changed traversal", async () => {
  const { GET } = await import("./route");
  const first = await GET(request());
  const page = await first.json();
  expect(page.items).toEqual(listing.slice(0, 50));
  expect(first.headers.get("Access-Control-Allow-Origin")).toBeNull();
  expect(summaries).toHaveBeenCalledWith(origin);
  const next = `?cursor=${page.nextCursor}`;
  expect(await (await GET(request(next))).json()).toEqual({ items: listing.slice(50), nextCursor: null });
  summaries.mockResolvedValueOnce([{ ...listing[0], title: "Título sintético nuevo" }, ...listing.slice(1)]);
  const conflict = await GET(request(next, token, { "If-None-Match": "*" }));
  expect(conflict.status).toBe(409);
  expect(await conflict.json()).toEqual({ error: { code: "CATALOG_CHANGED", details: [] } });
});

test("includes the exact cutoff millisecond and continues the maximum page with an equivalent offset", async () => {
  const { GET } = await import("./route");
  const [first, ...rest] = [...listing, ...listing.map((item) => ({ ...item, code: item.code + 52 }))];
  summaries.mockResolvedValue([{ ...first, lastModified: "2030-02-02T12:30:00.122Z" }, ...rest]);
  const response = await GET(request("?limite=100&modificadosDesde=2030-02-02T12:30:00.123Z"));
  const page = await response.json();
  expect(response.status).toBe(200);
  expect(page.items).toEqual(rest.slice(0, 100));
  const next = await GET(request(`?limite=100&modificadosDesde=2030-02-02T13:30:00.123%2B01:00&cursor=${page.nextCursor}`));
  expect(next.status).toBe(200);
  expect(await next.json()).toEqual({ items: rest.slice(100), nextCursor: null });
});

test("shares token budgets across routes and charges conditional requests before matching", async () => {
  const { GET } = await import("./route");
  const { GET: getDetail } = await import("./[codigo]/route");
  const first = await GET(request("?limite=1"));
  const validator = first.headers.get("ETag")!;
  expect(first.status).toBe(200);
  const cached = request("?limite=1", previous, { "If-None-Match": validator });
  for (let count = 0; count < 119; count++) expect((await GET(cached)).status).toBe(304);
  const exceeded = await getDetail(request("", token, { "If-None-Match": "*" }), { params: Promise.resolve({ codigo: "1" }) });
  expect(exceeded.status).toBe(429);
  expect(Number(exceeded.headers.get("Retry-After"))).toBeGreaterThan(0);
  expect(detail).not.toHaveBeenCalled();
});

test("keeps the last complete view until reconciliation finishes and revalidates edits with unchanged timestamps", async () => {
  const { GET } = await import("./route");
  const { GET: getDetail } = await import("./[codigo]/route");
  const [first, withdrawn, third] = listing;
  const originalDetail = { ...first, includes: ["Texto sintético anterior"], excludes: [] };
  detail.mockResolvedValue({ status: 200, detail: originalDetail });
  const getFirst = (tag?: string) => getDetail(request("?secciones=servicios", token, tag ? { "If-None-Match": tag } : {}),
    { params: Promise.resolve({ codigo: "1" }) });
  const prior = await getFirst();
  const oldCatalog = new Map([first, withdrawn, third].map((item) => [item.code, item]));
  summaries.mockResolvedValue([first, third]);
  detail.mockResolvedValue({ status: 200, detail: { ...originalDetail, includes: ["Texto sintético nuevo"] } });
  const page = await (await GET(request("?limite=1"))).json();
  expect(oldCatalog.has(withdrawn.code)).toBe(true);
  const next = await (await GET(request(`?limite=1&cursor=${page.nextCursor}`))).json();
  expect(next.nextCursor).toBeNull();
  const reconciled = new Map([...page.items, ...next.items].map((item: typeof first) => [item.code, item]));
  expect([...reconciled.keys()]).toEqual([first.code, third.code]);
  const revalidated = await getFirst(prior.headers.get("ETag")!);
  expect(revalidated.status).toBe(200);
  expect(revalidated.headers.get("ETag")).not.toBe(prior.headers.get("ETag"));
  expect(await revalidated.json()).toMatchObject({ lastModified: first.lastModified, includes: ["Texto sintético nuevo"] });
});

test("returns standardized 503 and sanitized 500 when the catalog cannot be served", async () => {
  const { GET } = await import("./route");
  summaries.mockResolvedValueOnce(null).mockRejectedValueOnce(new Error("private database detail"));
  for (const [status, code] of [[503, "SERVICE_UNAVAILABLE"], [500, "INTERNAL_ERROR"]]) {
    const response = await GET(request());
    expect(response.status).toBe(status);
    expect(await response.json()).toEqual({ error: { code, details: [] } });
  }
  expect(vi.mocked(console.info).mock.calls.flat().join(" ")).not.toContain("private database detail");
});
