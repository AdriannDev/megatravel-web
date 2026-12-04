import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { verifySession } from "../../../../lib/auth/dal";
import { listCatalogItems, type CatalogKind } from "../../../../lib/content/catalogs";
import { PERMISSIONS } from "../../../../lib/content/permissions";
import { CatalogEditor } from "../_catalogos/editor";

const catalogs = [
  ["paises", "Países", "country"],
  ["aerolineas", "Aerolíneas", "airline"],
  ["categorias-de-hotel", "Categorías de hotel", "hotelCategory"],
  ["tours-opcionales", "Tours opcionales", "tour"],
  ["destinos", "Destinos", "zone"],
  ["categorias", "Categorías", "category"],
  ["origenes", "Orígenes", "origin"],
  ["navieras", "Navieras", "cruiseLine"],
] as const satisfies ReadonlyArray<readonly [string, string, CatalogKind]>;

export const instant = false;

export default async function CatalogPage({ params }: { params: Promise<{ tipo: string }> }) {
  const { role } = await verifySession();
  const { tipo } = await params;
  const catalog = catalogs.find(([slug]) => slug === tipo);
  if (!catalog) notFound();
  const [, label, kind] = catalog;
  const canWrite = PERMISSIONS["taxonomies.write"].some((allowed) => allowed === role);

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
        <CatalogRows kind={kind} label={label} canWrite={canWrite} canDelete={role === "administrador"} />
      </Suspense>
    </main>
  );
}

async function CatalogRows(props: { kind: CatalogKind; label: string; canWrite: boolean; canDelete: boolean }) {
  const items = await listCatalogItems(props.kind).catch(() => null);
  return <CatalogEditor {...props} items={items} />;
}
