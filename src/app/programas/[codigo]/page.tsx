import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import React, { Suspense } from "react";
import { ProgramDetail } from "../../../components/programs/program-detail";
import { PublicShell } from "../../../components/public/site-shell";
import { getPublishedProgramDetail, parsePublicProgramCode } from "../../../lib/content/public-detail";
import { DetailFocus } from "./detail-focus";

export const metadata: Metadata = { title: "Detalle del programa | Megatravel" };

type Props = { params: Promise<{ codigo: string }> };

const catalogLink = "inline-flex min-h-11 min-w-11 items-center rounded text-web-brand underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-web-focus";

export default function ProgramPage({ params }: Props) {
  return <Suspense fallback={<PublicShell>
    <div className="grid gap-4">
      <p role="status" className="text-web-muted">Cargando programa…</p>
      <div aria-hidden="true" className="grid gap-4">
        <div className="h-9 w-full max-w-sm rounded-lg bg-web-border" />
        <div className="h-32 w-full rounded-lg bg-web-border" />
      </div>
    </div>
  </PublicShell>}>
    <PublishedProgram params={params} />
  </Suspense>;
}

async function PublishedProgram({ params }: Props) {
  const code = parsePublicProgramCode((await params).codigo);
  if (code === null) notFound();

  const detail = await getPublishedProgramDetail(code);
  if (!detail) notFound();

  const { program, agency, shareUrl, relatedPrograms, media, passengerPhotos } = detail;
  return <PublicShell contact={agency.contact} legalNotice={agency.legalNotice}>
    <div className="grid items-start md:flex md:flex-wrap md:justify-between md:gap-x-4 print:hidden">
      <nav aria-label="Ruta de navegación">
        <ol className="flex flex-wrap items-baseline gap-x-2 text-sm text-web-muted">
          <li><Link href="/" className={catalogLink}>Inicio</Link></li>
          {program.zone && <li><span aria-hidden="true" className="me-2">›</span>{program.zone}</li>}
          <li aria-current="page"><span aria-hidden="true" className="me-2">›</span>{program.title}</li>
        </ol>
      </nav>
      <Link href="/" className={`${catalogLink} w-fit text-sm`}>Volver al catálogo</Link>
    </div>
    <div className="-mx-4">
      <DetailFocus code={program.code} />
      <ProgramDetail program={program} contact={agency.contact} legalNotice={agency.legalNotice}
        shareUrl={shareUrl} relatedPrograms={relatedPrograms} media={media} passengerPhotos={passengerPhotos}
        showPendingActions={false} />
    </div>
  </PublicShell>;
}
