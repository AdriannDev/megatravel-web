import { sql } from "drizzle-orm";
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import { getDb } from "../../db/client";
import { registerTestSchema } from "../../db/test-schema";
import {
  airlines, countries, departures, itineraryDays, mediaAssets, programAirlines, programCardPromotions, programCountries, programListItems, programMedia,
  programRates, programZones, programs, promotions, settings, zones,
} from "../../db/schema";
import { completeness } from "./completeness";
import { getProgramForEditor, listPrograms, searchPrograms } from "./editor";

registerTestSchema();
const conn = () => getDb();
const NOW = new Date("2027-01-10T15:00:00Z");

beforeAll(() => { vi.stubEnv("R2_PUBLIC_BASE_URL", "https://media.test"); });
afterEach(() => vi.useRealTimers());
// Close the pool before dropping: no database is left behind per run.

let peru = "";
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: NOW });
  await conn().execute(sql`truncate ${programs}, ${zones}, ${countries}, ${mediaAssets}, ${promotions} cascade`);
  await conn().update(settings).set({ timezone: "America/Lima" });
  const [sudamerica, europe] = await conn().insert(zones).values([{ name: "Sudamérica" }, { name: "Europa" }]).returning();
  const [pe] = await conn().insert(countries).values({ name: "Perú", iso2: "PE" }).returning();
  const rows = await conn().insert(programs).values([
    { mtpeCode: 10038, title: "Perú Mágico", days: 8, nights: 7, cities: ["Cusco", "Lima"],
      useGlobalConditions: false },
    { mtpeCode: 20001, state: "publicado", title: "Europa Clásica", days: 15, nights: 14, cities: ["París"] },
    // Traps for the code search: a title holding the code and a code that contains it.
    { mtpeCode: 20002, title: "Viaje 10038", days: 3, nights: 2, cities: ["Roma"] },
    { mtpeCode: 110038, title: "Asia Express", days: 9, nights: 8, cities: ["Tokio"] },
  ]).returning({ id: programs.id });
  peru = rows[0].id;
  await conn().insert(programZones).values(rows.map(({ id }, i) => ({ programId: id, zoneId: i === 0 ? sudamerica.id : europe.id, position: 1 })).concat({ programId: peru, zoneId: europe.id, position: 2 }));
  await conn().insert(programCountries).values({ programId: peru, targetId: pe.id });
  await conn().insert(programListItems).values([
    { programId: peru, kind: "incluye", body: "Vuelos", position: 0 },
    { programId: peru, kind: "condicion", body: "No reembolsable.", position: 1 },
  ]);
  await conn().insert(itineraryDays).values({ programId: peru, day: 1, title: "Lima", body: "Llegada." });
  await conn().insert(programRates).values({ programId: peru, label: "Niño", amount: "900", position: 0 });
  const departure = { quota: 10, quotaVisible: true } as const;
  await conn().insert(departures).values([
    { ...departure, programId: peru, date: "2027-01-10", priceDouble: "2500", state: "borrador" },
    { ...departure, programId: peru, date: "2027-01-14", retirementLeadDays: 4, priceDouble: "2300", state: "publicado" },
    { ...departure, programId: peru, date: "2027-05-01", priceDouble: "1000", state: "retirado" },
  ]);
});

describe("getProgramForEditor", () => {
  test("loads every departure, including drafts and retired ones, with taxonomy ids", async () => {
    const program = await getProgramForEditor(peru);
    expect(program?.departures.map((row) => row.state)).toEqual(["borrador", "publicado", "retirado"]);
    expect(program?.countries).toEqual([{ id: expect.any(String), name: "Perú" }]);
    expect(program && completeness(program).ready).toBe(3);
  });
});

describe("listPrograms (R9)", () => {
  test("010 B6: counts media by program and gives a partial status to a reel on its own", async () => {
    const [hero, gallery, passenger] = await conn().insert(mediaAssets).values(
      ["hero", "gallery", "passenger"].map((title) => ({
        folder: "programas" as const, kind: "image" as const, source: "r2" as const, title,
        objectKey: `develop/programas/${title}.webp`, mimeType: "image/webp", bytes: 10, width: 8, height: 6, sha256: "a".repeat(64),
      })),
    ).returning({ id: mediaAssets.id });
    await conn().insert(programMedia).values([
      { programId: peru, mediaAssetId: hero.id, slot: "hero", position: 0 },
      { programId: peru, mediaAssetId: gallery.id, slot: "gallery", position: 0 },
      { programId: peru, mediaAssetId: hero.id, slot: "gallery", position: 1 },
      { programId: peru, mediaAssetId: passenger.id, slot: "passenger", position: 0 },
    ]);
    await conn().execute(sql`update ${programs} set reel_url = 'https://example.com/reel' where mtpe_code = 20001`);
    const [withPhotos, withReel, withoutMedia] = await listPrograms();
    expect(withPhotos.completeness.sections).toMatchObject({ "media-resources": "complete", passengers: "partial" });
    expect(withReel.completeness.sections).toMatchObject({ "media-resources": "partial", passengers: "empty" });
    expect(withoutMedia.completeness.sections).toMatchObject({ "media-resources": "empty", passengers: "empty" });
  });

  test("018 B3: program cards get duration, country codes, card media and ordered promotions", async () => {
    const [airline] = await conn().insert(airlines).values({ name: "Aerolínea 021", logoKey: "develop/aerolineas/logo.webp", logoBg: "#f8fafc" }).returning();
    await conn().insert(programAirlines).values({ programId: peru, targetId: airline.id });
    const [image] = await conn().insert(mediaAssets).values({ folder: "programas", kind: "image", source: "r2",
      objectKey: "develop/programas/peru.webp", title: "Perú", alt: "Cusco", mimeType: "image/webp", bytes: 10, width: 800,
      height: 600, sha256: "a".repeat(64) }).returning();
    await conn().insert(programMedia).values({ programId: peru, mediaAssetId: image.id, slot: "card", position: 0 });
    const [early, late] = await conn().insert(promotions).values([
      { name: "Alfa", label: "Alfa", color: "#123456" }, { name: "Verano", label: "Verano", color: "#0055FF" },
    ]).returning();
    await conn().insert(programCardPromotions).values([
      { programId: peru, promotionId: early.id, position: 1 }, { programId: peru, promotionId: late.id, position: 0 },
    ]);
    const [withCard, withoutCard] = await listPrograms();
    expect(withCard).toMatchObject({ days: 8, nights: 7, countries: [{ name: "Perú", iso2: "PE" }],
      airlines: [{ name: "Aerolínea 021", iata: null, logoUrl: "https://media.test/develop/aerolineas/logo.webp", logoBg: "#f8fafc" }],
      cardImage: { url: "https://media.test/develop/programas/peru.webp", alt: "Cusco" },
      cardPromotions: [{ id: late.id, label: "Verano", color: "#0055FF" }, { id: early.id, label: "Alfa", color: "#123456" }] });
    expect(withoutCard).toMatchObject({ cardImage: null, cardPromotions: [], countries: [], airlines: [] });
  });

  test("gives completeness, active departures and lowest price per program", async () => {
    const list = await listPrograms();
    expect(list.map(({ mtpeCode, completeness: { ready }, activeDepartures, minPrice }) =>
      ({ mtpeCode, ready, activeDepartures, minPrice }))).toEqual([
      { mtpeCode: 10038, ready: 3, activeDepartures: 1, minPrice: 2300 },
      { mtpeCode: 20001, ready: 1, activeDepartures: 0, minPrice: null },
      { mtpeCode: 20002, ready: 1, activeDepartures: 0, minPrice: null },
      { mtpeCode: 110038, ready: 1, activeDepartures: 0, minPrice: null },
    ]);
  });
});

describe("searchPrograms (R14)", () => {
  const codes = async (q: string) => (await searchPrograms(q)).map((row) => row.mtpeCode);
  test.each([
    ["code with prefix", "mtpe-10038", [10038, 20002]],
    ["code alone", " 10038 ", [10038, 20002]],
    ["full code only, not a code containing it", "MTPE-110038", [110038]],
    ["title, any case and accents", "PERU MAGICO", [10038]],
    ["zone", "sudamerica", [10038]],
    ["city", "paris", [20001]],
    ["no match", "Oceanía", []],
    ["blank", "  ", []],
  ])("by %s", async (_, q, expected) => {
    expect(await codes(q)).toEqual(expected);
  });

  test("MTPE-10038 and 10038 give the same programs", async () => {
    expect(await searchPrograms("MTPE-10038")).toEqual(await searchPrograms("10038"));
  });

  test("finds a program by a secondary zone", async () => {
    expect(await codes("Europa")).toContain(10038);
  });
});
