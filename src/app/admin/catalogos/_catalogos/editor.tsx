"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState, useTransition } from "react";
import type { CatalogKind } from "../../../../lib/content/catalogs";
import type { Confirmation } from "../../../../lib/content/delete";
import type { ContentError } from "../../../../lib/content/programs";
import { confirmDelete, previewDelete } from "../../programas/actions";
import { upsertCatalogItemAction } from "../actions";

type Item = { id: string; name: string; iso2?: string | null; iata?: string | null; color?: string | null;
  body?: string; amount?: string | null; cities?: string[]; logoBg?: string | null; city?: string | null; mediaAssetId?: string | null };
type ImageOption = { id: string; title: string };
type Operation = { edit: Item | null } | { remove: Item };
type CatalogError = { code?: ContentError["error"]; removing?: boolean; message?: string };
type RemovalResult = { deleted: true } | { confirmation?: Confirmation | null; error?: CatalogError };

const control = "inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg px-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cms-focus";
const field = `${control} w-full border border-cms-border bg-cms-surface`;
const writeFailure = "No pudimos confirmar el guardado. Revisa los datos actuales antes de reintentar";
const errors = {
  validation: "Revisa los campos indicados antes de guardar",
  conflict: "Los datos cambiaron. Revisa la versión actual antes de guardar",
  forbidden: "Tu rol no permite realizar esta acción",
};

const itemHeading = (id: string) => `catalog-item-${id}`;

export function CatalogAlert({ code, removing, message }: CatalogError) {
  const text = removing && code === "conflict" ? "Este elemento está en uso. Quita sus referencias antes de eliminarlo"
    : code ? errors[code] : message;
  return text ? <p id="catalog-error" role="alert" className="text-cms-danger">{text}</p> : null;
}

function CatalogEntries({ items, images, edit, remove }: {
  items: Item[]; images: ImageOption[]; edit?: (item: Item, trigger: HTMLButtonElement) => void; remove?: (item: Item, trigger: HTMLButtonElement) => void;
}) {
  if (!items.length) return <p role="status">Este catálogo está vacío</p>;
  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {items.map((item) => (
        <li key={item.id} className="grid min-w-0 gap-2 rounded-lg border border-cms-border bg-cms-surface p-4">
          <div className="flex flex-wrap items-center gap-2">
            <h2 id={itemHeading(item.id)} tabIndex={-1} className="font-semibold wrap-anywhere">{item.name}</h2>
            {(item.iso2 || item.iata) && (
              <span className="inline-flex items-center gap-2 rounded-lg border border-cms-border bg-cms-page px-2 text-sm font-semibold">
                {item.iata && item.color && <span aria-hidden="true" className="size-4 rounded-lg border border-cms-border" style={{ backgroundColor: item.color }} />}
                {item.iso2 || item.iata}
              </span>
            )}
          </div>
          {item.cities?.length ? <p className="wrap-anywhere">Ciudades · {item.cities.join(" · ")}</p> : null}
          {item.logoBg !== undefined && <p className="inline-flex items-center gap-2">
            <span aria-hidden="true" className="size-4 rounded-lg border border-cms-border" style={{ backgroundColor: item.logoBg ?? "#f8fafc" }} />
            Fondo del logo · {item.logoBg ?? "#f8fafc"}
          </p>}
          {item.city && <p className="wrap-anywhere">Ciudad · {item.city}</p>}
          {item.mediaAssetId && <p className="wrap-anywhere">Imagen · {images.find(({ id }) => id === item.mediaAssetId)?.title ?? "Medio no disponible"}</p>}
          {item.body && <p className="whitespace-pre-wrap wrap-anywhere">{item.body}</p>}
          {item.amount != null && <p>Importe {item.amount}</p>}
          {(edit || remove) && <div className="flex flex-wrap gap-2">
            {edit && <button type="button" className={control} aria-label={`Editar ${item.name}`} onClick={(event) => edit(item, event.currentTarget)}>Editar</button>}
            {remove && <button type="button" className={`${control} text-cms-danger`} aria-label={`Eliminar ${item.name}`} onClick={(event) => remove(item, event.currentTarget)}>Eliminar</button>}
          </div>}
        </li>
      ))}
    </ul>
  );
}

export function saveCatalog(kind: CatalogKind, id: string | null, form: FormData) {
  const value = (name: string) => String(form.get(name) ?? "").trim();
  const data: Record<string, string | string[] | null> = { name: value("name") };
  if (kind === "country") Object.assign(data, { iso2: value("iso2") || null,
    cities: value("cities").split(/\r\n?|\n/).map((line) => line.trim()).filter(Boolean) });
  if (kind === "airline") Object.assign(data, { iata: value("iata") || null, color: value("color") || null, logoBg: value("logoBg") || null });
  if (kind === "tour") Object.assign(data, { body: value("body"), amount: value("amount") || null, city: value("city") || null,
    mediaAssetId: value("mediaAssetId") || null });
  return upsertCatalogItemAction(kind, id, data);
}

export async function removeCatalogItem(kind: CatalogKind, id: string, confirmation?: Confirmation): Promise<RemovalResult> {
  if (confirmation) {
    const { counts, token } = confirmation;
    const result = await confirmDelete(kind, id, { counts, token }).catch(() => null);
    if (!result) return { error: { message: writeFailure } };
    if (!("error" in result)) return { deleted: true };
    if (result.error !== "conflict") return { error: { code: result.error } };
  }

  const latest = await previewDelete(kind, id).catch(() => null);
  if (!latest) return { confirmation: null, error: { message: "No se pudo cargar esta sección" } };
  if ("error" in latest) return { confirmation: null, error: { code: latest.error, removing: true } };
  return { confirmation: latest, error: confirmation ? { code: "conflict" } : undefined };
}

function CatalogFields({ kind, item, invalid, images }: { kind: CatalogKind; item: Item | null; invalid: boolean; images: ImageOption[] }) {
  const [missingName, setMissingName] = useState(false);
  const description = invalid ? "catalog-error" : undefined;
  return (
    <div className="grid gap-2">
      <label>Nombre<input className={field} name="name" required pattern=".*\S.*" defaultValue={item?.name}
        aria-invalid={missingName || undefined} aria-describedby={missingName ? "catalog-name-error" : description}
        onBlur={(event) => setMissingName(!event.currentTarget.value.trim())}
        onInvalid={(event) => { event.preventDefault(); setMissingName(true); event.currentTarget.focus(); }}
        onInput={(event) => { if (event.currentTarget.value.trim()) setMissingName(false); }} /></label>
      {missingName && <p id="catalog-name-error" role="alert" className="text-cms-danger">Completa este campo</p>}
      {kind === "country" && <>
        <label>Código ISO<input className={field} name="iso2" pattern="[A-Za-z]{2}" title="Dos letras" defaultValue={item?.iso2 ?? ""} aria-describedby={description} /></label>
        <label>Ciudades (una por línea)<textarea className={field} name="cities" rows={4}
          defaultValue={item?.cities?.join("\n")} aria-describedby={description} /></label>
      </>}
      {kind === "airline" && <>
        <label>Código IATA<input className={field} name="iata" pattern="[A-Za-z0-9]{2,3}" title="De dos a tres caracteres alfanuméricos" defaultValue={item?.iata ?? ""} aria-describedby={description} /></label>
        <label>Color de respaldo<input className={field} name="color" pattern="#[A-Fa-f0-9]{6}" title="Un código hexadecimal como #123456" defaultValue={item?.color ?? ""} aria-describedby={description} /></label>
        <label>Fondo del logo<input className={field} name="logoBg" pattern="#[A-Fa-f0-9]{6}" title="Un código hexadecimal como #f8fafc"
          placeholder="#f8fafc" defaultValue={item?.logoBg ?? ""} aria-describedby={description} /></label>
      </>}
      {kind === "tour" && <>
        <label>Ciudad<input className={field} name="city" defaultValue={item?.city ?? ""} aria-describedby={description} /></label>
        <label>Imagen de la biblioteca<select className={field} name="mediaAssetId" defaultValue={item?.mediaAssetId ?? ""} aria-describedby={description}>
          <option value="">Sin imagen</option>
          {item?.mediaAssetId && !images.some(({ id }) => id === item.mediaAssetId) &&
            <option value={item.mediaAssetId}>Medio no disponible</option>}
          {images.map(({ id, title }) => <option key={id} value={id}>{title}</option>)}
        </select></label>
        <label>Descripción<textarea className={field} name="body" defaultValue={item?.body} aria-describedby={description} /></label>
        <label>Importe<input className={field} name="amount" inputMode="decimal" pattern="\d{1,8}(\.\d{1,2})?" title="Hasta ocho dígitos y dos decimales separados por un punto" defaultValue={item?.amount ?? ""} aria-describedby={description} /></label>
      </>}
    </div>
  );
}

export function CatalogEditor({ kind, label, items, canWrite, canDelete, images }: {
  kind: CatalogKind; label: string; items: Item[] | null; canWrite: boolean; canDelete: boolean; images: ImageOption[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [previewing, startPreview] = useTransition();
  const [operation, setOperation] = useState<Operation | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [error, setError] = useState<CatalogError>();
  const [notice, setNotice] = useState<string>();
  const dialog = useRef<HTMLDialogElement>(null);
  const active = useRef<Operation>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const focusAfterRefresh = useRef<string>(null);
  const deleting = operation && "remove" in operation ? operation.remove : null;
  const editing = operation && "edit" in operation ? operation.edit : null;

  useEffect(() => {
    if (!operation) return;
    const modal = dialog.current;
    modal?.showModal();
    modal?.querySelector<HTMLElement>("remove" in operation ? "[data-cancel]" : "input")?.focus();
  }, [operation]);

  useEffect(() => {
    if (!focusAfterRefresh.current) return;
    const element = document.getElementById(focusAfterRefresh.current);
    if (element) {
      element.focus();
      focusAfterRefresh.current = null;
    }
  }, [items]);

  function close(target?: string) {
    active.current = null;
    dialog.current?.close();
    (target ? document.getElementById(target) : trigger.current)?.focus();
    setOperation(null);
  }

  function fail(code: ContentError["error"], removing = false) {
    if (code === "forbidden") {
      close();
      setNotice(errors.forbidden);
      router.refresh();
      return;
    }
    setError({ code, removing });
    if (code === "conflict") router.refresh();
  }

  async function remove(item: Item, confirmed?: Confirmation) {
    const current = active.current;
    const result = await removeCatalogItem(kind, item.id, confirmed);
    if (active.current !== current) return;
    if ("deleted" in result) {
      const next = items?.[items.findIndex(({ id }) => id === item.id) + 1];
      close(next ? itemHeading(next.id) : "catalog-heading");
      setNotice("Elemento eliminado");
      router.refresh();
      return;
    }
    if (result.confirmation !== undefined) setConfirmation(result.confirmation);
    if (result.error?.code) fail(result.error.code, result.error.removing);
    else setError(result.error);
  }

  function requestPreview(item: Item) {
    setConfirmation(null);
    setError(undefined);
    startPreview(async () => { await remove(item); });
  }

  function open(next: Operation, button: HTMLButtonElement) {
    active.current = next;
    trigger.current = button;
    setNotice(undefined);
    setError(undefined);
    setOperation(next);
    if ("remove" in next) requestPreview(next.remove);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || (deleting && (previewing || !confirmation))) return;
    setError(undefined);
    if (deleting && confirmation) {
      startTransition(async () => { await remove(deleting, confirmation); });
      return;
    }
    const data = new FormData(event.currentTarget);
    startTransition(async () => {
      const result = await saveCatalog(kind, editing?.id ?? null, data).catch(() => null);
      if (!result) {
        setError({ message: writeFailure });
      } else if ("error" in result) {
        fail(result.error);
      } else {
        if (!editing) focusAfterRefresh.current = itemHeading(result.id);
        close();
        setNotice("Cambios guardados");
        router.refresh();
      }
    });
  }

  return (
    <section aria-label={`Elementos de ${label}`} className="grid justify-items-stretch gap-4">
      {items && canWrite && <button type="button" className={`${control} justify-self-start bg-cms-primary text-cms-on-primary`} onClick={(event) => open({ edit: null }, event.currentTarget)}>Añadir</button>}
      {items ? <CatalogEntries items={items} images={images}
        edit={canWrite ? (edit, button) => open({ edit }, button) : undefined}
        remove={canDelete ? (remove, button) => open({ remove }, button) : undefined}
      /> : <div className="rounded-lg bg-cms-surface p-4">
        <p role="alert">No se pudo cargar esta sección</p>
        <button type="button" className={control} disabled={pending} onClick={() => startTransition(() => router.refresh())}>{pending ? "Cargando" : "Reintentar"}</button>
      </div>}
      <p role={notice === errors.forbidden ? "alert" : "status"} className={notice === errors.forbidden ? "text-cms-danger" : "text-cms-success"}>{notice}</p>
      {operation && <dialog ref={dialog} aria-labelledby="catalog-operation" className="m-auto w-full max-w-md overflow-y-auto rounded-lg border border-cms-border bg-cms-surface p-4 text-cms-ink backdrop:bg-cms-ink/40"
        onCancel={(event) => { event.preventDefault(); if (!pending) close(); }}>
        <form onSubmit={submit} className="grid gap-4">
          <h2 id="catalog-operation" className="text-xl font-semibold wrap-anywhere">
            {deleting ? `Eliminar ${deleting.name}` : editing ? `Editar ${editing.name}` : "Añadir"}
          </h2>
          {deleting ? <div className="grid gap-2 wrap-anywhere">
            <p>{deleting.iso2 || deleting.iata || deleting.id}</p>
            <p>Esta eliminación es permanente</p>
            {confirmation && <p>{label} · {Object.values(confirmation.counts)[0]}</p>}
            {(previewing || pending) && !confirmation && <p role="status">Cargando</p>}
          </div> : <CatalogFields kind={kind} item={editing} invalid={error?.code === "validation"} images={images} />}
          {error && <CatalogAlert {...error} />}
          <div className="flex flex-wrap gap-2">
            <button type="button" data-cancel className={control} disabled={pending} onClick={() => close()}>Cancelar</button>
            <button className={`${control} ${deleting ? "bg-cms-danger text-cms-on-danger" : "bg-cms-primary text-cms-on-primary"} disabled:opacity-60`}
              disabled={pending || (!!deleting && (previewing || !confirmation)) || error?.message === writeFailure}>{pending ? "Guardando…" : deleting ? "Eliminar" : "Guardar"}</button>
            {deleting && error && !confirmation && <button type="button" className={control} disabled={pending || previewing} onClick={() => requestPreview(deleting)}>Reintentar</button>}
            {error?.message === writeFailure && <button type="button" className={control} onClick={() => { close(); router.refresh(); }}>Ver datos actuales</button>}
          </div>
        </form>
      </dialog>}
    </section>
  );
}
