import { Building2, Compass, Globe, Hotel, MapPin, Navigation, Plane, Ship, Users, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { verifySession } from "../../../../lib/auth/dal";
import { listCatalogItems, type CatalogKind } from "../../../../lib/content/catalogs";
import { can } from "../../../../lib/content/permissions";
import { listBannerMediaOptions } from "../../../../lib/media/banners";
import { publicMediaUrl } from "../../../../lib/media/storage";
import { listBookingItems, type BookingListKind } from "../../../../lib/operations/booking-lists";
import { logServerError } from "../../../../lib/log-server-error";
import { PageHeader } from "../../_ui/page-header";
import { BookingCatalog, CatalogEditor, SimpleCatalogList, type Item } from "../_catalogos/editor";

const tabs = [
  { slug: "paises", label: "Países y Ciudades", icon: Globe, kinds: ["country"] },
  { slug: "aerolineas", label: "Aerolíneas", icon: Plane, kinds: ["airline"] },
  { slug: "tours-opcionales", label: "Tours Opcionales", icon: Compass, kinds: ["tour"] },
  { slug: "zonas", label: "Zonas", icon: MapPin, kinds: ["zone"], alias: "destinos" },
  { slug: "origenes", label: "Orígenes", icon: Navigation, kinds: ["origin"] },
  { slug: "navieras", label: "Navieras", icon: Ship, kinds: ["cruiseLine"] },
  { slug: "categorias-de-hotel", label: "Categorías de hotel", icon: Hotel, kinds: ["hotelCategory"] },
  { slug: "agencias", label: "Agencias", icon: Building2, kinds: [], bookingKind: "agency" },
  { slug: "asesores", label: "Asesores", icon: Users, kinds: [], bookingKind: "advisor" },
] as const satisfies ReadonlyArray<{ slug: string; label: string; icon: LucideIcon; kinds: readonly CatalogKind[]; alias?: string; bookingKind?: BookingListKind }>;

const lists: Partial<Record<CatalogKind, [string, string]>> = {
  zone: ["Zonas", "zona"], origin: ["Orígenes", "origen"], cruiseLine: ["Navieras", "naviera"],
  hotelCategory: ["Categorías de hotel", "categoría de hotel"],
};
const KINDS = tabs.flatMap((tab) => tab.kinds as readonly CatalogKind[]);

export const instant = false;

export default async function CatalogPage({ params }: { params: Promise<{ tipo: string }> }) {
  const { role } = await verifySession();
  const { tipo } = await params;
  if (tipo === "configuracion") redirect("/admin/administracion");
  const tab = tabs.find((entry) => entry.slug === tipo || ("alias" in entry && entry.alias === tipo));
  if (!tab) notFound();
  const canWrite = can("taxonomies.write", role);
  const controls = { canWrite, canDelete: role === "administrador" };

  const [rows, media, bookingItems] = await Promise.all([
    Promise.all(KINDS.map(async (kind): Promise<Item[]> => kind === "airline"
      ? (await listCatalogItems(kind)).map(({ logoKey, ...item }) => ({ ...item, logoUrl: logoKey ? publicMediaUrl(logoKey) : null }))
      : listCatalogItems(kind))),
    tab.slug === "tours-opcionales" ? listBannerMediaOptions() : [],
    "bookingKind" in tab ? listBookingItems(tab.bookingKind) : [],
  ]).catch((error) => logServerError("loadAdminCatalog", error, [null, [], []] as const));
  const items = rows && Object.fromEntries(KINDS.map((kind, index) => [kind, rows[index]])) as Record<CatalogKind, Item[]>;
  const images = Object.fromEntries(media.map(({ id, url }) => [id, url]));

  return (
    <main className="grid gap-5 p-4 pb-12 sm:p-6">
      <PageHeader eyebrow="Datos Reutilizables del Panel" title="Catálogos Maestros" id="catalog-heading" readOnly={!canWrite}
        description={"bookingKind" in tab ? "Los cambios se aplican a todas las reservas y separaciones vinculadas." : "Todo lo que agregues aquí aparece inmediatamente disponible en el Editor de Programas (MTPE)."} />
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
      {!items ? <div className="grid justify-items-start gap-2">
        <p role="alert" className="text-sm text-rose-800">No se pudo cargar esta sección.</p>
        <Link href={`/admin/catalogos/${tipo}`} className="inline-flex min-h-11 items-center text-sm font-bold text-mt-blue underline">Reintentar</Link>
      </div> : "bookingKind" in tab
        ? <BookingCatalog key={tab.bookingKind} kind={tab.bookingKind} title={tab.label} items={bookingItems} canWrite={canWrite} />
        : tab.kinds.length === 1 && (tab.kinds[0] === "country" || tab.kinds[0] === "airline" || tab.kinds[0] === "tour")
        ? <CatalogEditor kind={tab.kinds[0]} label={tab.label} items={items[tab.kinds[0]]} images={images} {...controls} />
        : <div className={`grid gap-4 ${tab.kinds.length > 1 ? "lg:grid-cols-2" : ""}`}>
          {(tab.kinds as readonly CatalogKind[]).map((kind) => <SimpleCatalogList key={kind} kind={kind} title={lists[kind]![0]} noun={lists[kind]![1]}
            items={items[kind]} images={images} {...controls} />)}
        </div>}
    </main>
  );
}
