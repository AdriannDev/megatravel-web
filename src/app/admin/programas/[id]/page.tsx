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
  const { program, zone, cruiseLine, countries, categories, airlines } = data;
  const sources = await Promise.all([
    listDepartures({ tab: "todas", q: String(program.mtpeCode) }), canEdit ? listPromotions() : [],
    canEdit ? Promise.all((["zone", "cruiseLine", "origin", "country", "category", "airline"] as const).map(listCatalogItems)) : [],
    canEdit ? listCatalogItems("hotelCategory") : [],
    canEdit ? listCatalogItems("tour") : [],
  ]).catch(() => null);
  if (!sources) return failure;
  const [rows, promotions, catalogs, hotelCategories, tourCatalog] = sources;
  const { title, mtpeCode, state, version, days, nights, cities, zoneId, origin, cruiseLineId,
    airRoute, flightLabel, featuredLabel, meganetUrl, cafeUrl, newBadgeEnabled, newBadgeLabel, newBadgeEndsOn, featuredPriority } = program;
  const general = { id: program.id, title, mtpeCode, state, version, days, nights, cities, zoneId, origin, cruiseLineId,
    airRoute, flightLabel, featuredLabel, meganetUrl, cafeUrl, newBadgeEnabled, newBadgeLabel, newBadgeEndsOn, featuredPriority,
    zone, cruiseLine, countries, categories, airlines };
  const content = {
    includes: { items: data.listItems.map(({ kind, body }) => ({ kind, body })), embedUrl: program.embedUrl },
    itinerary: data.itinerary.map(({ day, title, body }) => ({ day, title, body })),
    prices: {
      hotels: data.hotels.map(({ country, city, hotel, hotelCategory }) => ({ country, city, hotel, hotelCategory })),
      rates: data.rates.map(({ label, amount }) => ({ label, amount })),
      supplements: data.supplements.map(({ label, amount }) => ({ label, amount })),
      notes: program.notesKeepInMind,
      categories: hotelCategories.map(({ name }) => name),
    },
    tours: {
      saved: data.optionalTours.map(({ name, body, amount }) => ({ name, body, amount })),
      catalog: tourCatalog.map(({ id, name, body, amount }) => ({ id, name, body, amount })),
    },
    related: {
      programs: data.related.map(({ id, mtpeCode, title }) => ({ id, mtpeCode, title })),
      conditions: program.notesConditions,
    },
  };
  return <Editor key={program.id} general={general} canEdit={canEdit} canDelete={role === "administrador"}
    progress={completeness(data)} catalogs={catalogs} content={content}>
    <Departures rows={rows.filter((row) => row.program.id === program.id)} program={program}
      canEdit={canEdit} promotions={promotions.map(({ id, label }) => [id, label])} />
  </Editor>;
}
