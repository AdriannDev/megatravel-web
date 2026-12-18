import { redirect } from "next/navigation";
import { renderToReadableStream } from "react-dom/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { byName, findAll, mountHooks, queryByName, textOf, type Element } from "../../components/programs/detail/hook-harness";
import { verifySession } from "../../lib/auth/dal";
import type { Role } from "../../lib/auth/session";
import { indicators, listDepartures, listPromotions, type BoardRow, type Tab } from "../../lib/content/board";
import { QuickAdd } from "./_inicio/alta";
import { InlineEdit } from "./_inicio/edicion";
import { departuresCsv } from "./_inicio/exportar";
import { BatchBar } from "./_inicio/lote";
import { ConfirmDelete } from "./_ui/confirm-delete";
import { metadata } from "./layout";
import AdminPage from "./page";
import { updateDeparture, updateQuota } from "./programas/actions";
import * as salidas from "./salidas/actions";

vi.mock("react", { spy: true });
const { refresh, toast } = vi.hoisted(() => ({ refresh: vi.fn(), toast: vi.fn() }));
vi.mock("next/font/google", () => ({ DM_Sans: () => ({ variable: "" }), Manrope: () => ({ variable: "" }) }));
vi.mock("../../lib/auth/dal", () => ({ verifySession: vi.fn() }));
vi.mock("../../lib/content/board", () => ({
  TABS: ["publicadas", "proximas", "borradores", "retiradas", "agotadas", "todas"],
  indicators: vi.fn(), listDepartures: vi.fn(), listPromotions: vi.fn(),
}));
vi.mock("./salidas/actions", () => ({
  assignPromotionAction: vi.fn(), setDepartureStateAction: vi.fn(), updateQuotasAction: vi.fn(), publishDeparturesAction: vi.fn(),
  retireDeparturesAction: vi.fn(), previewDeleteDeparturesAction: vi.fn(), deleteDeparturesAction: vi.fn(), createDeparturesAction: vi.fn(),
}));
vi.mock("./login/actions", () => ({ logout: vi.fn() }));
vi.mock("./programas/actions", () => ({ updateDeparture: vi.fn(), updateQuota: vi.fn() }));
vi.mock("./_ui/toast", () => ({ useToast: () => ({ toast, dismiss: vi.fn() }), Toaster: () => null }));
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()), useRouter: () => ({ push: vi.fn(), refresh }),
}));

const counts = { programs: 2, publishedPrograms: 1, published: 1, retiringSoon: 1, soldOut: 1,
  tabCounts: { publicadas: 1, proximas: 1, borradores: 3, retiradas: 0, agotadas: 1, todas: 4 } };
const row: BoardRow = {
  id: "departure", version: 1, date: "2027-03-13", retirementDate: "2027-03-06", retirementLeadDays: 7, state: "publicado",
  priceCondition: "Por persona en habitación doble", priority: 2, guaranteed: 14, totalQuota: 14, sold: 2,
  quota: 0, quotaVisible: true, initialQuota: 12, lastSeats: false, lastSeatsSource: null, lastSeatsThreshold: 3, opState: null,
  priceDouble: 1595, pricePrevious: null, promotion: null,
  program: { id: "program", mtpeCode: 10038, title: "Europa clásica", zoneId: "zone", zone: "Europa",
    destination: "Europa Occidental", days: 8, nights: 7 },
};
const closed: BoardRow = { ...row, id: "closed", version: 5, quota: 9, state: "borrador", opState: "cerrada" };
const NAME = "MTPE-10038, 13 mar. 2027";
const page = (params: Record<string, string> = {}) => AdminPage({ searchParams: Promise.resolve(params) });
const html = async (params?: Record<string, string>) => new Response(await renderToReadableStream(await page(params))).text();
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
const key = (value: string) => ({ key: value, preventDefault: vi.fn(), nativeEvent: {} });
const typed = (value: string) => ({ currentTarget: { value } });
const inputs = (tree: Element, type = "input") => findAll(tree, (element) => element.type === type);
const inLabel = (tree: Element, text: string, index = 0) =>
  findAll(findAll(tree, (element) => element.type === "label" && textOf(element).startsWith(text))[index],
    (element) => element.type === "input" || element.type === "select")[0];
/** Handlers of a rendered element, typed for calling them from the test. */
const $ = (element: Element) => element.props as Record<string, (event?: unknown) => unknown>;
const DIALOGS = ["AdminDialog", "QuotaDialog", "RetireDialog", "PromotionBatch", "PublishBatch", "QuickAddDialog"];

beforeEach(() => {
  vi.mocked(verifySession).mockResolvedValue({ userId: "user", role: "marketing" });
  vi.mocked(indicators).mockResolvedValue(counts);
  vi.mocked(listDepartures).mockResolvedValue([row, closed]);
  vi.mocked(listPromotions).mockResolvedValue([{ id: "promo", label: "Temporada", color: "#112233", startsOn: "2027-01-01", endsOn: "2027-12-31" }]);
  vi.stubGlobal("requestAnimationFrame", (callback: () => void) => { callback(); return 0; });
});
afterEach(() => { vi.resetAllMocks(); vi.unstubAllGlobals(); });

test.each(["marketing", "ventas"] as const)("R2: %s sees Salidas y cupos read-only: KPIs, tabs, filters and export, no edit controls", async (role) => {
  vi.mocked(verifySession).mockResolvedValue({ userId: "user", role });
  const markup = await html();
  expect(markup).toContain("Salidas y cupos");
  expect(markup).toContain("Solo lectura");
  expect(markup).toContain("Exportar CSV");
  expect(markup).toMatch(/Agotadas<\/span>/u);
  expect(markup).toContain("Agotada · oculta en la web");
  expect(markup).toContain("Cerrada en Operaciones");
  expect(markup).toContain('<option value="promo">Temporada</option>');
  expect(markup).toMatch(/<span title="Europa Occidental" class="[^"]*\btruncate\b[^"]*">Europa Occidental<\/span>/u);
  expect(markup).not.toMatch(/<option[^>]*>Europa Occidental<\/option>/u);
  expect(markup).not.toMatch(/type="checkbox"|aria-label="Editar |Añadir salida rápida|Duplicar|aria-label="Forzar/u);
});

test("R2: Reservas edits only quotas, with checkboxes and no departure, promotion or quick add controls", async () => {
  vi.mocked(verifySession).mockResolvedValue({ userId: "user", role: "reservas" });
  const markup = await html();
  expect(markup).not.toContain("Solo lectura");
  expect(markup).toContain(`aria-label="Editar Disponibles, ${NAME}"`);
  expect(markup).toContain(`aria-label="Seleccionar ${NAME}"`);
  expect(markup).not.toMatch(/Editar Precio desde|Editar Promoción|Editar Estado|Añadir salida rápida|Duplicar/u);
});

test.each(["producto", "administrador"] as const)("R2/R9: %s gets real button cells for every editable column and quick add", async (role) => {
  vi.mocked(verifySession).mockResolvedValue({ userId: "user", role });
  const markup = await html();
  expect(markup).not.toContain("Solo lectura");
  for (const label of ["Precio desde", "Precio anterior", "Disponibles", "Promoción", "Estado"]) {
    expect(markup).toMatch(new RegExp(`<button[^>]*class="mt-excel-cell"[^>]*aria-label="Editar ${label}, ${NAME}"`, "u"));
  }
  expect(markup).toMatch(/aria-label="Forzar Últimos cupos, MTPE-10038, 13 mar. 2027"[^>]*disabled/u);
  expect(markup).toContain("Añadir salida rápida");
  expect(markup).toMatch(/role="region"[^>]*aria-label="Tabla de salidas y cupos"[^>]*tabindex="0"/u);
  expect(markup).toContain("mt-excel-frozen-edge");
});

test("UX3: tabs show their counter and the selected one follows the URL; the 4th KPI is «Agotadas»", async () => {
  const markup = await html({ tab: "agotadas" satisfies Tab });
  expect(markup).toMatch(/id="salidas-agotadas"[^>]*aria-selected="true"/u);
  expect(markup).toMatch(/Borradores<span[^>]*>3<\/span>/u);
  // S-01: AA counters on the active blue tab and the inactive grey ones.
  expect(markup).not.toMatch(/bg-white\/20|leading-none[^"]*text-mt-muted/u);
  expect(markup).toMatch(/aria-selected="true"[^>]*>Agotadas<span class="[^"]*bg-mt-blue-dark text-white/u);
  // G-02: the frame contains the absolutely positioned helpers of its cells, so the page never scrolls sideways.
  expect(markup).toMatch(/class="relative mt-excel-grid-frame[^"]*" role="region" aria-label="Tabla de salidas y cupos"/u);
  // G-03: the program title link keeps its look and gets a 44 px hit area.
  expect(markup).toMatch(/<a [^>]*class="relative block[^"]*after:-bottom-4[^"]*after:-top-2/u);
  expect(markup).not.toMatch(/Cupos por revisar|Confirmar cupos/u);
  expect(listDepartures).toHaveBeenCalledWith({ tab: "agotadas" });
});

test("filters by destination and groups by MTPE from the URL", async () => {
  vi.mocked(listDepartures).mockImplementation((async (filters: { group?: boolean }) =>
    filters.group ? [{ program: row.program, minPrice: 980, rows: [row] }] : [row]) as never);
  const markup = await html({ destinationId: "dest", q: "occidental", group: "1" });
  expect(listDepartures).toHaveBeenCalledWith({ tab: "publicadas", q: "occidental", group: true });
  expect(markup.match(/<span title="Europa Occidental" class="[^"]*\btruncate\b[^"]*">/gu)).toHaveLength(2);
  expect(markup).toMatch(/aria-expanded="true"[\s\S]*MTPE-10038[\s\S]*salida[\s\S]*desde[\s\S]*USD 980/u);
  expect(markup).toContain("Editar ficha completa →");
});

test("propagates the login redirect when the session is invalid", async () => {
  vi.mocked(verifySession).mockImplementation(async () => redirect("/admin/login"));
  await expect(page()).rejects.toMatchObject({ digest: expect.stringContaining(";/admin/login;") });
  expect(listDepartures).not.toHaveBeenCalled();
});

test("disables indexing across the CMS layout", () => {
  expect(metadata.robots.index).toBe(false);
});

const cell = (field: Parameters<typeof InlineEdit>[0]["field"], extra: Partial<BoardRow> = {}, options: [string, string][] = []) =>
  mountHooks(InlineEdit, { row: { ...row, ...extra }, field, label: "Precio desde", name: NAME, children: "Actual", options }, undefined, DIALOGS);

test("R4: Enter saves the shown version, Escape cancels without saving, a conflict warns and refreshes", async () => {
  vi.mocked(updateDeparture).mockResolvedValue({ error: "conflict" });
  const view = cell("priceDouble", { version: 7 });
  view.act(() => $(byName(view.tree, `Editar Precio desde, ${NAME}`)).onClick());
  view.act(() => $(inputs(view.tree)[0]).onChange(typed("195,50")));
  view.act(() => $(inputs(view.tree)[0]).onKeyDown(key("Enter")));
  await settle();
  expect(updateDeparture).toHaveBeenCalledExactlyOnceWith("departure", 7, { priceDouble: 195.5 });
  expect(toast).toHaveBeenCalledWith("Los datos cambiaron. Actualizamos la tabla con la versión actual", "warning");
  expect(refresh).toHaveBeenCalledOnce();

  view.render();
  view.act(() => $(byName(view.tree, `Editar Precio desde, ${NAME}`)).onClick());
  const field = inputs(view.tree)[0];
  view.act(() => $(field).onChange(typed("999")));
  view.act(() => $(inputs(view.tree)[0]).onKeyDown(key("Escape")));
  $(field).onBlur();
  await settle();
  expect(updateDeparture).toHaveBeenCalledOnce();
});

test("an invalid price stays in the cell with an inline error and is not sent", () => {
  const view = cell("priceDouble");
  view.act(() => $(byName(view.tree, `Editar Precio desde, ${NAME}`)).onClick());
  view.act(() => $(inputs(view.tree)[0]).onChange(typed("abc")));
  view.act(() => $(inputs(view.tree)[0]).onKeyDown(key("Enter")));
  expect(updateDeparture).not.toHaveBeenCalled();
  expect(textOf(findAll(view.tree, (element) => element.props.role === "alert")[0])).toContain("Introduce un importe en USD");
});

test("R8: a total below sold keeps the dialog open with the server message", async () => {
  const message = "El cupo total no puede ser menor que los vendidos (2)";
  vi.mocked(updateQuota).mockResolvedValue({ error: "quota_below_sold", sold: 2, message });
  const view = cell("quota", { totalQuota: 9, quota: 7 });
  view.act(() => $(byName(view.tree, /^Editar Precio desde/)).onClick());
  view.act(() => $(inLabel(view.tree, "Cupo total")).onChange(typed("1")));
  view.act(() => $(inLabel(view.tree, "Motivo")).onChange(typed("Ajuste")));
  view.act(() => $(findAll(view.tree, (element) => element.type === "form")[0]).onSubmit({ preventDefault: vi.fn() }));
  await settle();
  expect(textOf(view.render())).toContain(message);
  expect(inLabel(view.tree, "Motivo").props.value).toBe("Ajuste");
});

test("R8: the quota cell submits the entered total quota with a reason", async () => {
  vi.mocked(updateQuota).mockResolvedValue({ version: 2 });
  const view = cell("quota", { version: 3, totalQuota: 9, quota: 7 });
  view.act(() => $(byName(view.tree, /^Editar Precio desde/)).onClick());
  expect(textOf(view.tree)).toContain("Vendidos: 2 · Disponibles: 7 · Garantizadas: 14");
  expect(inLabel(view.tree, "Cupo total").props.value).toBe("9");
  view.act(() => $(inLabel(view.tree, "Cupo total")).onChange(typed("16")));
  const submit = () => $(findAll(view.tree, (element) => element.type === "form")[0]).onSubmit({ preventDefault: vi.fn() });
  view.act(submit);
  expect(updateQuota).not.toHaveBeenCalled();
  expect(textOf(view.tree)).toContain("Escribe el motivo del cambio de cupo");
  view.act(() => $(inLabel(view.tree, "Motivo")).onChange(typed("  Amplía la aerolínea ")));
  view.act(submit);
  await settle();
  expect(updateQuota).toHaveBeenCalledExactlyOnceWith("departure", 3, 16, "Amplía la aerolínea");
  expect(toast).toHaveBeenCalledWith("Cupo actualizado");
});

test("C7/R5: retiring from the state cell asks for a reason; a closed departure cannot be published", async () => {
  vi.mocked(salidas.setDepartureStateAction).mockResolvedValue({ version: 2 });
  const states: [string, string][] = [["borrador", "Borrador"], ["publicado", "Publicado"], ["retirado", "Retirado"]];
  const shut = cell("state", { state: "borrador", opState: "cerrada" }, states);
  shut.act(() => $(byName(shut.tree, /^Editar/)).onClick());
  expect(findAll(shut.tree, (element) => element.type === "option").map((option) => option.props.value)).toEqual(["borrador", "retirado"]);

  const view = cell("state", {}, states);
  view.act(() => $(byName(view.tree, /^Editar/)).onClick());
  expect(findAll(view.tree, (element) => element.type === "option").map((option) => option.props.value)).toEqual(["publicado", "retirado"]);
  view.act(() => $(inputs(view.tree, "select")[0]).onChange(typed("retirado")));
  view.act(() => $(inputs(view.tree, "select")[0]).onKeyDown(key("Enter")));
  const submit = () => $(findAll(view.tree, (element) => element.type === "form")[0]).onSubmit({ preventDefault: vi.fn() });
  view.act(() => $(inLabel(view.tree, "Motivo de retiro")).onChange(typed("Otro")));
  view.act(submit);
  expect(salidas.setDepartureStateAction).not.toHaveBeenCalled();
  view.act(() => $(inLabel(view.tree, "Describe el motivo")).onChange(typed(" Reprogramación ")));
  view.act(submit);
  await settle();
  expect(salidas.setDepartureStateAction).toHaveBeenCalledExactlyOnceWith("departure", 1, "retirado", "Reprogramación");
});

const ALL = { edit: true, quota: true, promote: true, remove: true };
const bar = (rows: BoardRow[], can = ALL) => {
  const clear = vi.fn();
  return { clear, view: mountHooks(BatchBar, { rows, can, promotions: [["promo", "Temporada"]], clear }, undefined, DIALOGS) };
};
const ROLE_CAN: Record<Role, typeof ALL> = {
  administrador: ALL, producto: { ...ALL, remove: false },
  reservas: { edit: false, quota: true, promote: false, remove: false },
  marketing: { edit: false, quota: false, promote: false, remove: false }, ventas: { edit: false, quota: false, promote: false, remove: false },
};

test.each(Object.entries(ROLE_CAN))("R2: the batch bar for %s shows only its actions", (role, can) => {
  const { view } = bar([row], can);
  const shown = ["Asignar cupos", "Aplicar promoción", "Publicar", "Retirar", "Eliminar"].filter((label) => queryByName(view.tree, label, "button"));
  expect([role, shown]).toEqual([role, {
    administrador: ["Asignar cupos", "Aplicar promoción", "Publicar", "Retirar", "Eliminar"],
    producto: ["Asignar cupos", "Aplicar promoción", "Publicar", "Retirar"],
    reservas: ["Asignar cupos"], marketing: [], ventas: [],
  }[role]]);
});

test("R3/R4: batch quotas send every shown version with the reason; a conflict warns, refreshes and keeps the selection", async () => {
  vi.mocked(salidas.updateQuotasAction).mockResolvedValue({ error: "conflict" });
  const { view, clear } = bar([row, { ...row, id: "second", version: 4 }]);
  view.act(() => $(byName(view.tree, "Asignar cupos", "button")).onClick());
  view.act(() => $(inLabel(view.tree, "Nuevo cupo total (2 salidas)")).onChange(typed("6")));
  view.act(() => $(inLabel(view.tree, "Motivo")).onChange(typed("Bloqueo nuevo")));
  view.act(() => $(inLabel(view.tree, "Activar también")).onChange({ currentTarget: { checked: true } }));
  view.act(() => $(findAll(view.tree, (element) => element.type === "form")[0]).onSubmit({ preventDefault: vi.fn() }));
  await settle();
  expect(salidas.updateQuotasAction).toHaveBeenCalledExactlyOnceWith([{ id: "departure", version: 1 }, { id: "second", version: 4 }], 6, "Bloqueo nuevo", true);
  expect(toast).toHaveBeenCalledWith(expect.stringContaining("Los datos cambiaron"), "warning");
  expect(refresh).toHaveBeenCalledOnce();
  expect(clear).not.toHaveBeenCalled();
});

test("R5: batch publish skips nothing silently: closed departures block it, otherwise only unpublished ones are sent", async () => {
  const blocked = bar([row, closed]).view;
  blocked.act(() => $(byName(blocked.tree, "Publicar", "button")).onClick());
  expect(textOf(blocked.tree)).toContain("cerrada en Operaciones y no se puede publicar");
  expect(queryByName(blocked.tree, "Publicar", "button")).toBeDefined();

  vi.mocked(salidas.publishDeparturesAction).mockResolvedValue({ departures: [{ id: "draft", version: 3 }] });
  const { view, clear } = bar([row, { ...row, id: "draft", version: 2, state: "borrador" }]);
  view.act(() => $(byName(view.tree, "Publicar", "button")).onClick());
  const confirm = findAll(view.tree, (element) => element.type === "button" && textOf(element) === "Publicar");
  view.act(() => $(confirm[confirm.length - 1]).onClick());
  await settle();
  expect(salidas.publishDeparturesAction).toHaveBeenCalledExactlyOnceWith([{ id: "draft", version: 2 }]);
  expect(clear).toHaveBeenCalledOnce();
});

test("C8: batch delete goes through the two-step ConfirmDelete with the shown versions", async () => {
  const { view } = bar([row]);
  view.act(() => $(byName(view.tree, "Eliminar", "button")).onClick());
  const [dialog] = findAll(view.tree, (element) => element.type === ConfirmDelete);
  const confirmation = { counts: { departures: 1 }, token: "t" };
  await (dialog.props.preview as () => Promise<unknown>)();
  await (dialog.props.confirm as (value: unknown) => Promise<unknown>)(confirmation);
  expect(salidas.previewDeleteDeparturesAction).toHaveBeenCalledWith([{ id: "departure", version: 1 }]);
  expect(salidas.deleteDeparturesAction).toHaveBeenCalledWith([{ id: "departure", version: 1 }], confirmation);
});

test("R6: quick add sends one row per date with its own values and publishes all or nothing", async () => {
  vi.mocked(salidas.createDeparturesAction).mockResolvedValue({ departures: [{ id: "a", version: 1 }, { id: "b", version: 1 }] });
  const view = mountHooks(QuickAdd, { programs: [{ mtpeCode: 10038, title: "Europa clásica" }], promotions: [["promo", "Temporada"]] }, undefined, DIALOGS);
  view.act(() => $(byName(view.tree, "Añadir salida rápida", "button")).onClick());
  view.act(() => $(inLabel(view.tree, "Programa (MTPE)")).onChange(typed("MTPE-10038")));
  expect(textOf(view.tree)).toContain("Europa clásica");
  for (const [label, value] of [["Fecha salida", "2027-05-01"], ["Precio USD", "1499"], ["Cupos", "20"], ["Promoción", "promo"], ["Prioridad", "2"]]) {
    view.act(() => $(inLabel(view.tree, label)).onChange(typed(value)));
  }
  view.act(() => $(byName(view.tree, "Añadir otra fecha", "button")).onClick());
  for (const [label, value] of [["Fecha salida", "2027-05-15"], ["Precio USD", "1599,50"], ["Anterior", "1799"], ["Promoción", ""], ["Condición", "Por pasajero"], ["Días ret.", "10"]]) {
    view.act(() => $(inLabel(view.tree, label, 1)).onChange(typed(value)));
  }
  view.act(() => $(byName(view.tree, "Publicar 2 salida(s)", "button")).onClick());
  await settle();
  expect(salidas.createDeparturesAction).toHaveBeenCalledExactlyOnceWith(10038, [
    { date: "2027-05-01", priceDouble: 1499, pricePrevious: null, quota: 20, priceCondition: "Por persona en habitación doble", priority: 2, retirementLeadDays: 30, promotionId: "promo" },
    { date: "2027-05-15", priceDouble: 1599.5, pricePrevious: 1799, quota: 20, priceCondition: "Por pasajero", priority: 2, retirementLeadDays: 10 },
  ], { quotaVisible: true }, true);
  expect(toast).toHaveBeenCalledWith("2 salidas publicadas");
});

test("R6: quick add validates each date before calling the server", () => {
  const view = mountHooks(QuickAdd, { program: { mtpeCode: 10038 } }, undefined, DIALOGS);
  view.act(() => $(byName(view.tree, "Añadir salida rápida", "button")).onClick());
  view.act(() => $(inLabel(view.tree, "Fecha salida")).onChange(typed("2027-05-01")));
  view.act(() => $(byName(view.tree, "Guardar borrador", "button")).onClick());
  expect(salidas.createDeparturesAction).not.toHaveBeenCalled();
  expect(textOf(view.tree)).toContain("Fecha 1: Completa este campo");
  expect(queryByName(view.tree, "Promoción")).toBeUndefined();
});

test("D4: the CSV export quotes text, neutralizes formulas and keeps the current view rows", () => {
  const csv = departuresCsv([{ ...row, program: { ...row.program, title: '=HYPERLINK("x")' } }]);
  expect(csv.startsWith("﻿MTPE,Programa,Destino,Salida")).toBe(true);
  expect(csv).toContain(`"MTPE-10038","'=HYPERLINK(""x"")","Europa Occidental","2027-03-13","2027-03-20",1595,,0,"NO","","2027-03-06","publicado"`);
});
