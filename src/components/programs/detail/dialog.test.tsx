import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import { DetailDialog } from "./dialog";
import { byName, findAll, mountHooks, type Element } from "./hook-harness";

vi.mock("react", { spy: true });
afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

function setup(initialFocus: { focus: () => void } | null = null) {
  const trigger = { focus: vi.fn() };
  const root = { style: { overflow: "auto" } };
  const openDialogs: unknown[] = [];
  vi.stubGlobal("document", {
    activeElement: trigger,
    documentElement: root,
    querySelector: vi.fn(() => openDialogs[0] ?? null),
  });
  const dialog = { open: false, showModal: vi.fn(() => { dialog.open = true; }), close: vi.fn(), querySelector: vi.fn(() => initialFocus) };
  const close = { focus: vi.fn() };
  const onClose = vi.fn();
  const harness = mountHooks(DetailDialog, { title: "Galería del programa", subtitle: "Grecia clásica", onClose, children: <p>Contenido</p> },
    (tree) => {
      const [host] = findAll(tree, (element) => element.type === "dialog");
      (host.props.ref as { current: unknown }).current = dialog;
      (byName(tree, "Cerrar").props.ref as { current: unknown }).current = close;
    });
  return { harness, dialog, close, trigger, root, onClose, openDialogs };
}

const host = (tree: Element) => findAll(tree, (element) => element.type === "dialog")[0];

test("labels the dialog with its title and offers a close button", () => {
  const markup = renderToStaticMarkup(
    <DetailDialog title="Suplementos completos" eyebrow="MTPE-10038" subtitle="Grecia clásica" onClose={() => {}} footer={<p>Pie</p>}>
      <p>Cuerpo</p>
    </DetailDialog>,
  );
  const id = /aria-labelledby="([^"]+)"/.exec(markup)?.[1];
  expect(id).toBeTruthy();
  expect(markup).toContain(`<h2 id="${id}"`);
  expect(markup).toMatch(/MTPE-10038[^]*Suplementos completos[^]*Grecia clásica[^]*Cuerpo[^]*Pie/);
  expect(markup).toContain('aria-label="Cerrar"');
});

test("opens as a modal, focuses Cerrar, locks the page scroll and returns focus to the trigger on close", async () => {
  const { harness, dialog, close, trigger, root } = setup();
  expect(dialog.showModal).toHaveBeenCalledOnce();
  expect(close.focus).toHaveBeenCalledWith({ preventScroll: true });
  expect(root.style.overflow).toBe("hidden");

  harness.unmount();
  expect(dialog.close).toHaveBeenCalledOnce();
  expect(root.style.overflow).toBe("auto");
  await Promise.resolve();
  expect(trigger.focus).toHaveBeenCalledWith({ preventScroll: true });
});

test("prefers an element marked data-initial-focus and keeps focus inside another open dialog", async () => {
  const field = { focus: vi.fn() };
  const { harness, dialog, close, trigger, openDialogs } = setup(field);
  expect(dialog.querySelector).toHaveBeenCalledWith("[data-initial-focus]");
  expect(field.focus).toHaveBeenCalled();
  expect(close.focus).not.toHaveBeenCalled();

  openDialogs.push({});
  harness.unmount();
  await Promise.resolve();
  expect(trigger.focus).not.toHaveBeenCalled();
});

test("closes with Escape instead of letting the browser close it", () => {
  const { harness, onClose } = setup();
  const event = { preventDefault: vi.fn() };
  (host(harness.tree).props.onCancel as (event: unknown) => void)(event);
  expect(event.preventDefault).toHaveBeenCalled();
  expect(onClose).toHaveBeenCalledOnce();
});

test("closes on a backdrop click only when the gesture started on the backdrop", () => {
  const { harness, onClose } = setup();
  const props = host(harness.tree).props as Record<string, (event: unknown) => void>;
  const self = {};
  props.onPointerDown({ target: {}, currentTarget: self });
  props.onClick({ target: self, currentTarget: self });
  expect(onClose).not.toHaveBeenCalled();

  props.onPointerDown({ target: self, currentTarget: self });
  props.onClick({ target: {}, currentTarget: self });
  expect(onClose).not.toHaveBeenCalled();
  props.onClick({ target: self, currentTarget: self });
  expect(onClose).toHaveBeenCalledOnce();

  (byName(harness.tree, "Cerrar").props.onClick as () => void)();
  expect(onClose).toHaveBeenCalledTimes(2);
});
