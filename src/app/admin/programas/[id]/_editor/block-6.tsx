import { Plus, Trash2 } from "lucide-react";
import { useId, useRef, useState } from "react";
import { formatUsd } from "../../../../../lib/content/format";
import { parseTable } from "../../../../../lib/content/paste";
import { buttonSecondary } from "../../../_ui/styles";
import { BlockField, PasteDialog, SaveButton, blockInput, heading, hint, iconButton, panel, requiredText, type PasteRows } from "./block-5";
import type { BlockEditing } from "./editor";
import { RestoreButton } from "./general";

const hotelFields = [["country", "País"], ["city", "Ciudad"], ["hotel", "Hotel"], ["hotelCategory", "Categoría"]] as const;
const priceFields = [["label", "Concepto"], ["amount", "Importe USD"]] as const;
type Hotel = Record<(typeof hotelFields)[number][0], string>;
type Price = Record<(typeof priceFields)[number][0], string>;
type TableGroup = "hotels" | "rates" | "supplements";
type NoteField = "hotelNotes" | "rateNotes" | "supplementNotes";
export type PricesData = { hotels: Hotel[]; rates: Price[]; supplements: Price[]; categories: string[] } &
  Record<NoteField, string[]> & { defaults?: Record<NoteField, string[]> };
const TABLES: { group: TableGroup; notes: NoteField; title: string; description: string; short: string }[] = [
  { group: "hotels", notes: "hotelNotes", title: "Hoteles previstos", description: "País, ciudad, hotel previsto y categoría local.", short: "Hoteles" },
  { group: "rates", notes: "rateNotes", title: "Tarifas base por habitación", description: "Precio por persona según el tipo de habitación.", short: "Tarifas" },
  { group: "supplements", notes: "supplementNotes", title: "Suplementos", description: "Cargos adicionales por temporada, salida o servicio.", short: "Suplementos" },
];
const amountError = "Introduce un importe entre 0 y 99 999 999,99 con un máximo de dos decimales";
const categoryError = "Elige una categoría del catálogo";
const cellInput = "min-h-11 w-full min-w-28 rounded-none border-0 bg-transparent px-3 text-sm text-mt-ink hover:bg-mt-grid-hover focus:bg-white focus:outline-2 focus:-outline-offset-2 focus:outline-mt-blue aria-[invalid=true]:bg-rose-50";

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

const shownValue = (key: string, value: string) => {
  const amount = key === "amount" ? priceAmount(String(value)) : null;
  return amount === null ? value : formatUsd(amount);
};

function RowTable<Key extends string>({ group, title, values, fields, editing, categories }: {
  group: TableGroup; title: string; values: Record<Key, string>[]; fields: readonly (readonly [Key, string])[];
  editing?: BlockEditing; categories?: readonly string[];
}) {
  const [rows, setRows] = useState(() => values.map((value, key) => ({ key, value })));
  const nextKey = useRef(rows.length);
  const id = useId();
  const keys = fields.map(([key]) => key);
  const first = keys[0];
  const focus = (key?: number) => requestAnimationFrame(() => document.getElementById(`${id}-${key ?? "add"}`)?.focus());
  const error = (key: Key, value: string, pasted: boolean) => {
    if (key !== "country" && !value.trim()) return requiredText;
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
  const missing = first === "country" ? displayed.filter(({ value }) => !value[first].trim()).length : 0;
  return <div data-editor-group={group} tabIndex={-1} className="grid min-w-0 gap-3">
    {missing > 0 && <p role="status" className="text-xs font-semibold text-mt-orange-ink">
      {missing === 1 ? "1 hotel sin país" : `${missing} hoteles sin país`}. Puedes guardar y completar el país después.
    </p>}
    {editing && categories?.length === 0 && <p className="text-xs text-mt-muted">No hay categorías de hotel en el catálogo.</p>}
    {!displayed.length ? <p className="rounded-xl border border-dashed border-mt-border-strong px-3 py-4 text-sm text-mt-muted">Sin filas en {title.toLowerCase()}.</p> :
      <div className="relative mt-excel-grid-frame overflow-x-auto rounded-xl border border-mt-grid-divider" role="region" aria-label={`Tabla de ${title.toLowerCase()}`} tabIndex={0}>
        <table className={`mt-excel-grid w-full text-sm ${editing && group === "hotels" ? "min-w-[39rem] table-fixed" : ""}`}>
          <thead><tr>
            {fields.map(([key, label]) => <th key={key} scope="col" className={`px-3 py-2 text-left text-xs font-bold whitespace-nowrap ${key === "amount" ? "w-40" : editing && key === "hotel" ? "w-[38%]" : ""}`}>{label}</th>)}
            {editing && <th scope="col" className="w-12 px-1 py-2"><span className="sr-only">Acciones</span></th>}
          </tr></thead>
          <tbody>{displayed.map(({ key: rowKey, value }, index) => <tr key={rowKey} className="mt-excel-data-row align-top">
            {fields.map(([key, label]) => <td key={key} title={editing && group === "hotels" ? value[key] : undefined}
              className={editing ? "p-0" : "px-3 py-2.5 wrap-anywhere text-mt-ink"}>
              {editing ? <BlockField hiddenLabel label={`${label}, fila ${index + 1}`} value={value[key]} readOnly={editing.blocked}
                id={key === first ? `${id}-${rowKey}` : undefined} decimal={key === "amount"}
                className={group === "hotels" ? `${cellInput} text-ellipsis focus:text-clip` : cellInput}
                choices={key === "hotelCategory" ? categories : undefined}
                error={error(key, value[key], false)} showError={editing.failed === group} change={(text) => stage(rows.map((row) =>
                  row.key === rowKey ? { ...row, value: { ...row.value, [key]: text } } : row))} /> : shownValue(key, value[key])}
              {key === "country" && !value[key].trim() &&
                <span className="block px-3 pb-0.5 text-xs leading-3.5 font-semibold text-mt-orange-ink">Falta el país</span>}
            </td>)}
            {editing && <td className="p-0 text-center"><button type="button" className={`${iconButton} mx-auto hover:bg-rose-50 hover:text-rose-700`}
              disabled={editing.blocked} aria-label={`Quitar fila ${index + 1} de ${title.toLowerCase()}`} onClick={() => {
                stage(rows.filter(({ key }) => key !== rowKey)); focus((rows[index + 1] ?? rows[index - 1])?.key);
              }}><Trash2 className="size-4" aria-hidden="true" /></button></td>}
          </tr>)}</tbody>
        </table>
      </div>}
    {editing && <fieldset disabled={editing.blocked} className="flex flex-wrap items-center gap-2">
      <button type="button" id={`${id}-add`} className={buttonSecondary} onClick={() => {
        const key = nextKey.current++;
        const value = Object.fromEntries(keys.map((key) => [key, ""])) as Record<Key, string>;
        stage([...rows, { key, value }]); focus(key);
      }}><Plus className="size-3.5" aria-hidden="true" />Fila</button>
      <PasteDialog label="Pegar desde Excel" title={`Pegar ${title.toLowerCase()} desde Excel`} reviewLabel="Revisar filas" applyLabel="Usar filas"
        help={`Copia las celdas en este orden: ${fields.map(([, label]) => label).join(", ")}. Las filas revisadas se añaden a la tabla.`}
        parse={(text) => reviewTable(text, keys)} invalid={(row) => keys.some((key) => error(key, row[key], true))}
        renderRow={(row, change, invalid) => <div className="grid gap-2 sm:grid-cols-2">
          {fields.map(([key, label]) => <BlockField key={key} label={label} value={row[key]} decimal={key === "amount"}
            choices={key === "hotelCategory" ? categories : undefined} error={error(key, row[key], true)}
            showError={invalid} change={(value) => change({ ...row, [key]: value })} />)}
        </div>}
        apply={(values) => stage([...rows, ...values.map((value) => ({ key: nextKey.current++, value }))])} />
      <span className="ms-auto"><SaveButton group={group} editing={editing} /></span>
    </fieldset>}
  </div>;
}

/** «Ten en cuenta» notes of one table; «Restaurar plantilla global» loads the agency defaults from Configuración. */
function Notes({ field, label, saved, defaults, editing }: {
  field: NoteField; label: string; saved: string[]; defaults?: string[]; editing?: BlockEditing;
}) {
  const [text, setText] = useState<string>();
  const stage = (value: string) => {
    setText(value);
    editing?.stage(field, { value: value.split(/\r\n?|\n/).map((line) => line.trim()).filter(Boolean) });
  };
  return <div data-editor-group={field} tabIndex={-1} className="grid min-w-0 gap-2 rounded-xl border border-mt-border bg-mt-canvas p-3.5">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="text-xs font-extrabold text-mt-secondary">Notas «Ten en cuenta» ({label})</p>
      {editing && defaults && <RestoreButton editing={editing} target={field} label={`notas de ${label.toLowerCase()}`}
        dirty={editing.isDirty(field)} onRestored={() => { editing.stage(field, undefined); setText(undefined); }} />}
    </div>
    {editing ? <>
      <BlockField label={`Notas de ${label.toLowerCase()}, una por línea`} hiddenLabel value={text ?? saved.join("\n")} multiline readOnly={editing.blocked}
        className={`${blockInput} bg-white`} change={stage} />
      <div className="flex justify-end"><SaveButton group={field} editing={editing} /></div>
    </> : saved.length ? <ul className="grid list-inside list-disc gap-1 text-sm text-mt-ink">{saved.map((note, index) => <li key={index} className="wrap-anywhere">{note}</li>)}</ul> :
      <p className="text-sm text-mt-muted">Sin notas.</p>}
  </div>;
}

/** Section 6 «Hoteles, tarifas y suplementos» (brechas §1.3): Excel-style tables, paste from Excel and «Ten en cuenta» notes. */
export default function Block6({ data, editing }: { data: PricesData; editing?: BlockEditing }) {
  return <div className="grid min-w-0 gap-5">
    {TABLES.map(({ group, notes, title, description, short }) => <section key={group} aria-labelledby={`tabla-${group}`} className={panel}>
      <div><h3 id={`tabla-${group}`} className={heading}>{title}</h3><p className={hint}>{description}</p></div>
      {group === "hotels" ? <RowTable group={group} title={title} values={data.hotels} fields={hotelFields} editing={editing} categories={data.categories} /> :
        <RowTable group={group} title={title} values={data[group]} fields={priceFields} editing={editing} />}
      <Notes field={notes} label={short} saved={data[notes]} defaults={data.defaults?.[notes]} editing={editing} />
    </section>)}
  </div>;
}
