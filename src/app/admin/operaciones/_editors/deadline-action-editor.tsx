"use client";

/**
 * DeadlineActionEditor — «Registrar acción» on a deadline (spec 019 §2; prototype operaciones-next/components/editors.tsx
 * `DeadlineActionEditor`).
 *
 * Props:
 * - `row` (OperationRow): the departure; `operationVersion` closes the computed T/L aéreo.
 * - `deadline` (DeadlineView): a stored one (`id` and its own `version`) or the computed T/L aéreo (`id: null`, `dueOn`).
 * - `onClose()`: unmounts the dialog (after a save or a conflict too).
 *
 * Sends 016 `closeDeadline` / `closeAirDeadline` through `closeDeadlineAction` (R4); the action text is required.
 */
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { DeadlineView } from "../../../../lib/operations/detail";
import type { OperationRow } from "../../../../lib/operations/rows";
import { AdminDialog } from "../../_ui/dialog";
import { buttonPrimary, buttonSecondary, field } from "../../_ui/styles";
import { useToast } from "../../_ui/toast";
import { formatDate } from "../consolidado/_consolidado/model";
import { closeDeadlineAction } from "../salidas/[id]/[[...vista]]/actions";

const FORM_ID = "deadline-action-editor";
const ERRORS = {
  forbidden: "Tu rol no permite realizar esta acción.",
  validation: "Revisa la acción: describe lo realizado en 550 caracteres como máximo.",
  failure: "No pudimos confirmar el cambio. Revisa los datos actuales antes de reintentar.",
} as const;

export function DeadlineActionEditor({ row, deadline, onClose }: { row: OperationRow; deadline: DeadlineView; onClose: () => void }) {
  const router = useRouter();
  const { toast } = useToast();
  const [resolution, setResolution] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const text = resolution.trim();
    if (!text) return setError("Describe la acción realizada.");
    setError("");
    setPending(true);
    const result = await closeDeadlineAction(deadline.id !== null && deadline.version !== null
      ? { deadlineId: deadline.id, version: deadline.version, resolution: text }
      : { departureId: row.departureId, version: row.operationVersion, dueOn: deadline.dueOn ?? "", resolution: text }).catch(() => null);
    setPending(false);
    if (result && "ok" in result) toast("Acción registrada.");
    else if (result?.error === "conflict") toast("Otra persona cambió este plazo. Se cargaron los datos actuales.", "warning");
    else return setError(result && result.error in ERRORS ? ERRORS[result.error as keyof typeof ERRORS] : ERRORS.failure);
    router.refresh();
    onClose();
  }

  return (
    <AdminDialog title="Registrar acción" description={`${deadline.label} · ${formatDate(deadline.dueOn)}`} busy={pending} onClose={onClose}
      footer={<>
        {error && <p role="alert" className="me-auto self-center text-sm text-rose-700">{error}</p>}
        <button type="button" className={buttonSecondary} onClick={onClose} disabled={pending}>Cancelar</button>
        <button type="submit" form={FORM_ID} className={buttonPrimary} disabled={pending}>{pending ? "Guardando…" : "Guardar acción"}</button>
      </>}>
      <form id={FORM_ID} onSubmit={submit} noValidate className="grid gap-2">
        <label className="grid gap-1 text-xs font-bold text-mt-secondary">
          Acción realizada
          <textarea name="resolution" className={field} rows={3} maxLength={550} required value={resolution} data-initial-focus
            placeholder="Ej. Se solicitó la devolución al proveedor" onChange={(event) => setResolution(event.target.value)} />
        </label>
        <p className="text-xs text-mt-muted">Usa Movimientos para registrar una ampliación o devolución de sillas confirmada.</p>
      </form>
    </AdminDialog>
  );
}
