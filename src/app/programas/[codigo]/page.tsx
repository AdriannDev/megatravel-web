import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import React, { Suspense } from "react";
import { ProgramDetail } from "../../../components/programs/program-detail";
import { PublicShell } from "../../../components/public/site-shell";
import { getPublishedProgramDetail, parsePublicProgramCode } from "../../../lib/content/public-detail";
import { DetailFocus } from "./detail-focus";

export const metadata: Metadata = { title: "Detalle del programa | Megatravel" };

type Props = { params: Promise<{ codigo: string }> };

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
  const code = parsePublicProgramCode((await params).codigo);
  if (code === null) notFound();

  const detail = await getPublishedProgramDetail(code);
  if (!detail) notFound();
  await connection(); // request-time render, as the home: the shell footer reads the current year

  const { program, agency, ...rest } = detail;
  return <PublicShell variant="detail" contact={agency.contact} legalNotice={agency.legalNotice}>
    <DetailFocus code={program.code} />
    <ProgramDetail program={program} contact={agency.contact} shareUrl={rest.shareUrl} relatedPrograms={rest.relatedPrograms}
      media={rest.media} passengerPhotos={rest.passengerPhotos} countries={rest.countries} airlines={rest.airlines}
      optionalTours={rest.optionalTours} generalTermsUrl={rest.generalTermsUrl} downloads={rest.downloads} showPendingActions={false} />
  </PublicShell>;
}
