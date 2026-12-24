import Link from "next/link";
import { Suspense } from "react";
import { verifySession } from "../../../../lib/auth/dal";
import { listDepartures, listPromotions } from "../../../../lib/content/board";
import { listCatalogItems } from "../../../../lib/content/catalogs";
import { completeness } from "../../../../lib/content/completeness";
import { getProgramForEditor } from "../../../../lib/content/editor";
import { can } from "../../../../lib/content/permissions";
import { getContentSettings } from "../../../../lib/content/settings";
import { publicMediaUrl } from "../../../../lib/media/storage";
import { listBannerMediaOptions } from "../../../../lib/media/banners";
import { getProgramDownloads } from "../../../../lib/media/downloads";
import { getProgramMediaForEditor } from "../../../../lib/media/program-media";
import { logServerError } from "../../../../lib/log-server-error";
import Departures from "./_editor/departures";
import Editor from "./_editor/editor";

type Props = { params: Promise<{ id: string }>; searchParams?: Promise<{ seccion?: string | string[] }> };
export default function EditorPage({ params, searchParams }: Props) {
  return <main className="grid min-w-0 gap-4 px-4 sm:px-6">
    <Suspense fallback={<p role="status" className="mt-4 min-h-24 rounded-2xl border border-mt-border bg-white p-4 text-sm text-mt-secondary">Cargando</p>}>
      <ProgramEditor params={params} searchParams={searchParams} />
    </Suspense>
  </main>;
}

async function ProgramEditor({ params, searchParams }: Props) {
  const { role } = await verifySession();
  const { id } = await params;
  const { seccion } = await searchParams ?? {};
  const failure = <p role="status" className="mt-4 text-sm text-mt-secondary">No se pudo cargar esta sección <a className="inline-flex min-h-11 items-center font-bold text-mt-blue underline" href={`/admin/programas/${encodeURIComponent(id)}`}>Reintentar</a></p>;
  const data = await getProgramForEditor(id).catch((error) => logServerError("getProgramForEditor", error, undefined));
  if (data === undefined) return failure;
  if (!data) return <div className="mt-4 grid justify-items-start gap-2"><h1 className="text-lg font-extrabold text-mt-ink">No encontramos este programa</h1>
    <Link className="inline-flex min-h-11 items-center font-bold text-mt-blue underline" href="/admin/programas">Volver a Programas</Link></div>;
  const canEdit = can("programs.write", role);
  const canAssign = can("promotions.assign", role);
  const { program, zones, cruiseLine, countries, airlines, cardPromotions, defaultConditions } = data;
  const catalogKinds = ["zone", "cruiseLine", "origin", "country", "airline"] as const;
  const sources = await Promise.all([
    listDepartures({ tab: "todas", q: String(program.mtpeCode) }), canEdit ? listPromotions() : [],
    canEdit ? Promise.all(catalogKinds.map(listCatalogItems)) : [],
    canEdit ? listCatalogItems("hotelCategory") : [],
    canEdit ? listCatalogItems("tour") : [],
    canEdit ? getContentSettings() : null,
    canEdit || [...data.sharedTours, ...data.optionalTours].some(({ mediaAssetId }) => mediaAssetId) ? listBannerMediaOptions() : [],
    getProgramMediaForEditor(program.id), getProgramDownloads(program.id, { resolveAvailability: true }),
  ]).catch((error) => logServerError("loadProgramEditorSources", error, null));
  if (!sources) return failure;
  const [rows, promotions, [zoneOptions, cruiseLineOptions, origins, countryOptions, airlineOptions],
    hotelCategories, tourCatalog, settings, media, slots, downloads] = sources;
  const eligiblePromotions = new Map(data.departures.flatMap(({ state, promotion }) =>
    state !== "retirado" && promotion ? [[promotion.id, { id: promotion.id, name: promotion.name }] as const] : []));
  const catalogs = { zones: zoneOptions, cruiseLine: cruiseLineOptions,
    origins, countries: countryOptions, airlines: airlineOptions?.map((item) => {
      if (!("logoKey" in item)) return item;
      const { logoKey, ...airline } = item;
      return { ...airline, logoUrl: logoKey ? publicMediaUrl(logoKey) : null };
    }),
    cardPromotions: canAssign ? Array.from(eligiblePromotions.values()) : undefined };
  const { title, mtpeCode, state, version, days, nights, cities, destination, origin, cruiseLineId,
    airRoute, flightLabelTyped, bookingUrl, descriptionUrl, reelUrl, reelCaption, newBadgeEnabled, newBadgeLabel, newBadgeEndsOn,
    useGlobalConditions, legalNotice, relatedSubtitle } = program;
  const general = { id: program.id, title, mtpeCode, state, version, days, nights, cities, destination, origin, tier: program.tier, cruiseLineId,
    airRoute, flightLabel: flightLabelTyped, bookingUrl, descriptionUrl, reelUrl, reelCaption, newBadgeEnabled, newBadgeLabel, newBadgeEndsOn,
    useGlobalConditions, legalNotice, relatedSubtitle, zones, cruiseLine, countries, airlines, cardPromotions };
  const programRows = rows.filter((row) => row.program.id === program.id);
  const content = {
    departures: can("departures.write", role) ? programRows.map(({ date, priceDouble }) => ({ date, priceDouble })) : undefined,
    includes: { items: data.listItems.map(({ kind, body }) => ({ kind, body })), embedUrl: program.embedUrl,
      defaultConditions, useGlobalConditions },
    itinerary: data.itinerary.map(({ day, title, body }) => ({ day, title, body })),
    itineraryPhotos: slots.itinerary,
    prices: {
      hotels: data.hotels.map(({ country, city, hotel, hotelCategory }) => ({ country, city, hotel, hotelCategory })),
      rates: data.rates.map(({ label, amount }) => ({ label, amount })),
      supplements: data.supplements.map(({ label, amount }) => ({ label, amount })),
      hotelNotes: program.hotelNotes, rateNotes: program.rateNotes, supplementNotes: program.supplementNotes,
      categories: hotelCategories.map(({ name }) => name),
      defaults: settings ? { hotelNotes: settings.defaultHotelNotes, rateNotes: settings.defaultRateNotes,
        supplementNotes: settings.defaultSupplementNotes } : undefined,
    },
    tours: {
      saved: data.optionalTours.map(({ name, body, amount, mediaAssetId }) => ({ name, body, amount, mediaAssetId })),
      shared: data.sharedTours.map(({ id, name, body, amount, city, mediaAssetId }) => ({ id, name, body, amount, city, mediaAssetId })),
      catalog: tourCatalog.map(({ id, name, body, amount, city, mediaAssetId }) => ({ id, name, body, amount, city, mediaAssetId })),
      images: Object.fromEntries(media.map(({ id, url }) => [id, url])),
      canCreate: can("taxonomies.write", role),
    },
    related: {
      programs: data.related.map(({ id, mtpeCode, title }) => ({ id, mtpeCode, title })),
    },
    media: slots,
    downloads,
  };
  // Spec 010 B6: sections 3 and 8 measure the hero, the gallery and the passenger photos.
  const progress = completeness({ ...data, media: { hero: slots.hero.length > 0, gallery: slots.gallery.length, passengers: slots.passenger.length } });
  const canDelete = role === "administrador";
  const departureCan = { edit: can("departures.write", role), quota: can("operations.movements", role), promote: canAssign,
    publish: can("departures.state", role), remove: canDelete };
  return <Editor key={program.id} general={general} canEdit={canEdit} canEditMedia={can("program_media.write", role)} canDelete={canDelete}
    section={typeof seccion === "string" ? seccion : undefined} progress={progress} catalogs={catalogs} content={content}>
    <Departures rows={programRows} program={program}
      can={departureCan} promotions={promotions.map(({ id, label }) => [id, label])} />
  </Editor>;
}
