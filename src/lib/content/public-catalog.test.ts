import { readFileSync } from "node:fs";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { cacheLife, cacheTag } from "next/cache";
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import { getDb } from "../../db/client";
import {
  categories, countries, departures, itineraryDays, mediaAssets, optionalTours, programCategories, programCountries, programHotels,
  programListItems, programMedia, programs, promotions, settings, zones,
} from "../../db/schema";
import type { ProgramJson } from "./export";
import { filterCatalogSnapshot, indexProgram, listPublishedCatalog, loadPublishedCatalogSnapshot } from "./public-catalog";
import {
  buildCatalogHref, CATALOG_PAGE_SIZE, type CatalogDurationRange, type CatalogQuery, parseCatalogParams,
} from "./public-catalog-params";

vi.mock("next/cache", () => ({ cacheTag: vi.fn(), cacheLife: vi.fn() }));

const DEFAULT = parseCatalogParams({});

describe("parseCatalogParams and buildCatalogHref (R12, R13, R18)", () => {
  test("no parameters give the neutral query and the bare URL", () => {
    expect(DEFAULT).toEqual({
      q: "", pais: null, zona: null, mes: null, duracion: null, categoria: null, promocion: null, crucero: false,
      orden: "proxima", pagina: 1,
    });
    expect(buildCatalogHref(DEFAULT)).toBe("/");
  });

  test("valid values survive a round trip in a fixed order", () => {
    const raw = {
      pagina: "3", orden: "precio_desc", crucero: "1", promocion: "FLASH SALE", categoria: "Clásico", duracion: "15+",
      mes: "2027-01", zona: "Medio Oriente", pais: "Turquía", q: "  estambul crucero ",
    };
    const query = parseCatalogParams(raw);
    expect(query).toEqual({
      q: "estambul crucero", pais: "Turquía", zona: "Medio Oriente", mes: "2027-01", duracion: "15+", categoria: "Clásico",
      promocion: "FLASH SALE", crucero: true, orden: "precio_desc", pagina: 3,
    });
    const href = buildCatalogHref(query);
    expect(href).toBe("/?q=estambul+crucero&pais=Turqu%C3%ADa&zona=Medio+Oriente&mes=2027-01&duracion=15%2B" +
      "&categoria=Cl%C3%A1sico&promocion=FLASH+SALE&crucero=1&orden=precio_desc&pagina=3");
    expect(parseCatalogParams(Object.fromEntries(new URL(href, "http://x").searchParams))).toEqual(query);
  });

  test.each([
    ["mes", { mes: "2027-13" }], ["mes", { mes: "2027-1" }], ["mes", { mes: "2027-01-05" }],
    ["duracion", { duracion: "7-14" }], ["pais", { pais: "x".repeat(81) }], ["pais", { pais: "   " }],
    ["promocion", { promocion: "y".repeat(81) }],
  ])("a malformed %s falls back to null", (key, raw) => {
    expect(parseCatalogParams(raw)[key as keyof CatalogQuery]).toBeNull();
  });

  test.each(["0", "-3", "abc", "1.5", ""])("pagina=%j normalizes to 1", (pagina) => {
    expect(parseCatalogParams({ pagina }).pagina).toBe(1);
  });

  test("unknown sort, crucero other than 1/true, repeated keys and a long query are bounded", () => {
    const query = parseCatalogParams({ orden: "id; drop", crucero: "si", pais: ["Perú", "Chile"], q: "a".repeat(300) });
    expect(query).toMatchObject({ orden: "proxima", crucero: false, pais: "Perú" });
    expect(query.q).toHaveLength(120);
    expect(parseCatalogParams({ crucero: "true" }).crucero).toBe(true);
  });

  test.each([`${"a".repeat(119)}\u{1F600}\u{1F600}`, "roma \uD800 atenas"])("q=%j is cut by code points and survives a round trip", (raw) => {
    const query = parseCatalogParams({ q: raw });
    expect([...query.q].length).toBeLessThanOrEqual(120);
    expect(query.q.isWellFormed()).toBe(true);
    expect(parseCatalogParams(Object.fromEntries(new URL(buildCatalogHref(query), "http://x").searchParams))).toEqual(query);
  });

  test("an XSS payload stays plain text and is encoded in the URL", () => {
    const query = parseCatalogParams({ q: `<script>alert("x")</script>` });
    expect(query.q).toBe(`<script>alert("x")</script>`);
    expect(buildCatalogHref(query)).not.toMatch(/[<>"]/);
  });

  test("changing anything but the page goes back to page 1; paging keeps every filter", () => {
    const query = { ...DEFAULT, q: "roma", pais: "Italia", orden: "precio_asc" as const, pagina: 3 };
    expect(buildCatalogHref(query, { pais: null })).toBe("/?q=roma&orden=precio_asc");
    expect(buildCatalogHref(query, { orden: "proxima" })).toBe("/?q=roma&pais=Italia");
    expect(buildCatalogHref(query, { pagina: 4 })).toBe("/?q=roma&pais=Italia&orden=precio_asc&pagina=4");
    expect(buildCatalogHref(query, { pagina: 1 })).toBe("/?q=roma&pais=Italia&orden=precio_asc");
  });
});

type Departure = ProgramJson["departures"][number];
const departure = (date: string, extra: Partial<Departure> = {}): Departure => ({
  date, returnDate: date, priceDouble: 1000, pricePrevious: null, quota: null, lastSeats: false, promotion: null, ...extra,
});
const program = (code: number, extra: Partial<ProgramJson> = {}): ProgramJson => ({
  code, title: `Programa ${code}`, days: 8, nights: 7, zone: null, countries: [], categories: [], airlines: [], cities: [],
  isCruise: false, flightLabel: null, airRoute: null, featuredLabel: null, meganetUrl: null, cafeUrl: null, embedUrl: null,
  fromPrice: 1000, departures: [departure("2027-05-01")], rates: [], supplements: [], itinerary: [], includes: [], excludes: [],
  requirements: [], conditions: [], hotels: [], optionalTours: [], notes: { keepInMind: "", conditions: "" }, ...extra,
});
const codes = (result: { items: ProgramJson[] }) => result.items.map((item) => item.code);

describe("filterCatalogSnapshot (R11–R13)", () => {
  test("25 matches give pages of 12, 12 and 1; out-of-range pages clamp to the last one", () => {
    const snapshot = Array.from({ length: 25 }, (_, index) => indexProgram(program(1000 + index)));
    const page = (pagina: number) => filterCatalogSnapshot(snapshot, { ...DEFAULT, pagina });
    expect([1, 2, 3].map((n) => page(n).items.length)).toEqual([CATALOG_PAGE_SIZE, CATALOG_PAGE_SIZE, 1]);
    expect(page(1)).toMatchObject({ total: 25, catalogTotal: 25, page: 1, totalPages: 3 });
    expect(page(99)).toMatchObject({ page: 3, totalPages: 3 });
    expect(codes(page(99))).toEqual([1024]);
    for (const pagina of ["1000000000", "9".repeat(30)]) {
      expect(filterCatalogSnapshot(snapshot, parseCatalogParams({ pagina }))).toMatchObject({ page: 3, items: [{ code: 1024 }] });
    }
    expect(filterCatalogSnapshot(snapshot, { ...DEFAULT, q: "ausente" })).toMatchObject({ total: 0, page: 1, totalPages: 0, items: [] });
  });

  test("facets only offer values the URL parser accepts back (≤ 80 characters)", () => {
    const [short, long] = ["é".repeat(80), "é".repeat(81)];
    const facets = filterCatalogSnapshot([indexProgram(program(1, { zone: long, countries: [short, long], categories: [long] }))],
      DEFAULT).facets;
    expect(facets).toMatchObject({ countries: [short], zones: [], categories: [] });
    expect(parseCatalogParams({ pais: short }).pais).toBe(short);
  });

  test("duration ranges include their bounds (7, 8, 14 and 15 days)", () => {
    const snapshot = [7, 8, 14, 15].map((days) => indexProgram(program(days, { days })));
    const range = (duracion: CatalogDurationRange) => codes(filterCatalogSnapshot(snapshot, { ...DEFAULT, duracion }));
    expect([range("1-7"), range("8-14"), range("15+")]).toEqual([[7], [8, 14], [15]]);
  });

  test("the four sorts break ties by MTPE code; null prices go last", () => {
    const snapshot = [
      program(30, { days: 5, fromPrice: 900, departures: [departure("2027-04-01")] }),
      program(10, { days: 9, fromPrice: 900, departures: [departure("2027-04-01")] }),
      program(20, { days: 5, fromPrice: 2000, departures: [departure("2027-03-01")] }),
      program(40, { days: 12, fromPrice: null, departures: [departure("2027-02-01")] }),
    ].map(indexProgram);
    const sort = (orden: CatalogQuery["orden"]) => codes(filterCatalogSnapshot(snapshot, { ...DEFAULT, orden }));
    expect(sort("proxima")).toEqual([40, 20, 10, 30]);
    expect(sort("precio_asc")).toEqual([10, 30, 20, 40]);
    expect(sort("precio_desc")).toEqual([20, 10, 30, 40]);
    expect(sort("duracion_asc")).toEqual([20, 30, 10, 40]);
  });
});

// Own database: other test files truncate the catalog tables in the shared one.
const base = process.env.TEST_DATABASE_URL;
if (!base) throw new Error("TEST_DATABASE_URL is required for database tests");
const testDb = `megatravel_test_public_catalog_${process.pid}`;
const root = drizzle({ connection: base });
const conn = () => getDb();
// 2027-03-10 22:00 in Lima is already 2027-03-11 in UTC: "today" must come from settings.timezone, whatever TZ runs.
const NOW = new Date("2027-03-11T03:00:00Z");

const admin = (statement: string) => root.execute(sql.raw(statement));
beforeAll(async () => {
  await admin(`drop database if exists "${testDb}"`);
  await admin(`create database "${testDb}"`);
  vi.stubEnv("DATABASE_URL", new URL(`/${testDb}`, base).href);
  vi.stubEnv("R2_PUBLIC_BASE_URL", "https://media.test");
  await migrate(conn(), { migrationsFolder: "./drizzle" });
});

// The pool closes before the drop, so no database is left behind.
afterAll(async () => {
  vi.useRealTimers();
  await conn().$client.end();
  await admin(`drop database if exists "${testDb}" with (force)`);
  await root.$client.end();
  vi.unstubAllEnvs();
});

const reset = async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: NOW });
  await conn().execute(sql`truncate ${programs}, ${zones}, ${countries}, ${categories}, ${promotions}, ${mediaAssets} cascade`);
  await conn().update(settings).set({ timezone: "America/Lima" });
};

describe("listPublishedCatalog against PostgreSQL (R9–R11, R15, R18)", () => {
  beforeEach(async () => {
    await reset();
    const [orient, caribe, asia, artico, oceania] = await conn().insert(zones)
      .values(["Medio Oriente", "Caribe", "Asia", "Ártico", "Oceanía"].map((name) => ({ name }))).returning();
    const [turquia, grecia, bahamas, japon, islandia, australia] = await conn().insert(countries)
      .values(["Turquía", "Grecia", "Bahamas", "Japón", "Islandia", "Australia"].map((name) => ({ name }))).returning();
    const [clasico, cruceros, aventura] = await conn().insert(categories)
      .values(["Clásico", "Cruceros", "Aventura"].map((name) => ({ name }))).returning();
    const [flash, verano] = await conn().insert(promotions).values([
      { label: "FLASH SALE", color: "#FF0000", startsOn: "2027-03-01", endsOn: "2027-03-31" },
      { label: "VERANO", color: "#00FF00", startsOn: "2027-01-01", endsOn: "2027-02-28" },
    ]).returning();
    const common = { state: "publicado", nights: 7, retirementLeadDays: 2 } as const;
    const [a, b, c, d, e, , g] = await conn().insert(programs).values([
      { ...common, mtpeCode: 10038, title: "Turquía y Grecia", days: 12, zoneId: orient.id, cities: ["Estambul", "Atenas"],
        flightLabel: "Turkish Airlines", notesKeepInMind: "Pasaporte con seis meses de vigencia", origin: "drive-secret" },
      { ...common, mtpeCode: 20001, title: "Crucero por el Caribe", days: 8, zoneId: caribe.id, isCruise: true },
      { ...common, mtpeCode: 110038, title: "Japón express", days: 15, zoneId: asia.id },
      { ...common, mtpeCode: 30001, state: "borrador", title: "Islandia boreal", days: 6, zoneId: artico.id },
      { ...common, mtpeCode: 30002, state: "retirado", title: "Islandia retirada", days: 6, zoneId: artico.id },
      { ...common, mtpeCode: 30003, title: "Sin salidas", days: 6, zoneId: artico.id },
      { ...common, mtpeCode: 30004, title: "Australia agotada", days: 6, zoneId: oceania.id },
    ]).returning();
    await conn().insert(programCountries).values([
      [a, turquia], [a, grecia], [b, bahamas], [c, japon], [d, islandia], [e, islandia], [g, australia],
    ].map(([program, country]) => ({ programId: program.id, targetId: country.id })));
    await conn().insert(programCategories).values([[a, clasico], [b, cruceros], [c, aventura], [d, aventura]]
      .map(([program, category]) => ({ programId: program.id, targetId: category.id })));
    const sale = (programId: string, date: string, priceDouble: string, extra: object = {}) =>
      ({ programId, date, priceDouble, quota: 10, quotaVisible: true, state: "publicado" as const, ...extra });
    await conn().insert(departures).values([
      sale(a.id, "2027-03-12", "900"), // cutoff 2027-03-10 = today in Lima: gone (R3)
      sale(a.id, "2027-03-13", "1500"), // cutoff 2027-03-11: still available in Lima, although UTC is already there
      sale(a.id, "2027-04-20", "1800", { promotionId: flash.id }),
      sale(b.id, "2027-05-02", "1200", { quota: null, promotionId: verano.id }),
      sale(b.id, "2027-06-10", "1100", { state: "borrador" }),
      sale(c.id, "2027-04-01", "3000"),
      sale(d.id, "2027-05-10", "500"),
      sale(e.id, "2027-05-10", "500"),
      sale(g.id, "2027-05-01", "700", { quota: 0 }),
      sale(g.id, "2027-05-02", "700", { state: "retirado" }),
      sale(g.id, "2027-05-03", "700", { state: "borrador" }),
    ]);
    await conn().insert(itineraryDays).values({ programId: a.id, day: 1, title: "Estambul", body: "Visita a Capadocia en globo" });
    await conn().insert(programHotels)
      .values({ programId: a.id, country: "Turquía", city: "Estambul", hotel: "Hôtel Lumière", hotelCategory: "Primera", position: 0 });
    await conn().insert(programListItems).values({ programId: a.id, kind: "incluye", body: "Vuelos internacionales", position: 0 });
    await conn().insert(optionalTours).values({ programId: a.id, name: "Paseo nocturno", body: "Amanecer sobre Göreme", position: 0 });
    // 005 R13: a safe card for 10038 and the draft, an unsafe key for 110038 (left out), none for 20001.
    const [safe, unsafe] = await conn().insert(mediaAssets).values(["develop/programas/turquia.webp", "develop/../x.webp"].map((key) => ({
      folder: "programas" as const, kind: "image" as const, source: "r2" as const, objectKey: key, mimeType: "image/webp", bytes: 10,
      width: 10, height: 10, sha256: "a".repeat(64), title: key, alt: "Capadocia al amanecer",
    }))).returning();
    await conn().insert(programMedia).values([[a, safe], [c, unsafe], [d, safe]]
      .map(([program, asset]) => ({ programId: program.id, mediaAssetId: asset.id, slot: "card" as const, position: 0 })));
  });

  test("R13: card images in one grouped query, by MTPE code, only for the current page and without UUIDs", async () => {
    const result = await listPublishedCatalog({});
    expect(result.cardImages).toEqual({ 10038: { url: "https://media.test/develop/programas/turquia.webp", alt: "Capadocia al amanecer" } });
    expect(JSON.stringify(result)).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-/);
    expect((await listPublishedCatalog({ q: "japon" })).cardImages).toEqual({});
    const snapshot = await loadPublishedCatalogSnapshot();
    expect(snapshot.map((entry) => [entry.program.code, entry.cardImage?.alt ?? null]))
      .toEqual([[10038, "Capadocia al amanecer"], [20001, null], [110038, null]]);
  });

  test("R9: only published programs with an available departure, at the agency time zone, without internal data", async () => {
    const result = await listPublishedCatalog({});
    expect(codes(result)).toEqual([10038, 110038, 20001]);
    expect(result).toMatchObject({ total: 3, catalogTotal: 3, page: 1, totalPages: 1 });
    const [turkey] = result.items;
    expect(turkey.fromPrice).toBe(1500);
    expect(turkey.departures.map((row) => [row.date, row.promotion?.label ?? null])).toEqual([
      ["2027-03-13", null], ["2027-04-20", "FLASH SALE"],
    ]);
    expect(JSON.stringify(result)).not.toMatch(/drive-secret|"id"|"origin"|"state"/);
  });

  test("R18: the loader reads neither origin nor the audit columns", async () => {
    const queries = vi.spyOn(conn().$client, "query");
    await loadPublishedCatalogSnapshot();
    const statements = JSON.stringify(queries.mock.calls);
    queries.mockRestore();
    expect(statements).toContain("mtpe_code");
    expect(statements).not.toMatch(/origin|created_|updated_|quota_reviewed_at|version/);
  });

  test("R15: the snapshot is cached under the public tag for at most 60 seconds", async () => {
    vi.mocked(cacheTag).mockClear();
    vi.mocked(cacheLife).mockClear();
    await loadPublishedCatalogSnapshot();
    expect(cacheTag).toHaveBeenCalledWith("public-catalog");
    expect(cacheLife).toHaveBeenCalledWith({ stale: 30, revalidate: 60, expire: 60 });
    expect(readFileSync(new URL("./public-catalog.ts", import.meta.url), "utf8")).toContain(`"use cache";`);
  });

  test("R11: facets only hold values of eligible programs and promotions active today", async () => {
    expect((await listPublishedCatalog({ q: "ausente" })).facets).toEqual({
      countries: ["Bahamas", "Grecia", "Japón", "Turquía"],
      zones: ["Asia", "Caribe", "Medio Oriente"],
      months: ["2027-03", "2027-04", "2027-05"],
      categories: ["Aventura", "Clásico", "Cruceros"],
      promotions: ["FLASH SALE"],
      hasCruises: true,
    });
  });

  const search = async (raw: Record<string, string>) => codes(await listPublishedCatalog(raw));
  test.each([
    ["an itinerary day", "capadocia", [10038]],
    ["a hotel without accents", "LUMIERE", [10038]],
    ["a city prefix", "Estam", [10038]],
    ["a note", "vigencia", [10038]],
    ["an optional tour", "goreme", [10038]],
    ["an included item", "internacionales", [10038]],
    ["the flight", "turkish", [10038]],
    ["a country", "bahamas", [20001]],
    ["the code with prefix, not a code containing it", "mtpe-10038", [10038]],
    ["the code alone", "10038", [10038]],
    ["the longer code", "MTPE-110038", [110038]],
    ["two terms in different fields", "estambul globo", [10038]],
    ["a term that is missing", "estambul caribe", []],
    ["a draft-only country", "islandia", []],
    ["quotes and SQL", `"estambul" '; drop table programs; --`, []],
    ["quoted words", `"estambul"`, [10038]],
  ])("R10: search by %s", async (_, q, expected) => {
    expect(await search({ q })).toEqual(expected);
  });

  test.each([
    [{ pais: "Turquía" }, [10038]],
    [{ pais: "Islandia" }, []],
    [{ zona: "Caribe" }, [20001]],
    [{ mes: "2027-04" }, [10038, 110038]],
    [{ mes: "2027-06" }, []],
    [{ duracion: "8-14" }, [10038, 20001]],
    [{ duracion: "15+" }, [110038]],
    [{ categoria: "Cruceros" }, [20001]],
    [{ promocion: "activas" }, [10038]],
    [{ promocion: "VERANO" }, []],
    [{ crucero: "1" }, [20001]],
    [{ q: "estambul", pais: "Turquía", mes: "2027-04", duracion: "8-14", promocion: "FLASH SALE" }, [10038]],
    [{ q: "estambul", pais: "Turquía", mes: "2027-04", duracion: "8-14", promocion: "FLASH SALE", crucero: "1" }, []],
  ])("R11: filters %j", async (raw, expected) => {
    expect(await search(raw)).toEqual(expected);
  });

  test("R12: sorts by price and duration", async () => {
    expect(await search({ orden: "precio_asc" })).toEqual([20001, 10038, 110038]);
    expect(await search({ orden: "precio_desc" })).toEqual([110038, 10038, 20001]);
    expect(await search({ orden: "duracion_asc" })).toEqual([20001, 10038, 110038]);
  });
});

const PROGRAMS = 300;
const DEPARTURES = 20;
const LIMIT_MS = 500;
const QUERIES = [
  {}, { q: "estambul" }, { q: "hotel 150 dia" }, { q: "mtpe-50150" }, { pais: "País 7", mes: "2027-06" },
  { duracion: "8-14", orden: "precio_asc", pagina: "5" }, { promocion: "activas", crucero: "1" }, { q: "ausente" },
];

describe("volume of 300 programs × 20 departures (R16, RNF-03, RNF-08)", () => {
  const synthetic = (index: number) => program(50_000 + index, {
    title: `Circuito ${index} por Estambul y Capadocia`, days: 5 + (index % 15), zone: `Zona ${index % 8}`,
    countries: [`País ${index % 20}`, `País ${(index + 3) % 20}`], cities: Array.from({ length: 8 }, (_, n) => `Ciudad ${n}`),
    categories: [`Categoría ${index % 6}`], isCruise: index % 10 === 0, fromPrice: 1000 + index,
    departures: Array.from({ length: DEPARTURES }, (_, n) => departure(`2027-${String(4 + (n % 9)).padStart(2, "0")}-${10 + (n % 18)}`,
      { priceDouble: 1000 + index + n, promotion: n === 0 && index % 4 === 0 ? { label: "FLASH SALE", color: "#FF0000" } : null })),
    itinerary: Array.from({ length: 12 }, (_, n) => ({ day: n + 1, title: `Día ${n + 1}`, body: "Desayuno y visita guiada. ".repeat(20) })),
    hotels: Array.from({ length: 4 }, (_, n) => ({ country: "País", city: `Ciudad ${n}`, hotel: `Hotel ${index}${n}`, category: "Primera" })),
    includes: ["Vuelos", "Traslados", "Guía"], conditions: ["No reembolsable"],
  });

  test(`search and filters run in ≤ ${LIMIT_MS} ms per query over the cached snapshot`, () => {
    const started = performance.now();
    const snapshot = Array.from({ length: PROGRAMS }, (_, index) => indexProgram(synthetic(index)));
    expect(performance.now() - started).toBeLessThan(LIMIT_MS);
    for (const raw of QUERIES) {
      const start = performance.now();
      const result = filterCatalogSnapshot(snapshot, parseCatalogParams(raw));
      expect(performance.now() - start).toBeLessThan(LIMIT_MS);
      expect(result.items.length).toBeLessThanOrEqual(CATALOG_PAGE_SIZE);
    }
  });

  test(`the catalog loads in one query per table (no N+1) and filtering it takes ≤ ${LIMIT_MS} ms`, async () => {
    await reset();
    const inserted = await conn().insert(programs).values(Array.from({ length: PROGRAMS }, (_, index) => ({
      mtpeCode: 50_000 + index, state: "publicado" as const, title: `Circuito ${index}`, days: 8, nights: 7, cities: ["Estambul"],
    }))).returning({ id: programs.id });
    await conn().insert(departures).values(inserted.flatMap(({ id }, index) => Array.from({ length: DEPARTURES }, (_, n) => ({
      programId: id, date: `2027-${String(4 + (n % 9)).padStart(2, "0")}-${10 + (n % 18)}`, priceDouble: String(1000 + index + n),
      quota: 10, quotaVisible: true, state: "publicado" as const,
    }))));
    await conn().insert(itineraryDays).values(inserted.flatMap(({ id }) =>
      Array.from({ length: 12 }, (_, n) => ({ programId: id, day: n + 1, title: `Día ${n + 1}`, body: "Visita guiada." }))));
    const [asset] = await conn().insert(mediaAssets).values({
      folder: "programas", kind: "image", source: "r2", objectKey: "develop/programas/card.webp", mimeType: "image/webp", bytes: 10,
      width: 10, height: 10, sha256: "a".repeat(64), title: "card", alt: "Card",
    }).returning();
    await conn().insert(programMedia).values(inserted.map(({ id }) => ({ programId: id, mediaAssetId: asset.id, slot: "card" as const, position: 0 })));
    const queries = vi.spyOn(conn().$client, "query");
    const snapshot = await loadPublishedCatalogSnapshot();
    expect(queries).toHaveBeenCalledTimes(13); // programs, settings, the 10 child tables and the card images (005 R13)
    queries.mockRestore();
    const started = performance.now();
    const result = filterCatalogSnapshot(snapshot, parseCatalogParams({ q: "estambul", orden: "precio_desc", pagina: "2" }));
    expect(performance.now() - started).toBeLessThan(LIMIT_MS);
    expect(result).toMatchObject({ total: PROGRAMS, catalogTotal: PROGRAMS, page: 2, totalPages: 25 });
    expect(result.items[0].departures).toHaveLength(DEPARTURES);
    // Integer keys enumerate in ascending order, so compare as sets.
    expect(new Set(Object.keys(result.cardImages ?? {}).map(Number))).toEqual(new Set(result.items.map((item) => item.code)));
  }, 60_000);
});
