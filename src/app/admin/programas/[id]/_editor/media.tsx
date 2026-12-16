import type { ReactNode } from "react";
import type { DownloadKind, ProgramDownload } from "../../../../../lib/media/downloads";
import Downloads from "./downloads";
import type { BlockEditing } from "./editor";
import { GallerySlot, SingleSlot, type ProgramMediaSlots } from "./media-slots";

/** Dashed card for content that arrives with a later spec. */
export function Placeholder({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return <div className="flex items-start gap-3 rounded-2xl border border-dashed border-mt-border-strong bg-mt-canvas p-4">
    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white text-mt-blue">{icon}</span>
    <div><h3 className="text-sm font-bold text-mt-ink">{title}</h3><p className="mt-0.5 text-xs text-mt-secondary">{text}</p></div>
  </div>;
}

export const NO_MEDIA: ProgramMediaSlots = { hero: [], card: [], gallery: [], passenger: [] };

export default function Media({ media = NO_MEDIA, downloads = {}, programId, editing }: {
  media?: ProgramMediaSlots;
  downloads?: Partial<Record<DownloadKind, ProgramDownload>>; programId: string; editing?: BlockEditing;
}) {
  return <div className="grid gap-6">
    <div className="grid gap-5 lg:grid-cols-12">
      <div className="lg:col-span-5"><SingleSlot slot="hero" items={media.hero} label="Imagen principal del detalle" editing={editing} /></div>
      <div className="lg:col-span-7"><GallerySlot items={media.gallery} editing={editing} /></div>
    </div>
    <Downloads programId={programId} items={downloads} editing={editing} />
  </div>;
}
