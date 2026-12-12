"use client";

import { useRouter } from "next/navigation";
import { useId, useLayoutEffect, useRef, useState, useTransition, type ReactNode } from "react";
import type { BoardRow } from "../../../lib/content/board";
import { MAX_RETIREMENT_LEAD_DAYS } from "../../../lib/content/rules";
import { updateDeparture, updateQuota } from "../programas/actions";
import { assignPromotionAction, setDepartureStateAction } from "../salidas/actions";

export const control = "min-h-11 min-w-11 max-w-full rounded-lg border border-cms-border px-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cms-focus";
export const secondary = `${control} bg-cms-surface text-cms-ink`;
export const modal = "m-auto max-h-full w-full max-w-md overflow-auto rounded-lg border border-cms-border bg-cms-surface p-4 text-cms-ink";
export const errors = {
  conflict: "Los datos cambiaron. Revisa la versión actual antes de guardar",
  forbidden: "Tu rol no permite realizar esta acción",
  validation: "Revisa los campos indicados antes de guardar",
  connection: "No pudimos confirmar el guardado. Revisa los datos actuales antes de reintentar",
};

type Field = "priceDouble" | "pricePrevious" | "quota" | "lastSeats" | "promotion" | "state" | "retirementLeadDays" | "priceCondition" | "priority";
export const reasons = ["Sin stock", "Solicitud del área", "Cambio de precio", "Otro"];

export function InlineEdit({ row, field, label, name, children, options = [] }: {
  row: BoardRow; field: Field; label: string; name: string; children: ReactNode; options?: [string, string][];
}) {
  const router = useRouter();
  const feedbackId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement | HTMLSelectElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const details = useRef<HTMLInputElement>(null);
  const restoreFocus = useRef(false);
  const submitting = useRef(false);
  const [edit, setEdit] = useState<{ value: string; version: number; state: BoardRow["state"]; reason: string; detail: string } | null>(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [uncertain, setUncertain] = useState(false);
  const [pending, startTransition] = useTransition();
  const isEditing = edit !== null;
  const quota = field === "quota";
  const lastSeats = field === "lastSeats";
  const promotion = field === "promotion";
  const state = field === "state";
  const leadDays = field === "retirementLeadDays";
  const integer = quota || leadDays || field === "priority";
  const text = field === "priceCondition";
  const retiring = state && edit?.value === "retirado" && edit.state !== "retirado";
  const required = field === "priceDouble" || quota || leadDays || text;
  const disabled = lastSeats && row.quota === 0;
  const description = error ? feedbackId : disabled ? `${feedbackId}-help` : undefined;

  useLayoutEffect(() => {
    if (retiring && dialog.current && !dialog.current.open) dialog.current.showModal();
    if (!pending && isEditing) input.current?.focus();
    if (!pending && !isEditing && restoreFocus.current) {
      trigger.current?.focus();
      restoreFocus.current = false;
    }
    const control = input.current ?? trigger.current;
    const panel = control?.closest<HTMLElement>("#salidas-panel");
    return () => {
      if (restoreFocus.current || control === document.activeElement) requestAnimationFrame(() => {
        if (document.activeElement === document.body) panel?.focus();
      });
    };
  }, [isEditing, pending, retiring]);

  function close() {
    restoreFocus.current = true;
    setEdit(null);
  }

  function validate(value: string) {
    if (retiring) {
      if (!edit?.reason) return "Completa este campo";
      return edit.reason === "Otro" && !edit.detail.trim() ? "Escribe el motivo de la retirada" : "";
    }
    if (required && !value.trim()) return "Completa este campo";
    if (lastSeats || promotion || state || text || !value) return "";
    const amount = Number(value.replace(",", "."));
    const maximum = quota ? 9999 : leadDays ? MAX_RETIREMENT_LEAD_DAYS : 2_147_483_647;
    if (integer && (!/^\d+$/.test(value) || amount > maximum || (field === "priority" && amount < 1))) {
      return `Introduce un número entero entre ${field === "priority" ? 1 : 0} y ${maximum}`;
    }
    if (!integer && (!/^\d+(?:[.,]\d{1,2})?$/.test(value) || amount > 99_999_999.99)) return errors.validation;
    return "";
  }

  function submit() {
    if (!edit || pending || submitting.current || uncertain || disabled) return;
    const { value, version } = edit;
    if (state && value === edit.state) return;
    const problem = validate(value);
    setStatus("");
    if (problem) {
      setError(problem);
      (retiring ? details.current ?? input.current : input.current)?.focus();
      return;
    }
    if (quota && !edit.detail.trim()) {
      setError("Escribe el motivo del cambio de cupo");
      details.current?.focus();
      return;
    }
    setError("");
    const amount = value ? Number(value.replace(",", ".")) : null;
    const { id } = row;
    const reason = retiring ? (edit.reason === "Otro" ? edit.detail.trim() : edit.reason) : "Publicación desde el CMS";
    submitting.current = true;
    startTransition(async () => {
      try {
        const result = quota ? await updateQuota(id, version, amount, edit.detail.trim())
          : promotion ? await assignPromotionAction([{ id, version }], value || null)
          : state ? await setDepartureStateAction(id, version, value, reason)
          : await updateDeparture(id, version, { [field]: lastSeats ? value === "true" : text ? value.trim() : amount });
        if ("error" in result) {
          setError("message" in result ? result.message : errors[result.error]);
          if (result.error !== "validation") {
            close();
            router.refresh();
          }
          return;
        }
        close();
        setStatus("Cambios guardados");
        router.refresh();
      } catch {
        setError(errors.connection);
        setUncertain(true);
        close();
      } finally {
        submitting.current = false;
      }
    });
  }

  function cancel() {
    if (pending || submitting.current) return;
    setError("");
    close();
  }

  const editingProps = {
    "aria-label": label, "aria-describedby": description, "aria-invalid": Boolean(error),
    className: `w-full ${control}`, disabled: pending || disabled, value: edit?.value ?? "",
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      if (edit) setEdit({ ...edit, value: event.currentTarget.value });
      setError("");
    },
    onBlur: () => { if (edit && !pending) setError(validate(edit.value)); },
  };

  const form = edit && (
    <form className="grid w-full min-w-0 gap-2" noValidate
      onSubmit={(event) => { event.preventDefault(); submit(); }}
      onKeyDown={(event) => {
        if (event.key === "Escape") { event.preventDefault(); cancel(); }
        if (event.key === "Enter" && event.target === input.current && !event.nativeEvent.isComposing) {
          event.preventDefault();
          submit();
        }
      }}>
      {retiring ? (
        <>
          <h2 id={`${feedbackId}-title`} className="text-xl font-semibold">Retirar salidas</h2>
          <p>{name}</p>
          <label className="grid gap-2">Motivo de retirada
            <select ref={(element) => { input.current = element; }} className={`w-full ${control}`}
              required disabled={pending} aria-describedby={description} aria-invalid={Boolean(error) && edit.reason !== "Otro"} value={edit.reason}
              onChange={(event) => { setEdit({ ...edit, reason: event.currentTarget.value }); setError(""); }}>
              <option value="" disabled>Elige un motivo</option>
              {reasons.map((reason) => <option key={reason}>{reason}</option>)}
            </select>
          </label>
          {edit.reason === "Otro" && <label className="grid gap-2">Describe el motivo
            <input ref={details} className={`w-full ${control}`} required disabled={pending}
              aria-describedby={description} aria-invalid={Boolean(error)} value={edit.detail}
              onChange={(event) => { setEdit({ ...edit, detail: event.currentTarget.value }); setError(""); }} />
          </label>}
          {error && <p id={feedbackId} role="alert" className="text-cms-danger">{error}</p>}
          {pending && <span role="status" className="sr-only">Guardando…</span>}
        </>
      ) : lastSeats || promotion || state ? (
        <select ref={(element) => { input.current = element; }} {...editingProps}>
          {lastSeats && <><option value="true">Sí</option><option value="false">No</option></>}
          {promotion && <option value="">Sin promoción</option>}
          {options.filter(([value]) => value !== "borrador" || !state || edit.state === value)
            .map(([value, label]) => <option key={value} value={value} disabled={state && edit.state === value}>{label}</option>)}
        </select>
      ) : (
        <input ref={(element) => { input.current = element; }} {...editingProps}
          {...(leadDays && { type: "number", min: 0, max: MAX_RETIREMENT_LEAD_DAYS })}
          inputMode={text ? "text" : integer ? "numeric" : "decimal"} required={required} />
      )}
      {quota && <label className="grid gap-2">Motivo del cambio de cupo
        <input ref={details} className={`w-full ${control}`} required maxLength={380} disabled={pending}
          aria-describedby={description} value={edit.detail}
          onChange={(event) => { setEdit({ ...edit, detail: event.currentTarget.value }); setError(""); }} />
      </label>}
      <button type="submit" className={`${control} ${retiring ? "bg-cms-danger text-cms-on-danger" : "bg-cms-primary text-cms-on-primary"}`}
        disabled={pending || disabled || (state && edit.value === edit.state)}>
        {retiring ? "Confirmar retirada" : state ? "Publicar" : "Guardar"}</button>
      <button type="button" className={secondary} disabled={pending} onClick={cancel}>Cancelar</button>
    </form>
  );
  return (
    <div className="grid min-w-0 justify-items-start gap-2">
      {retiring ? (
        <dialog ref={dialog} aria-labelledby={`${feedbackId}-title`}
          onCancel={(event) => { event.preventDefault(); cancel(); }}
          className={modal}>
          {form}
        </dialog>
      ) : form ?? (
        <button ref={trigger} type="button" className={`${secondary} wrap-anywhere text-left`}
          aria-label={`Editar ${label}, ${name}`} aria-describedby={description}
          disabled={disabled || pending || uncertain} onClick={() => {
            setError("");
            setStatus("");
            const current = lastSeats ? row.lastSeatsSource === "forced" : row[field];
            setEdit({ value: String(promotion ? row.promotion?.id ?? "" : current ?? ""),
              version: row.version, state: row.state, reason: "", detail: "" });
          }}>
          {children}
        </button>
      )}
      {disabled && <span id={`${feedbackId}-help`} className="text-cms-muted">Últimas plazas requiere un cupo mayor que cero</span>}
      {!retiring && error && <p id={feedbackId} role="alert" className="text-cms-danger">{error}</p>}
      {uncertain && <button type="button" className={secondary} disabled={pending} onClick={() => {
        restoreFocus.current = true;
        startTransition(() => router.refresh());
        setUncertain(false);
        setError("");
      }}>Ver datos actuales</button>}
      {!retiring && <span role="status" className="sr-only">{pending ? "Guardando…" : status}</span>}
    </div>
  );
}
