import { asc, count, eq, ne } from "drizzle-orm";
import { getDb } from "../../db/client";
import {
  airlines, categories, countries, cruiseLines, departures, itineraryDays, optionalTours, programAirlines, programCategories,
  programCountries, programHotels, programListItems, programRates, programRelated, programs, promotions, settings, supplements, zones,
} from "../../db/schema";
import { type Completeness, completeness } from "./completeness";
import { type ProgramJson, type ProgramRows, serializeProgram } from "./export";
import { isId } from "./programs";
import { parseMtpe } from "./mtpe";
import { type ContentState, fromPrice, isDepartureAvailable } from "./rules";
import { hoursSince } from "./time";

// Server-only. Spec 009 §6 `editor.ts`: reads for the program list, search, editor and preview.
// `completeness` lives in completeness.ts so Client Components can import it without the database (R9).
// ~70 programs (not confirmed): search folds case and accents in JS because `unaccent` is not installed (§6).

/** Current instant, read through time.ts (the only module that reads the clock, spec 002 §6). */
const now = () => new Date(Math.round(hoursSince(new Date(0)) * 3_600_000));
const clock = async () => {
  const [config] = await getDb().select({ timezone: settings.timezone }).from(settings);
  return { timezone: config.timezone, now: now() };
};

/** R9: the program with every child row (ordered as the web shows them), its taxonomies and related programs, or null. */
export async function getProgramForEditor(id: string) {
  if (!isId(id)) return null;
  const db = getDb();
  const [found] = await db.select({ program: programs, zone: zones.name, cruiseLine: cruiseLines.name }).from(programs)
    .leftJoin(zones, eq(programs.zoneId, zones.id))
    .leftJoin(cruiseLines, eq(programs.cruiseLineId, cruiseLines.id))
    .where(eq(programs.id, id));
  if (!found) return null;
  const linked = (table: typeof countries | typeof categories | typeof airlines, bridge: typeof programCountries) =>
    db.select({ id: table.id, name: table.name }).from(bridge).innerJoin(table, eq(bridge.targetId, table.id))
      .where(eq(bridge.programId, id)).orderBy(asc(table.name));
  const priced = (table: typeof programRates) => db.select().from(table).where(eq(table.programId, id)).orderBy(asc(table.position));
  const [countryRows, categoryRows, airlineRows, departureRows, rates, supplementRows, itinerary, listItems, hotels, tours, related] =
    await Promise.all([
      linked(countries, programCountries),
      linked(categories, programCategories),
      linked(airlines, programAirlines),
      db.select({ departure: departures, promotion: promotions }).from(departures)
        .leftJoin(promotions, eq(departures.promotionId, promotions.id))
        .where(eq(departures.programId, id)).orderBy(asc(departures.date)),
      priced(programRates),
      priced(supplements),
      db.select().from(itineraryDays).where(eq(itineraryDays.programId, id)).orderBy(asc(itineraryDays.day)),
      db.select().from(programListItems).where(eq(programListItems.programId, id)).orderBy(asc(programListItems.position)),
      db.select().from(programHotels).where(eq(programHotels.programId, id)).orderBy(asc(programHotels.position)),
      db.select().from(optionalTours).where(eq(optionalTours.programId, id)).orderBy(asc(optionalTours.position)),
      db.select({ id: programs.id, mtpeCode: programs.mtpeCode, title: programs.title, position: programRelated.position })
        .from(programRelated).innerJoin(programs, eq(programRelated.relatedId, programs.id))
        .where(eq(programRelated.programId, id)).orderBy(asc(programRelated.position)),
    ]);
  return {
    program: found.program, zone: found.zone, cruiseLine: found.cruiseLine,
    countries: countryRows, categories: categoryRows, airlines: airlineRows,
    departures: departureRows.map(({ departure, promotion }) => ({ ...departure, promotion })),
    rates, supplements: supplementRows, itinerary, listItems, hotels, optionalTours: tours, related,
  };
}

/**
 * R11 (RF-32): the program as the web would show it, in any state. Draft departures count as published and retired
 * ones are left out; availability (retirement date, sold out) still applies. null when the program does not exist.
 */
export async function previewProgram(id: string): Promise<ProgramJson | null> {
  const [loaded, at] = await Promise.all([getProgramForEditor(id), clock()]);
  if (!loaded) return null;
  const name = (row: { name: string }) => row.name;
  const rows: ProgramRows = {
    ...loaded,
    countries: loaded.countries.map(name),
    categories: loaded.categories.map(name),
    airlines: loaded.airlines.map(name),
    departures: loaded.departures
      .filter((departure) => departure.state !== "retirado")
      .map((departure) => ({ ...departure, state: "publicado" as const })),
  };
  return serializeProgram(rows, at);
}

export type ProgramListItem = {
  id: string;
  mtpeCode: number;
  title: string;
  state: ContentState;
  zone: string | null;
  cities: string[];
  completeness: Completeness;
  /** Published departures available today (rules.ts), as the web lists them. */
  activeDepartures: number;
  /** Lowest double price of those departures (`fromPrice`); null = «Sin precio». */
  minPrice: number | null;
};

/** R9, R14: every program with its completeness, active departures and lowest price, by MTPE code. No server pagination. */
export async function listPrograms(): Promise<ProgramListItem[]> {
  const db = getDb();
  const perProgram = (table: typeof programCountries | typeof itineraryDays | typeof programRates) =>
    db.select({ programId: table.programId, total: count() }).from(table).groupBy(table.programId);
  const [rows, departureRows, countryCounts, includeCounts, itineraryCounts, rateCounts, at] = await Promise.all([
    db.select({ program: programs, zone: zones.name }).from(programs).leftJoin(zones, eq(programs.zoneId, zones.id))
      .orderBy(asc(programs.mtpeCode)),
    db.select({ programId: departures.programId, date: departures.date, state: departures.state, quota: departures.quota,
      priceDouble: departures.priceDouble }).from(departures).where(ne(departures.state, "retirado")),
    perProgram(programCountries),
    db.select({ programId: programListItems.programId, total: count() }).from(programListItems)
      .where(eq(programListItems.kind, "incluye")).groupBy(programListItems.programId),
    perProgram(itineraryDays),
    perProgram(programRates),
    clock(),
  ]);
  const totals = (counts: { programId: string; total: number }[]) => new Map(counts.map((row) => [row.programId, row.total]));
  const [byCountry, byInclude, byItinerary, byRate] = [countryCounts, includeCounts, itineraryCounts, rateCounts].map(totals);
  // completeness only reads lengths and kinds: placeholders stand in for the counted rows.
  const placeholders = <T>(total: number | undefined, row: T) => Array<T>(total ?? 0).fill(row);
  return rows.map(({ program, zone }) => {
    const own = departureRows.filter((departure) => departure.programId === program.id);
    const available = own.filter((departure) => isDepartureAvailable(departure, program, at));
    return {
      id: program.id, mtpeCode: program.mtpeCode, title: program.title, state: program.state, zone, cities: program.cities,
      completeness: completeness({
        program, departures: own,
        countries: placeholders(byCountry.get(program.id), null),
        listItems: placeholders(byInclude.get(program.id), { kind: "incluye" as const }),
        itinerary: placeholders(byItinerary.get(program.id), null),
        rates: placeholders(byRate.get(program.id), null),
      }),
      activeDepartures: available.length,
      minPrice: fromPrice(available, program, at),
    };
  });
}

/** Lower case without accents: `unaccent` is not installed, so search folds in JS (§6). */
const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export type ProgramSearchResult = {
  id: string; mtpeCode: number; title: string; zone: string | null; cities: string[]; retirementLeadDays: number;
};

/**
 * R14: programs whose title, zone or a city contains `q` (ignoring case and accents), plus the program whose MTPE code
 * is exactly `q`, by MTPE code. `MTPE-10038` searches as `10038`, so both forms give the same result. Blank → [].
 */
export async function searchPrograms(q: string): Promise<ProgramSearchResult[]> {
  const code = parseMtpe(q);
  const query = code === null ? fold(q.trim()) : String(code);
  if (!query) return [];
  const rows = await getDb().select({ id: programs.id, mtpeCode: programs.mtpeCode, title: programs.title, zone: zones.name,
    cities: programs.cities, retirementLeadDays: programs.retirementLeadDays }).from(programs)
    .leftJoin(zones, eq(programs.zoneId, zones.id)).orderBy(asc(programs.mtpeCode));
  return rows.filter((row) =>
    row.mtpeCode === code ||
    [row.title, row.zone ?? "", ...row.cities].some((text) => fold(text).includes(query)));
}
