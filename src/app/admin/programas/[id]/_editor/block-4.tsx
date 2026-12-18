import { CheckCircle2, ClipboardList, Plus, ScrollText, Trash2, XCircle, type LucideIcon } from "lucide-react";
import { useId, useState } from "react";
import { resolveEmbedUrl, visualResource } from "../../../../../lib/content/embed";
import { buttonPrimary, buttonSecondary, segmentedItem } from "../../../_ui/styles";
import { BlockField, SaveButton, blockInput, heading, hint, iconButton, panel, requiredText } from "./block-5";
import type { BlockEditing } from "./editor";
import { VisualResource } from "../../../../../components/programs/visual-resource";
import { MediaPicker, titleOf, type PickedImage } from "../../../_picker/media-picker";
import { confirmVideoUploadAction, requestVideoUploadAction } from "../../../medios/actions";
import type { ProgramMediaSlots, SlotItem } from "./media-slots";

export { visualResource };

export type ListKind = "incluye" | "no_incluye" | "requisito" | "condicion";
const KINDS: ListKind[] = ["incluye", "no_incluye", "requisito", "condicion"];
export type ListItem = { kind: ListKind; body: string };
export type IncludesData = { items: ListItem[]; embedUrl: string | null; defaultConditions: string[]; useGlobalConditions: boolean };
const LISTS: Record<ListKind, { title: string; placeholder: string; icon: LucideIcon; tone: string }> = {
  incluye: { title: "El viaje incluye", placeholder: "Ej. Desayuno diario y 6 cenas…", icon: CheckCircle2, tone: "text-emerald-600" },
  no_incluye: { title: "No incluye", placeholder: "Ej. Propinas y gastos personales…", icon: XCircle, tone: "text-rose-600" },
  requisito: { title: "Requisitos", placeholder: "Ej. Pasaporte con 6 meses de vigencia…", icon: ClipboardList, tone: "text-mt-blue" },
  condicion: { title: "Condiciones propias", placeholder: "Ej. Tarifa sujeta a disponibilidad…", icon: ScrollText, tone: "text-mt-secondary" },
};
const lines = (text: string) => text.split(/\r\n?|\n/).map((line) => line.trim()).filter(Boolean);

/**
 * Sections 4 and 9 both edit the `lists` group (save replaces every kind): each stages its own kinds on top of the
 * other section's staged rows, or of the saved ones when nothing is staged.
 */
export function stageLists(editing: BlockEditing, saved: ListItem[], own: Partial<Record<ListKind, string[]>>) {
  const draft = editing.draft("lists");
  const base = draft && "rows" in draft ? draft.rows as ListItem[] : saved;
  editing.stage("lists", { rows: KINDS.flatMap((kind) => own[kind]?.map((body) => ({ kind, body })) ?? base.filter((item) => item.kind === kind)) });
}

/** One list of the program («Incluye», «No incluye», «Requisitos», «Condiciones propias») with its counter. */
export function ListEditor({ kind, items, editing, change }: {
  kind: ListKind; items: string[]; editing?: BlockEditing; change?: (items: string[]) => void;
}) {
  const { title, placeholder, icon: Icon, tone } = LISTS[kind];
  const id = useId();
  const [input, setInput] = useState("");
  const filled = items.filter((item) => item.trim()).length;
  const add = (text: string) => {
    const added = lines(text);
    if (!added.length || !change) return;
    change([...items, ...added]);
    setInput("");
  };
  return <section aria-labelledby={`${id}-title`} className="grid min-w-0 content-start gap-3">
    <div><h3 id={`${id}-title`} className={heading}>{title} ({filled})</h3>
      {editing && <p className={hint}>Agrega uno o pega varias líneas desde Word.</p>}</div>
    {editing && change && <div className="flex gap-2">
      <label className="min-w-0 flex-1"><span className="sr-only">Nueva entrada de {title.toLowerCase()}</span>
        <input value={input} placeholder={placeholder} className={blockInput} readOnly={editing.blocked}
          onChange={(event) => setInput(event.target.value)}
          onPaste={(event) => {
            const text = event.clipboardData.getData("text");
            if (!/\r|\n/.test(text)) return;
            event.preventDefault();
            add(`${input}${text}`);
          }}
          onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); add(input); } }} />
      </label>
      <button type="button" className={buttonPrimary} disabled={editing.blocked || !input.trim()} onClick={() => add(input)}>
        <Plus className="size-3.5" aria-hidden="true" />Añadir</button>
    </div>}
    {items.length ? <ul className="grid gap-2">{items.map((item, index) => <li key={index}
      className="flex min-w-0 items-start gap-2 rounded-xl border border-mt-border bg-mt-canvas px-2.5 py-0.5 text-sm text-mt-ink">
      <Icon className={`mt-3.5 size-4 shrink-0 ${tone}`} aria-hidden="true" />
      {editing && change ? <>
        {/* One line per item that grows with its text (E-01): long entries stay readable instead of being cut. */}
        <label className="min-w-0 flex-1"><span className="sr-only">{title} {index + 1}</span>
          <textarea value={item} rows={1} readOnly={editing.blocked}
            className="block min-h-11 w-full resize-none rounded-lg border border-transparent bg-transparent px-2 py-2.5 text-sm/snug text-mt-ink field-sizing-content hover:border-mt-border-strong focus:border-mt-blue focus:bg-white"
            onKeyDown={(event) => { if (event.key === "Enter") event.preventDefault(); }}
            onChange={(event) => change(items.map((entry, position) => position === index ? event.target.value.replace(/\s*[\r\n]+\s*/g, " ") : entry))} />
        </label>
        <button type="button" className={`${iconButton} hover:bg-rose-50 hover:text-rose-700`} disabled={editing.blocked}
          aria-label={`Quitar «${item.trim() || `${title} ${index + 1}`}»`} onClick={() => {
            change(items.filter((_, position) => position !== index));
          }}><Trash2 className="size-4" aria-hidden="true" /></button>
      </> : <span className="min-w-0 py-2.5 wrap-anywhere">{item}</span>}
    </li>)}</ul> : <p className="text-sm text-mt-muted">Sin entradas.</p>}
  </section>;
}

const modes = { hidden: "Ocultar", image: "Imagen", video: "Video subido", link: "Enlace" };
type Mode = keyof typeof modes;
export type VisualItem = SlotItem & { kind: "image" | "video" };
export type VisualDraft = {
  visual: { mode: "hidden" } | { mode: "link"; url: string; mediaAssetId?: string | null } | { mode: "image" | "video"; mediaAssetId: string };
  asset?: PickedImage;
};
export const linkErrors = {
  invalid_embed_url: "Introduce un enlace válido de una de las redes admitidas.",
  full_link_required: "Pega el enlace completo de la publicación en lugar del enlace corto.",
};

function ResourceEditor({ title, saved, item, media, editing, active }: {
  title?: string; saved: string | null; item?: VisualItem; media?: ProgramMediaSlots; editing?: BlockEditing; active: boolean;
}) {
  const draft = editing?.draft("embedUrl");
  const pending = draft && "visual" in draft ? draft : undefined;
  const video = saved && visualResource(saved)?.mp4;
  const [mode, setMode] = useState<Mode>(pending?.visual.mode ?? (video ? "video" : saved ? "link" : item?.kind ?? "hidden"));
  const [url, setUrl] = useState(pending?.visual.mode === "link" ? pending.visual.url : video ? "" : saved ?? "");
  const [asset, setAsset] = useState<PickedImage | undefined>(pending ? pending.asset : (item && { ...item, id: item.mediaAssetId }));
  const [picker, setPicker] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const blocked = editing?.blocked || uploading;
  const kind = mode === "link" ? "image" : mode;
  const selected = asset?.kind === kind ? asset : undefined;
  const resolved = resolveEmbedUrl(url);
  const message = !url.trim() ? requiredText : "error" in resolved ? linkErrors[resolved.error] : undefined;
  const preview = mode === "link" ? url : mode === "video" ? selected?.url ?? (video ? saved : null) : null;
  const stage = (next: Mode, text = url, picked: PickedImage | null | undefined = asset) => {
    setError("");
    setMode(next);
    if (next === "hidden") editing?.stage("embedUrl", { visual: { mode: next } });
    else if (next === "link") {
      const cover = picked?.kind === "image" ? picked : undefined;
      editing?.stage("embedUrl", { visual: { mode: next, url: text, mediaAssetId: cover?.id ?? null }, asset: cover });
    } else editing?.stage("embedUrl", picked?.kind === next ? { visual: { mode: next, mediaAssetId: picked.id }, asset: picked } : null);
  };
  const select = (picked: PickedImage) => {
    if (picked.kind !== kind || !picked.url || (mode === "video" && !visualResource(picked.url)?.mp4)) {
      setError(mode === "video" ? "Selecciona un video MP4 subido a la biblioteca." : "Selecciona una imagen disponible.");
      return;
    }
    setAsset(picked);
    stage(mode, url, picked);
  };
  const upload = async (file: File) => {
    if (file.type !== "video/mp4" || !file.size || file.size > 104_857_600) {
      setError("Elige un archivo MP4 de hasta 100 MB.");
      return;
    }
    setUploading(true);
    setError("");
    try {
      const folder = "programas";
      const ticket = await requestVideoUploadAction({ folder, mimeType: file.type, bytes: file.size });
      if ("error" in ticket) throw new Error();
      const headers = new Headers(ticket.requiredHeaders);
      headers.delete("Content-Length"); // The browser sets the signed length from the file.
      const response = await fetch(ticket.uploadUrl, { method: "PUT", headers, body: file });
      if (!response.ok) throw new Error();
      const result = await confirmVideoUploadAction({ folder, objectKey: ticket.objectKey, title: titleOf(file) });
      if ("error" in result) throw new Error();
      select(result);
    } catch {
      setError("No se pudo subir el video. Inténtalo de nuevo.");
    } finally {
      setUploading(false);
    }
  };

  return <aside data-editor-group="embedUrl" tabIndex={-1} className={panel}>
    <div><h3 className={heading}>Recurso visual</h3><p className={hint}>Se muestra junto a las listas en la ficha pública.</p></div>
    {editing && <div role="group" aria-label="Tipo de recurso"
      className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 [&>button]:justify-center [&>button]:px-2">
      {(Object.keys(modes) as Mode[]).map((key) => <button key={key} type="button" aria-pressed={mode === key}
        disabled={blocked} className={segmentedItem} onClick={() => stage(key)}>{modes[key]}</button>)}
    </div>}
    {mode === "hidden" && <p className="text-xs text-mt-muted">La ficha no muestra recurso junto a las listas.</p>}
    {mode === "link" && editing && <>
      <p className={hint}>YouTube, Vimeo, Instagram, TikTok o Facebook.</p>
      <BlockField label="Enlace de la publicación" value={url} readOnly={blocked} error={message}
        showError={editing.failed === "embedUrl"} placeholder="https://"
        change={(value) => { setUrl(value); stage("link", value); }} />
    </>}
    {mode !== "hidden" && editing && <>
      {mode === "link" && <span className="text-xs font-bold text-mt-ink">Portada (opcional)</span>}
      <button type="button" className={buttonSecondary} disabled={blocked} onClick={() => setPicker(true)}>
        {mode === "link" && selected ? "Cambiar portada" : "Elegir de la biblioteca"}
      </button>
      {mode === "link" && selected && <button type="button" className={buttonSecondary} disabled={blocked}
        onClick={() => { setAsset(undefined); stage("link", url, null); }}>Quitar portada</button>}
      {mode === "video" && <label className="grid min-w-0 gap-1 text-xs font-bold text-mt-ink">Subir MP4 (hasta 100 MB)
        <input type="file" accept="video/mp4" disabled={blocked} className={blockInput} onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void upload(file);
        }} />
      </label>}
      {uploading && <p role="status" className={hint}>Subiendo video…</p>}
      {picker && <MediaPicker context="programas" videos={mode === "video"} onClose={() => setPicker(false)}
        onSelect={([picked]) => select(picked)} />}
      {selected && <p className="text-xs wrap-anywhere text-mt-secondary">{selected.title}</p>}
      {(error || (mode !== "link" && editing.failed === "embedUrl" && !selected)) &&
        <p role="alert" className="text-xs font-semibold text-rose-700">{error || "Elige un recurso antes de guardar."}</p>}
    </>}
    {active && (mode !== "link" || !message || !editing || saved === url) && <VisualResource title={title} embedUrl={preview} sizes="280px"
      posterUrl={media?.hero[0]?.url}
      galleryUrl={media?.gallery[0]?.url}
      cardUrl={media?.card[0]?.url}
      visualImage={selected?.kind === "image" && selected.url ? { url: selected.url, alt: selected.title } : null} />}
    {editing && <div className="flex justify-end"><SaveButton group="embedUrl" editing={editing} /></div>}
  </aside>;
}

/** Section 4 «Incluye y no incluye» (brechas §1.3); the program conditions moved to section 9. */
export default function Block4({ title, data, editing, visual, media, canEditMedia = true, active = true }: {
  title?: string; data: IncludesData; editing?: BlockEditing; visual?: VisualItem; media?: ProgramMediaSlots; canEditMedia?: boolean; active?: boolean;
}) {
  const own = ["incluye", "no_incluye", "requisito"] as const;
  const [lists, setLists] = useState(() => Object.fromEntries(own.map((kind) =>
    [kind, data.items.filter((item) => item.kind === kind).map(({ body }) => body)])) as Record<(typeof own)[number], string[]>);
  const shown = editing ? lists : Object.fromEntries(own.map((kind) =>
    [kind, data.items.filter((item) => item.kind === kind).map(({ body }) => body)])) as typeof lists;
  // Prototype layout (E-01): the lists stack at full width and the visual resource takes a 20rem column beside them,
  // measured on the section's own width (container query) because the editor menu already takes part of the viewport.
  return <div className="@container min-w-0"><div className="grid min-w-0 items-start gap-5 @min-[40rem]:grid-cols-[minmax(0,1fr)_20rem]">
    <div data-editor-group="lists" tabIndex={-1} className={panel}>
      <div className="grid min-w-0 gap-6">
        {own.map((kind) => <div key={kind}>
          <ListEditor kind={kind} items={shown[kind]} editing={editing} change={editing && ((items) => {
            const next = { ...lists, [kind]: items };
            setLists(next);
            stageLists(editing, data.items, Object.fromEntries(own.map((key) => [key, next[key].map((item) => item.trim()).filter(Boolean)])));
          })} />
        </div>)}
      </div>
      {editing && <div className="flex justify-end border-t border-mt-border pt-4"><SaveButton group="lists" editing={editing} /></div>}
    </div>
    <ResourceEditor title={title} active={active} saved={data.embedUrl} item={visual} media={media} editing={canEditMedia ? editing : undefined} />
  </div></div>;
}
