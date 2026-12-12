"use client";

/**
 * MediaPicker — image picker of Banners and Tours (spec 018 D2, B7, R7; prototype `MediaPickerModal`).
 *
 * Mount it to open it. It lists the images of its context's library folder (24 per page, «Cargar más») and uploads new ones
 * through `/admin/selector-medios/[contexto]`, which applies the types and limits of `src/lib/media`.
 *
 * Props:
 * - `context`: "banners" | "tours" (folder and permission are fixed by the server).
 * - `title` (string): dialog title, e.g. «Elegir imagen de banner».
 * - `videos?` (boolean): also list the library's existing videos, labelled «Video» (banner main media, spec 005). Upload stays image-only.
 * - `onSelect({ id, title, url, kind })`: the chosen image; the picker then calls `onClose()`.
 * - `onClose()`: «Cancelar», «Cerrar» or Escape.
 */
import { Check, Upload, Video } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { listPickerMediaAction } from "../../../lib/media/picker-actions";
import { AdminDialog } from "../_ui/dialog";
import { SafeImage } from "../_ui/safe-image";
import { buttonPrimary, buttonSecondary } from "../_ui/styles";

export type PickedImage = { id: string; title: string; url: string | null; kind: "image" | "video" };
type Item = PickedImage & { width: number | null; height: number | null };

const PAGE_SIZE = 24;
const ACCEPT = "image/jpeg,image/png,image/webp,image/avif";
const uploadErrors: Record<number, string> = {
  400: "El archivo no es una imagen válida (JPG, PNG, WebP o AVIF).",
  401: "Tu sesión terminó. Vuelve a iniciar sesión.",
  403: "Tu rol no permite subir imágenes aquí.",
  413: "La imagen supera el límite de 10 MB.",
};

export function MediaPicker({ context, title, videos = false, onSelect, onClose }: {
  context: "banners" | "tours"; title: string; videos?: boolean; onSelect: (image: PickedImage) => void; onClose: () => void;
}) {
  const [items, setItems] = useState<Item[]>([]);
  const [nextPage, setNextPage] = useState<number | null>(null);
  const [failed, setFailed] = useState<number | null>(null);
  const [selected, setSelected] = useState<string>();
  const [uploadError, setUploadError] = useState("");
  const [loading, startLoad] = useTransition();
  const [uploading, startUpload] = useTransition();

  const fetchPage = (page: number) => async () => {
      const result = await listPickerMediaAction(context, videos ? { page, pageSize: PAGE_SIZE } : { kind: "image", page, pageSize: PAGE_SIZE }).catch(() => null);
      if (!result || "error" in result) {
        setFailed(page);
        return;
      }
      const loaded = result.items.map(({ id, title: name, url, width, height, kind }) => ({ id, title: name, url, width, height, kind }));
      setItems((current) => page === 1 ? loaded : [...current, ...loaded.filter(({ id }) => !current.some((item) => item.id === id))]);
      setNextPage(result.nextPage);
  };

  function load(page: number) {
    setFailed(null);
    startLoad(fetchPage(page));
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps -- first page once, when the picker opens
  useEffect(() => startLoad(fetchPage(1)), []);

  function upload(file: File) {
    const data = new FormData();
    data.set("file", file);
    data.set("title", file.name.slice(0, 160));
    setUploadError("");
    startUpload(async () => {
      try {
        const response = await fetch(`/admin/selector-medios/${context}`, { method: "POST", body: data });
        if (!response.ok) {
          setUploadError(uploadErrors[response.status] ?? "No se pudo subir la imagen. Inténtalo de nuevo.");
          return;
        }
        const { data: asset } = await response.json() as { data: Item };
        const item = { id: asset.id, title: asset.title, url: asset.url, width: asset.width, height: asset.height, kind: "image" as const };
        setItems((current) => [item, ...current.filter(({ id }) => id !== item.id)]);
        setSelected(item.id);
      } catch {
        setUploadError("No se pudo subir la imagen. Inténtalo de nuevo.");
      }
    });
  }

  const choice = items.find(({ id }) => id === selected);

  return (
    <AdminDialog title={title} size="xl" onClose={onClose} busy={uploading}
      description={`Elige ${videos ? "una imagen o un video" : "una imagen"} de la biblioteca o sube una imagen nueva (JPG, PNG, WebP o AVIF, hasta 10 MB).`}
      footer={<>
        <p className="me-auto self-center text-xs font-semibold text-mt-secondary">{choice ? `1 ${choice.kind === "video" ? "video seleccionado" : "imagen seleccionada"}` : "Nada seleccionado"}</p>
        <button type="button" className={buttonSecondary} disabled={uploading} onClick={onClose}>Cancelar</button>
        <button type="button" className={buttonPrimary} disabled={!choice || uploading} onClick={() => {
          if (!choice) return;
          onSelect({ id: choice.id, title: choice.title, url: choice.url, kind: choice.kind });
          onClose();
        }}>{videos ? "Usar selección" : "Usar imagen"}</button>
      </>}>
      <div className="grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-mt-muted">{context === "tours" ? "Carpeta: Tours opcionales" : "Carpeta: Banners"}</p>
          <label className={`${buttonSecondary} has-focus-visible:outline-2 has-focus-visible:outline-mt-blue ${uploading ? "pointer-events-none opacity-50" : ""}`}>
            <Upload className="size-4" aria-hidden="true" />
            {uploading ? "Subiendo…" : "Subir imagen"}
            <input type="file" accept={ACCEPT} className="sr-only" disabled={uploading} onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = "";
              if (file) upload(file);
            }} />
          </label>
        </div>
        {uploadError && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">{uploadError}</p>}
        {uploading && <p role="status" className="sr-only">Subiendo imagen…</p>}
        {failed === 1 && !items.length ? <div className="grid justify-items-start gap-2">
          <p role="alert" className="text-sm text-rose-800">No se pudieron cargar las imágenes.</p>
          <button type="button" className={buttonSecondary} disabled={loading} onClick={() => load(1)}>Reintentar</button>
        </div> : !items.length ? <p role="status" className="py-10 text-center text-sm text-mt-muted">
          {loading ? "Cargando imágenes…" : videos ? "Aún no hay imágenes ni videos en esta carpeta." : "Aún no hay imágenes en esta carpeta."}</p>
          : <ul aria-label={videos ? "Medios de la biblioteca" : "Imágenes de la biblioteca"} className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {items.map((item) => {
              const active = item.id === selected;
              return <li key={item.id}>
                <button type="button" aria-pressed={active} aria-label={`${item.kind === "video" ? "Video: " : ""}${item.title}${item.width && item.height ? `, ${item.width} × ${item.height}` : ""}`}
                  onClick={() => setSelected(active ? undefined : item.id)}
                  className={`group relative block w-full cursor-pointer overflow-hidden rounded-xl border text-left transition-colors ${active ? "border-mt-blue ring-2 ring-mt-blue" : "border-mt-border hover:border-mt-blue"}`}>
                  <span className="block aspect-4/3 overflow-hidden bg-mt-canvas">
                    {item.kind === "video" ? <span className="grid size-full place-items-center bg-linear-to-br from-mt-ink to-mt-blue-dark text-white">
                      <Video className="size-8" aria-hidden="true" /></span>
                      : <SafeImage src={item.url ?? undefined} alt="" fallbackLabel="Sin vista previa" className="size-full object-cover" />}
                    {item.kind === "video" && <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-md bg-mt-ink px-1.5 py-0.5 text-xs font-bold text-white">
                      <Video className="size-3" aria-hidden="true" /><span>Video</span></span>}
                  </span>
                  {active && <span className="absolute top-2 right-2 grid size-6 place-items-center rounded-full bg-mt-blue text-white shadow">
                    <Check className="size-3.5" aria-hidden="true" />
                  </span>}
                  <span className="block bg-white p-2">
                    <span className="block truncate text-xs font-semibold text-mt-ink">{item.title}</span>
                    {item.width && item.height && <span className="mt-0.5 block text-xs text-mt-muted">{item.width} × {item.height}</span>}
                  </span>
                </button>
              </li>;
            })}
          </ul>}
        {failed !== null && failed > 1 && <p role="alert" className="text-sm text-rose-800">No se pudieron cargar más imágenes.</p>}
        {nextPage !== null && <button type="button" className={`${buttonSecondary} justify-self-center`} disabled={loading}
          onClick={() => load(nextPage)}>{loading ? "Cargando…" : "Cargar más"}</button>}
      </div>
    </AdminDialog>
  );
}
