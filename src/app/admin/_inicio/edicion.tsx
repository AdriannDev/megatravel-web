"use client";

import { useRouter } from "next/navigation";
import { useId, useLayoutEffect, useRef, useState, useTransition, type ReactNode } from "react";
import type { BoardRow } from "../../../lib/content/board";
import { reviewQuota, updateDeparture, updateQuota } from "../programas/actions";

const control = "min-h-11 min-w-11 max-w-full rounded-lg border border-cms-border bg-cms-surface px-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cms-focus";
const errors = {
  conflict: "Los datos cambiaron. Revisa la versión actual antes de guardar",
  forbidden: "Tu rol no permite realizar esta acción",
  validation: "Revisa los campos indicados antes de guardar",
  connection: "No pudimos confirmar el guardado. Revisa los datos actuales antes de reintentar",
};

type Field = "priceDouble" | "pricePrevious" | "quota" | "lastSeats";

export function InlineEdit({ row, field, label, name, children }: {
  row: BoardRow; field: Field; label: string; name: string; children: ReactNode;
}) {
  const router = useRouter();
  const feedbackId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement | HTMLSelectElement>(null);
  const restoreFocus = useRef(false);
  const submitting = useRef(false);
  const [edit, setEdit] = useState<{ value: string; version: number } | null>(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [uncertain, setUncertain] = useState(false);
  const [pending, startTransition] = useTransition();
  const isEditing = edit !== null;
  const quota = field === "quota";
  const lastSeats = field === "lastSeats";
  const required = field === "priceDouble";
  const disabled = lastSeats && row.quota === 0;
  const description = error ? feedbackId : disabled ? `${feedbackId}-help` : undefined;

  useLayoutEffect(() => {
    if (pending) return;
    if (isEditing) input.current?.focus();
    else if (restoreFocus.current) {
      trigger.current?.focus();
      restoreFocus.current = false;
    }
  }, [isEditing, pending]);

  function close() {
    restoreFocus.current = true;
    setEdit(null);
  }

  function validate(value: string) {
    if (required && !value) return "Completa este campo";
    if (lastSeats || !value) return "";
    const amount = Number(value.replace(",", "."));
    if (quota && (!/^\d+$/.test(value) || amount > 2_147_483_647)) {
      return "Introduce un número entero igual o mayor que cero";
    }
    if (!quota && (!/^\d+(?:[.,]\d{1,2})?$/.test(value) || amount > 99_999_999.99)) return errors.validation;
    return "";
  }

  function submit(review = false) {
    if (pending || submitting.current || uncertain) return;
    if (!review && (!edit || disabled)) return;
    const value = edit?.value ?? "";
    const problem = review ? "" : validate(value);
    setError(problem);
    setStatus("");
    if (problem) {
      input.current?.focus();
      return;
    }
    const amount = value ? Number(value.replace(",", ".")) : null;
    const { id } = row;
    const version = edit?.version ?? row.version;
    submitting.current = true;
    startTransition(async () => {
      try {
        const result = review ? await reviewQuota(id, version)
          : quota ? await updateQuota(id, version, amount)
          : await updateDeparture(id, version, { [field]: lastSeats ? value === "true" : amount });
        if ("error" in result) {
          setError(errors[result.error]);
          if (result.error !== "validation") {
            close();
            router.refresh();
          }
          return;
        }
        close();
        setStatus(review ? "Cupo confirmado" : "Cambios guardados");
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

  const editingProps = {
    "aria-label": label, "aria-describedby": description, "aria-invalid": Boolean(error),
    className: `w-full ${control}`, disabled: pending || disabled, value: edit?.value ?? "",
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      if (edit) setEdit({ ...edit, value: event.currentTarget.value });
      setError("");
    },
    onBlur: () => { if (edit && !pending) setError(validate(edit.value)); },
  };

  return (
    <div className="grid min-w-0 justify-items-start gap-2">
      {edit ? (
        <form className="grid w-full min-w-0 gap-2" noValidate
          onSubmit={(event) => { event.preventDefault(); submit(); }}
          onKeyDown={(event) => {
            if (event.key === "Escape" && !pending) { event.preventDefault(); setError(""); close(); }
            if (event.key === "Enter" && event.target === input.current && !event.nativeEvent.isComposing) {
              event.preventDefault();
              submit();
            }
          }}>
          {lastSeats ? (
            <select ref={(element) => { input.current = element; }} {...editingProps}>
              <option value="true">Sí</option><option value="false">No</option>
            </select>
          ) : (
            <input ref={(element) => { input.current = element; }} {...editingProps}
              inputMode={quota ? "numeric" : "decimal"} required={required} />
          )}
          <button type="submit" className={control} disabled={pending || disabled}>Guardar</button>
          <button type="button" className={control} disabled={pending}
            onClick={() => { setError(""); close(); }}>Cancelar</button>
        </form>
      ) : (
        <button ref={trigger} type="button" className={`${control} wrap-anywhere text-left`}
          aria-label={`Editar ${label}, ${name}`} aria-describedby={description}
          disabled={disabled || pending || uncertain} onClick={() => {
            setError("");
            setStatus("");
            setEdit({ value: String(row[field] ?? ""), version: row.version });
          }}>
          {children}
        </button>
      )}
      {disabled && <span id={`${feedbackId}-help`} className="text-cms-muted">Últimas plazas requiere un cupo mayor que cero</span>}
      {quota && row.quotaReview === "por_revisar" && (
        <>
          <span className="text-cms-warning">Por revisar</span>
          <button type="button" className={control} aria-label={`Revisar cupo, ${name}`}
            disabled={isEditing || pending || uncertain} onClick={() => submit(true)}>Revisar</button>
        </>
      )}
      {error && <p id={feedbackId} role="alert" className="text-cms-danger">{error}</p>}
      {uncertain && <button type="button" className={control} disabled={pending} onClick={() => {
        restoreFocus.current = true;
        startTransition(() => router.refresh());
        setUncertain(false);
        setError("");
      }}>Ver datos actuales</button>}
      <span role="status" className="sr-only">{pending ? "Guardando…" : status}</span>
    </div>
  );
}
