import { redirect } from "next/navigation";
import { Children, isValidElement, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useTransition, type ComponentProps, type ReactNode } from "react";
import { renderToReadableStream, renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { verifySession } from "../../lib/auth/dal";
import { indicators, listDepartures, listPromotions, type BoardRow, type Tab } from "../../lib/content/board";
import { retirementDate } from "../../lib/content/rules";
import { DuplicateDeparture, QuickAdd } from "./_inicio/alta";
import { BoardTabs } from "./_inicio/controles";
import { InlineEdit } from "./_inicio/edicion";
import { BatchDialog } from "./_inicio/lote";
import { DepartureList } from "./_inicio/salidas";
import { metadata } from "./layout";
import { logout } from "./login/actions";
import AdminPage from "./page";
import { searchProgramsAction, updateDeparture, updateQuota } from "./programas/actions";
import * as salidas from "./salidas/actions";
const { setDepartureStateAction } = salidas;

const refresh = vi.fn();
vi.mock("react", async (original) => {
  const react = await original<typeof import("react")>();
  return { ...react, useEffect: vi.fn(react.useEffect), useId: vi.fn(react.useId), useLayoutEffect: vi.fn(react.useLayoutEffect), useMemo: vi.fn(react.useMemo),
    useRef: vi.fn(react.useRef), useState: vi.fn(react.useState), useTransition: vi.fn(react.useTransition) };
});

vi.mock("next/font/google", () => ({ DM_Sans: () => ({ variable: "" }), Manrope: () => ({ variable: "" }) }));
vi.mock("../../lib/auth/dal", () => ({ verifySession: vi.fn() }));
vi.mock("../../lib/content/board", () => ({
  TABS: ["publicadas", "proximas", "borradores", "retiradas", "agotadas", "todas"],
  indicators: vi.fn(), listDepartures: vi.fn(), listPromotions: vi.fn(),
}));
vi.mock("./salidas/actions", () => ({
  assignPromotionAction: vi.fn(), setDepartureStateAction: vi.fn(), updateQuotasAction: vi.fn(),
  retireDeparturesAction: vi.fn(), previewDeleteDeparturesAction: vi.fn(), deleteDeparturesAction: vi.fn(), createDeparturesAction: vi.fn(),
}));
vi.mock("./login/actions", () => ({ logout: vi.fn() }));
vi.mock("./programas/actions", () => ({
  updateDeparture: vi.fn(), updateQuota: vi.fn(), searchProgramsAction: vi.fn(),
}));
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()), useRouter: () => ({ push: vi.fn(), refresh }),
}));

const counts = { programs: 1, publishedPrograms: 1, published: 1, retiringSoon: 1, soldOut: 1,
  tabCounts: { publicadas: 1, proximas: 1, borradores: 0, retiradas: 0, agotadas: 1, todas: 1 } };
const row: BoardRow = {
  id: "departure", version: 1, date: "2027-03-13", retirementDate: "2027-03-06", retirementLeadDays: 7, state: "publicado",
  priceCondition: "Por persona en habitación doble", priority: 2,
  quota: 0, quotaVisible: true, initialQuota: 12, lastSeats: false, lastSeatsSource: null, lastSeatsThreshold: 3, opState: null,
  priceDouble: 1595, pricePrevious: null, promotion: null,
  program: { id: "program", mtpeCode: 10038, title: "Europa clásica", zoneId: "zone", zone: "Europa", destination: null, days: 8, nights: 7 },
};
const page = (tab?: Tab) => AdminPage({ searchParams: Promise.resolve({ tab }) });
const html = async (tab?: Tab) => new Response(await renderToReadableStream(await page(tab))).text();

beforeEach(() => {
  vi.mocked(verifySession).mockResolvedValue({ userId: "user", role: "marketing" });
  vi.mocked(indicators).mockResolvedValue(counts);
  vi.mocked(listDepartures).mockResolvedValue([row]);
  vi.mocked(listPromotions).mockResolvedValue([{ id: "promo", label: "Temporada", color: "#112233", startsOn: "2027-01-01", endsOn: "2027-12-31" }]);
});
afterEach(() => { vi.resetAllMocks(); vi.unstubAllGlobals(); });

test.each(["marketing", "ventas", "reservas"] as const)("shows Inicio in read-only mode for %s", async (role) => {
  vi.mocked(verifySession).mockResolvedValue({ userId: "user", role });
  const markup = await html();

  expect(verifySession).toHaveBeenCalledOnce();
  expect(markup).toContain("Solo lectura");
  expect(markup).toContain('<option value="promo">Temporada</option>');
  expect(markup).toContain("oculta en la web");
  expect(markup).toContain('href="/admin/programas/program"');
  expect(markup).not.toMatch(/origen|type="checkbox"|aria-label="Editar |>Revisar|>Duplicar|>Eliminar|>Añadir/iu);
  expect((await page()).props.children).toContainEqual(
    expect.objectContaining({ type: "form", props: expect.objectContaining({ action: logout }) }),
  );
});

test.each(["producto", "administrador"] as const)("enables inline controls for %s and blocks last seats when quota is zero", async (role) => {
  vi.mocked(verifySession).mockResolvedValue({ userId: "user", role });
  const markup = await html();

  expect(markup).not.toContain("Solo lectura");
  expect(markup).toMatch(/aria-label="Editar Precio desde, MTPE-10038,/u);
  expect(markup).toMatch(/aria-label="Editar Últimas plazas, MTPE-10038,[^"]+"[^>]*disabled/u);
  expect(markup).toContain("0 · oculta en la web");
  expect(markup).toContain("Últimas plazas requiere un cupo mayor que cero");
  expect(markup).not.toMatch(/Revisar cupo|Cupos por revisar|Confirmar cupos|Cupo y revisión/u);
});

test("activates the retiring departures tab when clicking its indicator", async () => {
  const activate = vi.fn<(tab: Tab) => void>();
  const [indicators] = BoardTabs({ tab: "publicadas", counts, activate }).props.children;
  const indicator = Children.toArray(indicators.props.children).find((child) =>
    isValidElement(child) && child.type === "button" && renderToStaticMarkup(child).includes("Próximas a retirarse"));
  if (!isValidElement<{ onClick: () => void }>(indicator)) throw new Error("Missing indicator");

  indicator.props.onClick();
  expect(activate).toHaveBeenCalledWith("proximas");
  expect(await html(activate.mock.calls[0][0])).toMatch(/id="salidas-proximas"[^>]*aria-selected="true"/);
});

test("renders the formatted MTPE and minimum price in the grouped heading", () => {
  const markup = renderToStaticMarkup(<DepartureList results={[{ program: row.program, minPrice: 980, rows: [row] }]} />);
  expect(markup).toMatch(/<summary[^>]*>.*MTPE-10038.*1 salida · desde USD\s*980.*<\/summary>/);
});

test("propagates the login redirect when the session is invalid", async () => {
  vi.mocked(verifySession).mockImplementation(async () => redirect("/admin/login"));

  await expect(page()).rejects.toMatchObject({ digest: expect.stringContaining(";/admin/login;") });
  expect(listDepartures).not.toHaveBeenCalled();
});

test("disables indexing across the CMS layout", () => {
  expect(metadata.robots.index).toBe(false);
});

function elements(node: ReactNode): { type: unknown; props: Record<string, unknown> }[] {
  return Children.toArray(node).flatMap((child) => isValidElement<{ children?: ReactNode }>(child)
    ? [child, ...elements(child.props.children)] : []);
}
function component(render: (version: number) => ReactNode) {
  let slot = 0;
  const state: unknown[] = [];
  vi.mocked(useId).mockReturnValue("feedback");
  vi.mocked(useLayoutEffect).mockImplementation(() => {});
  vi.mocked(useRef).mockImplementation((current) => ({ current }));
  vi.mocked(useTransition).mockReturnValue([false, (start) => { action = start(); }]);
  vi.mocked<(initial: unknown) => [unknown, (next: unknown) => void]>(useState).mockImplementation((initial) => {
    const index = slot++;
    if (index === state.length) state.push(initial);
    return [state[index], (next: unknown) => { state[index] = next; }];
  });
  return (version = row.version) => {
    slot = 0;
    return elements(render(version));
  };
}
const editor = (field: ComponentProps<typeof InlineEdit>["field"], options?: [string, string][]) =>
  component((version) => InlineEdit({ row: { ...row, version }, field, options, name: "MTPE-10038", label: field, children: "Actual" }));
type Event = { key?: string; target?: unknown; nativeEvent?: object; currentTarget?: object; preventDefault?: () => void };
function fire(tree: ReturnType<ReturnType<typeof editor>>, type: string, handler: string, event: Event = {}, index = 0) {
  const callback = tree.filter((element) => element.type === type)[index]?.props[handler];
  if (typeof callback !== "function") throw new Error(`Missing ${type}.${handler}`);
  callback(handler === "ref" ? event.target : { preventDefault: vi.fn(), ...event });
}
let action: unknown;
test("renders every secondary inline control with the CMS surface and ink tokens", async () => {
  vi.mocked(updateQuota).mockRejectedValue(new Error("offline"));
  const render = editor("quota");
  const classes = (label: string) => render().find(({ type, props }) => type === "button" && props.children === label)?.props.className;
  expect(classes("Actual")).toContain("bg-cms-surface text-cms-ink");
  fire(render(), "button", "onClick");
  expect(classes("Cancelar")).toContain("bg-cms-surface text-cms-ink");
  fire(render(), "input", "onChange", { currentTarget: { value: "Ajuste" } }, 1);
  fire(render(), "form", "onSubmit");
  await action;
  expect(classes("Ver datos actuales")).toContain("bg-cms-surface text-cms-ink");
});

test("limits inline retirement lead days to 365", async () => {
  vi.mocked(updateDeparture).mockResolvedValue({ version: 2 });
  const render = editor("retirementLeadDays");
  fire(render(), "button", "onClick");
  expect(render().find(({ type }) => type === "input")?.props).toMatchObject({ type: "number", min: 0, max: 365 });
  fire(render(), "input", "onChange", { currentTarget: { value: "366" } });
  fire(render(), "form", "onSubmit");
  expect(updateDeparture).not.toHaveBeenCalled();
  fire(render(), "input", "onChange", { currentTarget: { value: "365" } });
  fire(render(), "form", "onSubmit");
  await action;
  expect(updateDeparture).toHaveBeenCalledExactlyOnceWith(row.id, row.version, { retirementLeadDays: 365 });
});

test.each(["Enter", "Escape"])("%s uses the shown version or cancels, and a conflict refreshes once", async (key) => {
  vi.mocked(updateDeparture).mockResolvedValue({ error: "conflict" });
  const render = editor("priceDouble");
  fire(render(), "button", "onClick");
  fire(render(), "input", "onChange", { currentTarget: { value: "195,50" } });
  const current = render(8);
  const target = { focus: vi.fn() };
  fire(current, "input", "ref", { target });
  fire(current, "form", "onKeyDown", { key, target, nativeEvent: {} });
  await action;
  if (key === "Escape") expect(updateDeparture).not.toHaveBeenCalled();
  else expect(updateDeparture).toHaveBeenCalledExactlyOnceWith("departure", 1, { priceDouble: 195.5 });
  expect(refresh).toHaveBeenCalledTimes(key === "Enter" ? 1 : 0);
  expect(render().find(({ props }) => props.role === "alert")?.props.children)
    .toBe(key === "Enter" ? "Los datos cambiaron. Revisa la versión actual antes de guardar" : undefined);
});

test("quota changes require a reason and use the displayed version", async () => {
  vi.mocked(updateQuota).mockResolvedValue({ version: 2 });
  const render = editor("quota");
  fire(render(), "button", "onClick");
  fire(render(), "input", "onChange", { currentTarget: { value: "8" } });
  fire(render(), "form", "onSubmit");
  expect(updateQuota).not.toHaveBeenCalled();
  fire(render(), "input", "onChange", { currentTarget: { value: "  Ajuste  " } }, 1);
  fire(render(), "form", "onSubmit");
  await action;
  expect(updateQuota).toHaveBeenCalledExactlyOnceWith(row.id, row.version, 8, "Ajuste");
});

test("retiring requires a nonblank reason for Otro", async () => {
  vi.mocked(setDepartureStateAction).mockResolvedValue({ version: 2 });
  const render = editor("state", [["borrador", "Borrador"], ["retirado", "Retirada"]]);
  fire(render(), "button", "onClick");
  expect(render().some(({ props }) => props.value === "borrador")).toBe(false);
  fire(render(), "select", "onChange", { currentTarget: { value: "retirado" } });
  fire(render(), "form", "onSubmit");
  fire(render(), "select", "onChange", { currentTarget: { value: "Otro" } });
  fire(render(), "form", "onSubmit");
  expect(setDepartureStateAction).not.toHaveBeenCalled();
  fire(render(), "input", "onChange", { currentTarget: { value: " Reprogramación " } });
  fire(render(), "form", "onSubmit");
  await action;
  expect(setDepartureStateAction).toHaveBeenCalledExactlyOnceWith("departure", 1, "retirado", "Reprogramación");
});

const submitEvent = { currentTarget: { reportValidity: () => true, querySelector: () => null }, nativeEvent: {} };
const change = (value: string) => ({ target: { value } });
const confirmation = { counts: { departures: 2 }, token: "preview" };
test.each([
  ["Asignar cupo", salidas.updateQuotasAction, [0, "Ajuste", undefined]],
  ["Aplicar promoción", salidas.assignPromotionAction, ["promo"]], ["Quitar promoción", salidas.assignPromotionAction, [null]],
  ["Retirar", salidas.retireDeparturesAction, ["Motivo escrito"]], ["Eliminar", salidas.deleteDeparturesAction, [confirmation]],
] as const)("%s submits all shown versions and stays open on conflict", async (name, method, args) => {
  const write = vi.mocked(method).mockResolvedValue({ error: "conflict" });
  vi.mocked(salidas.previewDeleteDeparturesAction).mockResolvedValue(confirmation);
  vi.mocked(useEffect).mockImplementation((effect) => { effect(); });
  const rows = [row, { ...row, id: "second", version: 4 }];
  const close = vi.fn();
  const render = component((version) => BatchDialog({ action: name, rows, close,
    currentRows: [{ ...row, version, quota: 25 }, rows[1]], promotions: [["promo", "Temporada"]] }));
  let targets: unknown; vi.mocked(useMemo).mockImplementation((factory) => targets ??= factory());
  if (name === "Asignar cupo") {
    fire(render(), "input", "onChange", change("0"));
    fire(render(), "form", "onSubmit", submitEvent);
    expect(write).not.toHaveBeenCalled();
    fire(render(), "input", "onChange", change("  Ajuste  "), 1);
  }
  if (name === "Aplicar promoción") fire(render(), "select", "onChange", change("promo"));
  if (name === "Retirar") {
    fire(render(), "form", "onSubmit", submitEvent);
    fire(render(), "select", "onChange", change("Otro"));
    fire(render(), "form", "onSubmit", submitEvent);
    expect(write).not.toHaveBeenCalled();
    fire(render(), "input", "onChange", change(" Motivo escrito "));
  }
  render(); await new Promise(setImmediate);
  fire(render(), "form", "onSubmit", submitEvent); await action;
  expect(write).toHaveBeenCalledExactlyOnceWith([{ id: row.id, version: 1 }, { id: "second", version: 4 }], ...args);
  targets = undefined;
  expect(render(8).some(({ props }) => props.role === "alert" && String(props.children).includes("Los datos cambiaron"))).toBe(true);
  expect(close).not.toHaveBeenCalled();
});

test.each(["marketing", "producto", "administrador"])("restricts batch deletion for %s", (role) => {
  const render = component(() => DepartureList({ results: [row], canEdit: role !== "marketing", canDelete: role === "administrador" }));
  if (role !== "marketing") fire(render(), "input", "onChange");
  expect(render().some(({ props }) => props.children === "Eliminar")).toBe(role === "administrador");
});

test.each(["10038", "MTPE-10038"])("quick adds by %s with the computed retirement date", async (mtpe) => {
  vi.mocked(useEffect).mockImplementation((effect) => { effect(); });
  vi.mocked(searchProgramsAction).mockResolvedValue([{ ...row.program, cities: [] }]);
  vi.mocked(salidas.createDeparturesAction).mockResolvedValue({ departures: [{ id: "draft", version: 1 }] });
  const render = component(() => QuickAdd({}));
  expect(render().find(({ props }) => props.name === "retirementLeadDays")?.props).toMatchObject({ min: 0, max: 365 });
  fire(render(), "form", "onSubmit", submitEvent);
  expect(render().some(({ props }) => props.children === "Añade una fecha de salida")).toBe(true);
  expect(salidas.createDeparturesAction).not.toHaveBeenCalled();
  fire(render(), "input", "onChange", change(mtpe));
  fire(render(), "input", "onChange", change(row.date), 7); await Promise.resolve();
  fire(render(), "input", "onChange", change("7"), 6);
  expect(render().some(({ props }) => Array.isArray(props.children) && props.children.join("") === `Retiro: ${retirementDate({ date: row.date, retirementLeadDays: 7 })}`)).toBe(true);
  vi.stubGlobal("FormData", vi.fn(function () { return new Map([["quota", "0"], ["priceDouble", "1595"], ["retirementLeadDays", "7"],
    ["priceCondition", "Por pasajero"], ["priority", "2"]]); }));
  fire(render(), "form", "onSubmit", submitEvent); await action;
  expect(salidas.createDeparturesAction).toHaveBeenCalledExactlyOnceWith(10038, [row.date], expect.objectContaining({ quota: 0, priceDouble: 1595, retirementLeadDays: 7, priceCondition: "Por pasajero", priority: 2 }), false);
});

test("duplicates a departure as a draft fourteen days later", async () => {
  vi.mocked(salidas.createDeparturesAction).mockResolvedValue({ departures: [{ id: "draft", version: 1 }] });
  const render = component(() => DuplicateDeparture({ row }));
  fire(render(), "button", "onClick"); await action;
  expect(salidas.createDeparturesAction).toHaveBeenCalledExactlyOnceWith(10038, ["2027-03-27"], expect.objectContaining({ quota: row.initialQuota, priceDouble: row.priceDouble, retirementLeadDays: 7, priceCondition: row.priceCondition, priority: 2 }), false);
  expect(render().some(({ props }) => props.children === "Ver borrador" && props.href === "/admin/programas/program#salida-draft")).toBe(true);
});
