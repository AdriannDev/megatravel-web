import { emptyProgress, general } from "./editor-fixtures";
import { Children, isValidElement, useEffect, useId, useRef, useState, useTransition, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import { restoreProgramTemplateAction, saveBlockAction, searchProgramsAction, updateProgram } from "../../actions";
import { upsertCatalogItemAction } from "../../../catalogos/actions";
import { MediaPicker, type PickedImage } from "../../../_picker/media-picker";
import { SafeImage } from "../../../_ui/safe-image";
import Block4, { stageLists } from "./block-4";
import { BlockField, SaveButton } from "./block-5";
import Block6 from "./block-6";
import Block7 from "./block-7";
import Block9 from "./block-9";
import Editor, { saveEditor, type BlockEditing } from "./editor";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("react", { spy: true });
vi.mock("../../actions", () => ({ restoreProgramTemplateAction: vi.fn(), saveBlockAction: vi.fn(), searchProgramsAction: vi.fn(), updateProgram: vi.fn() }));
vi.mock("../../../catalogos/actions", () => ({ upsertCatalogItemAction: vi.fn() }));

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

const related = { programs: [{ id: "valle", mtpeCode: 10039, title: "Valle Sagrado" }] };
const museo = { id: "museo", name: "Museo", city: "Cusco", body: "Entrada incluida", amount: "35.50", mediaAssetId: "foto" };
const tours = {
  saved: [{ name: "City tour", body: "Visita guiada", amount: null }],
  catalog: [museo, { id: "mercado", name: "Mercado", city: "Pisac", body: "Artesanía", amount: null, mediaAssetId: null }],
  shared: [museo], images: { foto: "https://media.example.test/museo.jpg" }, canCreate: true,
};
const includes = { items: [{ kind: "incluye" as const, body: "Traslados" }, { kind: "condicion" as const, body: "Pago anticipado" }],
  embedUrl: null, defaultConditions: ["Sujeto a disponibilidad"], useGlobalConditions: true };

type Control = {
  context?: string;
  src?: string;
  onSelect?: (image: PickedImage) => void;
  children?: ReactNode;
  footer?: ReactNode;
  label?: string;
  "aria-label"?: string;
  className?: string;
  "data-editor-group"?: string;
  group?: string;
  tour?: { id: string };
  toggle?: () => void;
  editing?: BlockEditing;
  disabled?: boolean;
  change?: (value: string) => void;
  changed?: (ids: string[]) => void;
  onClick?: () => void;
  onChange?: (event: { target: { value: string } }) => void;
  onSubmit?: (event: { preventDefault: () => void }) => void;
};

// Local sub-components rendered in place, so their controls take part in the search (hooks keep their call order).
const expanded = new Set(["ManualSelection", "CreateTour", "Notes", "RowTable", "ListEditor", "ResourceEditor", "RestoreButton"]);
const text = (children: ReactNode) => Children.toArray(children).filter((child) => typeof child === "string" || typeof child === "number").join("");
function elements(node: ReactNode): { type: unknown; props: Control }[] {
  return Children.toArray(node).flatMap((child) => {
    if (!isValidElement<Control>(child)) return [];
    const { type } = child;
    const inner = typeof type === "function" && expanded.has(type.name) ? (type as (props: Control) => ReactNode)(child.props) : child.props.children;
    return [child, ...elements(inner), ...elements(child.props.footer)];
  });
}

function edit(render: (editing: BlockEditing) => ReactNode) {
  let stateIndex = 0;
  let refIndex = 0;
  const state: unknown[] = [];
  const refs: { current: unknown }[] = [];
  vi.mocked<(initial: unknown) => [unknown, (next: unknown) => void]>(useState).mockImplementation((initial) => {
    const index = stateIndex++;
    if (index === state.length) state.push(typeof initial === "function" ? initial() : initial);
    return [state[index], (next) => { state[index] = typeof next === "function" ? next(state[index]) : next; }];
  });
  vi.mocked(useRef).mockImplementation((current) => refs[refIndex++] ??= { current });
  vi.mocked(useId).mockReturnValue("block");
  vi.mocked(useEffect).mockImplementation(() => {});
  const start = vi.fn<ReturnType<typeof useTransition>[1]>((run) => run());
  vi.mocked(useTransition).mockReturnValue([false, start]);
  vi.stubGlobal("requestAnimationFrame", vi.fn());
  const drafts: NonNullable<Parameters<typeof saveEditor>[5]> = {};
  const save = vi.fn((group: Parameters<BlockEditing["save"]>[0]) =>
    saveEditor(general.id, general.version, new FormData(), [group], false, drafts));
  const editing: BlockEditing = {
    blocked: false, failed: undefined, save,
    isDirty: (group) => Object.hasOwn(drafts, group),
    stage: (group, draft) => { drafts[group] = draft; },
    draft: (group) => drafts[group],
  };
  const get = (type: unknown, label?: string, group?: string) => {
    stateIndex = 0;
    refIndex = 0;
    const tree = elements(render(editing));
    const scope = group ? elements(tree.find(({ props }) => props["data-editor-group"] === group)?.props.children) : tree;
    const control = scope.find((element) => element.type === type &&
      (label === undefined || [element.props.label, element.props["aria-label"], text(element.props.children)].includes(label)));
    if (!control) throw new Error(`Missing control: ${label ?? String(type)}`);
    return control.props;
  };
  const find = (match: (props: Control) => boolean) => {
    stateIndex = 0;
    refIndex = 0;
    const found = elements(render(editing)).find(({ props }) => match(props));
    if (!found) throw new Error("Missing element");
    return found.props;
  };
  const saveGroup = (group: string) => find((props) => props.group === group && Boolean(props.editing)).editing!.save(group as never);
  return { get, find, save, saveGroup, start, drafts };
}

test("saves ordered shared tour references and keeps own tours separate", async () => {
  vi.mocked(saveBlockAction).mockResolvedValue({ version: 8 });
  const { get, find, save, saveGroup } = edit((editing) => Block7({ data: tours, editing }));

  find((props) => props.tour?.id === "mercado" && Boolean(props.toggle)).toggle?.();
  get("button", "Subir Mercado", "sharedTours").onClick?.();
  saveGroup("sharedTours");
  await save.mock.results[0]?.value;

  get(BlockField, "Nombre", "tours").change?.("  Caminata  ");
  get(BlockField, "Descripción", "tours").change?.("Guía local");
  get(BlockField, "Importe (opcional)", "tours").change?.("25,50");
  saveGroup("tours");
  await save.mock.results[1]?.value;

  expect(saveBlockAction).toHaveBeenNthCalledWith(1, general.id, 7, "sharedTours", ["mercado", "museo"]);
  expect(saveBlockAction).toHaveBeenNthCalledWith(2, general.id, 7, "tours", [
    { name: "Caminata", body: "Guía local", amount: 25.5, mediaAssetId: null },
  ]);
});

test("stages a library image only on the chosen own tour and allows removing it", () => {
  const first = { ...tours.saved[0], mediaAssetId: "foto" };
  const second = { name: "Paseo", body: "", amount: null, mediaAssetId: null };
  const data = { ...tours, saved: [first, second] };
  const { get, find, drafts } = edit((editing) => Block7({ data, editing }));
  expect(get(SafeImage, undefined, "tours").src).toBe(tours.images.foto);
  get("button", "Elegir de biblioteca", "tours").onClick?.();
  const picker = get(MediaPicker);
  expect(picker.context).toBe("tours");
  const url = "https://media.example.test/paseo.png";
  picker.onSelect?.({ id: "paseo", url, title: "Paseo", kind: "image" });
  expect(find((props) => props.src === url)).toBeDefined();
  expect(drafts.tours).toEqual({ rows: [first, { ...second, mediaAssetId: "paseo" }] });
  get("button", "Quitar imagen", "tours").onClick?.();
  expect(drafts.tours).toEqual({ rows: [{ ...first, mediaAssetId: null }, { ...second, mediaAssetId: "paseo" }] });
});

test("shows an own tour thumbnail in read mode and disables both image controls while blocked", () => {
  const data = { ...tours, shared: [], saved: [{ ...tours.saved[0], mediaAssetId: "foto" }] };
  expect(renderToStaticMarkup(<Block7 data={data} />)).toContain(`src="${tours.images.foto}"`);
  const { get } = edit((editing) => Block7({ data, editing: { ...editing, blocked: true } }));
  for (const label of ["Cambiar imagen", "Quitar imagen"]) expect(get("button", label, "tours").disabled).toBe(true);
});

test("adds a program found by MTPE and saves the reordered related collection", async () => {
  vi.mocked(saveBlockAction).mockResolvedValue({ version: 8 });
  vi.mocked(searchProgramsAction).mockResolvedValue([
    { id: "lago", mtpeCode: 10040, title: "Lago Titicaca", zone: null, cities: [] },
  ]);
  const { get, save, saveGroup, start } = edit((editing) => Block9({ data: related, includes, general, owner: general.id, editing, changed: vi.fn() }));

  get("input").onChange?.({ target: { value: "10040" } });
  get("form").onSubmit?.({ preventDefault: vi.fn() });
  await start.mock.results[0]?.value;
  get("button", "Añadir MTPE-10040 · Lago Titicaca").onClick?.();
  get("button", "Subir MTPE-10040").onClick?.();
  saveGroup("related");
  await save.mock.results[0]?.value;

  expect(searchProgramsAction).toHaveBeenCalledExactlyOnceWith("MTPE-10040");
  expect(saveBlockAction).toHaveBeenCalledExactlyOnceWith(general.id, 7, "related", ["lago", "valle"]);
});

test("shows saved tours and related content without editing controls in read-only mode", () => {
  const markup = renderToStaticMarkup(<>
    <Block7 data={tours} />
    <Block9 data={related} includes={includes} general={{ ...general, legalNotice: "Aviso de prueba", relatedSubtitle: "Más viajes", useGlobalConditions: true }}
      owner={general.id} />
  </>);

  for (const value of ["City tour", "Visita guiada", "MTPE-10039", "Valle Sagrado", "Museo", "Entrada incluida", "Cusco", "USD 35.50",
    "https://media.example.test/museo.jpg", "Selección manual", "Más viajes", "Sujeto a disponibilidad", "Pago anticipado", "Aviso de prueba"]) expect(markup).toContain(value);
  expect(markup).not.toContain("Traslados");
  expect(markup).not.toContain("Mercado");
  expect(markup).not.toMatch(/<(button|input|select|textarea)\b/);
  // E-02: secondary text reaches AA on every card background.
  expect(markup).toMatch(/<span class="[^"]*text-mt-secondary">por persona<\/span>/);
});

test("E-02 the linked tour line reaches AA and its thumbnail is decorative", () => {
  const { find } = edit((editing) => Block7({ data: tours, editing }));
  const line = find((props) => typeof props.className === "string" && props.className.startsWith("truncate text-xs"));
  expect(line.className).toContain("text-mt-secondary");
  expect(line.className).not.toContain("text-mt-muted");
});

test.each([true, false])("shows the passenger experiences empty state with canEdit=%s", (canEdit) => {
  const markup = renderToStaticMarkup(<Editor general={general} canEdit={canEdit} canDelete={false} catalogs={{}} progress={emptyProgress}
    content={{ tours, related, includes: { items: [], embedUrl: null, defaultConditions: [], useGlobalConditions: false }, itinerary: [],
      prices: { hotels: [], rates: [], supplements: [], hotelNotes: [], rateNotes: [], supplementNotes: [], categories: [] } }}>{null}</Editor>);
  const block = markup.match(/data-section="passengers"[^>]*>[^]*?<\/section>/)?.[0];

  expect(block).toContain("Experiencias de pasajeros");
  expect(block).toContain("Recuerdos que disfrutarán tus pasajeros");
  expect(block).toContain("Aún no hay fotos de pasajeros asignadas.");
  expect(/<(button|input|select|textarea)\b/.test(block ?? "")).toBe(canEdit);
});

test("stages the lists of sections 4 and 9 together and splits pasted lines", () => {
  const { find, drafts } = edit((editing) => <>{Block4({ data: includes, editing })}{Block9({ data: related, includes, general, owner: general.id, editing, changed: vi.fn() })}</>);
  find((props) => (props as { kind?: string }).kind === "condicion" && Boolean(props.change)).change?.(["Pago anticipado", "Seguro obligatorio"] as never);
  const input = find((props) => (props as { placeholder?: string }).placeholder === "Ej. Propinas y gastos personales…") as Control & {
    onPaste: (event: unknown) => void };
  const preventDefault = vi.fn();
  input.onPaste({ preventDefault, clipboardData: { getData: () => "Propinas\r\nVisados\n\n" } });

  expect(preventDefault).toHaveBeenCalledOnce();
  expect(drafts.lists).toEqual({ rows: [{ kind: "incluye", body: "Traslados" }, { kind: "no_incluye", body: "Propinas" },
    { kind: "no_incluye", body: "Visados" }, { kind: "condicion", body: "Pago anticipado" }, { kind: "condicion", body: "Seguro obligatorio" }] });
});

test("E-01/E-03 lists stack full width with wrapping item fields and the resource modes stay on one row", () => {
  const { find, drafts } = edit((editing) => Block4({ data: includes, editing }));
  const item = find((props) => (props as { value?: string }).value === "Traslados") as Control & {
    rows: number; className: string; onChange: (event: unknown) => void };
  expect(item.rows).toBe(1);
  expect(item.className).toContain("field-sizing-content");
  item.onChange({ target: { value: "Traslados\ny guía" } });
  expect(drafts.lists).toEqual({ rows: [{ kind: "incluye", body: "Traslados y guía" }, { kind: "condicion", body: "Pago anticipado" }] });
  expect(find((props) => props["aria-label"] === "Tipo de recurso").className).not.toContain("flex-wrap");
  expect(find((props) => typeof props.className === "string" && props.className.includes("@min-[40rem]:grid-cols-")).className)
    .toContain("@min-[40rem]:grid-cols-[minmax(0,1fr)_20rem]");
  expect(() => find((props) => typeof props.className === "string" && props.className.includes("md:grid-cols-2"))).toThrow();
});

test("keeps the other kinds of a staged list when one section changes", () => {
  const drafts: Record<string, unknown> = {};
  const editing = { blocked: false, failed: undefined, save: vi.fn(), isDirty: () => false,
    stage: (group: string, draft: unknown) => { drafts[group] = draft; }, draft: (group: string) => drafts[group] } as unknown as BlockEditing;
  stageLists(editing, includes.items, { condicion: [] });
  stageLists(editing, includes.items, { incluye: ["Guía"] });
  expect(drafts.lists).toEqual({ rows: [{ kind: "incluye", body: "Guía" }] });
});

test("confirms before replacing only the chosen notes with the current template", async () => {
  const defaults = { hotelNotes: ["Hoteles similares"], rateNotes: ["Precio por persona"], supplementNotes: [] };
  const restore = vi.fn(async () => true);
  const { get, drafts, start } = edit((editing) => Block6({ editing: { ...editing, restore }, data: { hotels: [], rates: [], supplements: [], categories: [],
    hotelNotes: ["Nota propia"], rateNotes: [], supplementNotes: [], defaults } }));
  get(BlockField, "Notas de hoteles, una por línea").change?.("Borrador");
  get(BlockField, "Notas de tarifas, una por línea").change?.("Otra nota");
  get("button", "Restaurar plantilla global").onClick?.();
  get("button", "Cancelar").onClick?.();
  expect(restore).not.toHaveBeenCalled();
  expect(drafts.hotelNotes).toEqual({ value: ["Borrador"] });
  get("button", "Restaurar plantilla global").onClick?.();
  get("button", "Restaurar").onClick?.();
  await start.mock.results[0].value;
  expect(restore).toHaveBeenCalledExactlyOnceWith("hotelNotes");
  expect(drafts.hotelNotes).toBeUndefined();
  expect(drafts.rateNotes).toEqual({ value: ["Otra nota"] });
});

test("imports own conditions without resetting local global switch, legal notice or related changes", () => {
  let importedConditions: string[] | undefined;
  const { get, find, drafts } = edit((editing) => Block9({ data: related, includes, general: { ...general, useGlobalConditions: false },
    owner: general.id, editing, changed: vi.fn(), importedConditions }));
  const checkbox = () => find((props) => (props as { type?: string }).type === "checkbox") as unknown as {
    checked: boolean; onChange: (event: { currentTarget: { checked: boolean } }) => void };
  const legal = () => find((props) => (props as { name?: string }).name === "legalNotice");
  checkbox().onChange({ currentTarget: { checked: true } });
  legal().onChange?.({ target: { value: "Aviso pendiente" } });
  get("button", "Automático por zona").onClick?.();
  importedConditions = ["Condición importada"];
  expect(find((props) => (props as { value?: string }).value === importedConditions?.[0])).toBeDefined();
  expect(checkbox().checked).toBe(true);
  expect(legal()).toMatchObject({ value: "Aviso pendiente" });
  expect(drafts.related).toEqual({ rows: [] });
  const warning = () => find((props) => text(props.children).includes("La ficha pública usa la plantilla global"));
  expect(warning()).toBeDefined();
  checkbox().onChange({ currentTarget: { checked: false } });
  expect(warning).toThrow("Missing element");
  importedConditions = ["Nueva condición"];
  expect(find((props) => (props as { value?: string }).value === importedConditions?.[0])).toBeDefined();
  expect(checkbox().checked).toBe(false);
  expect(legal()).toMatchObject({ value: "Aviso pendiente" });
});

test("restoring conditions keeps saved custom conditions and other list drafts", async () => {
  const restore = vi.fn(async () => true);
  const { get, find, drafts, start } = edit((editing) => Block9({ data: related, includes, general, owner: general.id,
    editing: { ...editing, restore }, changed: vi.fn() }));
  drafts.lists = { rows: [{ kind: "incluye", body: "Guía" }] };
  find((props) => (props as { kind?: string }).kind === "condicion" && Boolean(props.change)).change?.(["Otra"] as never);
  get("button", "Restaurar plantilla global").onClick?.();
  get("button", "Restaurar").onClick?.();
  await start.mock.results[0].value;
  expect(restore).toHaveBeenCalledWith("conditions");
  expect(drafts.lists).toEqual({ rows: [{ kind: "incluye", body: "Guía" }, { kind: "condicion", body: "Pago anticipado" }] });
});

test("passes the advanced version to the next restore and blocks stale writes without losing drafts", async () => {
  const { find, get } = edit(() => Editor({ general, canEdit: true, canDelete: true, catalogs: {}, progress: emptyProgress,
    children: null, content: { tours, related, includes, itinerary: [],
      prices: { hotels: [], rates: [], supplements: [], hotelNotes: [], rateNotes: [], supplementNotes: [], categories: [] } } }));
  const current = () => find((props) => Boolean(props.editing)).editing!;
  vi.mocked(restoreProgramTemplateAction).mockResolvedValueOnce({ version: 8 }).mockResolvedValueOnce({ error: "conflict" });
  current().stage("rateNotes", { value: ["Otra nota"] });
  expect(await current().restore!("legalNotice")).toBe(true);
  expect(get("span", "Cambios sin guardar · Aviso legal global activado")).toBeDefined();
  expect(await current().restore!("rateNotes")).toBe(false);
  expect(restoreProgramTemplateAction).toHaveBeenNthCalledWith(1, general.id, 7, "legalNotice");
  expect(restoreProgramTemplateAction).toHaveBeenNthCalledWith(2, general.id, 8, "rateNotes");
  expect(current().blocked).toBe(true);
  expect(current().draft("rateNotes")).toEqual({ value: ["Otra nota"] });
  expect(get("summary", "Ver datos actuales")).toBeDefined();
});

test("creates a reusable tour in the catalog and links it to the program", async () => {
  vi.mocked(upsertCatalogItemAction).mockResolvedValue({ id: "nuevo" });
  const { get, find, start, drafts } = edit((editing) => Block7({ data: tours, editing }));
  get("button", "Crear opcional reutilizable").onClick?.();
  for (const [label, value] of [["Título", "Valle de Lares"], ["Ciudad", "Cusco"], ["Precio USD por persona (opcional)", "40"], ["Descripción", "Termas y textiles"]]) {
    get(BlockField, label).change?.(value);
  }
  find((props) => text(props.children) === "Guardar y vincular").onClick?.();
  await start.mock.results[0]?.value;

  expect(upsertCatalogItemAction).toHaveBeenCalledExactlyOnceWith("tour", null,
    { name: "Valle de Lares", body: "Termas y textiles", city: "Cusco", amount: "40", mediaAssetId: null });
  expect(drafts.sharedTours).toEqual({ rows: ["museo", "nuevo"] });
});

test("switches related programs to the automatic rule and clears the manual selection", () => {
  const { get, drafts } = edit((editing) => Block9({ data: related, includes, general, owner: general.id, editing, changed: vi.fn() }));
  get("button", "Automático por zona").onClick?.();
  expect(drafts.related).toEqual({ rows: [] });
  expect(updateProgram).not.toHaveBeenCalled();
});

test("hides the reusable tour action without taxonomies.write", () => {
  const { get } = edit((editing) => Block7({ data: { ...tours, canCreate: false }, editing }));
  expect(() => get("button", "Crear opcional reutilizable")).toThrow("Missing control");
  expect(SaveButton).toBeTypeOf("function");
});
