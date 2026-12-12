import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { verifySession } from "../../../../lib/auth/dal";
import { listCatalogItems, type CatalogKind } from "../../../../lib/content/catalogs";
import { can } from "../../../../lib/content/permissions";
import { getContentSettings } from "../../../../lib/content/settings";
import { listBannerMediaOptions } from "../../../../lib/media/banners";
import { CatalogEditor } from "../_catalogos/editor";
import SettingsEditor from "../_catalogos/settings";

const catalogs = [
  ["paises", "Países", "country"],
  ["aerolineas", "Aerolíneas", "airline"],
  ["categorias-de-hotel", "Categorías de hotel", "hotelCategory"],
  ["tours-opcionales", "Tours opcionales", "tour"],
  ["destinos", "Destinos", "destination"],
  ["zonas", "Zonas", "zone"],
  ["categorias", "Categorías", "category"],
  ["origenes", "Orígenes", "origin"],
  ["navieras", "Navieras", "cruiseLine"],
  ["configuracion", "Configuración", "settings"],
] as const satisfies ReadonlyArray<readonly [string, string, CatalogKind | "settings"]>;

export const instant = false;

export default async function CatalogPage({ params }: { params: Promise<{ tipo: string }> }) {
  const { role } = await verifySession();
  const { tipo } = await params;
  const catalog = catalogs.find(([slug]) => slug === tipo);
  if (!catalog) notFound();
  const [, label, kind] = catalog;
  const canWrite = can(kind === "settings" ? "settings.write" : "taxonomies.write", role);

  return (
    <main className="grid gap-4 bg-cms-page p-4 font-sans text-cms-ink">
      <header className="flex flex-wrap items-center gap-2">
        <h1 id="catalog-heading" tabIndex={-1} className="text-xl font-semibold">{label}</h1>
        {!canWrite && <span className="text-sm text-cms-muted">Solo lectura</span>}
      </header>
      <nav aria-label="Tipos de catálogo" className="flex flex-wrap gap-2">
        {catalogs.map(([slug, name]) => (
          <Link key={slug} href={`/admin/catalogos/${slug}`} aria-current={slug === tipo ? "page" : undefined}
            className="inline-flex min-h-11 items-center rounded-lg px-2 hover:underline focus-visible:outline-2 focus-visible:outline-cms-focus aria-[current=page]:bg-cms-surface aria-[current=page]:font-semibold">{name}</Link>
        ))}
      </nav>
      <Suspense key={kind} fallback={<div role="status" className="rounded-lg bg-cms-surface p-4">Cargando</div>}>
        {kind === "settings" ? <SettingsRows canWrite={canWrite} /> :
          <CatalogRows kind={kind} label={label} canWrite={canWrite} canDelete={role === "administrador"} />}
      </Suspense>
    </main>
  );
}

async function CatalogRows(props: { kind: CatalogKind; label: string; canWrite: boolean; canDelete: boolean }) {
  const data = await Promise.all([listCatalogItems(props.kind), props.kind === "tour" ? listBannerMediaOptions() : []]).catch(() => null);
  const images = data?.[1].flatMap(({ id, title, kind }) => kind === "image" ? [{ id, title }] : []) ?? [];
  return <CatalogEditor {...props} items={data?.[0] ?? null} images={images} />;
}

async function SettingsRows({ canWrite }: { canWrite: boolean }) {
  const data = await getContentSettings().catch(() => null);
  if (!data) return <p role="alert">No se pudo cargar esta sección <Link href="/admin/catalogos/configuracion"
    className="inline-flex min-h-11 items-center underline focus-visible:outline-2 focus-visible:outline-cms-focus">Reintentar</Link></p>;
  const { contactLabel, legalNotice, generalTermsUrl, defaultConditions, defaultHotelNotes, defaultRateNotes, defaultSupplementNotes } = data;
  return <SettingsEditor canWrite={canWrite} values={{ contactLabel, legalNotice, generalTermsUrl, defaultConditions, defaultHotelNotes, defaultRateNotes, defaultSupplementNotes }} />;
}
