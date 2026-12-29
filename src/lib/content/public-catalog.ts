import { and, asc, eq, inArray } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import type { ProgramCardImage } from "../../components/programs/program-card";
import { getDb } from "../../db/client";
import {
  programs, zones, settings, departureOperations, departures, promotions, countries, programCountries, programZones, airlines,
  cruiseLines, programAirlines, programCardPromotions, programRates, supplements, itineraryDays, programListItems, programHotels, optionalTours, programOptionalTours, tourCatalog, programDownloads,
} from "../../db/schema";
import { getProgramCardImages } from "../media/program-media";
import { PUBLIC_CATALOG_TAG } from "./cache";
import { type ProgramJson, type ProgramRows, serializeProgram } from "./export";
import { safeHttpsUrl } from "./format";
import { parseMtpe } from "./mtpe";
import {
  CATALOG_PAGE_SIZE, type CatalogFacetOptions, type CatalogPageResult,
  type CatalogQuery, type CatalogSort, ACTIVE_PROMOTIONS, catalogRangeErrors, isCatalogValue, isReservedPromotion, NEW_PROMOTION, parseCatalogParams,
  PROGRAM_TIERS, type RawCatalogParams,
} from "./public-catalog-params";
import { isDepartureAvailable } from "./rules";
import { hoursSince } from "./time";

// Server-only. Spec 003 Parte 2 §6 (Board P4 option a): search and filters run in JS over a cached snapshot of the
// published catalog (≤ 300 programs, RNF-03); `unaccent` is not installed, so text is folded like editor.ts.

/** A public program, its normalized search words and its catalog card resources. */
export type CatalogEntry = { program: ProgramJson; words: string[]; cardImage?: ProgramCardImage | null; contentPortalUrl?: string | null; lastModified?: Date };

const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Index the assigned catalog fields. MTPE queries use the program's code directly. */
export function indexProgram(program: ProgramJson, airlineIatas: (string | null)[] = []): CatalogEntry {
  const fields = [
    ...program.cities, ...program.countries, ...program.zones, program.destination, program.title,
    ...program.airlines, ...airlineIatas, program.tier,
  ];
  const words = fold(fields.join(" ")).match(/[\p{L}\p{N}]+/gu) ?? [];
  return { program, words: [...new Set(words)] };
}

/** Current instant, read through time.ts (the only module that reads the clock, spec 002 §6). */
const now = () => new Date(Math.round(hoursSince(new Date(0)) * 3_600_000));

// R18 and 007 R3: only the columns needed for public content, joins and the saved revision date.
const PROGRAM_COLUMNS = {
  id: programs.id, mtpeCode: programs.mtpeCode, title: programs.title, days: programs.days, nights: programs.nights,
  cities: programs.cities, origin: programs.origin, destination: programs.destination, tier: programs.tier,
  flightLabelTyped: programs.flightLabelTyped, airRoute: programs.airRoute,
  bookingUrl: programs.bookingUrl, descriptionUrl: programs.descriptionUrl, hotelNotes: programs.hotelNotes,
  rateNotes: programs.rateNotes, supplementNotes: programs.supplementNotes, useGlobalConditions: programs.useGlobalConditions,
  embedUrl: programs.embedUrl, reelUrl: programs.reelUrl, reelCaption: programs.reelCaption,
  legalNotice: programs.legalNotice, relatedSubtitle: programs.relatedSubtitle,
  newBadgeEnabled: programs.newBadgeEnabled, newBadgeLabel: programs.newBadgeLabel,
  newBadgeEndsOn: programs.newBadgeEndsOn, updatedAt: programs.updatedAt,
};
const DEPARTURE_COLUMNS = {
  programId: departures.programId, date: departures.date, quota: departures.quota, quotaVisible: departures.quotaVisible,
  lastSeats: departures.lastSeats, lastSeatsThreshold: departureOperations.lastSeatsThreshold, priceDouble: departures.priceDouble,
  pricePrevious: departures.pricePrevious, priceCondition: departures.priceCondition, state: departures.state,
  retirementLeadDays: departures.retirementLeadDays, priority: departures.priority, updatedAt: departures.updatedAt,
};
const PROMOTION_COLUMNS = {
  id: promotions.id, label: promotions.label, color: promotions.color, style: promotions.style, design: promotions.design,
  startsOn: promotions.startsOn, endsOn: promotions.endsOn,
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
    program: PROGRAM_COLUMNS, cruiseLine: cruiseLines.name,
  }).from(programs)
    .leftJoin(cruiseLines, eq(programs.cruiseLineId, cruiseLines.id))
    .where(eq(programs.state, "publicado")).orderBy(asc(programs.mtpeCode));
  if (published.length === 0) return [];
  const ids = published.map(({ program }) => program.id);
  const priced = (table: typeof programRates) =>
    db.select({ programId: table.programId, label: table.label, amount: table.amount }).from(table)
      .where(inArray(table.programId, ids)).orderBy(asc(table.position));
  const [departureRows, [config], countryRows, zoneRows, airlineRows, dayRows, rateRows, supplementRows, itemRows,
    hotelRows, tourRows, sharedTourRows, cardPromotionRows, cardImages, portalRows] = await Promise.all([
    db.select({ departure: DEPARTURE_COLUMNS, promotion: PROMOTION_COLUMNS }).from(departures)
      .leftJoin(promotions, eq(departures.promotionId, promotions.id))
      .leftJoin(departureOperations, eq(departures.id, departureOperations.departureId))
      .where(and(inArray(departures.programId, ids), eq(departures.state, "publicado"))).orderBy(asc(departures.date)),
    db.select({ timezone: settings.timezone, defaultConditions: settings.defaultConditions, legalNotice: settings.legalNotice }).from(settings),
    db.select({ programId: programCountries.programId, name: countries.name }).from(programCountries)
      .innerJoin(countries, eq(programCountries.targetId, countries.id)).where(inArray(programCountries.programId, ids)).orderBy(asc(countries.name)),
    db.select({ programId: programZones.programId, name: zones.name }).from(programZones)
      .innerJoin(zones, eq(programZones.zoneId, zones.id)).where(inArray(programZones.programId, ids)).orderBy(programZones.position, zones.id),
    db.select({ programId: programAirlines.programId, name: airlines.name, iata: airlines.iata }).from(programAirlines)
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
    db.select({ programId: programDownloads.programId, url: programDownloads.externalUrl }).from(programDownloads)
      .where(and(inArray(programDownloads.programId, ids), eq(programDownloads.kind, "social"), eq(programDownloads.mode, "link"))),
  ]);

  const contentPortalById = new Map(portalRows.map(({ programId, url }) => [programId, safeHttpsUrl(url)]));
  const countryOf = byProgram(countryRows);
  const zonesOf = byProgram(zoneRows);
  const airlineOf = byProgram(airlineRows);
  const clock = { timezone: config.timezone, now: now() };
  const departureOf = byProgram(departureRows.map(({ departure, promotion }) => ({ ...departure, promotion })));
  const cardPromotionsOf = byProgram(cardPromotionRows);
  const [rateOf, supplementOf] = [rateRows, supplementRows].map(byProgram);
  const [dayOf, itemOf, hotelOf, tourOf] = [byProgram(dayRows), byProgram(itemRows), byProgram(hotelRows), byProgram([...tourRows, ...sharedTourRows].sort((a, b) => a.position - b.position))];
  return published
    .map(({ program, cruiseLine }) => {
      const programDepartures = departureOf(program.id);
      const rows: ProgramRows = {
        program, zones: zonesOf(program.id).map(({ name }) => name), cruiseLine,
        defaultConditions: config.defaultConditions, defaultLegalNotice: config.legalNotice,
        countries: countryOf(program.id).map(({ name }) => name),
        airlines: airlineOf(program.id).map(({ name }) => name),
        cardPromotions: cardPromotionsOf(program.id),
        departures: programDepartures,
        rates: rateOf(program.id),
        supplements: supplementOf(program.id),
        itinerary: dayOf(program.id),
        listItems: itemOf(program.id),
        hotels: hotelOf(program.id),
        optionalTours: tourOf(program.id),
      };
      const lastModified = programDepartures.reduce(
        (latest, departure) => departure.updatedAt > latest && isDepartureAvailable(departure, clock) ? departure.updatedAt : latest,
        program.updatedAt,
      );
      return { id: program.id, program: serializeProgram(rows, clock), lastModified };
    })
    .filter(({ program }) => program.departures.length > 0)
    .map(({ id, program, lastModified }) => ({
      ...indexProgram(program, airlineOf(id).map(({ iata }) => iata)),
      cardImage: cardImages.get(id) ?? null,
      contentPortalUrl: contentPortalById.get(id) ?? null,
      lastModified,
    }));
}

/** Exact words anywhere in the snapshot take precedence over prefixes for each query term. */
function matchesTerms(snapshot: CatalogEntry[], query: string) {
  // Keep explicit MTPE codes together, including codes entered with a space.
  const terms = fold(query).match(/mtpe(?:-|\s+)\d+(?![\p{L}\p{N}])|[\p{L}\p{N}]+/gu) ?? [];
  const checks = terms.map((term) => {
    const codeTerm = term.replace(/\s+/, "-");
    const code = parseMtpe(codeTerm);
    if (codeTerm.startsWith("mtpe-") || (code !== null && snapshot.some(({ program }) => program.code === code))) {
      return (entry: CatalogEntry) => entry.program.code === code;
    }
    if (snapshot.some(({ words }) => words.includes(term))) return (entry: CatalogEntry) => entry.words.includes(term);
    return (entry: CatalogEntry) => entry.words.some((word) => word.startsWith(term));
  });
  return (entry: CatalogEntry) => checks.every((check) => check(entry));
}

/** An empty group does not filter; otherwise one of its values must match (OR). */
const anyOf = <T>(selected: readonly T[], matches: (value: T) => boolean) => selected.length === 0 || selected.some(matches);

function matchesDeparture({ date, priceDouble }: ProgramJson["departures"][number], query: CatalogQuery): boolean {
  const { desde, hasta, mes, precioMin, precioMax } = query;
  return (!desde || date >= desde) && (!hasta || date <= hasta)
    && anyOf(mes, (month) => date.startsWith(`${month}-`))
    && (precioMin === undefined || priceDouble >= precioMin)
    && (precioMax === undefined || priceDouble <= precioMax);
}

function cardDepartureOf(departures: ProgramJson["departures"], query: CatalogQuery) {
  let card: NonNullable<CatalogPageResult["cardDepartures"]>[number] | undefined;
  for (const departure of departures) {
    if (!matchesDeparture(departure, query)) continue;
    card ??= { offer: departure, nextDate: departure.date };
    const { offer } = card;
    if (departure.priceDouble < offer.priceDouble
      || (departure.priceDouble === offer.priceDouble && departure.date < offer.date)) {
      card.offer = departure;
    }
    if (departure.date < card.nextDate) card.nextDate = departure.date;
  }
  return card;
}

/**
 * 017 D1: the groups combine with AND and the values of a group with OR. The snapshot includes only available departures.
 */
function matchesFilters(program: ProgramJson, query: CatalogQuery): boolean {
  const { departures } = program;
  return anyOf(query.zona, (value) => program.zones.includes(value))
    && anyOf(query.pais, (value) => program.countries.includes(value))
    && anyOf(query.aerolinea, (value) => program.airlines.includes(value))
    && anyOf(query.categoria, (value) => program.tier === value)
    && anyOf(query.promocion, (value) => (value === NEW_PROMOTION ? program.newBadge !== null : departures.some((departure) =>
      departure.promotion !== null && (value === ACTIVE_PROMOTIONS
        || (!isReservedPromotion(value) && (departure.promotion.id === value || departure.promotion.label === value))))))
    && anyOf(query.naviera, (value) => program.cruiseLine === value)
    && (!query.crucero || program.cruiseLine !== null);
}

const LAST = Number.POSITIVE_INFINITY;
/** Compared in order; the MTPE code breaks the remaining ties. */
const SORT_KEYS: Record<CatalogSort, (program: ProgramJson, offerPrice?: number) => (string | number)[]> = {
  destacados: (program) => [
    -program.departures.reduce((highest, departure) => Math.max(highest, departure.priority ?? 0), 0),
    program.departures[0].date,
  ],
  proxima: (program) => [program.departures[0].date],
  precio_asc: (program, offerPrice) => [offerPrice ?? program.fromPrice ?? LAST],
  precio_desc: (program, offerPrice) => [-(offerPrice ?? program.fromPrice ?? -LAST)],
  duracion_asc: (program) => [program.days],
};
const compareKeys = (a: (string | number)[], b: (string | number)[]) => {
  for (let index = 0; index < a.length; index++) {
    if (a[index] !== b[index]) return a[index] < b[index] ? -1 : 1;
  }
  return 0;
};

const sorted = (values: string[]) => [...new Set(values.filter(isCatalogValue))].sort((a, b) => a.localeCompare(b, "es"));

/** Facets derived from all eligible programs and departures in the snapshot. */
function facetsOf(programs: ProgramJson[]): CatalogFacetOptions {
  const departuresOf = programs.flatMap((program) => program.departures);
  const zoneCounts = new Map<string, number>();
  for (const program of programs) {
    for (const zone of new Set(program.zones)) {
      zoneCounts.set(zone, (zoneCounts.get(zone) ?? 0) + 1);
    }
  }
  const promotionsByLabel = new Map<string, CatalogFacetOptions["promotions"][number]>();
  let minPrice = Infinity;
  let maxPrice = -Infinity;
  for (const { promotion, priceDouble } of departuresOf) {
    minPrice = Math.min(minPrice, priceDouble);
    maxPrice = Math.max(maxPrice, priceDouble);
    if (!promotion) continue;
    const { id, label, style, design } = promotion;
    if (isCatalogValue(label) && !isReservedPromotion(label) && !promotionsByLabel.has(label)) {
      promotionsByLabel.set(label, { id, value: label, label, style, design });
    }
  }
  return {
    zones: sorted([...zoneCounts.keys()]).map((name) => ({ name, count: zoneCounts.get(name) ?? 0 })),
    countries: sorted(programs.flatMap((program) => program.countries)),
    months: [...new Set(departuresOf.map((departure) => departure.date.slice(0, 7)))].sort(),
    airlines: sorted(programs.flatMap((program) => program.airlines)),
    tiers: PROGRAM_TIERS.filter((tier) => programs.some((program) => program.tier === tier)),
    promotions: [
      ...(programs.some((program) => program.newBadge !== null)
        ? [{ id: null, value: NEW_PROMOTION, label: "Nuevo producto", style: "nuevo", design: null } as const] : []),
      ...[...promotionsByLabel.values()].sort((a, b) => a.label.localeCompare(b.label, "es")),
    ],
    cruiseLines: sorted(programs.flatMap((program) => (program.cruiseLine === null ? [] : [program.cruiseLine]))),
    price: minPrice < maxPrice ? { min: Math.floor(minPrice / 100) * 100, max: Math.ceil(maxPrice / 100) * 100 } : null,
  };
}

/** Pure (R10–R13): applies q, filters, sort (ties by MTPE code) and pagination; facets cover the whole snapshot. */
export function filterCatalogSnapshot(snapshot: CatalogEntry[], query: CatalogQuery): CatalogPageResult {
  const key = SORT_KEYS[query.orden];
  const rangeErrors = catalogRangeErrors(query);
  const filters = rangeErrors ? { ...query, desde: undefined, hasta: undefined } : query;
  const hasPrice = filters.precioMin !== undefined || filters.precioMax !== undefined;
  const hasDates = filters.desde || filters.hasta || filters.mes.length > 0;
  const matches = snapshot.filter(matchesTerms(snapshot, query.q))
    .filter((entry) => matchesFilters(entry.program, filters))
    .flatMap((entry) => {
      const { program } = entry;
      const cardDeparture = hasPrice ? cardDepartureOf(program.departures, filters) : undefined;
      if (hasPrice && !cardDeparture) return [];
      if (!hasPrice && hasDates && !program.departures.some((departure) => matchesDeparture(departure, filters))) return [];
      return [{ entry, cardDeparture, key: key(program, cardDeparture?.offer.priceDouble) }];
    })
    .sort((a, b) => compareKeys(a.key, b.key) || a.entry.program.code - b.entry.program.code);
  const total = matches.length;
  const totalPages = Math.ceil(total / CATALOG_PAGE_SIZE);
  const page = Math.min(query.pagina, Math.max(totalPages, 1));
  const current = matches.slice((page - 1) * CATALOG_PAGE_SIZE, page * CATALOG_PAGE_SIZE);
  return {
    items: current.map(({ entry }) => entry.program),
    cardImages: Object.fromEntries(current.flatMap(({ entry: { program, cardImage } }) => (cardImage ? [[program.code, cardImage]] : []))),
    cardContentPortalUrls: Object.fromEntries(current.flatMap(({ entry: { program, contentPortalUrl } }) =>
      (contentPortalUrl ? [[program.code, contentPortalUrl]] : []))),
    ...(hasPrice ? { cardDepartures: Object.fromEntries(current.flatMap(({ entry, cardDeparture }) =>
      (cardDeparture ? [[entry.program.code, cardDeparture]] : []))) } : {}),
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
