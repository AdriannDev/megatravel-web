import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { connection } from "next/server";
import React, { cache, Suspense } from "react";
import { CatalogFilters } from "../components/programs/catalog-filters";
import { CatalogIcon } from "../components/programs/catalog-icons";
import { ProgramCard } from "../components/programs/program-card";
import { HomeHeroBanner } from "../components/promo/home-hero-banner";
import { MegaBlogSection } from "../components/promo/mega-blog-section";
import { PromoBannerStrip } from "../components/promo/promo-banner-strip";
import { PromoPopup } from "../components/promo/promo-popup";
import { HeroBenefits } from "../components/public/hero-benefits";
import { PublicShell } from "../components/public/site-shell";
import { homeCopy } from "../lib/content/home-copy";
import { HOME_DEMO_HREF, homeDemoBanners, homeDemoBlogPosts, homeDemoCatalog, isHomeDemoEnabled } from "../lib/content/home-demo";
import { listPublishedCatalog } from "../lib/content/public-catalog";
import { buildCatalogHref, hasCatalogFilters, parseCatalogParams, type RawCatalogParams } from "../lib/content/public-catalog-params";
import { getAgencyConfig } from "../lib/content/public-detail";
import { buildPublicMetadata, getPublicCanonicalUrl, getPublicPageAnalytics, serializeJsonLd } from "../lib/content/public-metadata";
import { isIndexableHost } from "../lib/content/public-origin";
import { buildPublicProgramPath } from "../lib/content/public-program-url";
import { getPublicActiveBanners } from "../lib/media/banners";
import { getPublicMegaBlogPosts } from "../lib/media/blog";
import { logServerError } from "../lib/log-server-error";

type HomePageProps = { searchParams: Promise<RawCatalogParams> };

const catalogKeys = Object.keys(parseCatalogParams({}));
const loadBanners = cache(() => getPublicActiveBanners().catch((error) => logServerError("getPublicActiveBanners", error, null)));

export async function generateMetadata({ searchParams }: HomePageProps): Promise<Metadata> {
  const [raw, requestHeaders] = await Promise.all([searchParams, headers()]);
  const [banners, catalog] = await Promise.all([loadBanners(), listPublishedCatalog({}).catch((error) => logServerError("listPublishedCatalog", error, null))]);
  const demo = isHomeDemoEnabled() && !catalog?.catalogTotal;
  const heroImages = (banners?.hero ?? []).map(({ media }) => media?.kind === "image" ? media : null);
  const cardImages = catalog?.items.map(({ code }) => catalog.cardImages?.[code]) ?? [];
  return buildPublicMetadata({
    title: "Megatravel",
    description: "Catálogo de programas de viaje para agencias. Consulta destinos, itinerarios y salidas disponibles en Megatravel.",
    path: "/",
    indexable: !demo && isIndexableHost(requestHeaders.get("host")) && !catalogKeys.some((key) => Object.hasOwn(raw, key)),
    images: [...heroImages, ...cardImages],
  });
}

// Prototype `.home-grid` (home.css:110,254,260,319): 3 columns, 2 up to 960 px, 1 up to 530 px.
const grid = "grid min-w-0 grid-cols-1 gap-3 min-[531px]:grid-cols-2 min-[961px]:grid-cols-3 min-[1141px]:gap-4";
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
  const [realCatalog, agency, realBanners, posts, requestHeaders] = await Promise.all([
    listPublishedCatalog(raw).catch((error) => logServerError("listPublishedCatalog", error, null)),
    getAgencyConfig().catch((error) => logServerError("getAgencyConfig", error, null)),
    loadBanners(),
    getPublicMegaBlogPosts().catch((error) => logServerError("getPublicMegaBlogPosts", error, null)),
    headers(),
  ]);
  // Local design review only: HOME_DEMO_CATALOG=1 fills an empty or unavailable catalog with fictitious programs.
  const demo = isHomeDemoEnabled() && !realCatalog?.catalogTotal;
  const catalog = demo ? homeDemoCatalog(raw) : realCatalog;
  const banners = demo ? {
    hero: realBanners?.hero.length ? realBanners.hero : homeDemoBanners.hero,
    fin_catalogo: realBanners?.fin_catalogo.length ? realBanners.fin_catalogo : homeDemoBanners.fin_catalogo,
    fin_catalogo_contador: realBanners?.fin_catalogo_contador.length ? realBanners.fin_catalogo_contador : homeDemoBanners.fin_catalogo_contador,
    rompetrafico: realBanners?.rompetrafico ?? [], popup: realBanners?.popup ?? [],
  } : realBanners;
  const blogDemo = isHomeDemoEnabled() && !posts?.length;
  const hero = banners?.hero ?? [];
  const showCatalogBanners = !hasCatalogFilters(query);
  const catalogBanners = banners ? [...banners.fin_catalogo, ...banners.fin_catalogo_contador] : [];
  const heroPreloadsImage = hero[0]?.media?.kind === "image";
  const canonicalUrl = getPublicCanonicalUrl("/");
  const organization = !demo && canonicalUrl ? serializeJsonLd({
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Megatravel",
    url: canonicalUrl,
    logo: `${canonicalUrl}megatravel-logo.png`,
  }) : null;
  const analytics = getPublicPageAnalytics(!demo && isIndexableHost(requestHeaders.get("host")),
    canonicalUrl ? { kind: "home", canonicalUrl } : null);
  const shell = { variant: "home" as const, contact: agency?.contact, analytics };

  return (
    <div id="home-catalog-document" className="font-home">
      {organization && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: organization }} />}
      <PublicShell {...shell}>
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
            rangeErrors={catalog.rangeErrors}
            total={catalog.total}
            catalogTotal={catalog.catalogTotal}
            page={catalog.page}
            totalPages={catalog.totalPages}
            banner={showCatalogBanners && <PromoBannerStrip banners={catalogBanners} timezone={agency?.timezone} />}
            loading={silhouettes}
          >
            {catalog.total === 0 ? (
              <div className="grid justify-items-center gap-[9px] rounded-[9px] border border-home-border bg-home-surface px-3.5 py-10 text-center text-home-muted">
                <CatalogIcon name="search" size={28} className="text-home-blue" />
                <h3 className="text-[17px] font-[740] text-home-ink">{!catalog.rangeErrors && (query.desde || query.hasta) ? "No hay salidas vigentes en esas fechas" : homeCopy.catalog.empty.title}</h3>
                <p>{homeCopy.catalog.empty.description}</p>
                <Link className={`${recoveryLink} mt-[7px] justify-self-center`} href="/">{homeCopy.catalog.empty.action}</Link>
              </div>
            ) : (
              <div className={query.vista === "lista" ? "grid min-w-0 gap-4" : grid}>
                {catalog.items.map((program, index) => {
                  const detailHref = demo ? HOME_DEMO_HREF : buildPublicProgramPath(program.code, program.title);
                  return <React.Fragment key={program.code}>
                    <ProgramCard program={program} detailHref={detailHref} variant="home" view={query.vista} demo={demo} whatsapp={agency?.contact?.whatsapp}
                      departuresHref={demo ? HOME_DEMO_HREF : `${detailHref}#salidas`} image={catalog.cardImages?.[program.code] ?? null}
                      preload={index === 0 && !heroPreloadsImage} />
                    {showCatalogBanners && index === 5 && catalog.items.length > 6 && !!banners?.rompetrafico.length &&
                      <div className="col-span-full"><PromoBannerStrip banners={banners.rompetrafico} timezone={agency?.timezone} /></div>}
                  </React.Fragment>;
                })}
              </div>
            )}
          </CatalogFilters>
        )}
        <MegaBlogSection posts={blogDemo ? homeDemoBlogPosts : posts ?? []} demo={blogDemo} />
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
