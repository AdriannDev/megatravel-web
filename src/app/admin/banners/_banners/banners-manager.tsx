"use client";

import { ArrowDown, ArrowUp, CircleCheck, Clock, Edit3, EyeOff, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { confirmDelete, previewDelete } from "../../programas/actions";
import { ConfirmDelete } from "../../_ui/confirm-delete";
import { PageHeader } from "../../_ui/page-header";
import { SafeImage } from "../../_ui/safe-image";
import { StatePill } from "../../_ui/state-pill";
import { buttonPrimary } from "../../_ui/styles";
import { useToast } from "../../_ui/toast";
import { createBannerAction, reorderBannersAction, setBannerStateAction, updateBannerAction } from "../actions";
import BannerForm, { slots, type Banner, type BannerFields } from "./banner-form";

type Slot = Banner["slot"];
type Result = { error: string } | { id?: string; version?: number; updated?: number };

const messages: Record<string, string> = {
  conflict: "Los datos cambiaron. Se cargó la versión actual.",
  forbidden: "Tu rol no permite realizar esta acción.",
  validation: "Revisa los datos ingresados.",
};
const connection = "No se pudo completar la acción. Revisa el listado antes de reintentar.";
const order = Object.keys(slots) as Slot[];
const pillClass = "inline-flex min-h-11 items-center rounded-xl border px-3.5 text-xs font-bold transition-colors cursor-pointer aria-pressed:border-mt-blue aria-pressed:bg-mt-blue aria-pressed:text-white border-mt-border bg-white text-mt-secondary hover:border-mt-blue";
const iconButton = "grid size-11 place-items-center rounded-lg text-mt-muted transition-colors hover:bg-mt-blue-soft hover:text-mt-blue disabled:opacity-40 disabled:hover:bg-transparent";

export default function BannersManager({ banners, canWrite, canDelete }: { banners: Banner[]; canWrite: boolean; canDelete: boolean }) {
  const router = useRouter();
  const { toast } = useToast();
  const [filter, setFilter] = useState<Slot | "all">("all");
  const [editing, setEditing] = useState<Banner | null>();
  const [deleting, setDeleting] = useState<Banner>();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const sorted = [...banners].sort((a, b) => order.indexOf(a.slot) - order.indexOf(b.slot) || a.position - b.position);
  const shown = sorted.filter((banner) => filter === "all" || banner.slot === filter);
  const positionFor = (slot: Slot) => 1 + Math.max(0, ...banners.filter((row) => row.slot === slot).map((row) => row.position));

  /** Runs the action; a conflict or any failure is a toast and a refresh (C15). `inline` keeps form errors in the panel. */
  function run(action: () => Promise<Result>, done?: (result: Result) => Promise<unknown> | void, inline = false) {
    setError("");
    startTransition(async () => {
      try {
        const result = await action();
        if ("error" in result) {
          const message = messages[result.error] ?? connection;
          if (inline && result.error !== "conflict") setError(message);
          else {
            toast(message, result.error === "conflict" ? "warning" : "error");
            setEditing(undefined);
          }
        } else await done?.(result);
      } catch {
        toast(connection, "error");
      }
      startTransition(() => router.refresh());
    });
  }

  function save(fields: BannerFields, publish: boolean) {
    run(() => editing ? updateBannerAction({ ...fields, id: editing.id, version: editing.version }) : createBannerAction(fields), async (result) => {
      const published = editing?.state === "publicado";
      if (publish !== published && "id" in result && result.id && result.version) {
        const changed = await setBannerStateAction({ id: result.id, version: result.version, state: publish ? "publicado" : "retirado" });
        if ("error" in changed) toast(messages[changed.error] ?? connection, "error");
      }
      setEditing(undefined);
      toast(editing ? "Banner guardado" : "Banner creado");
    }, true);
  }

  function toggle(banner: Banner) {
    const state = banner.state === "publicado" ? "retirado" : "publicado";
    run(() => setBannerStateAction({ id: banner.id, version: banner.version, state }),
      () => { toast(state === "publicado" ? `${banner.alt} publicado` : `${banner.alt} oculto`); });
  }

  function move(banner: Banner, direction: -1 | 1) {
    const group = sorted.filter((row) => row.slot === banner.slot);
    const index = group.indexOf(banner);
    [group[index], group[index + direction]] = [group[index + direction], group[index]];
    run(() => reorderBannersAction({ slot: banner.slot, items: group.map(({ id, version }, i) => ({ id, version, position: i + 1 })) }));
  }

  return <div className="@container min-w-0 space-y-5">
    <PageHeader eyebrow="bloqueosmegatravel.pe" title="Banners y popups de portada" id="titulo-banners" readOnly={!canWrite}
      description="Configura el banner hero, los dos banners de la grilla de productos, el rompetráfico y los popups."
      actions={canWrite && <button type="button" className={buttonPrimary} disabled={pending} onClick={() => { setError(""); setEditing(null); }}>
        <Plus className="size-4" aria-hidden="true" />Nuevo Banner
      </button>} />

    <div role="group" aria-label="Filtrar por ubicación" className="flex flex-wrap gap-2">
      {([["all", "Todos"], ...Object.entries(slots)] as [Slot | "all", string][]).map(([key, text]) =>
        <button key={key} type="button" aria-pressed={filter === key} className={pillClass} onClick={() => setFilter(key)}>{text}</button>)}
    </div>
    {(filter === "fin_catalogo" || filter === "fin_catalogo_contador") && <p className="text-xs text-mt-muted">
      Esta ubicación ocupa un espacio de la grilla. Se muestra el primer banner activo y vigente según su orden.</p>}

    {!shown.length ? <p className="rounded-xl border border-dashed border-mt-border-strong bg-white px-4 py-6 text-center text-sm text-mt-muted">
      Aún no hay banners en esta ubicación.</p>
      : <ul aria-label="Banners" className="grid grid-cols-1 gap-3 @min-[660px]:grid-cols-2">
        {shown.map((banner) => {
          const group = sorted.filter((row) => row.slot === banner.slot);
          const index = group.indexOf(banner);
          const published = banner.state === "publicado";
          return <li key={banner.id} className="flex min-w-0 items-start gap-3 rounded-xl border border-mt-border bg-white p-3 sm:gap-4">
            <div className="grid h-16 w-21 shrink-0 place-items-center overflow-hidden rounded-lg border border-mt-border bg-mt-canvas @min-[900px]:h-22 @min-[900px]:w-32">
              <SafeImage key={banner.media?.url} src={banner.media?.kind === "image" ? banner.media.url : banner.slides[0]?.media.url}
                alt={banner.alt} fallbackLabel={banner.media?.kind === "video" ? "Video" : "Sin imagen"} className="size-full object-contain" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold">
                <span className="text-mt-blue-dark">{slots[banner.slot]}</span>
                {banner.slot === "fin_catalogo_contador" && banner.countdownEnabled && <span className="inline-flex items-center gap-1 rounded bg-mt-orange-soft px-1.5 py-0.5 text-mt-orange-ink">
                  <Clock className="size-3" aria-hidden="true" />Contador activo</span>}
              </div>
              <h2 className="mt-1 font-heading text-sm leading-snug font-bold wrap-break-word text-mt-ink">{banner.alt}</h2>
              {banner.title && <p className="mt-0.5 text-xs wrap-break-word text-mt-secondary">{banner.title}</p>}
              <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-mt-muted">
                <span>Orden #{banner.position}</span>
                {banner.startsOn && <span>Desde <time dateTime={banner.startsOn}>{banner.startsOn}</time></span>}
                {banner.endsOn && <span>Hasta <time dateTime={banner.endsOn}>{banner.endsOn}</time></span>}
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                {canWrite ? <button type="button" aria-pressed={published} disabled={pending} onClick={() => toggle(banner)}
                  aria-label={`Visibilidad de ${banner.alt}: ${published ? "publicado" : "oculto"}`}
                  className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3 text-xs font-bold transition-colors ${published
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100" : "border-mt-border bg-mt-canvas text-mt-secondary hover:bg-mt-blue-soft"}`}>
                  {published ? <CircleCheck className="size-3.5" aria-hidden="true" /> : <EyeOff className="size-3.5" aria-hidden="true" />}
                  {published ? "Publicado" : "Oculto"}
                </button> : <StatePill state={published ? "publicado" : "oculto"} />}
                {canWrite && <div className="flex flex-wrap items-center">
                  <button type="button" className={iconButton} disabled={pending || index === 0} aria-label={`Subir ${banner.alt}`} onClick={() => move(banner, -1)}>
                    <ArrowUp className="size-4" aria-hidden="true" /></button>
                  <button type="button" className={iconButton} disabled={pending || index === group.length - 1} aria-label={`Bajar ${banner.alt}`} onClick={() => move(banner, 1)}>
                    <ArrowDown className="size-4" aria-hidden="true" /></button>
                  <button type="button" aria-label={`Editar ${banner.alt}`} onClick={() => { setError(""); setEditing(banner); }}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-xs font-bold text-mt-blue transition-colors hover:bg-mt-blue-soft">
                    <Edit3 className="size-3.5" aria-hidden="true" />Editar</button>
                  {canDelete && <button type="button" aria-label={`Eliminar ${banner.alt}`} onClick={() => setDeleting(banner)}
                    className="grid size-11 place-items-center rounded-lg text-mt-muted transition-colors hover:bg-rose-50 hover:text-rose-700">
                    <Trash2 className="size-4" aria-hidden="true" /></button>}
                </div>}
              </div>
            </div>
          </li>;
        })}
      </ul>}

    {canWrite && editing !== undefined && <BannerForm key={editing ? `${editing.id}:${editing.version}` : "new"} banner={editing}
      positionFor={positionFor} pending={pending} error={error} onSave={save} onCancel={() => { setError(""); setEditing(undefined); }} />}
    {canDelete && deleting && <ConfirmDelete title={`Eliminar ${deleting.alt}`} description="Esta eliminación es permanente. Los medios de la biblioteca se conservan."
      preview={() => previewDelete("banner", deleting.id)} confirm={(confirmation) => confirmDelete("banner", deleting.id, confirmation)}
      onClose={() => setDeleting(undefined)} onDeleted={() => {
        setDeleting(undefined);
        toast("Banner eliminado");
        document.getElementById("titulo-banners")?.focus();
        router.refresh();
      }} />}
  </div>;
}
