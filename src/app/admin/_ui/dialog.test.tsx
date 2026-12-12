import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import { byName, findAll, mountHooks, type Element } from "../../../components/programs/detail/hook-harness";
import { AdminDialog } from "./dialog";

vi.mock("react", { spy: true });
afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

const host = (tree: Element) => findAll(tree, (element) => element.type === "dialog")[0];

function setup(props: { busy?: boolean; initialFocus?: { focus: () => void } | null } = {}) {
  const trigger = { focus: vi.fn(), isConnected: true };
  vi.stubGlobal("document", { activeElement: trigger });
  const dialog = { open: false, showModal: vi.fn(() => { dialog.open = true; }), close: vi.fn(), querySelector: vi.fn(() => props.initialFocus ?? null) };
  const close = { focus: vi.fn() };
  const onClose = vi.fn();
  const harness = mountHooks(AdminDialog, { title: "Asignar cupos", onClose, busy: props.busy, children: <p>Cuerpo</p> }, (tree) => {
    (host(tree).props.ref as { current: unknown }).current = dialog;
    (byName(tree, "Cerrar").props.ref as { current: unknown }).current = close;
  });
  return { harness, dialog, close, trigger, onClose };
}

test("labels the dialog with its title and renders description, body, footer and a 44 px close button", () => {
  const markup = renderToStaticMarkup(
    <AdminDialog title="Alta rápida" description="Crea varias salidas" onClose={() => {}} footer={<button type="button">Guardar</button>}>
      <p>Cuerpo</p>
    </AdminDialog>,
  );
  const id = /aria-labelledby="([^"]+)"/.exec(markup)?.[1];
  expect(id).toBeTruthy();
  expect(markup).toContain(`<h2 id="${id}"`);
  const described = /aria-describedby="([^"]+)"/.exec(markup)?.[1];
  expect(markup).toContain(`id="${described}"`);
  expect(markup).toMatch(/Alta rápida[^]*Crea varias salidas[^]*Cuerpo[^]*Guardar/);
  expect(markup).toMatch(/<button[^>]*aria-label="Cerrar"[^>]*class="[^"]*min-h-11/);
});

test("uses role alertdialog when asked", () => {
  expect(renderToStaticMarkup(<AdminDialog title="Eliminar" alert onClose={() => {}}>x</AdminDialog>)).toContain('role="alertdialog"');
});

test("opens as a modal, focuses Cerrar and returns focus to the trigger when unmounted", () => {
  const { harness, dialog, close, trigger } = setup();
  expect(dialog.showModal).toHaveBeenCalledOnce();
  expect(close.focus).toHaveBeenCalled();
  harness.unmount();
  expect(dialog.close).toHaveBeenCalledOnce();
  expect(trigger.focus).toHaveBeenCalled();
});

test("focuses the element marked data-initial-focus instead of Cerrar", () => {
  const field = { focus: vi.fn() };
  const { dialog, close } = setup({ initialFocus: field });
  expect(dialog.querySelector).toHaveBeenCalledWith("[data-initial-focus]");
  expect(field.focus).toHaveBeenCalled();
  expect(close.focus).not.toHaveBeenCalled();
});

test("Escape calls onClose instead of letting the browser close it, and does nothing while busy", () => {
  const idle = setup();
  const own = {};
  const event = { preventDefault: vi.fn(), target: own, currentTarget: own };
  (host(idle.harness.tree).props.onCancel as (event: unknown) => void)(event);
  expect(event.preventDefault).toHaveBeenCalled();
  expect(idle.onClose).toHaveBeenCalledOnce();

  const busy = setup({ busy: true });
  const blocked = { preventDefault: vi.fn(), target: own, currentTarget: own };
  (host(busy.harness.tree).props.onCancel as (event: unknown) => void)(blocked);
  expect(blocked.preventDefault).toHaveBeenCalled();
  expect(busy.onClose).not.toHaveBeenCalled();
  expect((byName(busy.harness.tree, "Cerrar").props.disabled)).toBe(true);
});

test("Escape in a nested dialog bubbles through React without closing this one", () => {
  const { harness, onClose } = setup();
  const nested = { preventDefault: vi.fn(), target: {}, currentTarget: {} };
  (host(harness.tree).props.onCancel as (event: unknown) => void)(nested);
  expect(nested.preventDefault).not.toHaveBeenCalled();
  expect(onClose).not.toHaveBeenCalled();
});

test("a click that starts and ends on the backdrop closes; one that starts inside the panel does not", () => {
  const { harness, dialog, onClose } = setup();
  const dialogHost = () => host(harness.tree).props as Record<string, (event: unknown) => void>;
  const inside = {};
  dialogHost().onMouseDown({ target: inside, currentTarget: dialog });
  dialogHost().onClick({ target: dialog, currentTarget: dialog });
  expect(onClose).not.toHaveBeenCalled();
  dialogHost().onMouseDown({ target: dialog, currentTarget: dialog });
  dialogHost().onClick({ target: dialog, currentTarget: dialog });
  expect(onClose).toHaveBeenCalledOnce();
});

test("Cerrar calls onClose", () => {
  const { harness, onClose } = setup();
  (byName(harness.tree, "Cerrar").props.onClick as () => void)();
  expect(onClose).toHaveBeenCalledOnce();
});
