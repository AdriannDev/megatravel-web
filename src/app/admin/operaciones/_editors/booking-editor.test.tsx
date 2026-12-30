import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { byName, findAll, mountHooks, queryByName, textOf, type Element } from "../../../../components/programs/detail/hook-harness";
import { useToast } from "../../_ui/toast";
import { operationRow } from "../consolidado/_consolidado/test-row";
import { cancelBookingAction, cancelPassengerAction, completeSeparationAction, createBookingListItemAction, searchBookingListAction, saveBookingAction, updateSeparationAction } from "../salidas/[id]/[[...vista]]/actions";
import { BookingEditor, type BookingView } from "./booking-editor";
import { CancelDialog, type CancelTarget } from "./cancel-dialog";

// BookingEditor and CancelDialog share the booking, its actions and its outcomes, so they share this file.
const { refresh } = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("../salidas/[id]/[[...vista]]/actions", () => ({
  searchBookingListAction: vi.fn(), createBookingListItemAction: vi.fn(),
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
  documents: [{ type: "pasaporte", number: "PA1234", expiresOn: "2030-01-01", status: "ok" }],
  room: "Doble", assistCard: "emitida", document: null, observations: null, advisor: null, status: "activo", version: 3,
  ...stamps, ...overrides,
});
const booking = {
  id: "b-1", departureId: DEPARTURE, advisor: "ANA RUIZ", advisorId: "r-1", agency: "VIAJES SOL", agencyId: "a-1", agencyCity: "Lima", externalId: "77", bookedOn: "2026-11-20",
  status: "activa", kind: "reserva", heldSeats: null, reservationStatus: "Pago confirmado", version: 2, ...stamps,
  passengers: [passenger("p-1"), passenger("p-2", { name: "Luis Pérez", status: "anulado" }), passenger("p-3", { name: "Rosa Vega", version: 5 })],
} as BookingView;
const hold: BookingView = { ...booking, kind: "separacion", heldSeats: 3, passengers: [], bookedOn: null, externalId: null };

beforeEach(() => {
  vi.mocked(searchBookingListAction).mockResolvedValue({ items: [], exact: null, candidateName: "" });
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

const INLINE = ["Field", "PassengerBlock", "BookingPicker"];
const mount = (current?: BookingView, completing = false) =>
  mountHooks(BookingEditor, { row, booking: current, completing, onClose }, undefined, INLINE);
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

const agency = { id: "a-2", name: "AGENCIA SUR" };
const advisor = { id: "r-2", name: "CARLA RUIZ" };
const tick = async (harness: Harness) => {
  await new Promise((resolve) => setTimeout(resolve, 0));
  return harness.render();
};
const options = (tree: Element) => findAll(tree, (item) => item.props.role === "option");
function press(harness: Harness, name: string, key: string) {
  const preventDefault = vi.fn();
  harness.act(() => (field(harness.tree, name).props.onKeyDown as (event: unknown) => void)({ key, preventDefault }));
  expect(preventDefault).toHaveBeenCalled();
}
async function choose(harness: Harness, kind: "agency" | "advisor", query = kind === "agency" ? "agencia sur" : "carla ruiz") {
  const item = kind === "agency" ? agency : advisor;
  vi.mocked(searchBookingListAction).mockResolvedValueOnce({ items: [item], exact: item, candidateName: "AGENCIA SÚR" });
  change(harness, kind, query);
  const tree = await tick(harness);
  expect(searchBookingListAction).toHaveBeenLastCalledWith(kind, query);
  expect(options(tree).map((entry) => textOf(entry))).toEqual([item.name]);
  press(harness, kind, "ArrowDown");
  expect(field(harness.tree, kind).props["aria-activedescendant"]).toBe(options(tree)[0].props.id);
  press(harness, kind, "Enter");
  expect(field(harness.tree, kind).props.value).toBe(item.name);
  expect(options(harness.tree)).toHaveLength(0);
}
const dni = { type: "dni", number: "00001111", status: "pendiente", expiresOn: null };
function fillDni(harness: Harness, key: string) {
  change(harness, `document:${key}`, "dni");
  change(harness, `dni:number:${key}`, dni.number);
}
function expectError(tree: Element, name: string, message: string) {
  const { props } = field(tree, name);
  expect(props["aria-invalid"]).toBe(true);
  expect(props["aria-describedby"]).toBeTruthy();
  const [error] = findAll(tree, (element) => element.props.id === props["aria-describedby"]);
  expect(textOf(error)).toContain(message);
}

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
  await choose(harness, "agency");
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
    agencyId: agency.id, advisorId: null, agencyCity: null, reservationStatus: null,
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
  keys.forEach((key) => {
    change(harness, `name:${key}`, "Ana Pérez");
    fillDni(harness, key);
  });
  await submit(harness);
  expect(completeSeparationAction).toHaveBeenCalledExactlyOnceWith({
    bookingId: hold.id, version: hold.version, externalId: "42",
    passengers: keys.map(() => expect.objectContaining({ name: "Ana Pérez", documents: [dni] })),
  });
  expect(saveBookingAction).not.toHaveBeenCalled();
});

test("R10 selects one document, resets the fields on type changes and requires a replacement", async () => {
  const harness = mount(booking);
  const select = field(harness.tree, "document:p-1");
  expect(select.type).toBe("select");
  expect(findAll(select, (element) => element.type === "option").map((option) => textOf(option)))
    .toEqual(["Seleccionar", "DNI", "Pasaporte", "Carnet de extranjería"]);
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
  expect(saveBookingAction).not.toHaveBeenCalled();
  expectError(harness.tree, "document:p-3", "Selecciona el tipo de documento.");
  fillDni(harness, "p-3");
  await submit(harness);
  expect(saveBookingAction).toHaveBeenCalledWith(expect.objectContaining({ passengers: [
    expect.objectContaining({ passengerId: "p-1", documents: [
      { type: "dni", number: "00001111", expiresOn: null, status: "pendiente" },
    ] }),
    expect.objectContaining({ passengerId: "p-3", documents: [dni] }),
  ] }));
});

test("R11 preserves legacy documents on a name edit and sends just the displayed passport on a document edit", async () => {
  const [saved] = booking.passengers;
  const dni = { type: "dni", number: "00000001", expiresOn: null, status: "ok" } as const;
  const harness = mount({ ...booking, passengers: [{ ...saved, documents: [dni, ...saved.documents] }] });
  expect(field(harness.tree, "document:p-1").props.value).toBe("pasaporte");
  expect(field(harness.tree, "pasaporte:number:p-1").props.value).toBe("PA1234");
  expect(textOf(harness.tree)).toContain("También tiene registrado: DNI. Si cambias el documento, quedará solo el elegido.");
  change(harness, "name:p-1", "Viajera B");
  await submit(harness);
  const [edited] = vi.mocked(saveBookingAction).mock.calls[0];
  expect(edited).toMatchObject({ passengers: [{ name: "Viajera B" }] });
  expect(edited).not.toHaveProperty("passengers.0.documents");
  change(harness, "pasaporte:number:p-1", "PA4567");
  await submit(harness);
  expect(vi.mocked(saveBookingAction).mock.calls[1][0]).toMatchObject({
    passengers: [{ documents: [{ ...saved.documents[0], number: "PA4567" }] }],
  });
  const fallback = mount({ ...booking, passengers: [{ ...saved, documents: [dni, { ...dni, type: "carnet_extranjeria" }] }] });
  expect(field(fallback.tree, "document:p-1").props.value).toBe("dni");
});

test("the age follows the birth date and both lists are searchable", () => {
  const harness = mount();
  const [key] = newKeys(harness.tree);
  change(harness, `birthDate:${key}`, "2018-03-01");
  expect(textOf(byName(harness.tree, "Edad actual"))).toBe("8");
  for (const name of ["agency", "advisor"]) expect(field(harness.tree, name).props.role).toBe("combobox");
});

test("D9 a new booking is saved with its passengers in one call against the departure version", async () => {
  const harness = mount();
  const [first] = newKeys(harness.tree);
  await choose(harness, "agency");
  await choose(harness, "advisor");
  change(harness, "externalId", "0");
  change(harness, `name:${first}`, " Ana Pérez ");
  change(harness, `title:${first}`, "MRS");
  change(harness, `document:${first}`, "pasaporte");
  change(harness, `pasaporte:status:${first}`, "ok");
  change(harness, `pasaporte:number:${first}`, "ab 1234");
  click(harness, "Agregar pasajero");
  const second = newKeys(harness.tree)[1];
  fillDni(harness, second);
  change(harness, `name:${second}`, "Luis Pérez");
  change(harness, `birthDate:${second}`, "2018-03-01");
  await submit(harness);
  expect(saveBookingAction).toHaveBeenCalledExactlyOnceWith({
    departureId: DEPARTURE,
    advisorId: advisor.id, agencyId: agency.id, agencyCity: null, externalId: "0", bookedOn: "2026-12-13", reservationStatus: null,
    passengers: [
      { name: "Ana Pérez", title: "MRS", birthDate: null, documents: [{ type: "pasaporte", number: "AB1234", expiresOn: null, status: "ok" }], room: null, assistCard: "pendiente" },
      { name: "Luis Pérez", title: null, birthDate: "2018-03-01", documents: [dni], room: null, assistCard: "pendiente" },
    ],
  });
  expect(toast).toHaveBeenCalledWith("Reserva guardada.");
  expect(refresh).toHaveBeenCalledOnce();
  expect(onClose).toHaveBeenCalledOnce();
});

test("editing passengers sends their changes independently of the booking header", async () => {
  const harness = mount(booking);
  expect(harness.tree.props.title).toBe("Editar reserva");
  expect(field(harness.tree, "agency").props.value).toBe("VIAJES SOL");
  expect(named(harness.tree, "name:p-2")).toEqual([]);
  expect(field(harness.tree, "name:p-3").props.value).toBe("Rosa Vega");
  change(harness, "name:p-3", "Rosa Vega Díaz");
  click(harness, "Agregar pasajero");
  const [added] = newKeys(harness.tree);
  fillDni(harness, added);
  change(harness, `name:${added}`, "Marco Díaz");
  await submit(harness);
  expect(saveBookingAction).toHaveBeenCalledExactlyOnceWith({
    departureId: DEPARTURE, bookingId: "b-1",
    passengers: [
      { passengerId: "p-3", version: 5, name: "Rosa Vega Díaz" },
      { name: "Marco Díaz", documents: [dni], title: null, birthDate: null, room: null, assistCard: "pendiente" },
    ],
  });
});

test("R5 keeps a booking draft on conflict, marks refreshed fields and retries with its current version", async () => {
  vi.mocked(saveBookingAction).mockResolvedValueOnce({ error: "conflict", conflict: { record: "booking", id: booking.id } });
  const harness = mount(booking);
  await choose(harness, "agency");
  const tree = await submit(harness);
  expect(queryByName(tree, "Otra persona cambió esta reserva")).toBeDefined();
  expect(refresh).toHaveBeenCalledOnce();
  expect(onClose).not.toHaveBeenCalled();
  harness.render({ booking: { ...booking, version: 3, agencyCity: "Cusco" } });
  expect(field(harness.tree, "agency").props.value).toBe(agency.name);
  const [changed] = findAll(harness.tree, (element) => element.props["data-concurrent-change"] === true);
  expect(textOf(changed.props.children)).toContain("Ciudad de la agencia");
  await submit(harness);
  expect(saveBookingAction).toHaveBeenLastCalledWith({ departureId: DEPARTURE, bookingId: booking.id, bookingVersion: 3, agencyId: agency.id, passengers: [] });
  expect(onClose).toHaveBeenCalledOnce();
});

test("R5 keeps the passenger and booking draft when the server rejects the available seats", async () => {
  vi.mocked(saveBookingAction).mockResolvedValueOnce({ error: "validation", message: "No quedan cupos en esta salida" });
  const harness = mount();
  const [key] = newKeys(harness.tree);
  await choose(harness, "agency");
  await choose(harness, "advisor");
  change(harness, "externalId", "12");
  fillDni(harness, key);
  change(harness, `name:${key}`, "Ana Pérez");
  const tree = await submit(harness);
  expect(queryByName(tree, "No quedan cupos en esta salida")).toBeDefined();
  expect(field(tree, "agency").props.value).toBe(agency.name);
  expect(field(tree, `name:${key}`).props.value).toBe("Ana Pérez");
  expect(refresh).toHaveBeenCalledOnce();
  expect(onClose).not.toHaveBeenCalled();
});

test("client checks and server errors stay inline", async () => {
  const harness = mount();
  let tree = await submit(harness);
  expect(saveBookingAction).not.toHaveBeenCalled();
  expectError(tree, "agency", "Selecciona una agencia.");
  expectError(tree, "advisor", "Selecciona un asesor.");
  expectError(tree, "externalId", "Ingresa el N.º ID.");
  await choose(harness, "agency");
  await choose(harness, "advisor");
  change(harness, "externalId", "12");
  tree = await submit(harness);
  const [key] = newKeys(harness.tree);
  expectError(tree, `name:${key}`, "Ingresa el nombre y apellido.");
  fillDni(harness, key);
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

test("R3 focuses the first invalid control and clears its feedback after correction", async () => {
  const harness = mount(booking);
  const focus = vi.fn();
  const [form] = findAll(harness.tree, (entry) => entry.type === "form");
  const ref = form.props.ref as { current: unknown };
  ref.current = { querySelector: (selector: string) => {
    expect(selector).toBe('[aria-invalid="true"]');
    const [first] = findAll(harness.tree, (entry) => entry.props["aria-invalid"] === true);
    return { focus: () => focus(first.props.name) };
  } };
  change(harness, "externalId", "");
  change(harness, "name:p-1", "");
  await submit(harness);
  expect(focus).toHaveBeenCalledExactlyOnceWith("externalId");
  change(harness, "externalId", "42");
  expect(field(harness.tree, "externalId").props["aria-invalid"]).toBeUndefined();
  expectError(harness.tree, "name:p-1", "Ingresa el nombre");
  expect(focus).toHaveBeenCalledOnce();
});

test("R5 keeps the query when creating an agency fails", async () => {
  const harness = mount(booking);
  vi.mocked(searchBookingListAction).mockResolvedValue({ items: [], exact: null, candidateName: "NORTE" });
  vi.mocked(createBookingListItemAction).mockResolvedValue({ error: "validation" });
  change(harness, "agency", "Norte");
  const [create] = options(await tick(harness));
  harness.act(() => (create.props.onClick as () => void)());
  expectError(await tick(harness), "agency", "No se pudo crear. Revisa el nombre e inténtalo de nuevo.");
  expect(field(harness.tree, "agency").props.value).toBe("Norte");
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
  expect(dialog.props.target).toEqual({ kind: "booking", id: "b-1", version: 2, label: "VIAJES SOL · Ana Pérez" });
  (dialog.props.onDone as () => void)();
  expect(onClose).toHaveBeenCalledOnce();
});

const mountCancel = (kind: CancelTarget["kind"]) =>
  mountHooks(CancelDialog, { target: { kind, id: "id-1", version: 4, label: kind === "booking" ? "VIAJES SOL · Ana Pérez" : "Ana Pérez" }, onClose, onDone });
const reason = (harness: Harness, value: string) => harness.act(() => {
  const [textarea] = findAll(harness.tree, (element) => element.props.name === "reason");
  (textarea.props.onChange as (event: unknown) => void)({ target: { value } });
});

test("CancelDialog R5 the reason is required: nothing is sent without it", async () => {
  const harness = mountCancel("booking");
  expect(harness.tree.props.title).toBe("Anular reserva");
  expect(harness.tree.props.alert).toBe(true);
  expect(textOf(harness.tree.props.description)).toBe("VIAJES SOL · Ana Pérez");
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
test.each(["agencia sur", " agencia súr ", "AGENCIA  SUR"])("R6 selects the exact identity for %s", async (query) => {
  const harness = mount(booking);
  await choose(harness, "agency", query);
  await submit(harness);
  expect(createBookingListItemAction).not.toHaveBeenCalled();
  expect(saveBookingAction).toHaveBeenCalledWith(expect.objectContaining({ agencyId: agency.id }));
});

test.each([
  ["agency", "Crear agencia nueva", "SOL Y MAR", agency],
  ["advisor", "Crear asesor nuevo", "CARLA RUIZ", advisor],
] as const)("R5/R7 creates %s only from the last option and uses the returned identity", async (kind, label, candidateName, item) => {
  const harness = mount(booking);
  vi.mocked(searchBookingListAction).mockResolvedValue({ items: [item], exact: null, candidateName });
  vi.mocked(createBookingListItemAction).mockResolvedValue({ item: { id: "new", name: "NUEVO" } });
  change(harness, kind, "nuevo");
  const tree = await tick(harness);
  expect(options(tree).map((entry) => textOf(entry))).toEqual([item.name, `${label}: ${candidateName}`]);
  expect(createBookingListItemAction).not.toHaveBeenCalled();
  press(harness, kind, "ArrowUp");
  press(harness, kind, "Enter");
  await tick(harness);
  expect(createBookingListItemAction).toHaveBeenCalledExactlyOnceWith(kind, candidateName);
  expect(field(harness.tree, kind).props.value).toBe("NUEVO");
  await submit(harness);
  expect(saveBookingAction).toHaveBeenCalledWith(expect.objectContaining({ [`${kind}Id`]: "new" }));
});

test("R5 ignores stale results, Escape dismisses the list and unselected text cannot save", async () => {
  const harness = mount(booking);
  const delayed = Promise.withResolvers<Awaited<ReturnType<typeof searchBookingListAction>>>();
  vi.mocked(searchBookingListAction).mockReturnValueOnce(delayed.promise)
    .mockResolvedValueOnce({ items: [agency], exact: agency, candidateName: agency.name });
  change(harness, "agency", "a");
  change(harness, "agency", "agencia sur");
  await tick(harness);
  delayed.resolve({ items: [], exact: null, candidateName: "A" });
  expect(options(await tick(harness)).map((entry) => textOf(entry))).toEqual([agency.name]);
  press(harness, "agency", "Escape");
  expect(options(harness.tree)).toHaveLength(0);
  expectError(await submit(harness), "agency", "Selecciona una agencia.");
  expect(saveBookingAction).not.toHaveBeenCalled();
});

test.each([false, true])("R1 corrects a legacy booking, completing=%s", async (completing) => {
  const source = completing ? { ...hold, heldSeats: 1 } : { ...booking, passengers: [{ ...booking.passengers[0], documents: [] }] };
  const harness = mount({ ...source, advisorId: null, advisor: null, agencyCity: "Lima2", externalId: null }, completing);
  const key = completing ? newKeys(harness.tree)[0] : "p-1";
  const tree = await submit(harness);
  expectError(tree, "advisor", "Selecciona un asesor.");
  expectError(tree, "agencyCity", "Usa letras");
  expectError(tree, `document:${key}`, "Selecciona el tipo");
  expect(onClose).not.toHaveBeenCalled();
  await choose(harness, "advisor");
  change(harness, "agencyCity", "Cañete");
  change(harness, "externalId", "123");
  change(harness, `name:${key}`, "José O’Neill");
  fillDni(harness, key);
  await submit(harness);
  expect(completing ? completeSeparationAction : saveBookingAction).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
    advisorId: advisor.id, agencyCity: "Cañete", externalId: "123", passengers: [expect.objectContaining({ documents: [dni] })],
  }));
});

test.each([
  ["dni", "1234567", "12345678", "9", "8 dígitos"],
  ["carnet_extranjeria", "AB123456", "AB1234567", "8901", "9 a 12"],
  ["pasaporte", "AB123", "AB1234", "5678901", "6 a 12"],
])("R2/R3 validates and limits %s", async (type, short, min, extra, message) => {
  const harness = mount(booking);
  const name = `${type}:number:p-1`;
  change(harness, "document:p-1", type);
  expectError(await submit(harness), name, "Ingresa el número");
  change(harness, name, short);
  expectError(await submit(harness), name, message);
  expect(saveBookingAction).not.toHaveBeenCalled();
  expect(field(harness.tree, name).props.value).toBe(short);
  if (type === "dni") expect(field(harness.tree, name).props.inputMode).toBe("numeric");
  change(harness, name, " " + min.toLowerCase() + (type === "dni" ? "A" : "-"));
  expect(field(harness.tree, name).props.value).toBe(min);
  await submit(harness);
  change(harness, name, min + extra);
  expect(field(harness.tree, name).props.value).toBe((min + extra).slice(0, -1));
  await submit(harness);
  expect(saveBookingAction).toHaveBeenCalledTimes(2);
});

test("R2 checks names and limits numeric fields during input", async () => {
  const harness = mount(booking);
  expect(field(harness.tree, "externalId").props.inputMode).toBe("numeric");
  change(harness, "externalId", "12A");
  expect(field(harness.tree, "externalId").props.value).toBe("12");
  change(harness, "externalId", "123456789012345678901");
  change(harness, "name:p-1", "Ana2");
  change(harness, "advisor", "María2");
  const tree = await submit(harness);
  expectError(tree, "name:p-1", "Usa letras");
  expectError(tree, "advisor", "Usa letras");
  expect(saveBookingAction).not.toHaveBeenCalled();
  change(harness, "name:p-1", "Ana-María D'Arco Jr.");
  await choose(harness, "advisor");
  await submit(harness);
  expect(saveBookingAction).toHaveBeenCalledWith(expect.objectContaining({ externalId: "12345678901234567890" }));
  const separation = mount(hold);
  expect(field(separation.tree, "heldSeats").props.inputMode).toBe("numeric");
  for (const amount of ["1", "9999"]) {
    change(separation, "heldSeats", amount);
    await submit(separation);
    expect(updateSeparationAction).toHaveBeenLastCalledWith(expect.objectContaining({ heldSeats: Number(amount) }));
  }
});

test("R3 server field errors point to the active passenger and retain all drafts", async () => {
  const harness = mount(booking);
  vi.mocked(saveBookingAction).mockResolvedValueOnce({ error: "validation", fields: {
    "passengers.1.documentNumber": "Revisa este número.", agencyCity: "Corrige la ciudad.",
  } });
  change(harness, "pasaporte:number:p-3", "abcdef");
  const tree = await submit(harness);
  expectError(tree, "pasaporte:number:p-3", "Revisa este número.");
  expectError(tree, "agencyCity", "Corrige la ciudad.");
  expect(field(tree, "pasaporte:number:p-3").props.value).toBe("ABCDEF");
  expect(onClose).not.toHaveBeenCalled();
});
