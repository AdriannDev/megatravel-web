import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { byName, findAll, mountHooks, queryByName, textOf } from "../../../components/programs/detail/hook-harness";
import { ConfirmDelete } from "./confirm-delete";

vi.mock("react", { spy: true });
beforeEach(() => vi.stubGlobal("document", { activeElement: null }));
afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

const first = { counts: { programs: 1, departures: 4 }, token: "3.first" };
const second = { counts: { programs: 1, departures: 5 }, token: "4.second" };
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

function setup(preview: () => Promise<unknown>, confirm: (c: typeof first) => Promise<unknown> = vi.fn()) {
  const onDeleted = vi.fn(), onClose = vi.fn();
  const dialog = { open: false, showModal: vi.fn(), close: vi.fn(), querySelector: vi.fn(() => null) };
  const harness = mountHooks(ConfirmDelete, {
    title: "Eliminar Grecia clásica", description: "MTPE-10038 · Esta eliminación es permanente",
    preview: preview as never, confirm: confirm as never, onDeleted, onClose,
  }, (tree) => {
    (findAll(tree, (element) => element.type === "dialog")[0].props.ref as { current: unknown }).current = dialog;
    const close = queryByName(tree, "Cerrar");
    if (close) (close.props.ref as { current: unknown }).current = { focus: vi.fn() };
  }, ["AdminDialog"]);
  return { harness, onDeleted, onClose };
}

const text = (tree: unknown) => textOf(tree);
const deleteButton = (tree: unknown) => findAll(tree, (element) => element.type === "button" && textOf(element).trim() === "Eliminar")[0];
const alerts = (tree: unknown) => findAll(tree, (element) => element.props.role === "alert").map(textOf).join("");

/** Waits for step 1 and presses «Eliminar». */
async function pressDelete(harness: ReturnType<typeof setup>["harness"]) {
  await flush();
  harness.render();
  harness.act(() => (deleteButton(harness.tree).props.onClick as () => void)());
}

test("step 1 loads the cascade preview and disables Eliminar until it arrives", async () => {
  const { harness } = setup(vi.fn(async () => first));
  expect(deleteButton(harness.tree).props.disabled).toBe(true);
  expect(findAll(harness.tree, (element) => element.props.role === "status").map(textOf).join("")).toMatch(/Cargando/);
  await flush();
  const tree = harness.render();
  expect(text(tree)).toMatch(/Programas\s*1/);
  expect(text(tree)).toMatch(/Salidas\s*4/);
  expect(text(tree)).toContain("MTPE-10038 · Esta eliminación es permanente");
  expect(deleteButton(tree).props.disabled).toBe(false);
});

test("step 2 sends the exact confirmation (counts and token) and calls onDeleted", async () => {
  const confirm = vi.fn(async () => ({ deleted: first.counts }));
  const { harness, onDeleted } = setup(vi.fn(async () => first), confirm);
  await pressDelete(harness);
  expect(confirm).toHaveBeenCalledWith(first);
  await flush();
  harness.render();
  expect(onDeleted).toHaveBeenCalledOnce();
});

test("a conflict reloads the preview, warns and waits for a new confirmation", async () => {
  const preview = vi.fn().mockResolvedValueOnce(first).mockResolvedValueOnce(second);
  const confirm = vi.fn().mockResolvedValueOnce({ error: "conflict" }).mockResolvedValueOnce({ deleted: second.counts });
  const { harness, onDeleted } = setup(preview, confirm);
  await pressDelete(harness);
  await flush();
  await flush();
  const tree = harness.render();
  expect(preview).toHaveBeenCalledTimes(2);
  expect(onDeleted).not.toHaveBeenCalled();
  expect(alerts(tree)).toMatch(/Los datos cambiaron/);
  expect(text(tree)).toMatch(/Salidas\s*5/);
  harness.act(() => (deleteButton(harness.tree).props.onClick as () => void)());
  expect(confirm).toHaveBeenLastCalledWith(second);
});

test("a failed preview shows an alert with Reintentar and keeps Eliminar disabled", async () => {
  const preview = vi.fn().mockResolvedValueOnce({ error: "forbidden" }).mockResolvedValueOnce(first);
  const { harness } = setup(preview);
  await flush();
  let tree = harness.render();
  expect(alerts(tree)).toBe("Tu rol no permite realizar esta acción");
  expect(deleteButton(tree).props.disabled).toBe(true);
  harness.act(() => (byName(tree, "Reintentar").props.onClick as () => void)());
  await flush();
  tree = harness.render();
  expect(deleteButton(tree).props.disabled).toBe(false);
});

test("a rejected confirmation shows the connection message and offers to reload the data", async () => {
  const confirm = vi.fn(async () => { throw new Error("offline"); });
  const { harness, onDeleted } = setup(vi.fn(async () => first), confirm);
  await pressDelete(harness);
  await flush();
  const tree = harness.render();
  expect(onDeleted).not.toHaveBeenCalled();
  expect(alerts(tree)).toMatch(/No pudimos confirmar/);
  expect(byName(tree, "Ver datos actuales")).toBeTruthy();
  expect(deleteButton(tree).props.disabled).toBe(true);
});

test("Cancelar is disabled while deleting", async () => {
  const { harness, onClose } = setup(vi.fn(async () => first), vi.fn(() => new Promise(() => {})));
  await pressDelete(harness);
  expect(byName(harness.tree, "Cancelar").props.disabled).toBe(true);
  expect(findAll(harness.tree, (element) => element.props.role === "status").map(textOf).join("")).toMatch(/Eliminando/);
  expect(onClose).not.toHaveBeenCalled();
});
