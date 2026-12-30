"use client";

import { FileText, Link2, Sparkles, Trash2, Upload } from "lucide-react";
import { createContext, useContext, useId, useState } from "react";
import { safeHttpsUrl } from "../../../../../lib/content/format";
import type { DownloadKind, ProgramDownload } from "../../../../../lib/media/downloads";
import { clearDownloadAction, setDownloadLinkAction, setProgramDownloadAutoAction } from "../../../medios/actions";
import { AdminDialog } from "../../../_ui/dialog";
import { buttonPrimary, buttonSecondary, field } from "../../../_ui/styles";
import type { BlockEditing } from "./editor";

type Result = { version: number } | (ProgramDownload & { version: number }) | { error: string };

const KINDS = [
  { kind: "word", label: "Descriptivo Word (.docx)", accept: ".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document", type: "un Word (.docx)" },
  { kind: "pdf", label: "Descriptivo PDF", accept: ".pdf,application/pdf", type: "un PDF" },
  // D15: social content is a link only, without «Subir» nor «Auto CMS».
  { kind: "social", label: "Contenido para redes", accept: undefined, type: undefined },
] as const;
// Prototype segmented control, kept on one row inside a third of the section (≥ 44 px targets).
const segmented = "grid auto-cols-fr grid-flow-col gap-1 rounded-lg bg-slate-100 p-1";
const segmentedItem = "inline-flex min-h-11 items-center justify-center rounded-md px-1.5 text-xs font-bold text-mt-secondary cursor-pointer transition-colors hover:bg-mt-blue-soft aria-pressed:bg-white aria-pressed:text-mt-blue aria-pressed:shadow-xs";
const MAX_BYTES = 20 * 1024 * 1024;
const codes: Record<number, string> = { 400: "validation", 401: "unauthenticated", 403: "forbidden", 409: "conflict", 413: "too_large" };
const LINK_ERROR = "Introduce un enlace que empiece por https://";
const messages: Record<string, string> = {
  too_large: "El archivo supera el límite de 20 MB.",
  storage: "No pudimos guardar el archivo. Inténtalo de nuevo.",
  unauthenticated: "Tu sesión terminó. Vuelve a iniciar sesión.",
  forbidden: "Tu rol no permite realizar esta acción",
  conflict: "Los datos cambiaron. Revisa la versión actual antes de guardar",
  connection: "No pudimos confirmar el guardado. Revisa los datos actuales antes de reintentar",
};

const megabytes = new Intl.NumberFormat("es-PE", { maximumFractionDigits: 1 });
/** «1,5 MB» or «350 KB» (UX7). */
export function formatBytes(bytes: number) {
  return bytes >= 1024 * 1024 ? `${megabytes.format(bytes / 1024 / 1024)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

async function postFile(programId: string, kind: DownloadKind, version: number, file: File): Promise<Result> {
  const body = new FormData();
  body.set("kind", kind);
  body.set("version", String(version));
  body.set("file", file);
  const response = await fetch(`/api/admin/programas/${encodeURIComponent(programId)}/descargables`, { method: "POST", body });
  const json = await response.json().catch(() => null) as { data?: ProgramDownload & { version: number } } | null;
  return response.ok && json?.data ? json.data : { error: codes[response.status] ?? "storage" };
}

type Resource = ProgramDownload<"auto"> | (ProgramDownload & { available?: boolean });
type Resources = Partial<Record<DownloadKind, Resource>>;
type DownloadEditor = {
  items?: Resources;
  editing?: BlockEditing;
  changed?: (kind: DownloadKind, dirty: boolean) => void;
  conflict?: (kind: DownloadKind) => void;
};
export const DownloadContext = createContext<DownloadEditor | null>(null);

const conditionsCard = { kind: "conditions", label: "Documento completo de condiciones", accept: ".pdf,application/pdf", type: "un PDF" } as const;
const modes = { auto: "Automático", upload: "Subir archivo", link: "Enlace" };
const names = { word: "Word", pdf: "PDF", conditions: "condiciones", social: "contenido para redes" };
type Mode = keyof typeof modes;

function DownloadCard({ programId, kind, label, accept, type, saved, editing, changed, conflict }:
  ((typeof KINDS)[number] | typeof conditionsCard) & DownloadEditor & { programId: string; saved?: Resource }) {
  const conditions = kind === "conditions";
  // Uploads and links return the new value immediately. The refreshed page resolves public availability.
  const [update, setUpdate] = useState<{ before?: Resource; value?: Resource }>();
  const current = update && update.before === saved ? update.value : saved;
  const initial = current?.mode ?? (conditions ? "auto" : type ? "upload" : "link");
  const [selection, setSelection] = useState<Mode>();
  const mode = selection ?? initial;
  const savedLink = current?.mode === "link" ? current.url : "";
  const [draft, setDraft] = useState<string>();
  const link = draft ?? savedLink;
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmation, setConfirmation] = useState<{ remove: boolean; submit: () => void }>();
  const blocked = !editing || editing.blocked || busy;
  const automatic = current?.mode === "auto" || (!current && conditions);
  const select = (next: Mode, value = link) => {
    setSelection(next);
    setDraft(next === "link" ? value : undefined);
    setError("");
    changed?.(kind, next !== initial || (next === "link" && value !== savedLink));
  };
  const run = async (write: (version: number) => Promise<Result>, validation: string, remove: boolean) => {
    if (blocked || !editing.commit) return;
    setConfirmation(undefined);
    setError("");
    setBusy(true);
    const result = await editing.commit(write);
    setBusy(false);
    if ("error" in result) {
      if (result.error === "conflict" || result.error === "connection") conflict?.(kind);
      setError(result.error === "validation" ? validation : messages[result.error] ?? messages.connection);
      return;
    }
    setUpdate(remove ? { before: saved } : "url" in result ? { before: saved, value: result } : undefined);
    setDraft(undefined);
    setSelection(undefined);
    changed?.(kind, false);
  };
  const save = (write: (version: number) => Promise<Result>, validation = messages.connection, remove = false) => {
    if (blocked) return;
    const submit = () => void run(write, validation, remove);
    if (remove || (current && !automatic)) setConfirmation({ remove, submit });
    else submit();
  };
  const saveLink = () => {
    const url = safeHttpsUrl(link.trim());
    if (!url) return setError(LINK_ERROR);
    save((version) => setDownloadLinkAction({ programId, version, kind, url }), LINK_ERROR);
  };
  const upload = current?.mode === "upload";
  const id = useId();
  const Tag = conditions ? "section" : "li";
  const Heading = conditions ? "h3" : "h4";
  return <Tag data-download={kind} aria-labelledby={id} className="grid min-w-0 content-start gap-3 rounded-xl border border-mt-border bg-white p-4">
    <Heading id={id} className={conditions ? "text-sm font-extrabold text-mt-ink" : "text-xs font-extrabold text-mt-ink"}>{label}</Heading>
    {conditions && <p className="text-xs text-mt-secondary">Sube o enlaza el documento completo de este programa</p>}
    {kind === "social" && <p className="text-xs text-mt-secondary">También es el destino de «Descargar descriptivo» en la tarjeta del catálogo.</p>}
    {editing && <div role="group" aria-label={`Modo de ${label}`} className={`${segmented} ${conditions ? "max-w-md" : ""}`}>
      {(["auto", "upload", "link"] as const).map((key) => (type || key === "link") &&
        <button key={key} type="button" aria-pressed={mode === key} className={segmentedItem} disabled={blocked}
          onClick={() => select(key)}>{modes[key]}</button>)}
    </div>}
    {mode === "auto" && <p className="flex items-start gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-900">
      <Sparkles className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />Se genera al descargar con los datos publicados del programa</p>}
    {editing && mode === "auto" && !automatic &&
      <button type="button" className={buttonSecondary} disabled={blocked}
        onClick={() => save((version) => setProgramDownloadAutoAction(programId, version, kind))}>
        {current ? "Volver a automático" : "Guardar automático"}</button>}
    {editing && mode === "upload" && type && <label className="flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-mt-border-strong p-2.5 text-xs font-semibold text-mt-secondary hover:border-mt-blue focus-within:outline-2 focus-within:outline-mt-blue">
      <Upload className="size-3.5 text-mt-blue" aria-hidden="true" />{upload ? "Reemplazar" : "Seleccionar archivo..."}
      <input type="file" accept={accept} aria-label={`Subir ${label}`} disabled={blocked} className="sr-only" onChange={(event) => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = "";
        if (!file) return;
        if (file.size > MAX_BYTES) return setError(messages.too_large);
        save((version) => postFile(programId, kind, version, file), `El archivo no es ${type} válido.`);
      }} />
    </label>}
    {editing && mode === "link" && <div className="grid min-w-0 gap-2">
      <input type="url" inputMode="url" aria-label={`Enlace de ${label}`} value={link} placeholder="https://drive.google.com/..." readOnly={blocked}
        aria-invalid={error === LINK_ERROR || undefined} className={`${field} min-h-11 text-xs placeholder:text-mt-secondary`}
        onChange={(event) => select("link", event.currentTarget.value)} />
      <button type="button" className={buttonSecondary} aria-label={`Guardar enlace de ${label}`} disabled={blocked || (!!savedLink && link === savedLink)} onClick={saveLink}>
        <Link2 className="size-3.5" aria-hidden="true" />Guardar enlace</button>
    </div>}
    <div role="status" className="grid min-w-0 gap-1 text-xs text-mt-secondary">
      {busy && <p>Guardando…</p>}
      <p className="font-bold">{current ? `Guardado: ${upload ? "Archivo" : modes[current.mode]}` : automatic ? "Automático por defecto" : "Sin archivo ni enlace."}</p>
      {automatic && (!current || (current.mode === "auto" && current.unavailableReason === "no_text")) ?
        <p>Añade condiciones o un aviso legal para generar el PDF</p> :
        current?.available !== undefined && <p>{current.available ? "Disponible en la ficha pública" : "Disponible cuando el programa esté publicado y tenga una salida vigente"}</p>}
      {current?.url && <a href={current.url} className="inline-flex min-h-11 min-w-0 items-center gap-1.5 font-bold wrap-anywhere text-mt-blue underline">
        {upload && <FileText className="size-3.5 shrink-0" aria-hidden="true" />}
        {upload ? `${current.fileName ?? label}${current.bytes ? ` · ${formatBytes(current.bytes)}` : ""}` :
          automatic ? `Probar descarga de ${names[kind]}` : current.url}</a>}
    </div>
    {editing && current && !conditions && <button type="button" className={`${buttonSecondary} justify-self-start hover:text-rose-700`}
      aria-label={`Quitar ${label}`} disabled={blocked} onClick={() => save((version) => clearDownloadAction({ programId, version, kind }), messages.connection, true)}>
      <Trash2 className="size-3.5" aria-hidden="true" />Quitar</button>}
    {error && <p role="alert" className="text-xs font-semibold text-rose-700">{error}</p>}
    {confirmation && current && <AdminDialog title={`¿${confirmation.remove ? "Quitar" : "Sustituir"} ${label}?`}
      onClose={() => setConfirmation(undefined)} footer={<>
        <button type="button" data-initial-focus className={buttonSecondary} onClick={() => setConfirmation(undefined)}>Cancelar</button>
        <button type="button" className={buttonPrimary} onClick={confirmation.submit}>{confirmation.remove ? "Confirmar retirada" : "Confirmar sustitución"}</button>
      </>}>
      <p className="wrap-anywhere">Se quitará {upload ? `el archivo ${current.fileName}` : automatic ? "la descarga automática" : `el enlace ${current.url}`}.
        {!confirmation.remove && ` Se usará ${modes[mode]}.`}</p>
    </AdminDialog>}
  </Tag>;
}

export default function Downloads({ programId, items, editing, conditions }: {
  programId: string; items?: Resources; editing?: BlockEditing; conditions?: boolean;
}) {
  const context = useContext(DownloadContext);
  const resources = context?.items ?? items;
  const props = { ...context, programId, editing: context?.editing ?? editing };
  if (conditions) return <DownloadCard {...conditionsCard} {...props} saved={resources?.conditions} />;
  return <section aria-labelledby="recursos-descargables" className="grid gap-3">
    <h3 id="recursos-descargables" className="text-xs font-extrabold tracking-wider text-mt-blue uppercase">Recursos descargables</h3>
    <ul className="grid gap-3.5 lg:grid-cols-3">{KINDS.map((entry) =>
      <DownloadCard key={entry.kind} {...entry} {...props} saved={resources?.[entry.kind]} />)}</ul>
  </section>;
}
