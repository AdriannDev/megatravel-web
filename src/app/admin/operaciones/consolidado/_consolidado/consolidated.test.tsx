import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { byName, findAll, mountHooks, queryByName, textOf, type Element } from "../../../../../components/programs/detail/hook-harness";
import { useToast } from "../../../_ui/toast";
import { OperationEditor } from "../../_editors/operation-editor";
import { operationDeadlinesAction, saveConsolidatedColumnsAction } from "../actions";
import { Plane } from "lucide-react";
import { Consolidated } from "./consolidated";
import { operationRow } from "./test-row";

vi.mock("react", { spy: true });
const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), replace }) }));
vi.mock("../../../_ui/toast", () => ({ useToast: vi.fn() }));
vi.mock("../actions", () => ({ saveOperationAction: vi.fn(), operationDeadlinesAction: vi.fn(), saveConsolidatedColumnsAction: vi.fn() }));

const toast = vi.fn();
const rows = [
  operationRow(),
  operationRow({ departureId: "dep-2", programName: "Japón Imperial", zone: { id: "z2", name: "Asia" }, date: "2027-01-20", status: "vendido", available: 0, sold: 20 }),
  operationRow({ departureId: "dep-3", programName: "Turquía", date: "2027-02-20", status: "cerrada", opState: "cerrada", alertLevel: null }),
];
const props = { rows, today: "2026-12-13", range: {}, canEdit: true, canEditState: false, canSeePassengers: true };

beforeEach(() => {
  vi.mocked(useToast).mockReturnValue({ toast, dismiss: vi.fn() });
  vi.mocked(saveConsolidatedColumnsAction).mockResolvedValue({ ok: true });
});
afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

const mount = (overrides: Partial<Parameters<typeof Consolidated>[0]> = {}) => mountHooks(Consolidated, { ...props, ...overrides }, undefined, ["StockSummary"]);
const select = (tree: Element, label: string) => {
  const [found] = findAll(tree, (element) => element.props.label === label);
  if (!found) throw new Error(`No select ${label}`);
  return found.props.onChange as (value: string) => void;
};
const caption = (tree: Element) => textOf(findAll(tree, (element) => element.props["aria-live"] === "polite")[0]);
const bodyRows = (tree: Element) => findAll(tree, (element) => element.type === "tr" && element.props["data-departure"] !== undefined)
  .map((element) => element.props["data-departure"]);

test("colors the MTPE bar for an uppercase zone without accents", () => {
  const row = operationRow({ zone: { id: "z1", name: "SUR AMERICA" } });
  const { tree } = mount({ rows: [row] });
  const [cell] = findAll(tree, (element) => element.type === "td" && textOf(element) === row.mtpe);
  const [bar] = findAll(cell, (element) => element.props["aria-hidden"] === "true");
  expect(bar.props.style).toMatchObject({ backgroundColor: "#50b848" });
});

test("wraps full-length text inside the PT and Cantidad PT grid columns", () => {
  const pt = "A".repeat(80);
  const ptQty = "B".repeat(80);
  const { tree } = mount({ initialColumns: ["pt", "ptQty"], rows: [operationRow({ pt, ptQty })] });
  for (const value of [pt, ptQty]) {
    const [cell] = findAll(tree, (element) => element.type === "td" && textOf(element) === value);
    expect(cell).toBeDefined();
    const [wrapped] = findAll(cell, (element) => String(element.props.className).includes("wrap-anywhere"));
    expect(textOf(wrapped)).toBe(value);
  }
});

test("filters update the count legend and «Limpiar filtros» resets them", () => {
  const harness = mount();
  expect(caption(harness.tree)).toBe("3 salidas de 3");
  harness.act(() => select(harness.tree, "Zona")("Asia"));
  expect(caption(harness.tree)).toBe("1 salida de 3 · 1 filtro activo");
  harness.act(() => select(harness.tree, "Estatus")("cerrada"));
  expect(caption(harness.tree)).toBe("0 salidas de 3 · 2 filtros activos");
  expect(queryByName(harness.tree, "Sin resultados para estos filtros.")).toBeDefined();
  harness.act(() => (byName(harness.tree, "Limpiar filtros", "button").props.onClick as () => void)());
  expect(caption(harness.tree)).toBe("3 salidas de 3");
});

test("«Categoría» offers only present tiers in display order, with missing tiers last", () => {
  const harness = mountHooks(Consolidated, { ...props, rows: [
    operationRow(), operationRow({ tier: "plus" }), operationRow({ tier: "confort" }), operationRow({ tier: "estandar" }),
  ] }, undefined, ["SelectField"]);
  const options = () => findAll(byName(harness.tree, /^Categoría/, "label"), (element) => element.type === "option").map(textOf);
  expect(options()).toEqual(["Todas", "Estándar", "Confort", "Plus", "Sin categoría"]);
  harness.render({ rows: [operationRow({ tier: "plus" }), operationRow({ tier: "plus" })] });
  expect(options()).toEqual(["Todas", "Plus"]);
});

test("«Categoría» filters departures and «Limpiar filtros» restores all tiers", () => {
  const harness = mount({ rows: [operationRow(), operationRow({ departureId: "dep-2", tier: "plus" })] });
  harness.act(() => select(harness.tree, "Categoría")("plus"));
  expect(bodyRows(harness.tree)).toEqual(["dep-2"]);
  expect(caption(harness.tree)).toBe("1 salida de 2 · 1 filtro activo");
  harness.act(() => select(harness.tree, "Categoría")("none"));
  expect(bodyRows(harness.tree)).toEqual(["dep-1"]);
  harness.act(() => (byName(harness.tree, "Limpiar filtros", "button").props.onClick as () => void)());
  expect(caption(harness.tree)).toBe("2 salidas de 2");
});

test("the stock card buttons filter by grouped status and show it in the legend", () => {
  const harness = mount();
  const available = findAll(harness.tree, (element) => /^Filtrar \d+ bloqueos disponibles$/.test(String(element.props["aria-label"] ?? "")))[0];
  harness.act(() => (available.props.onClick as () => void)());
  expect(caption(harness.tree)).toBe("1 salida de 3 · 1 filtro activo · Disponibles");
  expect(bodyRows(harness.tree)).toEqual(["dep-1"]);
});

test("sorting toggles direction and month separators show only when sorted by date", () => {
  const harness = mount();
  expect(bodyRows(harness.tree)).toEqual(["dep-2", "dep-1", "dep-3"]);
  expect(findAll(harness.tree, (element) => element.props.scope === "rowgroup").map(textOf)).toEqual(["Enero de 2027", "Febrero de 2027"]);
  const sortBy = (label: string) => harness.act(() => (byName(harness.tree, new RegExp(`^${label}`), "button").props.onClick as () => void)());
  sortBy("Programa");
  expect(bodyRows(harness.tree)).toEqual(["dep-1", "dep-2", "dep-3"]);
  expect(findAll(harness.tree, (element) => element.props.scope === "rowgroup")).toEqual([]);
  sortBy("Programa");
  expect(bodyRows(harness.tree)).toEqual(["dep-3", "dep-2", "dep-1"]);
  expect(findAll(harness.tree, (element) => element.props["aria-sort"] === "descending")).toHaveLength(1);
});

test.each(["td", "th"])("the airline %s shows only the name or «Por confirmar» without an image", (tag) => {
  const rows = [
    operationRow({ airline: { iata: "IB", name: " Iberia ", logoUrl: "https://media.example.org/ib.png" } }),
    operationRow({ departureId: "dep-2", airline: null }),
  ];
  const { tree } = mountHooks(Consolidated, { ...props, rows }, undefined, ["StockDetail", "AirlineName"]);
  for (const name of ["Iberia", "Por confirmar"]) {
    const cell = byName(tree, name, tag);
    expect(textOf(cell)).toBe(name);
    expect(renderToStaticMarkup(cell)).not.toContain("<img");
  }
});

test("the screen reader label for the fare stays inside the scrollable grid frame", () => {
  const { tree } = mount({ rows: [operationRow()] });
  const frame = byName(tree, "Grilla de salidas");
  expect(frame.props.className).toContain("mt-excel-grid-frame");
  expect(frame.props.className).toContain("overflow-auto");
  expect(byName(frame, "Tarifa aérea:", "span").props.className).toContain("sr-only");
});

test("R5/R6: stock has no plane and category stays in the grid outside the optional columns", () => {
  const { tree } = mount({ rows: [operationRow({ tier: "estandar" })] });
  const [stock] = findAll(tree, (element) => element.props["aria-label"] === "Estadísticas de bloqueos");
  expect(findAll(stock, (element) => element.type === Plane)).toHaveLength(0);
  expect(textOf(tree)).toContain("Categoría");
  expect(textOf(tree)).toContain("Estándar");
  expect(findAll(tree, (element) => element.type === "input" && element.props.type === "checkbox")
    .map((element) => element.props.name)).toEqual(["column:duration", "column:pt", "column:ptQty", "column:ptDue"]);
});

test.each(["Más filtros", "Columnas"])("R5: %s closes on outside click or Escape and restores focus", (label) => {
  const doc = new EventTarget();
  vi.stubGlobal("document", doc);
  const harness = mount();
  const focus = vi.fn();
  const menu = { open: true, contains: (target: unknown) => target !== doc, querySelector: () => ({ focus }) };
  const [details] = findAll(harness.tree, (element) => element.type === "details" && textOf(element).includes(label));
  const toggle = () => harness.act(() => (details.props.onToggle as (event: unknown) => void)({ currentTarget: menu }));
  toggle();
  doc.dispatchEvent(new Event("click"));
  expect(menu.open).toBe(false);
  toggle();
  menu.open = true;
  toggle();
  doc.dispatchEvent(Object.assign(new Event("keydown"), { key: "Escape" }));
  expect(menu.open).toBe(false);
  expect(focus).toHaveBeenCalled();
});

test.each(["forbidden", "validation"] as const)("R7: %s restores the user's previous columns and announces the problem", async (error) => {
  vi.mocked(saveConsolidatedColumnsAction).mockResolvedValue({ error });
  const harness = mount({ initialColumns: ["duration"] });
  const duration = () => findAll(harness.tree, (element) => element.props.name === "column:duration")[0];
  expect(duration().props.checked).toBe(true);
  harness.act(() => (duration().props.onChange as (event: unknown) => void)({ target: { checked: false } }));
  expect(duration().props.checked).toBe(false);
  expect(saveConsolidatedColumnsAction).toHaveBeenCalledWith([]);
  await vi.waitFor(() => expect(toast).toHaveBeenCalledWith(expect.stringContaining("columnas"), "warning"));
  harness.render();
  expect(duration().props.checked).toBe(true);
});

test("«Columnas» adds the optional columns to the grid and to the CSV", async () => {
  const blobs: Blob[] = [];
  const click = vi.fn();
  vi.stubGlobal("URL", { createObjectURL: (blob: Blob) => { blobs.push(blob); return "blob:x"; }, revokeObjectURL: vi.fn() });
  vi.stubGlobal("document", { createElement: () => ({ click, remove: vi.fn(), set href(_: string) {}, set download(value: string) { expect(value).toBe("Consolidado de salidas.csv"); } }), body: { append: vi.fn() } });
  const harness = mount();
  const checkbox = findAll(harness.tree, (element) => element.type === "input" && element.props.name === "column:duration")[0];
  harness.act(() => (checkbox.props.onChange as (event: unknown) => void)({ target: { checked: true } }));
  expect(saveConsolidatedColumnsAction).toHaveBeenCalledExactlyOnceWith(["duration"]);
  expect(findAll(harness.tree, (element) => element.type === "th" && textOf(element).startsWith("Duración"))).toHaveLength(1);
  harness.act(() => (byName(harness.tree, "Exportar CSV", "button").props.onClick as () => void)());
  expect(click).toHaveBeenCalledOnce();
  const text = new TextDecoder().decode(await blobs[0].arrayBuffer());
  expect(text.split("\r\n")[0]).toMatch(/"Alerta";"Duración"$/);
  expect(text.split("\r\n")).toHaveLength(4);
});

test("D8 «Desde/Hasta» move to the URL so the server reads past departures", () => {
  const harness = mount();
  const from = findAll(harness.tree, (element) => element.type === "input" && element.props.name === "from")[0];
  harness.act(() => (from.props.onChange as (event: unknown) => void)({ target: { value: "2026-01-01" } }));
  expect(replace).toHaveBeenLastCalledWith("/admin/operaciones/consolidado?desde=2026-01-01", { scroll: false });
  harness.act(() => (byName(harness.tree, "Limpiar filtros", "button").props.onClick as () => void)());
  expect(replace).toHaveBeenLastCalledWith("/admin/operaciones/consolidado", { scroll: false });
});

test("edit loads the open deadlines and opens the operation editor; a failed load shows a toast", async () => {
  vi.mocked(operationDeadlinesAction).mockResolvedValue({ deadlines: [] });
  const harness = mount();
  harness.act(() => (byName(harness.tree, "Editar datos operativos de Europa Clásica, 10 feb. 2027", "button").props.onClick as () => void)());
  await vi.waitFor(() => expect(findAll(harness.render(), (element) => element.type === OperationEditor)).toHaveLength(1));
  const [editor] = findAll(harness.tree, (element) => element.type === OperationEditor);
  expect(editor.props).toMatchObject({ row: rows[0], deadlines: [], canEditState: false });
  harness.act(() => (editor.props.onClose as () => void)());
  expect(findAll(harness.tree, (element) => element.type === OperationEditor)).toEqual([]);

  vi.mocked(operationDeadlinesAction).mockResolvedValue({ error: "forbidden" });
  harness.act(() => (byName(harness.tree, "Editar datos operativos de Japón Imperial, 20 ene. 2027", "button").props.onClick as () => void)());
  await vi.waitFor(() => expect(toast).toHaveBeenCalledWith("No se pudieron cargar los plazos de la salida. Inténtalo de nuevo.", "error"));
  expect(findAll(harness.render(), (element) => element.type === OperationEditor)).toEqual([]);
});
