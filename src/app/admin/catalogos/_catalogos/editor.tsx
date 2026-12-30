"use client";

import { Edit3, ImageIcon, Merge, Plus, Search, Trash2, X } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { type FormEvent, type ReactNode, useEffect, useId, useRef, useState, useTransition } from "react";
import { AirlineName, CountryName, flagPath } from "../../../../components/programs/country-airline";
import type { CatalogKind } from "../../../../lib/content/catalogs";
import { formatUsd } from "../../../../lib/content/format";
import type { BookingListItem, BookingListKind } from "../../../../lib/operations/booking-lists";
import { confirmDelete, previewDelete } from "../../programas/actions";
import { TitlePreview } from "../../_components/title-preview";
import { MediaPicker, type PickedImage } from "../../_picker/media-picker";
import { AdminDialog } from "../../_ui/dialog";
import { ConfirmDelete } from "../../_ui/confirm-delete";
import { SafeImage } from "../../_ui/safe-image";
import { buttonPrimary, buttonSecondary, field } from "../../_ui/styles";
import { useToast } from "../../_ui/toast";
import { mergeBookingListItemsAction, renameBookingListItemAction, upsertCatalogItemAction } from "../actions";

export type Item = { id: string; name: string; iso2?: string | null; iata?: string | null; color?: string | null;
  body?: string; amount?: string | null; cities?: string[]; logoUrl?: string | null; logoBg?: string | null; city?: string | null; mediaAssetId?: string | null };
type Result = Awaited<ReturnType<typeof upsertCatalogItemAction>> | null;

export const errors: Record<string, string> = {
  validation: "Revisa los campos indicados. El nombre o código no puede repetirse.",
  conflict: "Los datos cambiaron. Se cargó la versión actual.",
  forbidden: "Tu rol no permite realizar esta acción.",
};
const writeFailure = "No pudimos confirmar el guardado. Revisa los datos actuales antes de reintentar.";
const label = "grid gap-1 text-xs font-bold text-mt-secondary";
const chipButton = "grid size-11 place-items-center rounded-full text-mt-muted hover:bg-rose-50 hover:text-rose-700 -my-3";

export function saveCatalog(kind: CatalogKind, id: string | null, form: FormData, extra: Record<string, unknown> = {}) {
  const value = (name: string) => String(form.get(name) ?? "").trim();
  const data: Record<string, unknown> = { name: value("name") };
  if (kind === "country") Object.assign(data, { iso2: value("iso2").toUpperCase() || null });
  if (kind === "airline") Object.assign(data, { iata: value("iata").toUpperCase() || null, color: value("color") || null, logoBg: value("logoBg") || null });
  if (kind === "airline" && form.has("logoAssetId")) data.logoAssetId = value("logoAssetId") || null;
  if (kind === "tour") Object.assign(data, { body: value("body"), amount: value("amount") || null, city: value("city") || null,
    mediaAssetId: value("mediaAssetId") || null });
  return upsertCatalogItemAction(kind, id, { ...data, ...extra });
}

/** Shared save flow: success toast and refresh; conflict and forbidden toast and refresh; other errors inline. */
function useCatalogWrite() {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  function write(run: () => Promise<Result>, done: () => void, success = "Cambios guardados") {
    setError("");
    start(async () => {
      const result = await run().catch(() => null);
      if (!result) setError(writeFailure);
      else if ("error" in result && (result.error === "conflict" || result.error === "forbidden")) {
        toast(errors[result.error], result.error === "conflict" ? "warning" : "error");
        done();
        router.refresh();
      } else if ("error" in result) setError(errors[result.error] ?? writeFailure);
      else {
        toast(success);
        done();
        router.refresh();
      }
    });
  }
  return { pending, error, setError, write };
}

function Alert({ text }: { text: string }) {
  return text ? <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">{text}</p> : null;
}

function Fields({ kind, item, image, onPick, onClearImage }: {
  kind: CatalogKind; item: Item | null; image?: PickedImage | null; onPick?: () => void; onClearImage?: () => void;
}) {
  const name = kind === "tour" ? "Título del tour" : kind === "country" ? "País" : kind === "airline" ? "Aerolínea" : "Nombre";
  const [text, setText] = useState(item?.name ?? "");
  const [iso, setIso] = useState(item?.iso2 ?? "");
  const [background, setBackground] = useState(item?.logoBg ?? "#f8fafc");
  const helpId = useId();
  const logoUrl = image === undefined ? item?.logoUrl : image?.url;
  const hasLogo = !!(image || logoUrl);
  return <>
    <div className="grid min-w-0 gap-1.5">
      <label className={label}>{name}<input data-initial-focus name="name" required pattern=".*\S.*" maxLength={160}
        className={field} value={text} onChange={(event) => setText(event.currentTarget.value)} /></label>
      {kind === "country" && text.trim() !== item?.name.trim() && <TitlePreview value={text} />}
    </div>
    {kind === "country" && <div className="grid gap-1.5">
      <label className={label}>Código ISO
        <input name="iso2" pattern="[A-Za-z]{2}" title="Dos letras, por ejemplo PE" maxLength={2} aria-describedby={helpId}
          className={`${field} uppercase`} placeholder="Ej. PE" value={iso} onChange={(event) => setIso(event.currentTarget.value)} />
      </label>
      <div id={helpId} role="status" className="text-xs text-mt-secondary">
        {!iso ? "Añade el código para ver la bandera." : !/^[a-z]{2}$/i.test(iso) ? "Usa dos letras, por ejemplo PE."
          : !flagPath(iso) ? "Sin bandera disponible para este código."
          : <CountryName iso2={iso} name={text.trim() || iso.toUpperCase()} />}
      </div>
    </div>}
    {kind === "airline" && <>
      <label className={label}>Código IATA<input name="iata" pattern="[A-Za-z0-9]{2,3}" title="De dos a tres caracteres" maxLength={3} className={`${field} uppercase`} placeholder="Ej. LA" defaultValue={item?.iata ?? ""} /></label>
      <label className={label}>Color de marca<input name="color" type="color" className="h-11 w-full cursor-pointer rounded-xl border border-mt-border-strong bg-white p-1" defaultValue={item?.color ?? "#1d4ed8"} /></label>
      <label className={label}>Fondo del logo<input name="logoBg" type="color" className="h-11 w-full cursor-pointer rounded-xl border border-mt-border-strong bg-white p-1" value={background}
        onChange={(event) => setBackground(event.currentTarget.value)} /></label>
      <div className="flex min-w-0 flex-wrap items-center gap-2 sm:col-span-2">
        {image !== undefined && <input type="hidden" name="logoAssetId" value={image?.id ?? ""} />}
        {hasLogo && <span className="min-w-0 text-sm font-semibold text-mt-ink">
          <AirlineName name={text.trim() || image?.title || name} logoUrl={logoUrl} logoBg={background} />
        </span>}
        <button type="button" className={buttonSecondary} onClick={onPick}>
          <ImageIcon className="size-4" aria-hidden="true" />{hasLogo ? "Cambiar logo" : "Añadir logo"}
        </button>
        {hasLogo && <button type="button" className="min-h-11 px-2 text-xs font-bold text-rose-700 hover:underline" onClick={onClearImage}>
          Quitar logo
        </button>}
      </div>
    </>}
    {kind === "tour" && <>
      <label className={label}>Ciudad<input name="city" maxLength={120} className={field} placeholder="Cusco" defaultValue={item?.city ?? ""} /></label>
      <label className={label}>Precio (USD)<input name="amount" inputMode="decimal" pattern="\d{1,8}(\.\d{1,2})?" title="Hasta ocho dígitos y dos decimales separados por un punto"
        className={field} placeholder="45.00" defaultValue={item?.amount ?? ""} /></label>
      <label className={`${label} sm:col-span-2`}>Descripción<textarea name="body" required rows={3} className={field} defaultValue={item?.body} /></label>
      <div className="grid gap-1.5 sm:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-mt-secondary">
          <span>Imagen del tour</span>
          <span className="flex">
            {image && <button type="button" onClick={onClearImage} className="min-h-11 rounded-lg px-2 font-semibold text-mt-secondary hover:text-rose-700">Quitar imagen</button>}
            <button type="button" onClick={onPick} className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-mt-blue hover:bg-mt-blue-soft hover:underline">
              <ImageIcon className="size-3.5" aria-hidden="true" />{image ? "Cambiar imagen" : "Elegir de biblioteca"}</button>
          </span>
        </div>
        <input type="hidden" name="mediaAssetId" value={image?.id ?? ""} />
        {image && <div className="aspect-video w-40 overflow-hidden rounded-xl border border-mt-border bg-mt-canvas">
          <SafeImage key={image.url ?? image.id} src={image.url ?? undefined} alt={image.title} className="size-full object-cover" /></div>}
      </div>
    </>}
  </>;
}

/** Add (inline, as in the prototype) or edit (dialog) form of a catalog entry. */
export function ItemForm({ kind, item, images, inline, title, onDone }: {
  kind: CatalogKind; item: Item | null; images: Record<string, string>; inline?: boolean; title: string; onDone: () => void;
}) {
  const { pending, error, write } = useCatalogWrite();
  const [image, setImage] = useState<PickedImage | null | undefined>(item?.mediaAssetId ? { id: item.mediaAssetId, title: item.name, url: images[item.mediaAssetId] ?? null, kind: "image" } : undefined);
  const [picking, setPicking] = useState(false);
  const [version, setVersion] = useState(0);
  const inlineForm = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (version > 0 && !pending && !error) inlineForm.current?.querySelector<HTMLInputElement>('[name="name"]')?.focus();
  }, [version, pending, error]);
  const formId = `catalog-${kind}-${item?.id ?? "new"}`;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    write(() => saveCatalog(kind, item?.id ?? null, data, kind === "country" && !item ? { cities: [] } : {}), () => {
      if (inline) {
        setImage(undefined);
        setVersion((current) => current + 1);
      }
      onDone();
    }, item ? "Cambios guardados" : `${String(data.get("name")).trim()} añadido`);
  }

  const fields = <fieldset key={version} disabled={pending} className="contents">
    <Fields kind={kind} item={item} image={image} onPick={() => setPicking(true)} onClearImage={() => setImage(null)} />
  </fieldset>;
  const picker = picking && <MediaPicker context={kind === "airline" ? "aerolineas" : "tours"}
    title={kind === "airline" ? "Elegir logo de aerolínea" : "Elegir imagen del tour"} onClose={() => setPicking(false)} onSelect={setImage} />;
  const submitLabel = pending ? "Guardando…" : item ? "Guardar" : "Añadir";

  if (inline) return <form ref={inlineForm} id={formId} onSubmit={submit} aria-label={title} className="grid gap-3 rounded-2xl border border-mt-border bg-white p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-4 lg:items-start">
    <h2 className="text-sm font-bold text-mt-ink sm:col-span-2 lg:col-span-4">{title}</h2>
    {fields}
    <button type="submit" className={`${buttonPrimary} sm:justify-self-start ${kind === "country" ? "sm:mt-5" : ""}`} disabled={pending}><Plus className="size-4" aria-hidden="true" />{submitLabel}</button>
    {error && <div className="sm:col-span-2 lg:col-span-4"><Alert text={error} /></div>}
    {picker}
  </form>;

  return <AdminDialog title={title} onClose={onDone} busy={pending} size={kind === "tour" ? "lg" : "md"} footer={<>
    <button type="button" className={buttonSecondary} disabled={pending} onClick={onDone}>Cancelar</button>
    <button type="submit" form={formId} className={buttonPrimary} disabled={pending}>{submitLabel}</button>
  </>}>
    <form id={formId} onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
      {fields}
      {error && <div className="sm:col-span-2"><Alert text={error} /></div>}
    </form>
    {picker}
  </AdminDialog>;
}

/** «nombre ×» chip (prototype `CatalogName`); the name opens the rename dialog for writers. */
function Chip({ value, onEdit, onRemove, removeLabel }: { value: string; onEdit?: () => void; onRemove?: () => void; removeLabel: string }) {
  return <li className="inline-flex min-h-9 items-center gap-0.5 rounded-full border border-mt-border bg-mt-canvas ps-3 pe-0.5 text-xs font-semibold text-mt-ink">
    {onEdit ? <button type="button" onClick={onEdit} aria-label={`Editar ${value}`} className="-my-1 min-h-11 hover:text-mt-blue hover:underline">{value}</button> : <span className="pe-2.5">{value}</span>}
    {onRemove && <button type="button" onClick={onRemove} aria-label={removeLabel} className={chipButton}><X className="size-3.5" aria-hidden="true" /></button>}
  </li>;
}

type Controls = { canWrite: boolean; canDelete: boolean; images: Record<string, string> };

/** Edit dialog and two-step delete shared by every catalog view. */
function useItemActions(kind: CatalogKind, { canWrite, canDelete, images }: Controls) {
  const router = useRouter();
  const { toast } = useToast();
  const [editing, setEditing] = useState<Item>();
  const [deleting, setDeleting] = useState<Item>();
  const dialogs = <>
    {canWrite && editing && <ItemForm kind={kind} item={editing} images={images} title={`Editar ${editing.name}`} onDone={() => setEditing(undefined)} />}
    {canDelete && deleting && <ConfirmDelete title={`Eliminar ${deleting.name}`}
      description="Esta eliminación es permanente. Si el elemento está en uso, quita antes sus referencias."
      preview={() => previewDelete(kind, deleting.id)} confirm={(confirmation) => confirmDelete(kind, deleting.id, confirmation)}
      onClose={() => setDeleting(undefined)} onDeleted={() => {
        setDeleting(undefined);
        toast("Elemento eliminado");
        document.getElementById("catalog-heading")?.focus();
        router.refresh();
      }} />}
  </>;
  return {
    edit: canWrite ? (item: Item) => setEditing(item) : undefined,
    remove: canDelete ? (item: Item) => setDeleting(item) : undefined,
    dialogs,
  };
}

function CardActions({ item, edit, remove }: { item: Item; edit?: (item: Item) => void; remove?: (item: Item) => void }) {
  if (!edit && !remove) return null;
  return <div className="flex shrink-0 items-center">
    {edit && <button type="button" aria-label={`Editar ${item.name}`} onClick={() => edit(item)}
      className="grid size-11 place-items-center rounded-lg text-mt-blue hover:bg-mt-blue-soft"><Edit3 className="size-4" aria-hidden="true" /></button>}
    {remove && <button type="button" aria-label={`Eliminar ${item.name}`} onClick={() => remove(item)}
      className="grid size-11 place-items-center rounded-lg text-rose-700 hover:bg-rose-50"><Trash2 className="size-4" aria-hidden="true" /></button>}
  </div>;
}

/** Zonas, orígenes, navieras and hotel categories: inline add and chips (prototype `SimpleCatalogList`). */
export function SimpleCatalogList({ kind, title, noun, items, ...controls }: Controls & { kind: CatalogKind; title: string; noun: string; items: Item[] }) {
  const { edit, remove, dialogs } = useItemActions(kind, controls);
  const { pending, error, write } = useCatalogWrite();
  const [draft, setDraft] = useState("");
  return <section aria-label={title} className="space-y-4 rounded-2xl border border-mt-border bg-white p-4 sm:p-5">
    <h2 className="text-sm font-bold text-mt-ink">{title} <span className="font-semibold text-mt-muted">({items.length})</span></h2>
    {controls.canWrite && <form className="flex max-w-lg flex-wrap gap-2" onSubmit={(event) => {
      event.preventDefault();
      const name = draft.trim();
      if (pending || !name) return;
      write(() => upsertCatalogItemAction(kind, null, { name }), () => setDraft(""), `${name} añadido`);
    }}>
      <input required value={draft} onChange={(event) => setDraft(event.currentTarget.value)} aria-label={`Nombre de ${noun}`} placeholder={`Nombre de ${noun}`}
        maxLength={160} className={`${field} min-w-36 flex-1`} />
      <button type="submit" className={buttonPrimary} disabled={pending}>{pending ? "Guardando…" : "Añadir"}</button>
    </form>}
    <Alert text={error} />
    {!items.length ? <p className="text-sm text-mt-muted">El catálogo está vacío.</p>
      : <ul aria-label={`Lista de ${title}`} className="flex flex-wrap gap-1.5">
        {items.map((item) => <Chip key={item.id} value={item.name} removeLabel={`Eliminar ${item.name} (${noun})`}
          onEdit={edit && (() => edit(item))} onRemove={remove && (() => remove(item))} />)}
      </ul>}
    {dialogs}
  </section>;
}

/** Cities of a country as chips with add and remove (prototype `CityCatalog`), saved through `cities`. */
function Cities({ country, canWrite }: { country: Item; canWrite: boolean }) {
  const { pending, error, write } = useCatalogWrite();
  const [city, setCity] = useState("");
  const cities = country.cities ?? [];
  const save = (next: string[], done: () => void, message: string) =>
    write(() => upsertCatalogItemAction("country", country.id, { name: country.name, iso2: country.iso2 ?? null, cities: next }), done, message);
  return <div className="space-y-2">
    {cities.length ? <ul aria-label={`Ciudades de ${country.name}`} className="flex flex-wrap gap-1.5">
      {cities.map((name) => <Chip key={name} value={name} removeLabel={`Quitar ${name} de ${country.name}`}
        onRemove={canWrite && !pending ? () => save(cities.filter((entry) => entry !== name), () => {}, `${name} quitada`) : undefined} />)}
    </ul> : <p className="text-xs text-mt-muted">Sin ciudades.</p>}
    {canWrite && <form className="flex flex-wrap gap-2" onSubmit={(event) => {
      event.preventDefault();
      const name = city.trim();
      if (pending || !name) return;
      if (cities.some((entry) => entry.toLocaleLowerCase("es") === name.toLocaleLowerCase("es"))) return setCity("");
      save([...cities, name], () => setCity(""), `${name} añadida`);
    }}>
      <input required value={city} onChange={(event) => setCity(event.currentTarget.value)} aria-label={`Ciudad de ${country.name}`} placeholder="Nombre de la ciudad"
        maxLength={120} className={`${field} min-w-36 flex-1`} />
      <button type="submit" disabled={pending} className="inline-flex min-h-11 cursor-pointer items-center rounded-xl bg-mt-blue-soft px-4 text-xs font-bold text-mt-blue hover:bg-mt-blue-selected disabled:opacity-50">Añadir ciudad</button>
    </form>}
    {canWrite && <TitlePreview value={city} />}
    <Alert text={error} />
  </div>;
}

function Cards({ children }: { children: ReactNode }) {
  return <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">{children}</ul>;
}

/** Países y ciudades, Aerolíneas and Tours opcionales. */
export function CatalogEditor({ kind, label: title, items, ...controls }: Controls & { kind: "country" | "airline" | "tour"; label: string; items: Item[] }) {
  const { edit, remove, dialogs } = useItemActions(kind, controls);
  const [query, setQuery] = useState("");
  const needle = query.trim().toLocaleLowerCase("es");
  const shown = kind === "tour" && needle ? items.filter((item) => `${item.name} ${item.city ?? ""} ${item.body ?? ""}`.toLocaleLowerCase("es").includes(needle)) : items;
  const noun = { country: "Nuevo país", airline: "Nueva aerolínea", tour: "Nuevo tour opcional" }[kind];

  return <section aria-label={title} className="space-y-4">
    {controls.canWrite && <ItemForm kind={kind} item={null} images={controls.images} inline title={noun} onDone={() => {}} />}
    {kind === "tour" && <label className="relative block max-w-md">
      <span className="sr-only">Buscar tours</span>
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-mt-muted" aria-hidden="true" />
      <input type="search" value={query} onChange={(event) => setQuery(event.currentTarget.value)} placeholder="Buscar por título, ciudad o descripción"
        className={`${field} ps-9`} />
    </label>}
    {!shown.length ? <p className="rounded-xl border border-dashed border-mt-border-strong bg-white px-4 py-6 text-center text-sm text-mt-muted">
      {items.length ? "Ningún tour coincide con la búsqueda." : "El catálogo está vacío."}</p> : <Cards>
      {shown.map((item) => <li key={item.id} className="min-w-0 rounded-2xl border border-mt-border bg-white p-4">
        {kind === "country" && <div className="space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <h3 className="min-w-0 text-sm font-bold text-mt-ink"><CountryName name={item.name} iso2={item.iso2 ?? null} /></h3>
              {item.iso2 && <span className="rounded-md bg-mt-canvas px-1.5 py-0.5 text-xs font-bold text-mt-secondary">{item.iso2}</span>}
            </div>
            <CardActions item={item} edit={edit} remove={remove} />
          </div>
          <Cities country={item} canWrite={controls.canWrite} />
        </div>}
        {kind === "airline" && <div className="flex items-center gap-3">
          <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-xl border border-mt-border text-xs font-extrabold"
            style={{ backgroundColor: item.logoBg ?? "#f8fafc", color: item.color ?? "#0f172a" }}>
            {item.logoUrl ? <Image key={item.logoUrl} src={item.logoUrl} alt="" width={48} height={48} className="size-full object-contain"
              onError={(event) => { event.currentTarget.style.visibility = "hidden"; }} /> : item.iata ?? "—"}
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-bold wrap-anywhere text-mt-ink">{item.name}</h3>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-mt-muted">
              <span>IATA {item.iata ?? "sin código"}</span>
              <span className="inline-flex items-center gap-1"><span aria-hidden="true" className="size-3 rounded-sm border border-mt-border" style={{ backgroundColor: item.color ?? "#ffffff" }} />Marca {item.color ?? "sin color"}</span>
              <span className="inline-flex items-center gap-1"><span aria-hidden="true" className="size-3 rounded-sm border border-mt-border" style={{ backgroundColor: item.logoBg ?? "#f8fafc" }} />Fondo {item.logoBg ?? "#f8fafc"}</span>
            </p>
          </div>
          <CardActions item={item} edit={edit} remove={remove} />
        </div>}
        {kind === "tour" && <div className="flex gap-3">
          <div className="h-20 w-28 shrink-0 overflow-hidden rounded-lg border border-mt-border bg-mt-canvas">
            <SafeImage key={item.mediaAssetId ?? "none"} src={item.mediaAssetId ? controls.images[item.mediaAssetId] : undefined} alt={item.name} fallbackLabel="Sin imagen" className="size-full object-cover" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold tracking-wide text-mt-blue-dark uppercase">{item.city || "Sin ciudad"}</p>
            <h3 className="text-sm font-bold wrap-anywhere text-mt-ink">{item.name}</h3>
            {item.body && <p className="mt-0.5 line-clamp-2 text-xs text-mt-secondary">{item.body}</p>}
            <p className="mt-1 text-xs font-bold text-mt-ink">{item.amount != null ? formatUsd(Number(item.amount)) : "Precio por confirmar"}</p>
          </div>
          <CardActions item={item} edit={edit} remove={remove} />
        </div>}
      </li>)}
    </Cards>}
    {dialogs}
  </section>;
}

export function BookingCatalog({ kind, title, items, canWrite }: {
  kind: BookingListKind; title: string; items: readonly BookingListItem[]; canWrite: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, start] = useTransition();
  const [edit, setEdit] = useState<{ source: BookingListItem; merge: boolean } | null>(null);
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  // Show the canonical result until the refreshed server list arrives.
  const [saved, setSaved] = useState<{ before: typeof items; after: BookingListItem[] } | null>(null);
  const rows = saved?.before === items ? saved.after : items;
  const targets = rows.filter((item) => item.id !== edit?.source.id);
  const target = targets.find((item) => item.id === value);
  const noun = kind === "agency" ? "agencia" : "asesor";

  function open(source: BookingListItem, merge: boolean) {
    setEdit({ source, merge });
    setValue(merge ? "" : source.name);
    setError("");
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canWrite || !edit || pending || (edit.merge ? !target : !value.trim())) return;
    const { source, merge } = edit;
    setError("");
    start(async () => {
      const result = await (merge
        ? mergeBookingListItemsAction(kind, source.id, value)
        : renameBookingListItemAction(kind, source.id, value.trim())).catch(() => null);
      if (!result) return setError(writeFailure);
      if ("error" in result) {
        setError(result.error === "conflict" ? "La lista cambió. Actualiza la página antes de volver a intentarlo." : errors[result.error]);
        return;
      }
      const after = rows.filter(({ id }) => id !== source.id && id !== result.item.id);
      after.push(result.item);
      setSaved({ before: items, after: after.sort((a, b) => a.name.localeCompare(b.name, "es")) });
      setEdit(null);
      toast(merge ? `Reservas trasladadas a ${result.item.name}.` : "Nombre actualizado.");
      router.refresh();
    });
  }

  return <section aria-label={title} className="space-y-4 rounded-2xl border border-mt-border bg-white p-4 sm:p-5">
    <h2 className="text-sm font-bold text-mt-ink">{title} <span className="font-semibold text-mt-muted">({rows.length})</span></h2>
    {!rows.length ? <p className="text-sm text-mt-muted">El catálogo está vacío.</p> :
      <ul aria-label={`Lista de ${title}`} className="divide-y divide-mt-border">
        {rows.map((item) => <li className="flex items-center justify-between gap-4 py-2" key={item.id}>
          <span className="min-w-0 text-sm font-bold wrap-anywhere text-mt-ink">{item.name}</span>
          {canWrite && <div className="flex shrink-0 gap-2">
            <button className={buttonSecondary} type="button" aria-label={`Renombrar ${item.name}`} onClick={() => open(item, false)}>
              <Edit3 aria-hidden="true" className="size-3.5" />Renombrar
            </button>
            {rows.length > 1 && <button className={buttonSecondary} type="button" aria-label={`Unir ${item.name}`} onClick={() => open(item, true)}>
              <Merge aria-hidden="true" className="size-3.5" />Unir
            </button>}
          </div>}
        </li>)}
      </ul>}
    {canWrite && edit && <AdminDialog title={`${edit.merge ? "Unir" : "Renombrar"} ${noun}`} description={edit.source.name}
      busy={pending} onClose={() => setEdit(null)}
      footer={<>
        <button type="button" className={buttonSecondary} disabled={pending} onClick={() => setEdit(null)}>Cancelar</button>
        <button type="submit" form="booking-catalog" className={buttonPrimary} disabled={pending || (edit.merge ? !target : !value.trim())}>
          {pending ? "Guardando…" : edit.merge ? "Confirmar unión" : "Guardar nombre"}
        </button>
      </>}>
      <form id="booking-catalog" className="grid gap-4" onSubmit={submit}>
        {edit.merge ? <>
          <label className={label}>{kind === "agency" ? "Agencia que se conserva" : "Asesor que se conserva"}
            <select required data-initial-focus className={field} value={value} onChange={(event) => setValue(event.currentTarget.value)}>
              <option value="" disabled>Seleccionar</option>
              {targets.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
          {target && <p aria-live="polite" className="wrap-anywhere text-mt-secondary">
            Las reservas de <strong>{edit.source.name}</strong> pasarán a <strong>{target.name}</strong>. {edit.source.name} desaparecerá de la lista.
          </p>}
        </> : <label className={label}>Nuevo nombre
          <input required data-initial-focus className={field} maxLength={80} value={value} onChange={(event) => setValue(event.currentTarget.value)} />
        </label>}
        <Alert text={error} />
      </form>
    </AdminDialog>}
  </section>;
}
