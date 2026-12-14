"use client";

import { ImageIcon, NotebookPen } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type ChangeEvent, type FormEvent } from "react";
import type { ContentError } from "../../../../../../../lib/content/programs";
import type { DepartureDetail } from "../../../../../../../lib/operations/detail";
import { AdminDialog } from "../../../../../_ui/dialog";
import { SafeImage } from "../../../../../_ui/safe-image";
import { buttonPrimary, field } from "../../../../../_ui/styles";
import { useToast } from "../../../../../_ui/toast";
import { Panel } from "../../../../_ui/panel";
import { addNoteAction } from "../actions";
import { formatTime } from "./format";

// Spec 019 §2 «Notas e imágenes» (operaciones-next/components/departure-detail.tsx `Notes`): notes and private images (R7).

type Attachment = DepartureDetail["attachments"][number];
type UploadResult = { ok: true; version: number } | ContentError;

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const CONFLICT = "Otra persona cambió esta salida. Se cargaron los datos actuales.";
const ERRORS = {
  forbidden: "Tu rol no permite realizar esta acción.",
  failure: "No pudimos confirmar el cambio. Revisa los datos actuales antes de reintentar.",
} as const;
const box = "rounded-xl border border-mt-border bg-mt-canvas p-[11px]";

/** Thumbnails of the signed URLs read for this request (≤ 300 s); a click opens the image in a dialog. */
function Gallery({ items, onView }: { items: Attachment[]; onView: (item: Attachment) => void }) {
  return (
    <ul className="grid list-none gap-2 sm:grid-cols-2">
      {items.map((item) => (
        <li key={item.id}>
          <button type="button" onClick={() => onView(item)} aria-label={`Ver ${item.name}`}
            className="grid w-full cursor-pointer overflow-hidden rounded-[9px] border border-mt-border bg-white text-left transition-colors hover:border-mt-blue">
            <SafeImage src={item.url} alt="" className="h-[118px] w-full object-cover object-top" />
            <span className="p-[7px] text-xs text-mt-ink wrap-anywhere">{item.name}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function NotesBoard({ detail, canWrite }: { detail: DepartureDetail; canWrite: boolean }) {
  const { row, notes, attachments, attachmentsUnavailable } = detail;
  const router = useRouter();
  const { toast } = useToast();
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [image, setImage] = useState<Attachment | null>(null);
  // Notes and images bump departure_operations.version; chain on the newest one known until the refresh brings it (ADR-005).
  const [chained, setChained] = useState(row.operationVersion);
  const version = Math.max(chained, row.operationVersion);

  function conflict() {
    toast(CONFLICT, "warning");
    router.refresh();
  }

  async function saveNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const body = note.trim();
    if (!body) return setError("Escribe una nota antes de guardarla.");
    setError("");
    setSaving(true);
    const result = await addNoteAction({ departureId: row.departureId, version, body }).catch(() => null);
    setSaving(false);
    if (result && "ok" in result) {
      setChained(result.operationVersion);
      setNote("");
      toast("Nota guardada.");
      router.refresh();
    } else if (result?.error === "conflict") conflict();
    else setError(result?.error === "forbidden" ? ERRORS.forbidden : ERRORS.failure);
  }

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const files = [...(input.files ?? [])];
    input.value = "";
    if (!files.length || uploading) return;
    if (files.some((file) => !IMAGE_TYPES.includes(file.type) || file.size > MAX_IMAGE_BYTES)) {
      return setError("Selecciona imágenes JPG, PNG o WebP de hasta 5 MB.");
    }
    setError("");
    setUploading(true);
    let current = version;
    let uploaded = 0;
    for (const file of files) {
      const form = new FormData();
      form.set("departureId", row.departureId);
      form.set("version", String(current));
      form.set("file", file);
      const result = await fetch("/api/admin/operaciones/adjuntos", { method: "POST", body: form })
        .then((response) => response.json() as Promise<UploadResult>)
        .catch(() => null);
      if (result && "ok" in result) {
        current = result.version;
        uploaded++;
        continue;
      }
      if (result?.error === "conflict") conflict();
      else if (result?.error === "validation") setError(`No pudimos procesar ${file.name}. Usa una imagen JPG, PNG o WebP de hasta 5 MB.`);
      else setError(result?.error === "forbidden" ? ERRORS.forbidden : ERRORS.failure);
      break;
    }
    setChained(current);
    setUploading(false);
    if (!uploaded) return;
    toast(uploaded === 1 ? "Imagen adjuntada." : "Imágenes adjuntadas.");
    router.refresh();
  }

  return (
    <>
      {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-800">{error}</p>}
      <div className="grid grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] items-start gap-[13px]">
        <Panel title="Notas de la salida" subtitle={`${notes.length} ${notes.length === 1 ? "registrada" : "registradas"}`}>
          <div className="grid gap-3 px-[15px] pb-[15px]">
            {canWrite && (
              <form onSubmit={saveNote} noValidate className="grid gap-2">
                <label className="grid gap-1 text-xs font-bold text-mt-secondary">
                  Nueva nota
                  <textarea name="note" className={field} rows={3} maxLength={1500} required value={note}
                    placeholder="Escribe indicaciones para el registro de pasajeros…" onChange={(event) => setNote(event.target.value)} />
                </label>
                <div>
                  <button type="submit" className={buttonPrimary} aria-busy={saving}>
                    <NotebookPen size={15} aria-hidden="true" /> {saving ? "Guardando…" : "Guardar nota"}
                  </button>
                </div>
              </form>
            )}
            {notes.map((item) => (
              <article key={item.id} className={`${box} text-sm`}>
                <p className="whitespace-pre-wrap text-mt-ink wrap-anywhere">{item.body}</p>
                <small className="text-xs text-mt-secondary">{formatTime(item.createdAt)}</small>
              </article>
            ))}
            {!notes.length && <p className="text-sm text-mt-muted">Todavía no hay notas.</p>}
          </div>
        </Panel>
        <Panel title="Imágenes adjuntas" subtitle={`${attachments.length} en esta salida`}>
          <div className="grid gap-3 px-[15px] pb-[15px]">
            {attachmentsUnavailable ? (
              <p role="status" className={`${box} border-amber-300 bg-amber-50 text-sm text-amber-900`}>
                Las imágenes no están disponibles en este momento. No se pueden ver ni subir imágenes hasta que el servicio responda.
              </p>
            ) : <>
              {canWrite && (
                <label className={`${box} grid cursor-pointer gap-1 border-dashed border-mt-border-strong text-xs font-bold text-mt-secondary focus-within:outline-2 focus-within:outline-mt-blue`}>
                  <span className="flex items-center gap-2 text-sm text-mt-ink"><ImageIcon size={16} aria-hidden="true" />
                    {uploading ? "Preparando imágenes…" : "Subir imágenes"}</span>
                  <input type="file" name="images" accept="image/jpeg,image/png,image/webp" multiple disabled={uploading} aria-busy={uploading}
                    className="min-h-11 text-sm font-normal text-mt-secondary file:me-3 file:min-h-11 file:cursor-pointer file:rounded-xl file:border file:border-mt-border-strong file:bg-white file:px-3 file:font-bold file:text-mt-secondary"
                    onChange={upload} />
                  <small className="text-xs font-normal text-mt-muted">JPG, PNG o WebP de hasta 5 MB</small>
                </label>
              )}
              {attachments.length ? <Gallery items={attachments} onView={setImage} /> : <p className="text-sm text-mt-muted">Todavía no hay imágenes.</p>}
            </>}
          </div>
        </Panel>
      </div>
      {image && (
        <AdminDialog title={image.name} size="xl" onClose={() => setImage(null)}>
          <SafeImage src={image.url} alt={image.name} className="max-h-[72vh] w-full bg-mt-blue-soft object-contain" />
        </AdminDialog>
      )}
    </>
  );
}
