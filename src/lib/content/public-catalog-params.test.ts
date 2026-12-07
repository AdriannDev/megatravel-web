import { describe, expect, test } from "vitest";
import { buildCatalogHref, type CatalogQuery, parseCatalogParams, type RawCatalogParams } from "./public-catalog-params";

const DEFAULT = parseCatalogParams({});
const roundTrip = (query: CatalogQuery) => {
  const params = new URL(buildCatalogHref(query), "http://x").searchParams;
  const raw: Record<string, string[]> = {};
  for (const [key, value] of params) (raw[key] ??= []).push(value);
  return parseCatalogParams(raw);
};

describe("parseCatalogParams and buildCatalogHref (003 R12, R13, R18; 013 R4)", () => {
  test("no parameters give the neutral query and the bare URL", () => {
    expect(DEFAULT).toEqual({
      q: "", desde: null, hasta: null, pais: [], zona: [], mes: [], duracion: [], categoria: [], promocion: [],
      categoria_hotel: [], aerolinea: [], naviera: [], destino: [], crucero: false, orden: "destacados", vista: "tarjetas",
      pagina: 1,
    });
    expect(buildCatalogHref(DEFAULT)).toBe("/");
  });

  test("valid values of every group survive a round trip in a fixed order", () => {
    const raw = {
      pagina: "3", vista: "lista", orden: "precio_desc", crucero: "1", destino: ["Roma", "París"], naviera: "MSC",
      aerolinea: "Iberia", categoria_hotel: "Superior", promocion: ["nuevo", "FLASH SALE"], categoria: "Clásico",
      duracion: ["15+", "1-7"], mes: "2027-01", zona: "Medio Oriente", pais: ["Italia", "Francia"], hasta: "2027-05-31",
      desde: "2027-05-01", q: "  estambul crucero ",
    };
    const query = parseCatalogParams(raw);
    expect(query).toEqual({
      q: "estambul crucero", desde: "2027-05-01", hasta: "2027-05-31", pais: ["Italia", "Francia"], zona: ["Medio Oriente"],
      mes: ["2027-01"], duracion: ["15+", "1-7"], categoria: ["Clásico"], promocion: ["nuevo", "FLASH SALE"],
      categoria_hotel: ["Superior"], aerolinea: ["Iberia"], naviera: ["MSC"], destino: ["Roma", "París"], crucero: true,
      orden: "precio_desc", vista: "lista", pagina: 3,
    });
    expect(buildCatalogHref(query)).toBe("/?q=estambul+crucero&desde=2027-05-01&hasta=2027-05-31&pais=Italia&pais=Francia" +
      "&zona=Medio+Oriente&mes=2027-01&duracion=15%2B&duracion=1-7&categoria=Cl%C3%A1sico&promocion=nuevo&promocion=FLASH+SALE" +
      "&categoria_hotel=Superior&aerolinea=Iberia&naviera=MSC&destino=Roma&destino=Par%C3%ADs&crucero=1&orden=precio_desc" +
      "&vista=lista&pagina=3");
    expect(roundTrip(query)).toEqual(query);
  });

  test.each([
    ["/?pais=Turqu%C3%ADa", { pais: ["Turquía"] }],
    ["/?categoria=Grandes+Viajes", { categoria: ["Grandes Viajes"], categoria_hotel: [] }],
    ["/?mes=2027-01", { mes: ["2027-01"] }],
    ["/?crucero=1", { crucero: true }],
    ["/?promocion=activas", { promocion: ["activas"] }],
    ["/?orden=proxima", { orden: "proxima" }],
    ["/?zona=Medio+Oriente&duracion=8-14&categoria=Cl%C3%A1sico&promocion=FLASH+SALE&crucero=1&orden=precio_asc&pagina=2",
      { zona: ["Medio Oriente"], duracion: ["8-14"], categoria: ["Clásico"], promocion: ["FLASH SALE"], crucero: true,
        orden: "precio_asc", pagina: 2 }],
  ])("the 003 URL %s keeps its meaning and canonical form", (href, expected) => {
    const query = parseCatalogParams(Object.fromEntries(new URL(href, "http://x").searchParams));
    expect(query).toEqual({ ...DEFAULT, ...expected });
    expect(buildCatalogHref(query)).toBe(href);
  });

  test.each([
    ["mes", { mes: "2027-13" }], ["mes", { mes: "2027-1" }], ["mes", { mes: "2027-01-05" }],
    ["duracion", { duracion: "7-14" }], ["duracion", { duracion: "constructor" }], ["pais", { pais: "x".repeat(81) }],
    ["pais", { pais: "   " }], ["promocion", { promocion: "y".repeat(81) }], ["destino", { destino: "" }],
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

  test.each(["2027-02-30", "2027-2-01", "2027-02-01T00:00", "hoy", ""])("desde/hasta=%j is not a real date and becomes null", (value) => {
    expect(parseCatalogParams({ desde: value, hasta: value })).toMatchObject({ desde: null, hasta: null });
  });

  test("a range with desde after hasta is kept as is: the loader answers 0 results", () => {
    expect(parseCatalogParams({ desde: "2027-06-01", hasta: "2027-05-01" })).toMatchObject({ desde: "2027-06-01", hasta: "2027-05-01" });
    expect(parseCatalogParams({ desde: "2028-02-29" }).desde).toBe("2028-02-29");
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
});
