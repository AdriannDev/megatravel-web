import { readFileSync } from "node:fs";
import { eq, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import { getDb } from "../../db/client";
import {
  airlines, categories, countries, cruiseLines, departures, itineraryDays, mediaAssets, optionalTours, programZones, programCountries, programHotels,
  destinations, programAirlines, programCardPromotions, programDownloads, programListItems, programMedia, programs, promotions, settings, zones,
} from "../../db/schema";
import { registerTestSchema } from "../../db/test-schema";
import type { ProgramJson } from "./export";
import { filterCatalogSnapshot, indexProgram, listPublishedCatalog, loadPublishedCatalogSnapshot } from "./public-catalog";
import {
  CATALOG_PAGE_SIZE, type CatalogQuery, parseCatalogParams, type RawCatalogParams,
} from "./public-catalog-params";

vi.mock("next/cache", () => ({ cacheTag: vi.fn(), cacheLife: vi.fn() }));

const DEFAULT = parseCatalogParams({});

type Departure = ProgramJson["departures"][number];
const departure = (date: string, extra: Partial<Departure> = {}): Departure => ({
  date, returnDate: date, priceDouble: 1000, pricePrevious: null, priceCondition: "Por persona en habitación doble", priority: null, retirementDate: date, quota: null, lastSeats: false, promotion: null, ...extra,
});
const program = (code: number, extra: Partial<ProgramJson> = {}): ProgramJson => ({
  code, title: `Programa ${code}`, days: 8, nights: 7, zones: [], destination: null, origin: null, countries: [], airlines: [], cities: [],
  tier: null, flightLabel: null, airRoute: null, reel: null, bookingUrl: null, descriptionUrl: null, embedUrl: null,
  fromPrice: 1000, cruiseLine: null, newBadge: null, cardPromotions: [], cornerPromotion: null,
  departures: [departure("2027-05-01")], rates: [], supplements: [], itinerary: [], includes: [], excludes: [],
  requirements: [], conditions: [], hotels: [], optionalTours: [], hotelNotes: [], rateNotes: [], supplementNotes: [], legalNotice: null, relatedSubtitle: null, ...extra,
});
const codes = (result: { items: ProgramJson[] }) => result.items.map((item) => item.code);
const flashId = "00000000-0000-4000-8000-000000000001";

describe("catalog search over assigned program data", () => {
  const snapshot = [
    indexProgram(program(10038, {
      title: "Riviera Francesa", cities: ["Roma", "Estambul"], countries: ["Italia"], zones: ["Mediterráneo"],
      destination: "Costa Azul", airlines: ["Turkish Airlines"], tier: "estandar",
      excludes: ["Propinas"], requirements: ["Pasaporte"], conditions: ["Reembolsable"],
      rateNotes: ["Temporada"], supplementNotes: ["Ocupación"], flightLabel: "Vuelo incluido", airRoute: "Lima-Estambul",
    }), ["TK"]),
    indexProgram(program(20001, { title: "Escapada Romántica", countries: ["Francia"], airlines: ["Turkish Airlines"], tier: "confort" })),
    indexProgram(program(100380, { title: "Aroma de Mad/Mad 10038", tier: "plus" })),
    indexProgram(program(30001, { title: "Europa 2027" })),
  ];
  const search = (q: string) => codes(filterCatalogSnapshot(snapshot, parseCatalogParams({ q })));

  test.each([
    ["city", "roma", [10038]],
    ["country", "italia", [10038]],
    ["zone with different case and accents", "MEDITERRANEO", [10038]],
    ["destination", "costa azul", [10038]],
    ["title words separated by punctuation in the query", "riviera/francesa", [10038]],
    ["title word next to punctuation in the data", "mad", [100380]],
    ["airline name", "turkish airlines", [10038, 20001]],
    ["airline IATA code", "TK", [10038]],
    ["Estándar tier", "Estándar", [10038]],
    ["Confort tier", "Confort", [20001]],
    ["Plus tier", "Plus", [100380]],
    ["unknown exact word with a valid prefix", "estam", [10038]],
    ["substring with no valid prefix", "oma", []],
    ["two terms in different fields", "roma turkish", [10038]],
    ["two terms that would only match together using a prefix", "roma francia", []],
    ["title with a year", "europa 2027", [30001]],
    ["year alone", "2027", [30001]],
    ["literal MTPE number also present in another title", "10038", [10038]],
    ["MTPE code with a space", "MTPE 10038", [10038]],
    ["uppercase MTPE code", "MTPE-10038", [10038]],
    ["lowercase MTPE code", "mtpe-10038", [10038]],
    ["MTPE code with punctuation and another term", '"MTPE-10038", turkish', [10038]],
    ["numeric title prefix without a matching code", "1003", [100380]],
    ["partial prefixed MTPE code", "mtpe-1003", []],
    ["prefixed year with a hyphen and no matching code", "mtpe-2027", []],
    ["prefixed year with a space and no matching code", "mtpe 2027", []],
    ["empty query", "", [10038, 20001, 30001, 100380]],
    ["punctuation-only query", '"«»!? /', [10038, 20001, 30001, 100380]],
  ])("searches by %s", (_, q, expected) => {
    expect(search(q)).toEqual(expected);
  });

  test.each(["propinas", "pasaporte", "reembolsable", "temporada", "ocupacion", "vuelo", "lima"])(
    "ignores the unassigned word %s", (q) => expect(search(q)).toEqual([]),
  );

  test("an exact word takes precedence across the snapshot before applying filters", () => {
    const result = filterCatalogSnapshot(snapshot, parseCatalogParams({ q: "roma", pais: "Francia" }));
    expect(codes(result)).toEqual([]);
  });
});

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
    const facets = filterCatalogSnapshot([indexProgram(program(1, { zones: [long], countries: [short, long] }))],
      DEFAULT).facets;
    expect(facets).toMatchObject({ countries: [short], zones: [] });
    expect(parseCatalogParams({ pais: short }).pais).toEqual([short]);
  });

  test("the four explicit sorts break ties by MTPE code; null prices go last", () => {
    const snapshot = [
      program(30, { days: 5, fromPrice: 900, departures: [departure("2027-04-01")] }),
      program(10, { days: 9, fromPrice: 900, departures: [departure("2027-04-01")] }),
      program(20, { days: 5, fromPrice: 2000, departures: [departure("2027-03-01")] }),
      program(40, { days: 12, fromPrice: null, departures: [departure("2027-02-01")] }),
    ].map((item) => indexProgram(item));
    const sort = (orden: CatalogQuery["orden"]) => codes(filterCatalogSnapshot(snapshot, { ...DEFAULT, orden }));
    expect(sort("proxima")).toEqual([40, 20, 10, 30]);
    expect(sort("precio_asc")).toEqual([10, 30, 20, 40]);
    expect(sort("precio_desc")).toEqual([20, 10, 30, 40]);
    expect(sort("duracion_asc")).toEqual([20, 30, 10, 40]);
  });

  test("destacados is the default: higher priority first, then unranked, then the next departure, then the MTPE code", () => {
    const snapshot = [
      program(30, { departures: [departure("2027-04-01")] }),
      program(10, { departures: [departure("2027-04-01"), departure("2027-05-01", { priority: 2 })] }),
      program(20, { departures: [departure("2027-03-01")] }),
      program(50, { departures: [departure("2027-05-01", { priority: 1 })] }),
      program(60, { departures: [departure("2027-03-15", { priority: 2 })] }),
      program(5, { departures: [departure("2027-04-01")] }),
    ].map((item) => indexProgram(item));
    expect(DEFAULT.orden).toBe("destacados");
    expect(codes(filterCatalogSnapshot(snapshot, DEFAULT))).toEqual([60, 10, 50, 20, 5, 30]);
  });
});

describe("the seven filter groups of 017 D1 over a snapshot", () => {
  const promo = (label: string, style: "estandar" | "flash_sale" | "triple_incentivo" = "estandar") => ({ id: label === "FLASH SALE" ? flashId : label,
    label, color: "#123456", style, design: label === "VERANO" ? "san_valentin" as const : "generica" as const });
  const snapshot = [
    program(1, { tier: "confort", countries: ["Italia"], zones: ["Europa", "Mediterráneo"], days: 8, cities: ["Roma"], airlines: ["Iberia"],
      hotels: [{ country: "Italia", city: "Roma", hotel: "H1", category: "Superior" }],
      departures: [departure("2027-05-03", { promotion: promo("FLASH SALE", "flash_sale") }), departure("2027-07-01")] }),
    program(2, { tier: "plus", countries: ["Francia"], zones: ["Europa"], days: 12, cities: ["París"], airlines: ["Air France"],
      hotels: [{ country: "Francia", city: "París", hotel: "H2", category: "Turista" }], newBadge: { label: "NUEVO", endsOn: null },
      departures: [departure("2027-06-10")] }),
    program(3, { tier: "estandar", countries: ["Bahamas"], zones: ["Caribe"], days: 15, cities: ["Nassau"], cruiseLine: "MSC",
      departures: [departure("2027-05-20", { promotion: promo("VERANO", "triple_incentivo") })] }),
    program(4, { countries: ["Italia", "Francia"], zones: ["Europa"], days: 5, cities: ["Roma", "París"], airlines: ["Iberia", "Air France"],
      cruiseLine: "Costa", departures: [departure("2027-08-01")] }),
  ].map((item) => indexProgram(item));
  const filter = (raw: RawCatalogParams) => codes(filterCatalogSnapshot(snapshot, parseCatalogParams(raw)));

  test.each([
    [{ pais: "Italia" }, [1, 4]],
    [{ pais: ["Italia", "Bahamas"] }, [1, 3, 4]],
    [{ zona: "Caribe" }, [3]],
    [{ zona: "Mediterráneo" }, [1]],
    [{ categoria: "confort" }, [1]],
    [{ categoria: ["confort", "plus"] }, [1, 2]],
    [{ aerolinea: "Air France" }, [2, 4]],
    [{ promocion: "nuevo" }, [2]],
    [{ promocion: ["nuevo", "VERANO"] }, [3, 2]], // destacados: next departure first
    [{ promocion: "activas" }, [1, 3]],
    [{ mes: ["2027-06", "2027-08"] }, [2, 4]],
    [{ naviera: "MSC" }, [3]],
    [{ crucero: "1" }, [3, 4]],
    [{ pais: ["Italia", "Francia"], aerolinea: "Iberia", zona: "Mediterráneo" }, [1]],
    [{ pais: "Italia", promocion: "nuevo" }, []],
    [{ zona: "Europa", mes: "2027-05", categoria: "confort" }, [1]],
  ])("filters %j", (raw, expected) => {
    expect(filter(raw)).toEqual(expected);
  });

  test("legacy parameters leave results and facets intact", () => {
    const legacy = { destino: "París", duracion: "1-7", categoria: "Clásico", categoria_hotel: "Superior" };
    expect(filterCatalogSnapshot(snapshot, parseCatalogParams(legacy))).toStrictEqual(filterCatalogSnapshot(snapshot, DEFAULT));
  });

  test("021 R5: inclusive and open bounds match the same departure as the month, retaining the rest of the program", () => {
    const range = { desde: "2027-07-01", hasta: "2027-07-01" };
    const result = filterCatalogSnapshot(snapshot, parseCatalogParams({ ...range, mes: "2027-07", promocion: "activas" }));
    expect(codes(result)).toEqual([1]);
    expect(result.items[0]).toMatchObject({ fromPrice: 1000, departures: [expect.objectContaining({ date: "2027-05-03" }), expect.objectContaining({ date: "2027-07-01" })] });
    expect(filter({ ...range, mes: "2027-05" })).toEqual([]);
    expect(filter({ desde: "2027-08-01" })).toEqual([4]);
    expect(filter({ hasta: "2027-05-03" })).toEqual([1]);
    expect(filter({ desde: "2028-02-29" })).toEqual([]);
  });

  test.each([
    [{ desde: "2027-02-29", hasta: "2027-04-01" }, { desde: "invalid_date" }],
    [{ desde: "0000-01-01", hasta: "2027-04-31" }, { desde: "invalid_date", hasta: "invalid_date" }],
    [{ desde: "2027-07-01", hasta: "2027-06-30" }, { hasta: "reversed_range" }],
  ])("021 R5: reports invalid dates and ignores both bounds for %j", (range, rangeErrors) => {
    const result = filterCatalogSnapshot(snapshot, parseCatalogParams({ ...range, mes: "2027-05", pais: "Italia" }));
    expect(codes(result)).toEqual([1]);
    expect(result.rangeErrors).toEqual(rangeErrors);
  });

  test("the facets describe the whole snapshot: zone counts, promotion styles with «Nuevo» first", () => {
    expect(filterCatalogSnapshot(snapshot, parseCatalogParams({ q: "ausente" })).facets).toEqual({
      countries: ["Bahamas", "Francia", "Italia"],
      zones: [{ name: "Caribe", count: 1 }, { name: "Europa", count: 3 }, { name: "Mediterráneo", count: 1 }],
      tiers: ["estandar", "confort", "plus"],
      airlines: ["Air France", "Iberia"],
      promotions: [
        { id: null, value: "nuevo", label: "Nuevo producto", style: "nuevo", design: null },
        { id: flashId, value: "FLASH SALE", label: "FLASH SALE", style: "flash_sale", design: "generica" },
        { id: "VERANO", value: "VERANO", label: "VERANO", style: "triple_incentivo", design: "san_valentin" },
      ],
      months: ["2027-05", "2027-06", "2027-07", "2027-08"],
      cruiseLines: ["Costa", "MSC"],
      price: null,
    });
    const plain = filterCatalogSnapshot([snapshot[0]], DEFAULT).facets;
    expect(plain.promotions.map((option) => option.value)).toEqual(["FLASH SALE"]);
  });

  test("«nuevo» and «activas» are reserved (api.md §2): a promotion labeled «Nuevo» does not collide with them", () => {
    const legacy = [
      program(5, { departures: [departure("2027-05-04", { promotion: promo("nuevo") })] }),
      program(6, { departures: [departure("2027-05-05", { promotion: promo(" Nuevo ") })] }),
      program(7, { departures: [departure("2027-05-06", { promotion: promo("Activas") })] }),
    ].map((item) => indexProgram(item));
    const run = (raw: RawCatalogParams) => filterCatalogSnapshot([...snapshot, ...legacy], parseCatalogParams(raw));
    expect(codes(run({ promocion: "nuevo" }))).toEqual([2]);
    expect(codes(run({ promocion: "Nuevo" }))).toEqual([]);
    expect(codes(run({ promocion: "Activas" }))).toEqual([]);
    expect(codes(run({ promocion: "activas" }))).toEqual([1, 5, 6, 7, 3]);
    expect(run({}).facets.promotions.map((option) => option.value)).toEqual(["nuevo", "FLASH SALE", "VERANO"]);
  });
});

describe("price filters (030 Part A)", () => {
  const early = departure("2027-05-01", { priceDouble: 2999, pricePrevious: 3999 });
  const later = departure("2027-07-01", { priceDouble: 4299, pricePrevious: 4599, priceCondition: "Oferta" });
  const rome = program(1, { title: "Circuito Roma", fromPrice: 2999, departures: [early, later] });
  const snapshot = [indexProgram(rome)];
  const run = (raw: RawCatalogParams) => filterCatalogSnapshot(snapshot, parseCatalogParams(raw));

  test("returns the matching card offer and date while keeping the full program", () => {
    const result = run({ precio_min: "4000", precio_max: "4500" });
    expect(result.items).toEqual([rome]);
    expect(result.cardDepartures).toEqual({ 1: { offer: later, nextDate: "2027-07-01" } });
    expect(run({})).not.toHaveProperty("cardDepartures");
  });

  test.each([
    [{ precio_min: "3100", precio_max: "4200" }, []],
    [{ precio_min: "4299", precio_max: "4299" }, [1]],
    [{ precio_min: "4300" }, []],
    [{ precio_min: "4299" }, [1]],
    [{ precio_max: "2999" }, [1]],
    [{ precio_max: "0" }, []],
  ])("applies inclusive bounds to the current price for %j", (raw, expected) => {
    expect(codes(run(raw))).toEqual(expected);
  });

  test.each([{ hasta: "2027-06-30" }, { mes: "2027-05" }])(
    "requires the departure within the budget to satisfy %j too",
    (dateFilter) => expect(codes(run({ ...dateFilter, precio_min: "4000" }))).toEqual([]),
  );

  test("still applies the price after dropping an invalid date range", () => {
    const result = run({ desde: "2027-07-01", hasta: "2027-05-01", precio_max: "3000" });
    expect(result.rangeErrors).toEqual({ hasta: "reversed_range" });
    expect(result.cardDepartures).toEqual({ 1: { offer: early, nextDate: "2027-05-01" } });
    expect(codes(run({ desde: "invalid", precio_min: "4500" }))).toEqual([]);
  });

  test("combines text search with price", () => {
    const entries = [...snapshot,
      indexProgram(program(2, { title: "Otro viaje a Roma", departures: [early] })),
      indexProgram(program(3, { title: "Viaje a Madrid", departures: [later] })),
    ];
    expect(codes(filterCatalogSnapshot(entries, parseCatalogParams({ q: "roma", precio_min: "4000" })))).toEqual([1]);
  });

  test("breaks offer price ties by date and gives the earliest matching departure separately", () => {
    const tied = departure("2027-06-01", { priceDouble: 4299 });
    const earliest = departure("2027-05-15", { priceDouble: 4400 });
    const entry = indexProgram(program(1, { departures: [early, earliest, later, tied] }));
    const result = filterCatalogSnapshot([entry], parseCatalogParams({ precio_min: "4000" }));
    expect(result.cardDepartures).toEqual({ 1: { offer: tied, nextDate: "2027-05-15" } });
  });

  test.each([
    ["precio_asc", [2, 1, 3]],
    ["precio_desc", [1, 3, 2]],
  ])("sorts %s by the matching offer and breaks program ties by code", (orden, expected) => {
    const entries = [...snapshot,
      indexProgram(program(3, { departures: [later] })),
      indexProgram(program(2, { fromPrice: 4100, departures: [departure("2027-08-01", { priceDouble: 4100 })] })),
    ];
    expect(codes(filterCatalogSnapshot(entries, parseCatalogParams({ orden, precio_min: "4000" })))).toEqual(expected);
  });

  test("includes card departures only for the requested page", () => {
    const entries = Array.from({ length: CATALOG_PAGE_SIZE + 1 }, (_, index) => indexProgram(program(index + 1)));
    const result = filterCatalogSnapshot(entries, parseCatalogParams({ precio_max: "1000", pagina: "2" }));
    expect(Object.keys(result.cardDepartures ?? {})).toEqual([String(CATALOG_PAGE_SIZE + 1)]);
  });

  test("rounds price facets outwards over the whole snapshot, independent of the query", () => {
    expect(run({}).facets.price).toEqual({ min: 2900, max: 4300 });
    expect(run({ q: "ausente", precio_max: "0" }).facets.price).toEqual({ min: 2900, max: 4300 });
  });

  test("gives no price facet without at least two distinct prices", () => {
    expect(filterCatalogSnapshot([], DEFAULT).facets.price).toBeNull();
    const entries = [indexProgram(program(1, { departures: [early, { ...early, date: "2027-05-15" }] }))];
    expect(filterCatalogSnapshot(entries, DEFAULT).facets.price).toBeNull();
  });
});

registerTestSchema();

const conn = () => getDb();
// 2027-03-10 22:00 in Lima is already 2027-03-11 in UTC: "today" must come from settings.timezone, whatever TZ runs.
const NOW = new Date("2027-03-11T03:00:00Z");

beforeAll(() => {
  vi.stubEnv("R2_PUBLIC_BASE_URL", "https://media.test");
});

afterAll(() => {
  vi.useRealTimers();
});

const reset = async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: NOW });
  await conn().execute(sql`truncate ${programs}, ${zones}, ${countries}, ${categories}, ${promotions}, ${mediaAssets}, ${cruiseLines}, ${airlines}, ${destinations} cascade`);
  await conn().update(settings).set({ timezone: "America/Lima" });
};

describe("listPublishedCatalog against PostgreSQL (R9–R11, R15, R18)", () => {
  beforeEach(async () => {
    await reset();
    const [orient, caribe, asia, artico, oceania, med] = await conn().insert(zones)
      .values(["Medio Oriente", "Caribe", "Asia", "Ártico", "Oceanía", "Mediterráneo"].map((name) => ({ name }))).returning();
    const [turquia, grecia, bahamas, japon, islandia, australia] = await conn().insert(countries)
      .values(["Turquía", "Grecia", "Bahamas", "Japón", "Islandia", "Australia"].map((name) => ({ name }))).returning();
    const [clasico, cruceros, aventura] = await conn().insert(categories)
      .values(["Clásico", "Cruceros", "Aventura"].map((name) => ({ name }))).returning();
    const [flash, verano] = await conn().insert(promotions).values([
      { id: flashId, name: "FLASH SALE", label: "FLASH SALE", color: "#FF0000", style: "flash_sale", design: "san_valentin", startsOn: "2027-03-01", endsOn: "2027-03-31" },
      { name: "VERANO", label: "VERANO", color: "#00FF00", startsOn: "2027-01-01", endsOn: "2027-02-28" },
    ]).returning();
    const [msc] = await conn().insert(cruiseLines).values({ name: "MSC" }).returning();
    const [japan, easternSea] = await conn().insert(destinations).values([{ name: "Asia" }, { name: "Mar Oriental" }]).returning();
    const [turkish] = await conn().insert(airlines).values({ name: "Turkish Airlines", iata: "TK" }).returning();
    const common = { state: "publicado", nights: 7 } as const;
    const [a, b, c, d, e, f, g] = await conn().insert(programs).values([
      { ...common, mtpeCode: 10038, title: "Turquía y Grecia", days: 12, categoryId: clasico.id, cities: ["Estambul", "Atenas"],
        hotelNotes: ["Pasaporte con seis meses de vigencia"], origin: "Lima", tier: "confort",
        newBadgeEnabled: true, newBadgeEndsOn: "2027-03-09" }, // the badge ended before today in Lima
      { ...common, mtpeCode: 20001, title: "Crucero por el Caribe", days: 8, categoryId: cruceros.id, tier: "estandar", destinationId: easternSea.id, destination: "Mar Oriental", cruiseLineId: msc.id },
      { ...common, mtpeCode: 110038, title: "Japón express", days: 15, categoryId: aventura.id, destinationId: japan.id, destination: "Japón", newBadgeEnabled: true,
        newBadgeEndsOn: "2027-03-10" },
      { ...common, mtpeCode: 30001, state: "borrador", title: "Islandia boreal", days: 6, tier: "plus" },
      { ...common, mtpeCode: 30002, state: "retirado", title: "Islandia retirada", days: 6, tier: "plus" },
      { ...common, mtpeCode: 30003, title: "Sin salidas", days: 6 },
      { ...common, mtpeCode: 30004, title: "Australia agotada", days: 6 },
    ]).returning();
    await conn().insert(programCountries).values([
      [a, turquia], [a, grecia], [b, bahamas], [c, japon], [d, islandia], [e, islandia], [g, australia],
    ].map(([program, country]) => ({ programId: program.id, targetId: country.id })));
    await conn().insert(programAirlines).values({ programId: a.id, targetId: turkish.id });
    await conn().insert(programZones).values([[a, orient], [b, caribe], [c, asia], [d, artico], [e, artico], [f, artico], [g, oceania]]
      .map(([program, zone]) => ({ programId: program.id, zoneId: zone.id, position: 1 })));
    await conn().insert(programZones).values({ programId: a.id, zoneId: med.id, position: 2 });
    const sale = (programId: string, date: string, priceDouble: string, extra: object = {}) =>
      ({ programId, date, priceDouble, retirementLeadDays: 2, quota: 10, quotaVisible: true, state: "publicado" as const, ...extra });
    await conn().insert(departures).values([
      sale(a.id, "2027-03-11", "900", { priority: 50 }), // cutoff 2027-03-09 in Lima: gone (R2)
      sale(a.id, "2027-03-12", "1500"), // available through the cutoff today in Lima
      sale(a.id, "2027-04-20", "1800", { promotionId: flash.id }),
      sale(b.id, "2027-05-02", "1200", { quotaVisible: false, promotionId: verano.id }),
      sale(b.id, "2027-06-10", "1100", { state: "borrador" }),
      sale(c.id, "2027-04-01", "3000", { priority: 1 }),
      sale(d.id, "2027-05-10", "500"),
      sale(e.id, "2027-05-10", "500"),
      sale(g.id, "2027-05-01", "700", { quota: 0 }),
      sale(g.id, "2027-05-02", "700", { state: "retirado" }),
      sale(g.id, "2027-05-03", "700", { state: "borrador" }),
    ]);
    await conn().insert(programCardPromotions).values({ programId: a.id, promotionId: flash.id, position: 1 });
    await conn().insert(itineraryDays).values({ programId: a.id, day: 1, title: "Estambul", body: "Visita a Capadocia en globo" });
    await conn().insert(programHotels)
      .values({ programId: a.id, country: "Turquía", city: "Bursa", hotel: "Hôtel Lumière", hotelCategory: "Primera", position: 0 });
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

  test("R13: card images in one grouped query, by MTPE code, only for the current page and without internal UUIDs", async () => {
    const result = await listPublishedCatalog({});
    expect(result.cardImages).toEqual({ 10038: { url: "https://media.test/develop/programas/turquia.webp", alt: "Capadocia al amanecer" } });
    expect(JSON.stringify(result).replaceAll(flashId, "")).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-/);
    expect((await listPublishedCatalog({ q: "japon" })).cardImages).toEqual({});
    const snapshot = await loadPublishedCatalogSnapshot();
    expect(snapshot.map((entry) => [entry.program.code, entry.cardImage?.alt ?? null]))
      .toEqual([[10038, "Capadocia al amanecer"], [20001, null], [110038, null]]);
  });

  test("021 R5: only a public departure within its Lima retirement cutoff can match the range", async () => {
    const [{ id }] = await conn().select({ id: programs.id }).from(programs).where(eq(programs.mtpeCode, 10038));
    await conn().insert(departures).values({ programId: id, date: "2027-05-01", priceDouble: "500", quota: 0, quotaVisible: true, state: "publicado" });
    const day = async (date: string) => codes(await listPublishedCatalog({ desde: date, hasta: date, pais: "Turquía" }));
    expect(await day("2027-03-12")).toEqual([10038]);
    expect(await day("2027-03-11")).toEqual([]);
    expect(await day("2027-05-01")).toEqual([]);
  });

  test("keeps country and airline names without duplicating display assets in the catalog", async () => {
    await conn().update(countries).set({ iso2: "TR", flagKey: "develop/paises_banderas/tr.webp" }).where(eq(countries.name, "Turquía"));
    await conn().update(airlines).set({ logoKey: "develop/aerolineas/tk.webp", logoBg: "#f8fafc" }).where(eq(airlines.name, "Turkish Airlines"));
    const result = await listPublishedCatalog({ pais: "Turquía" });
    expect(result).not.toHaveProperty("display");
    expect(result.items[0]).toMatchObject({ countries: ["Grecia", "Turquía"], airlines: ["Turkish Airlines"] });
    expect(result.items[0]).not.toHaveProperty("display");
  });

  test("R9: only published programs with an available departure, at the agency time zone, without internal data", async () => {
    const result = await listPublishedCatalog({});
    expect(codes(result)).toEqual([110038, 10038, 20001]); // destacados: priority 1 first, then the next departure
    expect(result).toMatchObject({ total: 3, catalogTotal: 3, page: 1, totalPages: 1 });
    const turkey = result.items[1];
    expect(turkey).toMatchObject({
      fromPrice: 1500, zones: ["Medio Oriente", "Mediterráneo"], origin: "Lima",
      cardPromotions: [{ id: flashId, label: "FLASH SALE", color: "#FF0000", style: "flash_sale", design: "san_valentin" }],
      cornerPromotion: { id: flashId, label: "FLASH SALE", style: "flash_sale", design: "san_valentin" },
    });
    expect(result.items[0]).toMatchObject({ zones: ["Asia"], destination: "Japón" });
    expect(turkey.departures.map((row) => [row.date, row.promotion?.label ?? null])).toEqual([
      ["2027-03-12", null], ["2027-04-20", "FLASH SALE"],
    ]);
    expect(result.items.every((item) => !("id" in item))).toBe(true);
    expect(JSON.stringify(result)).not.toContain('"state"');
  });

  test("021 R9: searches free destination text and uses only configured zones", async () => {
    await conn().update(programs).set({ destination: "Mediterráneo" }).where(eq(programs.mtpeCode, 110038));
    const result = await listPublishedCatalog({ q: "mediterraneo", destino: "Asia", categoria: "Aventura" });
    expect(codes(result)).toEqual([110038, 10038]);
    expect(result.items[0]).toMatchObject({ destination: "Mediterráneo", zones: ["Asia"] });
    expect(result.facets).not.toHaveProperty("destinations");

    const [japan] = await conn().select({ id: programs.id }).from(programs).where(eq(programs.mtpeCode, 110038));
    await conn().delete(programZones).where(eq(programZones.programId, japan.id));
    const withoutZone = await listPublishedCatalog({ q: "japon" });
    expect(withoutZone.items).toMatchObject([{ code: 110038, destination: "Mediterráneo", zones: [] }]);
    expect(codes(await listPublishedCatalog({ q: "aventura" }))).toEqual([]);
  });

  test("loads safe social links for catalog cards in one query", async () => {
    const [turkey, caribbean, draft, unavailable, japan] = await conn().select({ id: programs.id }).from(programs)
      .where(sql`${programs.mtpeCode} in (10038, 20001, 30001, 30003, 110038)`).orderBy(programs.mtpeCode);
    await conn().insert(programDownloads).values([
      { programId: turkey.id, kind: "social", mode: "link", externalUrl: "https://portal.example/turkey" },
      { programId: japan.id, kind: "social", mode: "link", externalUrl: "https://portal.example/japan" },
      { programId: caribbean.id, kind: "social", mode: "link", externalUrl: "https://user@portal.example/caribbean" },
      { programId: caribbean.id, kind: "pdf", mode: "link", externalUrl: "https://portal.example/document.pdf" },
      { programId: draft.id, kind: "social", mode: "link", externalUrl: "https://portal.example/draft" },
      { programId: unavailable.id, kind: "social", mode: "link", externalUrl: "https://portal.example/unavailable" },
    ]);
    const queries = vi.spyOn(conn().$client, "query");
    const result = await listPublishedCatalog({});
    const statements = JSON.stringify(queries.mock.calls);
    queries.mockRestore();

    expect(result).toHaveProperty("cardContentPortalUrls", {
      10038: "https://portal.example/turkey", 110038: "https://portal.example/japan",
    });
    expect(statements.match(/from \\"program_downloads\\"/g)).toHaveLength(1);
  });

  test("R18 and 007 R3: the loader selects the public origin and only the audit dates needed for lastmod", async () => {
    const queries = vi.spyOn(conn().$client, "query");
    await loadPublishedCatalogSnapshot();
    const statements = JSON.stringify(queries.mock.calls);
    queries.mockRestore();
    expect(statements).toContain("mtpe_code");
    expect(statements).toContain("origin");
    expect(statements.match(/updated_at/g)).toHaveLength(2);
    expect(statements).not.toMatch(/created_|updated_by|quota_reviewed_at|version|destination_id|category_id|"flight_label"|destinations|categories/);
  });

  test("007 R3: lastmod follows saved program edits and available departures", async () => {
    const updatedAt = (day: number) => new Date(Date.UTC(2027, 2, day));
    const [row] = await conn().select({ id: programs.id }).from(programs).where(eq(programs.mtpeCode, 10038));
    await conn().update(programs).set({ updatedAt: updatedAt(1) }).where(eq(programs.id, row.id));
    await conn().update(departures).set({ updatedAt: updatedAt(2) }).where(eq(departures.programId, row.id));
    const sale = { programId: row.id, priceDouble: "1000", date: "2027-08-01", quotaVisible: true };
    await conn().insert(departures).values([
      { ...sale, quota: 4, quotaVisible: false, state: "publicado", updatedAt: updatedAt(3) },
      { ...sale, quota: 0, state: "publicado", updatedAt: updatedAt(5) },
      { ...sale, quota: 4, state: "borrador", updatedAt: updatedAt(6) },
      { ...sale, date: "2027-03-09", quota: 4, state: "publicado", updatedAt: updatedAt(7) },
    ]);
    const entry = async () => (await loadPublishedCatalogSnapshot()).find(({ program }) => program.code === 10038);
    expect((await entry())?.lastModified).toEqual(updatedAt(3));
    await conn().update(programs).set({ title: "Estambul y Atenas", updatedAt: updatedAt(4) }).where(eq(programs.id, row.id));
    expect(await entry()).toMatchObject({ program: { title: "Estambul y Atenas" }, lastModified: updatedAt(4) });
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
      zones: [{ name: "Asia", count: 1 }, { name: "Caribe", count: 1 }, { name: "Medio Oriente", count: 1 }, { name: "Mediterráneo", count: 1 }],
      tiers: ["estandar", "confort"],
      airlines: ["Turkish Airlines"],
      promotions: [
        { id: null, value: "nuevo", label: "Nuevo producto", style: "nuevo", design: null },
        { id: flashId, value: "FLASH SALE", label: "FLASH SALE", style: "flash_sale", design: "san_valentin" },
      ],
      months: ["2027-03", "2027-04", "2027-05"],
      cruiseLines: ["MSC"],
      price: { min: 1200, max: 3000 },
    });
  });

  test("024 R13: a selected promotion id keeps matching after its label changes", async () => {
    await conn().update(promotions).set({ label: "Escapadas" }).where(eq(promotions.id, flashId));
    const result = await listPublishedCatalog({ promocion: flashId });
    expect(codes(result)).toEqual([10038]);
    expect(result.facets.promotions).toContainEqual({ id: flashId, value: "Escapadas", label: "Escapadas",
      style: "flash_sale", design: "san_valentin" });
  });

  const search = async (raw: RawCatalogParams) => codes(await listPublishedCatalog(raw));
  test.each([
    ["a city only in the itinerary", "capadocia", []],
    ["a city only on a hotel", "bursa", []],
    ["a hotel without accents", "LUMIERE", []],
    ["a city prefix", "Estam", [10038]],
    ["a note", "vigencia", []],
    ["an optional tour", "goreme", []],
    ["an included item", "internacionales", []],
    ["an airline name", "turkish airlines", [10038]],
    ["an airline IATA code", "TK", [10038]],
    ["a cruise line", "MSC", []],
    ["a zone", "mediterraneo", [10038]],
    ["a destination", "mar oriental", [20001]],
    ["a country", "bahamas", [20001]],
    ["the code with prefix, not a code containing it", "mtpe-10038", [10038]],
    ["the code alone", "10038", [10038]],
    ["a numeric prefix of a code", "1003", []],
    ["the longer code", "MTPE-110038", [110038]],
    ["two terms in different fields", "estambul turkish", [10038]],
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
    [{ mes: "2027-04" }, [110038, 10038]],
    [{ mes: "2027-06" }, []],
    [{ promocion: "activas" }, [10038]],
    [{ promocion: "VERANO" }, []],
    [{ crucero: "1" }, [20001]],
    [{ promocion: "nuevo" }, [110038]],
    [{ naviera: "MSC" }, [20001]],
    [{ aerolinea: "Turkish Airlines" }, [10038]],
    [{ categoria: "confort" }, [10038]],
    [{ zona: "Mediterráneo" }, [10038]],
    [{ pais: ["Japón", "Bahamas"] }, [110038, 20001]],
    [{ q: "estambul", pais: "Turquía", mes: "2027-04", promocion: "FLASH SALE" }, [10038]],
    [{ q: "estambul", pais: "Turquía", mes: "2027-04", promocion: "FLASH SALE", crucero: "1" }, []],
  ])("R11: filters %j", async (raw, expected) => {
    expect(await search(raw)).toEqual(expected);
  });

  test("R12: sorts by price and duration", async () => {
    expect(await search({ orden: "precio_asc" })).toEqual([20001, 10038, 110038]);
    expect(await search({ orden: "precio_desc" })).toEqual([110038, 10038, 20001]);
    expect(await search({ orden: "duracion_asc" })).toEqual([20001, 10038, 110038]);
    expect(await search({ orden: "proxima" })).toEqual([10038, 110038, 20001]);
  });
});

const PROGRAMS = 300;
const DEPARTURES = 20;
const LIMIT_MS = 500;
const QUERIES = [
  {}, { q: "estambul" }, { q: "circuito estam" }, { q: "mtpe-50150" }, { pais: "País 7", mes: "2027-06" },
  { zona: "Zona 2", orden: "precio_asc", pagina: "5" }, { promocion: "activas", crucero: "1" }, { q: "ausente" },
  { pais: ["País 1", "País 2", "País 3"], categoria: "confort", aerolinea: "Aerolínea 1", mes: "2027-05" },
  { promocion: ["nuevo", "FLASH SALE"], naviera: "Naviera 2", zona: ["Zona 1", "Zona 3"] },
  { mes: "2027-06", desde: "2027-06-12", hasta: "2027-06-12" },
];

describe("volume of 300 programs × 20 departures (R16, RNF-03, RNF-08)", () => {
  const synthetic = (index: number) => program(50_000 + index, {
    title: `Circuito ${index} por Estambul y Capadocia`, days: 5 + (index % 15), zones: [`Zona ${index % 8}`],
    countries: [`País ${index % 20}`, `País ${(index + 3) % 20}`], cities: Array.from({ length: 8 }, (_, n) => `Ciudad ${n}`),
    fromPrice: 1000 + index, tier: index % 2 === 0 ? "confort" : null,
    airlines: [`Aerolínea ${index % 5}`], cruiseLine: index % 10 === 0 ? `Naviera ${index % 3}` : null,
    newBadge: index % 7 === 0 ? { label: "NUEVO", endsOn: null } : null,
    departures: Array.from({ length: DEPARTURES }, (_, n) => departure(`2027-${String(4 + (n % 9)).padStart(2, "0")}-${10 + (n % 18)}`,
      { priceDouble: 1000 + index + n, priority: index % 9 === 0 ? 1 + (index % 4) : null,
        promotion: n === 0 && index % 4 === 0 ? { id: flashId, label: "FLASH SALE", color: "#FF0000", style: "estandar", design: "generica" } : null })),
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
    const started = performance.now();
    const result = filterCatalogSnapshot(snapshot, parseCatalogParams({
      q: "estambul", orden: "precio_desc", pagina: "2", mes: "2027-06", desde: "2027-06-12", hasta: "2027-06-12",
    }));
    expect(performance.now() - started).toBeLessThan(LIMIT_MS);
    expect(queries).toHaveBeenCalledTimes(16); // programs, settings, 12 child-table queries, card images and content portal links
    queries.mockRestore();
    expect(result).toMatchObject({ total: PROGRAMS, catalogTotal: PROGRAMS, page: 2, totalPages: 25 });
    expect(result.items[0].departures).toHaveLength(DEPARTURES);
    // Integer keys enumerate in ascending order, so compare as sets.
    expect(new Set(Object.keys(result.cardImages ?? {}).map(Number))).toEqual(new Set(result.items.map((item) => item.code)));
  }, 60_000);
});
