import { Video } from "lucide-react";
import type { ReactNode } from "react";
import type { DownloadKind, ProgramDownload } from "../../../../../lib/media/downloads";
import Downloads from "./downloads";
import type { BlockEditing } from "./editor";
import { TextField, type GeneralData, type GeneralErrors } from "./general";
import { GallerySlot, SingleSlot, type ProgramMediaSlots } from "./media-slots";

/** Dashed card for content that arrives with a later spec. */
export function Placeholder({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return <div className="flex items-start gap-3 rounded-2xl border border-dashed border-mt-border-strong bg-mt-canvas p-4">
    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white text-mt-blue">{icon}</span>
    <div><h3 className="text-sm font-bold text-mt-ink">{title}</h3><p className="mt-0.5 text-xs text-mt-secondary">{text}</p></div>
  </div>;
}

export const NO_MEDIA: ProgramMediaSlots = { hero: [], card: [], gallery: [], passenger: [] };

/**
 * Section 3 «Galería, video y archivos» (spec 010 §2): hero and gallery are slot groups saved with their «Guardar» (D13);
 * the reel fields belong to the general form (`form="editor-general"`, saved with section 1); downloads save on their own.
 * `editing` comes with `program_media.write`; `changed` with `programs.write` (reel).
 */
export default function Media({ data, errors, changed, media = NO_MEDIA, downloads = {}, programId, editing }: {
  data: GeneralData; errors?: GeneralErrors; changed?: () => void; media?: ProgramMediaSlots;
  downloads?: Partial<Record<DownloadKind, ProgramDownload>>; programId: string; editing?: BlockEditing;
}) {
  return <div className="grid gap-6">
    <div className="grid gap-5 lg:grid-cols-12">
      <div className="lg:col-span-5"><SingleSlot slot="hero" items={media.hero} label="Imagen principal del detalle" editing={editing} /></div>
      <div className="lg:col-span-7"><GallerySlot items={media.gallery} editing={editing} /></div>
    </div>
    <fieldset className="grid min-w-0 gap-4 rounded-2xl border border-mt-border bg-mt-canvas p-4">
      <legend className="flex items-center gap-1.5 px-1 text-xs font-extrabold tracking-wider text-mt-blue uppercase">
        <Video className="size-3.5" aria-hidden="true" />Reel del programa</legend>
      {changed ? <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="reelUrl" data={data} errors={errors} form="editor-general" changed={changed} />
        <TextField name="reelCaption" data={data} errors={errors} form="editor-general" changed={changed} wide />
      </div> : <dl className="grid gap-4 text-sm sm:grid-cols-2">
        {([["Enlace del reel", data.reelUrl], ["Texto del reel", data.reelCaption]] as const).map(([text, value]) =>
          <div key={text} className="wrap-anywhere"><dt className="text-xs font-bold text-mt-secondary">{text}</dt>
            <dd className="mt-0.5 text-mt-ink">{value || "Sin datos"}</dd></div>)}
      </dl>}
    </fieldset>
    <Downloads programId={programId} items={downloads} editing={editing} />
  </div>;
}
