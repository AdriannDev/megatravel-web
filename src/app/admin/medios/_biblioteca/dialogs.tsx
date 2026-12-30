"use client";

/** «Editar datos» (D10) and «¿Eliminar recurso?» (D5, UX3) of the Biblioteca Visual; their state lives in `MediaLibrary`. */
import Link from "next/link";
import type { LibraryAsset, MediaUsage } from "../../../../lib/media/library";
import { slots as bannerSlots } from "../../banners/_banners/banner-form";
import { AdminDialog } from "../../_ui/dialog";
import { SafeImage } from "../../_ui/safe-image";
import { buttonDanger, buttonPrimary, buttonSecondary, field } from "../../_ui/styles";
import type { Deleting } from "./library";

export type Draft = { asset: LibraryAsset; title: string; alt: string; tags: string };

const PROGRAM_SLOTS: Record<string, [section: string, label: string]> = {
  hero: ["media-resources", "Imagen principal"],
  gallery: ["media-resources", "Galería"],
  visual: ["media-resources", "Imagen visual"],
  card: ["general", "Tarjeta de la portada"],
  passenger: ["passengers", "Experiencias de pasajeros"],
  itinerary: ["itinerary", "Itinerario"],
};

/** `hero`, `hero:mobile` or `hero:slide:2` (see `mediaUsage`) as «Banner hero», «Banner hero (móvil)», «Banner hero (diapositiva 2)». */
function bannerPlace(slot: string) {
  const [base, kind, position] = slot.split(":");
  const name = bannerSlots[base as keyof typeof bannerSlots] ?? base;
  return kind === "mobile" ? `${name} (móvil)` : kind === "slide" ? `${name} (diapositiva ${position})` : name;
}

const linkClass = "inline-flex min-h-11 items-center text-sm font-semibold text-mt-blue underline underline-offset-2 hover:text-mt-blue-dark";

function UsageList({ usage }: { usage: MediaUsage }) {
  const entries = [
    ...usage.programs.map(({ id, mtpe, title, slot }) => {
      const [section, label] = PROGRAM_SLOTS[slot] ?? ["general", slot];
      return { key: `p-${id}-${slot}`, href: `/admin/programas/${id}?seccion=${section}`, text: `${mtpe} · ${title} · ${label}` };
    }),
    ...usage.banners.map(({ id, slot, title }) => ({ key: `b-${id}-${slot}`, href: "/admin/banners", text: `${title ?? "Banner sin título"} · ${bannerPlace(slot)}` })),
    ...usage.tours.map(({ id, name }) => ({ key: `t-${id}`, href: "/admin/catalogos/tours-opcionales", text: name })),
  ];
  return (
    <div className="grid gap-2">
      <p className="text-sm text-mt-secondary">Este recurso no se puede eliminar mientras esté en uso. Quítalo primero de:</p>
      <h3 className="text-xs font-bold tracking-wider text-mt-muted uppercase">Usado en</h3>
      <ul className="grid divide-y divide-mt-border rounded-xl border border-mt-border px-3">
        {entries.map(({ key, href, text }) => <li key={key}><Link href={href} className={linkClass}>{text}</Link></li>)}
      </ul>
    </div>
  );
}

export function DeleteDialog({ deleting: { asset, usage }, error, busy, onConfirm, onClose }: {
  deleting: Deleting; error: string; busy: boolean; onConfirm: (deleting: Deleting) => void; onClose: () => void;
}) {
  const inUse = usage !== null && usage.programs.length + usage.banners.length + usage.tours.length > 0;
  const locked = busy && usage !== null;
  return (
    <AdminDialog title="¿Eliminar recurso?" alert busy={locked} onClose={onClose}
      description={inUse ? undefined : "Se elimina de la Biblioteca Visual y del almacenamiento. Esta acción es permanente."}
      footer={<>
        <button type="button" data-initial-focus className={`${buttonSecondary} aria-disabled:opacity-50`}
          aria-disabled={locked} onClick={locked ? undefined : onClose}>Cancelar</button>
        {usage !== null && !inUse && <button type="button" className={buttonDanger} disabled={busy} onClick={() => onConfirm({ asset, usage })}>
          {busy ? "Eliminando…" : "Eliminar"}</button>}
      </>}>
      <div className="grid gap-4">
        <div className="flex items-center gap-3">
          <span className="block h-15 w-20 shrink-0 overflow-hidden rounded-lg bg-slate-100">
            <SafeImage src={asset.url ?? undefined} alt="" fallbackLabel={asset.title} className="size-full object-cover" />
          </span>
          <p className="min-w-0 text-sm font-bold text-mt-ink wrap-anywhere">{asset.title}</p>
        </div>
        {usage === null && !error && <p role="status" className="text-sm text-mt-muted">Comprobando dónde se usa…</p>}
        {inUse && <UsageList usage={usage} />}
        {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">{error}</p>}
      </div>
    </AdminDialog>
  );
}

export function EditDialog({ draft, error, busy, onChange, onSave, onClose }: {
  draft: Draft; error: string; busy: boolean; onChange: (draft: Draft) => void; onSave: (draft: Draft) => void; onClose: () => void;
}) {
  const input = (name: "title" | "alt" | "tags", label: string, hint: string, maxLength: number, required = false) =>
    <label className="grid gap-1 text-sm font-semibold text-mt-ink">
      {label}
      <input name={name} value={draft[name]} required={required} maxLength={maxLength} className={field} disabled={busy}
        onChange={(event) => onChange({ ...draft, [name]: event.currentTarget.value })} />
      <span className="text-xs font-normal text-mt-muted">{hint}</span>
    </label>;
  return (
    <AdminDialog title="Editar datos" description={draft.asset.title} busy={busy} onClose={onClose}
      footer={<>
        <button type="button" className={buttonSecondary} disabled={busy} onClick={onClose}>Cancelar</button>
        <button type="submit" form="editar-recurso" className={buttonPrimary} disabled={busy}>{busy ? "Guardando…" : "Guardar datos"}</button>
      </>}>
      <form id="editar-recurso" className="grid gap-4" onSubmit={(event) => {
        event.preventDefault();
        onSave(draft);
      }}>
        {input("title", "Título", "Se usa para buscar el recurso en la Biblioteca.", 160, true)}
        {input("alt", "Texto alternativo", "Describe la imagen para quien no la ve. Hasta 240 caracteres.", 240)}
        {input("tags", "Etiquetas", "Separadas por comas, por ejemplo: capadocia, globos.", 640)}
        {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">{error}</p>}
      </form>
    </AdminDialog>
  );
}
