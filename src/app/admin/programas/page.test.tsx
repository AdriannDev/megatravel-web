import { Children, isValidElement, useId, useRef, useState, useTransition, type ReactNode } from "react";
import { renderToReadableStream, renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { verifySession } from "../../../lib/auth/dal";
import { listPrograms, searchPrograms } from "../../../lib/content/editor";
import { SearchResults } from "../_shell/search";
import DeleteProgram, { CascadeCounts, removeProgram } from "./_programas/delete";
import NewProgram, { submitProgram } from "./_programas/new";
import { cloneProgramAction, confirmDelete, createProgram, previewDelete, searchProgramsAction } from "./actions";
import ProgramsPage from "./page";

const refresh = vi.fn();
const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh, replace }) }));
vi.mock("react", async (original) => {
  const react = await original<typeof import("react")>();
  return { ...react, useId: vi.fn(react.useId), useEffect: vi.fn(), useRef: vi.fn(react.useRef),
    useState: vi.fn(react.useState), useTransition: vi.fn(react.useTransition) };
});
vi.mock("../../../lib/auth/dal", () => ({ verifySession: vi.fn() }));
vi.mock("../../../lib/content/editor", () => ({ listPrograms: vi.fn(), searchPrograms: vi.fn() }));
vi.mock("./actions", async (actual) => ({
  ...(await actual<typeof import("./actions")>()), cloneProgramAction: vi.fn(), createProgram: vi.fn(), previewDelete: vi.fn(), confirmDelete: vi.fn(),
}));

const program = { id: "peru", mtpeCode: 10038, title: "Circuito Perú", zone: "Perú", cities: ["Cusco"], retirementLeadDays: 0 };
const confirmation = { counts: { departures: 3, program_rates: 0 }, token: "preview-token" };
const connection = "No pudimos confirmar el guardado. Revisa los datos actuales antes de reintentar";
const start = vi.fn((run: Parameters<ReturnType<typeof useTransition>[1]>[0]) => run());
afterEach(() => vi.unstubAllGlobals());

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(useTransition).mockReturnValue([false, start]);
  vi.mocked(listPrograms).mockResolvedValue([{
    ...program, state: "publicado", days: 8, nights: 7, countries: [{ name: "Perú", iso2: "PE" }], cardImage: null, cardPromotions: [],
    completeness: { blocks: [true, true, false, true, false, true, false, false, false], ready: 4, percentage: 44,
      sections: { general: "complete", departures: "complete", "media-resources": "empty", includes: "complete", itinerary: "empty",
        tables: "complete", optionals: "empty", passengers: "empty", "related-conditions": "partial" } },
    activeDepartures: 3, minPrice: 300,
  }]);
});

test.each([
  ["administrador", true], ["producto", true], ["marketing", false], ["ventas", false], ["reservas", false],
] as const)("renders the listing with the actions for %s", async (role, canEdit) => {
  vi.mocked(verifySession).mockResolvedValue({ userId: "user", role });
  const stream = await renderToReadableStream(<ProgramsPage searchParams={Promise.resolve({ nuevo: "" })} />);
  await stream.allReady;
  const html = await new Response(stream).text();
  expect(html).toContain("MTPE-10038");
  expect(html).toMatch(/4(?:<!-- -->)?\/9 bloques listos/);
  expect(html).toContain('href="/admin/programas/peru"');
  expect(html.includes('aria-label="Eliminar Circuito Perú"')).toBe(role === "administrador");
  expect(html.includes('id="nuevo-programa"')).toBe(canEdit);
  expect(html.includes('aria-label="Editar ficha de Circuito Perú"')).toBe(canEdit);
  expect(html.includes('aria-labelledby="titulo-alta"')).toBe(canEdit);
  expect(/<form\b[^>]*\bnovalidate=""/i.test(html)).toBe(canEdit);
  expect(html.includes("Solo lectura")).toBe(!canEdit);
});

test.each(["", "MTPE-10038", "10038"])("validates %j and submits numeric MTPE", async (code) => {
  const data = new FormData();
  for (const [name, value] of Object.entries({ mtpeCode: code, title: program.title, days: "2", nights: "0" })) data.set(name, value);
  const navigate = vi.fn();
  if (!code) {
    expect(await submitProgram(new FormData(), navigate)).toEqual({ field: "mtpeCode", message: "Completa este campo" });
    expect(createProgram).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
    return;
  }
  vi.mocked(createProgram).mockResolvedValueOnce({ error: "DUPLICATE_CODE" }).mockResolvedValueOnce({ id: program.id, mtpeCode: 10038, version: 1 });
  expect(await submitProgram(data, navigate)).toEqual({ field: "mtpeCode", message: "El código MTPE ya existe. Introduce otro código" });
  expect(createProgram).toHaveBeenCalledExactlyOnceWith({ mtpeCode: 10038, title: program.title, days: 2, nights: 0 });
  expect(navigate).not.toHaveBeenCalled();
  expect(data.get("mtpeCode")).toBe(code);
  await submitProgram(data, navigate);
  expect(navigate).toHaveBeenCalledExactlyOnceWith("/admin/programas/peru");
});

test.each([["creation", "success"], ["clone", "success"], ["creation", "error"], ["clone", "error"]] as const)(
  "handles %s dialog submission on %s", async (flow, outcome) => {
    const cloneId = flow === "clone" ? program.id : undefined;
    const data = new FormData();
    for (const [name, value] of Object.entries({ mtpeCode: "20001", title: program.title, days: "2", nights: "0" })) data.set(name, value);
    vi.stubGlobal("FormData", vi.fn(function () { return data; }));
    const dialog = { open: true, close() { this.open = false; } };
    const setError = vi.fn();
    vi.mocked(useRef).mockReturnValueOnce({ current: dialog });
    vi.mocked(useState).mockReturnValueOnce([null, setError]);
    replace.mockImplementationOnce(() => expect(dialog.open).toBe(false));
    vi.mocked(cloneId ? cloneProgramAction : createProgram).mockImplementationOnce(() =>
      outcome === "success" ? Promise.resolve({ id: "draft", mtpeCode: 20001, version: 1 }) : Promise.reject(new Error("offline")));
    const tree = NewProgram({ returnHref: "/admin/programas", cloneId });
    const formDialog = cloneId ? tree.props.children[1] : tree;
    formDialog.props.children[1].props.onSubmit({ preventDefault: vi.fn() });
    await start.mock.results[0].value;
    if (outcome === "success") {
      expect(replace).toHaveBeenCalledExactlyOnceWith("/admin/programas/draft");
    } else {
      expect(replace).not.toHaveBeenCalled();
      expect(dialog.open).toBe(true);
      expect(setError).toHaveBeenLastCalledWith({ message: connection });
    }
  },
);

test("previews every cascade count and submits its unchanged confirmation only when requested", async () => {
  vi.mocked(previewDelete).mockResolvedValue(confirmation);
  vi.mocked(confirmDelete).mockResolvedValue({ deleted: confirmation.counts });
  expect(await removeProgram(program.id)).toEqual(confirmation);
  expect(previewDelete).toHaveBeenCalledExactlyOnceWith("program", program.id);
  expect(confirmDelete).not.toHaveBeenCalled();
  expect(renderToStaticMarkup(<CascadeCounts counts={confirmation.counts} />)).toMatch(/Salidas<\/dt><dd>3<\/dd>.*Tarifas<\/dt><dd>0/);
  await removeProgram(program.id, confirmation);
  expect(confirmDelete).toHaveBeenCalledExactlyOnceWith("program", program.id, confirmation);
});

test.each([
  ["marketing", "MTPE-10038"], ["ventas", "10038"], ["reservas", "MTPE-10038"],
] as const)("lets %s search %s and open the program", async (role, query) => {
  vi.mocked(verifySession).mockResolvedValue({ userId: "user", role });
  vi.mocked(searchPrograms).mockResolvedValue([program]);
  const rows = await searchProgramsAction(query);
  expect(verifySession).toHaveBeenCalledOnce();
  expect(searchPrograms).toHaveBeenCalledExactlyOnceWith(query);
  expect(renderToStaticMarkup(<SearchResults rows={rows} close={vi.fn()} />)).toMatch(/href="\/admin\/programas\/peru"[^>]*>MTPE-10038 · Circuito Perú/);
});

type ButtonProps = { children?: ReactNode; onClick?: () => void };
function buttons(node: ReactNode): ButtonProps[] {
  return Children.toArray(node).flatMap((child) => isValidElement<ButtonProps>(child)
    ? child.type === "button" ? [child.props] : buttons(child.props.children) : []);
}

test("focuses Cancelar when the program deletion dialog opens", () => {
  const showModal = vi.fn();
  const focus = vi.fn();
  vi.mocked(useId).mockReturnValueOnce("delete");
  vi.mocked(useRef).mockReturnValueOnce({ current: { showModal } }).mockReturnValueOnce({ current: 0 }).mockReturnValueOnce({ current: { focus } });
  vi.mocked(useState).mockReturnValueOnce([undefined, vi.fn()]).mockReturnValueOnce(["", vi.fn()]);
  const [trigger, dialog] = DeleteProgram({ program }).props.children;
  expect(buttons(dialog).find(({ children }) => children === "Cancelar")).toMatchObject({ ref: { current: { focus } } });
  trigger.props.onClick({ currentTarget: { focus: vi.fn() } });
  expect(showModal).toHaveBeenCalledBefore(focus);
});

test("refreshes the list after an uncertain creation while keeping the form open", async () => {
  const data = new FormData();
  for (const [name, value] of Object.entries({ mtpeCode: "MTPE-10038", title: program.title, days: "2", nights: "0" })) data.set(name, value);
  vi.mocked(createProgram).mockRejectedValue(new Error("offline"));
  const error = await submitProgram(data, vi.fn());
  vi.stubGlobal("document", { getElementById: vi.fn() });
  vi.mocked(useRef).mockReturnValueOnce({ current: { close: vi.fn(), show: vi.fn() } });
  vi.mocked(useState).mockReturnValueOnce([error, vi.fn()]);
  const tree = NewProgram({ returnHref: "/admin/programas" });
  expect(renderToStaticMarkup(tree)).toContain(connection);
  buttons(tree).find(({ children }) => children === "Ver datos actuales")?.onClick?.();
  expect(refresh).toHaveBeenCalledOnce();
  expect(createProgram).toHaveBeenCalledOnce();
});

test("loads a fresh preview after an uncertain deletion", async () => {
  const updated = { counts: { departures: 4 }, token: "updated-preview" };
  vi.mocked(confirmDelete).mockRejectedValue(new Error("offline"));
  vi.mocked(previewDelete).mockResolvedValue(updated);
  await expect(removeProgram(program.id, confirmation)).resolves.toEqual({ error: "connection" });
  const setConfirmation = vi.fn();
  vi.mocked(useId).mockReturnValueOnce("delete");
  vi.mocked(useRef).mockReturnValueOnce({ current: { open: true } }).mockReturnValueOnce({ current: 0 });
  vi.mocked(useRef).mockReturnValueOnce({ current: null });
  vi.mocked(useState).mockReturnValueOnce([undefined, setConfirmation]).mockReturnValueOnce([connection, vi.fn()]);
  const tree = DeleteProgram({ program });
  expect(renderToStaticMarkup(tree)).toContain(connection);
  buttons(tree).find(({ children }) => children === "Ver datos actuales")?.onClick?.();
  await start.mock.results[0]?.value;
  expect(previewDelete).toHaveBeenCalledExactlyOnceWith("program", program.id);
  expect(setConfirmation).toHaveBeenLastCalledWith(updated);
  expect(confirmDelete).toHaveBeenCalledExactlyOnceWith("program", program.id, confirmation);
});
