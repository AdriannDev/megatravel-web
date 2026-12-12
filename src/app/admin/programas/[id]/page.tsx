import Link from "next/link";
import { Suspense } from "react";
import { verifySession } from "../../../../lib/auth/dal";
import { listDepartures, listPromotions } from "../../../../lib/content/board";
import { listCatalogItems } from "../../../../lib/content/catalogs";
import { completeness } from "../../../../lib/content/completeness";
import { getProgramForEditor } from "../../../../lib/content/editor";
import { can } from "../../../../lib/content/permissions";
import Departures from "./_editor/departures";
import Editor from "./_editor/editor";

type Props = { params: Promise<{ id: string }> };
export default function EditorPage({ params }: Props) {
  return <main className="grid min-w-0 gap-4 p-4">
    <Suspense fallback={<p role="status" className="min-h-24 rounded-lg bg-cms-surface p-4">Cargando</p>}>
      <ProgramEditor params={params} />
    </Suspense>
  </main>;
}

async function ProgramEditor({ params }: Props) {
  const { role } = await verifySession();
  const { id } = await params;
  const failure = <p role="status">No se pudo cargar esta sección <a className="underline" href={`/admin/programas/${encodeURIComponent(id)}`}>Reintentar</a></p>;
  const data = await getProgramForEditor(id).catch(() => undefined);
  if (data === undefined) return failure;
  if (!data) return <><h1>No encontramos este programa</h1><Link className="min-h-11 underline" href="/admin/programas">Volver a Programas</Link></>;
  const canEdit = can("programs.write", role);
  const canAssign = can("promotions.assign", role);
  const { program, zones, cruiseLine, countries, destination, category, airlines, cardPromotions, defaultConditions } = data;
  const catalogKinds = ["zone", "destination", "category", "cruiseLine", "origin", "country", "airline"] as const;
  const sources = await Promise.all([
    listDepartures({ tab: "todas", q: String(program.mtpeCode) }), canEdit ? listPromotions() : [],
    canEdit ? Promise.all(catalogKinds.map(listCatalogItems)) : [],
    canEdit ? listCatalogItems("hotelCategory") : [],
    canEdit ? listCatalogItems("tour") : [],
  ]).catch(() => null);
  if (!sources) return failure;
  const [rows, promotions, [zoneOptions, destinationOptions, categoryOptions, cruiseLineOptions, origins, countryOptions, airlineOptions],
    hotelCategories, tourCatalog] = sources;
  const eligiblePromotions = new Map(data.departures.flatMap(({ state, promotion }) =>
    state !== "retirado" && promotion ? [[promotion.id, { id: promotion.id, name: promotion.name }] as const] : []));
  const catalogs = { zones: zoneOptions, destination: destinationOptions, category: categoryOptions, cruiseLine: cruiseLineOptions,
    origins, countries: countryOptions, airlines: airlineOptions,
    cardPromotions: canAssign ? Array.from(eligiblePromotions.values()) : undefined };
  const { title, mtpeCode, state, version, days, nights, cities, destinationId, categoryId, origin, cruiseLineId,
    airRoute, flightLabel, bookingUrl, descriptionUrl, reelUrl, reelCaption, newBadgeEnabled, newBadgeLabel, newBadgeEndsOn,
    useGlobalConditions, legalNotice, relatedSubtitle } = program;
  const general = { id: program.id, title, mtpeCode, state, version, days, nights, cities, destinationId, categoryId, origin, cruiseLineId,
    airRoute, flightLabel, bookingUrl, descriptionUrl, reelUrl, reelCaption, newBadgeEnabled, newBadgeLabel, newBadgeEndsOn,
    useGlobalConditions, legalNotice, relatedSubtitle, zones, destination, category, cruiseLine, countries, airlines, cardPromotions };
  const content = {
    includes: { items: data.listItems.map(({ kind, body }) => ({ kind, body })), embedUrl: program.embedUrl,
      defaultConditions, useGlobalConditions },
    itinerary: data.itinerary.map(({ day, title, body }) => ({ day, title, body })),
    prices: {
      hotels: data.hotels.map(({ country, city, hotel, hotelCategory }) => ({ country, city, hotel, hotelCategory })),
      rates: data.rates.map(({ label, amount }) => ({ label, amount })),
      supplements: data.supplements.map(({ label, amount }) => ({ label, amount })),
      hotelNotes: program.hotelNotes, rateNotes: program.rateNotes, supplementNotes: program.supplementNotes,
      categories: hotelCategories.map(({ name }) => name),
    },
    tours: {
      saved: data.optionalTours.map(({ name, body, amount }) => ({ name, body, amount })),
      shared: data.sharedTours.map(({ id, name, body, amount, city }) => ({ id, name, body, amount, city })),
      catalog: tourCatalog.map(({ id, name }) => ({ id, name })),
    },
    related: {
      programs: data.related.map(({ id, mtpeCode, title }) => ({ id, mtpeCode, title })),
    },
  };
  return <Editor key={program.id} general={general} canEdit={canEdit} canDelete={role === "administrador"}
    progress={completeness(data)} catalogs={catalogs} content={content}>
    <Departures rows={rows.filter((row) => row.program.id === program.id)} program={program}
      canEdit={canEdit} promotions={promotions.map(({ id, label }) => [id, label])} />
  </Editor>;
}
