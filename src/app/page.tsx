import type { Metadata } from "next";
import Link from "next/link";
import React, { Suspense } from "react";
import { CatalogFilters } from "../components/programs/catalog-filters";
import { ProgramCard } from "../components/programs/program-card";
import { HomeHeroBanner } from "../components/promo/home-hero-banner";
import { MegaBlogSection } from "../components/promo/mega-blog-section";
import { PromoBannerStrip } from "../components/promo/promo-banner-strip";
import { PromoPopup } from "../components/promo/promo-popup";
import { PublicShell } from "../components/public/site-shell";
import { listPublishedCatalog } from "../lib/content/public-catalog";
import { buildCatalogHref, parseCatalogParams, type RawCatalogParams } from "../lib/content/public-catalog-params";
import { getAgencyConfig } from "../lib/content/public-detail";
import { getPublicActiveBanners } from "../lib/media/banners";
import { getPublicMegaBlogPosts } from "../lib/media/blog";

export const metadata: Metadata = { title: "Programas de viaje | Megatravel" };

type HomePageProps = { searchParams: Promise<RawCatalogParams> };

const heading = <h1 className="text-3xl font-semibold">Programas de viaje</h1>;
const grid = "grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4";
const recoveryLink = "inline-flex min-h-11 min-w-11 items-center justify-self-start rounded-lg px-3 text-web-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-web-focus";

function CatalogLoading() {
  return (
    <PublicShell>
      <div className="grid gap-8">
        {heading}
        <div className="grid gap-4">
          <p role="status" className="text-web-muted">Buscando programas…</p>
          <div aria-hidden="true" className={grid}>
            {[0, 1, 2, 3].map((card) => (
              <div key={card} className="overflow-hidden rounded-lg border border-web-border">
                <div className="aspect-square bg-web-border" />
                <div className="grid gap-2 p-4">
                  <div className="h-5 w-3/4 rounded bg-web-border" />
                  <div className="h-4 w-1/2 rounded bg-web-border" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </PublicShell>
  );
}

async function CatalogPage({ searchParams }: HomePageProps) {
  const raw = await searchParams;
  const query = parseCatalogParams(raw);
  const [catalog, agency, banners, posts] = await Promise.all([
    listPublishedCatalog(raw).catch(() => null),
    getAgencyConfig().catch(() => null),
    getPublicActiveBanners().catch(() => null),
    getPublicMegaBlogPosts().catch(() => null),
  ]);
  const hero = banners?.hero ?? [];
  const heroPreloadsImage = hero[0]?.media.kind === "image";

  return (
    <PublicShell contact={agency?.contact} legalNotice={agency?.legalNotice}>
      <div className="grid gap-8">
        {heading}
        <HomeHeroBanner banners={hero} />
        {catalog === null ? (
          <section aria-labelledby="catalog-results" className="grid gap-4">
            <h2 id="catalog-results" className="text-xl font-semibold">Resultados</h2>
            <p>No pudimos cargar los programas</p>
            {/* A document navigation sends the retry to the server even at the current URL. */}
            <a className={recoveryLink} href={buildCatalogHref(query)}>Reintentar</a>
          </section>
        ) : catalog.catalogTotal === 0 ? (
          <div className="grid gap-4">
            <p>Por ahora no hay programas con salidas disponibles</p>
            <Link className={recoveryLink} href="/" prefetch={false}>Volver a consultar</Link>
          </div>
        ) : (
          <CatalogFilters
            query={query}
            facets={catalog.facets}
            total={catalog.total}
            catalogTotal={catalog.catalogTotal}
            page={catalog.page}
            totalPages={catalog.totalPages}
          >
            {catalog.total === 0 ? (
              <p>No encontramos programas con estos filtros</p>
            ) : (
              <>
                <PromoBannerStrip banners={banners?.inicio_grilla ?? []} timezone={agency?.timezone} />
                <div className={grid}>
                  {catalog.items.map((program, index) => {
                    const detailHref = `/programas/${program.code}`;
                    return <ProgramCard key={program.code} program={program} detailHref={detailHref}
                      departuresHref={`${detailHref}#salidas`} image={catalog.cardImages?.[program.code] ?? null}
                      preload={index === 0 && !heroPreloadsImage} />;
                  })}
                </div>
              </>
            )}
          </CatalogFilters>
        )}
        <PromoBannerStrip banners={banners?.rompetrafico ?? []} timezone={agency?.timezone} />
        <MegaBlogSection posts={posts ?? []} />
        {/* Spec 013: until T8 replaces PromoPopup, only popups with their own media (not texto without one or carrusel). */}
        <PromoPopup banners={(banners?.popup ?? []).flatMap(({ media, ...popup }) => (media ? [{ ...popup, media }] : []))} />
      </div>
    </PublicShell>
  );
}

export default function HomePage({ searchParams }: HomePageProps) {
  return (
    <Suspense fallback={<CatalogLoading />}>
      <CatalogPage searchParams={searchParams} />
    </Suspense>
  );
}
