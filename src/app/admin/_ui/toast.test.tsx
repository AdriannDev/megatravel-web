import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { byName, findAll, mountHooks, textOf } from "../../../components/programs/detail/hook-harness";
import { Toaster, useToast as toastApi } from "./toast";

vi.mock("react", { spy: true });
beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.resetAllMocks();
});

const region = (tree: unknown, role: string) => findAll(tree, (element) => element.props.role === role)[0];

function mount() {
  const toaster = mountHooks(Toaster, {}, undefined, ["ToastList"]);
  const { toast, dismiss } = toastApi();
  return { toaster, toast, dismiss };
}

test("renders both live regions empty before any toast, so screen readers pick up later messages", () => {
  const markup = renderToStaticMarkup(<Toaster />);
  expect(markup).toMatch(/role="status"[^>]*aria-live="polite"|aria-live="polite"[^>]*role="status"/);
  expect(markup).toContain('role="alert"');
});

test("queues success and info in the polite region and errors in the alert region", () => {
  const { toaster, toast } = mount();
  toast("Cambios guardados");
  toast("Los datos cambiaron, se actualizó la tabla", "warning");
  toast("No se pudo guardar", "error");
  const tree = toaster.render();
  expect(findAll(region(tree, "status"), (element) => element.type === "li").map(textOf)).toEqual([
    "Cambios guardados", "Los datos cambiaron, se actualizó la tabla",
  ].map((message) => expect.stringContaining(message)));
  expect(textOf(region(tree, "alert"))).toContain("No se pudo guardar");
  expect(textOf(region(tree, "status"))).not.toContain("No se pudo guardar");
});

test("each toast can be dismissed with its close button", () => {
  const { toaster, toast } = mount();
  toast("Programa clonado");
  let tree = toaster.render();
  (byName(tree, "Cerrar notificación").props.onClick as () => void)();
  tree = toaster.render();
  expect(textOf(tree)).not.toContain("Programa clonado");
});

test("toasts leave on their own after a few seconds, errors stay longer", () => {
  const { toaster, toast } = mount();
  toast("Guardado");
  toast("Falló", "error");
  vi.advanceTimersByTime(5000);
  let tree = toaster.render();
  expect(textOf(tree)).not.toContain("Guardado");
  expect(textOf(tree)).toContain("Falló");
  vi.advanceTimersByTime(5000);
  tree = toaster.render();
  expect(textOf(tree)).not.toContain("Falló");
});

test("keeps at most the three newest toasts", () => {
  const { toaster, toast } = mount();
  for (const message of ["uno", "dos", "tres", "cuatro"]) toast(message);
  const items = findAll(toaster.render(), (element) => element.type === "li").map(textOf);
  expect(items).toHaveLength(3);
  expect(items.join(" ")).not.toContain("uno");
});
