import { asc, eq, sql } from "drizzle-orm";
import type { ProgramCardImage } from "../../components/programs/program-card";
import { getDb } from "../../db/client";
import {
  airlines, categories, countries, cruiseLines, departures, destinations, itineraryDays, programAirlines, programCardPromotions, programZones,
  mediaAssets, optionalTours, programCountries, programHotels, programListItems, programMedia, programOptionalTours, programRates, programRelated, programs, promotions, settings, supplements, zones,
} from "../../db/schema";
import { getProgramCardImages } from "../media/program-media";
import { publicMediaUrl } from "../media/storage";
import { listProgramTours } from "./blocks";
import { type Completeness, completeness } from "./completeness";
import { isId } from "./programs";
import { parseMtpe } from "./mtpe";
import type { AirlineDisplay, CountryDisplay } from "./public-catalog-params";
import { type ContentState, fromPrice, isDepartureAvailable } from "./rules";
import { hoursSince } from "./time";

// Server-only. Spec 009 §6 `editor.ts`: reads for the program list, search and editor.
// `completeness` lives in completeness.ts so Client Components can import it without the database (R9).
// ~70 programs (not confirmed): search folds case and accents in JS because `unaccent` is not installed (§6).

/** Current instant, read through time.ts (the only module that reads the clock, spec 002 §6). */
const now = () => new Date(Math.round(hoursSince(new Date(0)) * 3_600_000));
const clock = async () => {
  const [config] = await getDb().select({ timezone: settings.timezone, defaultConditions: settings.defaultConditions }).from(settings);
  return { ...config, now: now() };
};

/** R9: the program with every child row (ordered as the web shows them), its taxonomies and related programs, or null. */
export async function getProgramForEditor(id: string) {
  if (!isId(id)) return null;
  const db = getDb();
  const [found] = await db.select({ program: programs, destination: destinations.name, category: categories.name, cruiseLine: cruiseLines.name })
    .from(programs).leftJoin(destinations, eq(programs.destinationId, destinations.id))
    .leftJoin(categories, eq(programs.categoryId, categories.id))
    .leftJoin(cruiseLines, eq(programs.cruiseLineId, cruiseLines.id))
    .where(eq(programs.id, id));
  if (!found) return null;
  const linked = (table: typeof countries | typeof airlines, bridge: typeof programCountries) =>
    db.select({ id: table.id, name: table.name }).from(bridge).innerJoin(table, eq(bridge.targetId, table.id))
      .where(eq(bridge.programId, id)).orderBy(asc(table.name));
  const priced = (table: typeof programRates) => db.select().from(table).where(eq(table.programId, id)).orderBy(asc(table.position));
  const [countryRows, zoneRows, airlineRows, departureRows, rates, supplementRows, itinerary, listItems, hotels, tours, related, cardPromotions, config] =
    await Promise.all([
      linked(countries, programCountries),
      db.select({ id: zones.id, name: zones.name }).from(programZones).innerJoin(zones, eq(programZones.zoneId, zones.id))
        .where(eq(programZones.programId, id)).orderBy(programZones.position, zones.id),
      linked(airlines, programAirlines),
      db.select({ departure: departures, promotion: promotions }).from(departures)
        .leftJoin(promotions, eq(departures.promotionId, promotions.id))
        .where(eq(departures.programId, id)).orderBy(asc(departures.date)),
      priced(programRates),
      priced(supplements),
      db.select().from(itineraryDays).where(eq(itineraryDays.programId, id)).orderBy(asc(itineraryDays.day)),
      db.select().from(programListItems).where(eq(programListItems.programId, id)).orderBy(asc(programListItems.position)),
      db.select().from(programHotels).where(eq(programHotels.programId, id)).orderBy(asc(programHotels.position)),
      listProgramTours(id),
      db.select({ id: programs.id, mtpeCode: programs.mtpeCode, title: programs.title, position: programRelated.position })
        .from(programRelated).innerJoin(programs, eq(programRelated.relatedId, programs.id))
        .where(eq(programRelated.programId, id)).orderBy(asc(programRelated.position)),
      db.select({ id: promotions.id, name: promotions.name, label: promotions.label }).from(programCardPromotions)
        .innerJoin(promotions, eq(programCardPromotions.promotionId, promotions.id))
        .where(eq(programCardPromotions.programId, id)).orderBy(programCardPromotions.position, promotions.id),
      clock(),
    ]);
  return {
    program: found.program, zone: zoneRows[0]?.name ?? null, zones: zoneRows, cruiseLine: found.cruiseLine,
    destination: found.destination, category: found.category, defaultConditions: config.defaultConditions, cardPromotions,
    countries: countryRows, airlines: airlineRows,
    departures: departureRows.map(({ departure, promotion }) => ({ ...departure, promotion })),
    rates, supplements: supplementRows, itinerary, listItems, hotels, optionalTours: tours.filter((tour) => !tour.shared), sharedTours: tours.filter((tour) => tour.shared), related,
  };
}

export type ProgramListItem = {
  id: string;
  mtpeCode: number;
  title: string;
  state: ContentState;
  zone: string | null;
  cities: string[];
  days: number;
  nights: number;
  countries: CountryDisplay[];
  airlines?: AirlineDisplay[];
  cardImage: ProgramCardImage | null;
  cardPromotions: { id: string; label: string; color: string }[];
  completeness: Completeness;
  /** Published departures available today (rules.ts), as the web lists them. */
  activeDepartures: number;
  /** Lowest double price of those departures (`fromPrice`); null = «Sin precio». */
  minPrice: number | null;
};

/** R9, R14: every program with its completeness, active departures and lowest price, by MTPE code. No server pagination. */
export async function listPrograms(): Promise<ProgramListItem[]> {
  const db = getDb();
  const perProgram = (table: typeof programHotels | typeof programRates | typeof optionalTours | typeof programOptionalTours) =>
    db.selectDistinct({ programId: table.programId }).from(table);
  const [{ rows, images }, departureRows, countryRows, airlineRows, listRows, itineraryRows, hotelRows, rateRows, supplementRows, optionalRows,
    sharedRows, zoneRows, promotionRows, mediaRows, at] = await Promise.all([
    db.select().from(programs).orderBy(asc(programs.mtpeCode)).then(async (rows) => ({
      rows, images: await getProgramCardImages(rows.map(({ id }) => id)),
    })),
    db.select({ programId: departures.programId, date: departures.date, state: departures.state, quota: departures.quota,
      retirementLeadDays: departures.retirementLeadDays, priceDouble: departures.priceDouble }).from(departures),
    db.select({ programId: programCountries.programId, name: countries.name, iso2: countries.iso2 }).from(programCountries)
      .innerJoin(countries, eq(programCountries.targetId, countries.id)).orderBy(countries.name, countries.id),
    db.select({ programId: programAirlines.programId, name: airlines.name, iata: airlines.iata,
      logoKey: airlines.logoKey, logoBg: airlines.logoBg }).from(programAirlines)
      .innerJoin(airlines, eq(programAirlines.targetId, airlines.id)).orderBy(airlines.name, airlines.id),
    db.select({ programId: programListItems.programId, kind: programListItems.kind }).from(programListItems),
    db.select({ programId: itineraryDays.programId }).from(itineraryDays),
    perProgram(programHotels),
    perProgram(programRates),
    perProgram(supplements),
    perProgram(optionalTours),
    perProgram(programOptionalTours),
    db.select({ programId: programZones.programId, name: zones.name }).from(programZones)
      .innerJoin(zones, eq(programZones.zoneId, zones.id)).orderBy(programZones.position, zones.id),
    db.select({ programId: programCardPromotions.programId, id: promotions.id, label: promotions.label, color: promotions.color })
      .from(programCardPromotions).innerJoin(promotions, eq(programCardPromotions.promotionId, promotions.id))
      .orderBy(programCardPromotions.position, promotions.id),
    db.select({
      programId: programMedia.programId,
      hero: sql<boolean>`count(*) filter (where ${programMedia.slot} = 'hero') > 0`,
      gallery: sql<number>`count(*) filter (where ${programMedia.slot} = 'gallery')`.mapWith(Number),
      passengers: sql<number>`count(*) filter (where ${programMedia.slot} = 'passenger')`.mapWith(Number),
    }).from(programMedia).innerJoin(mediaAssets, eq(programMedia.mediaAssetId, mediaAssets.id))
      .where(eq(mediaAssets.kind, "image")).groupBy(programMedia.programId),
    clock(),
  ]);
  const mediaByProgram = new Map(mediaRows.map((media) => [media.programId, media]));
  return rows.map((program) => {
    const owns = (row: { programId: string }) => row.programId === program.id;
    const ownZones = zoneRows.filter(owns);
    const own = departureRows.filter(owns);
    const programCountries = countryRows.filter(owns).map(({ name, iso2 }) => ({ name, iso2 }));
    const available = own.filter((departure) => isDepartureAvailable(departure, at));
    return {
      id: program.id, mtpeCode: program.mtpeCode, title: program.title, state: program.state, zone: ownZones[0]?.name ?? null, cities: program.cities,
      days: program.days, nights: program.nights, countries: programCountries, cardImage: images.get(program.id) ?? null,
      airlines: airlineRows.filter(owns).map(({ name, iata, logoKey, logoBg }) => ({
        name, iata, logoUrl: logoKey ? publicMediaUrl(logoKey) : null, logoBg,
      })),
      cardPromotions: promotionRows.filter(owns).map(({ id, label, color }) => ({ id, label, color })),
      completeness: completeness({
        program, departures: own, media: mediaByProgram.get(program.id),
        countries: programCountries, listItems: listRows.filter(owns), itinerary: itineraryRows.filter(owns),
        hotels: hotelRows.filter(owns), rates: rateRows.filter(owns), supplements: supplementRows.filter(owns),
        optionalTours: optionalRows.filter(owns), sharedTours: sharedRows.filter(owns),
      }),
      activeDepartures: available.length,
      minPrice: fromPrice(available, at),
    };
  });
}

/** Lower case without accents: `unaccent` is not installed, so search folds in JS (§6). */
const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export type ProgramSearchResult = {
  id: string; mtpeCode: number; title: string; zone: string | null; cities: string[];
};

/**
 * R14: programs whose title, zone or a city contains `q` (ignoring case and accents), plus the program whose MTPE code
 * is exactly `q`, by MTPE code. `MTPE-10038` searches as `10038`, so both forms give the same result. Blank → [].
 */
export async function searchPrograms(q: string): Promise<ProgramSearchResult[]> {
  const code = parseMtpe(q);
  const query = code === null ? fold(q.trim()) : String(code);
  if (!query) return [];
  const db = getDb();
  const [rows, links] = await Promise.all([
    db.select({ id: programs.id, mtpeCode: programs.mtpeCode, title: programs.title, cities: programs.cities })
      .from(programs).orderBy(asc(programs.mtpeCode)),
    db.select({ programId: programZones.programId, name: zones.name }).from(programZones)
      .innerJoin(zones, eq(programZones.zoneId, zones.id)).orderBy(programZones.position, zones.id),
  ]);
  return rows.flatMap((row) => {
    const ownZones = links.filter((link) => link.programId === row.id).map((link) => link.name);
    const match = row.mtpeCode === code || [row.title, ...ownZones, ...row.cities].some((text) => fold(text).includes(query));
    return match ? [{ ...row, zone: ownZones[0] ?? null }] : [];
  });
}
