import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { mountHooks, queryByName, textOf } from "../../../../components/programs/detail/hook-harness";
import type { DeadlineView } from "../../../../lib/operations/detail";
import { useToast } from "../../_ui/toast";
import { operationRow } from "../consolidado/_consolidado/test-row";
import { closeDeadlineAction } from "../salidas/[id]/[[...vista]]/actions";
import { DeadlineActionEditor } from "./deadline-action-editor";
import { alertText, named, submitForm as submit, typeInto } from "./form-harness";

vi.mock("react", { spy: true });
vi.mock("../salidas/[id]/[[...vista]]/actions", () => ({ closeDeadlineAction: vi.fn() }));
const mocks = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => mocks }));
vi.mock("../../_ui/toast", () => ({ useToast: vi.fn() }));
const { refresh } = mocks;

const toast = vi.fn();
const onClose = vi.fn();
const row = operationRow({ departureId: "dep-9", operationVersion: 11 });
const air: DeadlineView = { id: null, label: "T/L aéreo", dueOn: "2027-01-01", level: "gray", resolution: null, closedAt: null, version: null };
const extra: DeadlineView = { id: "dl-1", label: "Devolución hoteles", dueOn: "2027-01-15", level: "gray", resolution: null, closedAt: null, version: 3 };

beforeEach(() => {
  vi.mocked(useToast).mockReturnValue({ toast, dismiss: vi.fn() });
  vi.mocked(closeDeadlineAction).mockResolvedValue({ ok: true });
});
afterEach(() => {
  vi.resetAllMocks();
});

const mount = (deadline: DeadlineView) => mountHooks(DeadlineActionEditor, { row, deadline, onClose });
type Harness = ReturnType<typeof mount>;
const resolution = (tree: Parameters<typeof named>[0]) => named(tree, "resolution");
const write = (harness: Harness, value: string) => typeInto(harness, "resolution", value);

test("opens as «Registrar acción» with the deadline, the prototype hint and «Guardar acción»", () => {
  const { tree } = mount(extra);
  expect(tree.props.title).toBe("Registrar acción");
  expect(tree.props.description).toBe("Devolución hoteles · 15 ene. 2027");
  expect(resolution(tree).props.maxLength).toBe(550);
  expect(textOf(tree.props.children)).toContain("Usa Movimientos para registrar una ampliación o devolución de sillas confirmada.");
  expect(textOf(tree.props.footer)).toContain("Guardar acción");
});

test("the action is required: nothing is sent without it", async () => {
  const tree = await submit(mount(extra));
  expect(alertText(tree)).toContain("Describe la acción realizada.");
  expect(closeDeadlineAction).not.toHaveBeenCalled();
});

test("R4 a stored deadline closes with its own version", async () => {
  const harness = mount(extra);
  write(harness, "  Se solicitó la devolución  ");
  await submit(harness);
  expect(closeDeadlineAction).toHaveBeenCalledExactlyOnceWith({ deadlineId: "dl-1", version: 3, resolution: "Se solicitó la devolución" });
  expect(toast).toHaveBeenCalledWith("Acción registrada.");
  expect(refresh).toHaveBeenCalledOnce();
  expect(onClose).toHaveBeenCalledOnce();
});

test("R4 the computed T/L aéreo closes with departure_operations.version and its due date", async () => {
  const harness = mount(air);
  write(harness, "Se devolvieron 4 sillas");
  await submit(harness);
  expect(closeDeadlineAction).toHaveBeenCalledExactlyOnceWith({ departureId: "dep-9", version: 11, dueOn: "2027-01-01", resolution: "Se devolvieron 4 sillas" });
});

test("R5 a conflict keeps the resolution and retries with the refreshed deadline version", async () => {
  vi.mocked(closeDeadlineAction).mockResolvedValueOnce({ error: "conflict" });
  const harness = mount(extra);
  write(harness, "Devolución confirmada");
  const tree = await submit(harness);
  expect(queryByName(tree, "Otra persona cambió este plazo")).toBeDefined();
  expect(refresh).toHaveBeenCalledOnce();
  expect(onClose).not.toHaveBeenCalled();
  harness.render({ deadline: { ...extra, version: 4, dueOn: "2027-01-17" } });
  expect(queryByName(harness.tree, /Fecha límite actualizada/)).toBeDefined();
  await submit(harness);
  expect(closeDeadlineAction).toHaveBeenLastCalledWith({ deadlineId: "dl-1", version: 4, resolution: "Devolución confirmada" });
  expect(onClose).toHaveBeenCalledOnce();
});

test("a forbidden answer stays in the dialog", async () => {
  vi.mocked(closeDeadlineAction).mockResolvedValue({ error: "forbidden" });
  const harness = mount(extra);
  write(harness, "Se solicitó la devolución");
  const tree = await submit(harness);
  expect(alertText(tree)).toContain("Tu rol no permite realizar esta acción.");
  expect(onClose).not.toHaveBeenCalled();
});
