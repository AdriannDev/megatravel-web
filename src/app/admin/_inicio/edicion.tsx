"use client";

/**
 * InlineEdit — editable cell of the «estilo Excel» departures grid (spec 018 UX3, UX4, R3, R4, R9).
 * Used by Salidas y cupos (`/admin`) and by section 2 of the program editor.
 *
 * Props:
 * - `row` (BoardRow): the departure; its `version` is sent with every save (ADR-005).
 * - `field`: "priceDouble" | "pricePrevious" | "retirementLeadDays" | "priceCondition" | "priority"
 *   | "promotion" | "state" | "quota" | "lastSeats".
 * - `label` (string): column name; the cell is announced as «Editar {label}, {name}».
 * - `name` (string): the departure, e.g. «MTPE-10038, 13 mar 2027».
 * - `children`: the value shown in the cell.
 * - `options?` ([value, label][]): promotions for "promotion", states for "state".
 *
 * The cell is a real `<button class="mt-excel-cell">`. Text, number and select fields open inside the cell:
 * Enter or leaving the field saves, Escape cancels. "quota" opens «Cupo total» + «Motivo» (≤ 380) and saves
 * an Operations movement (`updateQuota`, R3). Choosing «Retirado» asks for a reason.
 * "lastSeats" is the «Últimos cupos» flame toggle (forced). Results go to toasts; a `conflict` refreshes the data (R4).
 * `report`, `parseCell`, `QuotaDialog`, `RetireDialog` and `MESSAGES` are shared with the batch bar and the quick add.
 */
import { Flame } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, type ReactNode } from "react";
import type { BoardRow } from "../../../lib/content/board";
import { MAX_RETIREMENT_LEAD_DAYS } from "../../../lib/content/rules";
import { AdminDialog } from "../_ui/dialog";
import { buttonDanger, buttonPrimary, buttonSecondary, field as fieldClass } from "../_ui/styles";
// The toast store is a plain module API (see _ui/toast.tsx), so it is called from handlers too.
import { useToast as toasts } from "../_ui/toast";
import { updateDeparture, updateQuota } from "../programas/actions";
import { assignPromotionAction, setDepartureStateAction } from "../salidas/actions";

export type InlineField = "priceDouble" | "pricePrevious" | "retirementLeadDays" | "priceCondition" | "priority"
  | "promotion" | "state" | "quota" | "lastSeats";

export const MESSAGES = {
  conflict: "Los datos cambiaron. Actualizamos la tabla con la versión actual",
  forbidden: "Tu rol no permite realizar esta acción",
  validation: "Revisa los datos antes de guardar",
  connection: "No pudimos confirmar el guardado. Revisa los datos actuales",
};
const RETIRE_REASONS = ["Sin stock", "Solicitud del área", "Cambio de precio", "Otro"];
const PUBLISH_REASON = "Publicación desde el Panel";
const NUMBER = /^\d+(?:[.,]\d{1,2})?$/;

/** Shows the result of a write as a toast and refreshes; returns true when it saved. A `conflict` is a warning (R4). */
export function report(result: unknown, refresh: () => void, success: string): boolean {
  const { toast } = toasts();
  if (result && typeof result === "object" && "error" in result) {
    const { error, message } = result as { error: keyof typeof MESSAGES; message?: string };
    toast(message ?? MESSAGES[error] ?? MESSAGES.validation, error === "conflict" ? "warning" : "error");
    if (error === "conflict") refresh();
    return false;
  }
  toast(success);
  refresh();
  return true;
}

/** Client check of one cell value; `value` is what the action receives. */
export function parseCell(field: InlineField, raw: string): { value: string | number | null } | { problem: string } {
  const text = raw.trim();
  if (field === "priceCondition") return text ? { value: text } : { problem: "Completa este campo" };
  if (!text) {
    if (field === "pricePrevious" || field === "priority") return { value: null };
    return { problem: "Completa este campo" };
  }
  if (field === "priceDouble" || field === "pricePrevious") {
    const amount = Number(text.replace(",", "."));
    return NUMBER.test(text) && amount <= 99_999_999.99 ? { value: amount } : { problem: "Introduce un importe en USD, por ejemplo 1595 o 1595,50" };
  }
  const [minimum, maximum] = field === "quota" ? [0, 9999] : field === "retirementLeadDays" ? [0, MAX_RETIREMENT_LEAD_DAYS] : [1, 2_147_483_647];
  const amount = Number(text);
  return /^\d+$/.test(text) && amount >= minimum && amount <= maximum
    ? { value: amount } : { problem: `Introduce un número entero entre ${minimum} y ${maximum}` };
}

const inputClass = "min-h-11 w-full min-w-28 rounded-md border border-mt-blue bg-white px-2 text-sm font-bold text-mt-ink";

export function InlineEdit({ row, field, label, name, children, options = [] }: {
  row: BoardRow; field: InlineField; label: string; name: string; children: ReactNode; options?: [string, string][];
}) {
  const router = useRouter();
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const [dialog, setDialog] = useState<"quota" | "retire" | null>(null);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  // Enter/Escape unmount the field, which can still fire its blur with the old draft: only the first ending counts.
  const open = useRef(false);
  const closed = row.opState === "cerrada" || row.opState === "anulada";
  const initial = field === "promotion" ? row.promotion?.id ?? "" : field === "state" ? row.state
    : field === "lastSeats" ? String(row.lastSeatsSource === "forced") : String(row[field] ?? "");
  const target = [{ id: row.id, version: row.version }];

  async function run(write: () => Promise<unknown>, success: string, validation?: (message: string) => void) {
    setBusy(true);
    try {
      const result = await write();
      if (validation && result && typeof result === "object" && "error" in result && result.error === "quota_below_sold"
        && "message" in result && typeof result.message === "string") {
        validation(result.message);
        return false;
      }
      return report(result, () => router.refresh(), success);
    } catch {
      toasts().toast(MESSAGES.connection, "error");
      router.refresh();
      return false;
    } finally {
      setBusy(false);
    }
  }

  function start(value: string) {
    open.current = true;
    setDraft(value);
  }

  function stop(keyboard: boolean) {
    open.current = false;
    setDraft(null);
    setProblem("");
    if (keyboard) requestAnimationFrame(() => trigger.current?.focus());
  }

  async function commit(keyboard: boolean) {
    if (draft === null || busy || !open.current) return;
    if (draft === initial) return stop(keyboard);
    if (field === "state") {
      if (draft === "retirado") {
        stop(false);
        setDialog("retire");
        return;
      }
      stop(keyboard);
      await run(() => setDepartureStateAction(row.id, row.version, draft, PUBLISH_REASON), "Salida publicada");
      return;
    }
    if (field === "promotion") {
      stop(keyboard);
      await run(() => assignPromotionAction(target, draft || null), draft ? "Promoción aplicada" : "Promoción quitada");
      return;
    }
    const parsed = parseCell(field, draft);
    if ("problem" in parsed) return setProblem(parsed.problem);
    stop(keyboard);
    await run(() => updateDeparture(row.id, row.version, { [field]: parsed.value }), "Cambios guardados");
  }

  if (field === "lastSeats") {
    const forced = row.lastSeatsSource === "forced";
    const off = row.quota === 0;
    return <>
      <button type="button" aria-pressed={forced} aria-label={`Forzar Últimos cupos, ${name}`} disabled={busy || off}
        aria-describedby={off ? `${id}-help` : undefined}
        onClick={() => run(() => updateDeparture(row.id, row.version, { lastSeats: !forced }), forced ? "Últimos cupos desactivado" : "Últimos cupos activado")}
        className={`inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-full border px-2.5 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
          row.lastSeats ? "border-orange-300 bg-mt-orange-soft text-mt-orange-ink" : "border-mt-border bg-white text-mt-muted hover:border-mt-border-strong"}`}>
        <Flame className="size-3.5" aria-hidden="true" />
        {forced ? "Activo" : row.lastSeats ? "Auto" : "Off"}
      </button>
      {off && <span id={`${id}-help`} className="sr-only">Últimos cupos requiere un cupo mayor que cero</span>}
    </>;
  }

  const editing = draft !== null;
  const control = {
    "aria-label": `${label}, ${name}`, "aria-invalid": Boolean(problem) || undefined,
    "aria-describedby": problem ? `${id}-problem` : undefined, autoFocus: true, value: draft ?? "", className: inputClass,
    onChange: (event: { currentTarget: { value: string } }) => { setDraft(event.currentTarget.value); setProblem(""); },
    onBlur: () => void commit(false),
    onKeyDown: (event: { key: string; preventDefault: () => void; nativeEvent?: { isComposing?: boolean } }) => {
      if (event.key === "Escape") { event.preventDefault(); stop(true); }
      if (event.key === "Enter" && !event.nativeEvent?.isComposing) { event.preventDefault(); void commit(true); }
    },
  };
  const choices = field === "state"
    ? options.filter(([value]) => value === row.state || (value === "publicado" ? !closed : value !== "borrador"))
    : [["", "Sin promoción"] as [string, string], ...options];

  return <>
    {editing ? <div className="p-1">
      {field === "state" || field === "promotion"
        ? <select {...control}>{choices.map(([value, text]) => <option key={value} value={value}>{text}</option>)}</select>
        : <input {...control} inputMode={field === "priceCondition" ? "text" : field.startsWith("price") ? "decimal" : "numeric"} />}
      {problem && <p id={`${id}-problem`} role="alert" className="mt-1 max-w-56 text-xs font-semibold whitespace-normal text-rose-700">{problem}</p>}
    </div> : (
      <button ref={trigger} type="button" className="mt-excel-cell" aria-label={`Editar ${label}, ${name}`} aria-busy={busy || undefined}
        onClick={() => { if (!busy) { if (field === "quota") setDialog("quota"); else start(initial); } }}>
        {children}
      </button>
    )}
    {dialog === "quota" && <QuotaDialog title="Editar cupos" description={name} row={row}
      busy={busy} close={() => setDialog(null)}
      save={async (quota, reason, showProblem) => {
        if (await run(() => updateQuota(row.id, row.version, quota, reason), "Cupo actualizado", showProblem)) setDialog(null);
      }} />}
    {dialog === "retire" && <RetireDialog title="Retirar salida" description={name} busy={busy} close={() => setDialog(null)}
      save={async (reason) => {
        const saved = await run(() => setDepartureStateAction(row.id, row.version, "retirado", reason), "Salida retirada");
        if (saved) setDialog(null);
      }} />}
  </>;
}

/** The grid shows available seats, but both editors set the total quota. */
export function QuotaDialog({ title, description, row, batch, busy, close, save }: {
  title: string; description: string; busy: boolean; close: () => void;
} & (
  | { batch?: false; row: BoardRow; save: (quota: number, reason: string, showProblem: (message: string) => void) => void }
  | { batch: true; row?: never; save: (quota: number, reason: string, lastSeats?: true) => void }
)) {
  const form = useId();
  const [quota, setQuota] = useState(row ? String(row.totalQuota) : "");
  const [reason, setReason] = useState("");
  const [lastSeats, setLastSeats] = useState(false);
  const [problem, setProblem] = useState("");
  const label = "grid gap-1.5 text-xs font-bold text-mt-secondary";
  return <AdminDialog title={title} description={description} busy={busy} onClose={close}
    footer={<>
      <button type="button" className={buttonSecondary} disabled={busy} onClick={close}>Cancelar</button>
      <button type="submit" form={form} className={buttonPrimary} disabled={busy}>{busy ? "Guardando…" : batch ? `Aplicar a ${description}` : "Guardar cupo"}</button>
    </>}>
    <form id={form} noValidate className="grid gap-4" onSubmit={(event) => {
      event.preventDefault();
      const parsed = parseCell("quota", quota);
      if ("problem" in parsed) return setProblem(parsed.problem);
      if (!reason.trim()) return setProblem("Escribe el motivo del cambio de cupo");
      if (batch) save(Number(parsed.value), reason.trim(), lastSeats && parsed.value !== 0 ? true : undefined);
      else save(Number(parsed.value), reason.trim(), setProblem);
    }}>
      <label className={label}>
        {batch ? `Nuevo cupo total (${description})` : "Cupo total"}
        <input data-initial-focus className={fieldClass} inputMode="numeric" value={quota} aria-describedby={`${form}-help`}
          onChange={(event) => { setQuota(event.currentTarget.value); setProblem(""); }} />
      </label>
      <p id={`${form}-help`} className="-mt-2 text-xs text-mt-muted">
        {row ? `Vendidos: ${row.sold} · Disponibles: ${row.quota} · Garantizadas: ${row.guaranteed}`
          : "Cada cambio queda como movimiento de Operaciones con este motivo."}
      </p>
      <label className={label}>
        Motivo
        <input className={fieldClass} maxLength={380} value={reason} required
          onChange={(event) => { setReason(event.currentTarget.value); setProblem(""); }} />
      </label>
      {batch && <label className="flex min-h-11 cursor-pointer items-center gap-2 text-xs font-medium text-mt-secondary">
        <input type="checkbox" className="size-4 accent-mt-blue" checked={lastSeats} onChange={(event) => setLastSeats(event.currentTarget.checked)} />
        Activar también etiqueta «Últimos cupos»
      </label>}
      {problem && <p role="alert" className="text-sm font-semibold text-rose-700">{problem}</p>}
    </form>
  </AdminDialog>;
}

/** Reason picker for retiring one or more departures («Otro» asks for the text). */
export function RetireDialog({ title, description, busy, close, save }: {
  title: string; description: ReactNode; busy: boolean; close: () => void; save: (reason: string) => void;
}) {
  const form = useId();
  const [choice, setChoice] = useState("");
  const [detail, setDetail] = useState("");
  const [problem, setProblem] = useState("");
  return <AdminDialog title={title} description={description} busy={busy} onClose={close}
    footer={<>
      <button type="button" className={buttonSecondary} disabled={busy} onClick={close}>Cancelar</button>
      <button type="submit" form={form} className={buttonDanger} disabled={busy}>{busy ? "Guardando…" : "Confirmar retiro"}</button>
    </>}>
    <form id={form} noValidate className="grid gap-4" onSubmit={(event) => {
      event.preventDefault();
      const reason = choice === "Otro" ? detail.trim() : choice;
      if (!reason) return setProblem(choice === "Otro" ? "Escribe el motivo del retiro" : "Elige un motivo");
      save(reason);
    }}>
      <label className="grid gap-1.5 text-xs font-bold text-mt-secondary">
        Motivo de retiro
        <select data-initial-focus className={fieldClass} value={choice} onChange={(event) => { setChoice(event.currentTarget.value); setProblem(""); }}>
          <option value="">Elige un motivo</option>
          {RETIRE_REASONS.map((reason) => <option key={reason}>{reason}</option>)}
        </select>
      </label>
      {choice === "Otro" && <label className="grid gap-1.5 text-xs font-bold text-mt-secondary">
        Describe el motivo
        <input className={fieldClass} maxLength={380} value={detail} onChange={(event) => { setDetail(event.currentTarget.value); setProblem(""); }} />
      </label>}
      {problem && <p role="alert" className="text-sm font-semibold text-rose-700">{problem}</p>}
    </form>
  </AdminDialog>;
}
