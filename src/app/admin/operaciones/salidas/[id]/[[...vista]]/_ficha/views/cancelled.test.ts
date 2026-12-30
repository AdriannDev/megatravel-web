import { expect, test } from "vitest";
import type { BookingView } from "../../../../../_editors/booking-editor";
import { cancelledEntries } from "./cancelled";

test("R13 lists cancellations newest first, grouping every passenger of a cancelled booking exactly once", () => {
  const early = new Date("2026-01-01T12:00:00Z");
  const late = new Date("2026-01-02T12:00:00Z");
  const agency = "Agencia Demo";
  const advisor = "Asesor Demo";
  const active = { status: "activo", name: "Pasajero A" };
  const cancelled = { id: "p", name: "Pasajero B", status: "anulado", cancelReason: "Cambio", cancelledAt: late };
  const common = { agency, advisor, status: "anulada" };
  const bookings = [
    { ...common, kind: "separacion", id: "s", heldSeats: 3, cancelReason: null, cancelledAt: null, passengers: [] },
    { ...common, kind: "reserva", id: "r", cancelReason: "Grupo", cancelledAt: early, passengers: [active, cancelled] },
    { ...common, kind: "reserva", id: "a", status: "activa", passengers: [active, cancelled] },
    { ...common, kind: "separacion", id: "h", status: "activa", heldSeats: 1, passengers: [] },
  ] as BookingView[];
  expect(cancelledEntries(bookings)).toEqual([
    { kind: "pasajero", id: "p", agency, advisor, who: "Pasajero B", reason: "Cambio", at: late },
    { kind: "reserva", id: "r", agency, advisor, who: "Pasajero A, Pasajero B", reason: "Grupo", at: early },
    { kind: "separacion", id: "s", agency, advisor, who: "3 sillas", reason: null, at: null },
  ]);
});
