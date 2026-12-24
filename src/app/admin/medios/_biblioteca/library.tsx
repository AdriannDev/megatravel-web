"use client";

/**
 * MediaLibrary — «Biblioteca Visual» (spec 010 §2, R1–R3, R9, D5, D10, D11, UX3, UX5–UX7, UX10; prototype `MediaLibraryView`).
 *
 * Folders with counts, search by title or tag, 48 images per page with «Cargar más», upload of several images (one request per
 * file to `/api/admin/medios/imagen`), «Editar datos» and «Eliminar recurso» with the usage check.
 */
import { Folder, Image as ImageIcon, Pencil, Search, Tag, Trash2, Upload } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import type { LibraryAsset, MediaUsage } from "../../../../lib/media/library";
import type { MediaFolder } from "../../../../lib/media/rules";
import { IMAGE_ACCEPT, MEDIA_FOLDERS, MEDIA_FOLDER_LABELS, UPLOAD_FAILED, titleOf, uploadErrors } from "../../_picker/media-picker";
import { PageHeader } from "../../_ui/page-header";
import { SafeImage } from "../../_ui/safe-image";
import { buttonPrimary, buttonSecondary } from "../../_ui/styles";
import { useToast } from "../../_ui/toast";
import { deleteMediaAssetAction, listLibraryAction, mediaUsageAction, updateMediaAssetAction } from "../actions";
import { DeleteDialog, EditDialog, type Draft } from "./dialogs";

type LibraryPage = { items: LibraryAsset[]; nextPage: number | null; counts: Record<MediaFolder, number>; total: number };
type Props = { initial: LibraryPage; canWrite: boolean; canDelete: boolean };
export type Deleting = { asset: LibraryAsset; usage: MediaUsage | null };

const SEARCH_DELAY = 300;
const dateFormat = new Intl.DateTimeFormat("es-PE", { day: "numeric", month: "short", year: "numeric", timeZone: "America/Lima" });

export function MediaLibrary({ initial, canWrite, canDelete }: Props) {
  const { toast } = useToast();
  const [data, setData] = useState(initial);
  const [folder, setFolder] = useState<MediaFolder | "all">("all");
  const [target, setTarget] = useState<MediaFolder>("programas");
  const [search, setSearch] = useState("");
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState<Draft | null>(null);
  const [editError, setEditError] = useState("");
  const [deleting, setDeleting] = useState<Deleting | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const [loading, startLoad] = useTransition();
  const [uploading, startUpload] = useTransition();
  const [saving, startSave] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const query = useRef({ folder, search: "" });
  useEffect(() => () => clearTimeout(timer.current), []);


  function load(page: number, next = query.current) {
    query.current = next;
    setFailed(false);
    startLoad(async () => {
      const filters = { ...(next.folder === "all" ? {} : { folder: next.folder }), ...(next.search ? { search: next.search } : {}), page };
      const result = await listLibraryAction(filters).catch(() => null);
      if (query.current !== next) return;
      if (!result || "error" in result) return setFailed(true);
      setData((current) => page === 1 ? result
        : { ...result, items: [...current.items, ...result.items.filter(({ id }) => !current.items.some((item) => item.id === id))] });
    });
  }

  function pickFolder(key: MediaFolder | "all") {
    setFolder(key);
    if (key !== "all") setTarget(key);
    load(1, { folder: key, search: query.current.search });
  }

  function upload(files: File[]) {
    const destination = target;
    startUpload(async () => {
      for (const file of files) {
        const body = new FormData();
        body.set("file", file);
        body.set("folder", destination);
        body.set("title", titleOf(file));
        body.set("alt", titleOf(file));
        try {
          const response = await fetch("/api/admin/medios/imagen", { method: "POST", body });
          if (!response.ok) {
            toast(`${file.name}. ${uploadErrors[response.status] ?? UPLOAD_FAILED}`, "error");
            continue;
          }
          const { data: asset } = await response.json() as { data: { title: string } };
          toast(`Imagen «${asset.title}» guardada en ${MEDIA_FOLDER_LABELS[destination]}.`);
        } catch {
          toast(`${file.name}. ${UPLOAD_FAILED}`, "error");
        }
      }
      load(1, { ...query.current });
    });
  }

  function saveEdit(draft: Draft) {
    const tags = [...new Set(draft.tags.split(",").map((tag) => tag.trim().toLowerCase()).filter(Boolean))];
    const input = { id: draft.asset.id, title: draft.title.trim(), alt: draft.alt.trim(), tags };
    setEditError("");
    startSave(async () => {
      const result = await updateMediaAssetAction(input).catch(() => null);
      if (!result || "error" in result) {
        return setEditError(result?.error === "forbidden" ? "Tu rol no permite editar este recurso."
          : result?.error === "validation" ? "Revisa los datos: título de 1 a 160 caracteres, texto alternativo hasta 240 y hasta 15 etiquetas de 40."
            : "No se pudieron guardar los datos. Inténtalo de nuevo.");
      }
      setData((current) => ({ ...current, items: current.items.map((item) => item.id === input.id ? { ...item, ...input } : item) }));
      setEditing(null);
      toast("Datos del recurso guardados.");
    });
  }

  function askDelete(asset: LibraryAsset) {
    setDeleteError("");
    setDeleting({ asset, usage: null });
    startSave(async () => {
      const usage = await mediaUsageAction(asset.id).catch(() => null);
      if (!usage || "error" in usage) return setDeleteError("No se pudo comprobar dónde se usa este recurso.");
      setDeleting({ asset, usage });
    });
  }

  function confirmDelete({ asset }: Deleting) {
    setDeleteError("");
    startSave(async () => {
      const result = await deleteMediaAssetAction(asset.id).catch(() => null);
      if (result && "error" in result && result.error === "in_use") return setDeleting({ asset, usage: result.usage });
      if (!result || "error" in result) {
        return setDeleteError(result?.error === "forbidden" ? "Tu rol no permite eliminar recursos." : "No se pudo eliminar el recurso. Inténtalo de nuevo.");
      }
      setData((current) => ({
        ...current, items: current.items.filter(({ id }) => id !== asset.id), total: current.total - 1,
        counts: { ...current.counts, [asset.folder]: current.counts[asset.folder] - 1 },
      }));
      setDeleting(null);
      toast("Recurso eliminado de la Biblioteca Visual.", "info");
    });
  }

  const all = Object.values(data.counts).reduce((total, count) => total + count, 0);

  return (
    <div className="grid gap-5">
      <PageHeader eyebrow="Activos Reutilizables Ordenados" title="Biblioteca Visual" id="titulo-biblioteca" readOnly={!canWrite}
        description={<span className="block max-w-lg">Organizada por carpetas para reutilizar fotos de programas, tours opcionales, aerolíneas, países y experiencias de pasajeros.</span>}
        actions={canWrite && <div className="flex items-center gap-2">
          <select aria-label="Carpeta destino al subir" title="Carpeta destino al subir" value={target} disabled={uploading}
            onChange={(event) => setTarget(event.currentTarget.value as MediaFolder)}
            className="min-h-11 rounded-xl border border-mt-border-strong bg-white px-3 text-xs font-semibold text-mt-ink">
            {MEDIA_FOLDERS.map((key) => <option key={key} value={key}>{`Carpeta: ${MEDIA_FOLDER_LABELS[key]}`}</option>)}
          </select>
          <label className={`${buttonPrimary} has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-mt-blue ${uploading ? "pointer-events-none opacity-60" : ""}`}>
            <Upload className="size-4" aria-hidden="true" />
            {uploading ? "Preparando imágenes…" : "Subir imágenes"}
            <input type="file" accept={IMAGE_ACCEPT} multiple className="sr-only" disabled={uploading} onChange={(event) => {
              const files = Array.from(event.currentTarget.files ?? []);
              event.currentTarget.value = "";
              if (files.length) upload(files);
            }} />
          </label>
        </div>} />

      <div className="grid grid-cols-12 items-start gap-5">
        <FolderList active={folder} counts={data.counts} all={all} onPick={pickFolder} />
        <section aria-labelledby="titulo-biblioteca" className="col-span-9 overflow-hidden rounded-2xl border border-mt-border bg-white">
          <div className="flex items-center justify-between gap-3 border-b border-mt-border p-4">
            <div className="relative max-w-md flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-mt-muted" aria-hidden="true" />
              <input type="search" value={search} aria-label="Buscar imagen por título o etiqueta" maxLength={200}
                placeholder="Buscar imagen por título o etiqueta..."
                onChange={(event) => {
                  const value = event.currentTarget.value;
                  setSearch(value);
                  clearTimeout(timer.current);
                  timer.current = setTimeout(() => load(1, { folder: query.current.folder, search: value.trim() }), SEARCH_DELAY);
                }}
                className="min-h-11 w-full rounded-xl border border-mt-border bg-mt-canvas py-2 pr-3 pl-9 text-xs text-mt-ink placeholder:text-mt-muted focus:border-mt-blue focus:bg-white" />
            </div>
            <p role="status" className="flex items-center gap-1.5 text-xs font-semibold text-mt-muted">
              <ImageIcon className="size-4 text-mt-blue" aria-hidden="true" />{`${data.total} archivo(s)`}
            </p>
          </div>
          <div className="p-4">
            {failed && <div className="mb-4 flex flex-wrap items-center gap-3">
              <p role="alert" className="text-sm text-rose-800">No se pudieron cargar las imágenes.</p>
              <button type="button" className={buttonSecondary} disabled={loading} onClick={() => load(1, { ...query.current })}>Reintentar</button>
            </div>}
            {data.items.length ? <ul aria-label="Imágenes de la biblioteca" aria-busy={loading} className="grid grid-cols-4 gap-3.5">
              {data.items.map((asset) => <LibraryCard key={asset.id} asset={asset} canEdit={canWrite} canDelete={canDelete}
                onEdit={() => {
                  setEditError("");
                  setEditing({ asset, title: asset.title, alt: asset.alt, tags: asset.tags.join(", ") });
                }}
                onDelete={() => askDelete(asset)} />)}
            </ul> : <p role="status" className="py-12 text-center text-xs text-mt-muted">
              {loading ? "Cargando imágenes…" : "No hay imágenes en esta carpeta con ese filtro."}</p>}
            {data.nextPage !== null && <div className="mt-4 flex justify-center">
              <button type="button" className={buttonSecondary} disabled={loading} onClick={() => load(data.nextPage ?? 1)}>
                {loading ? "Cargando…" : "Cargar más"}</button>
            </div>}
          </div>
        </section>
      </div>

      {editing && <EditDialog draft={editing} error={editError} busy={saving} onChange={setEditing} onSave={saveEdit} onClose={() => setEditing(null)} />}
      {deleting && <DeleteDialog deleting={deleting} error={deleteError} busy={saving} onConfirm={confirmDelete} onClose={() => setDeleting(null)} />}
    </div>
  );
}

function FolderList({ active, counts, all, onPick }: {
  active: MediaFolder | "all"; counts: Record<MediaFolder, number>; all: number; onPick: (key: MediaFolder | "all") => void;
}) {
  const entries: [MediaFolder | "all", string, number][] = [["all", "Todas las carpetas", all],
    ...MEDIA_FOLDERS.map((key) => [key, MEDIA_FOLDER_LABELS[key], counts[key]] as [MediaFolder, string, number])];
  return (
    <nav aria-label="Carpetas" className="col-span-3 rounded-2xl border border-mt-border bg-white p-3">
      <h2 className="px-2.5 py-1.5 text-xs font-bold tracking-wider text-mt-muted uppercase">{`Carpetas (${MEDIA_FOLDERS.length})`}</h2>
      <ul className="grid grid-cols-[minmax(0,1fr)] gap-1">
        {entries.map(([key, label, count]) => {
          const current = key === active;
          return <li key={key}>
            <button type="button" aria-pressed={current} onClick={() => onPick(key)}
              className={`flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 text-left text-xs font-bold transition-colors ${
                current ? "bg-mt-blue-soft text-mt-blue" : "text-mt-secondary hover:bg-mt-canvas hover:text-mt-blue"}`}>
              <span className="flex min-w-0 items-center gap-2">
                <Folder className={`size-4 shrink-0 ${current ? "text-mt-blue" : "text-mt-muted"}`} aria-hidden="true" />
                <span className="truncate">{label}</span>
              </span>
              <span className="rounded-full border border-mt-border bg-white px-2 py-0.5 text-xs font-bold text-mt-secondary">{count}</span>
            </button>
          </li>;
        })}
      </ul>
    </nav>
  );
}

const cardAction = "grid size-11 cursor-pointer place-items-center rounded-lg text-white shadow-sm transition focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

function LibraryCard({ asset, canEdit, canDelete, onEdit, onDelete }: {
  asset: LibraryAsset; canEdit: boolean; canDelete: boolean; onEdit: () => void; onDelete: () => void;
}) {
  return (
    <li className="group overflow-hidden rounded-xl border border-mt-border bg-white transition-colors hover:border-mt-blue focus-within:border-mt-blue">
      <div className="relative aspect-4/3 overflow-hidden bg-slate-100">
        <SafeImage src={asset.url ?? undefined} alt={asset.alt || asset.title} fallbackLabel={asset.title}
          className="size-full object-cover transition duration-300 group-hover:scale-105" />
        <span className="absolute top-2 left-2 max-w-[calc(100%-1rem)] truncate rounded bg-slate-900/75 px-2 py-0.5 text-xs font-bold text-white uppercase">
          {MEDIA_FOLDER_LABELS[asset.folder]}</span>
        {(canEdit || canDelete) && <div className="absolute top-1.5 right-1.5 flex gap-1 opacity-0 transition group-hover:opacity-100 group-focus-within:opacity-100">
          {canEdit && <button type="button" aria-label={`Editar datos de ${asset.title}`} title="Editar datos" onClick={onEdit}
            className={`${cardAction} bg-slate-900/80 hover:bg-slate-900`}><Pencil className="size-4" aria-hidden="true" /></button>}
          {canDelete && <button type="button" aria-label={`Eliminar ${asset.title}`} title="Eliminar recurso" onClick={onDelete}
            className={`${cardAction} bg-rose-700/95 hover:bg-rose-800`}><Trash2 className="size-4" aria-hidden="true" /></button>}
        </div>}
      </div>
      <div className="p-2.5">
        <p className="truncate text-xs font-bold text-mt-ink" title={asset.title}>{asset.title}</p>
        <p className="mt-1 flex items-center justify-between gap-2 text-xs text-mt-muted">
          <span>{asset.width && asset.height ? `${asset.width} × ${asset.height} px` : "WebP"}</span>
          <span>{dateFormat.format(new Date(asset.createdAt))}</span>
        </p>
        {asset.tags.length > 0 && <p className="mt-1.5 flex flex-wrap gap-1">
          {asset.tags.slice(0, 2).map((tag) => <span key={tag} className="inline-flex items-center gap-0.5 rounded bg-mt-blue-soft px-1.5 py-0.5 text-xs text-mt-secondary">
            <Tag className="size-3" aria-hidden="true" />{tag}</span>)}
        </p>}
        <p className="mt-1.5 text-xs font-semibold text-mt-secondary">{`Usada en ${asset.usageCount}`}</p>
      </div>
    </li>
  );
}
