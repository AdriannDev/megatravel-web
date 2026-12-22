import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import React, { cache, Suspense } from "react";
import { ProgramDetail } from "../../../components/programs/program-detail";
import { PublicShell } from "../../../components/public/site-shell";
import type { ProgramJson } from "../../../lib/content/export";
import { safeHttpsUrl } from "../../../lib/content/format";
import { loadPublishedCatalogSnapshot } from "../../../lib/content/public-catalog";
import { getPublishedProgramDetail } from "../../../lib/content/public-detail";
import {
  buildPublicMetadata, getPublicCanonicalUrl, getPublicPageAnalytics, serializeJsonLd, unavailableProgramMetadata,
} from "../../../lib/content/public-metadata";
import { isIndexableHost } from "../../../lib/content/public-origin";
import { buildPublicProgramPath, parsePublicProgramSegment } from "../../../lib/content/public-program-url";
import { logServerError } from "../../../lib/log-server-error";
import { getPublicMegaBlogPosts } from "../../../lib/media/blog";
import { DetailFocus } from "./detail-focus";

type Props = { params: Promise<{ codigo: string }> };
const loadDetail = cache(getPublishedProgramDetail);

function describeProgram(program: ProgramJson): string {
  const summary = program.itinerary.map(({ body }) => body.replace(/\s+/g, " ").trim()).find(Boolean);
  if (summary) {
    const characters = [...summary];
    return characters.length <= 160 ? summary : `${characters.slice(0, 159).join("").replace(/\s+\S*$/, "")}…`;
  }
  const destination = program.destination ?? program.cities[0] ?? program.countries[0];
  const duration = `${program.days} ${program.days === 1 ? "día" : "días"}`;
  return `Programa de ${duration}${destination ? ` en ${destination}` : ""}. Consulta el itinerario y las salidas disponibles.`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const code = parsePublicProgramSegment((await params).codigo);
  if (code === null) return unavailableProgramMetadata;
  const [detail, requestHeaders] = await Promise.all([loadDetail(code), headers()]);
  if (!detail) return unavailableProgramMetadata;
  const { program, media } = detail;
  const hero = media.heroImage;
  const card = safeHttpsUrl(hero?.url) ? null
    : (await loadPublishedCatalogSnapshot()).find((entry) => entry.program.code === code)?.cardImage;

  return buildPublicMetadata({
    title: `${program.title} | Megatravel`,
    description: describeProgram(program),
    path: buildPublicProgramPath(code, program.title),
    indexable: isIndexableHost(requestHeaders.get("host")),
    images: [hero, card],
  });
}

export default function ProgramPage({ params }: Props) {
  // The fallback stays outside PublicShell: its footer reads the current year, which is only known at request time.
  return <Suspense fallback={
    <div id="program-loading" className="mx-auto grid min-h-screen w-[min(1320px,calc(100%-48px))] content-start gap-4 py-7 font-home">
      {/* React can stream the detail and its document links in separate hidden containers.
          Match Tailwind's base layer to override its important [hidden] rule without JavaScript. */}
      <noscript><style>{`
        body:has(#detalle) #program-loading { display: none }
        @layer base {
          div[hidden]:has(#detalle, [data-program-actions], #condiciones) { display: block !important }
        }
      `}</style></noscript>
      <p role="status" className="text-sm text-home-catalog-muted">Cargando programa…</p>
      <div aria-hidden="true" className="grid gap-4 motion-safe:animate-pulse">
        <div className="h-12 w-full max-w-xl rounded-home-lg bg-home-outline-hover" />
        <div className="aspect-[812/508] w-full max-w-[812px] rounded-home-xl bg-home-outline-hover" />
      </div>
    </div>
  }>
    <PublishedProgram params={params} />
  </Suspense>;
}

async function PublishedProgram({ params }: Props) {
  const code = parsePublicProgramSegment((await params).codigo);
  if (code === null) notFound();

  const [detail, posts] = await Promise.all([
    loadDetail(code),
    getPublicMegaBlogPosts().catch((error) => logServerError("getPublicMegaBlogPosts", error, [])),
  ]);
  if (!detail) notFound();
  await connection(); // request-time render, as the home: the shell footer reads the current year

  const { program, agency, ...rest } = detail;
  const canonicalUrl = getPublicCanonicalUrl(buildPublicProgramPath(code, program.title));
  const homeUrl = getPublicCanonicalUrl("/");
  const breadcrumbs = canonicalUrl && homeUrl ? serializeJsonLd({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Inicio", item: homeUrl },
      { "@type": "ListItem", position: 2, name: program.title, item: canonicalUrl },
    ],
  }) : null;
  const analytics = getPublicPageAnalytics(isIndexableHost((await headers()).get("host")),
    canonicalUrl ? { kind: "program", canonicalUrl, mtpe: program.code } : null);
  const shell = { variant: "detail" as const, contact: agency.contact, analytics };
  return <PublicShell {...shell}>
    {breadcrumbs && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: breadcrumbs }} />}
    <DetailFocus code={program.code} />
    <ProgramDetail program={program} contact={agency.contact} shareUrl={rest.shareUrl} relatedPrograms={rest.relatedPrograms} blogPosts={posts}
      media={rest.media} passengerPhotos={rest.passengerPhotos} countries={rest.countries} airlines={rest.airlines}
      optionalTours={rest.optionalTours} generalTermsUrl={rest.generalTermsUrl} downloads={rest.downloads} showPendingActions={false} />
  </PublicShell>;
}
