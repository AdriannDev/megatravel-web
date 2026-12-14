"use client";

/**
 * MovementEditor — «Registrar movimiento» (spec 019 §2; prototype operaciones-next/components/editors.tsx `MovementEditor`).
 *
 * Props:
 * - `row` (OperationRow): the departure; its `available` seats head the dialog and cap a return.
 * - `onClose()`: unmounts the dialog (after a save or a conflict too).
 *
 * Sends 016 `addMovement` through `addMovementAction` with `departures.version` (R4); the reason is required (R5).
 */
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { OperationRow } from "../../../../lib/operations/rows";
import { AdminDialog } from "../../_ui/dialog";
import { buttonPrimary, buttonSecondary, field } from "../../_ui/styles";
import { useToast } from "../../_ui/toast";
import { addMovementAction } from "../salidas/[id]/[[...vista]]/actions";

type Kind = "devuelto" | "no_devuelto" | "ampliacion";

const FORM_ID = "movement-editor";
const KINDS = [["devuelto", "Devuelto"], ["no_devuelto", "No devuelto"], ["ampliacion", "Ampliación"]] as const;
const labelClass = "grid min-w-0 content-start gap-1 text-xs font-bold text-mt-secondary";
const ERRORS = {
  forbidden: "Tu rol no permite realizar esta acción.",
  validation: "Revisa el movimiento: el cupo no puede quedar por debajo de los PAX vendidos.",
  failure: "No pudimos confirmar el cambio. Revisa los datos actuales antes de reintentar.",
} as const;

export function MovementEditor({ row, onClose }: { row: OperationRow; onClose: () => void }) {
  const router = useRouter();
  const { toast } = useToast();
  const [kind, setKind] = useState<Kind>("devuelto");
  const [amount, setAmount] = useState("1");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const movesSeats = kind !== "no_devuelto";

  function check() {
    const seats = Number(amount);
    if (movesSeats && (!Number.isInteger(seats) || seats < 1 || seats > 9999)) return "La cantidad debe ser un número entero entre 1 y 9999.";
    if (kind === "devuelto" && seats > row.available) return "La devolución supera las sillas disponibles.";
    if (!reason.trim()) return "Indica el motivo del movimiento.";
    return "";
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const problem = check();
    setError(problem);
    if (problem) return;
    setPending(true);
    const delta = !movesSeats ? 0 : kind === "devuelto" ? -Number(amount) : Number(amount);
    const result = await addMovementAction({ departureId: row.departureId, version: row.departureVersion, kind, delta, reason: reason.trim() })
      .catch(() => null);
    setPending(false);
    if (result && "ok" in result) toast("Movimiento registrado.");
    else if (result?.error === "conflict") toast("Otra persona cambió esta salida. Se cargaron los datos actuales.", "warning");
    else return setError(result && result.error in ERRORS ? ERRORS[result.error as keyof typeof ERRORS] : ERRORS.failure);
    router.refresh();
    onClose();
  }

  return (
    <AdminDialog title="Registrar movimiento" description={`${row.available} sillas disponibles`} busy={pending} onClose={onClose}
      footer={<>
        {error && <p role="alert" className="me-auto self-center text-sm text-rose-700">{error}</p>}
        <button type="button" className={buttonSecondary} onClick={onClose} disabled={pending}>Cancelar</button>
        <button type="submit" form={FORM_ID} className={buttonPrimary} disabled={pending}>{pending ? "Guardando…" : "Guardar"}</button>
      </>}>
      <form id={FORM_ID} onSubmit={submit} noValidate className="grid gap-3">
        <div className="grid grid-cols-2 gap-3">
          <label className={labelClass}>
            Movimiento
            <select name="kind" className={field} value={kind} data-initial-focus onChange={(event) => setKind(event.target.value as Kind)}>
              {KINDS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label className={labelClass}>
            Sillas
            <input name="amount" type="number" className={field} min={1} max={9999} step={1} inputMode="numeric" required={movesSeats}
              disabled={!movesSeats} value={movesSeats ? amount : "0"} onChange={(event) => setAmount(event.target.value)} />
          </label>
        </div>
        <label className={labelClass}>
          Motivo
          <textarea name="reason" className={field} rows={3} maxLength={380} required value={reason}
            placeholder="Indica la gestión confirmada" onChange={(event) => setReason(event.target.value)} />
        </label>
      </form>
    </AdminDialog>
  );
}
