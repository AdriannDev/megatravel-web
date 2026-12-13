import { Compass, Globe, Hotel, MapPin, Navigation, Plane, Settings, Ship, Tags, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { verifySession } from "../../../../lib/auth/dal";
import { listCatalogItems, type CatalogKind } from "../../../../lib/content/catalogs";
import { can } from "../../../../lib/content/permissions";
import { getContentSettings } from "../../../../lib/content/settings";
import { listBannerMediaOptions } from "../../../../lib/media/banners";
import { PageHeader } from "../../_ui/page-header";
import { CatalogEditor, SimpleCatalogList, type Item } from "../_catalogos/editor";
import SettingsEditor from "../_catalogos/settings";

/** Prototype tabs (`CatalogsView.tsx:119-126`) plus the two category tabs the web uses and Configuración (C12). */
const tabs = [
  { slug: "paises", label: "Países y Ciudades", icon: Globe, kinds: ["country"] },
  { slug: "aerolineas", label: "Aerolíneas", icon: Plane, kinds: ["airline"] },
  { slug: "tours-opcionales", label: "Tours Opcionales", icon: Compass, kinds: ["tour"] },
  { slug: "destinos", label: "Destinos y Zonas", icon: MapPin, kinds: ["destination", "zone"], alias: "zonas" },
  { slug: "origenes", label: "Orígenes", icon: Navigation, kinds: ["origin"] },
  { slug: "navieras", label: "Navieras", icon: Ship, kinds: ["cruiseLine"] },
  { slug: "categorias-de-hotel", label: "Categorías de hotel", icon: Hotel, kinds: ["hotelCategory"] },
  { slug: "categorias", label: "Categorías", icon: Tags, kinds: ["category"] },
  { slug: "configuracion", label: "Configuración", icon: Settings, kinds: [] },
] as const satisfies ReadonlyArray<{ slug: string; label: string; icon: LucideIcon; kinds: readonly CatalogKind[]; alias?: string }>;

const lists: Partial<Record<CatalogKind, [string, string]>> = {
  destination: ["Destinos", "destino"], zone: ["Zonas", "zona"], origin: ["Orígenes", "origen"], cruiseLine: ["Navieras", "naviera"],
  hotelCategory: ["Categorías de hotel", "categoría de hotel"], category: ["Categorías", "categoría"],
};
const KINDS = tabs.flatMap((tab) => tab.kinds as readonly CatalogKind[]);

export const instant = false;

export default async function CatalogPage({ params }: { params: Promise<{ tipo: string }> }) {
  const { role } = await verifySession();
  const { tipo } = await params;
  const tab = tabs.find((entry) => entry.slug === tipo || ("alias" in entry && entry.alias === tipo));
  if (!tab) notFound();
  const settings = tab.slug === "configuracion";
  const canWrite = can(settings ? "settings.write" : "taxonomies.write", role);
  const controls = { canWrite, canDelete: role === "administrador" };

  const [rows, media, values] = await Promise.all([
    Promise.all(KINDS.map((kind) => listCatalogItems(kind) as Promise<Item[]>)),
    tab.slug === "tours-opcionales" ? listBannerMediaOptions() : [],
    settings ? getContentSettings() : null,
  ]).catch(() => [null, [], null] as const);
  const items = rows && Object.fromEntries(KINDS.map((kind, index) => [kind, rows[index]])) as Record<CatalogKind, Item[]>;
  const images = Object.fromEntries(media.map(({ id, url }) => [id, url]));

  return (
    <main className="grid gap-5 p-4 pb-12 sm:p-6">
      <PageHeader eyebrow="Datos Reutilizables del CMS" title="Catálogos Maestros" id="catalog-heading" readOnly={!canWrite}
        description="Todo lo que agregues aquí aparece inmediatamente disponible en el Editor de Programas (MTPE)." />
      <nav aria-label="Tipos de catálogo" className="flex flex-wrap gap-2 border-b border-mt-border pb-3">
        {tabs.map(({ slug, label, icon: Icon, kinds }) => {
          const current = slug === tab.slug;
          const count = items && kinds.length ? kinds.reduce((sum, kind) => sum + items[kind].length, 0) : null;
          return <Link key={slug} href={`/admin/catalogos/${slug}`} aria-current={current ? "page" : undefined}
            className="group inline-flex min-h-11 items-center gap-2 rounded-xl border border-mt-border bg-white px-3.5 text-xs font-bold text-mt-secondary transition-colors hover:border-mt-blue aria-[current=page]:border-mt-blue aria-[current=page]:bg-mt-blue aria-[current=page]:text-white aria-[current=page]:shadow-xs">
            <Icon className="size-3.5" aria-hidden="true" />
            <span>{label}</span>
            {count !== null && <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-xs text-mt-secondary group-aria-[current=page]:bg-mt-blue-dark group-aria-[current=page]:text-white">
              <span className="sr-only">(</span>{count}<span className="sr-only"> elementos)</span></span>}
          </Link>;
        })}
      </nav>
      {!items || (settings && !values) ? <div className="grid justify-items-start gap-2">
        <p role="alert" className="text-sm text-rose-800">No se pudo cargar esta sección.</p>
        <Link href={`/admin/catalogos/${tipo}`} className="inline-flex min-h-11 items-center text-sm font-bold text-mt-blue underline">Reintentar</Link>
      </div> : settings && values ? <SettingsEditor canWrite={canWrite} values={{
        contactLabel: values.contactLabel, legalNotice: values.legalNotice, generalTermsUrl: values.generalTermsUrl, defaultConditions: values.defaultConditions,
        defaultHotelNotes: values.defaultHotelNotes, defaultRateNotes: values.defaultRateNotes, defaultSupplementNotes: values.defaultSupplementNotes,
      }} /> : tab.kinds.length === 1 && (tab.kinds[0] === "country" || tab.kinds[0] === "airline" || tab.kinds[0] === "tour")
        ? <CatalogEditor kind={tab.kinds[0]} label={tab.label} items={items[tab.kinds[0]]} images={images} {...controls} />
        : <div className={`grid gap-4 ${tab.kinds.length > 1 ? "lg:grid-cols-2" : ""}`}>
          {(tab.kinds as readonly CatalogKind[]).map((kind) => <SimpleCatalogList key={kind} kind={kind} title={lists[kind]![0]} noun={lists[kind]![1]}
            items={items[kind]} images={images} {...controls} />)}
        </div>}
    </main>
  );
}
