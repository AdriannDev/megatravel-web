"use client";

import { FileText, Link2, RefreshCw, Sparkles, Trash2, Upload } from "lucide-react";
import { useState } from "react";
import { safeHttpsUrl } from "../../../../../lib/content/format";
import type { DownloadKind, ProgramDownload } from "../../../../../lib/media/downloads";
import { clearDownloadAction, setDownloadLinkAction } from "../../../medios/actions";
import { buttonSecondary, field } from "../../../_ui/styles";
import type { BlockEditing } from "./editor";

type Downloads = Partial<Record<DownloadKind, ProgramDownload>>;
type Result = { version: number } | { error: string };

const KINDS = [
  { kind: "word", label: "Descriptivo Word (.docx)", accept: ".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document", type: "un Word (.docx)" },
  { kind: "pdf", label: "Descriptivo PDF", accept: ".pdf,application/pdf", type: "un PDF" },
  // D15: social content is a link only, without «Subir» nor «Auto CMS».
  { kind: "social", label: "Contenido para redes", accept: undefined, type: undefined },
] as const;
// Prototype segmented control, kept on one row inside a third of the section (≥ 44 px targets).
const segmented = "grid auto-cols-fr grid-flow-col gap-1 rounded-lg bg-slate-100 p-1";
const segmentedItem = "inline-flex min-h-11 items-center justify-center rounded-md px-1.5 text-xs font-bold text-mt-secondary transition-colors hover:bg-mt-blue-soft aria-pressed:bg-white aria-pressed:text-mt-blue aria-pressed:shadow-xs";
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

/** The download as stored, from a write result of the route or the actions. */
const stored = ({ kind, mode, url, fileName, bytes }: ProgramDownload): ProgramDownload => ({ kind, mode, url, fileName, bytes });

async function postFile(programId: string, kind: DownloadKind, version: number, file: File): Promise<Result> {
  const body = new FormData();
  body.set("kind", kind);
  body.set("version", String(version));
  body.set("file", file);
  const response = await fetch(`/api/admin/programas/${encodeURIComponent(programId)}/descargables`, { method: "POST", body });
  const json = await response.json().catch(() => null) as { data?: ProgramDownload & { version: number } } | null;
  return response.ok && json?.data ? json.data : { error: codes[response.status] ?? "storage" };
}

function DownloadCard({ programId, kind, label, accept, type, saved, editing }: (typeof KINDS)[number] & {
  programId: string; saved?: ProgramDownload; editing?: BlockEditing;
}) {
  const [item, setItem] = useState(saved);
  const [mode, setMode] = useState<"upload" | "link">(kind === "social" ? "link" : saved?.mode ?? "upload");
  const [link, setLink] = useState(saved?.mode === "link" ? saved.url : "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const current = editing ? item : saved;
  const run = async (write: (version: number) => Promise<Result>, done: (result: Result & { version: number }) => void, validation: string) => {
    if (!editing?.commit) return;
    setError("");
    setBusy(true);
    const result = await editing.commit(write);
    setBusy(false);
    if ("error" in result) setError(result.error === "validation" ? validation : messages[result.error] ?? messages.connection);
    else done(result);
  };
  const upload = (file: File) => file.size > MAX_BYTES ? setError(messages.too_large) :
    run((version) => postFile(programId, kind, version, file), (result) => setItem(stored(result as ProgramDownload & { version: number })),
      `El archivo no es ${type} válido.`);
  const saveLink = () => {
    const url = safeHttpsUrl(link.trim());
    if (!url) return setError(LINK_ERROR);
    void run((version) => setDownloadLinkAction({ programId, version, kind, url }), (result) =>
      setItem(stored(result as ProgramDownload & { version: number })), LINK_ERROR);
  };
  const remove = () => run((version) => clearDownloadAction({ programId, version, kind }), () => { setItem(undefined); setLink(""); }, messages.connection);
  const blocked = !editing || editing.blocked || busy;
  const fileInput = <input type="file" accept={accept} aria-label={`Subir ${label}`} disabled={blocked} className="sr-only"
    onChange={(event) => {
      const file = event.currentTarget.files?.[0];
      event.currentTarget.value = "";
      if (file) void upload(file);
    }} />;
  const auto = type && <button type="button" disabled className={`${segmentedItem} cursor-not-allowed text-mt-muted hover:bg-transparent`}>Auto CMS</button>;

  return <li data-download={kind} className="grid min-w-0 content-start gap-3 rounded-xl border border-mt-border bg-white p-4">
    <h4 className="text-xs font-extrabold text-mt-ink">{label}</h4>
    {(editing || type) && <div role="group" aria-label={`Modo de ${label}`} className={segmented}>
      {auto}
      {editing && type && <button type="button" aria-pressed={mode === "upload"} className={segmentedItem} disabled={busy}
        onClick={() => { setMode("upload"); setError(""); }}>Subir</button>}
      {editing && <button type="button" aria-pressed={mode === "link"} className={segmentedItem} disabled={busy}
        onClick={() => { setMode("link"); setError(""); }}>Enlace</button>}
    </div>}
    {type && <p className="flex items-center gap-1 text-xs text-mt-muted"><Sparkles className="size-3.5 shrink-0" aria-hidden="true" />Auto CMS: Disponible con la spec 006</p>}
    {!editing ? current ? <a href={current.url} className="inline-flex min-h-11 min-w-0 items-center gap-1.5 text-xs font-bold break-all text-mt-blue underline">
      {current.mode === "upload" ? <FileText className="size-3.5 shrink-0" aria-hidden="true" /> : <Link2 className="size-3.5 shrink-0" aria-hidden="true" />}
      {current.mode === "upload" ? `${current.fileName ?? label}${current.bytes ? ` · ${formatBytes(current.bytes)}` : ""}` : current.url}</a> :
      <p className="text-xs text-mt-muted">Sin archivo ni enlace.</p> :
      mode === "upload" && type ? current?.mode === "upload" ? <div className="grid gap-2">
        <p className="flex min-w-0 items-center gap-1.5 text-xs text-mt-ink"><FileText className="size-3.5 shrink-0 text-mt-blue" aria-hidden="true" />
          <span className="truncate font-bold">{current.fileName ?? label}</span>
          {current.bytes !== null && <span className="shrink-0 text-mt-secondary">{formatBytes(current.bytes)}</span>}</p>
        <div className="flex flex-wrap gap-2">
          <label className={`${buttonSecondary} cursor-pointer focus-within:outline-2 focus-within:outline-mt-blue`}>
            <RefreshCw className="size-3.5" aria-hidden="true" />Reemplazar{fileInput}</label>
          <button type="button" className={`${buttonSecondary} hover:text-rose-700`} aria-label={`Quitar ${label}`} disabled={blocked} onClick={remove}>
            <Trash2 className="size-3.5" aria-hidden="true" />Quitar</button>
        </div>
      </div> : <label className="flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-mt-border-strong p-2.5 text-xs font-semibold text-mt-secondary hover:border-mt-blue focus-within:outline-2 focus-within:outline-mt-blue">
        <Upload className="size-3.5 text-mt-blue" aria-hidden="true" />
        <span className="truncate">{busy ? "Subiendo…" : "Seleccionar archivo..."}</span>{fileInput}</label> :
      <div className="grid gap-2">
        <input type="url" inputMode="url" aria-label={`Enlace de ${label}`} value={link} placeholder="https://drive.google.com/..." readOnly={blocked}
          aria-invalid={error === LINK_ERROR || undefined} className={`${field} text-xs`} onChange={(event) => setLink(event.currentTarget.value)} />
        <div className="flex flex-wrap gap-2">
          <button type="button" className={buttonSecondary} aria-label={`Guardar enlace de ${label}`} disabled={blocked} onClick={saveLink}>
            <Link2 className="size-3.5" aria-hidden="true" />Guardar enlace</button>
          {current && <button type="button" className={`${buttonSecondary} hover:text-rose-700`} aria-label={`Quitar ${label}`} disabled={blocked} onClick={remove}>
            <Trash2 className="size-3.5" aria-hidden="true" />Quitar</button>}
        </div>
        {current?.mode === "link" && <a href={current.url} className="truncate text-xs text-mt-blue underline">{current.url}</a>}
      </div>}
    {error && <p role="alert" className="text-xs font-semibold text-rose-700">{error}</p>}
  </li>;
}

/**
 * «Recursos descargables» of section 3 (spec 010 D1, D4, D15, D16): Word and PDF by «Subir» (route `descargables`) or
 * «Enlace», social content by «Enlace» only. Each write goes through `editing.commit`, which supplies and bumps the version.
 */
export default function Downloads({ programId, items, editing }: { programId: string; items: Downloads; editing?: BlockEditing }) {
  return <section aria-labelledby="recursos-descargables" className="grid gap-3">
    <h3 id="recursos-descargables" className="text-xs font-extrabold tracking-wider text-mt-blue uppercase">Recursos descargables</h3>
    <ul className="grid gap-3.5 lg:grid-cols-3">{KINDS.map((entry) =>
      <DownloadCard key={entry.kind} {...entry} programId={programId} saved={items[entry.kind]} editing={editing} />)}</ul>
  </section>;
}
