"use client";

/**
 * CancelDialog — cancelling bookings or passengers (019 R5) and returning holds (025 R11) require a reason.
 *
 * Props:
 * - `target`: holds use the booking's id and version (ADR-005). The label appears under the title.
 * - `onClose()`: «Cancelar», Escape or the backdrop.
 * - `onDone()`: after a cancellation or a conflict (the page has been refreshed); the caller closes its editor too.
 */
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AdminDialog } from "../../_ui/dialog";
import { buttonDanger, buttonSecondary, field } from "../../_ui/styles";
import { useToast } from "../../_ui/toast";
import { cancelBookingAction, cancelPassengerAction } from "../salidas/[id]/[[...vista]]/actions";

/** Copy shared with BookingEditor (same booking, same outcomes). */
export const CONFLICT_TOAST = "Otra persona cambió esta reserva. Se cargaron los datos actuales.";
export const BOOKING_ERRORS = {
  forbidden: "Tu rol no permite realizar esta acción.",
  validation: "Revisa los datos de la reserva. Para sumar pasajeros, la salida debe estar abierta y tener sillas disponibles.",
  conflict: CONFLICT_TOAST,
  failure: "No pudimos confirmar el cambio. Revisa los datos actuales antes de reintentar.",
} as const;

export type CancelTarget = { kind: keyof typeof COPY; id: string; version: number; label: string };

const FORM_ID = "cancel-booking";
const COPY = {
  booking: { title: "Anular reserva", done: "Reserva anulada." },
  passenger: { title: "Anular pasajero", done: "Pasajero anulado." },
  hold: { title: "Devolver separación", done: "Separación devuelta. Las sillas vuelven a estar disponibles." },
} as const;

export function CancelDialog({ target, onClose, onDone }: { target: CancelTarget; onClose: () => void; onDone: () => void }) {
  const router = useRouter();
  const { toast } = useToast();
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const copy = COPY[target.kind];
  const returning = target.kind === "hold";
  const confirm = returning ? "Devolver sillas" : copy.title;
  const progress = returning ? "Devolviendo…" : "Anulando…";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const text = reason.trim();
    if (!text) {
      setError(returning ? "Indica el motivo de la devolución." : "Indica el motivo de la anulación.");
      return;
    }
    setError("");
    setPending(true);
    const { id, version } = target;
    const result = await (target.kind === "passenger"
      ? cancelPassengerAction({ passengerId: id, version, reason: text })
      : cancelBookingAction({ bookingId: id, version, reason: text })).catch(() => null);
    setPending(false);
    if (result && "ok" in result) {
      toast(copy.done);
      router.refresh();
      onDone();
    } else if (result?.error === "conflict") {
      toast(CONFLICT_TOAST, "warning");
      router.refresh();
      onDone();
    } else setError(result ? BOOKING_ERRORS[result.error] : BOOKING_ERRORS.failure);
  }

  return (
    <AdminDialog title={copy.title} description={target.label} alert busy={pending} onClose={onClose}
      footer={<>
        {error && <p role="alert" className="me-auto self-center text-sm text-rose-700">{error}</p>}
        <button type="button" className={buttonSecondary} onClick={onClose} disabled={pending}>Cancelar</button>
        <button type="submit" form={FORM_ID} className={buttonDanger} disabled={pending}>{pending ? progress : confirm}</button>
      </>}>
      <form id={FORM_ID} onSubmit={submit} noValidate className="grid gap-2">
        <label className="grid gap-1 text-xs font-bold text-mt-secondary">
          Motivo
          <textarea name="reason" className={field} rows={3} maxLength={500} required value={reason} data-initial-focus
            placeholder="Ej. El cliente desistió del viaje" onChange={(event) => setReason(event.target.value)} />
        </label>
        <p className="text-xs text-mt-muted">Libera las sillas y queda registrada en el historial. No se elimina.</p>
      </form>
    </AdminDialog>
  );
}
