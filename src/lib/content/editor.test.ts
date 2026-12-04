import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import { getDb } from "../../db/client";
import {
  countries, departures, itineraryDays, programCountries, programListItems, programRates, programs, settings, zones,
} from "../../db/schema";
import { completeness, type CompletenessInput } from "./completeness";
import { getProgramForEditor, listPrograms, previewProgram, searchPrograms } from "./editor";

const base = process.env.TEST_DATABASE_URL;
if (!base) throw new Error("TEST_DATABASE_URL is required for database tests");
const testDb = `megatravel_test_editor_${process.pid}`;
const root = drizzle({ connection: base });
const conn = () => getDb();
const NOW = new Date("2027-01-10T15:00:00Z");

// A program with every block that can be ready; each R9 case breaks one block.
const full = (): CompletenessInput => ({
  program: { title: "Perú Mágico", days: 8, nights: 7, zoneId: "z", cities: ["Cusco"], notesConditions: "No reembolsable." },
  countries: [{ id: "pe" }],
  departures: [{ state: "borrador" }],
  listItems: [{ kind: "incluye" }],
  itinerary: [{ day: 1 }],
  rates: [{ label: "Niño" }],
});

describe("completeness (R9)", () => {
  test("a complete program has 7/9: blocks 3 and 8 are never ready (P3)", () => {
    expect(completeness(full())).toEqual({ blocks: [true, true, false, true, true, true, true, false, true], ready: 7 });
  });

  const broken: [number, (input: CompletenessInput) => void][] = [
    [1, (input) => { input.program.cities = []; }],
    [1, (input) => { input.program.title = "  "; }],
    [1, (input) => { input.program.zoneId = null; }],
    [1, (input) => { input.countries = []; }],
    [2, (input) => { input.departures = [{ state: "retirado" }]; }],
    [4, (input) => { input.listItems = [{ kind: "no_incluye" }]; }],
    [5, (input) => { input.itinerary = []; }],
    [6, (input) => { input.rates = []; }],
    [9, (input) => { input.program.notesConditions = " "; }],
  ];
  test.each(broken)("block %i is not ready when its data is missing", (block, breakIt) => {
    const input = full();
    breakIt(input);
    const result = completeness(input);
    expect(result.blocks[block - 1]).toBe(false);
    expect(result.ready).toBe(6);
  });

  test("block 7 is ready without optional tours; blocks 3 and 8 stay off for an empty program", () => {
    const empty = completeness({
      program: { title: "", days: 0, nights: 0, zoneId: null, cities: [], notesConditions: "" },
      countries: [], departures: [], listItems: [], itinerary: [], rates: [],
    });
    expect(empty).toEqual({ blocks: [false, false, false, false, false, false, true, false, false], ready: 1 });
  });
});

// Own database: other test files truncate the catalog tables in the shared one.
beforeAll(async () => {
  await root.execute(sql.raw(`drop database if exists "${testDb}"`));
  await root.execute(sql.raw(`create database "${testDb}"`));
  vi.stubEnv("DATABASE_URL", new URL(`/${testDb}`, base).href);
  await migrate(getDb(), { migrationsFolder: "./drizzle" });
});

afterEach(() => vi.useRealTimers());
// Close the pool before dropping: no database is left behind per run.
afterAll(async () => {
  await conn().$client.end();
  await root.execute(sql.raw(`drop database if exists "${testDb}" with (force)`));
  await root.$client.end();
  vi.unstubAllEnvs();
});

let peru = "";
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: NOW });
  await conn().execute(sql`truncate ${programs}, ${zones}, ${countries} cascade`);
  await conn().update(settings).set({ timezone: "America/Lima" });
  const [sudamerica, europe] = await conn().insert(zones).values([{ name: "Sudamérica" }, { name: "Europa" }]).returning();
  const [pe] = await conn().insert(countries).values({ name: "Perú" }).returning();
  [{ id: peru }] = await conn().insert(programs).values([
    { mtpeCode: 10038, title: "Perú Mágico", days: 8, nights: 7, zoneId: sudamerica.id, cities: ["Cusco", "Lima"],
      notesConditions: "No reembolsable.", retirementLeadDays: 4 },
    { mtpeCode: 20001, state: "publicado", title: "Europa Clásica", days: 15, nights: 14, zoneId: europe.id, cities: ["París"],
      retirementLeadDays: 6 },
    // Traps for the code search: a title holding the code and a code that contains it.
    { mtpeCode: 20002, title: "Viaje 10038", days: 3, nights: 2, zoneId: europe.id, cities: ["Roma"] },
    { mtpeCode: 110038, title: "Asia Express", days: 9, nights: 8, zoneId: europe.id, cities: ["Tokio"] },
  ]).returning({ id: programs.id });
  await conn().insert(programCountries).values({ programId: peru, targetId: pe.id });
  await conn().insert(programListItems).values({ programId: peru, kind: "incluye", body: "Vuelos", position: 0 });
  await conn().insert(itineraryDays).values({ programId: peru, day: 1, title: "Lima", body: "Llegada." });
  await conn().insert(programRates).values({ programId: peru, label: "Niño", amount: "900", position: 0 });
  const departure = { quota: 10, quotaVisible: true } as const;
  await conn().insert(departures).values([
    { ...departure, programId: peru, date: "2027-03-01", priceDouble: "2500", state: "borrador" },
    { ...departure, programId: peru, date: "2027-04-01", priceDouble: "2300", state: "publicado" },
    { ...departure, programId: peru, date: "2027-05-01", priceDouble: "1000", state: "retirado" },
  ]);
});

describe("previewProgram (R11)", () => {
  test("a draft program shows its draft departures as the web would, without the retired ones", async () => {
    const preview = await previewProgram(peru);
    expect(preview).toMatchObject({ code: 10038, title: "Perú Mágico", zone: "Sudamérica", countries: ["Perú"], fromPrice: 2300 });
    expect(preview?.departures.map((row) => [row.date, row.priceDouble])).toEqual([["2027-03-01", 2500], ["2027-04-01", 2300]]);
    expect(preview?.includes).toEqual(["Vuelos"]);
  });

  test("an unknown or malformed id gives null", async () => {
    expect(await previewProgram("00000000-0000-4000-8000-000000000000")).toBeNull();
    expect(await previewProgram("10038")).toBeNull();
  });
});

describe("getProgramForEditor", () => {
  test("loads every departure, including drafts and retired ones, with taxonomy ids", async () => {
    const program = await getProgramForEditor(peru);
    expect(program?.departures.map((row) => row.state)).toEqual(["borrador", "publicado", "retirado"]);
    expect(program?.countries).toEqual([{ id: expect.any(String), name: "Perú" }]);
    expect(program && completeness(program).ready).toBe(7);
  });
});

describe("listPrograms (R9)", () => {
  test("gives completeness, active departures and lowest price per program", async () => {
    const list = await listPrograms();
    expect(list.map(({ mtpeCode, completeness: { ready }, activeDepartures, minPrice }) =>
      ({ mtpeCode, ready, activeDepartures, minPrice }))).toEqual([
      { mtpeCode: 10038, ready: 7, activeDepartures: 1, minPrice: 2300 },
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

  test("gives the stored lead days, also for a program without departures (T15)", async () => {
    const lead = async (q: string) => (await searchPrograms(q)).map((row) => [row.mtpeCode, row.retirementLeadDays]);
    expect(await lead("MTPE-10038")).toEqual([[10038, 4], [20002, 0]]);
    expect(await lead("20001")).toEqual([[20001, 6]]);
  });
});
