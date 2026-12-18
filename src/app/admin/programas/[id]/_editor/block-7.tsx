import { ArrowDown, ArrowUp, Check, Image as ImageIcon, MapPin, Plus, Search, Sparkles, Trash2, X } from "lucide-react";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { formatUsd } from "../../../../../lib/content/format";
import { upsertCatalogItemAction } from "../../../catalogos/actions";
import { MediaPicker, type PickedImage } from "../../../_picker/media-picker";
import { AdminDialog } from "../../../_ui/dialog";
import { SafeImage } from "../../../_ui/safe-image";
import { buttonPrimary, buttonSecondary } from "../../../_ui/styles";
import { BlockField, SaveButton, blockInput, buttonSoft, heading, hint, iconButton, panel, requiredText } from "./block-5";
import { priceAmount } from "./block-6";
import type { BlockEditing } from "./editor";

type Tour = { name: string; body: string; amount: string | null; mediaAssetId?: string | null };
type DraftTour = Tour & { key: number; addToCatalog?: boolean };
export type CatalogTour = Tour & { id: string; city: string | null };
/** `images` resolves `mediaAssetId` to a public URL; `canCreate` is `taxonomies.write` (catalog entries). */
export type ToursData = { saved: Tour[]; catalog: CatalogTour[]; shared: CatalogTour[]; images?: Record<string, string>; canCreate?: boolean };

const amountError = "Introduce un importe entre 0 y 99 999 999,99 con un máximo de dos decimales";
const price = (amount: string | null) => {
  const value = amount === null ? null : priceAmount(amount);
  return value === null ? null : formatUsd(value);
};
const normalized = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

function TourCard({ tour, image, linked, toggle }: { tour: CatalogTour; image?: string; linked?: boolean; toggle?: () => void }) {
  const amount = price(tour.amount);
  return <li className={`flex min-w-0 flex-col overflow-hidden rounded-xl border bg-white ${linked ? "border-mt-blue ring-2 ring-mt-blue-soft" : "border-mt-border"}`}>
    <div className="aspect-video bg-mt-canvas"><SafeImage src={image} alt={tour.name} fallbackLabel="Sin imagen" className="size-full object-cover" /></div>
    <div className="grid flex-1 content-start gap-1 p-3 wrap-anywhere">
      <h4 className="text-sm font-bold text-mt-ink">{tour.name}</h4>
      {tour.city && <p className="flex items-center gap-1 text-xs text-mt-secondary"><MapPin className="size-3" aria-hidden="true" />{tour.city}</p>}
      {tour.body && <p className="line-clamp-2 text-xs text-mt-muted">{tour.body}</p>}
      {amount && <p className="mt-1 text-sm font-extrabold text-mt-ink">{amount} <span className="text-xs font-normal text-mt-secondary">por persona</span></p>}
    </div>
    {toggle && <button type="button" aria-pressed={linked} onClick={toggle} aria-label={`${linked ? "Desvincular" : "Vincular"} ${tour.name}`}
      className={`flex min-h-11 items-center justify-center gap-1.5 border-t text-xs font-bold transition-colors ${linked ?
        "border-mt-blue bg-mt-blue text-white hover:bg-mt-blue-dark" : "border-mt-border text-mt-blue hover:bg-mt-blue-soft"}`}>
      {linked ? <><Check className="size-3.5" aria-hidden="true" />Vinculado</> : <><Plus className="size-3.5" aria-hidden="true" />Vincular</>}
    </button>}
  </li>;
}

/** «Crear opcional reutilizable»: creates a `tour_catalog` entry (taxonomies.write) and hands its id back to be linked. */
function CreateTour({ close, created }: { close: () => void; created: (tour: CatalogTour, image: PickedImage | null) => void }) {
  const [values, setValues] = useState({ name: "", city: "", amount: "", body: "" });
  const [image, setImage] = useState<PickedImage | null>(null);
  const [picking, setPicking] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [pending, start] = useTransition();
  const amountInvalid = Boolean(values.amount.trim()) && priceAmount(values.amount) === null;
  const set = (key: keyof typeof values) => (value: string) => setValues({ ...values, [key]: value });
  if (picking) return <MediaPicker context="tours" title="Elegir imagen del tour" onClose={() => setPicking(false)}
    onSelect={(picked) => { setImage(picked); setPicking(false); }} />;
  return <AdminDialog title="Nuevo tour opcional" description="Se guarda en el catálogo maestro de tours y se vincula a esta ficha." size="lg"
    busy={pending} onClose={close} footer={<>
      <button type="button" className={buttonSecondary} disabled={pending} onClick={close}>Cancelar</button>
      <button type="button" className={buttonPrimary} disabled={pending} onClick={() => {
        setSubmitted(true);
        if (!values.name.trim() || !values.body.trim() || amountInvalid) return;
        const amount = values.amount.trim() ? priceAmount(values.amount) : null;
        const tour = { name: values.name.trim(), body: values.body.trim(), city: values.city.trim() || null,
          amount: amount === null ? null : String(amount), mediaAssetId: image?.id ?? null };
        start(async () => {
          const result = await upsertCatalogItemAction("tour", null, tour).catch(() => null);
          if (result && "id" in result && result.id) created({ ...tour, id: result.id }, image);
          else setError(result && "error" in result && result.error === "forbidden" ? "Tu rol no permite crear tours del catálogo" :
            result ? "Ya existe un tour con ese nombre o hay datos no válidos. Revisa los campos" : "No pudimos crear el tour. Inténtalo de nuevo");
        });
      }}>{pending ? "Guardando…" : "Guardar y vincular"}</button>
    </>}>
    <div className="grid gap-4 sm:grid-cols-2">
      {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700 sm:col-span-2">{error}</p>}
      <BlockField label="Título" value={values.name} change={set("name")} error={values.name.trim() ? undefined : requiredText} showError={submitted} />
      <BlockField label="Ciudad" value={values.city} change={set("city")} />
      <BlockField label="Precio USD por persona (opcional)" value={values.amount} decimal change={set("amount")}
        error={amountInvalid ? amountError : undefined} showError={submitted} />
      <div className="grid content-start gap-1.5 text-xs font-bold text-mt-secondary">Imagen
        <div className="flex items-center gap-3">
          <div className="h-16 w-24 shrink-0 overflow-hidden rounded-lg border border-mt-border bg-mt-canvas">
            <SafeImage key={image?.id ?? "none"} src={image?.url ?? undefined} alt={image?.title ?? "Sin imagen"} fallbackLabel="Sin imagen" className="size-full object-cover" /></div>
          <button type="button" className={buttonSecondary} onClick={() => setPicking(true)}>
            <ImageIcon className="size-3.5" aria-hidden="true" />{image ? "Cambiar imagen" : "Elegir de biblioteca"}</button>
          {image && <button type="button" className={iconButton} aria-label="Quitar imagen" onClick={() => setImage(null)}><X className="size-4" aria-hidden="true" /></button>}
        </div>
      </div>
      <div className="sm:col-span-2"><BlockField label="Descripción" value={values.body} multiline change={set("body")}
        error={values.body.trim() ? undefined : requiredText} showError={submitted} /></div>
    </div>
  </AdminDialog>;
}

/** Section 7 «Tours opcionales» (brechas §1.3): catalog search with cards, linked order, reusable tours and own tours. USD only. */
export default function Block7({ data, editing }: { data: ToursData; editing?: BlockEditing }) {
  const { saved, catalog, shared, canCreate } = data;
  const [images, setImages] = useState(data.images ?? {});
  const [rows, setRows] = useState<DraftTour[]>(() => saved.map((tour, key) => ({ ...tour, key })));
  const [linked, setLinked] = useState(() => shared.map(({ id }) => id));
  const [created, setCreated] = useState<CatalogTour[]>([]);
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [picking, setPicking] = useState<number | null>(null);
  const nextKey = useRef(saved.length);
  // A tour created from the editor is linked and saved at once («Guardar y vincular») once the link is staged.
  const saveLink = useRef(false);
  const id = useId();
  useEffect(() => {
    if (!saveLink.current || !editing?.isDirty("sharedTours")) return;
    saveLink.current = false;
    editing.save("sharedTours");
  });
  const dirty = editing?.isDirty("tours");
  const showError = editing?.failed === "tours";
  // Catalog inserts are one-time operations. A successful save clears the editor's dirty flag.
  const tours: DraftTour[] = editing ? (dirty ? rows : rows.map((row) => ({ ...row, addToCatalog: false }))) :
    saved.map((tour, key) => ({ ...tour, key }));
  const all = new Map([...shared, ...catalog, ...created].map((tour) => [tour.id, tour]));
  const linkedTours = (editing ? linked : shared.map(({ id }) => id)).flatMap((tourId) => all.get(tourId) ?? []);
  const image = (tour: Tour) => tour.mediaAssetId ? images[tour.mediaAssetId] : undefined;
  const focus = (target: string) => requestAnimationFrame(() => document.getElementById(`${id}-${target}`)?.focus());
  const link = (next: string[]) => { setLinked(next); editing?.stage("sharedTours", { rows: next }); };
  const words = normalized(query.trim());
  const matches = [...catalog, ...created.filter((tour) => !catalog.some(({ id }) => id === tour.id))]
    .filter((tour) => !words || normalized(`${tour.name} ${tour.city ?? ""}`).includes(words));
  const nameError = (row: DraftTour, list: DraftTour[]) => {
    const name = row.name.trim();
    if (!name) return requiredText;
    if (row.addToCatalog && catalog.some((tour) => tour.name === name)) {
      return "El nombre ya existe en el catálogo. Elige el tour del catálogo o introduce otro nombre";
    }
    if (row.addToCatalog && list.some((tour) => tour.key !== row.key && tour.addToCatalog && tour.name.trim() === name)) return "Introduce otro nombre para este tour";
  };
  const invalidAmount = (value: string | null) => Boolean(value?.trim() && priceAmount(value) === null);
  const stage = (next: DraftTour[]) => {
    setRows(next);
    const invalid = next.some((row) => nameError(row, next) || invalidAmount(row.amount));
    editing?.stage("tours", invalid ? null : { rows: next.map(({ name, body, amount, mediaAssetId, addToCatalog }) => ({
      name: name.trim(), body, amount: amount === null ? null : priceAmount(amount), mediaAssetId: mediaAssetId ?? null, ...(addToCatalog && { addToCatalog }),
    })) });
  };

  return <div className="grid min-w-0 gap-5">
    {creating && <CreateTour close={() => setCreating(false)} created={(tour, picked) => {
      setCreating(false);
      setCreated((list) => [...list, tour]);
      if (picked?.url) setImages((map) => ({ ...map, [picked.id]: picked.url! }));
      link([...linked, tour.id]);
      saveLink.current = true;
    }} />}
    <section data-editor-group="sharedTours" tabIndex={-1} aria-labelledby={`${id}-shared`} className={panel}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h3 id={`${id}-shared`} className={heading}>Tours del catálogo vinculados ({linkedTours.length})</h3>
          <p className={hint}>Se reutilizan entre programas. Los precios se muestran en USD por persona.</p></div>
        {editing && canCreate && <button type="button" className={buttonSoft} disabled={editing.blocked} onClick={() => setCreating(true)}>
          <Sparkles className="size-3.5" aria-hidden="true" />Crear opcional reutilizable</button>}
      </div>
      {!editing ? linkedTours.length ? <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{linkedTours.map((tour) =>
        <TourCard key={tour.id} tour={tour} image={image(tour)} />)}</ul> : <p className="text-sm text-mt-muted">Sin tours del catálogo vinculados.</p> : <>
        {linkedTours.length ? <ol aria-label="Orden en la ficha" className="grid gap-2">{linkedTours.map((tour, index) =>
          <li key={tour.id} className="flex min-w-0 items-center gap-3 rounded-xl border border-mt-border bg-mt-canvas p-2">
            <div className="h-11 w-16 shrink-0 overflow-hidden rounded-lg bg-white"><SafeImage src={image(tour)} alt="" fallbackLabel="—" className="size-full object-cover" /></div>
            <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold text-mt-ink">{tour.name}</p>
              <p className="truncate text-xs text-mt-secondary">{[tour.city, price(tour.amount)].filter(Boolean).join(" · ") || "Sin ciudad ni precio"}</p></div>
            <fieldset disabled={editing.blocked} className="flex">
              {([-1, 1] as const).map((offset) => {
                const Icon = offset < 0 ? ArrowUp : ArrowDown;
                return <button key={offset} type="button" className={iconButton} aria-label={`${offset < 0 ? "Subir" : "Bajar"} ${tour.name}`}
                  disabled={index + offset < 0 || index + offset >= linkedTours.length} onClick={() => {
                    const next = linkedTours.map(({ id }) => id);
                    [next[index], next[index + offset]] = [next[index + offset], next[index]];
                    link(next);
                  }}><Icon className="size-4" aria-hidden="true" /></button>;
              })}
              <button type="button" className={`${iconButton} hover:bg-rose-50 hover:text-rose-700`} aria-label={`Desvincular ${tour.name}`}
                onClick={() => link(linked.filter((tourId) => tourId !== tour.id))}><Trash2 className="size-4" aria-hidden="true" /></button>
            </fieldset>
          </li>)}</ol> : <p className="text-sm text-mt-muted">Aún no hay tours vinculados. Búscalos en el catálogo.</p>}
        <label className="relative block max-w-md"><span className="sr-only">Buscar en el catálogo de tours</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-mt-muted" aria-hidden="true" />
          <input type="search" value={query} placeholder="Buscar tour por nombre o ciudad…" className={`${blockInput} ps-9`}
            onChange={(event) => setQuery(event.target.value)} />
        </label>
        {matches.length ? <ul aria-label="Catálogo de tours" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{matches.map((tour) => {
          const on = linked.includes(tour.id);
          return <TourCard key={tour.id} tour={tour} image={image(tour)} linked={on}
            toggle={editing.blocked ? undefined : () => link(on ? linked.filter((tourId) => tourId !== tour.id) : [...linked, tour.id])} />;
        })}</ul> : <p className="text-sm text-mt-muted">No se encontraron tours.</p>}
        <div className="flex justify-end"><SaveButton group="sharedTours" editing={editing} /></div>
      </>}
    </section>
    <section data-editor-group="tours" tabIndex={-1} aria-labelledby={`${id}-own`} className={panel}>
      <div><h3 id={`${id}-own`} className={heading}>Tours propios de este programa ({tours.length})</h3>
        <p className={hint}>Solo se muestran en esta ficha.</p></div>
      {tours.length ? <ul className="grid min-w-0 gap-3">{tours.map((tour, index) => {
        const change = <K extends keyof Tour,>(field: K, value: Tour[K]) => stage(tours.map((row) => row.key === tour.key ? { ...row, [field]: value } : row));
        const amount = price(tour.amount);
        const thumbnail = <div className="h-16 w-24 shrink-0 overflow-hidden rounded-lg border border-mt-border bg-mt-canvas">
          <SafeImage src={image(tour)} alt="" fallbackLabel="Sin imagen" className="size-full object-cover" /></div>;
        return <li key={tour.key} className="grid min-w-0 gap-3 rounded-xl border border-mt-border bg-mt-canvas p-4 wrap-anywhere">
          {editing ? <fieldset className="grid min-w-0 gap-3 sm:grid-cols-[minmax(0,1fr)_12rem]">
            <legend className="sr-only">Tour {index + 1}</legend>
            <BlockField id={`${id}-name-${tour.key}`} label="Nombre" value={tour.name} change={(value) => change("name", value)}
              readOnly={editing.blocked} showError={showError} error={nameError(tour, tours)} />
            <BlockField label="Importe (opcional)" value={tour.amount ?? ""} change={(value) => change("amount", value)} decimal
              readOnly={editing.blocked} showError={showError} error={invalidAmount(tour.amount) ? amountError : undefined} />
            <div className="sm:col-span-2"><BlockField label="Descripción" value={tour.body} change={(value) => change("body", value)} multiline readOnly={editing.blocked} /></div>
            <div className="grid content-start gap-1.5 text-xs font-bold text-mt-secondary sm:col-span-2">Imagen
              <div className="flex flex-wrap items-center gap-3">
                {thumbnail}
                <button type="button" className={buttonSecondary} disabled={editing.blocked} onClick={() => setPicking(tour.key)}>
                  <ImageIcon className="size-3.5" aria-hidden="true" />{tour.mediaAssetId ? "Cambiar imagen" : "Elegir de biblioteca"}</button>
                {tour.mediaAssetId && <button type="button" className={iconButton} aria-label="Quitar imagen" disabled={editing.blocked}
                  onClick={() => change("mediaAssetId", null)}><X className="size-4" aria-hidden="true" /></button>}
              </div>
              {picking === tour.key && <MediaPicker context="tours" title="Elegir imagen del tour" onClose={() => setPicking(null)}
                onSelect={({ id, url }) => {
                  if (url) setImages((map) => ({ ...map, [id]: url }));
                  change("mediaAssetId", id);
                  setPicking(null);
                }} />}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-2">
              {tour.key >= saved.length ? <label className="inline-flex min-h-11 items-center gap-2 text-xs font-bold text-mt-secondary">
                <input type="checkbox" className="size-4 accent-mt-blue" checked={Boolean(tour.addToCatalog)}
                  disabled={editing.blocked} onChange={({ currentTarget }) => {
                    const addToCatalog = currentTarget.checked;
                    stage(tours.map((row) => row.key === tour.key ? { ...row, addToCatalog } : row));
                  }} />Añadir también al catálogo
              </label> : <span />}
              <button type="button" id={`${id}-remove-${tour.key}`} className={`${buttonSecondary} hover:text-rose-700`} disabled={editing.blocked}
                aria-label={`Quitar ${tour.name.trim() || `tour ${index + 1}`}`} onClick={() => {
                  const neighbor = tours[index + 1] ?? tours[index - 1];
                  stage(tours.filter((row) => row.key !== tour.key));
                  focus(neighbor ? `remove-${neighbor.key}` : "create");
                }}><Trash2 className="size-3.5" aria-hidden="true" />Quitar</button>
            </div>
          </fieldset> : <>
            {image(tour) && thumbnail}
            <div className="flex flex-wrap items-baseline justify-between gap-2"><h4 className="text-sm font-bold text-mt-ink">{tour.name}</h4>
              {amount && <p className="text-sm font-extrabold text-mt-ink">{amount} <span className="text-xs font-normal text-mt-secondary">por persona</span></p>}</div>
            {tour.body && <p className="text-sm whitespace-pre-wrap text-mt-secondary">{tour.body}</p>}
          </>}
        </li>;
      })}</ul> : <p className="text-sm text-mt-muted">Sin tours propios.</p>}
      {editing && <fieldset disabled={editing.blocked} className="flex flex-wrap items-center gap-2">
        <button type="button" id={`${id}-create`} className={buttonSecondary} onClick={() => {
          const key = nextKey.current++;
          stage([...tours, { key, name: "", body: "", amount: null }]);
          focus(`name-${key}`);
        }}><Plus className="size-3.5" aria-hidden="true" />Crear tour propio</button>
        <span className="ms-auto"><SaveButton group="tours" editing={editing} /></span>
      </fieldset>}
    </section>
  </div>;
}
