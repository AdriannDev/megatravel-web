import { and, asc, eq, inArray } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import type { ProgramCardImage } from "../../components/programs/program-card";
import { getDb } from "../../db/client";
import {
  programs, zones, settings, departureOperations, departures, promotions, countries, programCountries, categories, destinations, programZones, airlines,
  cruiseLines, programAirlines, programCardPromotions, programRates, supplements, itineraryDays, programListItems, programHotels, optionalTours, programOptionalTours, tourCatalog,
} from "../../db/schema";
import { getProgramCardImages } from "../media/program-media";
import { publicMediaUrl } from "../media/storage";
import { PUBLIC_CATALOG_TAG } from "./cache";
import { type ProgramJson, type ProgramRows, serializeProgram } from "./export";
import { plain } from "./format";
import { parseMtpe } from "./mtpe";
import {
  CATALOG_PAGE_SIZE, type CatalogFacetOptions, type CatalogPageResult, type CatalogProgramDisplay,
  type CatalogQuery, type CatalogSort, ACTIVE_PROMOTIONS, catalogRangeErrors, isCatalogValue, isReservedPromotion, NEW_PROMOTION, parseCatalogParams,
  type RawCatalogParams,
} from "./public-catalog-params";
import { hoursSince } from "./time";

// Server-only. Spec 003 Parte 2 §6 (Board P4 option a): search and filters run in JS over a cached snapshot of the
// published catalog (≤ 300 programs, RNF-03); `unaccent` is not installed, so text is folded like editor.ts.

/** A public program, its RF-02 content folded for search (lower case, no accents) and its card image (005 R13). */
export type CatalogEntry = { program: ProgramJson; text: string; cardImage?: ProgramCardImage | null; display?: CatalogProgramDisplay };

const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** R10: every searchable block of RF-02 except the MTPE code, which is matched exactly (110038 is not 10038). */
export function indexProgram(program: ProgramJson, airlineIatas: (string | null)[] = []): CatalogEntry {
  const text = [
    program.title, ...program.zones, ...program.countries, ...program.cities, program.destination ?? "", program.category, ...program.airlines,
    ...airlineIatas, program.cruiseLine ?? "", program.flightLabel ?? "", program.airRoute ?? "",
    ...program.itinerary.flatMap((day) => [day.title, day.body]),
    ...program.hotels.flatMap((hotel) => [hotel.country, hotel.city, hotel.hotel, hotel.category]),
    ...program.includes, ...program.excludes, ...program.requirements, ...program.conditions,
    ...program.hotelNotes, ...program.rateNotes, ...program.supplementNotes,
    ...program.optionalTours.flatMap((tour) => [tour.name, tour.body]),
  ].join("\n");
  return { program, text: fold(text) };
}

/** Current instant, read through time.ts (the only module that reads the clock, spec 002 §6). */
const now = () => new Date(Math.round(hoursSince(new Date(0)) * 3_600_000));

// R18: only the columns needed by serializeProgram and the snapshot joins.
const PROGRAM_COLUMNS = {
  id: programs.id, mtpeCode: programs.mtpeCode, title: programs.title, days: programs.days, nights: programs.nights,
  cities: programs.cities, origin: programs.origin, flightLabel: programs.flightLabel, airRoute: programs.airRoute,
  bookingUrl: programs.bookingUrl, descriptionUrl: programs.descriptionUrl, hotelNotes: programs.hotelNotes,
  rateNotes: programs.rateNotes, supplementNotes: programs.supplementNotes, useGlobalConditions: programs.useGlobalConditions,
  embedUrl: programs.embedUrl, reelUrl: programs.reelUrl, reelCaption: programs.reelCaption,
  legalNotice: programs.legalNotice, relatedSubtitle: programs.relatedSubtitle,
  newBadgeEnabled: programs.newBadgeEnabled, newBadgeLabel: programs.newBadgeLabel,
  newBadgeEndsOn: programs.newBadgeEndsOn,
};
const DEPARTURE_COLUMNS = {
  programId: departures.programId, date: departures.date, quota: departures.quota, quotaVisible: departures.quotaVisible,
  lastSeats: departures.lastSeats, lastSeatsThreshold: departureOperations.lastSeatsThreshold, priceDouble: departures.priceDouble,
  pricePrevious: departures.pricePrevious, priceCondition: departures.priceCondition, state: departures.state,
  retirementLeadDays: departures.retirementLeadDays, priority: departures.priority,
};
const PROMOTION_COLUMNS = {
  label: promotions.label, color: promotions.color, style: promotions.style, startsOn: promotions.startsOn, endsOn: promotions.endsOn,
};

const byProgram = <T extends { programId: string }>(rows: T[]) => {
  const groups = new Map<string, T[]>();
  for (const row of rows) {
    const group = groups.get(row.programId);
    if (group) group.push(row);
    else groups.set(row.programId, [row]);
  }
  return (id: string) => groups.get(id) ?? [];
};

/**
 * R9, R15, R16: published programs with at least one available departure (RF-04), by MTPE code. One query per table
 * for the whole catalog (no N+1); availability comes from serializeProgram at the agency time zone (RNF-14).
 * Cached ≤ 60 s so cron retirements and date cutoffs show within RNF-07; CMS writes expire the tag at once.
 */
export async function loadPublishedCatalogSnapshot(): Promise<CatalogEntry[]> {
  "use cache";
  cacheTag(PUBLIC_CATALOG_TAG);
  cacheLife({ stale: 30, revalidate: 60, expire: 60 });
  const db = getDb();
  const published = await db.select({
    program: PROGRAM_COLUMNS, destination: destinations.name, destinationZone: zones.name, cruiseLine: cruiseLines.name, category: categories.name,
  }).from(programs)
    .leftJoin(destinations, eq(programs.destinationId, destinations.id)).leftJoin(zones, eq(destinations.name, zones.name))
    .leftJoin(categories, eq(programs.categoryId, categories.id)).leftJoin(cruiseLines, eq(programs.cruiseLineId, cruiseLines.id))
    .where(eq(programs.state, "publicado")).orderBy(asc(programs.mtpeCode));
  if (published.length === 0) return [];
  const ids = published.map(({ program }) => program.id);
  const priced = (table: typeof programRates) =>
    db.select({ programId: table.programId, label: table.label, amount: table.amount }).from(table)
      .where(inArray(table.programId, ids)).orderBy(asc(table.position));
  const [departureRows, [config], countryRows, zoneRows, airlineRows, dayRows, rateRows, supplementRows, itemRows,
    hotelRows, tourRows, sharedTourRows, cardPromotionRows, cardImages] = await Promise.all([
    db.select({ departure: DEPARTURE_COLUMNS, promotion: PROMOTION_COLUMNS }).from(departures)
      .leftJoin(promotions, eq(departures.promotionId, promotions.id))
      .leftJoin(departureOperations, eq(departures.id, departureOperations.departureId))
      .where(and(inArray(departures.programId, ids), eq(departures.state, "publicado"))).orderBy(asc(departures.date)),
    db.select({ timezone: settings.timezone, defaultConditions: settings.defaultConditions, legalNotice: settings.legalNotice }).from(settings),
    db.select({ programId: programCountries.programId, name: countries.name, iso2: countries.iso2 }).from(programCountries)
      .innerJoin(countries, eq(programCountries.targetId, countries.id)).where(inArray(programCountries.programId, ids)).orderBy(asc(countries.name)),
    db.select({ programId: programZones.programId, name: zones.name }).from(programZones)
      .innerJoin(zones, eq(programZones.zoneId, zones.id)).where(inArray(programZones.programId, ids)).orderBy(programZones.position, zones.id),
    db.select({ programId: programAirlines.programId, name: airlines.name, iata: airlines.iata,
      logoKey: airlines.logoKey, logoBg: airlines.logoBg }).from(programAirlines)
      .innerJoin(airlines, eq(programAirlines.targetId, airlines.id)).where(inArray(programAirlines.programId, ids)).orderBy(asc(airlines.name)),
    db.select({ programId: itineraryDays.programId, day: itineraryDays.day, title: itineraryDays.title, body: itineraryDays.body })
      .from(itineraryDays).where(inArray(itineraryDays.programId, ids)).orderBy(asc(itineraryDays.day)),
    priced(programRates),
    priced(supplements),
    db.select({ programId: programListItems.programId, kind: programListItems.kind, body: programListItems.body })
      .from(programListItems).where(inArray(programListItems.programId, ids)).orderBy(asc(programListItems.position)),
    db.select({
      programId: programHotels.programId, country: programHotels.country, city: programHotels.city, hotel: programHotels.hotel,
      hotelCategory: programHotels.hotelCategory,
    }).from(programHotels).where(inArray(programHotels.programId, ids)).orderBy(asc(programHotels.position)),
    db.select({ programId: optionalTours.programId, name: optionalTours.name, body: optionalTours.body, amount: optionalTours.amount, position: optionalTours.position })
      .from(optionalTours).where(inArray(optionalTours.programId, ids)).orderBy(asc(optionalTours.position)),
    db.select({ programId: programOptionalTours.programId, name: tourCatalog.name, body: tourCatalog.body,
      amount: tourCatalog.amount, position: programOptionalTours.position }).from(programOptionalTours)
      .innerJoin(tourCatalog, eq(programOptionalTours.tourId, tourCatalog.id)).where(inArray(programOptionalTours.programId, ids))
      .orderBy(programOptionalTours.position, tourCatalog.id),
    db.select({ programId: programCardPromotions.programId, ...PROMOTION_COLUMNS }).from(programCardPromotions)
      .innerJoin(promotions, eq(programCardPromotions.promotionId, promotions.id))
      .where(inArray(programCardPromotions.programId, ids)).orderBy(programCardPromotions.position, promotions.id),
    // 005 §11.2: one grouped query; `ids` are published only, so it needs no state filter (nor a cache of its own).
    getProgramCardImages(ids),
  ]);

  const countryOf = byProgram(countryRows);
  const zonesOf = byProgram(zoneRows);
  const airlineOf = byProgram(airlineRows);
  const departureOf = byProgram(departureRows.map(({ departure, promotion }) => ({ ...departure, promotion })));
  const cardPromotionsOf = byProgram(cardPromotionRows);
  const [rateOf, supplementOf] = [rateRows, supplementRows].map(byProgram);
  const [dayOf, itemOf, hotelOf, tourOf] = [byProgram(dayRows), byProgram(itemRows), byProgram(hotelRows), byProgram([...tourRows, ...sharedTourRows].sort((a, b) => a.position - b.position))];
  const clock = { timezone: config.timezone, now: now() };
  return published
    .map(({ program, destination, destinationZone, cruiseLine, category }) => {
      const links = zonesOf(program.id).map(({ name }) => name);
      const zoneNames = links.length ? links : destinationZone ? [destinationZone] : [];
      const rows: ProgramRows = {
        program, zones: zoneNames, destination, cruiseLine, category,
        defaultConditions: config.defaultConditions, defaultLegalNotice: config.legalNotice,
        countries: countryOf(program.id).map(({ name }) => name),
        airlines: airlineOf(program.id).map(({ name }) => name),
        cardPromotions: cardPromotionsOf(program.id),
        departures: departureOf(program.id),
        rates: rateOf(program.id),
        supplements: supplementOf(program.id),
        itinerary: dayOf(program.id),
        listItems: itemOf(program.id),
        hotels: hotelOf(program.id),
        optionalTours: tourOf(program.id),
      };
      return { id: program.id, rows };
    })
    .map(({ id, rows }) => ({ id, program: serializeProgram(rows, clock) }))
    .filter(({ program }) => program.departures.length > 0)
    .map(({ id, program }) => {
      const programAirlines = airlineOf(id);
      return {
        ...indexProgram(program, programAirlines.map(({ iata }) => iata)),
        cardImage: cardImages.get(id) ?? null,
        display: {
          countries: countryOf(id).map(({ name, iso2 }) => ({ name: plain(name), iso2 })),
          airlines: programAirlines.map(({ name, iata, logoKey, logoBg }) => ({
            name: plain(name), iata, logoUrl: logoKey ? publicMediaUrl(logoKey) : null, logoBg,
          })),
        },
      };
    });
}

/** R10: every term must match; a term that is an MTPE code (`10038`, `MTPE-10038`) also matches that exact program. */
const matchesTerms = (terms: string[]) => (entry: CatalogEntry) =>
  terms.every((term) => parseMtpe(term) === entry.program.code || entry.text.includes(term));

/** An empty group does not filter; otherwise one of its values must match (OR). */
const anyOf = <T>(selected: readonly T[], matches: (value: T) => boolean) => selected.length === 0 || selected.some(matches);

/**
 * 017 D1: the groups combine with AND and the values of a group with OR. The snapshot includes only available departures.
 */
function matchesFilters(program: ProgramJson, query: CatalogQuery): boolean {
  const { departures } = program;
  const { desde, hasta, mes } = query;
  return anyOf(query.zona, (value) => program.zones.includes(value))
    && anyOf(query.pais, (value) => program.countries.includes(value))
    && ((!desde && !hasta && mes.length === 0) || departures.some(({ date }) =>
      (!desde || date >= desde) && (!hasta || date <= hasta) && anyOf(mes, (month) => date.startsWith(`${month}-`))))
    && anyOf(query.aerolinea, (value) => program.airlines.includes(value))
    && anyOf(query.categoria_hotel, (value) => program.hotels.some((hotel) => hotel.category === value))
    && anyOf(query.promocion, (value) => (value === NEW_PROMOTION ? program.newBadge !== null : departures.some((departure) =>
      departure.promotion !== null && (value === ACTIVE_PROMOTIONS
        || (!isReservedPromotion(value) && departure.promotion.label === value)))))
    && anyOf(query.naviera, (value) => program.cruiseLine === value)
    && (!query.crucero || program.cruiseLine !== null);
}

const LAST = Number.POSITIVE_INFINITY;
/** Compared in order; the MTPE code breaks the remaining ties. */
const SORT_KEYS: Record<CatalogSort, (program: ProgramJson) => (string | number)[]> = {
  destacados: (program) => [
    -program.departures.reduce((highest, departure) => Math.max(highest, departure.priority ?? 0), 0),
    program.departures[0].date,
  ],
  proxima: (program) => [program.departures[0].date],
  precio_asc: (program) => [program.fromPrice ?? LAST],
  precio_desc: (program) => [-(program.fromPrice ?? -LAST)],
  duracion_asc: (program) => [program.days],
};
const compareKeys = (a: (string | number)[], b: (string | number)[]) => {
  for (let index = 0; index < a.length; index++) {
    if (a[index] !== b[index]) return a[index] < b[index] ? -1 : 1;
  }
  return 0;
};

const sorted = (values: string[]) => [...new Set(values.filter(isCatalogValue))].sort((a, b) => a.localeCompare(b, "es"));

/** 017 D1: the seven groups, derived only from the eligible catalog. */
function facetsOf(programs: ProgramJson[]): CatalogFacetOptions {
  const departuresOf = programs.flatMap((program) => program.departures);
  const zoneCounts = new Map<string, number>();
  for (const program of programs) {
    for (const zone of new Set(program.zones)) {
      zoneCounts.set(zone, (zoneCounts.get(zone) ?? 0) + 1);
    }
  }
  const styles = new Map<string, CatalogFacetOptions["promotions"][number]["style"]>();
  for (const { promotion } of departuresOf) {
    if (promotion && !isReservedPromotion(promotion.label) && !styles.has(promotion.label)) styles.set(promotion.label, promotion.style);
  }
  return {
    zones: sorted([...zoneCounts.keys()]).map((name) => ({ name, count: zoneCounts.get(name) ?? 0 })),
    countries: sorted(programs.flatMap((program) => program.countries)),
    months: [...new Set(departuresOf.map((departure) => departure.date.slice(0, 7)))].sort(),
    airlines: sorted(programs.flatMap((program) => program.airlines)),
    hotelCategories: sorted(programs.flatMap((program) => program.hotels.map((hotel) => hotel.category))),
    promotions: [
      ...(programs.some((program) => program.newBadge !== null)
        ? [{ value: NEW_PROMOTION, label: "Nuevo producto", style: "nuevo" as const }] : []),
      ...sorted([...styles.keys()]).map((label) => ({ value: label, label, style: styles.get(label) ?? "estandar" })),
    ],
    cruiseLines: sorted(programs.flatMap((program) => (program.cruiseLine === null ? [] : [program.cruiseLine]))),
  };
}

/** Pure (R10–R13): applies q, filters, sort (ties by MTPE code) and pagination; facets cover the whole snapshot. */
export function filterCatalogSnapshot(snapshot: CatalogEntry[], query: CatalogQuery): CatalogPageResult {
  const terms = fold(query.q).split(/\s+/).map((term) => term.replace(/["“”«»]/g, "")).filter(Boolean);
  const key = SORT_KEYS[query.orden];
  const rangeErrors = catalogRangeErrors(query);
  const filters = rangeErrors ? { ...query, desde: undefined, hasta: undefined } : query;
  const matches = snapshot.filter(matchesTerms(terms))
    .filter((entry) => matchesFilters(entry.program, filters))
    .map((entry) => ({ entry, key: key(entry.program) }))
    .sort((a, b) => compareKeys(a.key, b.key) || a.entry.program.code - b.entry.program.code)
    .map((match) => match.entry);
  const total = matches.length;
  const totalPages = Math.ceil(total / CATALOG_PAGE_SIZE);
  const page = Math.min(query.pagina, Math.max(totalPages, 1));
  const current = matches.slice((page - 1) * CATALOG_PAGE_SIZE, page * CATALOG_PAGE_SIZE);
  return {
    items: current.map((entry) => entry.program),
    cardImages: Object.fromEntries(current.flatMap(({ program, cardImage }) => (cardImage ? [[program.code, cardImage]] : []))),
    display: Object.fromEntries(current.flatMap(({ program, display }) => (display ? [[program.code, display]] : []))),
    total,
    catalogTotal: snapshot.length,
    page,
    totalPages,
    facets: facetsOf(snapshot.map((entry) => entry.program)),
    ...(rangeErrors ? { rangeErrors } : {}),
  };
}

/** R9–R13: the page of the public catalog for Next.js `searchParams`. Errors propagate: the page shows R14's error state. */
export async function listPublishedCatalog(raw: RawCatalogParams): Promise<CatalogPageResult> {
  return filterCatalogSnapshot(await loadPublishedCatalogSnapshot(), parseCatalogParams(raw));
}
