import { useTransition, type ReactNode } from "react";
import { renderToReadableStream } from "react-dom/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { byName, findAll, mountHooks, queryByName, textOf, type Element } from "../../../components/programs/detail/hook-harness";
import { verifySession } from "../../../lib/auth/dal";
import type { Role } from "../../../lib/auth/session";
import { listPrograms, type ProgramListItem } from "../../../lib/content/editor";
import { formatUsd } from "../../../lib/content/format";
import { AdminDialog } from "../_ui/dialog";
import { ConfirmDelete } from "../_ui/confirm-delete";
import { ProgramCard } from "./_programas/card";
import DeleteProgram from "./_programas/delete";
import ProgramList from "./_programas/list";
import NewProgram, { submitProgram } from "./_programas/new";
import { cloneProgramAction, confirmDelete, createProgram, previewDelete, searchProgramsAction } from "./actions";
import ProgramsPage from "./page";

vi.mock("react", { spy: true });
const router = { refresh: vi.fn(), replace: vi.fn(), push: vi.fn() };
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("../../../lib/auth/dal", () => ({ verifySession: vi.fn() }));
vi.mock("../../../lib/content/editor", () => ({ listPrograms: vi.fn() }));
vi.mock("./actions", async (actual) => ({
  ...(await actual<typeof import("./actions")>()),
  cloneProgramAction: vi.fn(), createProgram: vi.fn(), previewDelete: vi.fn(), confirmDelete: vi.fn(), searchProgramsAction: vi.fn(),
}));

const sections = { general: "complete", departures: "complete", "media-resources": "empty", includes: "complete", itinerary: "empty",
  tables: "complete", optionals: "empty", passengers: "empty", "related-conditions": "partial" } as const;
const peru: ProgramListItem = {
  id: "peru", mtpeCode: 10038, title: "Circuito Perú", state: "publicado", zone: "Sudamérica", cities: ["Cusco"], days: 8, nights: 7,
  countries: [{ name: "Perú", iso2: "PE" }, { name: "Atlántida", iso2: null }],
  cardImage: { url: "https://media.example/peru.jpg", alt: "Machu Picchu" },
  cardPromotions: [{ id: "promo", label: "Cyber Wow", color: "#ff7420" }],
  completeness: { sections, blocks: [true, true, false, true, false, true, false, false, false], ready: 4, percentage: 44 },
  activeDepartures: 3, minPrice: 300,
};
const draft: ProgramListItem = { ...peru, id: "draft", mtpeCode: 20001, title: "Turquía clásica", state: "borrador", cities: ["Estambul", "Capadocia"],
  cardImage: null, cardPromotions: [], activeDepartures: 1, minPrice: null };
const retired: ProgramListItem = { ...draft, id: "old", mtpeCode: 10001, title: "Egipto 2025", state: "retirado" };
const confirmation = { counts: { departures: 3 }, token: "preview-token" };
const connection = "No pudimos confirmar el guardado. Revisa los datos actuales antes de reintentar";

const start = vi.fn((run: () => unknown) => run());
const settle = () => Promise.resolve(start.mock.results.at(-1)?.value);

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(listPrograms).mockResolvedValue([peru]);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function page(role: Role) {
  vi.mocked(verifySession).mockResolvedValue({ userId: "user", role });
  const stream = await renderToReadableStream(<ProgramsPage />);
  await stream.allReady;
  return new Response(stream).text();
}

function mount<P extends object>(component: (props: P) => ReactNode, props: P) {
  start.mockImplementation((run) => run());
  vi.mocked(useTransition).mockReturnValue([false, start as never]);
  return mountHooks(component, props);
}

test.each([
  ["administrador", true, true], ["producto", true, false], ["marketing", false, false], ["reservas", false, false], ["ventas", false, false],
] as const)("R2 shows the program card controls for %s", async (role, canWrite, canDelete) => {
  const html = await page(role);
  expect(html).toContain("Programas (MTPE)");
  expect(html.includes('id="nuevo-programa"')).toBe(canWrite);
  expect(html.includes("Solo lectura")).toBe(!canWrite);
  expect(html).toContain(`aria-label="${canWrite ? "Editar" : "Ver"} ficha de Circuito Perú"`);
  expect(html).toMatch(new RegExp(`href="/admin/programas/peru"[^>]*>.*${canWrite ? "Editar ficha" : "Ver ficha"}`));
  expect(html.includes('aria-label="Clonar Circuito Perú"')).toBe(canWrite);
  expect(html.includes('aria-label="Eliminar Circuito Perú"')).toBe(canDelete);
  expect(html).toContain('aria-pressed="true"');
  // G-03: the linked title keeps its look and gets a 44 px hit area.
  expect(html).toMatch(/<a id="programa-peru"[^>]*class="relative block[^"]*after:-inset-y-3/);
});

test("R8 the card shows image, days and nights, flags, promotions, departures, price, state and the 3-level completeness", async () => {
  const html = (await page("producto")).replace(/<!-- -->/g, "");
  expect(html).toMatch(/<img[^>]*src="https:\/\/media.example\/peru.jpg"[^>]*alt="Machu Picchu"|alt="Machu Picchu"[^>]*src="https:\/\/media.example\/peru.jpg"/);
  expect(html).toContain("MTPE-10038");
  expect(html).toContain("8D / 7N");
  expect(html).toMatch(/<img[^>]*alt=""[^>]*src="\/flags\/pe\.svg"[^>]*\/><\/span><span>Perú<\/span>/);
  expect(html).toMatch(/<span aria-hidden="true"[^>]*><\/span><span>Atlántida<\/span>/);
  expect(html).toMatch(/· (<!-- -->)?1 ciudad</);
  expect(html).toMatch(/aria-label="Promociones destacadas"[^]*Cyber Wow/);
  expect(html).toContain("3 salidas activas");
  expect(html).toContain(`Desde <strong class="text-mt-ink">${formatUsd(300)}</strong>`);
  expect(html).toContain("Publicado");
  expect(html).toContain("4/9 secciones completas · 1 parcial");
  expect(html).toContain("44%");
  expect(html).toContain("width:44%");
  expect(html).not.toContain("cms-");
});

test("the page offers a retry when the listing cannot be loaded", async () => {
  vi.mocked(listPrograms).mockRejectedValue(new Error("offline"));
  const html = await page("ventas");
  expect(html).toMatch(/role="alert"[^>]*>No se pudo cargar el listado de programas/);
  expect(html).toMatch(/href="\/admin\/programas"[^>]*>Reintentar/);
});

const cards = (tree: Element) => findAll(tree, (element) => element.type === ProgramCard).map(({ props }) => (props.program as ProgramListItem).id);

test("D4 the state filter has Todos (N), Borradores, Publicados and Retirados", () => {
  const list = mount(ProgramList, { programs: [peru, draft, retired], canWrite: true, canDelete: false });
  expect(cards(list.tree)).toEqual(["peru", "draft", "old"]);
  expect(byName(list.tree, "Todos (3)", "button").props["aria-pressed"]).toBe(true);
  for (const [label, ids] of [["Borradores", ["draft"]], ["Publicados", ["peru"]], ["Retirados", ["old"]]] as const) {
    list.act(() => (byName(list.tree, label, "button").props.onClick as () => void)());
    expect(byName(list.tree, label, "button").props["aria-pressed"]).toBe(true);
    expect(cards(list.tree)).toEqual(ids);
  }
});

test("C13 the search filters as the user types with searchPrograms and keeps the state filter", async () => {
  vi.useFakeTimers();
  const list = mount(ProgramList, { programs: [peru, draft, retired], canWrite: false, canDelete: false });
  vi.mocked(searchProgramsAction).mockResolvedValue([{ ...draft, zone: null }, { ...retired, zone: null }]);
  list.act(() => (byName(list.tree, "", "input").props.onChange as (event: unknown) => void)({ target: { value: " capadocia " } }));
  expect(textOf(findAll(list.tree, (element) => element.props.role === "status")[0])).toBe("Buscando…");
  await vi.advanceTimersByTimeAsync(200);
  list.render();
  expect(searchProgramsAction).toHaveBeenCalledExactlyOnceWith("capadocia");
  expect(cards(list.tree)).toEqual(["draft", "old"]);
  list.act(() => (byName(list.tree, "Borradores", "button").props.onClick as () => void)());
  expect(cards(list.tree)).toEqual(["draft"]);
  list.act(() => (byName(list.tree, "Publicados", "button").props.onClick as () => void)());
  expect(textOf(list.tree)).toContain("No hay programas que coincidan con la búsqueda y el estado elegido.");
});

test("a failed search shows an alert with Reintentar that searches again", async () => {
  vi.useFakeTimers();
  const list = mount(ProgramList, { programs: [peru], canWrite: false, canDelete: false });
  vi.mocked(searchProgramsAction).mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce([]);
  list.act(() => (byName(list.tree, "", "input").props.onChange as (event: unknown) => void)({ target: { value: "perú" } }));
  await vi.advanceTimersByTimeAsync(200);
  list.render();
  expect(textOf(findAll(list.tree, (element) => element.props.role === "alert")[0])).toContain("No se pudo completar la búsqueda.");
  list.act(() => (byName(list.tree, "Reintentar", "button").props.onClick as () => void)());
  await vi.advanceTimersByTimeAsync(200);
  list.render();
  expect(searchProgramsAction).toHaveBeenCalledTimes(2);
  expect(cards(list.tree)).toEqual([]);
});

test.each(["", "MTPE-10038", "10038"])("validates %j and submits a numeric MTPE", async (code) => {
  const data = new FormData();
  for (const [name, value] of Object.entries({ mtpeCode: code, title: peru.title, days: "2", nights: "0" })) data.set(name, value);
  const navigate = vi.fn();
  if (!code) {
    expect(await submitProgram(new FormData(), navigate)).toEqual({ field: "mtpeCode", message: "Completa este campo" });
    expect(createProgram).not.toHaveBeenCalled();
    return;
  }
  vi.mocked(createProgram).mockResolvedValueOnce({ error: "DUPLICATE_CODE" }).mockResolvedValueOnce({ id: "peru", mtpeCode: 10038, version: 1 });
  expect(await submitProgram(data, navigate)).toEqual({ field: "mtpeCode", message: "El código MTPE ya existe. Introduce otro código" });
  expect(createProgram).toHaveBeenCalledExactlyOnceWith({ mtpeCode: 10038, title: peru.title, days: 2, nights: 0 });
  await submitProgram(data, navigate);
  expect(navigate).toHaveBeenCalledExactlyOnceWith("/admin/programas/peru");
});

function submit(tree: Element, values: Record<string, string>) {
  const data = new FormData();
  for (const [name, value] of Object.entries(values)) data.set(name, value);
  vi.stubGlobal("FormData", vi.fn(function () { return data; }));
  vi.stubGlobal("document", { getElementById: vi.fn() });
  (findAll(tree, (element) => element.type === "form")[0].props.onSubmit as (event: unknown) => void)({ preventDefault: vi.fn(), currentTarget: {} });
}
const dialog = (tree: Element) => findAll(tree, (element) => element.type === AdminDialog)[0];
const inputs = (tree: Element) => findAll(tree, (element) => element.type === "input").map(({ props }) => props.name);

test("Nuevo Programa submits the optional destination and flight label and opens the editor", async () => {
  const create = mount(NewProgram, {});
  expect(dialog(create.tree)).toBeUndefined();
  create.act(() => (byName(create.tree, "Nuevo Programa", "button").props.onClick as () => void)());
  expect(dialog(create.tree).props.title).toBe("Nuevo programa");
  expect(inputs(create.tree)).toEqual(["mtpeCode", "title", "days", "nights", "destination"]);
  vi.mocked(createProgram).mockResolvedValue({ id: "nuevo", mtpeCode: 20002, version: 1 });
  submit(create.tree, { mtpeCode: "MTPE-20002", title: "Japón", days: "10", nights: "9", destination: "Kioto", flightLabel: "Vuelo no incluido" });
  await settle();
  create.render();
  expect(createProgram).toHaveBeenCalledExactlyOnceWith({ mtpeCode: 20002, title: "Japón", days: 10, nights: 9, destination: "Kioto", flightLabel: "Vuelo no incluido" });
  expect(router.replace).toHaveBeenCalledExactlyOnceWith("/admin/programas/nuevo");
  expect(dialog(create.tree)).toBeUndefined();
});

test("Clonar asks only the new MTPE code and opens the copy", async () => {
  const clone = mount(NewProgram, { cloneId: "peru", programTitle: "Circuito Perú" });
  clone.act(() => (byName(clone.tree, "Clonar Circuito Perú", "button").props.onClick as () => void)());
  expect(dialog(clone.tree).props.title).toBe("Clonar programa");
  expect(inputs(clone.tree)).toEqual(["mtpeCode"]);
  vi.mocked(cloneProgramAction).mockResolvedValue({ id: "copia", mtpeCode: 20003, version: 1 });
  submit(clone.tree, { mtpeCode: "20003" });
  await settle();
  expect(cloneProgramAction).toHaveBeenCalledExactlyOnceWith("peru", 20003);
  expect(router.replace).toHaveBeenCalledExactlyOnceWith("/admin/programas/copia");
});

test("an uncertain creation keeps the dialog open and Ver datos actuales refreshes the list", async () => {
  const create = mount(NewProgram, {});
  create.act(() => (byName(create.tree, "Nuevo Programa", "button").props.onClick as () => void)());
  vi.mocked(createProgram).mockRejectedValue(new Error("offline"));
  submit(create.tree, { mtpeCode: "20002", title: "Japón", days: "10", nights: "9" });
  await settle();
  create.render();
  expect(textOf(findAll(create.tree, (element) => element.props.role === "alert")[0])).toBe(connection);
  expect(byName(dialog(create.tree).props.footer, /Guardar borrador/, "button").props.disabled).toBe(true);
  create.act(() => (byName(dialog(create.tree).props.footer, "Ver datos actuales", "button").props.onClick as () => void)());
  expect(router.refresh).toHaveBeenCalledOnce();
  expect(dialog(create.tree)).toBeUndefined();
  expect(createProgram).toHaveBeenCalledOnce();
});

test("C8 Eliminar previews the cascade, confirms that same preview and refreshes the list", async () => {
  vi.useFakeTimers();
  const next = { focus: vi.fn() };
  vi.stubGlobal("document", { getElementById: vi.fn((id: string) => id === "programa-draft" ? next : null) });
  const remove = mount(DeleteProgram, { program: peru, nextId: "draft" });
  expect(queryByName(remove.tree, "¿Eliminar MTPE-10038?")).toBeUndefined();
  remove.act(() => (byName(remove.tree, "Eliminar Circuito Perú", "button").props.onClick as () => void)());
  const confirm = findAll(remove.tree, (element) => element.type === ConfirmDelete)[0].props as Parameters<typeof ConfirmDelete>[0];
  expect(confirm.title).toBe("¿Eliminar MTPE-10038?");
  vi.mocked(previewDelete).mockResolvedValue(confirmation);
  vi.mocked(confirmDelete).mockResolvedValue({ deleted: confirmation.counts });
  await expect(confirm.preview()).resolves.toEqual(confirmation);
  expect(previewDelete).toHaveBeenCalledExactlyOnceWith("program", "peru");
  await confirm.confirm(confirmation);
  expect(confirmDelete).toHaveBeenCalledExactlyOnceWith("program", "peru", confirmation);
  remove.act(() => confirm.onDeleted());
  expect(router.refresh).toHaveBeenCalledOnce();
  vi.runAllTimers();
  expect(next.focus).toHaveBeenCalledOnce();
  expect(findAll(remove.tree, (element) => element.type === ConfirmDelete)).toEqual([]);
});

test("from the editor, deleting returns to the listing", () => {
  const remove = mount(DeleteProgram, { program: peru, returnHref: "/admin/programas" });
  remove.act(() => (byName(remove.tree, "Eliminar Circuito Perú", "button").props.onClick as () => void)());
  remove.act(() => (findAll(remove.tree, (element) => element.type === ConfirmDelete)[0].props.onDeleted as () => void)());
  expect(router.replace).toHaveBeenCalledExactlyOnceWith("/admin/programas");
  expect(router.refresh).not.toHaveBeenCalled();
});
