"use client";

/**
 * MediaPicker — «Seleccionar de la Biblioteca Visual» (spec 018 B7, spec 010 §2, R5, D12, UX4; prototype `MediaPickerModal`).
 *
 * Mount it to open it. Folders with their counts and «Todas las carpetas», search by title or tag, 24 images per page with
 * «Cargar más», and «Subir imagen» through `/admin/selector-medios/[contexto]` (the server fixes folder and permission).
 *
 * Props:
 * - `context`: "banners" | "tours" | "aerolineas" | "programas" | "pasajeros"; the initial folder is the context's upload folder.
 * - `title?` (string): dialog title, «Seleccionar de la Biblioteca Visual» by default.
 * - `multi?` (boolean): checkboxes, counter and «Añadir seleccionadas»; without it, choosing an image closes the dialog.
 * - `excludeIds?` (string[]): images already in the slot, marked «Ya añadida» and not selectable (D12).
 * - `videos?` (boolean): also list the library's videos, labelled «Video» (banner main media, spec 005). Upload stays image-only.
 * - `onSelect`: `programas` and `pasajeros` receive `PickedImage[]` (frozen for spec 010 T3); `banners`, `aerolineas` and `tours` keep
 *   receiving one `PickedImage`, as their callers expect. The picker then calls `onClose()`.
 * - `onClose()`: «Cancelar», «Cerrar» or Escape.
 */
import { Check, Folder, Search, Upload, Video } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import { listPickerMediaAction } from "../../../lib/media/picker-actions";
import type { MediaFolder } from "../../../lib/media/rules";
import { listLibraryAction } from "../medios/actions";
import { AdminDialog } from "../_ui/dialog";
import { SafeImage } from "../_ui/safe-image";
import { buttonPrimary, buttonSecondary } from "../_ui/styles";
import { useToast } from "../_ui/toast";

export type PickedImage = { id: string; title: string; url: string | null; kind: "image" | "video" };
type Item = PickedImage & { width: number | null; height: number | null };

/** The 6 fixed folders (D3) with the prototype's labels and order. */
export const MEDIA_FOLDER_LABELS: Record<MediaFolder, string> = {
  programas: "Programas",
  tours_opcionales: "Tours Opcionales",
  experiencias_pasajeros: "Experiencias de Pasajeros",
  aerolineas: "Aerolíneas",
  paises_banderas: "Países y Banderas",
  banners: "Banners",
};
export const MEDIA_FOLDERS = Object.keys(MEDIA_FOLDER_LABELS) as MediaFolder[];
const UPLOAD_FOLDER = { aerolineas: "aerolineas", banners: "banners", tours: "tours_opcionales", programas: "programas", pasajeros: "experiencias_pasajeros" } as const;

const PAGE_SIZE = 24;
const SEARCH_DELAY = 300;
export const IMAGE_ACCEPT = "image/jpeg,image/png,image/webp,image/avif";
export const uploadErrors: Record<number, string> = {
  400: "El archivo no es una imagen válida (JPG, PNG, WebP o AVIF).",
  401: "Tu sesión terminó. Vuelve a iniciar sesión.",
  403: "Tu rol no permite subir imágenes aquí.",
  413: "La imagen supera el límite de 10 MB.",
};
export const UPLOAD_FAILED = "No se pudo subir la imagen. Inténtalo de nuevo.";
/** D10: title = file name without its extension, and alt = title. */
export const titleOf = (file: File) => file.name.replace(/\.[^/.]+$/, "").slice(0, 160) || "Imagen";

type Common = { title?: string; multi?: boolean; excludeIds?: string[]; videos?: boolean; onClose: () => void };
type MediaPickerProps = Common & (
  | { context: "programas" | "pasajeros"; onSelect: (items: PickedImage[]) => void }
  | { context: "banners" | "tours" | "aerolineas"; onSelect: (image: PickedImage) => void }
);

const picked = ({ id, title, url, kind }: Item): PickedImage => ({ id, title, url, kind });

export function MediaPicker(props: MediaPickerProps) {
  const { context, title = "Seleccionar de la Biblioteca Visual", multi = false, excludeIds = [], videos = false, onClose } = props;
  const { toast } = useToast();
  const [folder, setFolder] = useState<MediaFolder | "all">(UPLOAD_FOLDER[context]);
  const [search, setSearch] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [counts, setCounts] = useState<{ all: number; folders: Record<MediaFolder, number> } | null>(null);
  const [nextPage, setNextPage] = useState<number | null>(null);
  const [failed, setFailed] = useState<number | null>(null);
  const [chosen, setChosen] = useState<Item[]>([]);
  const [loading, startLoad] = useTransition();
  const [uploading, startUpload] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const filtersOf = (next: { folder: MediaFolder | "all"; query: string }, page: number) => ({
    ...(videos ? {} : { kind: "image" as const }), ...(next.folder === "all" ? {} : { folder: next.folder }),
    ...(next.query ? { search: next.query } : {}), page, pageSize: PAGE_SIZE,
  });
  const current = useRef({ folder, query: "" });

  const fetchPage = (page: number, next = current.current) => async () => {
    const [result, library] = await Promise.all([
      listPickerMediaAction(context, filtersOf(next, page)).catch(() => null),
      page === 1 && context !== "aerolineas" ? listLibraryAction(next.query ? { search: next.query } : {}).catch(() => null) : null,
    ]);
    if (current.current !== next) return;
    if (library && "counts" in library) setCounts({ all: library.total, folders: library.counts });
    if (!result || "error" in result) {
      setFailed(page);
      return;
    }
    const loaded = result.items.map(({ id, title: name, url, width, height, kind }) => ({ id, title: name, url, width, height, kind }));
    setItems((shown) => page === 1 ? loaded : [...shown, ...loaded.filter(({ id }) => !shown.some((item) => item.id === id))]);
    setNextPage(result.nextPage);
  };

  /** Loads `page`; a new folder or search (`next`) starts again from page 1 and drops answers to older filters. */
  function load(page: number, next = current.current) {
    current.current = next;
    setFailed(null);
    startLoad(fetchPage(page, next));
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps -- first page once, when the picker opens
  useEffect(() => startLoad(fetchPage(1)), []);
  useEffect(() => () => clearTimeout(timer.current), []);

  function finish(selection: Item[]) {
    if (context === "banners" || context === "tours" || context === "aerolineas") (props.onSelect as (image: PickedImage) => void)(picked(selection[0]));
    else (props.onSelect as (items: PickedImage[]) => void)(selection.map(picked));
    onClose();
  }

  function choose(item: Item) {
    if (!multi) return finish([item]);
    setChosen((current) => current.some(({ id }) => id === item.id) ? current.filter(({ id }) => id !== item.id) : [...current, item]);
  }

  function upload(file: File) {
    const data = new FormData();
    data.set("file", file);
    data.set("title", titleOf(file));
    data.set("alt", titleOf(file));
    startUpload(async () => {
      try {
        const response = await fetch(`/admin/selector-medios/${context}`, { method: "POST", body: data });
        if (!response.ok) {
          toast(`${file.name}. ${uploadErrors[response.status] ?? UPLOAD_FAILED}`, "error");
          return;
        }
        const { data: asset } = await response.json() as { data: Item };
        const item = { id: asset.id, title: asset.title, url: asset.url, width: asset.width, height: asset.height, kind: "image" as const };
        if (!multi) return finish([item]);
        setItems((current) => [item, ...current.filter(({ id }) => id !== item.id)]);
        setChosen((current) => [...current, item]);
      } catch {
        toast(`${file.name}. ${UPLOAD_FAILED}`, "error");
      }
    });
  }

  const folderButton = (key: MediaFolder | "all", label: string, count: number | undefined) => {
    const active = folder === key;
    return <li key={key}>
      <button type="button" aria-pressed={active} onClick={() => {
        setFolder(key);
        load(1, { folder: key, query: current.current.query });
      }}
        className={`flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 text-left text-xs font-semibold transition-colors ${
          active ? "bg-mt-blue text-white" : "text-mt-secondary hover:bg-white hover:text-mt-blue"}`}>
        <span className="flex min-w-0 items-center gap-2"><Folder className="size-3.5 shrink-0" aria-hidden="true" /><span className="truncate">{label}</span></span>
        {count !== undefined && <span>{count}</span>}
      </button>
    </li>;
  };

  return (
    <AdminDialog title={title} size="xl" onClose={onClose} busy={uploading}
      description="Imágenes ordenadas por carpeta para reutilizar entre programas, opcionales y banners."
      footer={multi && <>
        <p role="status" className="me-auto self-center text-xs font-semibold text-mt-secondary">{chosen.length} imagen(es) seleccionada(s)</p>
        <button type="button" className={buttonSecondary} disabled={uploading} onClick={onClose}>Cancelar</button>
        <button type="button" className={buttonPrimary} disabled={!chosen.length || uploading} onClick={() => finish(chosen)}>Añadir seleccionadas</button>
      </>}>
      <div className="-mx-5 -my-4 flex h-[min(62dvh,560px)] min-h-0">
        {context !== "aerolineas" && <nav aria-label="Carpetas" className="w-52 shrink-0 overflow-y-auto border-e border-mt-border bg-mt-canvas p-3">
          <ul className="grid grid-cols-[minmax(0,1fr)] gap-1">
            {folderButton("all", "Todas las carpetas", counts?.all)}
            {MEDIA_FOLDERS.map((key) => folderButton(key, MEDIA_FOLDER_LABELS[key], counts?.folders[key]))}
          </ul>
        </nav>}
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-center gap-2 border-b border-mt-border p-3">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-mt-muted" aria-hidden="true" />
              <input type="search" value={search} aria-label="Buscar por nombre o etiqueta" maxLength={200}
                placeholder="Buscar por nombre o etiqueta (ej. capadocia, opcional, dubái)..."
                onChange={(event) => {
                  const value = event.currentTarget.value;
                  setSearch(value);
                  clearTimeout(timer.current);
                  timer.current = setTimeout(() => load(1, { folder: current.current.folder, query: value.trim() }), SEARCH_DELAY);
                }}
                className="min-h-11 w-full rounded-xl border border-mt-border bg-mt-canvas py-2 pr-3 pl-9 text-xs text-mt-ink placeholder:text-mt-muted focus:border-mt-blue focus:bg-white" />
            </div>
            <label className={`inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-mt-blue-soft px-3 text-xs font-bold text-mt-blue transition-colors hover:bg-mt-blue-selected has-focus-visible:outline-2 has-focus-visible:outline-mt-blue ${uploading ? "pointer-events-none opacity-50" : ""}`}>
              <Upload className="size-3.5" aria-hidden="true" />
              {uploading ? "Preparando imagen…" : "Subir imagen"}
              <input type="file" accept={IMAGE_ACCEPT} className="sr-only" disabled={uploading} onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                event.currentTarget.value = "";
                if (file) upload(file);
              }} />
            </label>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            {failed === 1 && !items.length ? <div className="grid justify-items-start gap-2">
              <p role="alert" className="text-sm text-rose-800">No se pudieron cargar las imágenes.</p>
              <button type="button" className={buttonSecondary} disabled={loading} onClick={() => load(1)}>Reintentar</button>
            </div> : !items.length ? <p role="status" className="py-12 text-center text-xs text-mt-muted">
              {loading ? "Cargando imágenes…" : "No hay imágenes en esta carpeta con ese filtro."}</p>
              : <ul aria-label={videos ? "Medios de la biblioteca" : "Imágenes de la biblioteca"} className="grid grid-cols-2 content-start gap-3 sm:grid-cols-3 md:grid-cols-4">
                {items.map((item) => <PickerCard key={item.id} item={item} multi={multi} taken={excludeIds.includes(item.id)}
                  selected={chosen.some(({ id }) => id === item.id)} onChoose={() => choose(item)} />)}
              </ul>}
            {failed !== null && failed > 1 && <p role="alert" className="mt-3 text-sm text-rose-800">No se pudieron cargar más imágenes.</p>}
            {nextPage !== null && <div className="mt-4 flex justify-center">
              <button type="button" className={buttonSecondary} disabled={loading} onClick={() => load(nextPage)}>{loading ? "Cargando…" : "Cargar más"}</button>
            </div>}
            {uploading && <p role="status" className="sr-only">Subiendo imagen…</p>}
          </div>
        </div>
      </div>
    </AdminDialog>
  );
}

function PickerCard({ item, multi, taken, selected, onChoose }: { item: Item; multi: boolean; taken: boolean; selected: boolean; onChoose: () => void }) {
  const size = item.width && item.height ? `${item.width} × ${item.height}` : "";
  return <li>
    <button type="button" disabled={taken} aria-pressed={multi && !taken ? selected : undefined} onClick={onChoose}
      aria-label={`${item.kind === "video" ? "Video: " : ""}${item.title}${size ? `, ${size}` : ""}${taken ? ", ya añadida" : ""}`}
      className={`group relative block w-full overflow-hidden rounded-xl border text-left transition-colors ${taken ? "cursor-not-allowed border-mt-border"
        : selected ? "cursor-pointer border-mt-blue ring-2 ring-mt-blue/25" : "cursor-pointer border-mt-border hover:border-mt-blue"}`}>
      <span className="relative block aspect-4/3 overflow-hidden bg-slate-100">
        {item.kind === "video" ? <span className="grid size-full place-items-center bg-linear-to-br from-mt-ink to-mt-blue-dark text-white">
          <Video className="size-8" aria-hidden="true" /></span>
          : <SafeImage src={item.url ?? undefined} alt="" fallbackLabel={item.title}
            className={`size-full object-cover transition duration-300 ${taken ? "opacity-50" : "group-hover:scale-105"}`} />}
        {item.kind === "video" && <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-md bg-mt-ink px-1.5 py-0.5 text-xs font-bold text-white">
          <Video className="size-3" aria-hidden="true" /><span>Video</span></span>}
        {taken && <span className="absolute inset-x-2 bottom-2 rounded-md bg-mt-ink/85 px-2 py-0.5 text-center text-xs font-bold text-white">Ya añadida</span>}
        {multi && !taken && <span aria-hidden="true" className={`absolute top-2 right-2 grid size-6 place-items-center rounded-full border-2 shadow ${
          selected ? "border-mt-blue bg-mt-blue text-white" : "border-white bg-white/80 text-transparent"}`}>
          <Check className="size-3.5" />
        </span>}
      </span>
      <span className="block bg-white p-2">
        <span className="block truncate text-xs font-semibold text-mt-ink">{item.title}</span>
        <span className="mt-0.5 block text-xs text-mt-muted">{size || (item.kind === "video" ? "Video" : "WebP")}</span>
      </span>
    </button>
  </li>;
}
