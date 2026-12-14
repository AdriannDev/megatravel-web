import { and, asc, eq } from "drizzle-orm";
import { unionAll } from "drizzle-orm/pg-core";
import { getDb } from "../../db/client";
import {
  airlines, categories, countries, cruiseLines, departureOperations, departures, destinations, itineraryDays, optionalTours, programAirlines, programZones,
  programCardPromotions, programCountries, programHotels, programListItems, programOptionalTours, programRates, programs, promotions, settings, supplements,
  tourCatalog, zones,
} from "../../db/schema";
import { type DownloadKind, getProgramDownloads, getPublicProgramDownloads } from "../media/downloads";
import { plain } from "./format";
import { showsLastSeats } from "../operations/rules";
import { type Clock, fromPrice, isDepartureAvailable, isPromotionActive, retirementDate, returnDate } from "./rules";
import { hoursSince, todayIn } from "./time";

// Server-only. Spec 002 R15: public JSON of a published program, plain text only, available departures only.

export type PromotionStyle = (typeof promotions.$inferSelect)["style"];
type PublicPromotion = { label: string; color: string; style: PromotionStyle };
type Promotion = PublicPromotion & { startsOn: string | null; endsOn: string | null };

/** Dates are ISO "YYYY-MM-DD"; amounts are numbers; empty lists are []. */
export type ProgramJson = {
  code: number;
  title: string;
  days: number;
  nights: number;
  zones: string[];
  destination: string | null;
  origin: string | null;
  category: string;
  countries: string[];
  airlines: string[];
  cities: string[];
  flightLabel: string | null;
  airRoute: string | null;
  bookingUrl: string | null;
  descriptionUrl: string | null;
  embedUrl: string | null;
  reel: { url: string; caption: string | null } | null;
  fromPrice: number | null;
  cruiseLine: string | null;
  /** Spec 013 R3: only while enabled and today (settings.timezone) <= endsOn; label defaults to "NUEVO". */
  newBadge: { label: string; endsOn: string | null } | null;
  cardPromotions: PublicPromotion[];
  departures: {
    date: string;
    returnDate: string;
    priceDouble: number;
    pricePrevious: number | null;
    priceCondition: string;
    /** Integer >= 1 (largest wins in «Destacados»), or null when not featured. */
    priority: number | null;
    retirementDate: string;
    /** null when the available quota is private (quota_visible = false). */
    quota: number | null;
    lastSeats: boolean;
    /** Only while active today (R14). */
    promotion: PublicPromotion | null;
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
  hotelNotes: string[];
  rateNotes: string[];
  supplementNotes: string[];
  legalNotice: string | null;
  relatedSubtitle: string | null;
};

const plainOrNull = (text: string | null) => (text === null ? null : plain(text));
const amount = (value: string) => Number(value);

type Program = Pick<typeof programs.$inferSelect, "mtpeCode" | "title" | "days" | "nights" | "cities" | "origin"
  | "flightLabel" | "airRoute" | "bookingUrl" | "descriptionUrl" | "embedUrl" | "reelUrl" | "reelCaption"
  | "hotelNotes" | "rateNotes" | "supplementNotes" | "useGlobalConditions" | "legalNotice" | "relatedSubtitle"
  | "newBadgeEnabled" | "newBadgeLabel" | "newBadgeEndsOn">;
type Departure = Pick<typeof departures.$inferSelect, "date" | "state" | "quota" | "quotaVisible" | "retirementLeadDays"
  | "lastSeats" | "priceDouble" | "pricePrevious" | "priceCondition" | "priority"> & {
  lastSeatsThreshold: number | null;
  promotion: Promotion | null;
};
type Priced = { label: string; amount: string };
type ListKind = (typeof programListItems.$inferSelect)["kind"];

/** Rows of one program, already ordered, as loaded by getPublishedProgramJson. */
export type ProgramRows = {
  program: Program;
  zones: string[];
  destination: string | null;
  category: string | null;
  cruiseLine: string | null;
  countries: string[];
  defaultConditions: string[];
  defaultLegalNotice: string;
  airlines: string[];
  cardPromotions: Promotion[];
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
  const publicPromotion = ({ label, color, style }: Promotion): PublicPromotion => ({ label: plain(label), color, style });
  return {
    code: program.mtpeCode,
    title: plain(program.title),
    days: program.days,
    nights: program.nights,
    zones: rows.zones.map(plain),
    destination: plainOrNull(rows.destination),
    origin: plainOrNull(program.origin),
    category: plain(rows.category ?? (rows.cruiseLine === null ? "Circuito" : "Crucero")),
    countries: rows.countries.map(plain),
    airlines: rows.airlines.map(plain),
    cities: program.cities.map(plain),
    flightLabel: plainOrNull(program.flightLabel),
    airRoute: plainOrNull(program.airRoute),
    bookingUrl: plainOrNull(program.bookingUrl),
    descriptionUrl: plainOrNull(program.descriptionUrl),
    embedUrl: plainOrNull(program.embedUrl),
    reel: program.reelUrl === null ? null : { url: plain(program.reelUrl), caption: plainOrNull(program.reelCaption) },
    fromPrice: fromPrice(available, clock),
    cruiseLine: plainOrNull(rows.cruiseLine),
    newBadge: newBadgeOf(program, clock),
    cardPromotions: rows.cardPromotions.filter((promotion) => isPromotionActive(promotion, clock)).map(publicPromotion),
    departures: available.map((departure) => ({
      date: departure.date,
      returnDate: returnDate(departure.date, program.days),
      priceDouble: amount(departure.priceDouble),
      pricePrevious: departure.pricePrevious === null ? null : amount(departure.pricePrevious),
      priceCondition: plain(departure.priceCondition),
      priority: departure.priority,
      retirementDate: retirementDate(departure),
      quota: departure.quotaVisible ? departure.quota : null,
      lastSeats: showsLastSeats({
        initialQuota: departure.quota, movements: [], bookings: [], lastSeats: departure.lastSeats,
        lastSeatsThreshold: departure.lastSeatsThreshold ?? undefined,
      }),
      promotion:
        departure.promotion && isPromotionActive(departure.promotion, clock)
          ? publicPromotion(departure.promotion)
          : null,
    })),
    rates: priced(rows.rates),
    supplements: priced(rows.supplements),
    itinerary: rows.itinerary.map((day) => ({ day: day.day, title: plain(day.title), body: plain(day.body) })),
    includes: list("incluye"),
    excludes: list("no_incluye"),
    requirements: list("requisito"),
    conditions: program.useGlobalConditions ? rows.defaultConditions.map(plain) : list("condicion"),
    hotels: rows.hotels.map((hotel) => ({
      country: plain(hotel.country), city: plain(hotel.city), hotel: plain(hotel.hotel), category: plain(hotel.hotelCategory),
    })),
    optionalTours: rows.optionalTours.map((tour) => ({
      name: plain(tour.name), body: plain(tour.body), amount: tour.amount === null ? null : amount(tour.amount),
    })),
    hotelNotes: program.hotelNotes.map(plain),
    rateNotes: program.rateNotes.map(plain),
    supplementNotes: program.supplementNotes.map(plain),
    legalNotice: plain(program.legalNotice ?? rows.defaultLegalNotice) || null,
    relatedSubtitle: plainOrNull(program.relatedSubtitle),
  };
}

/** Current instant, read through time.ts (the only module that reads the clock, spec §6). */
const now = () => new Date(Math.round(hoursSince(new Date(0)) * 3_600_000));

async function readPublishedProgram(db: Pick<ReturnType<typeof getDb>, "select">, code: number) {
  const [program] = await db.select().from(programs).where(and(eq(programs.mtpeCode, code), eq(programs.state, "publicado")));
  if (!program) return null;
  const id = program.id;
  const names = (table: typeof countries | typeof airlines, bridge: typeof programCountries) =>
    db.select({ name: table.name }).from(bridge).innerJoin(table, eq(bridge.targetId, table.id))
      .where(eq(bridge.programId, id)).orderBy(asc(table.name)).then((rows) => rows.map((row) => row.name));
  const lines = (table: typeof programRates) =>
    db.select({ label: table.label, amount: table.amount }).from(table).where(eq(table.programId, id)).orderBy(asc(table.position));
  // Transaction callers share one connection for these reads.
  const [config] = await db.select({ timezone: settings.timezone, defaultConditions: settings.defaultConditions, legalNotice: settings.legalNotice }).from(settings);
  const linkedZones = await db.select({ name: zones.name }).from(programZones).innerJoin(zones, eq(programZones.zoneId, zones.id))
    .where(eq(programZones.programId, id)).orderBy(programZones.position, zones.id);
  const [destination] = program.destinationId
    ? await db.select({ name: destinations.name, matchingZone: zones.name }).from(destinations)
      .leftJoin(zones, eq(zones.name, destinations.name)).where(eq(destinations.id, program.destinationId))
    : [];
  const [cruiseLine] = program.cruiseLineId
    ? await db.select({ name: cruiseLines.name }).from(cruiseLines).where(eq(cruiseLines.id, program.cruiseLineId))
    : [];
  const countryNames = await names(countries, programCountries);
  const [category] = program.categoryId
    ? await db.select({ name: categories.name }).from(categories).where(eq(categories.id, program.categoryId))
    : [];
  const airlineNames = await names(airlines, programAirlines);
  const cardPromotions = await db.select({ promotion: promotions }).from(programCardPromotions)
    .innerJoin(promotions, eq(programCardPromotions.promotionId, promotions.id))
    .where(eq(programCardPromotions.programId, id)).orderBy(programCardPromotions.position, promotions.id);
  const departureRows = await db.select({ departure: departures, promotion: promotions, lastSeatsThreshold: departureOperations.lastSeatsThreshold }).from(departures)
    .leftJoin(promotions, eq(departures.promotionId, promotions.id))
    .leftJoin(departureOperations, eq(departures.id, departureOperations.departureId))
    .where(and(eq(departures.programId, id), eq(departures.state, "publicado"))).orderBy(asc(departures.date));
  const rates = await lines(programRates);
  const supplementLines = await lines(supplements);
  const itinerary = await db.select().from(itineraryDays).where(eq(itineraryDays.programId, id)).orderBy(asc(itineraryDays.day));
  const listItems = await db.select({ kind: programListItems.kind, body: programListItems.body }).from(programListItems)
    .where(eq(programListItems.programId, id)).orderBy(asc(programListItems.position));
  const hotels = await db.select().from(programHotels).where(eq(programHotels.programId, id)).orderBy(asc(programHotels.position));
  const tours = await unionAll(
    db.select({ id: optionalTours.id, name: optionalTours.name, body: optionalTours.body, amount: optionalTours.amount, position: optionalTours.position })
      .from(optionalTours).where(eq(optionalTours.programId, id)),
    db.select({ id: tourCatalog.id, name: tourCatalog.name, body: tourCatalog.body, amount: tourCatalog.amount, position: programOptionalTours.position })
      .from(programOptionalTours).innerJoin(tourCatalog, eq(programOptionalTours.tourId, tourCatalog.id))
      .where(eq(programOptionalTours.programId, id)),
  );
  const zoneNames = linkedZones.map(({ name }) => name);
  if (!zoneNames.length && destination?.matchingZone) zoneNames.push(destination.matchingZone);
  const rows: ProgramRows = {
    program, zones: zoneNames, destination: destination?.name ?? null, cruiseLine: cruiseLine?.name ?? null,
    countries: countryNames, category: category?.name ?? null, airlines: airlineNames,
    defaultConditions: config.defaultConditions, defaultLegalNotice: config.legalNotice,
    cardPromotions: cardPromotions.map(({ promotion }) => promotion),
    departures: departureRows.map(({ departure, promotion, lastSeatsThreshold }) => ({ ...departure, promotion, lastSeatsThreshold })),
    rates, supplements: supplementLines, itinerary, listItems, hotels,
    optionalTours: tours.sort((a, b) => a.position - b.position || a.id.localeCompare(b.id)),
  };
  return { id, programVersion: program.version, program: serializeProgram(rows, { timezone: config.timezone, now: now() }) };
}

/** R15: the published program with this MTPE code as ProgramJson, or null (missing or not published). */
export async function getPublishedProgramJson(code: number): Promise<ProgramJson | null> {
  return (await readPublishedProgram(getDb(), code))?.program ?? null;
}

const consistentRead = { isolationLevel: "repeatable read", accessMode: "read only" } as const;

export function getPublishedProgramWithDownloads(code: number) {
  return getDb().transaction(async (db) => {
    const source = await readPublishedProgram(db, code);
    if (!source?.program.departures.length) return null;
    const { id, program } = source;
    const downloads = await getPublicProgramDownloads(id, { db, context: { ...program, eligible: true } });
    return { id, program, downloads };
  }, consistentRead);
}

/** B3/B5: read again after rendering and compare the rendered projection to detect freshness changes. */
export function getAutomaticDocumentSource(code: number, kind: Exclude<DownloadKind, "social">) {
  return getDb().transaction(async (db) => {
    const source = await readPublishedProgram(db, code);
    if (!source?.program.departures.length) return null;
    const { id, program, programVersion } = source;
    const downloads = await getProgramDownloads(id, { resolveAvailability: true, snapshot: { db, context: { ...program, eligible: true } } });
    const download = downloads[kind];
    return download?.mode === "auto" && download.available ? { program, programVersion } : null;
  }, consistentRead);
}
