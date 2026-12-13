import { FileText, Images, Video } from "lucide-react";
import type { ReactNode } from "react";
import { TextField, type GeneralData, type GeneralErrors } from "./general";

/** Dashed card for content that arrives with a later spec (010 images, 006 downloads). */
export function Placeholder({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return <div className="flex items-start gap-3 rounded-2xl border border-dashed border-mt-border-strong bg-mt-canvas p-4">
    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white text-mt-blue">{icon}</span>
    <div><h3 className="text-sm font-bold text-mt-ink">{title}</h3><p className="mt-0.5 text-xs text-mt-secondary">{text}</p></div>
  </div>;
}

/**
 * Section 3 «Galería, video y archivos» (brechas §1.3): the reel fields belong to the general form (`form="editor-general"`,
 * saved with section 1); images wait for the Biblioteca Visual (spec 010) and downloadable resources for spec 006.
 */
export default function Media({ data, errors, changed }: { data: GeneralData; errors?: GeneralErrors; changed?: () => void }) {
  return <div className="grid gap-6">
    <div className="grid gap-4 sm:grid-cols-2">
      <Placeholder icon={<Images className="size-4" aria-hidden="true" />} title="Imagen principal y galería"
        text="Llega con la Biblioteca Visual (spec 010)." />
      <Placeholder icon={<FileText className="size-4" aria-hidden="true" />} title="Recursos descargables"
        text="Word, PDF y redes llegan con las descargas (spec 006)." />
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
  </div>;
}
