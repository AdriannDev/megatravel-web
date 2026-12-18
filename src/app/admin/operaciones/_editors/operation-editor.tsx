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

function Field({ label, className = "", children, ...props }: ComponentPropsWithoutRef<"input"> & { label: string; children?: ReactNode }) {
  return <label className={`${labelClass} ${className}`}>{label}{children ?? <input className={fieldClass} {...props} />}</label>;
}

function LeadTime({ label, name, date, days, onChange }: { label: string; name: string; date: string; days: string; onChange: (value: string) => void }) {
  const calculated = days === "" ? undefined : dateBefore(date, Number(days));
  return (
    <div className="grid min-w-0 content-start gap-1">
      <Field label={`${label} (días antes)`} type="number" name={name} min={0} step={1} inputMode="numeric" value={days}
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

export function OperationEditor({ row, deadlines, canEditState, onClose }: {
  row: OperationRow;
  deadlines: DeadlineView[];
  canEditState: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const stored = deadlines.filter((deadline) => deadline.id !== null && !deadline.closedAt);
  const [form, setForm] = useState(() => ({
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
  }));
  const [extra, setExtra] = useState<DeadlineDraft[]>(() => stored.map((deadline) => ({
    key: deadline.id ?? "", id: deadline.id, version: deadline.version, label: deadline.label, dueOn: deadline.dueOn ?? "",
  })));
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const set = (key: keyof typeof form) => (event: { target: { value: string } }) => setForm((previous) => ({ ...previous, [key]: event.target.value }));
  const setDeadline = (key: string, part: "label" | "dueOn") => (event: { target: { value: string } }) =>
    setExtra((previous) => previous.map((item) => item.key === key ? { ...item, [part]: event.target.value } : item));

  function parse(): SaveOperationInput {
    const reason = canEditState && closing(form.opState) ? form.reason.trim() : null;
    if (reason === "") throw new Error("Indica el motivo del cierre o anulación.");
    const price = form.internalPrice.trim();
    if (price && !/^\d+(?:\.\d{1,2})?$/.test(price)) throw new Error("Ingresa el precio interno en dólares con hasta dos decimales.");
    const initialQuota = wholeNumber(form.initialQuota, "El cupo inicial");
    const lastSeatsThreshold = wholeNumber(form.threshold, "El umbral");
    const airLeadDays = optionalNumber(form.airLeadDays, "El plazo aéreo");
    const ptLeadDays = optionalNumber(form.ptLeadDays, "El plazo de PT");
    const ptQty = optionalNumber(form.ptQty, "La cantidad PT");
    if ([airLeadDays, ptLeadDays].some((days) => days !== null && !dateBefore(row.date, days))) {
      throw new Error("Revisa los días de anticipación para los tiempos límite.");
    }
    if (initialQuota + row.guaranteed - row.initialQuota < row.sold) throw new Error("El cupo vigente no puede quedar por debajo de los PAX vendidos.");
    const edits = extra.flatMap((item) => {
      const label = item.label.trim();
      if (!label || !item.dueOn) throw new Error("Completa el concepto y la fecha de cada plazo adicional.");
      if (item.id === null) return [{ label, dueOn: item.dueOn }];
      const original = stored.find(({ id }) => id === item.id);
      if (original?.label === label && original.dueOn === item.dueOn) return [];
      return [{ deadlineId: item.id, version: item.version ?? 0, label, dueOn: item.dueOn }];
    });
    return {
      departureId: row.departureId, operationVersion: row.operationVersion, type: form.type, initialQuota, lastSeatsThreshold,
      internalPrice: price ? Number(price) : null, airLeadDays, ptLeadDays, pt: form.pt.trim() || null, ptQty,
      ...(canEditState ? { opState: form.opState, reason } : {}),
      deadlines: edits,
    };
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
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
    setPending(false);
    if (result && "ok" in result) {
      toast("Datos operativos guardados.");
      router.refresh();
      onClose();
    } else if (result?.error === "conflict") {
      toast("Otra persona cambió esta salida. Se cargaron los datos actuales.", "warning");
      router.refresh();
      onClose();
    } else setError(result ? errors[result.error] : errors.failure);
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
        <button type="submit" form={FORM_ID} className={buttonPrimary} disabled={pending}>{pending ? "Guardando…" : "Guardar cambios"}</button>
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
          <Field label="Regla de tarifa ($)" name="internalPrice" type="number" inputMode="decimal" min={0} step="0.01"
            placeholder="Precio interno en USD" value={form.internalPrice} onChange={set("internalPrice")} data-initial-focus />
          <Field label="Tipo">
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
          <Field label={published ? "Cupo referencial inicial" : "Cupo inicial"} name="initialQuota" type="number" min={0} max={9999}
            required value={form.initialQuota} onChange={set("initialQuota")} />
          <Field label="Umbral de últimos cupos" name="threshold" type="number" min={0} max={9999} required value={form.threshold} onChange={set("threshold")} />
          {canEditState && (
            <Field label="Estatus operativo">
              <select name="opState" className={fieldClass} value={form.opState} onChange={(event) => {
                const opState = event.target.value as OpState;
                setForm((previous) => ({ ...previous, opState, reason: closing(opState) ? previous.reason : "" }));
              }}>
                {Object.entries(OP_STATE_LABELS).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
              </select>
            </Field>
          )}
          {canEditState && closing(form.opState) && (
            <Field label="Motivo" name="reason" className="col-span-full" placeholder="Ej. Cierre por solicitud del proveedor" maxLength={200}
              required value={form.reason} onChange={set("reason")} />
          )}
          <Field label="PT" name="pt" maxLength={80} value={form.pt} onChange={set("pt")} />
          <Field label="Cantidad PT" name="ptQty" type="number" min={0} value={form.ptQty} onChange={set("ptQty")} />
          <fieldset className="col-span-full rounded-xl border border-mt-border px-3 pt-1 pb-3">
            <legend className="px-1 text-xs font-bold text-mt-muted">Tiempos límite</legend>
            <div className="grid grid-cols-2 gap-x-2.5 gap-y-2">
              <LeadTime label="T/L aéreo" name="airLeadDays" date={row.date} days={form.airLeadDays} onChange={(value) => set("airLeadDays")({ target: { value } })} />
              <LeadTime label="T/L PT" name="ptLeadDays" date={row.date} days={form.ptLeadDays} onChange={(value) => set("ptLeadDays")({ target: { value } })} />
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
                <Field label="Concepto" name={`label:${item.key}`} maxLength={80} value={item.label} onChange={setDeadline(item.key, "label")} />
                <Field label="Fecha límite" name={`dueOn:${item.key}`} type="date" value={item.dueOn} onChange={setDeadline(item.key, "dueOn")} />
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
