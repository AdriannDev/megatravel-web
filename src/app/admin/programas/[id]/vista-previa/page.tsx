import Link from "next/link";
import { Suspense } from "react";
import { ProgramCard } from "../../../../../components/programs/program-card";
import { ProgramDetail } from "../../../../../components/programs/program-detail";
import { verifySession } from "../../../../../lib/auth/dal";
import { previewProgram } from "../../../../../lib/content/editor";
import type { ProgramJson } from "../../../../../lib/content/export";
import { formatMtpe } from "../../../../../lib/content/mtpe";
import { getProgramMedia } from "../../../../../lib/media/program-media";

// The browser must receive the detail targets with its initial HTML to follow the card's fragment links.
export const instant = false;

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ vista?: string | string[] }>;
};

const link = "inline-flex min-h-11 min-w-11 items-center rounded-lg px-3 font-semibold hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cms-focus";
const tab = `${link} border border-cms-border bg-cms-surface text-cms-ink aria-[current=page]:border-cms-primary aria-[current=page]:bg-cms-primary aria-[current=page]:text-cms-on-primary`;

export default async function PreviewPage({ params, searchParams }: Props) {
  const { role } = await verifySession();
  const readOnly = role === "marketing";
  const [{ id }, { vista }] = await Promise.all([params, searchParams]);
  const preview = previewProgram(id)
    .then(async (program) => program && { program, ...await getProgramMedia(id) })
    .catch(() => undefined);

  return <main className="min-w-0">
    {vista === "detalle" ? <ProgramPreview id={id} detail preview={await preview} readOnly={readOnly} /> :
      <Suspense fallback={<div role="status" className="grid gap-4 p-4">
        <span>Cargando vista previa</span>
        <div aria-hidden="true" className="aspect-square w-full max-w-sm rounded-lg bg-cms-surface" />
      </div>}>
        <CataloguePreview id={id} preview={preview} readOnly={readOnly} />
      </Suspense>}
  </main>;
}

type PreviewData = ({ program: ProgramJson } & Awaited<ReturnType<typeof getProgramMedia>>) | null | undefined;

async function CataloguePreview({ id, preview, readOnly }: { id: string; preview: Promise<PreviewData>; readOnly: boolean }) {
  return <ProgramPreview id={id} detail={false} preview={await preview} readOnly={readOnly} />;
}

function ProgramPreview({ id, detail, preview, readOnly }: { id: string; detail: boolean; preview: PreviewData; readOnly: boolean }) {
  const editorHref = `/admin/programas/${encodeURIComponent(id)}`;
  const cardHref = `${editorHref}/vista-previa`;
  const detailHref = `${cardHref}?vista=detalle`;

  if (preview === undefined) return <div className="p-4">
    <p role="status">No se pudo cargar esta sección</p>
    <a className={`${link} underline`} href={detail ? detailHref : cardHref}>Reintentar</a>
    <Link className={`${link} underline`} href={editorHref}>Volver al editor</Link>
  </div>;
  if (!preview) return <div className="p-4">
    <h1>No encontramos este programa</h1>
    <Link className={`${link} underline`} href="/admin/programas">Volver a Programas</Link>
  </div>;

  const { program, cardImage, media, passengerPhotos } = preview;
  const PreviewHeading = detail ? "p" : "h1";
  return <>
    <header className="grid gap-2 p-4 print:hidden">
      <p className="font-semibold">{formatMtpe(program.code)}</p>
      <div className="flex flex-wrap items-baseline gap-2">
        <PreviewHeading className="text-xl font-semibold">Vista previa</PreviewHeading>
        {readOnly && <span className="text-sm text-cms-muted">Solo lectura</span>}
      </div>
      <nav aria-label="Vista previa" className="flex flex-wrap gap-2">
        <Link className={tab} href={cardHref} aria-current={!detail ? "page" : undefined}>Card del catálogo</Link>
        <Link className={tab} href={detailHref} aria-current={detail ? "page" : undefined}>Detalle del programa</Link>
        <Link className={`${link} underline`} href={editorHref}>Volver al editor</Link>
      </nav>
    </header>
    {detail ? <ProgramDetail program={program} media={media} passengerPhotos={passengerPhotos} shareUrl={null} showPendingActions /> :
      <div className="p-4 pt-0">
        <div className="max-w-sm">
          <ProgramCard program={program} image={cardImage} departuresHref={`${detailHref}#salidas`} detailHref={`${detailHref}#detalle-programa`} />
        </div>
      </div>}
  </>;
}
