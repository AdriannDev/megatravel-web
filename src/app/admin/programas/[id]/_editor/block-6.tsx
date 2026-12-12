import { useId, useRef, useState } from "react";
import { parseTable } from "../../../../../lib/content/paste";
import { BlockField, PasteDialog, requiredText, type PasteRows } from "./block-5";
import type { BlockEditing } from "./editor";
import { control } from "./general";

const hotelFields = [["country", "País"], ["city", "Ciudad"], ["hotel", "Hotel"], ["hotelCategory", "Categoría"]] as const;
const priceFields = [["label", "Concepto"], ["amount", "Importe"]] as const;
type Hotel = Record<(typeof hotelFields)[number][0], string>;
type Price = Record<(typeof priceFields)[number][0], string>;
type TableGroup = "hotels" | "rates" | "supplements";
const noteFields = [["hotelNotes", "Notas de hoteles"], ["rateNotes", "Notas de tarifas"], ["supplementNotes", "Notas de suplementos"]] as const;
export type PricesData = { hotels: Hotel[]; rates: Price[]; supplements: Price[]; categories: string[] } &
  Record<(typeof noteFields)[number][0], string[]>;
const amountError = "Introduce un importe entre 0 y 99 999 999,99 con un máximo de dos decimales";
const categoryError = "Elige una categoría del catálogo";

export function priceAmount(text: string) {
  const value = text.trim();
  if (!/^(?:\d+(?:[.,]\d{1,2})?|[.,]\d{1,2})$/.test(value)) return null;
  const amount = Number(value.replace(",", "."));
  return amount < 100_000_000 ? amount : null;
}

export function reviewTable<Key extends string>(text: string, keys: readonly Key[]): PasteRows<Record<Key, string>> {
  const { rows, invalid } = parseTable(text, keys.length);
  const badLines = new Set(invalid.map(({ line }) => line));
  const lines = text.split(/\r\n?|\n/).flatMap((text, index) => text.trim() && !badLines.has(index + 1) ? [index + 1] : []);
  return { rows: rows.map((cells, index) => ({
    line: lines[index], row: Object.fromEntries(keys.map((key, column) => [key, cells[column]])) as Record<Key, string>,
  })), invalid };
}

function RowTable<Key extends string>({ group, title, values, fields, editing, categories }: {
  group: TableGroup; title: string; values: Record<Key, string>[]; fields: readonly (readonly [Key, string])[];
  editing?: BlockEditing; categories?: readonly string[];
}) {
  const [rows, setRows] = useState(() => values.map((value, key) => ({ key, value })));
  const nextKey = useRef(rows.length);
  const id = useId();
  const keys = fields.map(([key]) => key);
  const paste = group !== "supplements";
  const first = keys[0];
  const focus = (key?: number) => requestAnimationFrame(() => document.getElementById(`${id}-${key ?? "add"}`)?.focus());
  const error = (key: Key, value: string, pasted: boolean) => {
    if (!value.trim()) return requiredText;
    if (key === "amount" && priceAmount(value) === null) return amountError;
    if (pasted && key === "hotelCategory" && !categories?.includes(value)) return categoryError;
  };
  const stage = (next: typeof rows) => {
    setRows(next);
    editing?.stage(group, next.some(({ value }) => keys.some((key) => error(key, value[key], false))) ? null :
      { rows: next.map(({ value }) => Object.fromEntries(keys.map((key) =>
        [key, key === "amount" ? priceAmount(value[key]) : value[key]]))) });
  };
  const displayed = editing ? rows : values.map((value, key) => ({ key, value }));
  return <fieldset data-editor-group={group} tabIndex={-1} className="grid min-w-0 gap-2">
    <legend className="font-semibold">{title}</legend>
    {editing && categories?.length === 0 && <p>No hay categorías de hotel en el catálogo.</p>}
    {!displayed.length ? <p>Sin datos</p> :
      <table aria-label={title} role="table" className="block w-full md:table md:table-fixed">
        <thead role="rowgroup" className="sr-only md:not-sr-only md:table-header-group"><tr role="row">
          {fields.map(([key, label]) => <th key={key} scope="col" role="columnheader" className="text-left">{label}</th>)}
          {editing && <th scope="col" role="columnheader" className="text-left">Acciones</th>}
        </tr></thead>
        <tbody role="rowgroup" className="grid gap-2 md:table-row-group">{displayed.map(({ key: rowKey, value }, index) =>
          <tr role="row" key={rowKey} className="grid gap-2 rounded-lg border border-cms-border p-2 md:table-row">
            {fields.map(([key, label]) => <td role="cell" key={key} className="min-w-0 wrap-anywhere md:px-2 md:py-2 md:align-top">
              {editing ? <BlockField tableLabel label={label} value={value[key]} readOnly={editing.blocked} id={key === first ? `${id}-${rowKey}` : undefined}
                decimal={key === "amount"} choices={key === "hotelCategory" ? categories : undefined}
                error={error(key, value[key], false)} showError={editing.failed === group} change={(text) => stage(rows.map((row) =>
                  row.key === rowKey ? { ...row, value: { ...row.value, [key]: text } } : row))} /> :
                <><span className="mr-2 font-semibold md:hidden">{label}</span>{value[key]}</>}
            </td>)}
            {editing && <td role="cell" className="md:py-2 md:align-top"><button type="button" className={control} disabled={editing.blocked}
              aria-label={`Quitar fila ${index + 1} de ${title.toLowerCase()}`} onClick={() => {
                stage(rows.filter(({ key }) => key !== rowKey)); focus((rows[index + 1] ?? rows[index - 1])?.key);
              }}>Quitar</button></td>}
          </tr>)}</tbody>
      </table>}
    {editing && <fieldset disabled={editing.blocked} className="grid gap-2 md:flex md:flex-wrap">
      <button type="button" id={`${id}-add`} className={control} onClick={() => {
        const key = nextKey.current++;
        const value = Object.fromEntries(keys.map((key) => [key, ""])) as Record<Key, string>;
        stage([...rows, { key, value }]); focus(key);
      }}>Añadir fila</button>
      {paste && <PasteDialog title="Pegar desde Excel" reviewLabel="Revisar filas" applyLabel="Usar filas"
        help={`Columnas en orden: ${fields.map(([, label]) => label).join(", ")}. Las filas revisadas se añaden a ${title.toLowerCase()}.`}
        parse={(text) => reviewTable(text, keys)} invalid={(row) => keys.some((key) => error(key, row[key], true))}
        renderRow={(row, change, invalid) => <div className="grid gap-2 md:grid-cols-2">
          {fields.map(([key, label]) => <BlockField key={key} label={label} value={row[key]} decimal={key === "amount"}
            choices={key === "hotelCategory" ? categories : undefined} error={error(key, row[key], true)}
            showError={invalid} change={(value) => change({ ...row, [key]: value })} />)}
        </div>}
        apply={(values) => stage([...rows, ...values.map((value) => ({ key: nextKey.current++, value }))])} />}
      <button type="button" className={control} disabled={!editing.isDirty(group)} onClick={() => editing.save(group)}>Guardar cambios</button>
    </fieldset>}
  </fieldset>;
}

export default function Block6({ data, editing }: { data: PricesData; editing?: BlockEditing }) {
  return <>
    <RowTable group="hotels" title="Hoteles" values={data.hotels} fields={hotelFields} editing={editing} categories={data.categories} />
    <RowTable group="rates" title="Tarifas" values={data.rates} fields={priceFields} editing={editing} />
    <RowTable group="supplements" title="Suplementos" values={data.supplements} fields={priceFields} editing={editing} />
    {noteFields.map(([field, label]) => <Notes key={field} field={field} label={label} saved={data[field]} editing={editing} />)}
  </>;
}

function Notes({ field, label, saved, editing }: {
  field: (typeof noteFields)[number][0]; label: string; saved: string[]; editing?: BlockEditing;
}) {
  const [text, setText] = useState(saved.join("\n"));
  return <fieldset data-editor-group={field} tabIndex={-1} className="grid min-w-0 gap-2">
    <legend className="font-semibold">{label}</legend>
    {editing ? <>
      <BlockField label="Una entrada por línea" value={text} multiline readOnly={editing.blocked} change={(value) => {
        setText(value);
        editing.stage(field, { value: value.split(/\r\n?|\n/).map((line) => line.trim()).filter(Boolean) });
      }} />
      <button type="button" className={control} disabled={editing.blocked || !editing.isDirty(field)}
        onClick={() => editing.save(field)}>Guardar cambios</button>
    </> : <p className="whitespace-pre-wrap wrap-anywhere">{saved.join("\n") || "Sin datos"}</p>}
  </fieldset>;
}
