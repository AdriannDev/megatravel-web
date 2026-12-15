import { and, asc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import type { ProgramCardProps } from "../../components/programs/program-card";
import type { AgencyContact, PassengerPhoto, ProgramDetailMedia } from "../../components/programs/program-detail";
import { getDb } from "../../db/client";
import { airlines, countries, mediaAssets, programAirlines, programCountries, programOptionalTours, programRelated, programs, settings, tourCatalog } from "../../db/schema";
import { getPublicProgramDownloads } from "../media/downloads";
import { getProgramMedia } from "../media/program-media";
import { publicMediaUrl } from "../media/storage";
import { listProgramTours } from "./blocks";
import { PUBLIC_CATALOG_TAG, programTag } from "./cache";
import { getPublishedProgramWithDownloads, type ProgramJson } from "./export";
import { plain, safeHttpsUrl } from "./format";
import { parseMtpe } from "./mtpe";
import { type CatalogEntry, loadPublishedCatalogSnapshot } from "./public-catalog";
import type { AirlineDisplay, CatalogProgramDisplay, CountryDisplay } from "./public-catalog-params";

// Server-only. Spec 004 Parte 2 §6 (Board P5–P7 option a): data of the public route /programas/[codigo].

export type PublicAgencyConfig = {
  contact: AgencyContact;
  legalNotice: string | null;
  /** Public HTTPS base URL without trailing slash (e.g. "https://bloqueosmegatravel.pe"), or null when not configured. */
  siteUrl: string | null;
  /** IANA zone of the agency (`settings.timezone`) for catalog banner countdowns. */
  timezone: string;
};

export type PublishedProgramDetail = {
  program: ProgramJson;
  countries: (CountryDisplay & { flagUrl: string | null })[];
  airlines: AirlineDisplay[];
  optionalTours: (ProgramJson["optionalTours"][number] & { city: string | null; imageUrl: string | null })[];
  generalTermsUrl: string | null;
  agency: PublicAgencyConfig;
  shareUrl: string | null;
  relatedPrograms: (ProgramCardProps & { display?: CatalogProgramDisplay })[];
  /** 005 R14: images of the program, always set; empty slots hide their block in ProgramDetail (RF-09). */
  media: ProgramDetailMedia;
  passengerPhotos: PassengerPhoto[];
  downloads: Awaited<ReturnType<typeof getPublicProgramDownloads>>;
};

const RELATED_LIMIT = 8;

/** R15: same rule as GET /api/programas/[codigo], but strict: no prefix, spaces, sign, decimals or leading zero. */
export const parsePublicProgramCode = (raw: string): number | null => (/^[1-9]\d{0,9}$/.test(raw) ? parseMtpe(raw) : null);

const text = (value: string | null | undefined) => value?.trim() || null;
// R22: values that could break out of a mailto:/tel: link are dropped, never escaped into one.
const email = (value: string | undefined) => {
  const trimmed = text(value);
  return trimmed && /^[\w.+-]+@[a-z\d-]+(?:\.[a-z\d-]+)+$/i.test(trimmed) ? trimmed : null;
};
// Any control character (CR, LF, tab...) anywhere, even around the value, drops the phone: never a multi-line tel: link.
const phone = (value: string | undefined) => {
  const trimmed = value && /[\u0000-\u001f\u007f]/.test(value) ? null : text(value);
  return trimmed && /^\+?[\d ().-]{6,20}$/.test(trimmed) && /\d{6}/.test(trimmed.replace(/\D/g, "")) ? trimmed : null;
};

/** R17, R22: an https origin (optionally with a path), without credentials, query, fragment or trailing slash. */
function siteUrl(value: string | undefined): string | null {
  const href = safeHttpsUrl(text(value));
  if (!href) return null;
  const url = new URL(href);
  return url.search || url.hash ? null : `${url.origin}${url.pathname}`.replace(/\/+$/, "");
}

/** R17: WhatsApp and legal notice from the settings row; email, phone and public URL from optional env (P7 a). */
export async function getAgencyConfig(): Promise<PublicAgencyConfig> {
  "use cache";
  cacheTag(PUBLIC_CATALOG_TAG);
  cacheLife({ stale: 30, revalidate: 60, expire: 60 });
  const [row] = await getDb().select({ whatsapp: settings.whatsapp, legalNotice: settings.legalNotice, timezone: settings.timezone })
    .from(settings);
  return {
    contact: {
      whatsapp: text(row?.whatsapp),
      email: email(process.env.AGENCY_CONTACT_EMAIL),
      phone: phone(process.env.AGENCY_CONTACT_PHONE),
    },
    legalNotice: text(row?.legalNotice),
    siteUrl: siteUrl(process.env.NEXT_PUBLIC_SITE_URL),
    timezone: row?.timezone ?? "America/Lima",
  };
}

const nextDeparture = (program: ProgramJson) => program.departures[0].date;
const toCard = ({ program, cardImage, display }: CatalogEntry): PublishedProgramDetail["relatedPrograms"][number] => ({
  program, departuresHref: `/programas/${program.code}#salidas`, detailHref: `/programas/${program.code}`, image: cardImage ?? null, display,
});

/**
 * R16, R18: the program (available today in settings.timezone), the codes of its candidate related programs and, 005 R14,
 * its images. The internal id is read only for a published program, so drafts and retired ones never reach getProgramMedia.
 */
async function getProgramDetailRecord(code: number) {
  "use cache";
  cacheTag(PUBLIC_CATALOG_TAG, programTag(code));
  cacheLife({ stale: 30, revalidate: 60, expire: 60 });
  const own = await getPublishedProgramWithDownloads(code);
  if (!own) return null;
  const { program, downloads } = own;
  const db = getDb();
  const [{ media, cardImage, passengerPhotos }, manual, countryRows, airlineRows, tours, images, [config]] = await Promise.all([
    getProgramMedia(own.id),
    db.select({ code: programs.mtpeCode }).from(programRelated).innerJoin(programs, eq(programRelated.relatedId, programs.id))
      .where(eq(programRelated.programId, own.id)).orderBy(asc(programRelated.position)),
    db.select({ name: countries.name, iso2: countries.iso2 }).from(programCountries)
      .innerJoin(countries, eq(programCountries.targetId, countries.id)).where(eq(programCountries.programId, own.id)).orderBy(asc(countries.name)),
    db.select({ name: airlines.name, iata: airlines.iata, logoKey: airlines.logoKey, logoBg: airlines.logoBg }).from(programAirlines)
      .innerJoin(airlines, eq(programAirlines.targetId, airlines.id)).where(eq(programAirlines.programId, own.id)).orderBy(asc(airlines.name)),
    listProgramTours(own.id),
    db.select({ id: mediaAssets.id, key: mediaAssets.objectKey }).from(programOptionalTours)
      .innerJoin(tourCatalog, eq(programOptionalTours.tourId, tourCatalog.id))
      .innerJoin(mediaAssets, eq(tourCatalog.mediaAssetId, mediaAssets.id))
      .where(and(eq(programOptionalTours.programId, own.id), eq(mediaAssets.kind, "image"))),
    db.select({ generalTermsUrl: settings.generalTermsUrl }).from(settings),
  ]);
  const imageUrls = new Map(images.map(({ id, key }) => [id, key ? publicMediaUrl(key) : null]));
  return {
    program, manualCodes: manual.map((row) => row.code), media: cardImage ? { ...media, cardImage } : media, passengerPhotos, downloads,
    countries: countryRows.map(({ name, iso2 }) => ({ name: plain(name), iso2, flagUrl: null })),
    airlines: airlineRows.map(({ name, iata, logoKey, logoBg }) => ({ name: plain(name), iata, logoUrl: logoKey ? publicMediaUrl(logoKey) : null, logoBg })),
    optionalTours: tours.map(({ name, body, amount, city, mediaAssetId }) => ({
      name: plain(name), body: plain(body), amount: amount === null ? null : Number(amount),
      city: city === null ? null : plain(city), imageUrl: mediaAssetId ? imageUrls.get(mediaAssetId) ?? null : null,
    })),
    generalTermsUrl: safeHttpsUrl(config?.generalTermsUrl),
  };
}

/**
 * R16, R18, R20: a published program with at least one departure available today (settings.timezone), or null for
 * notFound(). Not cached itself: it joins sibling cache entries (each ≤ 60 s), so the snapshot that decides which
 * related programs are available is never frozen inside the per-program entry (R20, RNF-07: ≤ 60 s after the day
 * changes). Related programs are resolved in memory against that snapshot (RF-04, no N+1).
 */
export async function getPublishedProgramDetail(code: number): Promise<PublishedProgramDetail | null> {
  // The snapshot is requested first: it must never be awaited inside getProgramDetailRecord's cache entry.
  const [snapshot, record, agency] = await Promise.all([
    loadPublishedCatalogSnapshot(), getProgramDetailRecord(code), getAgencyConfig(),
  ]);
  if (!record) return null;
  const { manualCodes, ...detail } = record;
  const { program } = detail;
  // The snapshot already holds only published programs with a departure available today (RF-04), with their card image.
  const available = new Map(snapshot.map((entry) => [entry.program.code, entry]));
  const others = (codes: number[]) =>
    codes.filter((other) => other !== code).flatMap((other) => available.get(other) ?? []);
  const related = manualCodes.length > 0
    ? others(manualCodes)
    : snapshot.filter(({ program: peer }) => peer.code !== code && peer.zones.some((zone) => program.zones.includes(zone)))
      .sort((a, b) => nextDeparture(a.program).localeCompare(nextDeparture(b.program)) || a.program.code - b.program.code);
  return {
    ...detail,
    agency,
    shareUrl: agency.siteUrl ? `${agency.siteUrl}/programas/${program.code}` : null,
    relatedPrograms: related.slice(0, RELATED_LIMIT).map(toCard),
  };
}
