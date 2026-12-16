import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { listPickerMediaAction } from "../../../lib/media/picker-actions";
import { byName, findAll, mountHooks, queryByName, textOf } from "../../../components/programs/detail/hook-harness";
import { listLibraryAction } from "../medios/actions";
import { AdminDialog } from "../_ui/dialog";
import { useToast } from "../_ui/toast";
import { MediaPicker } from "./media-picker";
import { queuedTransitions } from "./queued-transitions";

vi.mock("react", { spy: true });
vi.mock("../../../lib/media/picker-actions", () => ({ listPickerMediaAction: vi.fn() }));
vi.mock("../medios/actions", () => ({ listLibraryAction: vi.fn() }));
vi.mock("../_ui/toast", () => ({ useToast: vi.fn() }));

const image = (id: string) => ({ id, title: `Foto ${id}`, alt: "", folder: "banners", kind: "image", width: 1600, height: 700, url: `https://media.test/${id}.webp` }) as const;
const counts = { programas: 4, tours_opcionales: 2, experiencias_pasajeros: 1, aerolineas: 0, paises_banderas: 0, banners: 3 };
const toast = vi.fn();
let settle: () => Promise<void>;

beforeEach(() => {
  settle = queuedTransitions();
  vi.mocked(useToast).mockReturnValue({ toast, dismiss: vi.fn() });
  vi.mocked(listLibraryAction).mockResolvedValue({ items: [], nextPage: null, counts, total: 10 });
});
afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

type Props = Parameters<typeof MediaPicker>[0];
async function open(props: Partial<Props> & Pick<Props, "context">) {
  const onSelect = vi.fn();
  const onClose = vi.fn();
  const harness = mountHooks(MediaPicker, { onSelect, onClose, ...props } as Props, undefined, ["PickerCard"]);
  await settle();
  harness.render();
  return { harness, onSelect, onClose };
}
const click = (harness: { act: (run: () => unknown) => unknown; tree: unknown }, name: string | RegExp) =>
  harness.act(() => (byName(harness.tree, name, "button").props.onClick as () => void)());
const dialog = (tree: unknown) => findAll(tree, (element) => element.type === AdminDialog)[0].props;
const footer = (tree: unknown) => textOf(dialog(tree).footer);
const pressed = (tree: unknown) => findAll(tree, (element) => element.props["aria-pressed"] === true).map((element) => String(element.props["aria-label"] ?? textOf(element)));

test("R5 opens in the context's folder, lists the 6 folders with counts and pages with «Cargar más»", async () => {
  vi.mocked(listPickerMediaAction).mockResolvedValueOnce({ items: [image("a"), image("b")], nextPage: 2 })
    .mockResolvedValueOnce({ items: [image("c")], nextPage: null });
  const { harness } = await open({ context: "tours" });
  expect(listPickerMediaAction).toHaveBeenCalledExactlyOnceWith("tours", { kind: "image", folder: "tours_opcionales", page: 1, pageSize: 24 });
  expect(listLibraryAction).toHaveBeenCalledWith({});
  expect(dialog(harness.tree).title).toBe("Seleccionar de la Biblioteca Visual");
  const folders = byName(harness.tree, "Carpetas", "nav");
  expect(findAll(folders, (element) => element.type === "button").map(textOf)).toEqual([
    "Todas las carpetas10", "Programas4", "Tours Opcionales2", "Experiencias de Pasajeros1", "Aerolíneas0", "Países y Banderas0", "Banners3",
  ]);
  expect(pressed(folders)).toEqual(["Tours Opcionales2"]);

  click(harness, "Cargar más");
  await settle();
  harness.render();
  expect(listPickerMediaAction).toHaveBeenLastCalledWith("tours", { kind: "image", folder: "tours_opcionales", page: 2, pageSize: 24 });
  expect(queryByName(harness.tree, "Cargar más")).toBeUndefined();
  expect(findAll(byName(harness.tree, "Imágenes de la biblioteca", "ul"), (element) => element.type === "li")).toHaveLength(3);
});

test("R9 multi picker counts use the folder's AA text color on the canvas", async () => {
  vi.mocked(listPickerMediaAction).mockResolvedValue({ items: [], nextPage: null });
  const { harness } = await open({ context: "programas", multi: true });
  const all = byName(harness.tree, /^Todas las carpetas/, "button");
  const count = byName(all, "10", "span");
  expect(all.props.className).toContain("text-mt-secondary");
  expect(count.props.className ?? "").not.toMatch(/\btext-mt-/);
});

test("UX4 single mode: choosing closes the dialog; Banners and Tours keep receiving one image", async () => {
  vi.mocked(listPickerMediaAction).mockResolvedValue({ items: [image("c")], nextPage: null });
  const { harness, onSelect, onClose } = await open({ context: "banners", title: "Elegir imagen de banner" });
  expect(dialog(harness.tree).title).toBe("Elegir imagen de banner");
  expect(dialog(harness.tree).footer).toBe(false);
  click(harness, /Foto c/);
  expect(onSelect).toHaveBeenCalledExactlyOnceWith({ id: "c", title: "Foto c", url: "https://media.test/c.webp", kind: "image" });
  expect(onClose).toHaveBeenCalledOnce();
});

test("airlines only request their images and return one logo without loading other folders", async () => {
  vi.mocked(listPickerMediaAction).mockResolvedValue({ items: [{ ...image("logo"), folder: "aerolineas" }], nextPage: null });
  const { harness, onSelect, onClose } = await open({ context: "aerolineas" });
  expect(listPickerMediaAction).toHaveBeenCalledExactlyOnceWith("aerolineas", { kind: "image", folder: "aerolineas", page: 1, pageSize: 24 });
  expect(listLibraryAction).not.toHaveBeenCalled();
  expect(queryByName(harness.tree, "Carpetas", "nav")).toBeUndefined();
  click(harness, /Foto logo/);
  expect(onSelect).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ id: "logo" }));
  expect(onClose).toHaveBeenCalledOnce();
});

test("T3 contract: single mode in programas returns an array of one image", async () => {
  vi.mocked(listPickerMediaAction).mockResolvedValue({ items: [image("c")], nextPage: null });
  const { harness, onSelect } = await open({ context: "programas" });
  expect(listPickerMediaAction).toHaveBeenCalledWith("programas", { kind: "image", folder: "programas", page: 1, pageSize: 24 });
  click(harness, /Foto c/);
  expect(onSelect).toHaveBeenCalledExactlyOnceWith([{ id: "c", title: "Foto c", url: "https://media.test/c.webp", kind: "image" }]);
});

test("R5 folders and search filter the list; «Todas las carpetas» drops the folder", async () => {
  vi.useFakeTimers();
  vi.mocked(listPickerMediaAction).mockResolvedValue({ items: [image("a")], nextPage: null });
  const { harness } = await open({ context: "pasajeros" });
  expect(listPickerMediaAction).toHaveBeenLastCalledWith("pasajeros", { kind: "image", folder: "experiencias_pasajeros", page: 1, pageSize: 24 });
  click(harness, /^Todas las carpetas/);
  await settle();
  harness.render();
  expect(listPickerMediaAction).toHaveBeenLastCalledWith("pasajeros", { kind: "image", page: 1, pageSize: 24 });
  const search = byName(harness.tree, "Buscar por nombre o etiqueta", "input");
  expect(search.props.placeholder).toBe("Buscar por nombre o etiqueta (ej. capadocia, opcional, dubái)...");
  harness.act(() => (search.props.onChange as (event: object) => void)({ currentTarget: { value: "capadocia" } }));
  vi.advanceTimersByTime(300);
  harness.render();
  await settle();
  harness.render();
  expect(listPickerMediaAction).toHaveBeenLastCalledWith("pasajeros", { kind: "image", search: "capadocia", page: 1, pageSize: 24 });
  expect(listLibraryAction).toHaveBeenLastCalledWith({ search: "capadocia" });
});

test("D12 UX4 multi mode: checkbox, counter, disabled confirm, «Ya añadida» and the chosen images in order", async () => {
  vi.mocked(listPickerMediaAction).mockResolvedValue({ items: [image("a"), image("b"), image("c")], nextPage: null });
  const { harness, onSelect, onClose } = await open({ context: "programas", multi: true, excludeIds: ["b"] });
  expect(footer(harness.tree)).toContain("0 imagen(es) seleccionada(s)");
  expect(byName(harness.tree, "Añadir seleccionadas").props.disabled).toBe(true);
  const taken = byName(harness.tree, /Foto b/, "button");
  expect(taken.props.disabled).toBe(true);
  expect(textOf(taken)).toContain("Ya añadida");

  click(harness, /Foto c/);
  click(harness, /Foto a/);
  expect(onClose).not.toHaveBeenCalled();
  expect(pressed(byName(harness.tree, "Imágenes de la biblioteca", "ul"))).toEqual(["Foto a, 1600 × 700", "Foto c, 1600 × 700"]);
  expect(footer(harness.tree)).toContain("2 imagen(es) seleccionada(s)");
  click(harness, /Foto a/);
  click(harness, /Foto a/);
  click(harness, "Añadir seleccionadas");
  expect(onSelect).toHaveBeenCalledExactlyOnceWith([
    { id: "c", title: "Foto c", url: "https://media.test/c.webp", kind: "image" },
    { id: "a", title: "Foto a", url: "https://media.test/a.webp", kind: "image" },
  ]);
  expect(onClose).toHaveBeenCalledOnce();
});

test("UX4 R5 an upload goes to the context route and lands first and selected in multi mode", async () => {
  vi.mocked(listPickerMediaAction).mockResolvedValue({ items: [image("a")], nextPage: null });
  const fetch = vi.fn(async () => Response.json({ data: image("nueva") }, { status: 201 }));
  vi.stubGlobal("fetch", fetch);
  const { harness } = await open({ context: "pasajeros", multi: true });
  const file = new File(["x"], "familia.lima.png", { type: "image/png" });
  const input = findAll(harness.tree, (element) => element.type === "input" && element.props.type === "file")[0];
  expect(input.props.accept).toBe("image/jpeg,image/png,image/webp,image/avif");
  harness.act(() => (input.props.onChange as (event: object) => void)({ currentTarget: { files: [file], value: "" } }));
  await settle();
  harness.render();
  const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
  expect(url).toBe("/admin/selector-medios/pasajeros");
  expect((init.body as FormData).get("file")).toBe(file);
  expect((init.body as FormData).get("title")).toBe("familia.lima");
  expect((init.body as FormData).get("alt")).toBe("familia.lima");
  expect(findAll(byName(harness.tree, "Imágenes de la biblioteca", "ul"), (element) => element.type === "li").map(textOf)[0]).toContain("Foto nueva");
  expect(footer(harness.tree)).toContain("1 imagen(es) seleccionada(s)");
});

test.each([
  [413, "La imagen supera el límite de 10 MB."],
  [403, "Tu rol no permite subir imágenes aquí."],
  [400, "El archivo no es una imagen válida (JPG, PNG, WebP o AVIF)."],
  [502, "No se pudo subir la imagen. Inténtalo de nuevo."],
])("UX7 explains an upload answered with %i in a toast", async (status, message) => {
  vi.mocked(listPickerMediaAction).mockResolvedValue({ items: [], nextPage: null });
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({ error: { code: "X", details: [] } }, { status })));
  const { harness } = await open({ context: "banners" });
  expect(textOf(harness.tree)).toContain("No hay imágenes en esta carpeta con ese filtro.");
  const input = findAll(harness.tree, (element) => element.type === "input" && element.props.type === "file")[0];
  harness.act(() => (input.props.onChange as (event: object) => void)({ currentTarget: { files: [new File(["x"], "a.png")], value: "" } }));
  await settle();
  expect(toast).toHaveBeenCalledExactlyOnceWith(`a.png. ${message}`, "error");
});

test("R7 shows a retry when the list cannot load", async () => {
  vi.mocked(listPickerMediaAction).mockResolvedValueOnce({ error: "forbidden" }).mockResolvedValueOnce({ items: [image("a")], nextPage: null });
  const { harness } = await open({ context: "banners" });
  expect(findAll(harness.tree, (element) => element.props.role === "alert").map(textOf)).toContain("No se pudieron cargar las imágenes.");
  click(harness, "Reintentar");
  await settle();
  harness.render();
  expect(byName(harness.tree, /Foto a/, "button")).toBeTruthy();
});

test("spec 005 the banner main media also lists existing videos, labelled as such; upload stays image-only", async () => {
  const video = { ...image("v"), kind: "video", title: "Spot Turquía", url: "https://video.test/v" } as const;
  vi.mocked(listPickerMediaAction).mockResolvedValueOnce({ items: [image("a"), video], nextPage: null });
  const { harness, onSelect } = await open({ context: "banners", videos: true });
  expect(listPickerMediaAction).toHaveBeenCalledExactlyOnceWith("banners", { folder: "banners", page: 1, pageSize: 24 });
  const button = byName(harness.tree, /Spot Turquía/, "button");
  expect(button.props["aria-label"]).toMatch(/^Video: Spot Turquía/);
  expect(findAll(button, (element) => element.props.children === "Video").length).toBeGreaterThan(0);
  click(harness, /Spot Turquía/);
  expect(onSelect).toHaveBeenCalledExactlyOnceWith({ id: "v", title: "Spot Turquía", url: "https://video.test/v", kind: "video" });
});
