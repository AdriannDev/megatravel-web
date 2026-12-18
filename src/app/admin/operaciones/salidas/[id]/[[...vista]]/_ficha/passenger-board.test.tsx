import { expect, test, vi } from "vitest";
import { byName, findAll, mountHooks, queryByName, textOf } from "../../../../../../../components/programs/detail/hook-harness";
import { BookingEditor, type BookingView } from "../../../../_editors/booking-editor";
import { CancelDialog } from "../../../../_editors/cancel-dialog";
import { operationRow } from "../../../../consolidado/_consolidado/test-row";
import { PassengerBoard } from "./passenger-board";

vi.mock("react", { spy: true });
vi.mock("../actions", () => ({}));

const hold: BookingView = {
  id: "hold", departureId: "dep-1", advisor: "Asesor Demo", agency: "Agencia Demo", agencyCity: "Lima",
  externalId: null, bookedOn: null, status: "activa", kind: "separacion", heldSeats: 3,
  reservationStatus: "En espera", version: 2, passengers: [], cancelReason: null, cancelledAt: null, cancelledBy: null,
  createdAt: new Date(), updatedAt: new Date(), createdBy: "u", updatedBy: "u",
};
const detail = {
  row: operationRow({ held: 3 }), bookings: [hold], movements: [], deadlines: [], notes: [], attachments: [], attachmentsUnavailable: false,
};

test.each(["Editar", "Completar con pasajeros", "Devolver"])("R11 %s targets the hold even without passengers", (action) => {
  const harness = mountHooks(PassengerBoard, { detail, canWrite: true });
  const content = textOf(harness.tree);
  for (const value of ["Agencia Demo", "Asesor Demo", "3 sillas separadas", "En espera"]) expect(content).toContain(value);
  expect(content).not.toContain("Todavía no hay reservas");
  harness.act(() => (byName(harness.tree, action, "button").props.onClick as () => void)());
  if (action === "Devolver") {
    const [dialog] = findAll(harness.tree, (element) => element.type === CancelDialog);
    expect(dialog.props.target).toMatchObject({ kind: "booking", id: hold.id, version: 2 });
  } else {
    const [editor] = findAll(harness.tree, (element) => element.type === BookingEditor);
    expect(editor.props.booking).toEqual(hold);
    expect(Boolean(editor.props.completing)).toBe(action === "Completar con pasajeros");
  }
});

test("R11 returned holds keep the reason and have no actions", () => {
  const returned = { ...hold, status: "anulada" as const, cancelReason: "Cambio de salida" };
  const { tree } = mountHooks(PassengerBoard, { detail: { ...detail, bookings: [returned] }, canWrite: true });
  expect(textOf(tree)).toContain("Cambio de salida");
  for (const label of ["Editar", "Completar con pasajeros", "Devolver"]) expect(queryByName(tree, label, "button")).toBeUndefined();
});
