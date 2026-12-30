import { expect, test } from "vitest";
import { pageProgramsApi, parseProgramsApiListQuery, parseProgramsApiSections } from "./programs-api-query";

const params = (value = "") => new URLSearchParams(value);
const stamp = "2030-02-02T12:30:00.123Z";
const summaries = Array.from({ length: 105 }, (_, index) => ({
  code: index + 1, title: `Programa sintético ${index + 1}`, canonicalUrl: `https://catalog.example/programas/${index + 1}-sintetico`,
  lastModified: stamp, fromPrice: index,
}));

test("paginates the numeric sequence with default 50 and maximum 100", () => {
  const firstQuery = parseProgramsApiListQuery(params())!;
  const first = pageProgramsApi(summaries, firstQuery);
  expect(first).toMatchObject({ status: 200, page: { items: summaries.slice(0, 50), nextCursor: expect.any(String) } });
  if (first.status !== 200) throw new Error("Expected the first page");
  expect(pageProgramsApi(summaries, parseProgramsApiListQuery(params(`limite=050&cursor=${first.page.nextCursor}`))!))
    .toMatchObject({ status: 200, page: { items: summaries.slice(50, 100), nextCursor: expect.any(String) } });
  const max = pageProgramsApi(summaries, parseProgramsApiListQuery(params("limite=100"))!);
  expect(max).toMatchObject({ status: 200, page: { items: summaries.slice(0, 100), nextCursor: expect.any(String) } });
  if (max.status !== 200) throw new Error("Expected the first page");
  expect(pageProgramsApi(summaries, parseProgramsApiListQuery(params(`limite=100&cursor=${max.page.nextCursor}`))!))
    .toEqual({ status: 200, page: { items: summaries.slice(100), nextCursor: null } });
  expect(pageProgramsApi([], firstQuery)).toEqual({ status: 200, page: { items: [], nextCursor: null } });
});

test("filters inclusively to the millisecond and binds equivalent offsets to the same cursor", () => {
  const input = [{ ...summaries[0], lastModified: "2030-02-02T12:30:00.122Z" }, ...summaries.slice(1, 3)];
  const first = pageProgramsApi(input, parseProgramsApiListQuery(params(`limite=1&modificadosDesde=${stamp}`))!);
  if (first.status !== 200) throw new Error("Expected the first page");
  expect(first.page.items).toEqual([summaries[1]]);
  const query = parseProgramsApiListQuery(params(`limite=1&modificadosDesde=2030-02-02T13:30:00.123%2B01:00&cursor=${first.page.nextCursor}`));
  expect(pageProgramsApi(input, query!)).toEqual({ status: 200, page: { items: [summaries[2]], nextCursor: null } });
  expect(parseProgramsApiListQuery(params(`limite=2&modificadosDesde=${stamp}&cursor=${first.page.nextCursor}`))).toBeNull();
  expect(parseProgramsApiListQuery(params(`limite=1&modificadosDesde=2030-02-02T12:30:00.124Z&cursor=${first.page.nextCursor}`))).toBeNull();
  expect(pageProgramsApi(input, parseProgramsApiListQuery(params("modificadosDesde=2030-02-02T12:30:00.124Z"))!))
    .toEqual({ status: 200, page: { items: [], nextCursor: null } });
});

test("invalidates a stale cursor after a title change or the removal of its anchor", () => {
  const first = pageProgramsApi(summaries, parseProgramsApiListQuery(params("limite=1"))!);
  if (first.status !== 200) throw new Error("Expected the first page");
  const query = parseProgramsApiListQuery(params(`limite=1&cursor=${first.page.nextCursor}`))!;
  expect(pageProgramsApi([{ ...summaries[0], title: "Título sintético actualizado" }, ...summaries.slice(1)], query)).toEqual({ status: 409 });
  expect(pageProgramsApi(summaries.slice(1), query)).toEqual({ status: 409 });
  const decoded = Buffer.from(first.page.nextCursor!, "base64url").toString();
  const tampered = Buffer.from(decoded.replace("[1,", "[2,")).toString("base64url");
  expect(tampered).not.toBe(first.page.nextCursor);
  expect(parseProgramsApiListQuery(params(`limite=1&cursor=${tampered}`))).toBeNull();
});

test.each([
  "limite=0", "limite=101", "limite=", "limite=1.5", "limite=%2B1", "limite=1&limite=1", "cursor=", "cursor=abc",
  `cursor=${"A".repeat(513)}`, "cursor=abcd=", "modificadosDesde=2030-02-30T12:30:00Z", "modificadosDesde=2030-01-02T24:00:00Z",
  "modificadosDesde=2030-01-02T00:00:60Z", "modificadosDesde=2030-01-02T00:00:00.1234Z", "modificadosDesde=2030-01-02T00:00:00+01:00",
  "modificadosDesde=2030-01-02T00:00Z", "modificadosDesde=2030-01-02T00:00:00%2B24:00", "modificadosDesde=2030-01-02T00:00:00",
  `modificadosDesde=${stamp}&modificadosDesde=${stamp}`, "secciones=general",
])("rejects invalid list query %s", (query) => {
  expect(parseProgramsApiListQuery(params(query))).toBeNull();
});

test("normalizes sections to contract order and rejects repetitions, whitespace and unknown parameters", () => {
  expect(parseProgramsApiSections(params("secciones=itinerario,precios"))).toEqual(["precios", "itinerario"]);
  expect(parseProgramsApiSections(params())).toHaveLength(10);
  for (const query of ["secciones=", "secciones=general,", "secciones=general,general", "secciones=general,%20tours",
    "secciones=general&secciones=general", "secciones=otros", "limite=1"]) {
    expect(parseProgramsApiSections(params(query))).toBeNull();
  }
});
