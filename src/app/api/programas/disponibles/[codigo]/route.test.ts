import { afterEach, expect, test, vi } from "vitest";
import type { ProgramJson } from "../../../../../lib/content/export";
import { loadPublishedCatalogSnapshot } from "../../../../../lib/content/public-catalog";
import * as route from "./route";

vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("../../../../../lib/content/public-catalog", () => ({ loadPublishedCatalogSnapshot: vi.fn() }));

const snapshot = vi.mocked(loadPublishedCatalogSnapshot);
const head = (codigo: string) =>
  route.HEAD(new Request(`http://127.0.0.1/api/programas/disponibles/${codigo}`, { method: "HEAD" }), { params: Promise.resolve({ codigo }) });
const available = (...codes: number[]) => snapshot.mockResolvedValue(codes.map((code) => ({ program: { code, title: "¡Perú & Japón!" } as ProgramJson, words: [] })));

afterEach(() => {
  vi.resetAllMocks();
});

test("R16: 200 without body and no-store when the code is in the cached published snapshot", async () => {
  available(10001, 10003);
  const response = await head("10001");
  expect(response.status).toBe(200);
  expect(response.headers.get("x-program-canonical-path")).toBe("/programas/10001-peru-japon");
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(await response.text()).toBe("");
  expect(snapshot).toHaveBeenCalledOnce();
});

test("R16: 404 without body when the code is missing, draft, retired or without available departures", async () => {
  // The snapshot only holds published programs with available departures (RF-04), so all of them are just absent.
  available(10001);
  const response = await head("10002");
  expect(response.status).toBe(404);
  expect(response.headers.get("x-program-canonical-path")).toBeNull();
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(await response.text()).toBe("");
});

test("R16: an invalid code is 404 without reading the snapshot", async () => {
  for (const codigo of ["abc", "0123", "1.5", "12345678901", "10001-peru-japon"]) {
    const response = await head(codigo);
    expect(response.status, codigo).toBe(404);
    expect(response.headers.get("cache-control")).toBe("no-store");
  }
  expect(snapshot).not.toHaveBeenCalled();
});

test("R16: a snapshot failure propagates as an error (5xx), never as a 404", async () => {
  snapshot.mockRejectedValue(new Error("db down"));
  await expect(head("10001")).rejects.toThrow("db down");
});

test("only HEAD is exposed", () => {
  expect(Object.keys(route)).toEqual(["HEAD"]);
});
