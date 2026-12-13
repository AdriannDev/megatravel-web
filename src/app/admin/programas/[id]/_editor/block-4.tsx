import { CheckCircle2, ClipboardList, ExternalLink, Image as ImageIcon, Plus, ScrollText, Trash2, XCircle, type LucideIcon } from "lucide-react";
import { useId, useState } from "react";
import { visualResource, type VisualResource } from "../../../../../lib/content/embed";
import { buttonPrimary, segmentedItem } from "../../../_ui/styles";
import { BlockField, SaveButton, blockInput, heading, hint, iconButton, panel, requiredText } from "./block-5";
import type { BlockEditing } from "./editor";
import { Placeholder } from "./media";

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

const modes = ["Video", "Red social", "Imagen", "Ocultar"] as const;
type Mode = (typeof modes)[number];

function Preview({ resource, url }: { resource: VisualResource; url: string }) {
  return <div className="grid min-w-0 gap-2">
    <div className="overflow-hidden rounded-xl border border-mt-border bg-mt-ink-strong">
      {resource.mp4 ? <video src={resource.preview} controls preload="none" aria-label="Previsualización del recurso"
        width={480} height={270} className="aspect-video h-auto w-full" /> :
        <iframe src={resource.preview} title="Previsualización del recurso" width={480} height={270} loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin" sandbox="allow-scripts allow-same-origin allow-presentation"
          allowFullScreen className="aspect-video h-auto w-full" />}
    </div>
    <a href={url} target="_blank" rel="noopener noreferrer"
      className="inline-flex min-h-11 items-center gap-1.5 text-xs font-bold text-mt-blue underline">
      <ExternalLink className="size-3.5" aria-hidden="true" />Abrir recurso en otra pestaña</a>
  </div>;
}

/** Vertical resource next to the lists (prototype `InclusionsMediaField`): video or social link; image waits for 010. */
function ResourceEditor({ saved, editing }: { saved: string | null; editing?: BlockEditing }) {
  const [url, setUrl] = useState(saved ?? "");
  const [mode, setMode] = useState<Mode>(() => saved ? visualResource(saved)?.mode ?? "Video" : "Ocultar");
  const resource = visualResource((editing ? url : saved ?? "").trim());
  const title = <div><h3 className={heading}>Recurso visual</h3><p className={hint}>Se muestra junto a las listas en la ficha pública.</p></div>;
  if (!editing) return <aside className={panel}>{title}
    {resource && saved ? <><p className="text-xs font-bold text-mt-secondary">{resource.mode}</p><Preview resource={resource} url={saved} /></> :
      <p className="text-sm wrap-anywhere text-mt-muted">{saved || "Sin recurso (oculto)"}</p>}
  </aside>;
  const showsUrl = mode === "Video" || mode === "Red social";
  const valid = resource?.mode === mode;
  const message = !url.trim() ? requiredText : !valid ? "Introduce una URL de un proveedor de este tipo" : undefined;
  const stage = (nextMode: Mode, nextUrl: string) => {
    if (nextMode === "Imagen") editing.stage("embedUrl", undefined);
    else if (nextMode === "Ocultar") editing.stage("embedUrl", { value: null });
    else editing.stage("embedUrl", visualResource(nextUrl.trim())?.mode === nextMode ? { value: nextUrl.trim() } : null);
  };
  return <aside data-editor-group="embedUrl" tabIndex={-1} className={panel}>{title}
    {/* The kit's segmented control without wrapping (E-03): the four modes share one row of the 20rem column. */}
    <div role="group" aria-label="Tipo de recurso"
      className="flex gap-1 rounded-xl bg-slate-100 p-1 [&>button]:flex-1 [&>button]:justify-center [&>button]:px-2 [&>button]:whitespace-nowrap">{modes.map((name) =>
      <button key={name} type="button" aria-pressed={mode === name} disabled={editing.blocked} className={segmentedItem}
        onClick={() => { setMode(name); stage(name, url); }}>{name}</button>)}</div>
    {mode === "Imagen" && <Placeholder icon={<ImageIcon className="size-4" aria-hidden="true" />} title="Imagen vertical"
      text="Se elige con la Biblioteca Visual (spec 010)." />}
    {mode === "Ocultar" && <p className="text-xs text-mt-muted">La ficha no muestra recurso junto a las listas.</p>}
    {showsUrl && <>
      <BlockField label={mode === "Red social" ? "URL de Instagram, TikTok o Facebook" : "URL de YouTube, Vimeo o MP4"} value={url}
        readOnly={editing.blocked} error={message} showError={editing.failed === "embedUrl"} placeholder="https://"
        change={(value) => { setUrl(value); stage(mode, value); }} />
      {valid && <Preview resource={resource} url={url.trim()} />}
    </>}
    <div className="flex justify-end"><SaveButton group="embedUrl" editing={editing} /></div>
  </aside>;
}

/** Section 4 «Incluye y no incluye» (brechas §1.3); the program conditions moved to section 9. */
export default function Block4({ data, editing }: { data: IncludesData; editing?: BlockEditing }) {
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
    <ResourceEditor saved={data.embedUrl} editing={editing} />
  </div></div>;
}
