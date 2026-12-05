import { useId, useRef, useState, type ReactNode } from "react";
import { splitItinerary, type InvalidLine, type PastedDay } from "../../../../../lib/content/paste";
import type { BlockEditing } from "./editor";
import { control } from "./general";

export const blockInput = `${control} w-full min-w-0 bg-cms-surface`;
export const requiredText = "Completa este campo";

export function BlockField({ label, value, change, error, showError, multiline, choices, decimal, id, tableLabel, readOnly }: {
  label: string; value: string; change: (value: string) => void; error?: string; showError?: boolean;
  multiline?: boolean; choices?: readonly string[]; decimal?: boolean; id?: string; tableLabel?: boolean; readOnly?: boolean;
}) {
  const fieldId = useId();
  const [touched, setTouched] = useState(false);
  const message = (touched || showError) && error;
  const props = {
    id: id ?? fieldId, value, onBlur: () => setTouched(true), className: blockInput,
    "aria-invalid": message ? true : undefined, "aria-describedby": message ? `${fieldId}-error` : undefined,
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => change(event.target.value),
  };
  return <label className="grid min-w-0 gap-2">{tableLabel ? <span className="md:sr-only">{label}</span> : label}
    {choices && !readOnly ? <select {...props}><option value="">Seleccionar</option>
      {value && !choices.includes(value) && <option value={value}>{value}</option>}
      {choices.map((choice) => <option key={choice}>{choice}</option>)}
    </select> : multiline ? <textarea {...props} readOnly={readOnly} rows={3} /> :
      <input {...props} readOnly={readOnly} inputMode={decimal ? "decimal" : undefined} />}
    {message && <span id={`${fieldId}-error`} className="text-cms-danger">{message}</span>}
  </label>;
}

export type PasteRows<Row> = { rows: { line: number; row: Row }[]; invalid: InvalidLine[] };

export function PasteDialog<Row>({ title, reviewLabel, applyLabel, help, parse, invalid, renderRow, apply }: {
  title: string; reviewLabel: string; applyLabel: string; help: string; parse: (text: string) => PasteRows<Row>;
  invalid: (row: Row, index: number, rows: Row[]) => boolean;
  renderRow: (row: Row, change: (row: Row) => void, invalid: boolean) => ReactNode;
  apply: (rows: Row[]) => void;
}) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const summary = useRef<HTMLParagraphElement>(null);
  const [text, setText] = useState("");
  const [preview, setPreview] = useState<PasteRows<Row>>();
  const rows = preview?.rows.map(({ row }) => row) ?? [];
  const rowErrors = rows.map((row, index) => invalid(row, index, rows));
  const errorCount = (preview?.invalid.length ?? 0) + rowErrors.filter(Boolean).length;
  const canApply = rows.length > 0 && errorCount === 0;
  return <>
    <button type="button" ref={trigger} className={control} onClick={() => dialog.current?.showModal()}>{title}</button>
    <dialog ref={dialog} aria-labelledby={id} className="m-auto max-h-full w-full max-w-xl overflow-auto rounded-lg border border-cms-border bg-cms-surface p-4 text-cms-ink"
      onClose={() => { setText(""); setPreview(undefined); trigger.current?.focus(); }}>
      <div className="grid gap-4">
        <h3 id={id} className="text-xl font-semibold">{title}</h3>
        <p id={`${id}-help`}>{help}</p>
        <label className="grid gap-2">Texto pegado
          <textarea value={text} rows={4} className={blockInput} aria-describedby={`${id}-help`}
            onChange={(event) => { setText(event.target.value); setPreview(undefined); }} />
        </label>
        <button type="button" className={control} disabled={!text.trim()} onClick={() => {
          setPreview(parse(text));
          requestAnimationFrame(() => summary.current?.focus());
        }}>{reviewLabel}</button>
        {preview && <>
          <p ref={summary} tabIndex={-1} role="status" className="focus-visible:outline-2 focus-visible:outline-cms-focus">
            {errorCount ? `Líneas con errores: ${errorCount}` : rows.length ? "Revisa los datos antes de continuar" : "No hay filas para revisar"}
          </p>
          <ol className="grid gap-2">{[
            ...preview.invalid.map(({ line, text }) => ({ line, text })),
            ...preview.rows.map(({ line, row }, index) => ({ line, row, index })),
          ].sort((a, b) => a.line - b.line).map((entry) => {
            const error = `Línea ${entry.line}: revisa los datos antes de guardar`;
            return <li key={entry.line} className="min-w-0 rounded-lg border border-cms-border p-4">
              {"text" in entry ? <><p className="text-cms-danger">{error}</p><p className="wrap-anywhere">{entry.text}</p></> :
                <fieldset className="grid min-w-0 gap-2"><legend className="font-semibold">Línea {entry.line}</legend>
                  {rowErrors[entry.index] && <p className="text-cms-danger">{error}</p>}
                  {renderRow(entry.row, (row) => setPreview({ ...preview, rows: preview.rows.map((item) =>
                    item.line === entry.line ? { ...item, row } : item) }), rowErrors[entry.index])}
                </fieldset>}
            </li>;
          })}</ol>
        </>}
        <div className="grid gap-2 md:flex">
          <button type="button" className={control} onClick={() => dialog.current?.close()}>Cancelar</button>
          {preview && <button type="button" className={`${control} bg-cms-primary text-cms-on-primary`} disabled={!canApply}
            onClick={() => { if (canApply) { apply(rows); dialog.current?.close(); } }}>{applyLabel}</button>}
        </div>
      </div>
    </dialog>
  </>;
}

export function reviewItinerary(text: string): PasteRows<PastedDay> {
  const { days, invalid } = splitItinerary(text);
  const headers = text.split(/\r\n?|\n/).flatMap((line, index) => splitItinerary(line).days.length ? [index + 1] : []);
  return { rows: days.map((row, index) => ({ line: headers[index], row })), invalid };
}

export function moveDay<T extends PastedDay>(days: T[], index: number, offset: number): T[] {
  const next = [...days];
  const current = days[index];
  const adjacent = days[index + offset];
  next[index] = { ...adjacent, day: current.day };
  next[index + offset] = { ...current, day: adjacent.day };
  return next;
}

export default function Block5({ itinerary, editing }: { itinerary: PastedDay[]; editing?: BlockEditing }) {
  const [days, setDays] = useState(() => itinerary.map(({ day, title, body }, key) => ({ day, title, body, key })));
  const nextKey = useRef(days.length);
  const id = useId();
  const focus = (key?: number) => requestAnimationFrame(() => document.getElementById(`${id}-${key ?? "add"}`)?.focus());
  const showError = editing?.failed === "itinerary";
  const stage = (next: typeof days) => {
    setDays(next);
    editing?.stage("itinerary", next.every(({ title }) => title.trim()) ?
      { rows: next.map(({ day, title, body }) => ({ day, title, body })) } : null);
  };
  const highestDay = days.at(-1)?.day ?? 0;
  const add = highestDay < 366 ? highestDay + 1 :
    Array.from({ length: 366 }, (_, index) => index + 1).find((day) => !days.some((row) => row.day === day));
  return <>
    <p>Fotos del itinerario · Llega con la Biblioteca Visual</p>
    {!editing ? itinerary.length ? <ol className="grid gap-2">{itinerary.map(({ day, title, body }) => <li key={day} className="wrap-anywhere">
      <h3 className="font-semibold">Día {day} · {title}</h3><p className="whitespace-pre-wrap">{body}</p>
    </li>)}</ol> : <p>Sin datos</p> :
      <div data-editor-group="itinerary" tabIndex={-1} className="grid gap-2">
        {days.map((row, index) => {
          const change = (field: "title" | "body", value: string) => stage(days.map((day) => day.key === row.key ? { ...day, [field]: value } : day));
          return <fieldset key={row.key} className="grid min-w-0 gap-2 rounded-lg border border-cms-border p-4">
            <legend className="font-semibold">Día {row.day}</legend>
            <BlockField id={`${id}-${row.key}`} label="Título" value={row.title} readOnly={editing.blocked} change={(title) => change("title", title)}
              error={row.title.trim() ? undefined : requiredText} showError={showError} />
            <BlockField label="Descripción" value={row.body} multiline readOnly={editing.blocked} change={(body) => change("body", body)} />
            <fieldset disabled={editing.blocked} className="flex flex-wrap gap-2">
              {([-1, 1] as const).map((offset) => <button type="button" key={offset} className={control}
                aria-label={`${offset < 0 ? "Subir" : "Bajar"} día ${row.day}`}
                disabled={index + offset < 0 || index + offset >= days.length} onClick={() => {
                  stage(moveDay(days, index, offset)); focus(row.key);
                }}>{offset < 0 ? "Subir" : "Bajar"}</button>)}
              <button type="button" className={control} aria-label={`Quitar día ${row.day}`} onClick={() => {
                stage(days.filter((day) => day.key !== row.key)); focus((days[index + 1] ?? days[index - 1])?.key);
              }}>Quitar</button>
            </fieldset>
          </fieldset>;
        })}
        <fieldset disabled={editing.blocked} className="grid gap-2 md:flex md:flex-wrap">
          <button type="button" id={`${id}-add`} className={control} disabled={add === undefined} onClick={() => {
            if (add === undefined) return;
            const key = nextKey.current++;
            stage([...days, { day: add, title: "", body: "", key }].sort((a, b) => a.day - b.day)); focus(key);
          }}>Añadir día</button>
          <PasteDialog title="Pegar itinerario" reviewLabel="Dividir por días" applyLabel="Usar días"
            help="Empieza cada día con «Día N» y su título. Los días revisados reemplazarán el itinerario al guardar."
            parse={reviewItinerary} invalid={(row, index, rows) => !row.title.trim() || !validDay(row.day) ||
              rows.some((other, otherIndex) => otherIndex !== index && row.day === other.day)}
            renderRow={(row, change, invalid) => <>
              <BlockField label="Día" value={Number.isNaN(row.day) ? "" : String(row.day)}
                change={(value) => change({ ...row, day: value.trim() ? Number(value) : NaN })}
                error={!validDay(row.day) ? "Introduce un día del 1 al 366" : undefined} showError={invalid} />
              <BlockField label="Título" value={row.title} change={(title) => change({ ...row, title })}
                error={row.title.trim() ? undefined : requiredText} showError={invalid} />
              <BlockField label="Descripción" value={row.body} multiline change={(body) => change({ ...row, body })} />
            </>} apply={(rows) => stage(rows.map((row) => ({ ...row, key: nextKey.current++ })).sort((a, b) => a.day - b.day))} />
          <button type="button" className={control} disabled={!editing.isDirty("itinerary")}
            onClick={() => editing.save("itinerary")}>Guardar cambios</button>
        </fieldset>
      </div>}
  </>;
}

function validDay(day: number) {
  return Number.isInteger(day) && day >= 1 && day <= 366;
}
