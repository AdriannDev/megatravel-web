import { afterEach, expect, it, vi } from "vitest";
import { byName, findAll, mountHooks, textOf } from "../../../../../components/programs/detail/hook-harness";
import type { WordPreview } from "../../../../../lib/imports/word";
import { saveWordProgramGroupAction } from "../../actions";
import { saveEditor } from "./editor";
import WordDialog from "./word-dialog";

vi.mock("react", { spy: true });
vi.mock("../../actions", () => ({ saveWordProgramGroupAction: vi.fn() }));
vi.mock("../../../medios/actions", () => ({}));
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const empty = { data: [], confidence: "No detectado" as const, issues: [] };
const preview: WordPreview = { issues: [], blocks: {
  general: { source: { title: "BOSQUE ÁMBAR", cities: ["LA PAZ"], flightLabel: "A confirmar" },
      data: { title: "Bosque Ámbar", cities: ["La Paz"], destination: "SUR", mtpeCode: 990011 }, confidence: "Alta", issues: [] },
  includes: { data: [{ kind: "incluye", body: "Tren" }], confidence: "Alta", issues: [] },
  excludes: { ...empty, confidence: "Revisar" },
  hotels: empty, rates: empty, itinerary: empty,
  supplements: empty, notes: empty, departures: empty, tours: empty, conditions: empty,
} };
const file = { name: "viaje.docx", preview };
const current = { general: { title: "Título local", mtpeCode: 990011 } };
const apply = "Usar bloques seleccionados";

it("keeps the confidence text as each checkbox description and hides its icon", () => {
  const ui = mountHooks(WordDialog, { initial: file, onApply: vi.fn(), onClose: vi.fn() });
  for (const [block, label] of [["Datos generales", "Alta"], ["No incluye", "Revisar"], ["Hoteles", "No detectado"]]) {
    const id = byName(ui.tree, block, "input").props["aria-describedby"];
    const [chip] = findAll(ui.tree, (node) => node.props.id === id);
    expect(textOf(chip)).toBe(label);
    expect(findAll(chip, (node) => node.props["aria-hidden"] === "true")).toHaveLength(1);
  }
});

it("compares local edits, starts empty and passes only the enabled, reviewed block", async () => {
  const onApply = vi.fn();
  const ui = mountHooks(WordDialog, { current, dirty: true, initial: file, onApply, onClose: vi.fn() });
  expect(textOf(ui.tree)).toContain("Título local");
  expect(textOf(ui.tree)).toMatch(/BOSQUE ÁMBAR.*Bosque Ámbar.*SUR.*LA PAZ.*La Paz/);
  expect(textOf(ui.tree)).toMatch(/A confirmar.*sin equivalencia/i);
  expect(textOf(ui.tree)).toContain("sin guardar");
  expect(byName(ui.tree, apply, "button").props.disabled).toBeTruthy();
  const checks = findAll(ui.tree, (node) => node.props.type === "checkbox");
  expect(checks).toHaveLength(6);
  expect(checks.every((node) => !node.props.checked)).toBe(true);
  expect(checks.filter((node) => node.props.disabled)).toHaveLength(4);
  ui.act(() => (byName(ui.tree, "Incluye", "input").props.onChange as () => void)());
  await (byName(ui.tree, apply, "button").props.onClick as () => Promise<void>)();
  expect(onApply).toHaveBeenCalledWith({ includes: preview.blocks.includes.data }, file);
});

it("blocks a mismatched MTPE and cancels without applying", () => {
  const onApply = vi.fn();
  const onClose = vi.fn();
  const ui = mountHooks(WordDialog, { current: { general: { mtpeCode: 10038 } }, initial: file, onApply, onClose });
  expect(textOf(ui.tree)).toMatch(/MTPE-10038/);
  expect(textOf(ui.tree)).toMatch(/MTPE-990011/);
  expect(textOf(ui.tree)).toContain("Elegir otro archivo");
  expect(byName(ui.tree, apply, "button").props.disabled).toBeTruthy();
  (byName(ui.tree, "Cancelar", "button").props.onClick as () => void)();
  expect(onClose).toHaveBeenCalled();
  expect(onApply).not.toHaveBeenCalled();
});

it("discards the previous selection when changing to an invalid file", async () => {
  vi.stubGlobal("fetch", vi.fn());
  const ui = mountHooks(WordDialog, { initial: file, onApply: vi.fn(), onClose: vi.fn() });
  ui.act(() => (byName(ui.tree, "Incluye", "input").props.onChange as () => void)());
  const [input] = findAll(ui.tree, (node) => node.props.type === "file");
  await (input.props.onChange as (event: unknown) => Promise<void>)({ currentTarget: { files: [new File(["x"], "viaje.pdf")] } });
  ui.render();
  expect(fetch).not.toHaveBeenCalled();
  expect(textOf(ui.tree)).not.toContain("Bosque Ámbar");
  expect(textOf(ui.tree)).toContain(".docx");
  expect(findAll(ui.tree, (node) => node.props.role === "alert")).toHaveLength(1);
  expect(byName(ui.tree, apply, "button").props.disabled).toBeTruthy();
});

it("submits one multipart file, announces a failed analysis and allows a retry", async () => {
  const request = vi.fn().mockResolvedValueOnce(Response.json({ error: { message: "Archivo ilegible" } }, { status: 400 }))
    .mockResolvedValueOnce(Response.json({ data: preview }));
  vi.stubGlobal("fetch", request);
  const ui = mountHooks(WordDialog, { onApply: vi.fn(), onClose: vi.fn() });
  const upload = new File(["x"], "viaje.docx");
  const [input] = findAll(ui.tree, (node) => node.props.type === "file");
  const change = input.props.onChange as (event: unknown) => Promise<void>;
  await change({ currentTarget: { files: [upload] } });
  expect(textOf(ui.render())).toContain("Archivo ilegible");
  expect(request).toHaveBeenCalledWith("/api/admin/importaciones/word", { method: "POST", body: expect.any(FormData) });
  expect(Array.from(request.mock.calls[0][1].body.entries())).toEqual([["file", upload]]);
  await change({ currentTarget: { files: [upload] } });
  expect(textOf(ui.render())).toContain("Bosque Ámbar");
  expect(textOf(ui.tree)).not.toContain("Archivo ilegible");
  expect(byName(ui.tree, apply, "button").props.disabled).toBeTruthy();
});

it("forwards confirmation, advances version by group and stops on stale writes", async () => {
  vi.mocked(saveWordProgramGroupAction).mockResolvedValueOnce({ version: 8 }).mockResolvedValueOnce({ error: "conflict" });
  const drafts = { lists: { rows: preview.blocks.includes.data }, rates: { rows: [{ label: "Simple", amount: 90 }] } };
  const result = await saveEditor("id", 7, new FormData(), ["lists", "rates"], false, drafts, [], ["lists", "rates"], true);
  expect(saveWordProgramGroupAction).toHaveBeenNthCalledWith(1, "id", 7, "lists", drafts.lists.rows, true);
  expect(saveWordProgramGroupAction).toHaveBeenNthCalledWith(2, "id", 8, "rates", drafts.rates.rows, true);
  expect(result).toMatchObject({ version: 8, saved: ["lists"], failed: "rates", error: "conflict" });
});
