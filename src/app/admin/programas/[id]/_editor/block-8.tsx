import { Image as ImageIcon } from "lucide-react";
import { buttonPrimary } from "../../../_ui/styles";
import type { BlockEditing } from "./editor";
import { PassengerSlot, type SlotItem } from "./media-slots";

/** Section 8 «Experiencias de pasajeros» (spec 010 §2, D6, D8): photos of the Pasajeros folder with caption and order. */
export default function Block8({ items, editing }: { items: SlotItem[]; editing?: BlockEditing }) {
  return <PassengerSlot items={items} editing={editing} header={(count, open) =>
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0"><h3 className="text-sm font-extrabold text-mt-ink">Fotos de pasajeros ({count} fotos)</h3>
        <p className="mt-0.5 text-xs text-mt-muted">Sección «Así viajan los pasajeros de tus colegas». Selecciona desde la carpeta ordenada de Pasajeros.</p></div>
      {editing && <button type="button" className={`${buttonPrimary} shrink-0`} disabled={!open} onClick={open}>
        <ImageIcon className="size-3.5" aria-hidden="true" />Añadir desde Biblioteca (Pasajeros)</button>}
    </div>} />;
}
