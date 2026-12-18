import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { byName, findAll, mountHooks, queryByName, textOf, type Element } from "../../../../components/programs/detail/hook-harness";
import type { DeadlineView } from "../../../../lib/operations/detail";
import { useToast } from "../../_ui/toast";
import { operationRow } from "../consolidado/_consolidado/test-row";
import { saveOperationAction } from "../consolidado/actions";
import { OperationEditor } from "./operation-editor";

vi.mock("react", { spy: true });
const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
vi.mock("../../_ui/toast", () => ({ useToast: vi.fn() }));
vi.mock("../consolidado/actions", () => ({ saveOperationAction: vi.fn() }));

const toast = vi.fn();
const onClose = vi.fn();
const row = operationRow({ airDeadline: "2027-01-01", ptDeadline: "2027-01-31", pt: "PT Madrid", ptQty: 4, initialQuota: 20, guaranteed: 22, sold: 5 });
const deadlines: DeadlineView[] = [
  { id: null, label: "T/L aéreo", dueOn: "2027-01-01", level: "gray", resolution: null, closedAt: null, version: null },
  { id: "dl-1", label: "Devolución hoteles", dueOn: "2027-01-15", level: "gray", resolution: null, closedAt: null, version: 2 },
  { id: "dl-2", label: "Cerrado", dueOn: "2026-12-01", level: "done", resolution: "Devuelto", closedAt: "2026-11-30T10:00:00.000Z", version: 4 },
];

beforeEach(() => {
  vi.mocked(useToast).mockReturnValue({ toast, dismiss: vi.fn() });
  vi.mocked(saveOperationAction).mockResolvedValue({ ok: true });
});
afterEach(() => {
  vi.resetAllMocks();
});

const mount = (canEditState: boolean, initialRow = row) =>
  mountHooks(OperationEditor, { row: initialRow, deadlines, canEditState, onClose }, undefined, ["Field", "LeadTime", "AirlineName"]);
const field = (tree: Element, name: string) => {
  const [found] = findAll(tree, (element) => element.props.name === name);
  if (!found) throw new Error(`No field ${name}`);
  return found;
};
const change = (harness: ReturnType<typeof mount>, name: string, value: string) =>
  harness.act(() => (field(harness.tree, name).props.onChange as (event: unknown) => void)({ target: { value } }));
const submit = async (harness: ReturnType<typeof mount>) => {
  const [form] = findAll(harness.tree, (element) => element.type === "form");
  harness.act(() => (form.props.onSubmit as (event: unknown) => unknown)({ preventDefault: vi.fn() }));
  await vi.waitFor(() => expect(harness.render()).toBeDefined());
  await new Promise((resolve) => setTimeout(resolve, 0));
  return harness.render();
};

test("shows the CMS data, the current values, the computed T/L dates and only the open extra deadlines", () => {
  const { tree } = mount(true);
  const text = textOf(tree.props.children);
  for (const value of ["Datos del Panel", "MTPE-0101", "Europa", "Europa Clásica", "Iberia", "10 feb. 2027", "15 días / 13 noches"]) expect(text).toContain(value);
  expect(tree.props.title).toBe("Editar datos operativos");
  expect(field(tree, "internalPrice").props.value).toBe("2490");
  expect(field(tree, "initialQuota").props.value).toBe("20");
  expect(field(tree, "airLeadDays").props.value).toBe("40");
  expect(field(tree, "ptLeadDays").props.value).toBe("10");
  expect(text).toContain("1 ene. 2027");
  expect(text).toContain("31 ene. 2027");
  expect(field(tree, "label:dl-1").props.value).toBe("Devolución hoteles");
  expect(findAll(tree, (element) => element.props.name === "label:dl-2")).toEqual([]);
});

test("UX5 the state and its reason are hidden without operations.state", () => {
  expect(findAll(mount(false).tree, (element) => element.props.name === "opState")).toEqual([]);
  expect(findAll(mount(true).tree, (element) => element.props.name === "opState")).toHaveLength(1);
});

test("R5 closing or cancelling asks for a reason before saving", async () => {
  const harness = mount(true);
  expect(findAll(harness.tree, (element) => element.props.name === "reason")).toEqual([]);
  change(harness, "opState", "cerrada");
  expect(field(harness.tree, "reason").props.required).toBe(true);
  const tree = await submit(harness);
  expect(saveOperationAction).not.toHaveBeenCalled();
  expect(textOf(byName(tree, /motivo/i, "p"))).toBe("Indica el motivo del cierre o anulación.");
  change(harness, "reason", "  Cierre por solicitud del proveedor ");
  await submit(harness);
  expect(saveOperationAction).toHaveBeenCalledWith(expect.objectContaining({ opState: "cerrada", reason: "Cierre por solicitud del proveedor" }));
});

test.each([["cerrada", "abierta"], ["anulada", "reduccion"]] as const)(
  "reopening from %s to %s sends a null reason",
  async (previousState, nextState) => {
    const harness = mount(true, { ...row, opState: previousState, stateReason: "Cierre por solicitud del proveedor" });
    change(harness, "opState", nextState);
    expect(findAll(harness.tree, (element) => element.props.name === "reason")).toEqual([]);
    await submit(harness);
    expect(saveOperationAction).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ opState: nextState, reason: null }));
  },
);

test("leaving a closed state clears the reason if the field is shown again", () => {
  const harness = mount(true);
  change(harness, "opState", "cerrada");
  change(harness, "reason", "Cierre por solicitud del proveedor");
  change(harness, "opState", "abierta");
  change(harness, "opState", "anulada");
  expect(field(harness.tree, "reason").props.value).toBe("");
});

test("a previously reopened departure does not prefill its old reason when closed again", () => {
  const harness = mount(true, { ...row, opState: "abierta", stateReason: "Cierre por solicitud del proveedor" });
  change(harness, "opState", "cerrada");
  expect(field(harness.tree, "reason").props.value).toBe("");
});

test("D9 saves every field and the deadlines in one call with the operation version, then refreshes", async () => {
  const harness = mount(true);
  change(harness, "internalPrice", "2590.5");
  change(harness, "type", "tarifa_publicada");
  change(harness, "threshold", "4");
  change(harness, "pt", "  ");
  change(harness, "ptQty", "");
  change(harness, "airLeadDays", "45");
  change(harness, "ptLeadDays", "");
  change(harness, "label:dl-1", "Devolución de hoteles");
  harness.act(() => (byName(harness.tree, "Agregar plazo adicional", "button").props.onClick as () => void)());
  const [label] = findAll(harness.tree, (element) => typeof element.props.name === "string" && /^label:new-/.test(element.props.name as string));
  const key = (label.props.name as string).slice("label:".length);
  change(harness, `label:${key}`, "Devolución traslados");
  change(harness, `dueOn:${key}`, "2027-01-20");
  await submit(harness);
  expect(saveOperationAction).toHaveBeenCalledExactlyOnceWith({
    departureId: "dep-1", operationVersion: 1, type: "tarifa_publicada", initialQuota: 20, lastSeatsThreshold: 4, internalPrice: 2590.5,
    airLeadDays: 45, ptLeadDays: null, pt: null, ptQty: null, opState: "abierta", reason: null,
    deadlines: [
      { deadlineId: "dl-1", version: 2, label: "Devolución de hoteles", dueOn: "2027-01-15" },
      { label: "Devolución traslados", dueOn: "2027-01-20" },
    ],
  });
  expect(toast).toHaveBeenCalledWith("Datos operativos guardados.");
  expect(refresh).toHaveBeenCalledOnce();
  expect(onClose).toHaveBeenCalledOnce();
});

test("without operations.state the save sends no state, and unchanged deadlines are not sent", async () => {
  const harness = mount(false);
  await submit(harness);
  const [input] = vi.mocked(saveOperationAction).mock.calls[0];
  expect(input).not.toHaveProperty("opState");
  expect(input.deadlines).toEqual([]);
});

test("R4 a conflict shows a toast, refreshes and closes; nothing is half saved", async () => {
  vi.mocked(saveOperationAction).mockResolvedValue({ error: "conflict" });
  await submit(mount(true));
  expect(toast).toHaveBeenCalledWith("Otra persona cambió esta salida. Se cargaron los datos actuales.", "warning");
  expect(refresh).toHaveBeenCalledOnce();
  expect(onClose).toHaveBeenCalledOnce();
});

test("validation and forbidden stay inline in the dialog", async () => {
  vi.mocked(saveOperationAction).mockResolvedValue({ error: "validation" });
  const harness = mount(true);
  let tree = await submit(harness);
  expect(queryByName(tree, "Revisa los datos: el cupo, el umbral y los días deben ser números enteros válidos.")).toBeDefined();
  vi.mocked(saveOperationAction).mockResolvedValue({ error: "forbidden" });
  tree = await submit(harness);
  expect(queryByName(tree, "Tu rol no permite realizar esta acción.")).toBeDefined();
  expect(onClose).not.toHaveBeenCalled();
});

test("client checks: price with two decimals, whole numbers, quota not under the sold seats, complete extra deadlines", async () => {
  const harness = mount(true);
  change(harness, "internalPrice", "12.345");
  expect(textOf(byName(await submit(harness), /dólares/, "p"))).toBe("Ingresa el precio interno en dólares con hasta dos decimales.");
  change(harness, "internalPrice", "");
  change(harness, "initialQuota", "2");
  expect(textOf(byName(await submit(harness), /cupo vigente/, "p"))).toBe("El cupo vigente no puede quedar por debajo de los PAX vendidos.");
  change(harness, "initialQuota", "20");
  change(harness, "threshold", "1.5");
  expect(textOf(byName(await submit(harness), /umbral/i, "p"))).toBe("El umbral debe ser un número entero igual o mayor a 0.");
  change(harness, "threshold", "3");
  harness.act(() => (byName(harness.tree, "Agregar plazo adicional", "button").props.onClick as () => void)());
  expect(textOf(byName(await submit(harness), /plazo adicional/, "p"))).toBe("Completa el concepto y la fecha de cada plazo adicional.");
  expect(saveOperationAction).not.toHaveBeenCalled();
});

test("the published fare relabels the quota and swaps the default 0 for 9", () => {
  const harness = mountHooks(OperationEditor, { row: operationRow({ initialQuota: 0, guaranteed: 0, sold: 0 }), deadlines: [] as DeadlineView[], canEditState: true, onClose },
    undefined, ["Field", "LeadTime"]);
  change(harness, "type", "tarifa_publicada");
  expect(field(harness.tree, "initialQuota").props.value).toBe("9");
  expect(textOf(harness.tree.props.children)).toContain("Cupo referencial inicial");
});

test("Datos del CMS shows the catalog logo beside the airline and keeps the unassigned fallback", () => {
  const airline = { iata: "IB", name: "Iberia", logoUrl: "https://media.example.org/ib.png" };
  const html = renderToStaticMarkup(<OperationEditor row={{ ...row, airline }} deadlines={deadlines} canEditState onClose={onClose} />);
  expect(html).toMatch(/Aerolínea<\/dt><dd[^>]*>.*?<img [^>]*ib\.png[^>]*>.*?Iberia/);
  const unassigned = renderToStaticMarkup(<OperationEditor row={{ ...row, airline: null }} deadlines={deadlines} canEditState onClose={onClose} />);
  expect(unassigned).toMatch(/Aerolínea<\/dt><dd[^>]*>Por confirmar<\/dd>/);
});

test("renders as an accessible dialog markup with labelled fields", () => {
  vi.resetAllMocks();
  vi.mocked(useToast).mockReturnValue({ toast, dismiss: vi.fn() });
  const html = renderToStaticMarkup(<OperationEditor row={row} deadlines={deadlines} canEditState onClose={onClose} />);
  expect(html).toContain("Guardar cambios");
  expect(html).toContain("Plazos adicionales de devolución");
  expect(html).toMatch(/<label[^>]*>[^<]*Regla de tarifa \(\$\)/);
});
