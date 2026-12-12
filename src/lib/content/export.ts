import { and, asc, eq } from "drizzle-orm";
import { getDb } from "../../db/client";
import {
  airlines, categories, countries, cruiseLines, departures, itineraryDays, optionalTours, programAirlines, programCategories,
  programCountries, programHotels, programListItems, programRates, programs, promotions, settings, supplements, zones,
} from "../../db/schema";
import { type Clock, fromPrice, isDepartureAvailable, isPromotionActive, returnDate, showsLastSeats } from "./rules";
import { hoursSince, todayIn } from "./time";

// Server-only. Spec 002 R15: public JSON of a published program, plain text only, available departures only.

export type PromotionStyle = (typeof promotions.$inferSelect)["style"];

/** Dates are ISO "YYYY-MM-DD"; amounts are numbers; empty lists are []. */
export type ProgramJson = {
  code: number;
  title: string;
  days: number;
  nights: number;
  zone: string | null;
  countries: string[];
  categories: string[];
  airlines: string[];
  cities: string[];
  isCruise: boolean;
  flightLabel: string | null;
  airRoute: string | null;
  featuredLabel: string | null;
  meganetUrl: string | null;
  cafeUrl: string | null;
  embedUrl: string | null;
  fromPrice: number | null;
  cruiseLine: string | null;
  /** Spec 013 R3: only while enabled and today (settings.timezone) <= endsOn; label defaults to "NUEVO". */
  newBadge: { label: string; endsOn: string | null } | null;
  /** Integer >= 1 (1 = highest in «Destacados»), or null when not featured. */
  featuredPriority: number | null;
  departures: {
    date: string;
    returnDate: string;
    priceDouble: number;
    pricePrevious: number | null;
    /** null when not reported or not visible (quota_visible = false). */
    quota: number | null;
    lastSeats: boolean;
    /** Only while active today (R14). */
    promotion: { label: string; color: string; style: PromotionStyle } | null;
  }[];
  rates: { label: string; amount: number }[];
  supplements: { label: string; amount: number }[];
  itinerary: { day: number; title: string; body: string }[];
  includes: string[];
  excludes: string[];
  requirements: string[];
  conditions: string[];
  hotels: { country: string; city: string; hotel: string; category: string }[];
  optionalTours: { name: string; body: string; amount: number | null }[];
  notes: { keepInMind: string; conditions: string };
};

/** HTML comments, and tags: "<" or "</" plus a letter, up to ">"; quoted attribute values may hold "<" or ">". */
const TAG = /<!--[\s\S]*?(?:-->|$)|<\/?[a-z](?:"[^"]*"|'[^']*'|[^"'<>])*>/gi;
/** Plain text (R15): tags are removed and a literal "<" becomes "＜" (U+FF1C), so text is kept and no value contains "<". */
export function plain(text: string): string {
  return text.replace(TAG, "").replaceAll("<", "\uFF1C");
}
const plainOrNull = (text: string | null) => (text === null ? null : plain(text));
const amount = (value: string) => Number(value);

type Program = typeof programs.$inferSelect;
type Departure = typeof departures.$inferSelect & {
  promotion: { label: string; color: string; style: PromotionStyle; startsOn: string; endsOn: string } | null;
};
type Priced = { label: string; amount: string };
type ListKind = (typeof programListItems.$inferSelect)["kind"];

/** Rows of one program, already ordered, as loaded by getPublishedProgramJson. */
export type ProgramRows = {
  program: Program;
  zone: string | null;
  /** Optional: loaders that do not read the cruise line serialize null. */
  cruiseLine?: string | null;
  countries: string[];
  categories: string[];
  airlines: string[];
  departures: Departure[];
  rates: Priced[];
  supplements: Priced[];
  itinerary: (typeof itineraryDays.$inferSelect)[];
  listItems: { kind: ListKind; body: string }[];
  hotels: (typeof programHotels.$inferSelect)[];
  optionalTours: (typeof optionalTours.$inferSelect)[];
};

const NEW_BADGE_LABEL = "NUEVO";

/** Spec 013 R3: the «Nuevo» badge while enabled and not past its end date (inclusive) in the agency time zone. */
function newBadgeOf(program: Program, clock: Clock): ProgramJson["newBadge"] {
  const endsOn = program.newBadgeEndsOn ?? null;
  if (!program.newBadgeEnabled || (endsOn !== null && todayIn(clock.timezone, clock.now) > endsOn)) return null;
  const label = plain(program.newBadgeLabel ?? "").trim();
  return { label: label || NEW_BADGE_LABEL, endsOn };
}

/** Pure: filters departures with isDepartureAvailable (R3) at `clock` and maps rows to ProgramJson. */
export function serializeProgram(rows: ProgramRows, clock: Clock): ProgramJson {
  const { program } = rows;
  const available = rows.departures.filter((departure) => isDepartureAvailable(departure, program, clock));
  const list = (kind: ListKind) => rows.listItems.filter((item) => item.kind === kind).map((item) => plain(item.body));
  const priced = (lines: Priced[]) => lines.map((line) => ({ label: plain(line.label), amount: amount(line.amount) }));
  return {
    code: program.mtpeCode,
    title: plain(program.title),
    days: program.days,
    nights: program.nights,
    zone: plainOrNull(rows.zone),
    countries: rows.countries.map(plain),
    categories: rows.categories.map(plain),
    airlines: rows.airlines.map(plain),
    cities: program.cities.map(plain),
    isCruise: program.cruiseLineId !== null,
    flightLabel: plainOrNull(program.flightLabel),
    airRoute: plainOrNull(program.airRoute),
    featuredLabel: plainOrNull(program.featuredLabel),
    meganetUrl: plainOrNull(program.bookingUrl),
    cafeUrl: plainOrNull(program.descriptionUrl),
    embedUrl: plainOrNull(program.embedUrl),
    fromPrice: fromPrice(available, program, clock),
    cruiseLine: plainOrNull(rows.cruiseLine ?? null),
    newBadge: newBadgeOf(program, clock),
    featuredPriority: program.featuredPriority ?? null,
    departures: available.map((departure) => ({
      date: departure.date,
      returnDate: returnDate(departure.date, program.days),
      priceDouble: amount(departure.priceDouble),
      pricePrevious: departure.pricePrevious === null ? null : amount(departure.pricePrevious),
      quota: departure.quotaVisible ? departure.quota : null,
      lastSeats: showsLastSeats(departure),
      promotion:
        departure.promotion && isPromotionActive(departure.promotion, clock)
          ? {
            label: plain(departure.promotion.label), color: departure.promotion.color,
            // Loaders that do not select the column fall back to the column default.
            style: departure.promotion.style ?? "estandar",
          }
          : null,
    })),
    rates: priced(rows.rates),
    supplements: priced(rows.supplements),
    itinerary: rows.itinerary.map((day) => ({ day: day.day, title: plain(day.title), body: plain(day.body) })),
    includes: list("incluye"),
    excludes: list("no_incluye"),
    requirements: list("requisito"),
    conditions: list("condicion"),
    hotels: rows.hotels.map((hotel) => ({
      country: plain(hotel.country), city: plain(hotel.city), hotel: plain(hotel.hotel), category: plain(hotel.hotelCategory),
    })),
    optionalTours: rows.optionalTours.map((tour) => ({
      name: plain(tour.name), body: plain(tour.body), amount: tour.amount === null ? null : amount(tour.amount),
    })),
    notes: { keepInMind: plain(program.notesKeepInMind), conditions: plain(program.notesConditions) },
  };
}

/** Current instant, read through time.ts (the only module that reads the clock, spec §6). */
const now = () => new Date(Math.round(hoursSince(new Date(0)) * 3_600_000));

/** R15: the published program with this MTPE code as ProgramJson, or null (missing or not published). */
export async function getPublishedProgramJson(code: number): Promise<ProgramJson | null> {
  const db = getDb();
  const [program] = await db.select().from(programs).where(and(eq(programs.mtpeCode, code), eq(programs.state, "publicado")));
  if (!program) return null;
  const id = program.id;
  const names = (table: typeof categories, bridge: typeof programCountries) =>
    db.select({ name: table.name }).from(bridge).innerJoin(table, eq(bridge.targetId, table.id))
      .where(eq(bridge.programId, id)).orderBy(asc(table.name)).then((rows) => rows.map((row) => row.name));
  const lines = (table: typeof programRates) =>
    db.select({ label: table.label, amount: table.amount }).from(table).where(eq(table.programId, id)).orderBy(asc(table.position));
  const [[config], zone, cruiseLine, countryNames, categoryNames, airlineNames, departureRows, rates, supplementLines, itinerary, listItems, hotels, tours] =
    await Promise.all([
      db.select({ timezone: settings.timezone }).from(settings),
      program.zoneId ? db.select({ name: zones.name }).from(zones).where(eq(zones.id, program.zoneId)) : Promise.resolve([]),
      program.cruiseLineId
        ? db.select({ name: cruiseLines.name }).from(cruiseLines).where(eq(cruiseLines.id, program.cruiseLineId))
        : Promise.resolve([]),
      names(countries, programCountries),
      names(categories, programCategories),
      names(airlines, programAirlines),
      db.select({ departure: departures, promotion: promotions }).from(departures)
        .leftJoin(promotions, eq(departures.promotionId, promotions.id))
        .where(and(eq(departures.programId, id), eq(departures.state, "publicado"))).orderBy(asc(departures.date)),
      lines(programRates),
      lines(supplements),
      db.select().from(itineraryDays).where(eq(itineraryDays.programId, id)).orderBy(asc(itineraryDays.day)),
      db.select({ kind: programListItems.kind, body: programListItems.body }).from(programListItems)
        .where(eq(programListItems.programId, id)).orderBy(asc(programListItems.position)),
      db.select().from(programHotels).where(eq(programHotels.programId, id)).orderBy(asc(programHotels.position)),
      db.select().from(optionalTours).where(eq(optionalTours.programId, id)).orderBy(asc(optionalTours.position)),
    ]);
  const rows: ProgramRows = {
    program, zone: zone[0]?.name ?? null, cruiseLine: cruiseLine[0]?.name ?? null, countries: countryNames, categories: categoryNames, airlines: airlineNames,
    departures: departureRows.map(({ departure, promotion }) => ({ ...departure, promotion })),
    rates, supplements: supplementLines, itinerary, listItems, hotels, optionalTours: tours,
  };
  return serializeProgram(rows, { timezone: config.timezone, now: now() });
}
