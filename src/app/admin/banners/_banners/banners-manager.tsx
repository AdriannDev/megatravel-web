"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import type { Confirmation } from "../../../../lib/content/delete";
import { confirmDelete, previewDelete } from "../../programas/actions";
import { createBannerAction, reorderBannersAction, setBannerStateAction, updateBannerAction } from "../actions";
import BannerForm, { control, slots, type Banner, type BannerFields, type MediaOption } from "./banner-form";

const messages: Record<string, string> = {
  conflict: "Los datos cambiaron. Revisa la versión actual antes de guardar.",
  forbidden: "Tu rol no permite realizar esta acción.", validation: "Revisa los datos ingresados.",
};
const connection = "No se pudo completar la acción. Revisa el listado antes de reintentar.";
const states = { borrador: "Borrador", publicado: "Publicado", retirado: "Retirado" };
export default function BannersManager({ banners, media, canWrite, canDelete }: {
  banners: Banner[]; media: MediaOption[]; canWrite: boolean; canDelete: boolean;
}) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [editing, setEditing] = useState<Banner | null>();
  const [uploaded, setUploaded] = useState<MediaOption[]>([]);
  const [deleting, setDeleting] = useState<{ banner: Banner; confirmation?: Confirmation }>();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function run(action: () => Promise<{ error: string } | object>, done?: () => void) {
    setError("");
    startTransition(async () => {
      try {
        const result = await action();
        if ("error" in result) {
          setError(messages[String(result.error)] ?? connection);
          if (result.error !== "conflict") return;
          setEditing(undefined);
        } else done?.();
        startTransition(() => router.refresh());
      } catch { setError(connection); }
    });
  }

  function save(fields: BannerFields) {
    const position = editing?.slot === fields.slot ? editing.position
      : banners.reduce((last, row) => row.slot === fields.slot ? Math.max(last, row.position) : last, 0) + 1;
    run(() => editing ? updateBannerAction({ ...fields, position, id: editing.id, version: editing.version })
      : createBannerAction({ ...fields, position }), () => { setEditing(undefined); heading.current?.focus(); });
  }

  function move(group: Banner[], index: number, direction: number) {
    const order = [...group];
    const next = index + direction;
    [order[index], order[next]] = [order[next], order[index]];
    run(() => reorderBannersAction({ slot: order[index].slot, items: order.map(({ id, version }, i) => ({ id, version, position: i + 1 })) }));
  }

  function remove(banner: Banner, confirmation?: Confirmation) {
    setEditing(undefined);
    setError("");
    setDeleting({ banner });
    startTransition(async () => {
      try {
        const result = confirmation ? await confirmDelete("banner", banner.id, confirmation) : await previewDelete("banner", banner.id);
        if ("counts" in result && "token" in result) setDeleting({ banner, confirmation: result });
        else if ("deleted" in result || result.error === "conflict") {
          dialog.current?.close();
          heading.current?.focus();
          if ("error" in result) setError("Los datos cambiaron. Revisa la versión actual antes de eliminar.");
          startTransition(() => router.refresh());
        } else setError(messages[result.error] ?? connection);
      } catch { setError(connection); }
    });
  }

  return <section className="grid gap-4">
    <h1 ref={heading} tabIndex={-1} className="text-xl font-semibold">Banners y popups</h1>
    {canWrite ? <button className={`${control} justify-self-start`} disabled={pending} onClick={() => { setError(""); setEditing(null); }}>Crear banner</button>
      : <p>Solo Marketing o Administrador pueden crear o editar esta sección. Solo el Administrador puede eliminar.</p>}
    {canWrite && editing !== undefined && <BannerForm key={editing ? `${editing.id}:${editing.version}` : "new"} banner={editing} options={[...uploaded.filter(({ id }) => !media.some((item) => item.id === id)), ...media]}
      pending={pending} error={error} onSave={save} onCancel={() => { setError(""); setEditing(undefined); heading.current?.focus(); }}
      onUpload={(asset) => setUploaded((list) => [...list, asset])} />}
    {editing === undefined && !deleting && error && <p role="alert" className="text-cms-danger">{error}</p>}
    {!banners.length && <p>No hay banners ni popups.</p>}
    {(Object.entries(slots) as [Banner["slot"], string][]).map(([slot, label]) => {
      const group = banners.filter((banner) => banner.slot === slot);
      if (!group.length) return null;
      return <section key={slot} className="grid gap-2 rounded-lg border border-cms-border p-4">
        <h2 className="text-lg font-semibold">{label}</h2>
        <ol className="grid gap-2">{group.map((banner, index) => <li key={banner.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-cms-border py-2">
          <div><h3 className="font-medium">{banner.title}</h3><p>{states[banner.state]} · Orden {banner.position}</p></div>
          {canWrite && <div className="flex flex-wrap gap-2">
            <button className={control} disabled={pending} aria-label={`Editar ${banner.title}`} onClick={() => { setError(""); setEditing(banner); }}>Editar</button>
            <select aria-label={`Estado de ${banner.title}`} className={control} disabled={pending} value={banner.state} onChange={(event) => {
              const { id, version } = banner;
              const state = event.currentTarget.value;
              run(() => setBannerStateAction({ id, version, state }));
            }}>{Object.entries(states).map(([value, text]) => <option key={value} value={value}>{text}</option>)}</select>
            <button className={control} disabled={pending || index === 0} aria-label={`Subir ${banner.title}`} onClick={() => move(group, index, -1)}>Subir</button>
            <button className={control} disabled={pending || index === group.length - 1} aria-label={`Bajar ${banner.title}`} onClick={() => move(group, index, 1)}>Bajar</button>
            {canDelete && <button className={`${control} text-cms-danger`} disabled={pending} aria-label={`Eliminar ${banner.title}`} onClick={(event) => {
              event.currentTarget.focus();
              dialog.current?.showModal();
              remove(banner);
            }}>Eliminar</button>}
          </div>}
        </li>)}</ol>
      </section>;
    })}
    {canDelete && <dialog ref={dialog} aria-labelledby="eliminar-banner" className="m-auto w-full max-w-md rounded-lg border border-cms-border bg-cms-surface p-4 text-cms-ink"
      onClose={() => setDeleting(undefined)} onCancel={(event) => { if (pending) event.preventDefault(); }}>
      <div className="grid gap-2">
        <h2 id="eliminar-banner" className="text-lg font-semibold">Eliminar {deleting?.banner.title}</h2>
        <p>Esta eliminación es permanente</p><p>Los medios de la biblioteca se conservan.</p>
        {deleting?.confirmation && <dl>
          <div><dt>Banners</dt><dd>{deleting.confirmation.counts.banners}</dd></div>
          <div><dt>Diapositivas</dt><dd>{deleting.confirmation.counts.banner_slides}</dd></div>
        </dl>}
        {deleting && error && <p role="alert" className="text-cms-danger">{error}</p>}
        {pending && <p role="status">Procesando…</p>}
        <div className="flex flex-wrap gap-2">
          <button className={control} type="button" disabled={pending} onClick={() => dialog.current?.close()}>Cancelar</button>
          <button className={`${control} text-cms-danger`} type="button" disabled={pending || !deleting?.confirmation} onClick={() => {
            if (deleting?.confirmation) remove(deleting.banner, deleting.confirmation);
          }}>Eliminar</button>
        </div>
      </div>
    </dialog>}
  </section>;
}
