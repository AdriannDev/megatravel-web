import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { findAll, mountHooks, textOf } from "../../../../components/programs/detail/hook-harness";
import { useToast } from "../../_ui/toast";
import { operationRow } from "../consolidado/_consolidado/test-row";
import { addMovementAction } from "../salidas/[id]/[[...vista]]/actions";
import { alertText, named as field, submitForm as submit, typeInto as change } from "./form-harness";
import { MovementEditor } from "./movement-editor";

vi.mock("../salidas/[id]/[[...vista]]/actions", () => ({ addMovementAction: vi.fn() }));
vi.mock("../../_ui/toast", () => ({ useToast: vi.fn() }));
const { refresh } = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
vi.mock("react", { spy: true });

const toast = vi.fn();
const onClose = vi.fn();
const row = operationRow({ departureId: "dep-9", departureVersion: 6, guaranteed: 20, sold: 5, available: 15 });

beforeEach(() => {
  vi.mocked(useToast).mockReturnValue({ toast, dismiss: vi.fn() });
  vi.mocked(addMovementAction).mockResolvedValue({ ok: true });
});
afterEach(() => {
  vi.resetAllMocks();
});

const mount = () => mountHooks(MovementEditor, { row, onClose });

test("opens as «Registrar movimiento» with the available seats and the prototype choices", () => {
  const { tree } = mount();
  expect(tree.props.title).toBe("Registrar movimiento");
  expect(tree.props.description).toBe("15 sillas disponibles");
  const options = findAll(field(tree, "kind"), (element) => element.type === "option").map((option) => [option.props.value, textOf(option)]);
  expect(options).toEqual([["devuelto", "Devuelto"], ["no_devuelto", "No devuelto"], ["ampliacion", "Ampliación"]]);
  expect(field(tree, "amount").props.value).toBe("1");
  expect(field(tree, "reason").props.maxLength).toBe(380);
});

test("R5 the reason is required: nothing is sent without it", async () => {
  const harness = mount();
  const tree = await submit(harness);
  expect(alertText(tree)).toContain("Indica el motivo del movimiento.");
  expect(addMovementAction).not.toHaveBeenCalled();
});

test("a rejected return shows the available seats and keeps the draft", async () => {
  const harness = mount();
  vi.mocked(addMovementAction).mockResolvedValueOnce({ error: "validation", message: "Solo quedan 8 cupos en esta salida" });
  change(harness, "amount", "16");
  change(harness, "reason", "Devolución al proveedor");
  const tree = await submit(harness);
  expect(alertText(tree)).toContain("Solo quedan 8 cupos en esta salida");
  expect(addMovementAction).toHaveBeenCalledWith({ departureId: "dep-9", kind: "devuelto", delta: -16, reason: "Devolución al proveedor" });
  expect(field(tree, "amount").props.value).toBe("16");
  expect(refresh).toHaveBeenCalledOnce();
  expect(onClose).not.toHaveBeenCalled();
});

test.each([
  ["devuelto", "3", -3],
  ["ampliacion", "4", 4],
  ["no_devuelto", "7", 0],
] as const)("R4 a %s movement is sent with its signed delta", async (kind, amount, delta) => {
  const harness = mount();
  change(harness, "kind", kind);
  if (kind !== "no_devuelto") change(harness, "amount", amount);
  change(harness, "reason", "  Gestión confirmada  ");
  await submit(harness);
  expect(addMovementAction).toHaveBeenCalledExactlyOnceWith({ departureId: "dep-9", kind, delta, reason: "Gestión confirmada" });
  expect(toast).toHaveBeenCalledWith("Movimiento registrado.");
  expect(refresh).toHaveBeenCalledOnce();
  expect(onClose).toHaveBeenCalledOnce();
});

test("«No devuelto» moves no seats", () => {
  const harness = mount();
  const tree = change(harness, "kind", "no_devuelto");
  expect(field(tree, "amount").props.value).toBe("0");
  expect(field(tree, "amount").props.disabled).toBe(true);
});

test("a missing departure refreshes and keeps the movement open", async () => {
  vi.mocked(addMovementAction).mockResolvedValue({ error: "conflict" });
  const harness = mount();
  change(harness, "reason", "Devolución al proveedor");
  const tree = await submit(harness);
  expect(alertText(tree)).toContain("No pudimos confirmar el cambio.");
  expect(refresh).toHaveBeenCalledOnce();
  expect(onClose).not.toHaveBeenCalled();
});

test.each([
  ["forbidden", "Tu rol no permite realizar esta acción."],
  ["validation", "Revisa el movimiento: el cupo no puede quedar por debajo de los PAX vendidos."],
] as const)("a %s error stays in the dialog", async (error, message) => {
  vi.mocked(addMovementAction).mockResolvedValue({ error });
  const harness = mount();
  change(harness, "reason", "Devolución al proveedor");
  const tree = await submit(harness);
  expect(alertText(tree)).toContain(message);
  expect(onClose).not.toHaveBeenCalled();
});
