import { ArrowDown, ArrowUp, Plus, Save, Sparkles, Trash2 } from "lucide-react";
import { useId, useRef, useState, type ReactNode } from "react";
import { splitItinerary, type InvalidLine, type PastedDay } from "../../../../../lib/content/paste";
import { AdminDialog } from "../../../_ui/dialog";
import { buttonPrimary, buttonSecondary, field } from "../../../_ui/styles";
import type { BlockEditing } from "./editor";
import { PhotoSlot, type SlotItem } from "./media-slots";

export const blockInput = field;
export const requiredText = "Completa este campo";
/** 44 px icon button (arrows, trash) of the editor sections; it always carries an `aria-label`. */
export const iconButton = "grid min-h-11 min-w-11 shrink-0 place-items-center rounded-lg text-mt-secondary transition-colors hover:bg-mt-blue-soft hover:text-mt-blue disabled:cursor-not-allowed disabled:opacity-40";
/** Soft orange call to action of the prototype («Pegar y dividir», «Pegar desde Excel»). */
export const buttonSoft = "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-orange-200 bg-mt-orange-soft px-3.5 py-2 text-xs font-bold text-mt-orange-ink transition-colors hover:bg-orange-100 disabled:cursor-not-allowed disabled:opacity-50";
/** Sub-panel of a section (prototype `rounded-2xl border p-5`). */
export const panel = "grid min-w-0 content-start gap-4 rounded-2xl border border-mt-border bg-white p-4 sm:p-5";
export const heading = "text-sm font-extrabold text-mt-ink";
export const hint = "mt-0.5 text-xs text-mt-muted";

export function SaveButton({ group, editing, label = "Guardar cambios" }: { group: Parameters<BlockEditing["save"]>[0]; editing: BlockEditing; label?: string }) {
  return <button type="button" className={buttonPrimary} disabled={editing.blocked || !editing.isDirty(group)} onClick={() => editing.save(group)}>
    <Save className="size-3.5" aria-hidden="true" />{label}</button>;
}

export function BlockField({ label, value, change, error, showError, multiline, choices, decimal, id, hiddenLabel, readOnly, className, placeholder }: {
  label: string; value: string; change: (value: string) => void; error?: string; showError?: boolean;
  multiline?: boolean; choices?: readonly string[]; decimal?: boolean; id?: string; hiddenLabel?: boolean; readOnly?: boolean;
  className?: string; placeholder?: string;
}) {
  const fieldId = useId();
  const [touched, setTouched] = useState(false);
  const message = (touched || showError) && error;
  const props = {
    id: id ?? fieldId, value, onBlur: () => setTouched(true), className: className ?? blockInput, placeholder,
    "aria-invalid": message ? true : undefined, "aria-describedby": message ? `${fieldId}-error` : undefined,
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => change(event.target.value),
  };
  return <label className="grid min-w-0 content-start gap-1.5 text-xs font-bold text-mt-secondary">{hiddenLabel ? <span className="sr-only">{label}</span> : label}
    {choices && !readOnly ? <select {...props}><option value="">Seleccionar</option>
      {value && !choices.includes(value) && <option value={value}>{value}</option>}
      {choices.map((choice) => <option key={choice}>{choice}</option>)}
    </select> : multiline ? <textarea {...props} readOnly={readOnly} rows={3} /> :
      <input {...props} readOnly={readOnly} inputMode={decimal ? "decimal" : undefined} />}
    {message && <span id={`${fieldId}-error`} className="font-semibold text-rose-700">{message}</span>}
  </label>;
}

export type PasteRows<Row> = { rows: { line: number; row: Row }[]; invalid: InvalidLine[] };

/** «Pegado inteligente» and «Pegar desde Excel»: paste, review each line in the dialog and only then apply the rows. */
export function PasteDialog<Row>({ label, title, reviewLabel, applyLabel, help, parse, invalid, renderRow, apply }: {
  label: string; title: string; reviewLabel: string; applyLabel: string; help: string; parse: (text: string) => PasteRows<Row>;
  invalid: (row: Row, index: number, rows: Row[]) => boolean;
  renderRow: (row: Row, change: (row: Row) => void, invalid: boolean) => ReactNode;
  apply: (rows: Row[]) => void;
}) {
  const summary = useRef<HTMLParagraphElement>(null);
  const [text, setText] = useState("");
  const [preview, setPreview] = useState<PasteRows<Row>>();
  const [open, setOpen] = useState(false);
  const rows = preview?.rows.map(({ row }) => row) ?? [];
  const rowErrors = rows.map((row, index) => invalid(row, index, rows));
  const errorCount = (preview?.invalid.length ?? 0) + rowErrors.filter(Boolean).length;
  const canApply = rows.length > 0 && errorCount === 0;
  const close = () => { setOpen(false); setText(""); setPreview(undefined); };
  return <>
    <button type="button" className={buttonSoft} onClick={() => setOpen(true)}><Sparkles className="size-3.5" aria-hidden="true" />{label}</button>
    {open && <AdminDialog title={title} description={help} size="lg" onClose={close} footer={<>
      <button type="button" className={buttonSecondary} onClick={close}>Cancelar</button>
      {preview ? <button type="button" className={buttonPrimary} disabled={!canApply}
        onClick={() => { if (canApply) { apply(rows); close(); } }}>{applyLabel}</button> :
        <button type="button" className={buttonPrimary} disabled={!text.trim()} onClick={() => {
          setPreview(parse(text));
          requestAnimationFrame(() => summary.current?.focus());
        }}>{reviewLabel}</button>}
    </>}>
      <div className="grid gap-4">
        <label className="grid gap-1.5 text-xs font-bold text-mt-secondary">Texto pegado
          <textarea data-initial-focus value={text} rows={6} className={`${blockInput} font-mono text-xs`}
            onChange={(event) => { setText(event.target.value); setPreview(undefined); }} />
        </label>
        {preview && <>
          <p ref={summary} tabIndex={-1} role="status" className={`rounded-xl px-3 py-2 text-xs font-bold ${errorCount ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-800"}`}>
            {errorCount ? `Líneas con errores: ${errorCount}` : rows.length ? `${rows.length} filas listas. Revisa los datos antes de continuar` : "No hay filas para revisar"}
          </p>
          <ol className="grid gap-2">{[
            ...preview.invalid.map(({ line, text }) => ({ line, text })),
            ...preview.rows.map(({ line, row }, index) => ({ line, row, index })),
          ].sort((a, b) => a.line - b.line).map((entry) => {
            const error = `Línea ${entry.line}: revisa los datos antes de guardar`;
            const wrong = "text" in entry || rowErrors[entry.index];
            return <li key={entry.line} className={`min-w-0 rounded-xl border p-3 ${wrong ? "border-rose-200 bg-rose-50/50" : "border-mt-border bg-mt-canvas"}`}>
              {"text" in entry ? <><p className="text-xs font-semibold text-rose-700">{error}</p><p className="mt-1 text-sm wrap-anywhere text-mt-ink">{entry.text}</p></> :
                <fieldset className="grid min-w-0 gap-2"><legend className="text-xs font-extrabold text-mt-blue">Línea {entry.line}</legend>
                  {rowErrors[entry.index] && <p className="text-xs font-semibold text-rose-700">{error}</p>}
                  {renderRow(entry.row, (row) => setPreview({ ...preview, rows: preview.rows.map((item) =>
                    item.line === entry.line ? { ...item, row } : item) }), rowErrors[entry.index])}
                </fieldset>}
            </li>;
          })}</ol>
        </>}
      </div>
    </AdminDialog>}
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

const dayNumber = (day: number) => String(day).padStart(2, "0");
const dayBadge = "grid size-8 shrink-0 place-items-center rounded-full bg-mt-blue text-xs font-extrabold text-white";

/** Section 5 «Itinerario día a día». Only the day cards remount when a Word import replaces them. */
export default function Block5({ itinerary, photos = [], editing, mediaEditing, daysKey }: {
  itinerary: PastedDay[]; photos?: SlotItem[]; editing?: BlockEditing; mediaEditing?: BlockEditing; daysKey?: number;
}) {
  return <div className="grid min-w-0 gap-5">
    <ItineraryDays key={daysKey} itinerary={itinerary} editing={editing} />
    <PhotoSlot slot="itineraryPhotos" items={photos} editing={mediaEditing} context="programas"
      pickerTitle="Elegir fotos del itinerario" title="Fotos del itinerario"
      hint="Se muestran junto al día a día en la ficha del programa."
      buttonLabel="Añadir desde Biblioteca" orderLabel="Orden de las fotos del itinerario"
      empty="Aún no hay fotos del itinerario. Haz clic en «Añadir desde Biblioteca»." />
  </div>;
}

function ItineraryDays({ itinerary, editing }: { itinerary: PastedDay[]; editing?: BlockEditing }) {
  const [days, setDays] = useState(() => itinerary.map(({ day, title, body }, key) => ({ day, title, body, key })));
  const nextKey = useRef(days.length);
  const id = useId();
  const focus = (key?: number | string) => requestAnimationFrame(() => document.getElementById(`${id}-${key ?? "add"}`)?.focus());
  const showError = editing?.failed === "itinerary";
  const stage = (next: typeof days) => {
    setDays(next);
    editing?.stage("itinerary", next.every(({ title }) => title.trim()) ?
      { rows: next.map(({ day, title, body }) => ({ day, title, body })) } : null);
  };
  const highestDay = days.at(-1)?.day ?? 0;
  const add = highestDay < 366 ? highestDay + 1 :
    Array.from({ length: 366 }, (_, index) => index + 1).find((day) => !days.some((row) => row.day === day));
  const count = (editing ? days : itinerary).length;
  return <div className={panel}>
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h3 className={heading}>Días del viaje ({count} {count === 1 ? "día cargado" : "días cargados"})</h3>
        {editing && <p className={hint}>Pega el itinerario completo desde Word y el sistema lo separará en tarjetas ordenables por día.</p>}</div>
      {editing && <fieldset disabled={editing.blocked} className="flex flex-wrap gap-2">
        <PasteDialog label="Pegar y dividir por días" title="Pegado inteligente" reviewLabel="Dividir por días" applyLabel="Usar días"
          help="Empieza cada día con «Día N» y su título. Los días revisados reemplazarán el itinerario al guardar."
          parse={reviewItinerary} invalid={(row, index, rows) => !row.title.trim() || !validDay(row.day) ||
            rows.some((other, otherIndex) => otherIndex !== index && row.day === other.day)}
          renderRow={(row, change, invalid) => <div className="grid gap-2 sm:grid-cols-[6rem_minmax(0,1fr)]">
            <BlockField label="Día" value={Number.isNaN(row.day) ? "" : String(row.day)}
              change={(value) => change({ ...row, day: value.trim() ? Number(value) : NaN })}
              error={!validDay(row.day) ? "Introduce un día del 1 al 366" : undefined} showError={invalid} />
            <BlockField label="Título" value={row.title} change={(title) => change({ ...row, title })}
              error={row.title.trim() ? undefined : requiredText} showError={invalid} />
            <div className="sm:col-span-2"><BlockField label="Descripción" value={row.body} multiline change={(body) => change({ ...row, body })} /></div>
          </div>} apply={(rows) => stage(rows.map((row) => ({ ...row, key: nextKey.current++ })).sort((a, b) => a.day - b.day))} />
        <button type="button" id={`${id}-add`} className={buttonSecondary} disabled={add === undefined} onClick={() => {
          if (add === undefined) return;
          const key = nextKey.current++;
          stage([...days, { day: add, title: "", body: "", key }].sort((a, b) => a.day - b.day)); focus(key);
        }}><Plus className="size-3.5" aria-hidden="true" />Añadir día</button>
      </fieldset>}
    </div>
    {!editing ? itinerary.length ? <ol className="grid gap-3">{itinerary.map(({ day, title, body }) => <li key={day}
      className="flex min-w-0 gap-3 rounded-xl border border-mt-border bg-mt-canvas p-4 wrap-anywhere">
      <span className={dayBadge} aria-hidden="true">{dayNumber(day)}</span>
      <div className="min-w-0"><h4 className="text-sm font-bold text-mt-ink">Día {day} · {title}</h4>
        {body && <p className="mt-1 text-sm whitespace-pre-wrap text-mt-secondary">{body}</p>}</div>
    </li>)}</ol> : <p className="text-sm text-mt-muted">Sin días cargados.</p> :
      <div data-editor-group="itinerary" tabIndex={-1} className="grid gap-3">
        {!days.length && <p className="text-sm text-mt-muted">Sin días cargados. Añade un día o pega el itinerario.</p>}
        {days.map((row, index) => {
          const change = (field: "title" | "body", value: string) => stage(days.map((day) => day.key === row.key ? { ...day, [field]: value } : day));
          return <fieldset key={row.key} className="grid min-w-0 gap-2.5 rounded-xl border border-mt-border bg-mt-canvas p-4">
            <legend className="sr-only">Día {row.day}</legend>
            <div className="flex min-w-0 flex-wrap items-start gap-2.5 sm:flex-nowrap">
              <span className={`${dayBadge} mt-1.5`} aria-hidden="true">{dayNumber(row.day)}</span>
              <div className="min-w-0 flex-1"><BlockField id={`${id}-${row.key}`} label={`Título del día ${row.day}`} hiddenLabel value={row.title}
                readOnly={editing.blocked} placeholder="Ej. Estambul - Capadocia" className={`${blockInput} font-bold`}
                change={(title) => change("title", title)} error={row.title.trim() ? undefined : requiredText} showError={showError} /></div>
              <fieldset disabled={editing.blocked} className="flex items-center">
                {([-1, 1] as const).map((offset) => {
                  const Icon = offset < 0 ? ArrowUp : ArrowDown;
                  return <button type="button" key={offset} className={iconButton} aria-label={`${offset < 0 ? "Subir" : "Bajar"} día ${row.day}`}
                    disabled={index + offset < 0 || index + offset >= days.length} onClick={() => {
                      stage(moveDay(days, index, offset)); focus(row.key);
                    }}><Icon className="size-4" aria-hidden="true" /></button>;
                })}
                <button type="button" className={`${iconButton} hover:bg-rose-50 hover:text-rose-700`} aria-label={`Quitar día ${row.day}`} onClick={() => {
                  stage(days.filter((day) => day.key !== row.key)); focus((days[index + 1] ?? days[index - 1])?.key);
                }}><Trash2 className="size-4" aria-hidden="true" /></button>
              </fieldset>
            </div>
            <BlockField label={`Descripción del día ${row.day}`} hiddenLabel value={row.body} multiline readOnly={editing.blocked}
              placeholder="Describe las actividades del día…" change={(body) => change("body", body)} />
          </fieldset>;
        })}
        <div className="flex justify-end"><SaveButton group="itinerary" editing={editing} /></div>
      </div>}
  </div>;
}

function validDay(day: number) {
  return Number.isInteger(day) && day >= 1 && day <= 366;
}
