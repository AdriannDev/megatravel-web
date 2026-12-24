"use client";

import { ArrowLeft, ArrowRight, Image as ImageIcon, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { MediaPicker, type PickedImage } from "../../../_picker/media-picker";
import { SafeImage } from "../../../_ui/safe-image";
import { buttonPrimary } from "../../../_ui/styles";
import { SaveButton } from "./block-5";
import type { BlockEditing } from "./editor";

/** One image of a program slot as the editor shows it (`getProgramMediaForEditor`, spec 010 B3). */
export type SlotItem = { mediaAssetId: string; url: string | null; alt: string; title: string; caption: string };
export const MEDIA_SLOTS = ["hero", "card", "gallery", "passenger", "itineraryPhotos"] as const;
export type MediaSlot = (typeof MEDIA_SLOTS)[number];
export type ProgramMediaSlots = Record<Exclude<MediaSlot, "itineraryPhotos">, SlotItem[]>;

const softButton = "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-mt-blue-soft px-3 text-xs font-bold text-mt-blue transition-colors hover:bg-mt-blue-selected disabled:cursor-not-allowed disabled:opacity-50";
const overlayButton = "grid size-11 shrink-0 place-items-center rounded-lg bg-slate-900/75 text-white transition-colors hover:bg-slate-900 disabled:opacity-50";
// UX6: tile actions show on hover and on keyboard focus.
const reveal = "opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100";

/** D8: a picked image starts with its library title as caption (at most 160 characters). */
const fromPicked = ({ id, title, url }: PickedImage): SlotItem => ({ mediaAssetId: id, url, alt: title, title, caption: title.slice(0, 160) });

/** Local copy of a slot; every change is staged as the slot's write `{ mediaAssetId, caption }[]` (position = index). */
function useSlot(slot: MediaSlot, saved: SlotItem[], editing?: BlockEditing) {
  const [items, setItems] = useState(saved);
  const update = (next: SlotItem[]) => {
    setItems(next);
    editing?.stage(slot, { rows: next.map(({ mediaAssetId, caption }) => ({ mediaAssetId, caption })) });
  };
  return [editing ? items : saved, update] as const;
}

const SINGLE = {
  hero: { button: "Seleccionar de Biblioteca Visual", title: "Elegir imagen principal del programa", empty: "Sin imagen principal" },
  card: { button: "Seleccionar imagen de la tarjeta", title: "Elegir imagen de la tarjeta", empty: "Sin imagen de tarjeta" },
} as const;

/** «Imagen principal del detalle» (section 3) and the card image of section 1 (D9): one image from the programas folder. */
export function SingleSlot({ slot, items: saved, fallback, label, editing }: {
  slot: "hero" | "card"; items: SlotItem[]; fallback?: SlotItem; label: string; editing?: BlockEditing;
}) {
  const [items, update] = useSlot(slot, saved, editing);
  const [picking, setPicking] = useState(false);
  const copy = SINGLE[slot];
  const image = items[0] ?? fallback;
  const preview = <SafeImage key={image?.mediaAssetId ?? "none"} src={image?.url ?? undefined} alt={image ? image.alt || image.title : label}
    fallbackLabel={copy.empty} className={slot === "hero" ? "size-full object-cover" : "h-24 w-40 rounded-lg border border-mt-border object-cover"} />;
  const actions = editing && <>
    {picking && <MediaPicker context="programas" title={copy.title} onClose={() => setPicking(false)} onSelect={([picked]) => {
      setPicking(false);
      if (picked) update([fromPicked(picked)]);
    }} />}
    <button type="button" className={`${softButton} ${slot === "hero" ? "w-full" : ""}`} disabled={editing.blocked} onClick={() => setPicking(true)}>
      {slot === "card" && <ImageIcon className="size-3.5" aria-hidden="true" />}{copy.button}</button>
    <SaveButton group={slot} editing={editing} label={slot === "hero" ? "Guardar imagen principal" : "Guardar imagen"} />
  </>;
  if (slot === "card") return <div data-editor-group="card" tabIndex={-1} className="flex flex-wrap items-center gap-4">{preview}{actions}</div>;
  return <div data-editor-group="hero" tabIndex={-1} className="grid content-start gap-2">
    <p className="text-xs font-bold text-mt-secondary">{label}</p>
    <div className="aspect-4/3 overflow-hidden rounded-2xl border border-mt-border bg-mt-canvas">{preview}</div>
    {actions && <div className="grid gap-2 [&>button:last-child]:justify-self-end">{actions}</div>}
  </div>;
}

/** Arrows and remove of one ordered photo; the arrows at the ends are left out (UX6). */
function PhotoControls({ index, items, update, blocked }: { index: number; items: SlotItem[]; update: (next: SlotItem[]) => void; blocked: boolean }) {
  const n = index + 1;
  const move = (offset: number) => {
    const next = [...items];
    [next[index], next[index + offset]] = [next[index + offset], next[index]];
    update(next);
  };
  return <div className={`absolute inset-x-1.5 top-1.5 flex flex-wrap gap-1 ${reveal}`}>
    {index > 0 && <button type="button" className={overlayButton} aria-label={`Subir foto ${n}`} disabled={blocked} onClick={() => move(-1)}>
      <ArrowLeft className="size-4" aria-hidden="true" /></button>}
    {index < items.length - 1 && <button type="button" className={overlayButton} aria-label={`Bajar foto ${n}`} disabled={blocked} onClick={() => move(1)}>
      <ArrowRight className="size-4" aria-hidden="true" /></button>}
    <button type="button" className={`${overlayButton} ms-auto`} aria-label={`Quitar foto ${n}`} disabled={blocked}
      onClick={() => update(items.filter((_, other) => other !== index))}><Trash2 className="size-4" aria-hidden="true" /></button>
  </div>;
}

/** Multi-select picker for a slot: already added images are marked «Ya añadida» (D12) and the picks are appended. */
function SlotPicker({ context, title, items, update, close }: {
  context: "programas" | "pasajeros"; title: string; items: SlotItem[]; update: (next: SlotItem[]) => void; close: () => void;
}) {
  return <MediaPicker context={context} title={title} multi excludeIds={items.map(({ mediaAssetId }) => mediaAssetId)} onClose={close}
    onSelect={(picked) => { close(); update([...items, ...picked.map(fromPicked)]); }} />;
}

/** «Galería secundaria»: ordered photos of the programas folder (D6). */
export function GallerySlot({ items: saved, editing }: { items: SlotItem[]; editing?: BlockEditing }) {
  const [items, update] = useSlot("gallery", saved, editing);
  const [picking, setPicking] = useState(false);
  const open = () => setPicking(true);
  const blocked = Boolean(editing?.blocked);
  return <div data-editor-group="gallery" tabIndex={-1} className="grid content-start gap-2">
    {picking && <SlotPicker context="programas" title="Añadir fotos a la galería del programa" items={items} update={update} close={() => setPicking(false)} />}
    <div className="flex min-h-11 flex-wrap items-center justify-between gap-2">
      <p className="text-xs font-bold text-mt-secondary">Galería secundaria ({items.length} fotos)</p>
      {editing && <button type="button" className="inline-flex min-h-11 items-center gap-1 px-1 text-xs font-bold text-mt-blue hover:underline disabled:opacity-50"
        disabled={blocked} onClick={open}><Plus className="size-3.5" aria-hidden="true" />Añadir fotos</button>}
    </div>
    <ol aria-label="Orden de la galería" className="grid grid-cols-3 gap-2.5">
      {items.map((item, index) => <li key={item.mediaAssetId} className="group relative aspect-4/3 min-h-27 w-full overflow-hidden rounded-xl border border-mt-border">
        <SafeImage src={item.url ?? undefined} alt={item.alt || `Foto ${index + 1}`} className="size-full object-cover" />
        {editing && <PhotoControls index={index} items={items} update={update} blocked={blocked} />}
      </li>)}
      {editing && <li><button type="button" disabled={blocked} onClick={open}
        className="flex aspect-4/3 min-h-27 w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-mt-border-strong text-xs font-bold text-mt-secondary transition-colors hover:border-mt-blue hover:text-mt-blue disabled:opacity-50">
        <Plus className="mb-1 size-5" aria-hidden="true" />Elegir</button></li>}
    </ol>
    {!editing && !items.length && <p className="text-sm text-mt-muted">Sin fotos en la galería.</p>}
    {editing && <div className="flex justify-end"><SaveButton group="gallery" editing={editing} label="Guardar galería" /></div>}
  </div>;
}

/** Ordered passenger photos with editable caption (section 8, D6 and D8). */
export function PhotoSlot({ slot, items: saved, editing, context, pickerTitle, title, hint, buttonLabel, orderLabel, empty }: {
  slot: "passenger" | "itineraryPhotos";
  items: SlotItem[];
  editing?: BlockEditing;
  context: "programas" | "pasajeros";
  pickerTitle: string;
  title: string;
  hint: string;
  buttonLabel: string;
  orderLabel: string;
  empty: string;
}) {
  const [items, update] = useSlot(slot, saved, editing);
  const [picking, setPicking] = useState(false);
  const blocked = Boolean(editing?.blocked);
  return <div data-editor-group={slot} tabIndex={-1} className="grid min-w-0 gap-4">
    {picking && <SlotPicker context={context} title={pickerTitle} items={items} update={update} close={() => setPicking(false)} />}
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0"><h3 className="text-sm font-extrabold text-mt-ink">{title} ({items.length} fotos)</h3>
        <p className="mt-0.5 text-xs text-mt-muted">{hint}</p></div>
      {editing && <button type="button" className={`${buttonPrimary} shrink-0`} disabled={blocked} onClick={() => setPicking(true)}>
        <ImageIcon className="size-3.5" aria-hidden="true" />{buttonLabel}</button>}
    </div>
    {items.length ? <ol aria-label={orderLabel} className="grid grid-cols-2 gap-4 lg:grid-cols-3">
      {items.map((item, index) => <li key={item.mediaAssetId} className="overflow-hidden rounded-xl border border-mt-border bg-mt-canvas">
        <div className="group relative aspect-4/3">
          <SafeImage src={item.url ?? undefined} alt={item.caption || item.alt} className="size-full object-cover" />
          {editing && <PhotoControls index={index} items={items} update={update} blocked={blocked} />}
        </div>
        <div className="p-2.5">{editing ?
          <input type="text" aria-label={`Pie de la foto ${index + 1}`} value={item.caption} maxLength={160} readOnly={blocked}
            className="min-h-11 w-full rounded-lg border border-mt-border-strong bg-white px-2.5 text-xs text-mt-ink"
            onChange={(event) => { const caption = event.currentTarget.value; update(items.map((other, at) => at === index ? { ...other, caption } : other)); }} /> :
          <p className="text-xs text-mt-secondary">{item.caption || item.title}</p>}</div>
      </li>)}
    </ol> : <p className="py-10 text-center text-xs text-mt-muted">{empty}</p>}
    {editing && <div className="flex justify-end"><SaveButton group={slot} editing={editing} label="Guardar fotos" /></div>}
  </div>;
}
