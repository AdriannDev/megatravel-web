import { useTransition } from "react";
import { renderToReadableStream } from "react-dom/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { verifySession } from "../../../lib/auth/dal";
import { listLibrary } from "../../../lib/media/library";
import { byName, findAll, mountHooks, queryByName, textOf } from "../../../components/programs/detail/hook-harness";
import { queuedTransitions } from "../_picker/queued-transitions";
import { AdminDialog } from "../_ui/dialog";
import { useToast } from "../_ui/toast";
import { MediaLibrary } from "./_biblioteca/library";
import { deleteMediaAssetAction, listLibraryAction, mediaUsageAction, updateMediaAssetAction } from "./actions";
import MediaLibraryPage from "./page";

vi.mock("react", { spy: true });
vi.mock("../../../lib/auth/dal", () => ({ verifySession: vi.fn() }));
vi.mock("../../../lib/media/library", () => ({ listLibrary: vi.fn() }));
vi.mock("./actions", () => ({ listLibraryAction: vi.fn(), mediaUsageAction: vi.fn(), deleteMediaAssetAction: vi.fn(), updateMediaAssetAction: vi.fn() }));
vi.mock("../_ui/toast", () => ({ useToast: vi.fn() }));

const asset = (id: string, extra: object = {}) => ({
  id, folder: "programas", title: `Capadocia ${id}`, alt: "Globos", tags: ["turquía", "globos", "amanecer"], url: `https://media.test/${id}.webp`,
  width: 1600, height: 1200, createdAt: "2026-12-14T15:00:00.000Z", usageCount: 2, ...extra,
}) as const;
const counts = { programas: 2, tours_opcionales: 1, experiencias_pasajeros: 0, aerolineas: 0, paises_banderas: 0, banners: 1 };
const result = (items = [asset("a"), asset("b", { folder: "banners", title: "Hero verano", usageCount: 0 })], nextPage: number | null = null) =>
  ({ items, nextPage, counts, total: 4 }) as never;
const noUsage = { programs: [], banners: [], tours: [] };
const toast = vi.fn();
let settle: () => Promise<void>;

beforeEach(() => void vi.mocked(useToast).mockReturnValue({ toast, dismiss: vi.fn() }));
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

const roles = [
  ["administrador", true, true], ["producto", true, false], ["marketing", true, false], ["ventas", false, false], ["reservas", false, false],
] as const;

test.each(roles)("R1 R2 UX5 %s sees the prototype library with only its controls", async (role, canWrite, canDelete) => {
  vi.mocked(verifySession).mockResolvedValue({ userId: "user", role });
  vi.mocked(listLibrary).mockResolvedValue(result());
  const html = await new Response(await renderToReadableStream(await MediaLibraryPage())).text();
  expect(listLibrary).toHaveBeenCalledExactlyOnceWith({});
  for (const text of ["Activos Reutilizables Ordenados", "Biblioteca Visual", "Carpetas (6)", "Todas las carpetas", "Tours Opcionales",
    "Experiencias de Pasajeros", "Países y Banderas", "4 archivo(s)", "Capadocia a", "1600 × 1200 px", "14 dic. 2026", "turquía", "globos", "Usada en 2"]) {
    expect(html).toContain(text);
  }
  expect(html).toContain('placeholder="Buscar imagen por título o etiqueta..."');
  expect(html).not.toContain("amanecer");
  expect(html).toContain('alt="Globos"');
  expect(html.includes("Subir imágenes")).toBe(canWrite);
  expect(html.includes("Carpeta: Programas")).toBe(canWrite);
  expect(html.includes('aria-label="Editar datos de Capadocia a"')).toBe(canWrite);
  expect(html.includes('aria-label="Eliminar Capadocia a"')).toBe(canDelete);
  expect(html.includes("Solo lectura")).toBe(!canWrite);
});

test("the page offers a retry when the library cannot load", async () => {
  vi.mocked(verifySession).mockResolvedValue({ userId: "user", role: "ventas" });
  vi.mocked(listLibrary).mockRejectedValue(new Error("db"));
  const html = await new Response(await renderToReadableStream(await MediaLibraryPage())).text();
  expect(html).toContain("No se pudo cargar la Biblioteca Visual.");
  expect(html).toContain("Reintentar");
});

function mount(props: Partial<Parameters<typeof MediaLibrary>[0]> = {}) {
  settle = queuedTransitions();
  vi.mocked(useToast).mockReturnValue({ toast, dismiss: vi.fn() });
  return mountHooks(MediaLibrary, { initial: result(), canWrite: true, canDelete: true, ...props }, undefined,
    ["LibraryCard", "FolderList", "EditDialog", "DeleteDialog", "UsageList"]);
}
type Harness = ReturnType<typeof mount>;
const click = (harness: Harness, name: string | RegExp) => harness.act(() => (byName(harness.tree, name, "button").props.onClick as () => void)());
const grid = (harness: Harness) => findAll(byName(harness.tree, "Imágenes de la biblioteca", "ul"), (element) => element.type === "li").map(textOf);
const dialog = (harness: Harness) => findAll(harness.tree, (element) => element.type === AdminDialog)[0]?.props;

test("UX10 folders are buttons with aria-pressed and counts; a folder reloads the list", async () => {
  const harness = mount();
  const folders = byName(harness.tree, "Carpetas", "nav");
  expect(findAll(folders, (element) => element.type === "button").map(textOf)).toEqual([
    "Todas las carpetas4", "Programas2", "Tours Opcionales1", "Experiencias de Pasajeros0", "Aerolíneas0", "Países y Banderas0", "Banners1",
  ]);
  expect(findAll(folders, (element) => element.props["aria-pressed"] === true).map(textOf)).toEqual(["Todas las carpetas4"]);
  vi.mocked(listLibraryAction).mockResolvedValue(result([asset("b", { folder: "banners", title: "Hero verano" })]));
  click(harness, /^Banners/);
  await settle();
  harness.render();
  expect(listLibraryAction).toHaveBeenCalledExactlyOnceWith({ folder: "banners", page: 1 });
  expect(grid(harness)).toHaveLength(1);
  expect(byName(harness.tree, "Carpeta destino al subir", "select").props.value).toBe("banners");
});

test("B1 search is partial by title or tag and «Cargar más» appends the next page", async () => {
  vi.useFakeTimers();
  const harness = mount({ initial: result([asset("a")], 2) });
  vi.mocked(listLibraryAction).mockResolvedValueOnce(result([asset("c")], null));
  click(harness, "Cargar más");
  await settle();
  harness.render();
  expect(listLibraryAction).toHaveBeenLastCalledWith({ page: 2 });
  expect(grid(harness)).toHaveLength(2);
  expect(queryByName(harness.tree, "Cargar más")).toBeUndefined();

  vi.mocked(listLibraryAction).mockResolvedValueOnce(result([asset("c")], null));
  const search = byName(harness.tree, "Buscar imagen por título o etiqueta", "input");
  harness.act(() => (search.props.onChange as (event: object) => void)({ currentTarget: { value: "capa" } }));
  vi.advanceTimersByTime(300);
  harness.render();
  await settle();
  harness.render();
  expect(listLibraryAction).toHaveBeenLastCalledWith({ search: "capa", page: 1 });
  expect(grid(harness)).toHaveLength(1);
});

test("UX7 uploads every file to the target folder, toasts each error without stopping and reloads", async () => {
  const fetch = vi.fn(async (_url: string, init: RequestInit) => (init.body as FormData).get("title") === "malo"
    ? Response.json({ error: { code: "PAYLOAD_TOO_LARGE", details: [] } }, { status: 413 })
    : Response.json({ data: { id: "n", title: "cusco" } }, { status: 201 }));
  vi.stubGlobal("fetch", fetch);
  vi.mocked(listLibraryAction).mockResolvedValue(result());
  const harness = mount();
  const select = byName(harness.tree, "Carpeta destino al subir", "select");
  expect(findAll(select, (element) => element.type === "option").map(textOf)).toContain("Carpeta: Banners");
  harness.act(() => (select.props.onChange as (event: object) => void)({ currentTarget: { value: "experiencias_pasajeros" } }));
  const input = findAll(harness.tree, (element) => element.type === "input" && element.props.type === "file")[0];
  expect(input.props.multiple).toBe(true);
  const files = [new File(["x"], "malo.png"), new File(["y"], "cusco.jpg")];
  harness.act(() => (input.props.onChange as (event: object) => void)({ currentTarget: { files, value: "" } }));
  await settle();
  harness.render();
  expect(fetch).toHaveBeenCalledTimes(2);
  const sent = fetch.mock.calls.map(([url, init]) => [url, ...["folder", "title", "alt"].map((key) => (init.body as FormData).get(key))]);
  expect(sent).toEqual([
    ["/api/admin/medios/imagen", "experiencias_pasajeros", "malo", "malo"],
    ["/api/admin/medios/imagen", "experiencias_pasajeros", "cusco", "cusco"],
  ]);
  expect(toast).toHaveBeenCalledWith("malo.png. La imagen supera el límite de 10 MB.", "error");
  expect(toast).toHaveBeenCalledWith("Imagen «cusco» guardada en Experiencias de Pasajeros.");
  expect(listLibraryAction).toHaveBeenCalledWith({ page: 1 });
});

test("D10 «Editar datos» saves title, alt and tags", async () => {
  const harness = mount();
  click(harness, "Editar datos de Capadocia a");
  expect(dialog(harness).title).toBe("Editar datos");
  const input = (name: string) => findAll(harness.tree, (element) => element.type === "input" && element.props.name === name)[0];
  expect([input("title").props.value, input("alt").props.value, input("tags").props.value])
    .toEqual(["Capadocia a", "Globos", "turquía, globos, amanecer"]);
  harness.act(() => (input("title").props.onChange as (event: object) => void)({ currentTarget: { value: "Capadocia al amanecer" } }));
  harness.act(() => (input("tags").props.onChange as (event: object) => void)({ currentTarget: { value: "turquía, globos" } }));
  vi.mocked(updateMediaAssetAction).mockResolvedValue({ id: "a" });
  harness.act(() => (findAll(harness.tree, (element) => element.type === "form")[0].props.onSubmit as (event: object) => void)({ preventDefault() {} }));
  await settle();
  harness.render();
  expect(updateMediaAssetAction).toHaveBeenCalledExactlyOnceWith({ id: "a", title: "Capadocia al amanecer", alt: "Globos", tags: ["turquía", "globos"] });
  expect(toast).toHaveBeenCalledWith("Datos del recurso guardados.");
  expect(dialog(harness)).toBeUndefined();
  expect(grid(harness)[0]).toContain("Capadocia al amanecer");
});

test("R9 UX3 Cancelar stays focusable when usage arrives before the transition settles", async () => {
  vi.mocked(mediaUsageAction).mockResolvedValue(noUsage);
  const harness = mount();
  click(harness, "Eliminar Hero verano");
  expect(textOf(dialog(harness).footer)).toBe("Cancelar");
  await settle();
  vi.mocked(useTransition).mockReturnValue([true, vi.fn()]);
  harness.render();
  const cancel = byName(dialog(harness).footer, "Cancelar", "button");
  expect(cancel.props["data-initial-focus"]).toBe(true);
  expect(cancel.props.disabled).toBeFalsy();
  expect(byName(dialog(harness).footer, "Eliminando…", "button").props.disabled).toBe(true);
});

test("UX3 an unused asset is deleted after confirming, with «Cancelar» focused first", async () => {
  vi.mocked(mediaUsageAction).mockResolvedValue(noUsage);
  const harness = mount();
  click(harness, "Eliminar Hero verano");
  await settle();
  harness.render();
  expect(mediaUsageAction).toHaveBeenCalledExactlyOnceWith("b");
  expect(dialog(harness).title).toBe("¿Eliminar recurso?");
  expect(dialog(harness).alert).toBe(true);
  expect(textOf(dialog(harness).footer)).toBe("CancelarEliminar");
  expect(findAll(dialog(harness).footer, (element) => element.props["data-initial-focus"] !== undefined).map(textOf)).toEqual(["Cancelar"]);
  vi.mocked(deleteMediaAssetAction).mockResolvedValue({ ok: true });
  harness.act(() => (byName(dialog(harness).footer, "Eliminar", "button").props.onClick as () => void)());
  await settle();
  harness.render();
  expect(deleteMediaAssetAction).toHaveBeenCalledExactlyOnceWith("b");
  expect(toast).toHaveBeenCalledWith("Recurso eliminado de la Biblioteca Visual.", "info");
  expect(grid(harness)).toHaveLength(1);
  expect(textOf(harness.tree)).toContain("3 archivo(s)");
});

test("R3 UX3 an asset in use lists where with links and offers no «Eliminar»", async () => {
  vi.mocked(mediaUsageAction).mockResolvedValue({
    programs: [{ id: "p1", mtpe: "MTPE-10038", title: "Turquía clásica", slot: "gallery" }],
    banners: [{ id: "b1", slot: "hero:mobile", title: "Verano" }],
    tours: [{ id: "t1", name: "Globo en Capadocia" }],
  });
  const harness = mount();
  click(harness, "Eliminar Capadocia a");
  await settle();
  harness.render();
  const links = findAll(dialog(harness).children, (element) => typeof element.props.href === "string").map((element) => [element.props.href, textOf(element)]);
  expect(links).toEqual([
    ["/admin/programas/p1?seccion=media-resources", "MTPE-10038 · Turquía clásica · Galería"],
    ["/admin/banners", "Verano · Banner hero (móvil)"],
    ["/admin/catalogos/tours-opcionales", "Globo en Capadocia"],
  ]);
  expect(textOf(dialog(harness).children)).toContain("Usado en");
  expect(queryByName(dialog(harness).footer, "Eliminar", "button")).toBeUndefined();
});

test("R3 a delete rejected as in use shows the usage instead", async () => {
  vi.mocked(mediaUsageAction).mockResolvedValue(noUsage);
  vi.mocked(deleteMediaAssetAction).mockResolvedValue({ error: "in_use", usage: { ...noUsage, tours: [{ id: "t1", name: "Globo" }] } });
  const harness = mount();
  click(harness, "Eliminar Hero verano");
  await settle();
  harness.render();
  harness.act(() => (byName(dialog(harness).footer, "Eliminar", "button").props.onClick as () => void)());
  await settle();
  harness.render();
  expect(textOf(dialog(harness).children)).toContain("Globo");
  expect(grid(harness)).toHaveLength(2);
});
