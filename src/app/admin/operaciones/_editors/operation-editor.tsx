"use client";

/**
 * OperationEditor — «Editar datos operativos» (spec 019 §2; prototype operaciones-next/components/editors.tsx `OperationEditor`).
 *
 * Props:
 * - `row` (OperationRow): the departure as the Operations list reads it (versions included).
 * - `deadlines` (DeadlineView[]): from `departureDetail`; only the stored, open ones are editable here.
 * - `canEditState` (boolean): `can("operations.state", role)`; without it «Estatus operativo» and «Motivo» are hidden (UX5).
 * - `onClose()`: unmounts the dialog (after a save or a conflict too).
 *
 * Saves everything in one `saveOperationAction` call (D9, all or nothing) with `operationVersion` (R4).
 */
import { useRouter } from "next/navigation";
import { ChevronDown, Plus } from "lucide-react";
import { useState, type ComponentPropsWithoutRef, type FormEvent, type ReactNode } from "react";
import { AirlineName } from "../../../../components/programs/country-airline";
import type { SaveOperationInput } from "../../../../lib/operations/composite";
import type { DeadlineView } from "../../../../lib/operations/detail";
import type { OperationRow } from "../../../../lib/operations/rows";
import { AdminDialog } from "../../_ui/dialog";
import { buttonPrimary, buttonSecondary, field as fieldClass } from "../../_ui/styles";
import { useToast } from "../../_ui/toast";
import {
  OP_STATE_LABELS, TYPE_LABELS, airlineName, dateBefore, formatDate, formatDuration, leadDays, zoneName,
} from "../consolidado/_consolidado/model";
import { saveOperationAction } from "../consolidado/actions";

type OperationType = OperationRow["type"];
type OpState = OperationRow["opState"];
type DeadlineDraft = { key: string; id: string | null; version: number | null; label: string; dueOn: string };

const FORM_ID = "operation-editor";
const labelClass = "grid min-w-0 content-start gap-1 text-xs font-bold text-mt-secondary";
const errors = {
  forbidden: "Tu rol no permite realizar esta acción.",
  validation: "Revisa los datos: el cupo, el umbral y los días deben ser números enteros válidos.",
  failure: "No pudimos confirmar el cambio. Revisa los datos actuales antes de reintentar.",
};
const defaultQuota = (type: OperationType) => type === "tarifa_publicada" ? "9" : "0";
const closing = (state: OpState) => state === "cerrada" || state === "anulada";

function Field({ label, className = "", children, changed, ...props }: ComponentPropsWithoutRef<"input"> & { label: string; children?: ReactNode; changed?: boolean }) {
  return <label className={`${labelClass} ${className}`} data-concurrent-change={changed || undefined}>{label}{changed && <span className="text-amber-800">Cambio reciente</span>}{children ?? <input className={fieldClass} {...props} />}</label>;
}

function LeadTime({ label, name, date, days, onChange, changed }: { label: string; name: string; date: string; days: string; onChange: (value: string) => void; changed?: boolean }) {
  const calculated = days === "" ? undefined : dateBefore(date, Number(days));
  return (
    <div className="grid min-w-0 content-start gap-1">
      <Field label={`${label} (días antes)`} changed={changed} type="number" name={name} min={0} step={1} inputMode="numeric" value={days}
        onChange={(event) => onChange(event.target.value)} />
      <p aria-live="polite" className="text-xs text-mt-muted">Fecha límite <strong className="text-mt-ink">{formatDate(calculated ?? null)}</strong></p>
    </div>
  );
}

function wholeNumber(value: string, label: string) {
  const amount = Number(value);
  if (value.trim() === "" || !Number.isSafeInteger(amount) || amount < 0) throw new Error(`${label} debe ser un número entero igual o mayor a 0.`);
  return amount;
}
const optionalNumber = (value: string, label: string) => value.trim() === "" ? null : wholeNumber(value, label);

const operationDraft = (row: OperationRow) => ({
  internalPrice: row.internalPrice === null ? "" : String(row.internalPrice),
  type: row.type,
  initialQuota: String(row.initialQuota),
  threshold: String(row.threshold),
  opState: row.opState,
  reason: closing(row.opState) ? (row.stateReason ?? "") : "",
  pt: row.pt ?? "",
  ptQty: row.ptQty === null ? "" : String(row.ptQty),
  airLeadDays: leadDays(row.date, row.airDeadline)?.toString() ?? "",
  ptLeadDays: leadDays(row.date, row.ptDeadline)?.toString() ?? "",
});

export function OperationEditor({ row, deadlines, canEditState, onClose, onRefresh }: {
  row: OperationRow;
  deadlines: DeadlineView[];
  canEditState: boolean;
  onClose: () => void;
  onRefresh?: () => Promise<void>;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const stored = deadlines.filter((deadline) => deadline.id !== null && !deadline.closedAt);
  const [openedRow] = useState(row);
  const [initial] = useState(() => operationDraft(row));
  const [form, setForm] = useState(initial);
  const [openedDeadlines] = useState(stored);
  const [retry, setRetry] = useState<Record<string, number>>({});
  const [extra, setExtra] = useState<DeadlineDraft[]>(() => stored.map((deadline) => ({
    key: deadline.id ?? "", id: deadline.id, version: deadline.version, label: deadline.label, dueOn: deadline.dueOn ?? "",
  })));
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const set = (key: keyof typeof form) => (event: { target: { value: string } }) => setForm((previous) => ({ ...previous, [key]: event.target.value }));
  const setDeadline = (key: string, part: "label" | "dueOn") => (event: { target: { value: string } }) =>
    setExtra((previous) => previous.map((item) => item.key === key ? { ...item, [part]: event.target.value } : item));

  const touched = (key: keyof typeof form) => form[key] !== initial[key];
  const currentForm = operationDraft(row);
  const changed = (key: keyof typeof form) => retry[row.departureId] !== undefined && currentForm[key] !== initial[key];
  const currentDeadline = (id: string) => deadlines.find((item) => item.id === id);
  const deadlineChanged = (id: string | null, key: "label" | "dueOn") => id !== null && retry[id] !== undefined &&
    currentDeadline(id)?.[key] !== openedDeadlines.find((item) => item.id === id)?.[key];
  const versionOf = (id: string, original: number) => retry[id] === undefined ? original :
    (id === row.departureId ? row.operationVersion : currentDeadline(id)?.version) ?? original;
  const blocked = Object.entries(retry).some(([id, version]) => {
    if (id === row.departureId) return row.operationVersion === version;
    const current = currentDeadline(id);
    return !current || Boolean(current.closedAt) || current.version === version;
  });

  function parse(): SaveOperationInput {
    const editsState = canEditState && (touched("opState") || touched("reason"));
    const opState = touched("opState") || retry[row.departureId] === undefined ? form.opState : row.opState;
    const reason = editsState && closing(opState) ? form.reason.trim() : null;
    if (reason === "") throw new Error("Indica el motivo del cierre o anulación.");
    const price = form.internalPrice.trim();
    if (touched("internalPrice") && price && !/^\d+(?:\.\d{1,2})?$/.test(price)) throw new Error("Ingresa el precio interno en dólares con hasta dos decimales.");
    const airLeadDays = touched("airLeadDays") ? optionalNumber(form.airLeadDays, "El plazo aéreo") : undefined;
    const ptLeadDays = touched("ptLeadDays") ? optionalNumber(form.ptLeadDays, "El plazo de PT") : undefined;
    if ([airLeadDays, ptLeadDays].some((days) => days != null && !dateBefore(row.date, days))) {
      throw new Error("Revisa los días de anticipación para los tiempos límite.");
    }
    const fields = {
      ...(touched("type") && { type: form.type }),
      ...(touched("initialQuota") && { initialQuota: wholeNumber(form.initialQuota, "El cupo inicial") }),
      ...(touched("threshold") && { lastSeatsThreshold: wholeNumber(form.threshold, "El umbral") }),
      ...(touched("internalPrice") && { internalPrice: price ? Number(price) : null }),
      ...(airLeadDays !== undefined && { airLeadDays }), ...(ptLeadDays !== undefined && { ptLeadDays }),
      ...(touched("pt") && { pt: form.pt.trim() || null }),
      ...(touched("ptQty") && { ptQty: optionalNumber(form.ptQty, "La cantidad PT") }),
      ...(editsState && { opState, reason }),
    };
    const edits = extra.flatMap<NonNullable<SaveOperationInput["deadlines"]>[number]>((item) => {
      const label = item.label.trim();
      if (!label || !item.dueOn) throw new Error("Completa el concepto y la fecha de cada plazo adicional.");
      if (item.id === null) return [{ label, dueOn: item.dueOn }];
      const original = openedDeadlines.find(({ id }) => id === item.id);
      const editsLabel = original?.label !== label;
      const editsDueOn = original?.dueOn !== item.dueOn;
      if (!editsLabel && !editsDueOn) return [];
      return [{
        deadlineId: item.id, version: versionOf(item.id, item.version ?? 0),
        ...(editsLabel && { label }), ...(editsDueOn && { dueOn: item.dueOn }),
      }];
    });
    return {
      departureId: row.departureId, ...fields,
      ...(Object.keys(fields).length > 0 && { operationVersion: versionOf(row.departureId, openedRow.operationVersion) }),
      deadlines: edits,
    };
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || blocked) return;
    let input: SaveOperationInput;
    try {
      input = parse();
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : errors.failure);
      return;
    }
    setError("");
    setPending(true);
    const result = await saveOperationAction(input).catch(() => null);
    router.refresh();
    if (result && "ok" in result) {
      toast("Datos operativos guardados.");
      onClose();
    } else if (result?.error === "conflict") {
      const target = result.conflict;
      const deadline = target?.record === "deadline";
      const id = deadline ? target.id : row.departureId;
      const version = deadline ? input.deadlines?.find(({ deadlineId }) => deadlineId === id)?.version : input.operationVersion;
      if (version !== undefined) setRetry((previous) => ({ ...previous, [id]: version }));
      setError(deadline ? "Otra persona cambió este plazo" : "Otra persona cambió esta salida");
    } else setError(result ? result.message ?? errors[result.error] : errors.failure);
    setPending(false);
    if ((!result || "error" in result) && onRefresh) await onRefresh();
  }

  const catalog: [string, ReactNode][] = [
    ["MTPE", row.mtpe], ["Zona", zoneName(row)], ["Programa", row.programName],
    ["Aerolínea", row.airline ? <AirlineName key="airline" {...row.airline} name={airlineName(row)} compact /> : airlineName(row)],
    ["Salida", formatDate(row.date)], ["Duración", formatDuration(row)],
  ];
  const published = form.type === "tarifa_publicada";

  return (
    <AdminDialog title="Editar datos operativos" description="Completa la información interna de la salida." size="lg" busy={pending} onClose={onClose}
      footer={<>
        {error && <p role="alert" className="me-auto self-center text-sm text-rose-700">{error}</p>}
        <button type="button" className={buttonSecondary} onClick={onClose} disabled={pending}>Cancelar</button>
        <button type="submit" form={FORM_ID} className={buttonPrimary} disabled={pending || blocked}>{pending ? "Guardando…" : "Guardar cambios"}</button>
      </>}>
      <form id={FORM_ID} onSubmit={submit} noValidate className="grid gap-3">
        <section aria-labelledby={`${FORM_ID}-cms`} className="rounded-xl border border-mt-border bg-mt-canvas px-3 py-2.5">
          <h3 id={`${FORM_ID}-cms`} className="text-sm font-bold text-mt-ink">Datos del Panel</h3>
          <dl className="mt-1.5 grid grid-cols-3 gap-x-2.5 gap-y-1.5">
            {catalog.map(([label, text]) => (
              <div key={label} className="min-w-0">
                <dt className="text-xs text-mt-secondary">{label}</dt>
                <dd className="font-semibold wrap-anywhere">{text}</dd>
              </div>
            ))}
          </dl>
        </section>
        <div className="grid grid-cols-3 gap-x-2.5 gap-y-2">
          <Field label="Regla de tarifa ($)" changed={changed("internalPrice")} name="internalPrice" type="number" inputMode="decimal" min={0} step="0.01"
            placeholder="Precio interno en USD" value={form.internalPrice} onChange={set("internalPrice")} data-initial-focus />
          <Field label="Tipo" changed={changed("type")}>
            <select name="type" className={fieldClass} value={form.type} onChange={(event) => {
              const next = event.target.value as OperationType;
              setForm((previous) => ({
                ...previous, type: next,
                initialQuota: previous.initialQuota === defaultQuota(previous.type) ? defaultQuota(next) : previous.initialQuota,
              }));
            }}>
              {Object.entries(TYPE_LABELS).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
            </select>
          </Field>
          <Field changed={changed("initialQuota")} label={published ? "Cupo referencial inicial" : "Cupo inicial"} name="initialQuota" type="number" min={0} max={9999}
            required value={form.initialQuota} onChange={set("initialQuota")} />
          <Field label="Umbral de últimos cupos" changed={changed("threshold")} name="threshold" type="number" min={0} max={9999} required value={form.threshold} onChange={set("threshold")} />
          {canEditState && (
            <Field label="Estatus operativo" changed={changed("opState")}>
              <select name="opState" className={fieldClass} value={form.opState} onChange={(event) => {
                const opState = event.target.value as OpState;
                setForm((previous) => ({ ...previous, opState, reason: closing(opState) ? previous.reason : "" }));
              }}>
                {Object.entries(OP_STATE_LABELS).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
              </select>
            </Field>
          )}
          {canEditState && closing(form.opState) && (
            <Field label="Motivo" changed={changed("reason")} name="reason" className="col-span-full" placeholder="Ej. Cierre por solicitud del proveedor" maxLength={200}
              required value={form.reason} onChange={set("reason")} />
          )}
          <Field label="PT" changed={changed("pt")} name="pt" maxLength={80} value={form.pt} onChange={set("pt")} />
          <Field label="Cantidad PT" changed={changed("ptQty")} name="ptQty" type="number" min={0} value={form.ptQty} onChange={set("ptQty")} />
          <fieldset className="col-span-full rounded-xl border border-mt-border px-3 pt-1 pb-3">
            <legend className="px-1 text-xs font-bold text-mt-muted">Tiempos límite</legend>
            <div className="grid grid-cols-2 gap-x-2.5 gap-y-2">
              <LeadTime changed={changed("airLeadDays")} label="T/L aéreo" name="airLeadDays" date={row.date} days={form.airLeadDays} onChange={(value) => set("airLeadDays")({ target: { value } })} />
              <LeadTime changed={changed("ptLeadDays")} label="T/L PT" name="ptLeadDays" date={row.date} days={form.ptLeadDays} onChange={(value) => set("ptLeadDays")({ target: { value } })} />
            </div>
          </fieldset>
        </div>
        <details className="group rounded-xl border border-mt-border px-3 py-1" open={extra.length > 0 || undefined}>
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-xs font-bold text-mt-secondary [&::-webkit-details-marker]:hidden">
            Plazos adicionales de devolución
            <ChevronDown className="size-4 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
          </summary>
          <div className="grid gap-2 pb-2">
            {extra.map((item) => (
              <div key={item.key} className="grid grid-cols-2 items-end gap-x-2.5 gap-y-2">
                <Field label="Concepto" changed={deadlineChanged(item.id, "label")} name={`label:${item.key}`} maxLength={80} value={item.label} onChange={setDeadline(item.key, "label")} />
                <Field label="Fecha límite" changed={deadlineChanged(item.id, "dueOn")} name={`dueOn:${item.key}`} type="date" value={item.dueOn} onChange={setDeadline(item.key, "dueOn")} />
                {item.id && currentDeadline(item.id)?.closedAt && <p className="col-span-full text-sm text-amber-800">El plazo ya se cerró.</p>}
                {item.id === null && (
                  <button type="button" className={`${buttonSecondary} justify-self-start`}
                    onClick={() => setExtra((previous) => previous.filter(({ key }) => key !== item.key))}>Quitar nuevo plazo</button>
                )}
              </div>
            ))}
            <button type="button" className={`${buttonSecondary} justify-self-start`} onClick={() => setExtra((previous) => [
              ...previous, { key: `new-${crypto.randomUUID()}`, id: null, version: null, label: "", dueOn: "" },
            ])}><Plus className="size-4" aria-hidden="true" />Agregar plazo adicional</button>
          </div>
        </details>
      </form>
    </AdminDialog>
  );
}
