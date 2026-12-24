import { describe, expect, test } from "vitest";
import { buildCatalogHref, type CatalogQuery, hasCatalogFilters, parseCatalogParams, type RawCatalogParams } from "./public-catalog-params";

const DEFAULT = parseCatalogParams({});

test("counts invalid dates and promotion tabs as filters but ignores discarded months", () => {
  expect(hasCatalogFilters(parseCatalogParams({ desde: "2027-02-30" }))).toBe(true);
  expect(hasCatalogFilters(parseCatalogParams({ hasta: "invalid" }))).toBe(true);
  expect(hasCatalogFilters(parseCatalogParams({ promocion: "activas" }))).toBe(true);
  expect(hasCatalogFilters(parseCatalogParams({ promocion: "nuevo" }))).toBe(true);
  expect(hasCatalogFilters(parseCatalogParams({ mes: "2027-13" }))).toBe(false);
});

const roundTrip = (query: CatalogQuery) => {
  const params = new URL(buildCatalogHref(query), "http://x").searchParams;
  const raw: Record<string, string[]> = {};
  for (const [key, value] of params) (raw[key] ??= []).push(value);
  return parseCatalogParams(raw);
};

describe("parseCatalogParams and buildCatalogHref (003 R12, R13, R18; 013 R4)", () => {
  test("no parameters give the neutral query and the bare URL", () => {
    expect(DEFAULT).toEqual({
      q: "", zona: [], pais: [], mes: [], aerolinea: [], categoria: [], promocion: [], naviera: [],
      crucero: false, orden: "destacados", vista: "tarjetas",
      pagina: 1,
    });
    expect(buildCatalogHref(DEFAULT)).toBe("/");
  });

  test("valid values of every group survive a round trip in a fixed order", () => {
    const raw = {
      pagina: "3", vista: "lista", orden: "precio_desc", crucero: "1", destino: ["Roma", "París"], naviera: "MSC",
      aerolinea: "Iberia", categoria: ["confort", "plus"], promocion: ["nuevo", "FLASH SALE"],
      duracion: ["15+", "1-7"], mes: "2027-01", zona: "Medio Oriente", pais: ["Italia", "Francia"], hasta: "2027-05-31",
      desde: "2027-05-01", precio_min: " 0000 ", precio_max: "9999999", q: "  estambul crucero ",
    };
    const query = parseCatalogParams(raw);
    expect(query).toEqual({
      q: "estambul crucero", zona: ["Medio Oriente"], pais: ["Italia", "Francia"], mes: ["2027-01"], aerolinea: ["Iberia"],
      desde: "2027-05-01", hasta: "2027-05-31", precioMin: 0, precioMax: 9999999,
      categoria: ["confort", "plus"], promocion: ["nuevo", "FLASH SALE"], naviera: ["MSC"], crucero: true,
      orden: "precio_desc", vista: "lista", pagina: 3,
    });
    expect(buildCatalogHref(query)).toBe("/?q=estambul+crucero&zona=Medio+Oriente&pais=Italia&pais=Francia&mes=2027-01" +
      "&aerolinea=Iberia&categoria=confort&categoria=plus&promocion=nuevo&promocion=FLASH+SALE&naviera=MSC" +
      "&desde=2027-05-01&hasta=2027-05-31&precio_min=0&precio_max=9999999&crucero=1&orden=precio_desc&vista=lista&pagina=3");
    expect(roundTrip(query)).toEqual(query);
  });

  test.each([
    ["/?pais=Turqu%C3%ADa", { pais: ["Turquía"] }],
    ["/?mes=2027-01", { mes: ["2027-01"] }],
    ["/?crucero=1", { crucero: true }],
    ["/?promocion=activas", { promocion: ["activas"] }],
    ["/?orden=proxima", { orden: "proxima" }],
    ["/?zona=Medio+Oriente&promocion=FLASH+SALE&crucero=1&orden=precio_asc&pagina=2",
      { zona: ["Medio Oriente"], promocion: ["FLASH SALE"], crucero: true,
        orden: "precio_asc", pagina: 2 }],
  ])("the 003 URL %s keeps its meaning and canonical form", (href, expected) => {
    const query = parseCatalogParams(Object.fromEntries(new URL(href, "http://x").searchParams));
    expect(query).toEqual({ ...DEFAULT, ...expected });
    expect(buildCatalogHref(query)).toBe(href);
  });

  test.each([
    ["mes", { mes: "2027-13" }], ["mes", { mes: "2027-1" }], ["mes", { mes: "2027-01-05" }],
    ["pais", { pais: "x".repeat(81) }], ["pais", { pais: "   " }], ["promocion", { promocion: "y".repeat(81) }],
  ])("a malformed %s is dropped", (key, raw) => {
    expect(parseCatalogParams(raw)[key as keyof CatalogQuery]).toEqual([]);
  });

  test("only valid values of a group are kept, once each and at most 20", () => {
    const query = parseCatalogParams({
      mes: ["2027-13", "2027-02", "2027-02"], aerolinea: [" Iberia ", "", "z".repeat(81)],
      pais: Array.from({ length: 25 }, (_, index) => `País ${index}`),
    });
    expect(query.mes).toEqual(["2027-02"]);
    expect(query.aerolinea).toEqual(["Iberia"]);
    expect(query.pais).toHaveLength(20);
  });

  test.each([["duracion", "1-7"], ["destino", "Roma"], ["categoria", "Clásico"]])(
    "ignores legacy %s=%s and keeps the supported sort", (key, value) => {
      const query = parseCatalogParams({ [key]: value, orden: "duracion_asc" });
      expect(query).toEqual({ ...DEFAULT, orden: "duracion_asc" });
      expect(buildCatalogHref(query)).toBe("/?orden=duracion_asc");
  });

  test("024 R7: accepts supported tiers, discards unknown values and ignores the old hotel filter", () => {
    const query = parseCatalogParams({ categoria: ["estandar", "Clásico", "confort", "plus", "confort"], categoria_hotel: "Superior" });
    expect(query.categoria).toEqual(["estandar", "confort", "plus"]);
    expect(buildCatalogHref(query)).toBe("/?categoria=estandar&categoria=confort&categoria=plus");
    expect(hasCatalogFilters(parseCatalogParams({ categoria_hotel: "Superior" }))).toBe(false);
  });

  test.each(["0", "-3", "abc", "1.5", ""])("pagina=%j normalizes to 1", (pagina) => {
    expect(parseCatalogParams({ pagina }).pagina).toBe(1);
  });

  test("unknown sort and view, crucero other than 1/true and a long query are bounded", () => {
    const query = parseCatalogParams({ orden: "id; drop", vista: "mosaico", crucero: "si", q: ["a".repeat(300), "b"] });
    expect(query).toMatchObject({ orden: "destacados", vista: "tarjetas", crucero: false });
    expect(query.q).toHaveLength(120);
    expect(parseCatalogParams({ crucero: "true" }).crucero).toBe(true);
  });

  test.each([`${"a".repeat(119)}\u{1F600}\u{1F600}`, "roma \uD800 atenas"])("q=%j is cut by code points and survives a round trip", (raw) => {
    const query = parseCatalogParams({ q: raw });
    expect([...query.q].length).toBeLessThanOrEqual(120);
    expect(query.q.isWellFormed()).toBe(true);
    expect(roundTrip(query)).toEqual(query);
  });

  test("an XSS payload stays plain text and is encoded in the URL", () => {
    const query = parseCatalogParams({ q: `<script>alert("x")</script>`, destino: `<img src="x">` });
    expect(query.q).toBe(`<script>alert("x")</script>`);
    expect(buildCatalogHref(query)).not.toMatch(/[<>"]/);
  });

  test("changing anything but the page or the view goes back to page 1; paging keeps every filter", () => {
    const raw: RawCatalogParams = { q: "roma", pais: ["Italia", "Francia"], orden: "precio_asc", pagina: "3" };
    const query = parseCatalogParams(raw);
    expect(buildCatalogHref(query, { pais: ["Francia"] })).toBe("/?q=roma&pais=Francia&orden=precio_asc");
    expect(buildCatalogHref(query, { orden: "destacados" })).toBe("/?q=roma&pais=Italia&pais=Francia");
    expect(buildCatalogHref(query, { pagina: 4 })).toBe("/?q=roma&pais=Italia&pais=Francia&orden=precio_asc&pagina=4");
    expect(buildCatalogHref(query, { vista: "lista" })).toBe("/?q=roma&pais=Italia&pais=Francia&orden=precio_asc&vista=lista&pagina=3");
    expect(buildCatalogHref(query, { pagina: 1 })).toBe("/?q=roma&pais=Italia&pais=Francia&orden=precio_asc");
  });

  test("R5: dates round-trip, and changing either bound resets pagination", () => {
    const query = parseCatalogParams({ mes: "2028-02", desde: "2028-02-29", hasta: " 2028-03-01 ", pagina: "3" });
    expect(query).toMatchObject({ desde: "2028-02-29", hasta: " 2028-03-01 ", pagina: 3 });
    expect(roundTrip(query)).toEqual(query);
    expect(buildCatalogHref(query, { hasta: "2028-03-02" })).toBe("/?mes=2028-02&desde=2028-02-29&hasta=2028-03-02");
    expect(buildCatalogHref(query, { desde: undefined, hasta: undefined })).toBe("/?mes=2028-02");
  });

  test.each(["", "  ", "+3000", "-1", "3000.00", "3,000", "3 000", "3e3", "３０００", "00000000"])(
    "030 R7: drops malformed price bound %j independently",
    (value) => {
      expect(parseCatalogParams({ precio_min: value, precio_max: "5000" })).toEqual({ ...DEFAULT, precioMax: 5000 });
      expect(parseCatalogParams({ precio_min: "2000", precio_max: value })).toEqual({ ...DEFAULT, precioMin: 2000 });
    },
  );

  test("030 R7: reads only the first value for each bound and sorts reversed bounds", () => {
    expect(parseCatalogParams({ precio_min: ["4000", "1000"], precio_max: ["3000", "6000"] }))
      .toEqual({ ...DEFAULT, precioMin: 3000, precioMax: 4000 });
    expect(parseCatalogParams({ precio_min: ["invalid", "3000"] })).toEqual(DEFAULT);
  });

  test.each(["precio_min", "precio_max"])("030 R8: zero in %s counts as an active price filter", (key) => {
    const query = parseCatalogParams({ [key]: "0", pagina: "3" });
    expect(hasCatalogFilters(query)).toBe(true);
    expect(buildCatalogHref(query)).toBe(`/?${key}=0&pagina=3`);
  });

  test("030 R8: applying or removing a price bound resets pagination", () => {
    const query = parseCatalogParams({ precio_min: "3000", pagina: "3" });
    expect(buildCatalogHref(query, { precioMax: 4000 })).toBe("/?precio_min=3000&precio_max=4000");
    expect(buildCatalogHref(query, { precioMin: undefined })).toBe("/");
  });
});
