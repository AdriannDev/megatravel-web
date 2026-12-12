import { general } from "./editor-fixtures";
import { Children, isValidElement, useId, useRef, useState, useTransition, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import { saveBlockAction, searchProgramsAction } from "../../actions";
import { BlockField } from "./block-5";
import Block7 from "./block-7";
import Block9 from "./block-9";
import OrderedSelection from "./ordered-selection";
import Editor, { saveEditor, type BlockEditing } from "./editor";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("react", { spy: true });
vi.mock("../../actions", () => ({ saveBlockAction: vi.fn(), searchProgramsAction: vi.fn(), updateProgram: vi.fn() }));

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

const related = { programs: [{ id: "valle", mtpeCode: 10039, title: "Valle Sagrado" }] };
const tours = {
  saved: [{ name: "City tour", body: "Visita guiada", amount: null }],
  catalog: [{ id: "museo", name: "Museo" }, { id: "mercado", name: "Mercado" }],
  shared: [{ id: "museo", name: "Museo", city: "Cusco", body: "Entrada incluida", amount: "35.50" }],
};

type Control = {
  children?: ReactNode;
  label?: string;
  "aria-label"?: string;
  "data-editor-group"?: string;
  disabled?: boolean;
  change?: (value: string) => void;
  changed?: (ids: string[]) => void;
  onClick?: () => void;
  onChange?: (event: { target: { value: string } }) => void;
  onSubmit?: (event: { preventDefault: () => void }) => void;
};

function elements(node: ReactNode): { type: unknown; props: Control }[] {
  return Children.toArray(node).flatMap((child) => isValidElement<Control>(child)
    ? [child, ...elements(child.props.children)] : []);
}

function edit(render: (editing: BlockEditing) => ReactNode) {
  let stateIndex = 0;
  let refIndex = 0;
  const state: unknown[] = [];
  const refs: { current: unknown }[] = [];
  vi.mocked<(initial: unknown) => [unknown, (next: unknown) => void]>(useState).mockImplementation((initial) => {
    const index = stateIndex++;
    if (index === state.length) state.push(typeof initial === "function" ? initial() : initial);
    return [state[index], (next) => { state[index] = next; }];
  });
  vi.mocked(useRef).mockImplementation((current) => refs[refIndex++] ??= { current });
  vi.mocked(useId).mockReturnValue("block");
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
  };
  const get = (type: unknown, label?: string, group?: string) => {
    stateIndex = 0;
    refIndex = 0;
    const tree = elements(render(editing));
    const scope = group ? elements(tree.find(({ props }) => props["data-editor-group"] === group)?.props.children) : tree;
    const control = scope.find((element) => element.type === type &&
      (label === undefined || [element.props.label, element.props["aria-label"], Children.toArray(element.props.children).join("")].includes(label)));
    if (!control) throw new Error(`Missing control: ${label ?? String(type)}`);
    return control.props;
  };
  return { get, save, start };
}

test("saves ordered shared tour references and keeps own tours separate", async () => {
  vi.mocked(saveBlockAction).mockResolvedValue({ version: 8 });
  const { get, save } = edit((editing) => Block7({ data: tours, editing }));

  expect(get("button", "Guardar cambios", "sharedTours").disabled).toBe(true);
  get(OrderedSelection).changed?.(["mercado", "museo"]);
  get("button", "Guardar cambios", "sharedTours").onClick?.();
  await save.mock.results[0]?.value;

  get(BlockField, "Nombre", "tours").change?.("  Caminata  ");
  get(BlockField, "Descripción", "tours").change?.("Guía local");
  get(BlockField, "Importe (opcional)", "tours").change?.("25,50");
  get("button", "Guardar cambios", "tours").onClick?.();
  await save.mock.results[1]?.value;

  expect(saveBlockAction).toHaveBeenNthCalledWith(1, general.id, 7, "sharedTours", ["mercado", "museo"]);
  expect(saveBlockAction).toHaveBeenNthCalledWith(2, general.id, 7, "tours", [
    { name: "Caminata", body: "Guía local", amount: 25.5 },
  ]);
});

test("adds a program found by MTPE and saves the reordered related collection", async () => {
  vi.mocked(saveBlockAction).mockResolvedValue({ version: 8 });
  vi.mocked(searchProgramsAction).mockResolvedValue([
    { id: "lago", mtpeCode: 10040, title: "Lago Titicaca", zone: null, cities: [] },
  ]);
  const { get, save, start } = edit((editing) => Block9({ data: related, owner: general.id, editing }));

  get("input").onChange?.({ target: { value: "10040" } });
  get("form").onSubmit?.({ preventDefault: vi.fn() });
  await start.mock.results[0]?.value;
  get("button", "Añadir MTPE-10040 · Lago Titicaca").onClick?.();
  get("button", "Subir MTPE-10040").onClick?.();
  get("button", "Guardar cambios", "related").onClick?.();
  await save.mock.results[0]?.value;

  expect(searchProgramsAction).toHaveBeenCalledExactlyOnceWith("MTPE-10040");
  expect(saveBlockAction).toHaveBeenCalledExactlyOnceWith(general.id, 7, "related", ["lago", "valle"]);
});

test("shows saved tours and related content without editing controls in read-only mode", () => {
  const markup = renderToStaticMarkup(<>
    <Block7 data={tours} />
    <Block9 data={related} owner={general.id} />
  </>);

  for (const value of ["City tour", "Visita guiada", "MTPE-10039", "Valle Sagrado", "Museo", "Entrada incluida", "Cusco"]) expect(markup).toContain(value);
  expect(markup).not.toContain("Mercado");
  expect(markup).not.toMatch(/<(button|input|select|textarea)\b/);
});

test.each([true, false])("shows the passenger experiences notice with canEdit=%s", (canEdit) => {
  const markup = renderToStaticMarkup(<Editor general={general} canEdit={canEdit} canDelete={false} catalogs={{}} progress={{ blocks: [], ready: 0 }}
    content={{ tours, related, includes: { items: [], embedUrl: null, defaultConditions: [], useGlobalConditions: false }, itinerary: [],
      prices: { hotels: [], rates: [], supplements: [], hotelNotes: [], rateNotes: [], supplementNotes: [], categories: [] } }}>{null}</Editor>);
  const block = markup.match(/id="bloque-8"[^>]*>[^]*?<\/section>/)?.[0];

  expect(block).toContain("Experiencias de pasajeros");
  expect(block).toContain("Incompleto");
  expect(block).toContain("Llega con la Biblioteca Visual");
  expect(block).not.toMatch(/<(button|input|select|textarea)\b/);
});
