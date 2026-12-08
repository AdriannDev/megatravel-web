import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import React, { Suspense } from "react";
import { CatalogFilters } from "../components/programs/catalog-filters";
import { ProgramCard } from "../components/programs/program-card";
import { HomeHeroBanner } from "../components/promo/home-hero-banner";
import { MegaBlogSection } from "../components/promo/mega-blog-section";
import { PromoBannerStrip } from "../components/promo/promo-banner-strip";
import { PromoPopup } from "../components/promo/promo-popup";
import { HeroBenefits } from "../components/public/hero-benefits";
import { PublicShell } from "../components/public/site-shell";
import { listPublishedCatalog } from "../lib/content/public-catalog";
import { buildCatalogHref, parseCatalogParams, type RawCatalogParams } from "../lib/content/public-catalog-params";
import { getAgencyConfig } from "../lib/content/public-detail";
import { getPublicActiveBanners } from "../lib/media/banners";
import { getPublicMegaBlogPosts } from "../lib/media/blog";

export const metadata: Metadata = { title: "Programas de viaje | Megatravel" };

type HomePageProps = { searchParams: Promise<RawCatalogParams> };

const grid = "grid min-w-0 grid-cols-1 gap-4 min-[481px]:grid-cols-2 xl:grid-cols-3";
const recoveryLink = "inline-flex min-h-11 min-w-11 items-center justify-self-start rounded-home-md bg-home-blue px-3 font-semibold text-white hover:bg-home-blue-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-home-navy";
const stateClass = "grid gap-3 rounded-home-lg border border-dashed border-home-border-strong bg-home-surface p-5";

const silhouettes = (
  <div aria-hidden="true" className={grid}>
    {[0, 1, 2].map((card) => (
      <div key={card} className="overflow-hidden rounded-home-card border border-home-border">
        <div className="aspect-square bg-home-border" />
        <div className="m-4 h-5 w-3/4 rounded-home-md bg-home-border" />
        <div className="m-4 h-4 w-1/2 rounded-home-md bg-home-border" />
      </div>
    ))}
  </div>
);

const loading = (
  <main id="home-catalog-loading" className="mx-auto grid w-[min(1320px,calc(100%-28px))] gap-4 font-home text-home-ink">
    {/* React's streamed HTML stays hidden without its script. Override Tailwind Preflight in the same layer. */}
    <noscript><style>{"@layer base{div[hidden]:has(> #home-catalog-document){display:contents!important}}body:has(#home-catalog-document) #home-catalog-loading{display:none}"}</style></noscript>
    <HeroBenefits />
    <p role="status" className="text-home-muted">Cargando programas de Megatravel…</p>
    {silhouettes}
  </main>
);

async function CatalogPage({ searchParams }: HomePageProps) {
  await connection();
  const raw = await searchParams;
  const query = parseCatalogParams(raw);
  const [catalog, agency, banners, posts] = await Promise.all([
    listPublishedCatalog(raw).catch(() => null),
    getAgencyConfig().catch(() => null),
    getPublicActiveBanners().catch(() => null),
    getPublicMegaBlogPosts().catch(() => null),
  ]);
  const hero = banners?.hero ?? [];
  const heroPreloadsImage = hero[0]?.media?.kind === "image";

  return (
    <div id="home-catalog-document" className="font-home">
      <PublicShell variant="home" contact={agency?.contact} legalNotice={agency?.legalNotice}>
        <HeroBenefits />
        <HomeHeroBanner banners={hero} />
        {catalog === null ? (
          <section id="catalogo" className={stateClass}>
            <h2 className="text-xl font-bold">El catálogo no está disponible en este momento</h2>
            <p>Intenta cargarlo nuevamente o contacta a tu ejecutivo comercial.</p>
            {/* A document navigation sends the retry to the server even at the current URL. */}
            <a className={recoveryLink} href={buildCatalogHref(query)}>Volver a intentar</a>
          </section>
        ) : catalog.catalogTotal === 0 ? (
          <section id="catalogo" className={stateClass}>
            <h2 className="text-xl font-bold">Por ahora no hay programas con salidas disponibles</h2>
            <Link className={recoveryLink} href="/" prefetch={false}>Volver a consultar</Link>
          </section>
        ) : (
          <CatalogFilters
            query={query}
            facets={catalog.facets}
            total={catalog.total}
            catalogTotal={catalog.catalogTotal}
            page={catalog.page}
            totalPages={catalog.totalPages}
            banner={<PromoBannerStrip banners={banners?.inicio_grilla ?? []} timezone={agency?.timezone} />}
            loading={silhouettes}
          >
            {catalog.total === 0 ? (
              <div className={stateClass}>
                <span aria-hidden="true" className="text-2xl text-home-navy">⌕</span>
                <h3 className="text-xl font-bold">No encontramos programas con estos filtros</h3>
                <p>Prueba con un intervalo de fechas más amplio o elimina un destino o promoción.</p>
                <Link className={recoveryLink} href="/">Limpiar filtros y explorar</Link>
              </div>
            ) : (
              <div className={query.vista === "lista" ? "grid min-w-0 gap-4" : grid}>
                {catalog.items.map((program, index) => {
                  const detailHref = `/programas/${program.code}`;
                  return <React.Fragment key={program.code}>
                    <ProgramCard program={program} detailHref={detailHref} variant="home" view={query.vista}
                      departuresHref={`${detailHref}#salidas`} image={catalog.cardImages?.[program.code] ?? null}
                      preload={index === 0 && !heroPreloadsImage} />
                    {index + 1 === Math.min(6, catalog.items.length) && !!banners?.rompetrafico.length &&
                      <div className="col-span-full"><PromoBannerStrip banners={banners.rompetrafico} timezone={agency?.timezone} /></div>}
                  </React.Fragment>;
                })}
              </div>
            )}
          </CatalogFilters>
        )}
        <MegaBlogSection posts={posts ?? []} />
      </PublicShell>
      <PromoPopup banners={banners?.popup ?? []} />
    </div>
  );
}

export default function HomePage({ searchParams }: HomePageProps) {
  return (
    <Suspense fallback={loading}>
      <CatalogPage searchParams={searchParams} />
    </Suspense>
  );
}
