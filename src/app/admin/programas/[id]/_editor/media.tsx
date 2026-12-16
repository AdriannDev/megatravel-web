import type { DownloadKind, ProgramDownload } from "../../../../../lib/media/downloads";
import Downloads from "./downloads";
import type { BlockEditing } from "./editor";
import { GallerySlot, SingleSlot, type ProgramMediaSlots } from "./media-slots";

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
