import { and, eq, inArray } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "../../db/client";
import { mediaAssets, programs } from "../../db/schema";
import { getPublicProgramDownloads } from "../media/downloads";
import { getProgramMedia } from "../media/program-media";
import { publicMediaUrl } from "../media/storage";
import { listProgramTours } from "./blocks";
import { PUBLIC_CATALOG_TAG, programTag } from "./cache";
import type { ProgramJson, PublicPromotion } from "./export";
import { plain, safeHttpsUrl } from "./format";
import { type CatalogEntry, loadPublishedCatalogSnapshot } from "./public-catalog";
import { buildPublicProgramPath } from "./public-program-url";

export const PROGRAMS_API_SECTIONS = [
  "general", "salidas", "precios", "itinerario", "servicios", "condiciones", "hoteles", "tours", "medios", "documentos",
] as const;

type Section = (typeof PROGRAMS_API_SECTIONS)[number];
type Summary = { code: number; title: string; canonicalUrl: string; lastModified: string; fromPrice: number | null };
type Image = { url: string; alt: string };
type Documents = { wordUrl: string | null; pdfUrl: string | null; socialContentUrl: string | null; conditionsUrl: string | null };
type Tour = { name: string; body: string; amount: number | null; city: string | null; imageUrl: string | null };
type Resources = {
  optionalTours?: Tour[];
  media?: { coverImage: Image | null; gallery: Image[]; itineraryPhotos: (Image & { caption: string })[] };
  documents?: Documents;
};

export function projectProgramsApiSummary({ program, lastModified }: CatalogEntry, origin: string): Summary | null {
  if (!lastModified) return null;
  const { code, title, fromPrice } = program;
  return { code, title, canonicalUrl: `${origin}${buildPublicProgramPath(code, title)}`, lastModified: lastModified.toISOString(), fromPrice };
}

const promotion = (value: PublicPromotion) => ({ label: value.label, color: value.color, style: value.style, design: value.design });
const price = ({ label, amount }: ProgramJson["rates"][number]) => ({ label, amount });
const image = ({ url, alt }: Image) => ({ url, alt });

export function projectProgramsApiDetail(summary: Summary, program: ProgramJson, sections: readonly Section[], resources: Resources) {
  const { reel, newBadge, cornerPromotion } = program;
  const { media, documents } = resources;
  return {
    ...summary,
    ...(sections.includes("general") && {
      days: program.days, nights: program.nights, tier: program.tier, zones: program.zones,
      countries: program.countries, airlines: program.airlines, cities: program.cities, flightLabel: program.flightLabel,
      destination: program.destination, origin: program.origin, airRoute: program.airRoute, bookingUrl: program.bookingUrl,
      descriptionUrl: program.descriptionUrl, embedUrl: program.embedUrl, cruiseLine: program.cruiseLine,
      relatedSubtitle: program.relatedSubtitle,
      reel: reel && { url: reel.url, caption: reel.caption },
      newBadge: newBadge && { label: newBadge.label, endsOn: newBadge.endsOn },
      cornerPromotion: cornerPromotion && promotion(cornerPromotion), cardPromotions: program.cardPromotions.map(promotion),
    }),
    ...(sections.includes("salidas") && {
      departures: program.departures.map((row) => ({
        date: row.date, returnDate: row.returnDate, retirementDate: row.retirementDate, priceDouble: row.priceDouble,
        pricePrevious: row.pricePrevious, priceCondition: row.priceCondition, priority: row.priority, quota: row.quota,
        lastSeats: row.lastSeats, promotion: row.promotion && promotion(row.promotion),
      })),
    }),
    ...(sections.includes("precios") && {
      rates: program.rates.map(price), supplements: program.supplements.map(price),
      rateNotes: program.rateNotes, supplementNotes: program.supplementNotes,
    }),
    ...(sections.includes("itinerario") && { itinerary: program.itinerary.map(({ day, title, body }) => ({ day, title, body })) }),
    ...(sections.includes("servicios") && { includes: program.includes, excludes: program.excludes }),
    ...(sections.includes("condiciones") && { requirements: program.requirements, conditions: program.conditions, legalNotice: program.legalNotice }),
    ...(sections.includes("hoteles") && {
      hotels: program.hotels.map(({ country, city, hotel, category }) => ({ country, city, hotel, category })), hotelNotes: program.hotelNotes,
    }),
    ...(sections.includes("tours") && {
      optionalTours: resources.optionalTours?.map(({ name, body, amount, city, imageUrl }) => ({ name, body, amount, city, imageUrl })) ?? [],
    }),
    ...(sections.includes("medios") && {
      coverImage: media?.coverImage ? image(media.coverImage) : null,
      gallery: media?.gallery.map(image) ?? [],
      itineraryPhotos: media?.itineraryPhotos.map(({ url, alt, caption }) => ({ url, alt, caption })) ?? [],
    }),
    ...(sections.includes("documentos") && { documents: {
      wordUrl: documents?.wordUrl ?? null, pdfUrl: documents?.pdfUrl ?? null,
      socialContentUrl: documents?.socialContentUrl ?? null, conditionsUrl: documents?.conditionsUrl ?? null,
    } }),
  };
}

function resourceUrl(value: string | null | undefined, privateIds: string[]): string | null {
  const url = safeHttpsUrl(value);
  if (!url) return null;
  try {
    const decoded = decodeURIComponent(url).toLowerCase();
    return privateIds.some((id) => decoded.includes(id.toLowerCase())) ? null : url;
  } catch {
    return null;
  }
}

async function loadTours(programId: string): Promise<Tour[]> {
  const tours = await listProgramTours(programId);
  const ids = [...new Set(tours.flatMap(({ mediaAssetId }) => mediaAssetId ? [mediaAssetId] : []))];
  const images = ids.length === 0 ? [] : await getDb().select({ id: mediaAssets.id, key: mediaAssets.objectKey })
    .from(mediaAssets).where(and(inArray(mediaAssets.id, ids), eq(mediaAssets.kind, "image")));
  const keys = new Map(images.map(({ id, key }) => [id, key]));
  return tours.map(({ id, name, body, amount, city, mediaAssetId }) => {
    const key = mediaAssetId ? keys.get(mediaAssetId) : null;
    const imageUrl = key && mediaAssetId ? resourceUrl(publicMediaUrl(key), [programId, id, mediaAssetId]) : null;
    return { name: plain(name), body: plain(body), amount: amount === null ? null : Number(amount), city: city === null ? null : plain(city), imageUrl };
  });
}

type DownloadContext = Pick<ProgramJson, "conditions" | "legalNotice">;

async function loadResources(code: number, includeMedia: boolean, includeTours: boolean, download: DownloadContext | null) {
  "use cache";
  cacheTag(PUBLIC_CATALOG_TAG, programTag(code));
  cacheLife({ stale: 30, revalidate: 60, expire: 60 });
  const db = getDb();
  const [identity] = await db.select({ id: programs.id }).from(programs).where(and(eq(programs.mtpeCode, code), eq(programs.state, "publicado")));
  if (!identity) return null;
  const { id } = identity;
  const [media, tours, downloads] = await Promise.all([
    includeMedia ? getProgramMedia(id) : null,
    includeTours ? loadTours(id) : undefined,
    download ? getPublicProgramDownloads(id, { db, context: { code, eligible: true, ...download } }) : null,
  ]);
  return { id, media, tours, downloads };
}

export async function loadProgramsApiSummaries(origin: string): Promise<Summary[] | null> {
  const snapshot = await loadPublishedCatalogSnapshot();
  const items: Summary[] = [];
  for (const entry of snapshot) {
    const summary = projectProgramsApiSummary(entry, origin);
    if (!summary) return null;
    items.push(summary);
  }
  return items;
}

export async function loadProgramsApiDetail(code: number, origin: string, sections: readonly Section[]) {
  const snapshot = await loadPublishedCatalogSnapshot();
  const entry = snapshot.find(({ program }) => program.code === code);
  if (!entry) return { status: 404 } as const;
  const summary = projectProgramsApiSummary(entry, origin);
  if (!summary) return { status: 503 } as const;

  const includeMedia = sections.includes("medios");
  const includeTours = sections.includes("tours");
  const { conditions, legalNotice } = entry.program;
  const download = sections.includes("documentos") ? { conditions, legalNotice } : null;
  const resources: Resources = {};
  if (includeMedia || includeTours || download) {
    const found = await loadResources(code, includeMedia, includeTours, download);
    if (!found) return { status: 404 } as const;
    if (found.media) {
      const publicImage = <T extends Image>(item: T | null | undefined) => item && resourceUrl(item.url, [found.id]) ? item : null;
      const { media, cardImage } = found.media;
      resources.media = {
        coverImage: publicImage(media.heroImage) ?? publicImage(cardImage),
        gallery: media.gallery?.flatMap((item) => publicImage(item) ?? []) ?? [],
        itineraryPhotos: media.itineraryPhotos?.flatMap((item) => publicImage(item) ?? []) ?? [],
      };
    }
    resources.optionalTours = found.tours;
    if (found.downloads) {
      const { wordUrl, pdfUrl, socialContentUrl, conditionsUrl } = found.downloads;
      const documentUrl = (url: string | undefined, kind: string) =>
        url === `/programas/${code}/descargables/${kind}` ? `${origin}${url}` : resourceUrl(url, [found.id]);
      resources.documents = {
        wordUrl: documentUrl(wordUrl, "word"), pdfUrl: documentUrl(pdfUrl, "pdf"),
        socialContentUrl: resourceUrl(socialContentUrl, [found.id]), conditionsUrl: documentUrl(conditionsUrl, "condiciones"),
      };
    }
  }
  return { status: 200, detail: projectProgramsApiDetail(summary, entry.program, sections, resources) } as const;
}
