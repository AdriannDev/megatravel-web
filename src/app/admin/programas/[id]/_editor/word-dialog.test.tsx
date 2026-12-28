import { useTransition } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { byName, findAll, mountHooks, textOf, type Element } from "../../../../../components/programs/detail/hook-harness";
import { internalFormat } from "../../../../../lib/imports/fixtures/internal-format";
import { readWord, type WordPreview } from "../../../../../lib/imports/word";
import { prepareWordBlocksAction, saveWordDeparturesAction, saveWordProgramGroupAction, setProgramState } from "../../actions";
import Editor, { saveEditor, type BlockEditing } from "./editor";
import WordDialog, { type WordSelection } from "./word-dialog";
import { wordNotice } from "./word-preview";

vi.mock("react", { spy: true });
const router = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("../../actions", () => ({ prepareWordBlocksAction: vi.fn(), saveWordProgramGroupAction: vi.fn(),
  saveWordDeparturesAction: vi.fn(), setProgramState: vi.fn() }));
vi.mock("../../../medios/actions", () => ({}));
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); vi.resetAllMocks(); });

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

const allQuota = "Cupo para todas las salidas";
const rowInputs = (tree: Element) => findAll(tree, node => node.props.type === "number" && node.props["aria-label"] !== allQuota);
const enterQuota = (input: Element, value: string) => (input.props.onChange as (event: unknown) => void)({ currentTarget: { value } });
const toggleDepartures = (tree: Element) => (byName(tree, "Salidas", "input").props.onChange as () => void)();
const confirmWord = (tree: Element) => (byName(tree, apply, "button").props.onClick as () => Promise<void>)();
const applyAll = (tree: Element) => (byName(tree, "Aplicar a todas", "button").props.onClick as () => void)();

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
  ui.act(() => enterQuota(byName(ui.tree, allQuota, "input"), "9999"));
  click("Aplicar a todas");
  expect(rowInputs(ui.tree).map(input => input.props.value)).toEqual(["9999", "9999"]);
  ui.act(() => enterQuota(rowInputs(ui.tree)[1], "0"));
  click("Limpiar selección");
  click("Seleccionar todos");
  await confirmWord(ui.tree);
  expect(onApply).toHaveBeenCalledWith({
    ...Object.fromEntries(Object.entries(synthetic.blocks).map(([key, block]) => [key, block.data])),
    departures: [{ date: "2027-04-08", priceDouble: 1234, quota: 9999 }, { date: "2027-04-18", priceDouble: 1324, quota: 0 }],
  }, initial);
});

it.each(["", "-1", "2.5", "10000", "1e2"])("blocks quota %j and describes and focuses the first invalid departure", async value => {
  const onApply = vi.fn();
  const focus = vi.fn();
  const ui = mountHooks(WordDialog, { initial: { ...file, preview: synthetic }, onApply, onClose: vi.fn() }, tree => {
    rowInputs(tree).forEach((input, index) => {
      if (input.props.ref) (input.props.ref as { current: unknown }).current = { focus: () => focus(index) };
    });
  });
  expect(rowInputs(ui.tree).map(input => input.props.value)).toEqual(["", ""]);
  ui.act(() => toggleDepartures(ui.tree));
  ui.act(() => enterQuota(rowInputs(ui.tree)[0], "0"));
  ui.act(() => enterQuota(rowInputs(ui.tree)[1], value));
  await confirmWord(ui.tree);
  ui.render();
  expect(onApply).not.toHaveBeenCalled();
  expect(focus).toHaveBeenCalledExactlyOnceWith(1);
  const alerts = findAll(ui.tree, node => node.props.role === "alert");
  expect(alerts).toHaveLength(1);
  expect(textOf(alerts[0])).toMatch(/entero.*0.*9999/);
  expect(rowInputs(ui.tree)[1].props).toMatchObject({ "aria-invalid": true, "aria-describedby": alerts[0].props.id });
  ui.act(() => toggleDepartures(ui.tree));
  expect(findAll(ui.tree, node => node.props.role === "alert")).toHaveLength(0);
  ui.act(() => (byName(ui.tree, "Incluye", "input").props.onChange as () => void)());
  await confirmWord(ui.tree);
  expect(onApply.mock.calls[0][0]).toEqual({ includes: synthetic.blocks.includes.data });
});

it("applies a quota only to new dates and never requires input for an existing date", async () => {
  const onApply = vi.fn();
  const initial = { ...file, preview: synthetic };
  const [existing, added] = synthetic.blocks.departures.data;
  const ui = mountHooks(WordDialog, { initial, current: { departures: [existing] }, onApply, onClose: vi.fn() });
  expect(textOf(ui.tree)).toContain("Solo se añaden fechas nuevas, en borrador. Escribe el cupo de cada salida.");
  ui.act(() => toggleDepartures(ui.tree));
  expect(rowInputs(ui.tree)).toHaveLength(1);
  expect(rowInputs(ui.tree)[0].props["aria-label"]).toMatch(/Cupo.*18 abr/);
  ui.act(() => enterQuota(byName(ui.tree, allQuota, "input"), "26"));
  ui.act(() => applyAll(ui.tree));
  await confirmWord(ui.tree);
  expect(onApply).toHaveBeenCalledWith({ departures: [{ ...existing, quota: 0 }, { ...added, quota: 26 }] }, initial);
});

it("guards Enter, rejects an invalid bulk change and clears quotas on another upload", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ data: synthetic })));
  const onApply = vi.fn();
  const onClose = vi.fn();
  const ui = mountHooks(WordDialog, { initial: { ...file, preview: synthetic }, onApply, onClose });
  ui.act(() => toggleDepartures(ui.tree));
  const bulk = () => byName(ui.tree, allQuota, "input");
  for (const input of [bulk(), ...rowInputs(ui.tree)]) {
    const preventDefault = vi.fn();
    (input.props.onKeyDown as (event: unknown) => void)({ key: "Enter", preventDefault });
    expect(preventDefault).toHaveBeenCalledOnce();
  }
  expect(onApply).not.toHaveBeenCalled();
  expect(onClose).not.toHaveBeenCalled();
  ui.act(() => enterQuota(rowInputs(ui.tree)[0], "12"));
  ui.act(() => enterQuota(bulk(), "10000"));
  ui.act(() => applyAll(ui.tree));
  expect(rowInputs(ui.tree)[0].props.value).toBe("12");
  expect(bulk().props["aria-invalid"]).toBe(true);
  const upload = byName(ui.tree, "Archivo Word", "input");
  await (upload.props.onChange as (event: unknown) => Promise<void>)({ currentTarget: { files: [new File(["x"], "otro.docx")] } });
  ui.render();
  expect(bulk().props.value).toBe("");
  expect(rowInputs(ui.tree).map(input => input.props.value)).toEqual(["", ""]);
  expect(findAll(ui.tree, node => node.props.role === "alert")).toHaveLength(0);
});

it("keeps long lists expandable in the dialog without a second scroll area", () => {
  const preview = readWord(internalFormat({ tourRows: Array.from({ length: 20 }, (_, i) => [`Paseo ${i + 1}`, "Por el valle", "USD 20"]) }));
  const ui = mountHooks(WordDialog, { initial: { ...file, preview }, onApply: vi.fn(), onClose: vi.fn() });
  const tours = findAll(ui.tree, (node) => node.type === "section" && textOf(node).includes("Paseo 20"))[0];
  expect(textOf(tours)).toContain("Tours opcionales (20)");
  const more = findAll(tours, (node) => node.type === "details")[0];
  expect(textOf(more)).toMatch(/Ver 17 más.*Paseo 4.*Paseo 20/);
  expect(textOf(more)).not.toContain("Paseo 3");
});

it("writes catalog and date notices as complete sentences", () => {
  expect(wordNotice({ code: "catalog_missing", field: "cities", message: "Sin coincidencia.", detail: "Alba, Brisa, Cielo" }))
    .toBe("Ciudades: no están en el catálogo: Alba, Brisa y Cielo.");
  expect(wordNotice({ code: "departure_year", row: 6, field: "date", message: "Otro año.", detail: "2028-01-01" }))
    .toBe("Fila 6: la salida pasa al año siguiente (1 ene. 2028). Comprueba el año.");
  expect(wordNotice({ code: "invalid", row: 2, field: "date", message: "Fecha inválida.", detail: "31 abril" }))
    .toBe("Fila 2, salida: fecha inválida: 31 abril.");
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
  expect(text).toMatch(/Fila \d+: el Word indica el regreso el .* y con los días de la cabecera sería el /);
  expect(text).not.toMatch(/Sitio:|Documento:|\. · |\d{4}-\d{2}-\d{2}/);
});

it("omits forbidden blocks and never submits them even when selecting all", async () => {
  const restricted = readWord(internalFormat(), { allowRates: false, allowDepartures: false });
  const onApply = vi.fn();
  const ui = mountHooks(WordDialog, { initial: { ...file, preview: restricted }, onApply, onClose: vi.fn() });
  expect(findAll(ui.tree, (node) => node.props.type === "checkbox").map((node) => node.props["aria-label"]))
    .toEqual(["Datos generales", "Itinerario", "Incluye", "No incluye", "Tours opcionales", "Requisitos y condiciones"]);
  expect(textOf(ui.tree)).not.toMatch(/plantilla CSV|tu rol/i);
  ui.act(() => (byName(ui.tree, "Seleccionar todos", "button").props.onClick as () => void)());
  await (byName(ui.tree, apply, "button").props.onClick as () => Promise<void>)();
  expect(Object.keys(onApply.mock.calls[0][0])).toEqual(["general", "itinerary", "includes", "excludes", "tours", "conditions"]);
});

it("selects departures without rate blocks when only departure access is granted", async () => {
  const preview = readWord(internalFormat(), { allowRates: false, allowDepartures: true, today: "2026-12-01" });
  const onApply = vi.fn();
  const ui = mountHooks(WordDialog, { initial: { ...file, preview }, onApply, onClose: vi.fn() });
  expect(findAll(ui.tree, (node) => node.props.type === "checkbox").map((node) => node.props["aria-label"]))
    .toEqual(["Datos generales", "Itinerario", "Incluye", "No incluye", "Salidas", "Tours opcionales", "Requisitos y condiciones"]);
  ui.act(() => (byName(ui.tree, "Seleccionar todos", "button").props.onClick as () => void)());
  ui.act(() => enterQuota(byName(ui.tree, allQuota, "input"), "15"));
  ui.act(() => applyAll(ui.tree));
  await confirmWord(ui.tree);
  const [selection, reviewedFile] = onApply.mock.calls[0];
  expect(Object.keys(selection)).toEqual(["general", "itinerary", "includes", "excludes", "departures", "tours", "conditions"]);
  expect(selection.departures).toEqual([
    { date: "2027-04-08", priceDouble: 500, quota: 15 },
    { date: "2027-04-18", priceDouble: 520, quota: 15 },
  ]);
  expect(reviewedFile.preview.blocks.departures.data[0]).toEqual({ date: "2027-04-08", priceDouble: 500 });
});

it("shows all prices when two departures share a date and the last one matches Word", () => {
  const [row] = synthetic.blocks.departures.data;
  const local = { departures: [{ ...row, priceDouble: 1673 }, row] };
  const ui = mountHooks(WordDialog, { current: local, initial: { ...file, preview: synthetic }, onApply: vi.fn(), onClose: vi.fn() });
  expect(textOf(ui.tree)).toContain(`Ya existen 2 · Se omite · precios actuales: USD 1,673 y USD ${row.priceDouble.toLocaleString("en-US")}`);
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

const shared = { id: "shared", name: "Paseo del lago", body: "", city: null, amount: null };
const rows = synthetic.blocks.departures.data.map((row, index) => ({ ...row, quota: index * 7 }));

function wordEditor() {
  vi.stubGlobal("window", new EventTarget());
  vi.stubGlobal("document", new EventTarget());
  const fields = new FormData();
  fields.set("origin", "Villa Coral");
  fields.append("useGlobalConditions", "off");
  fields.append("useGlobalConditions", "on");
  vi.stubGlobal("FormData", class { constructor() { return fields; } });
  let transition: unknown;
  vi.mocked(useTransition).mockReturnValue([false, (run) => { transition = run(); }]);
  const ui = mountHooks(Editor, {
    canEdit: true, canDelete: false, catalogs: {}, progress: {}, children: "Tablero",
    general: { id: "id", version: 7, mtpeCode: 845321, state: "borrador", countries: [], airlines: [], zones: [] },
    content: { itinerary: [], includes: { items: [] }, tours: { saved: [], shared: [shared], catalog: [] },
      prices: { rates: [], supplements: [], hotels: [], rateNotes: [], supplementNotes: [] }, departures: rows },
  } as unknown as Parameters<typeof Editor>[0]);
  const form = () => findAll(ui.tree, (node) => node.type === "form")[0].props;
  (form().ref as { current: object }).current = {};
  const click = (name: string) => ui.act(() => (byName(ui.tree, name, "button").props.onClick as () => void)());
  const block = (position: number) => findAll(ui.tree, (node) => node.props.position === position)[0].props;
  const review = () => {
    click("Importar Word");
    return findAll(ui.tree, (node) => node.type === WordDialog)[0].props as Parameters<typeof WordDialog>[0];
  };
  return { ui, block, click, review, async accept(selection: WordSelection) {
    await review().onApply(selection, { ...file, preview: synthetic });
    ui.act(() => {});
  }, async save(value = "") {
    (form().onSubmit as (event: object) => void)({ preventDefault: vi.fn(), nativeEvent: { submitter: { value } } });
    await transition;
    ui.act(() => {});
  } };
}

it("compares current edits, linked tours and existing departures", () => {
  const { ui, block, review } = wordEditor();
  const editing = block(6).editing as BlockEditing;
  const lists = [{ kind: "requisito", body: "Requisito local" }, { kind: "condicion", body: "Pago local" }];
  const tour = { name: "Ruta local", body: "", amount: 53 };
  ui.act(() => {
    editing.stage("tours", { rows: [tour] });
    editing.stage("lists", { rows: lists });
    editing.stage("rateNotes", { value: ["Tarifa local"] });
    editing.stage("supplementNotes", { value: ["Extra local"] });
  });
  const dialog = review();
  expect(dialog.current).toMatchObject({ general: { origin: "Villa Coral" }, useGlobalConditions: true,
    notes: [{ kind: "tarifa", body: "Tarifa local" }, { kind: "suplemento", body: "Extra local" }],
    tours: [{ ...tour, amount: "53" }, shared], conditions: lists, departures: synthetic.blocks.departures.data });
});

it("stages every reviewed block without replacing shared tours", async () => {
  const { ui, block, accept } = wordEditor();
  const editing = block(6).editing as BlockEditing;
  const lists = [{ kind: "incluye", body: "Local" }];
  ui.act(() => editing.stage("lists", { rows: lists }));
  const { general, itinerary, hotels, rates, includes, excludes, supplements, tours, conditions } = synthetic.blocks;
  const selection = { ...Object.fromEntries(Object.entries(synthetic.blocks).map(([key, block]) => [key, block.data])), departures: rows };
  const groups = { itinerary: itinerary.data, hotels: hotels.data, rates: rates.data, supplements: supplements.data,
    tours: tours.data, lists: [...includes.data, ...excludes.data, ...conditions.data] };
  const changes = { general: { title: general.data.title }, groups, notes: { rateNotes: ["Por noche"], supplementNotes: ["Por fecha"] }, departures: rows };
  vi.mocked(prepareWordBlocksAction).mockResolvedValueOnce(changes);
  await accept(selection);
  expect(prepareWordBlocksAction).toHaveBeenCalledWith(selection, lists);
  expect((block(6).editing as BlockEditing).isDirty("general")).toBe(true);
  expect(textOf(ui.tree)).toContain("2 salidas pendientes");
  expect(block(6).content).toMatchObject({ tours: { shared: [shared], saved: [{ name: tours.data[0].name }] },
    prices: { ...changes.notes, supplements: supplements.data.map(({ label, amount }) => ({ label, amount: String(amount) })) } });
  expect(block(8).importedConditions).toEqual(conditions.data.filter((row) => row.kind === "condicion").map(({ body }) => body));
  for (const [key, value] of Object.entries(groups)) expect(editing.draft(key as keyof typeof groups)).toEqual({ rows: value });
  expect(editing.draft("rateNotes")).toEqual({ value: changes.notes.rateNotes });
  expect(editing.draft("supplementNotes")).toEqual({ value: changes.notes.supplementNotes });
  expect(saveWordProgramGroupAction).not.toHaveBeenCalled();
  expect(saveWordDeparturesAction).not.toHaveBeenCalled();
});

it("can discard pending departures alone without saving or touching manual rows", async () => {
  const { ui, click, accept } = wordEditor();
  vi.mocked(prepareWordBlocksAction).mockResolvedValueOnce({ general: {}, groups: {}, departures: rows });
  await accept({ departures: rows });
  expect(textOf(ui.tree)).toMatch(/Cambios sin guardar.*2 salidas pendientes.*borrador.*con el cupo/);
  expect(textOf(ui.tree)).toContain(
    "Solo las fechas nuevas se crearán en borrador, con el cupo que escribiste.",
  );
  expect(findAll(ui.tree, (node) => node.props.hidden === true && textOf(node).includes("Descartar salidas pendientes"))).toHaveLength(0);
  const disabled = () => byName(ui.tree, "Guardar borrador", "button").props.disabled;
  expect(disabled()).toBe(false);
  click("Descartar salidas pendientes");
  expect(textOf(ui.tree)).not.toMatch(/Cambios sin guardar|salidas pendientes/);
  expect(disabled()).toBe(true);
  expect(saveWordDeparturesAction).not.toHaveBeenCalled();
});

it("keeps pending rows through a version conflict and sends them once on retry", async () => {
  vi.stubGlobal("location", { search: "?seccion=general" });
  vi.stubGlobal("requestAnimationFrame", vi.fn());
  const { ui, accept, save } = wordEditor();
  vi.mocked(prepareWordBlocksAction).mockResolvedValueOnce({ general: {}, groups: {}, departures: rows });
  await accept({ departures: rows });
  vi.mocked(saveWordDeparturesAction).mockResolvedValueOnce({ error: "conflict" })
    .mockResolvedValueOnce({ version: 10, created: 0, skipped: rows.map(({ date }) => ({ date, priceDiffers: true })) });
  await save();
  expect(textOf(ui.tree)).toContain("2 salidas pendientes");
  const resume = byName(ui.tree, "Volver a editar", "button").props.onClick as (event: object) => void;
  ui.act(() => resume({ currentTarget: { closest: () => null } }));
  expect(findAll(ui.tree, (node) => node.type === WordDialog)).toHaveLength(0);
  await save();
  expect(saveWordDeparturesAction).toHaveBeenCalledTimes(2);
  expect(textOf(ui.tree)).toContain("2 fechas ya existían y no se cambiaron. 2 tienen un precio distinto.");
  expect(textOf(ui.tree)).not.toContain("salidas pendientes");
});

it("confirms publication alongside the newly created departures", async () => {
  const { ui, accept, save } = wordEditor();
  vi.mocked(prepareWordBlocksAction).mockResolvedValueOnce({ general: {}, groups: {}, departures: rows });
  await accept({ departures: rows });
  vi.mocked(saveWordDeparturesAction).mockResolvedValueOnce({ version: 8, created: 2, skipped: [] });
  vi.mocked(setProgramState).mockResolvedValueOnce({ version: 9 });
  await save("publish");
  expect(textOf(ui.tree)).toContain("Programa publicado. Se crearon 2 salidas en borrador.");
});

it("retries departures after a failure and never repeats them after publication fails", async () => {
  const { ui, accept, save } = wordEditor();
  vi.mocked(prepareWordBlocksAction).mockResolvedValueOnce({ general: {}, groups: {}, departures: rows, notes: { rateNotes: ["Local"] } });
  await accept({ departures: rows, notes: synthetic.blocks.notes.data });
  vi.mocked(saveWordProgramGroupAction).mockResolvedValueOnce({ version: 8 });
  vi.mocked(saveWordDeparturesAction).mockResolvedValueOnce({ error: "validation" })
    .mockResolvedValueOnce({ version: 9, created: 1, skipped: [{ date: rows[1].date, priceDiffers: true }] });
  await save("publish");
  expect(saveWordDeparturesAction).toHaveBeenCalledExactlyOnceWith("id", 8, rows);
  expect(setProgramState).not.toHaveBeenCalled();
  expect(textOf(ui.tree)).toContain("2 salidas pendientes");
  vi.mocked(setProgramState).mockResolvedValueOnce({ error: "validation" }).mockResolvedValueOnce({ version: 10 });
  await save("publish");
  expect(saveWordProgramGroupAction).toHaveBeenCalledTimes(1);
  expect(saveWordDeparturesAction).toHaveBeenNthCalledWith(2, "id", 8, rows);
  expect(saveWordDeparturesAction).toHaveBeenCalledBefore(vi.mocked(setProgramState));
  expect(textOf(ui.tree)).toContain("Se creó 1 salida en borrador. 1 fecha ya existía y no se cambió. 1 tiene un precio distinto.");
  expect(textOf(ui.tree)).not.toContain("Programa publicado");
  expect(textOf(ui.tree)).not.toContain("salidas pendientes");
  expect(router.refresh).toHaveBeenCalledTimes(2);
  await save("publish");
  expect(setProgramState).toHaveBeenCalledTimes(2);
  expect(saveWordDeparturesAction).toHaveBeenCalledTimes(2);
});

it("returns the saved version and counts even when publication loses the connection", async () => {
  const departures = { version: 12, created: 2, skipped: [] };
  vi.mocked(saveWordDeparturesAction).mockResolvedValueOnce(departures);
  vi.mocked(setProgramState).mockRejectedValueOnce(new Error());
  const result = await saveEditor("id", 11, new FormData(), [], true, {}, [], [], false, rows);
  expect(result).toMatchObject({ version: 12, departures, error: "connection" });
});

it("retries only pending Word groups and inserts departures last with the resulting version", async () => {
  const drafts = { supplements: { rows: synthetic.blocks.supplements.data }, tours: { rows: synthetic.blocks.tours.data },
    rateNotes: { value: ["Por persona"] }, supplementNotes: { value: ["Por fecha"] } };
  const groups = ["supplements", "tours", "rateNotes", "supplementNotes"] as const;
  vi.mocked(saveWordProgramGroupAction).mockResolvedValueOnce({ version: 8 }).mockResolvedValueOnce({ error: "conflict" })
    .mockResolvedValueOnce({ version: 10 }).mockResolvedValueOnce({ version: 11 }).mockResolvedValueOnce({ version: 12 });
  const first = await saveEditor("id", 7, new FormData(), [...groups], false, drafts, [], [...groups], true, rows);
  expect(first).toMatchObject({ saved: ["supplements"], error: "conflict", failed: "tours" });
  expect(saveWordDeparturesAction).not.toHaveBeenCalled();
  const result = { version: 13, created: 1, skipped: [{ date: rows[0].date, priceDiffers: true }] };
  vi.mocked(saveWordDeparturesAction).mockResolvedValueOnce(result);
  const retry = await saveEditor("id", 9, new FormData(), groups.filter((key) => !first.saved.includes(key)), false, drafts, [], [...groups], true, rows);
  expect(saveWordProgramGroupAction).toHaveBeenNthCalledWith(4, "id", 10, "rateNotes", drafts.rateNotes.value, true);
  expect(saveWordProgramGroupAction).toHaveBeenNthCalledWith(5, "id", 11, "supplementNotes", drafts.supplementNotes.value, true);
  expect(saveWordDeparturesAction).toHaveBeenCalledExactlyOnceWith("id", 12, rows);
  expect(retry).toMatchObject({ version: 13, saved: groups.slice(1), departures: result });
  vi.clearAllMocks();
});

it("forwards confirmation, advances version by group and stops on stale writes", async () => {
  vi.mocked(saveWordProgramGroupAction).mockResolvedValueOnce({ version: 8 }).mockResolvedValueOnce({ error: "conflict" });
  const drafts = { lists: { rows: preview.blocks.includes.data }, rates: { rows: [{ label: "Simple", amount: 90 }] } };
  const result = await saveEditor("id", 7, new FormData(), ["lists", "rates"], false, drafts, [], ["lists", "rates"], true);
  expect(saveWordProgramGroupAction).toHaveBeenNthCalledWith(1, "id", 7, "lists", drafts.lists.rows, true);
  expect(saveWordProgramGroupAction).toHaveBeenNthCalledWith(2, "id", 8, "rates", drafts.rates.rows, true);
  expect(result).toMatchObject({ version: 8, saved: ["lists"], failed: "rates", error: "conflict" });
});
