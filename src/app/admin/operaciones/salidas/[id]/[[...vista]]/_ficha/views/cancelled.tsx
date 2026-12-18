import type { BookingView } from "../../../../../_editors/booking-editor";
import { Panel } from "../../../../../_ui/panel";
import { cell, Empty, Sheet } from "../../../../../programas/_programas/sheet";
import type { FichaViewProps } from "../frame";

const LABELS = { separacion: "Separación devuelta", reserva: "Reserva anulada", pasajero: "Pasajero anulado" };
const date = new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeZone: "America/Lima" });

type CancelledEntry = Pick<BookingView, "id" | "agency" | "advisor"> & {
  kind: keyof typeof LABELS;
  who: string;
  reason: string | null;
  at: Date | null;
};

export function cancelledEntries(bookings: BookingView[]) {
  const entries: CancelledEntry[] = [];
  for (const { id, agency, advisor, kind, status, passengers, heldSeats, cancelReason, cancelledAt } of bookings) {
    if (status === "anulada") {
      const who = kind === "separacion"
        ? `${heldSeats} ${heldSeats === 1 ? "silla" : "sillas"}`
        : passengers.map(({ name }) => name).join(", ");
      entries.push({ id, agency, advisor, kind, who, reason: cancelReason, at: cancelledAt });
    } else {
      for (const passenger of passengers) {
        if (passenger.status !== "anulado") continue;
        entries.push({
          id: passenger.id, agency, advisor: advisor ?? passenger.advisor, kind: "pasajero",
          who: passenger.name, reason: passenger.cancelReason, at: passenger.cancelledAt,
        });
      }
    }
  }
  return entries.sort((a, b) => (b.at?.getTime() ?? 0) - (a.at?.getTime() ?? 0));
}

export function CancelledView({ detail }: FichaViewProps) {
  const entries = cancelledEntries(detail.bookings ?? []);
  return (
    <Panel title="Anulados o Devueltos">
      {entries.length ? (
        <div className="wrap-anywhere [&_table]:table-fixed">
          <Sheet label="Lista de anulaciones y devoluciones" headers={["Tipo", "Agencia", "Asesor", "Pasajero o sillas", "Motivo", "Fecha"]}>
            {entries.map(({ id, kind, agency, advisor, who, reason, at }) => (
              <tr key={`${kind}:${id}`} className="mt-excel-data-row">
                <td className={`${cell} font-bold`}>{LABELS[kind]}</td>
                <td className={cell}>{agency}</td>
                <td className={cell}>{advisor ?? "—"}</td>
                <td className={cell}>{who || "—"}</td>
                <td className={`${cell} whitespace-pre-wrap`}>{reason ?? "—"}</td>
                <td className={cell}>{at ? date.format(at) : "—"}</td>
              </tr>
            ))}
          </Sheet>
        </div>
      ) : <Empty>No hay anulaciones ni devoluciones en esta salida.</Empty>}
    </Panel>
  );
}
