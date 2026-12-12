import { useId, useRef, useState } from "react";
import type { BlockEditing } from "./editor";
import { BlockField, requiredText } from "./block-5";
import { priceAmount } from "./block-6";
import { control } from "./general";
import OrderedSelection, { type Selection } from "./ordered-selection";

type Tour = { name: string; body: string; amount: string | null };
type DraftTour = Tour & { key: number; addToCatalog?: boolean };
export type ToursData = { saved: Tour[]; catalog: Selection[]; shared: (Tour & Selection & { city: string | null })[] };

const amountError = "Introduce un importe entre 0 y 99 999 999,99 con un máximo de dos decimales";

export default function Block7({ data: { saved, catalog, shared }, editing }: { data: ToursData; editing?: BlockEditing }) {
  const [rows, setRows] = useState<DraftTour[]>(() => saved.map((tour, key) => ({ ...tour, key })));
  const nextKey = useRef(saved.length);
  const id = useId();
  const dirty = editing?.isDirty("tours");
  const showError = editing?.failed === "tours";
  // Catalog inserts are one-time operations. A successful save clears the editor's dirty flag.
  const tours: DraftTour[] = editing ? (dirty ? rows : rows.map(({ name, body, amount, key }) => ({ name, body, amount, key }))) :
    saved.map((tour, key) => ({ ...tour, key }));
  const focus = (target: string) => requestAnimationFrame(() => document.getElementById(`${id}-${target}`)?.focus());
  const nameError = (row: DraftTour, all: DraftTour[]) => {
    const name = row.name.trim();
    if (!name) return requiredText;
    if (row.addToCatalog && catalog.some((tour) => tour.name === name)) {
      return "El nombre ya existe en el catálogo. Elige el tour del catálogo o introduce otro nombre";
    }
    if (row.addToCatalog && all.some((tour) => tour.key !== row.key && tour.addToCatalog && tour.name.trim() === name)) return "Introduce otro nombre para este tour";
  };
  const invalidAmount = (value: string | null) => Boolean(value?.trim() && priceAmount(value) === null);
  const stage = (next: DraftTour[]) => {
    setRows(next);
    const invalid = next.some((row) => nameError(row, next) || invalidAmount(row.amount));
    editing?.stage("tours", invalid ? null : { rows: next.map(({ name, body, amount, addToCatalog }) => ({
      name: name.trim(), body, amount: amount === null ? null : priceAmount(amount), ...(addToCatalog && { addToCatalog }),
    })) });
  };

  return <>
    <fieldset data-editor-group="sharedTours" tabIndex={-1} className="grid min-w-0 gap-2">
      {editing ? <>
        <OrderedSelection label="Tours compartidos" selected={shared} options={catalog} blocked={editing.blocked}
          changed={(ids) => editing.stage("sharedTours", { rows: ids })} />
        <button type="button" className={control} disabled={editing.blocked || !editing.isDirty("sharedTours")}
          onClick={() => editing.save("sharedTours")}>Guardar cambios</button>
      </> : <>
        <legend className="font-semibold">Tours compartidos</legend>
        {shared.length ? <ul className="grid gap-2">{shared.map(({ id, name, body, city, amount }) => <li key={id} className="wrap-anywhere">
          <h3 className="font-semibold">{name}</h3>
          {city && <p>{city}</p>}
          {body && <p className="whitespace-pre-wrap">{body}</p>}
          {amount !== null && <p>Importe: {amount}</p>}
        </li>)}</ul> : <p>Sin tours compartidos</p>}
      </>}
    </fieldset>
    <fieldset data-editor-group="tours" tabIndex={-1} className="grid min-w-0 gap-2">
    <legend className="font-semibold">Tours propios</legend>
    {tours.length ? <ul className="grid min-w-0 gap-2">{tours.map((tour, index) => {
      const change = (field: keyof Tour, value: string) => stage(tours.map((row) => row.key === tour.key ? { ...row, [field]: value } : row));
      return <li key={tour.key} className="grid min-w-0 gap-2 rounded-lg border border-cms-border p-4 wrap-anywhere">
        {editing ? <fieldset className="grid min-w-0 gap-2">
          <legend className="font-semibold">Tour {index + 1}</legend>
          <BlockField id={`${id}-name-${tour.key}`} label="Nombre" value={tour.name} change={(value) => change("name", value)}
            readOnly={editing?.blocked} showError={showError} error={nameError(tour, tours)} />
          <BlockField label="Descripción" value={tour.body} change={(value) => change("body", value)} multiline readOnly={editing?.blocked} />
          <BlockField label="Importe (opcional)" value={tour.amount ?? ""} change={(value) => change("amount", value)} decimal
            readOnly={editing?.blocked} showError={showError} error={invalidAmount(tour.amount) ? amountError : undefined} />
          {tour.key >= saved.length && <label className="inline-flex min-h-11 items-center gap-2">
            <input type="checkbox" className="focus-visible:outline-2 focus-visible:outline-cms-focus" checked={Boolean(tour.addToCatalog)}
              disabled={editing.blocked} onChange={({ currentTarget }) => {
                const addToCatalog = currentTarget.checked;
                stage(tours.map((row) => row.key === tour.key ? { ...row, addToCatalog } : row));
              }} />Añadir también al catálogo
          </label>}
        </fieldset> : <>
          <h3 className="font-semibold">{tour.name}</h3>
          {tour.body && <p className="whitespace-pre-wrap">{tour.body}</p>}
          {tour.amount !== null && <p>Importe: {tour.amount}</p>}
        </>}
        {editing && <button type="button" id={`${id}-remove-${tour.key}`} className={`${control} md:justify-self-start`} disabled={editing.blocked}
          aria-label={`Quitar ${tour.name.trim() || `tour ${index + 1}`}`} onClick={() => {
            const neighbor = tours[index + 1] ?? tours[index - 1];
            stage(tours.filter((row) => row.key !== tour.key));
            focus(neighbor ? `remove-${neighbor.key}` : "create");
          }}>Quitar</button>}
      </li>;
    })}</ul> : <p>Sin tours opcionales</p>}
    {editing && <>
      <fieldset disabled={editing.blocked} className="grid gap-2 md:flex md:flex-wrap">
        <button type="button" id={`${id}-create`} className={control} onClick={() => {
          const key = nextKey.current++;
          stage([...tours, { key, name: "", body: "", amount: null }]);
          focus(`name-${key}`);
        }}>Crear tour</button>
        <button type="button" className={control} disabled={!dirty} onClick={() => editing.save("tours")}>Guardar cambios</button>
      </fieldset>
    </>}
    </fieldset>
  </>;
}
