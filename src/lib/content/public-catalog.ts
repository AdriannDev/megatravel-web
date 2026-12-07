import { and, asc, eq, inArray } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import type { ProgramCardImage } from "../../components/programs/program-card";
import { getDb } from "../../db/client";
import {
  programs, zones, settings, departures, promotions, countries, programCountries, categories, programCategories, airlines,
  programAirlines, programRates, supplements, itineraryDays, programListItems, programHotels, optionalTours,
} from "../../db/schema";
import { getProgramCardImages } from "../media/program-media";
import { PUBLIC_CATALOG_TAG } from "./cache";
import { type ProgramJson, type ProgramRows, serializeProgram } from "./export";
import { parseMtpe } from "./mtpe";
import {
  CATALOG_DURATIONS, CATALOG_PAGE_SIZE, type CatalogFacetOptions, type CatalogPageResult, type CatalogQuery, type CatalogSort,
  isCatalogValue, parseCatalogParams, type RawCatalogParams,
} from "./public-catalog-params";
import { hoursSince } from "./time";

// Server-only. Spec 003 Parte 2 §6 (Board P4 option a): search and filters run in JS over a cached snapshot of the
// published catalog (≤ 300 programs, RNF-03); `unaccent` is not installed, so text is folded like editor.ts.

/** A public program, its RF-02 content folded for search (lower case, no accents) and its card image (005 R13). */
export type CatalogEntry = { program: ProgramJson; text: string; cardImage?: ProgramCardImage | null };

const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** R10: every searchable block of RF-02 except the MTPE code, which is matched exactly (110038 is not 10038). */
export function indexProgram(program: ProgramJson): CatalogEntry {
  const text = [
    program.title, program.zone ?? "", ...program.countries, ...program.cities, ...program.categories, ...program.airlines,
    program.flightLabel ?? "", program.airRoute ?? "",
    ...program.itinerary.flatMap((day) => [day.title, day.body]),
    ...program.hotels.flatMap((hotel) => [hotel.country, hotel.city, hotel.hotel, hotel.category]),
    ...program.includes, ...program.excludes, ...program.requirements, ...program.conditions,
    program.notes.keepInMind, program.notes.conditions,
    ...program.optionalTours.flatMap((tour) => [tour.name, tour.body]),
  ].join("\n");
  return { program, text: fold(text) };
}

/** Current instant, read through time.ts (the only module that reads the clock, spec 002 §6). */
const now = () => new Date(Math.round(hoursSince(new Date(0)) * 3_600_000));

// R18: only the columns serializeProgram reads, never `origin` nor the audit columns.
const PROGRAM_COLUMNS = {
  id: programs.id, mtpeCode: programs.mtpeCode, title: programs.title, days: programs.days, nights: programs.nights,
  retirementLeadDays: programs.retirementLeadDays, cities: programs.cities, isCruise: programs.isCruise,
  flightLabel: programs.flightLabel, airRoute: programs.airRoute, meganetUrl: programs.meganetUrl, cafeUrl: programs.cafeUrl,
  featuredLabel: programs.featuredLabel, notesKeepInMind: programs.notesKeepInMind,
  notesConditions: programs.notesConditions, embedUrl: programs.embedUrl,
};
const DEPARTURE_COLUMNS = {
  programId: departures.programId, date: departures.date, quota: departures.quota, quotaVisible: departures.quotaVisible,
  lastSeats: departures.lastSeats, lastSeatsThreshold: departures.lastSeatsThreshold, priceDouble: departures.priceDouble,
  pricePrevious: departures.pricePrevious, state: departures.state,
};
const PROMOTION_COLUMNS = { label: promotions.label, color: promotions.color, startsOn: promotions.startsOn, endsOn: promotions.endsOn };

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
  const published = await db.select({ program: PROGRAM_COLUMNS, zone: zones.name }).from(programs)
    .leftJoin(zones, eq(programs.zoneId, zones.id)).where(eq(programs.state, "publicado")).orderBy(asc(programs.mtpeCode));
  if (published.length === 0) return [];
  const ids = published.map(({ program }) => program.id);
  const linked = (table: typeof categories, bridge: typeof programCountries) =>
    db.select({ programId: bridge.programId, name: table.name }).from(bridge).innerJoin(table, eq(bridge.targetId, table.id))
      .where(inArray(bridge.programId, ids)).orderBy(asc(table.name));
  const priced = (table: typeof programRates) =>
    db.select({ programId: table.programId, label: table.label, amount: table.amount }).from(table)
      .where(inArray(table.programId, ids)).orderBy(asc(table.position));
  const [departureRows, [config], countryRows, categoryRows, airlineRows, dayRows, rateRows, supplementRows, itemRows,
    hotelRows, tourRows, cardImages] = await Promise.all([
    db.select({ departure: DEPARTURE_COLUMNS, promotion: PROMOTION_COLUMNS }).from(departures)
      .leftJoin(promotions, eq(departures.promotionId, promotions.id))
      .where(and(inArray(departures.programId, ids), eq(departures.state, "publicado"))).orderBy(asc(departures.date)),
    db.select({ timezone: settings.timezone }).from(settings),
    linked(countries, programCountries),
    linked(categories, programCategories),
    linked(airlines, programAirlines),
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
    db.select({ programId: optionalTours.programId, name: optionalTours.name, body: optionalTours.body, amount: optionalTours.amount })
      .from(optionalTours).where(inArray(optionalTours.programId, ids)).orderBy(asc(optionalTours.position)),
    // 005 §11.2: one grouped query; `ids` are published only, so it needs no state filter (nor a cache of its own).
    getProgramCardImages(ids),
  ]);

  const names = (rows: { programId: string; name: string }[]) => {
    const of = byProgram(rows);
    return (id: string) => of(id).map((row) => row.name);
  };
  const [countryOf, categoryOf, airlineOf] = [countryRows, categoryRows, airlineRows].map(names);
  const departureOf = byProgram(departureRows.map(({ departure, promotion }) => ({ ...departure, promotion })));
  const [rateOf, supplementOf] = [rateRows, supplementRows].map(byProgram);
  const [dayOf, itemOf, hotelOf, tourOf] = [byProgram(dayRows), byProgram(itemRows), byProgram(hotelRows), byProgram(tourRows)];
  const clock = { timezone: config.timezone, now: now() };
  return published
    // ProgramRows types whole rows; serializeProgram reads only the columns selected above.
    .map(({ program, zone }) => ({ id: program.id, rows: {
      program, zone,
      countries: countryOf(program.id),
      categories: categoryOf(program.id),
      airlines: airlineOf(program.id),
      departures: departureOf(program.id),
      rates: rateOf(program.id),
      supplements: supplementOf(program.id),
      itinerary: dayOf(program.id),
      listItems: itemOf(program.id),
      hotels: hotelOf(program.id),
      optionalTours: tourOf(program.id),
    } as unknown as ProgramRows }))
    .map(({ id, rows }) => ({ id, program: serializeProgram(rows, clock) }))
    .filter(({ program }) => program.departures.length > 0)
    .map(({ id, program }) => ({ ...indexProgram(program), cardImage: cardImages.get(id) ?? null }));
}

/** R10: every term must match; a term that is an MTPE code (`10038`, `MTPE-10038`) also matches that exact program. */
const matchesTerms = (terms: string[]) => (entry: CatalogEntry) =>
  terms.every((term) => parseMtpe(term) === entry.program.code || entry.text.includes(term));

/** R11: the seven filters, combined with AND. Promotions in ProgramJson are already only the ones active today. */
function matchesFilters(program: ProgramJson, query: CatalogQuery): boolean {
  const { pais, zona, mes, duracion, categoria, promocion, crucero } = query;
  if (pais !== null && !program.countries.includes(pais)) return false;
  if (zona !== null && program.zone !== zona) return false;
  if (mes !== null && !program.departures.some((departure) => departure.date.startsWith(`${mes}-`))) return false;
  if (duracion !== null) {
    const [min, max] = CATALOG_DURATIONS[duracion];
    if (program.days < min || program.days > max) return false;
  }
  if (categoria !== null && !program.categories.includes(categoria)) return false;
  if (promocion !== null && !program.departures.some((departure) =>
    departure.promotion !== null && (promocion === "activas" || departure.promotion.label === promocion))) return false;
  return !crucero || program.isCruise;
}

const PRICE_LAST = Number.POSITIVE_INFINITY;
const SORT_KEYS: Record<CatalogSort, (program: ProgramJson) => string | number> = {
  proxima: (program) => program.departures[0].date,
  precio_asc: (program) => program.fromPrice ?? PRICE_LAST,
  precio_desc: (program) => -(program.fromPrice ?? -PRICE_LAST),
  duracion_asc: (program) => program.days,
};

const sorted = (values: string[]) => [...new Set(values.filter(isCatalogValue))].sort((a, b) => a.localeCompare(b, "es"));

/** R11: options derived only from the eligible catalog, so no option leads to a dead end. */
function facetsOf(programs: ProgramJson[]): CatalogFacetOptions {
  const departuresOf = programs.flatMap((program) => program.departures);
  return {
    countries: sorted(programs.flatMap((program) => program.countries)),
    zones: sorted(programs.flatMap((program) => (program.zone === null ? [] : [program.zone]))),
    months: [...new Set(departuresOf.map((departure) => departure.date.slice(0, 7)))].sort(),
    categories: sorted(programs.flatMap((program) => program.categories)),
    promotions: sorted(departuresOf.flatMap((departure) => (departure.promotion ? [departure.promotion.label] : []))),
    hasCruises: programs.some((program) => program.isCruise),
  };
}

/** Pure (R10–R13): applies q, filters, sort (ties by MTPE code) and pagination; facets cover the whole snapshot. */
export function filterCatalogSnapshot(snapshot: CatalogEntry[], query: CatalogQuery): CatalogPageResult {
  const terms = fold(query.q).split(/\s+/).map((term) => term.replace(/["“”«»]/g, "")).filter(Boolean);
  const key = SORT_KEYS[query.orden];
  const matches = snapshot.filter(matchesTerms(terms))
    .filter((entry) => matchesFilters(entry.program, query))
    .map((entry) => ({ entry, key: key(entry.program) }))
    .sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : a.entry.program.code - b.entry.program.code))
    .map((match) => match.entry);
  const total = matches.length;
  const totalPages = Math.ceil(total / CATALOG_PAGE_SIZE);
  const page = Math.min(query.pagina, Math.max(totalPages, 1));
  const current = matches.slice((page - 1) * CATALOG_PAGE_SIZE, page * CATALOG_PAGE_SIZE);
  return {
    items: current.map((entry) => entry.program),
    cardImages: Object.fromEntries(current.flatMap(({ program, cardImage }) => (cardImage ? [[program.code, cardImage]] : []))),
    total,
    catalogTotal: snapshot.length,
    page,
    totalPages,
    facets: facetsOf(snapshot.map((entry) => entry.program)),
  };
}

/** R9–R13: the page of the public catalog for Next.js `searchParams`. Errors propagate: the page shows R14's error state. */
export async function listPublishedCatalog(raw: RawCatalogParams): Promise<CatalogPageResult> {
  return filterCatalogSnapshot(await loadPublishedCatalogSnapshot(), parseCatalogParams(raw));
}
