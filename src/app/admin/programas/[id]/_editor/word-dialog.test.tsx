import { afterEach, expect, it, vi } from "vitest";
import { byName, findAll, mountHooks, textOf } from "../../../../../components/programs/detail/hook-harness";
import { internalFormat } from "../../../../../lib/imports/fixtures/internal-format";
import { readWord, type WordPreview } from "../../../../../lib/imports/word";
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
  expect(checks).toHaveLength(11);
  expect(checks.every((node) => !node.props.checked)).toBe(true);
  expect(checks.filter((node) => node.props.disabled)).toHaveLength(9);
  ui.act(() => (byName(ui.tree, "Incluye", "input").props.onChange as () => void)());
  await (byName(ui.tree, apply, "button").props.onClick as () => Promise<void>)();
  expect(onApply).toHaveBeenCalledWith({ includes: preview.blocks.includes.data }, file);
});

const synthetic = readWord(internalFormat({ header: ["MTPE: 845321", "VIAJE DE PRUEBA", "04 DÍAS / 03 NOCHES"],
  tourRows: [["Jardines del Río", "Recorrido entre invernaderos con una visita al vivero y al parque de flores de la ciudad de prueba.", "USD 28"]],
  rateRows: [["08/04", "10/04", "1234", "1390", "980"], ["18/04", "20/04", "1324", "1500", "1050"]] }), { today: "2026-12-01" });

it("selects and clears detected blocks in editor order and shows a synthetic document for a new program", async () => {
  const onApply = vi.fn();
  const initial = { ...file, preview: synthetic };
  const ui = mountHooks(WordDialog, { initial, onApply, onClose: vi.fn() });
  const checks = () => findAll(ui.tree, (node) => node.props.type === "checkbox");
  expect(checks().map((node) => node.props["aria-label"])).toEqual(["Datos generales", "Itinerario", "Incluye", "No incluye",
    "Hoteles", "Tarifas", "Suplementos", "Notas de tarifas", "Salidas", "Tours opcionales", "Requisitos y condiciones"]);
  expect(checks().every((node) => !node.props.checked)).toBe(true);
  expect(textOf(ui.tree)).toMatch(/Cabecera: 4 días. Itinerario: 3 días.*Datos generales.*Origen.*Puerto Alba/i);
  expect(textOf(ui.tree)).toMatch(/USD 1,234.*2027.*Jardines del Río.*USD 28.*Recorrido entre invernaderos.*Requisitos.*Identificación.*Condiciones/i);
  expect(findAll(ui.tree, (node) => node.type === "details")).not.toHaveLength(0);
  const click = (name: string) => ui.act(() => (byName(ui.tree, name, "button").props.onClick as () => void)());
  click("Seleccionar todos");
  expect(checks().every((node) => node.props.checked)).toBe(true);
  click("Limpiar selección");
  expect(byName(ui.tree, apply, "button").props.disabled).toBe(true);
  click("Seleccionar todos");
  await (byName(ui.tree, apply, "button").props.onClick as () => Promise<void>)();
  expect(onApply).toHaveBeenCalledWith(Object.fromEntries(Object.entries(synthetic.blocks).map(([key, block]) => [key, block.data])), initial);
});

it("compares replacements, template visibility and repeated dates including a different price", () => {
  const local = { useGlobalConditions: true, departures: synthetic.blocks.departures.data.map((row, i) => i ? row : { ...row, priceDouble: 1510 }),
    supplements: [{ label: "Extra local", amount: "65" }], tours: [{ name: "Tour local", body: "Paseo", amount: null }],
    notes: [{ kind: "tarifa" as const, body: "Nota actual" }], conditions: [{ kind: "condicion" as const, body: "Condición actual" }] };
  const ui = mountHooks(WordDialog, { current: local, initial: { ...file, preview: synthetic }, onApply: vi.fn(), onClose: vi.fn() });
  const text = textOf(ui.tree);
  expect(text).toMatch(/Extra local.*Nota actual.*Tour local.*Condición actual/);
  expect(text.match(/Ya existe/g)).toHaveLength(2);
  expect(text.match(/precio distinto: hoy USD 1,510/g)).toHaveLength(1);
  expect(text).toMatch(/solo se añaden fechas nuevas/i);
  expect(text).toMatch(/reemplaza.*plantilla global/i);
  expect(text).toContain(synthetic.blocks.departures.issues.find(({ code }) => code === "departure_return")!.detail);
});

it("omits forbidden blocks and departure actions for a restricted preview", () => {
  const restricted = readWord(internalFormat(), { allowRates: false });
  const ui = mountHooks(WordDialog, { initial: { ...file, preview: restricted }, onApply: vi.fn(), onClose: vi.fn() });
  expect(findAll(ui.tree, (node) => node.props.type === "checkbox").map((node) => node.props["aria-label"]))
    .toEqual(["Datos generales", "Itinerario", "Incluye", "No incluye", "Tours opcionales", "Requisitos y condiciones"]);
  expect(textOf(ui.tree)).not.toMatch(/plantilla CSV|tu rol/i);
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
