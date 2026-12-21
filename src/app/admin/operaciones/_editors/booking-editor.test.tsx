import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { byName, findAll, mountHooks, queryByName, textOf, type Element } from "../../../../components/programs/detail/hook-harness";
import { useToast } from "../../_ui/toast";
import { operationRow } from "../consolidado/_consolidado/test-row";
import { cancelBookingAction, cancelPassengerAction, completeSeparationAction, saveBookingAction, updateSeparationAction } from "../salidas/[id]/[[...vista]]/actions";
import { BookingEditor, type BookingView } from "./booking-editor";
import { CancelDialog, type CancelTarget } from "./cancel-dialog";

// BookingEditor and CancelDialog share the booking, its actions and its outcomes, so they share this file.
const { refresh } = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("../salidas/[id]/[[...vista]]/actions", () => ({
  saveBookingAction: vi.fn(), cancelBookingAction: vi.fn(), cancelPassengerAction: vi.fn(),
  updateSeparationAction: vi.fn(), completeSeparationAction: vi.fn(),
}));
vi.mock("../../../../lib/content/time", () => ({ todayIn: () => "2026-12-13" }));
vi.mock("../../_ui/toast", () => ({ useToast: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
vi.mock("react", { spy: true });

const DEPARTURE = "00000000-0000-4000-8000-000000000001";
const toast = vi.fn();
const onClose = vi.fn();
const onDone = vi.fn();
const row = operationRow({ departureId: DEPARTURE, programName: "Europa Clásica", date: "2027-02-10" });
const at = new Date("2026-12-01T15:00:00Z");
const stamps = { createdAt: at, updatedAt: at, createdBy: "u", updatedBy: "u", cancelReason: null, cancelledAt: null, cancelledBy: null };
const passenger = (id: string, overrides: object = {}) => ({
  id, bookingId: "b-1", name: "Ana Pérez", title: "MRS", birthDate: "1980-05-04",
  documents: [{ type: "pasaporte", number: "PA123", expiresOn: "2030-01-01", status: "ok" }],
  room: "Doble", assistCard: "emitida", document: null, observations: null, advisor: null, status: "activo", version: 3,
  ...stamps, ...overrides,
});
const booking = {
  id: "b-1", departureId: DEPARTURE, advisor: "Carla Ruiz", agency: "Viajes Sol", agencyCity: "Lima", externalId: "R-77", bookedOn: "2026-11-20",
  status: "activa", kind: "reserva", heldSeats: null, reservationStatus: "Pago confirmado", version: 2, ...stamps,
  passengers: [passenger("p-1"), passenger("p-2", { name: "Luis Pérez", status: "anulado" }), passenger("p-3", { name: "Rosa Vega", version: 5 })],
} as BookingView;
const hold: BookingView = { ...booking, kind: "separacion", heldSeats: 3, passengers: [], bookedOn: null, externalId: null };

beforeEach(() => {
  vi.mocked(useToast).mockReturnValue({ toast, dismiss: vi.fn() });
  vi.mocked(saveBookingAction).mockResolvedValue({ ok: true });
  vi.mocked(updateSeparationAction).mockResolvedValue({ ok: true });
  vi.mocked(completeSeparationAction).mockResolvedValue({ ok: true });
  vi.mocked(cancelBookingAction).mockResolvedValue({ ok: true });
  vi.mocked(cancelPassengerAction).mockResolvedValue({ ok: true });
});
afterEach(() => {
  vi.resetAllMocks();
});

const INLINE = ["Field", "PassengerBlock"];
const mount = (current?: BookingView, completing = false) =>
  mountHooks(BookingEditor, { row, booking: current, completing, advisors: ["Carla Ruiz"], onClose }, undefined, INLINE);
const named = (tree: Element, name: string) => findAll(tree, (element) => element.props.name === name);
const field = (tree: Element, name: string) => {
  const [found] = named(tree, name);
  if (!found) throw new Error(`No field ${name}`);
  return found;
};
type Harness = { tree: Element; act: (run: () => unknown) => Element; render: () => Element };
const change = (harness: Harness, name: string, value: string) =>
  harness.act(() => (field(harness.tree, name).props.onChange as (event: unknown) => void)({ target: { value } }));
const click = (harness: Harness, name: string | RegExp) => harness.act(() => (byName(harness.tree, name, "button").props.onClick as () => void)());
/** Submits the dialog's form and waits for the action's promise, like the browser does. */
const submit = async (harness: Harness) => {
  const [form] = findAll(harness.tree, (element) => element.type === "form");
  harness.act(() => (form.props.onSubmit as (event: unknown) => unknown)({ preventDefault: vi.fn() }));
  await new Promise((resolve) => setTimeout(resolve, 0));
  return harness.render();
};
const newKeys = (tree: Element) => findAll(tree, (element) => typeof element.props.name === "string" && /^name:new-/.test(element.props.name as string))
  .map((element) => (element.props.name as string).slice("name:".length));

test("«Registrar reserva» starts with the booking fields and one passenger; the last one cannot be removed", () => {
  const harness = mount();
  const { tree } = harness;
  expect(tree.props.title).toBe("Registrar reserva");
  expect(textOf(tree.props.description)).toBe("Europa Clásica · 10 feb. 2027");
  for (const name of ["advisor", "agency", "agencyCity", "externalId", "bookedOn", "reservationStatus"]) expect(named(tree, name)).toHaveLength(1);
  expect(field(tree, "bookedOn").props.value).toBe("2026-12-13");
  expect(newKeys(tree)).toHaveLength(1);
  expect(textOf(tree.props.children)).toContain("1 PAX en la reserva.");
  expect(queryByName(tree, "Quitar pasajero", "button")).toBeUndefined();
  expect(queryByName(tree, /Anular/, "button")).toBeUndefined();
  click(harness, "Agregar pasajero");
  expect(newKeys(harness.tree)).toHaveLength(2);
  expect(textOf(harness.tree.props.children)).toContain("2 PAX en la reserva.");
  click(harness, "Quitar pasajero");
  expect(newKeys(harness.tree)).toHaveLength(1);
});

test("R11 holds request only the header and available seats, without hidden booking data", async () => {
  const harness = mount();
  change(harness, "agency", "Agencia Demo");
  change(harness, "externalId", "R-1");
  click(harness, "Separación");
  for (const name of ["advisor", "agency", "agencyCity", "reservationStatus", "heldSeats"]) expect(named(harness.tree, name)).toHaveLength(1);
  for (const name of ["externalId", "bookedOn"]) expect(named(harness.tree, name)).toEqual([]);
  expect(newKeys(harness.tree)).toEqual([]);
  expect(queryByName(harness.tree, "Agregar pasajero", "button")).toBeUndefined();
  for (const invalid of ["0", "2.5", "10000"]) {
    change(harness, "heldSeats", invalid);
    await submit(harness);
    expect(saveBookingAction).not.toHaveBeenCalled();
  }
  change(harness, "heldSeats", "3");
  await submit(harness);
  expect(saveBookingAction).toHaveBeenCalledExactlyOnceWith({
    departureId: DEPARTURE, kind: "separacion", heldSeats: 3,
    agency: "Agencia Demo", advisor: null, agencyCity: null, reservationStatus: null,
  });
});

test("R11 editing a hold reuses its own seats and version", async () => {
  const harness = mount(hold);
  expect(newKeys(harness.tree)).toEqual([]);
  expect(field(harness.tree, "heldSeats").props.value).toBe("3");
  expect(named(harness.tree, "bookedOn")).toEqual([]);
  change(harness, "heldSeats", "18");
  await submit(harness);
  expect(updateSeparationAction).toHaveBeenCalledExactlyOnceWith({
    bookingId: hold.id, version: hold.version, heldSeats: 18,
  });
});

test("R11 completing a hold starts with one passenger per seat and preserves its header", async () => {
  const harness = mount(hold, true);
  const keys = newKeys(harness.tree);
  expect(keys).toHaveLength(3);
  expect(field(harness.tree, "agency").props.value).toBe(hold.agency);
  change(harness, "externalId", " R-42 ");
  keys.forEach((key, index) => change(harness, `name:${key}`, `Demo ${index}`));
  await submit(harness);
  expect(completeSeparationAction).toHaveBeenCalledExactlyOnceWith({
    bookingId: hold.id, version: hold.version, externalId: "R-42",
    passengers: keys.map((_, index) => expect.objectContaining({ name: `Demo ${index}` })),
  });
  expect(saveBookingAction).not.toHaveBeenCalled();
});

test("R10 selects one document, resets the fields on type changes and allows removal", async () => {
  const harness = mount(booking);
  const select = field(harness.tree, "document:p-1");
  expect(select.type).toBe("select");
  expect(findAll(select, (element) => element.type === "option").map((option) => textOf(option)))
    .toEqual(["Sin documento", "DNI", "Pasaporte", "Carnet de extranjería"]);
  expect(findAll(harness.tree, (element) => element.props.type === "checkbox")).toHaveLength(0);
  expect(field(harness.tree, "pasaporte:expiresOn:p-1").props.value).toBe("2030-01-01");
  change(harness, "document:p-1", "dni");
  expect(field(harness.tree, "dni:number:p-1").props.value).toBe("");
  expect(field(harness.tree, "dni:status:p-1").props.value).toBe("pendiente");
  expect(textOf(harness.tree).match(/Vencimiento/g)).toHaveLength(1);
  change(harness, "dni:number:p-1", " 00001111 ");
  change(harness, "document:p-3", "carnet_extranjeria");
  expect(named(harness.tree, "carnet_extranjeria:expiresOn:p-3")).toEqual([]);
  change(harness, "document:p-3", "pasaporte");
  expect(field(harness.tree, "pasaporte:expiresOn:p-3").props.value).toBe("");
  change(harness, "document:p-3", "");
  expect(named(harness.tree, "pasaporte:number:p-3")).toEqual([]);
  await submit(harness);
  expect(saveBookingAction).toHaveBeenCalledWith(expect.objectContaining({ passengers: [
    expect.objectContaining({ passengerId: "p-1", documents: [
      { type: "dni", number: "00001111", expiresOn: null, status: "pendiente" },
    ] }),
    expect.objectContaining({ passengerId: "p-3", documents: [] }),
  ] }));
});

test("R11 preserves legacy documents on a name edit and sends just the displayed passport on a document edit", async () => {
  const [saved] = booking.passengers;
  const dni = { type: "dni", number: "00000001", expiresOn: null, status: "ok" } as const;
  const harness = mount({ ...booking, passengers: [{ ...saved, documents: [dni, ...saved.documents] }] });
  expect(field(harness.tree, "document:p-1").props.value).toBe("pasaporte");
  expect(field(harness.tree, "pasaporte:number:p-1").props.value).toBe("PA123");
  expect(textOf(harness.tree)).toContain("También tiene registrado: DNI. Si cambias el documento, quedará solo el elegido.");
  change(harness, "name:p-1", "Viajera B");
  await submit(harness);
  const [edited] = vi.mocked(saveBookingAction).mock.calls[0];
  expect(edited).toMatchObject({ passengers: [{ name: "Viajera B" }] });
  expect(edited).not.toHaveProperty("passengers.0.documents");
  change(harness, "pasaporte:number:p-1", "PA456");
  await submit(harness);
  expect(vi.mocked(saveBookingAction).mock.calls[1][0]).toMatchObject({
    passengers: [{ documents: [{ ...saved.documents[0], number: "PA456" }] }],
  });
  const fallback = mount({ ...booking, passengers: [{ ...saved, documents: [dni, { ...dni, type: "carnet_extranjeria" }] }] });
  expect(field(fallback.tree, "document:p-1").props.value).toBe("dni");
});

test("the age follows the birth date and the advisors come from the departure", () => {
  const harness = mount();
  const [key] = newKeys(harness.tree);
  change(harness, `birthDate:${key}`, "2018-03-01");
  expect(textOf(byName(harness.tree, "Edad actual"))).toBe("8");
  expect(findAll(harness.tree, (element) => element.type === "option" && element.props.value === "Carla Ruiz")).toHaveLength(1);
});

test("D9 a new booking is saved with its passengers in one call against the departure version", async () => {
  const harness = mount();
  const [first] = newKeys(harness.tree);
  change(harness, "agency", "  Mundo Tours ");
  change(harness, "advisor", "Carla Ruiz");
  change(harness, "externalId", "");
  change(harness, `name:${first}`, " Ana Pérez ");
  change(harness, `title:${first}`, "MRS");
  change(harness, `document:${first}`, "pasaporte");
  change(harness, `pasaporte:status:${first}`, "ok");
  click(harness, "Agregar pasajero");
  const second = newKeys(harness.tree)[1];
  change(harness, `name:${second}`, "Luis Pérez");
  change(harness, `birthDate:${second}`, "2018-03-01");
  await submit(harness);
  expect(saveBookingAction).toHaveBeenCalledExactlyOnceWith({
    departureId: DEPARTURE,
    advisor: "Carla Ruiz", agency: "Mundo Tours", agencyCity: null, externalId: null, bookedOn: "2026-12-13", reservationStatus: null,
    passengers: [
      { name: "Ana Pérez", title: "MRS", birthDate: null, documents: [{ type: "pasaporte", number: null, expiresOn: null, status: "ok" }], room: null, assistCard: "pendiente" },
      { name: "Luis Pérez", title: null, birthDate: "2018-03-01", room: null, assistCard: "pendiente" },
    ],
  });
  expect(toast).toHaveBeenCalledWith("Reserva guardada.");
  expect(refresh).toHaveBeenCalledOnce();
  expect(onClose).toHaveBeenCalledOnce();
});

test("editing passengers sends their changes independently of the booking header", async () => {
  const harness = mount(booking);
  expect(harness.tree.props.title).toBe("Editar reserva");
  expect(field(harness.tree, "agency").props.value).toBe("Viajes Sol");
  expect(named(harness.tree, "name:p-2")).toEqual([]);
  expect(field(harness.tree, "name:p-3").props.value).toBe("Rosa Vega");
  change(harness, "name:p-3", "Rosa Vega Díaz");
  click(harness, "Agregar pasajero");
  const [added] = newKeys(harness.tree);
  change(harness, `name:${added}`, "Marco Díaz");
  await submit(harness);
  expect(saveBookingAction).toHaveBeenCalledExactlyOnceWith({
    departureId: DEPARTURE, bookingId: "b-1",
    passengers: [
      { passengerId: "p-3", version: 5, name: "Rosa Vega Díaz" },
      { name: "Marco Díaz", title: null, birthDate: null, room: null, assistCard: "pendiente" },
    ],
  });
});

test("R5 keeps a booking draft on conflict, marks refreshed fields and retries with its current version", async () => {
  vi.mocked(saveBookingAction).mockResolvedValueOnce({ error: "conflict", conflict: { record: "booking", id: booking.id } });
  const harness = mount(booking);
  change(harness, "agency", "Agencia del borrador");
  const tree = await submit(harness);
  expect(queryByName(tree, "Otra persona cambió esta reserva")).toBeDefined();
  expect(refresh).toHaveBeenCalledOnce();
  expect(onClose).not.toHaveBeenCalled();
  harness.render({ booking: { ...booking, version: 3, agencyCity: "Cusco" } });
  expect(field(harness.tree, "agency").props.value).toBe("Agencia del borrador");
  const [changed] = findAll(harness.tree, (element) => element.props["data-concurrent-change"] === true);
  expect(textOf(changed.props.children)).toContain("Ciudad de la agencia");
  await submit(harness);
  expect(saveBookingAction).toHaveBeenLastCalledWith({ departureId: DEPARTURE, bookingId: booking.id, bookingVersion: 3, agency: "Agencia del borrador", passengers: [] });
  expect(onClose).toHaveBeenCalledOnce();
});

test("R5 keeps the passenger and booking draft when the server rejects the available seats", async () => {
  vi.mocked(saveBookingAction).mockResolvedValueOnce({ error: "validation", message: "Solo quedan 0 cupos en esta salida" });
  const harness = mount();
  const [key] = newKeys(harness.tree);
  change(harness, "agency", "Mundo Tours");
  change(harness, `name:${key}`, "Ana Pérez");
  const tree = await submit(harness);
  expect(queryByName(tree, "Solo quedan 0 cupos en esta salida")).toBeDefined();
  expect(field(tree, "agency").props.value).toBe("Mundo Tours");
  expect(field(tree, `name:${key}`).props.value).toBe("Ana Pérez");
  expect(refresh).toHaveBeenCalledOnce();
  expect(onClose).not.toHaveBeenCalled();
});

test("client checks and server errors stay inline", async () => {
  const harness = mount();
  let tree = await submit(harness);
  expect(saveBookingAction).not.toHaveBeenCalled();
  expect(queryByName(tree, "Completa la agencia.")).toBeDefined();
  change(harness, "agency", "Mundo Tours");
  tree = await submit(harness);
  expect(queryByName(tree, "Completa el nombre de cada pasajero.")).toBeDefined();
  const [key] = newKeys(harness.tree);
  change(harness, `name:${key}`, "Ana Pérez");
  change(harness, `birthDate:${key}`, "2027-05-01");
  tree = await submit(harness);
  expect(queryByName(tree, "Revisa la fecha de nacimiento de Ana Pérez.")).toBeDefined();
  change(harness, `birthDate:${key}`, "");
  change(harness, "bookedOn", "");
  tree = await submit(harness);
  expect(queryByName(tree, "Completa la fecha de reserva.")).toBeDefined();
  expect(saveBookingAction).not.toHaveBeenCalled();
  change(harness, "bookedOn", "2026-12-13");
  vi.mocked(saveBookingAction).mockResolvedValue({ error: "validation" });
  tree = await submit(harness);
  expect(queryByName(tree, "Revisa los datos de la reserva. Para sumar pasajeros, la salida debe estar abierta y tener sillas disponibles.")).toBeDefined();
  vi.mocked(saveBookingAction).mockResolvedValue({ error: "forbidden" });
  tree = await submit(harness);
  expect(queryByName(tree, "Tu rol no permite realizar esta acción.")).toBeDefined();
  expect(onClose).not.toHaveBeenCalled();
});

test("R5 saved passengers and the booking are cancelled with a reason, never removed", () => {
  const harness = mount(booking);
  expect(findAll(harness.tree, (element) => element.type === "button" && /eliminar|quitar/i.test(textOf(element)))).toEqual([]);
  click(harness, "Anular pasajero Rosa Vega");
  let [dialog] = findAll(harness.tree, (element) => element.type === CancelDialog);
  expect(dialog.props.target).toEqual({ kind: "passenger", id: "p-3", version: 5, label: "Rosa Vega" });
  harness.act(() => (dialog.props.onClose as () => void)());
  expect(findAll(harness.tree, (element) => element.type === CancelDialog)).toEqual([]);
  click(harness, "Anular reserva");
  [dialog] = findAll(harness.tree, (element) => element.type === CancelDialog);
  expect(dialog.props.target).toEqual({ kind: "booking", id: "b-1", version: 2, label: "Viajes Sol · Ana Pérez" });
  (dialog.props.onDone as () => void)();
  expect(onClose).toHaveBeenCalledOnce();
});

const mountCancel = (kind: CancelTarget["kind"]) =>
  mountHooks(CancelDialog, { target: { kind, id: "id-1", version: 4, label: kind === "booking" ? "Viajes Sol · Ana Pérez" : "Ana Pérez" }, onClose, onDone });
const reason = (harness: Harness, value: string) => harness.act(() => {
  const [textarea] = findAll(harness.tree, (element) => element.props.name === "reason");
  (textarea.props.onChange as (event: unknown) => void)({ target: { value } });
});

test("CancelDialog R5 the reason is required: nothing is sent without it", async () => {
  const harness = mountCancel("booking");
  expect(harness.tree.props.title).toBe("Anular reserva");
  expect(harness.tree.props.alert).toBe(true);
  expect(textOf(harness.tree.props.description)).toBe("Viajes Sol · Ana Pérez");
  const [textarea] = findAll(harness.tree, (element) => element.props.name === "reason");
  expect(textarea.props.required).toBe(true);
  reason(harness, "   ");
  const tree = await submit(harness);
  expect(cancelBookingAction).not.toHaveBeenCalled();
  expect(queryByName(tree, "Indica el motivo de la anulación.")).toBeDefined();
});

test("CancelDialog cancels the booking with its version and reason, then refreshes", async () => {
  const harness = mountCancel("booking");
  reason(harness, " Cliente desiste ");
  await submit(harness);
  expect(cancelBookingAction).toHaveBeenCalledExactlyOnceWith({ bookingId: "id-1", version: 4, reason: "Cliente desiste" });
  expect(toast).toHaveBeenCalledWith("Reserva anulada.");
  expect(refresh).toHaveBeenCalledOnce();
  expect(onDone).toHaveBeenCalledOnce();
});

test("CancelDialog R11 returns held seats with a required reason", async () => {
  const harness = mountCancel("hold");
  expect(harness.tree.props.title).toBe("Devolver separación");
  expect(byName(harness.tree.props.footer, "Devolver sillas", "button")).toBeDefined();
  expect(field(harness.tree, "reason").props.required).toBe(true);
  const tree = await submit(harness);
  expect(queryByName(tree, "Indica el motivo de la devolución.")).toBeDefined();
  expect(cancelBookingAction).not.toHaveBeenCalled();
  reason(harness, "Cambio de salida");
  await submit(harness);
  expect(cancelBookingAction).toHaveBeenCalledExactlyOnceWith({ bookingId: "id-1", version: 4, reason: "Cambio de salida" });
  expect(toast).toHaveBeenCalledWith("Separación devuelta. Las sillas vuelven a estar disponibles.");
});

test("CancelDialog keeps the cancellation reason and retries with the refreshed passenger version", async () => {
  vi.mocked(cancelPassengerAction).mockResolvedValueOnce({ error: "conflict" });
  const harness = mountCancel("passenger");
  expect(harness.tree.props.title).toBe("Anular pasajero");
  expect(textOf(byName(harness.tree.props.footer, "Anular pasajero", "button"))).toBe("Anular pasajero");
  reason(harness, "Viaje cancelado");
  const tree = await submit(harness);
  expect(cancelPassengerAction).toHaveBeenCalledExactlyOnceWith({ passengerId: "id-1", version: 4, reason: "Viaje cancelado" });
  expect(queryByName(tree, "Otra persona cambió este pasajero")).toBeDefined();
  expect(refresh).toHaveBeenCalledOnce();
  expect(onDone).not.toHaveBeenCalled();
  harness.render({ target: { kind: "passenger", id: "id-1", version: 5, label: "Ana Pérez Vega" } });
  expect(field(harness.tree, "reason").props.value).toBe("Viaje cancelado");
  await submit(harness);
  expect(cancelPassengerAction).toHaveBeenLastCalledWith({ passengerId: "id-1", version: 5, reason: "Viaje cancelado" });
  expect(onDone).toHaveBeenCalledOnce();
});

test("CancelDialog forbidden stays inline and the dialog stays open", async () => {
  vi.mocked(cancelPassengerAction).mockResolvedValue({ error: "forbidden" });
  const harness = mountCancel("passenger");
  reason(harness, "Viaje cancelado");
  const tree = await submit(harness);
  expect(queryByName(tree, "Tu rol no permite realizar esta acción.")).toBeDefined();
  expect(onDone).not.toHaveBeenCalled();
});
