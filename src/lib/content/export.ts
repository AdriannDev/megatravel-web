import { and, asc, eq } from "drizzle-orm";
import { getDb } from "../../db/client";
import {
  airlines, categories, countries, cruiseLines, departures, destinations, itineraryDays, optionalTours, programAirlines, programZones,
  programCountries, programHotels, programListItems, programRates, programs, promotions, settings, supplements, zones,
} from "../../db/schema";
import { listProgramTours } from "./blocks";
import { plain } from "./format";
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
  zones?: string[];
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
  /** Integer >= 1 (largest wins in «Destacados»), or null when not featured. */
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

const plainOrNull = (text: string | null) => (text === null ? null : plain(text));
const amount = (value: string) => Number(value);

type Program = Pick<typeof programs.$inferSelect, "mtpeCode" | "title" | "days" | "nights" | "cities" | "cruiseLineId"
  | "flightLabel" | "airRoute" | "bookingUrl" | "descriptionUrl" | "embedUrl" | "hotelNotes" | "rateNotes"
  | "supplementNotes" | "useGlobalConditions" | "newBadgeEnabled" | "newBadgeLabel" | "newBadgeEndsOn">;
type Departure = Pick<typeof departures.$inferSelect, "date" | "state" | "quota" | "quotaVisible" | "retirementLeadDays"
  | "lastSeats" | "lastSeatsThreshold" | "priceDouble" | "pricePrevious" | "priority"> & {
  promotion: { label: string; color: string; style: PromotionStyle; startsOn: string | null; endsOn: string | null } | null;
};
type Priced = { label: string; amount: string };
type ListKind = (typeof programListItems.$inferSelect)["kind"];

/** Rows of one program, already ordered, as loaded by getPublishedProgramJson. */
export type ProgramRows = {
  program: Program;
  zone: string | null;
  zones?: string[];
  /** Optional: loaders that do not read the cruise line serialize null. */
  cruiseLine?: string | null;
  countries: string[];
  categories: string[];
  defaultConditions?: string[];
  airlines: string[];
  departures: Departure[];
  rates: Priced[];
  supplements: Priced[];
  itinerary: Pick<typeof itineraryDays.$inferSelect, "day" | "title" | "body">[];
  listItems: { kind: ListKind; body: string }[];
  hotels: Pick<typeof programHotels.$inferSelect, "country" | "city" | "hotel" | "hotelCategory">[];
  optionalTours: Pick<typeof optionalTours.$inferSelect, "name" | "body" | "amount">[];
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
  const available = rows.departures.filter((departure) => isDepartureAvailable(departure, clock));
  const list = (kind: ListKind) => rows.listItems.filter((item) => item.kind === kind).map((item) => plain(item.body));
  const priced = (lines: Priced[]) => lines.map((line) => ({ label: plain(line.label), amount: amount(line.amount) }));
  const conditions = program.useGlobalConditions ? (rows.defaultConditions ?? []).map(plain) : list("condicion");
  const priority = available.reduce((highest, departure) => Math.max(highest, departure.priority ?? 0), 0);
  return {
    code: program.mtpeCode,
    title: plain(program.title),
    days: program.days,
    nights: program.nights,
    zone: plainOrNull(rows.zone),
    ...(rows.zones ? { zones: rows.zones.map(plain) } : {}),
    countries: rows.countries.map(plain),
    categories: rows.categories.map(plain),
    airlines: rows.airlines.map(plain),
    cities: program.cities.map(plain),
    isCruise: program.cruiseLineId !== null,
    flightLabel: plainOrNull(program.flightLabel),
    airRoute: plainOrNull(program.airRoute),
    featuredLabel: null,
    meganetUrl: plainOrNull(program.bookingUrl),
    cafeUrl: plainOrNull(program.descriptionUrl),
    embedUrl: plainOrNull(program.embedUrl),
    fromPrice: fromPrice(available, clock),
    cruiseLine: plainOrNull(rows.cruiseLine ?? null),
    newBadge: newBadgeOf(program, clock),
    featuredPriority: priority || null,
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
    conditions,
    hotels: rows.hotels.map((hotel) => ({
      country: plain(hotel.country), city: plain(hotel.city), hotel: plain(hotel.hotel), category: plain(hotel.hotelCategory),
    })),
    optionalTours: rows.optionalTours.map((tour) => ({
      name: plain(tour.name), body: plain(tour.body), amount: tour.amount === null ? null : amount(tour.amount),
    })),
    notes: { keepInMind: [...program.hotelNotes, ...program.rateNotes, ...program.supplementNotes].map(plain).join("\n"), conditions: conditions.join("\n") },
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
  const names = (table: typeof countries | typeof airlines, bridge: typeof programCountries) =>
    db.select({ name: table.name }).from(bridge).innerJoin(table, eq(bridge.targetId, table.id))
      .where(eq(bridge.programId, id)).orderBy(asc(table.name)).then((rows) => rows.map((row) => row.name));
  const lines = (table: typeof programRates) =>
    db.select({ label: table.label, amount: table.amount }).from(table).where(eq(table.programId, id)).orderBy(asc(table.position));
  const [[config], zone, destination, cruiseLine, countryNames, categoryNames, airlineNames, departureRows, rates, supplementLines, itinerary, listItems, hotels, tours] =
    await Promise.all([
      db.select({ timezone: settings.timezone, defaultConditions: settings.defaultConditions }).from(settings),
      db.select({ name: zones.name }).from(programZones).innerJoin(zones, eq(programZones.zoneId, zones.id))
        .where(eq(programZones.programId, id)).orderBy(programZones.position, zones.id),
      program.destinationId ? db.select({ name: zones.name }).from(destinations)
        .innerJoin(zones, eq(zones.name, destinations.name)).where(eq(destinations.id, program.destinationId)) : [],
      program.cruiseLineId
        ? db.select({ name: cruiseLines.name }).from(cruiseLines).where(eq(cruiseLines.id, program.cruiseLineId))
        : Promise.resolve([]),
      names(countries, programCountries),
      program.categoryId ? db.select({ name: categories.name }).from(categories).where(eq(categories.id, program.categoryId)) : [],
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
      listProgramTours(id),
    ]);
  const zoneNames = (zone.length > 0 ? zone : destination).map(({ name }) => name);
  const rows: ProgramRows = {
    program, zone: zoneNames[0] ?? null, zones: zoneNames, cruiseLine: cruiseLine[0]?.name ?? null, countries: countryNames,
    categories: [categoryNames[0]?.name ?? (program.cruiseLineId ? "Crucero" : "Circuito")], airlines: airlineNames,
    defaultConditions: config.defaultConditions,
    departures: departureRows.map(({ departure, promotion }) => ({ ...departure, promotion })),
    rates, supplements: supplementLines, itinerary, listItems, hotels, optionalTours: tours,
  };
  return serializeProgram(rows, { timezone: config.timezone, now: now() });
}
