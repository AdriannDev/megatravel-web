import type { BlockEditing } from "./editor";
import { PhotoSlot, type SlotItem } from "./media-slots";

/** Section 8 «Experiencias de pasajeros» (spec 010 §2, D6, D8): photos of the Pasajeros folder with caption and order. */
export default function Block8({ items, editing }: { items: SlotItem[]; editing?: BlockEditing }) {
  return <PhotoSlot slot="passenger" items={items} editing={editing} context="pasajeros"
    pickerTitle="Elegir fotos de Experiencias de Pasajeros" title="Fotos de pasajeros"
    hint="Sección «Recuerdos que disfrutarán tus pasajeros». Selecciona desde la carpeta ordenada de Pasajeros."
    buttonLabel="Añadir desde Biblioteca (Pasajeros)" orderLabel="Orden de las fotos de pasajeros"
    empty="Aún no hay fotos de pasajeros asignadas. Haz clic en «Añadir desde Biblioteca»." />;
}
