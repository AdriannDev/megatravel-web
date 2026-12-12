import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { listPickerMediaAction } from "../../../lib/media/picker-actions";
import { byName, findAll, mountHooks, queryByName, textOf } from "../../../components/programs/detail/hook-harness";
import { MediaPicker } from "./media-picker";
import { queuedTransitions } from "./queued-transitions";

vi.mock("react", { spy: true });
vi.mock("../../../lib/media/picker-actions", () => ({ listPickerMediaAction: vi.fn() }));

const image = (id: string) => ({ id, title: `Foto ${id}`, alt: "", folder: "banners", kind: "image", width: 1600, height: 700, url: `https://media.test/${id}.webp` }) as const;
let settle: () => Promise<void>;

beforeEach(() => {
  settle = queuedTransitions();
});
afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

async function open(context: "banners" | "tours" = "banners", videos?: boolean) {
  const onSelect = vi.fn();
  const onClose = vi.fn();
  const harness = mountHooks(MediaPicker, { context, title: "Elegir imagen de banner", onSelect, onClose, videos });
  await settle();
  harness.render();
  return { harness, onSelect, onClose };
}

test("R7 lists only images of its context, pages with «Cargar más» and returns the chosen image", async () => {
  vi.mocked(listPickerMediaAction).mockResolvedValueOnce({ items: [image("a"), image("b")], nextPage: 2 })
    .mockResolvedValueOnce({ items: [image("c")], nextPage: null });
  const { harness, onSelect, onClose } = await open("tours");
  expect(listPickerMediaAction).toHaveBeenCalledExactlyOnceWith("tours", { kind: "image", page: 1, pageSize: 24 });
  expect(findAll(harness.tree, (element) => element.props["aria-pressed"] !== undefined)).toHaveLength(2);
  expect(byName(harness.tree, "Usar imagen").props.disabled).toBe(true);

  harness.act(() => (byName(harness.tree, "Cargar más").props.onClick as () => void)());
  await settle();
  harness.render();
  expect(listPickerMediaAction).toHaveBeenLastCalledWith("tours", { kind: "image", page: 2, pageSize: 24 });
  expect(queryByName(harness.tree, "Cargar más")).toBeUndefined();

  harness.act(() => (byName(harness.tree, /Foto c/, "button").props.onClick as () => void)());
  expect(byName(harness.tree, /Foto c/, "button").props["aria-pressed"]).toBe(true);
  expect(findAll(harness.tree, (element) => element.type === "p").map(textOf)).toContain("1 imagen seleccionada");
  harness.act(() => (byName(harness.tree, "Usar imagen").props.onClick as () => void)());
  expect(onSelect).toHaveBeenCalledExactlyOnceWith({ id: "c", title: "Foto c", url: "https://media.test/c.webp", kind: "image" });
  expect(onClose).toHaveBeenCalledOnce();
});

test("R7 uploads through the context route and selects the new image", async () => {
  vi.mocked(listPickerMediaAction).mockResolvedValue({ items: [], nextPage: null });
  const fetch = vi.fn(async () => Response.json({ data: image("nueva") }, { status: 201 }));
  vi.stubGlobal("fetch", fetch);
  const { harness } = await open("banners");
  expect(textOf(harness.tree)).toContain("Aún no hay imágenes en esta carpeta.");
  const file = new File(["x"], "verano.png", { type: "image/png" });
  const input = findAll(harness.tree, (element) => element.type === "input" && element.props.type === "file")[0];
  expect(input.props.accept).toBe("image/jpeg,image/png,image/webp,image/avif");
  harness.act(() => (input.props.onChange as (event: object) => void)({ currentTarget: { files: [file], value: "" } }));
  await settle();
  harness.render();
  const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
  expect(url).toBe("/admin/selector-medios/banners");
  expect((init.body as FormData).get("file")).toBe(file);
  expect((init.body as FormData).get("title")).toBe("verano.png");
  expect(byName(harness.tree, /Foto nueva/, "button").props["aria-pressed"]).toBe(true);
});

test.each([
  [413, "La imagen supera el límite de 10 MB."],
  [403, "Tu rol no permite subir imágenes aquí."],
  [400, "El archivo no es una imagen válida (JPG, PNG, WebP o AVIF)."],
  [502, "No se pudo subir la imagen. Inténtalo de nuevo."],
])("R7 explains an upload answered with %i", async (status, message) => {
  vi.mocked(listPickerMediaAction).mockResolvedValue({ items: [], nextPage: null });
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({ error: { code: "X", details: [] } }, { status })));
  const { harness } = await open();
  const input = findAll(harness.tree, (element) => element.type === "input" && element.props.type === "file")[0];
  harness.act(() => (input.props.onChange as (event: object) => void)({ currentTarget: { files: [new File(["x"], "a.png")], value: "" } }));
  await settle();
  harness.render();
  expect(findAll(harness.tree, (element) => element.props.role === "alert").map(textOf)).toContain(message);
});

test("R7 shows a retry when the list cannot load", async () => {
  vi.mocked(listPickerMediaAction).mockResolvedValueOnce({ error: "forbidden" }).mockResolvedValueOnce({ items: [image("a")], nextPage: null });
  const { harness } = await open();
  expect(findAll(harness.tree, (element) => element.props.role === "alert").map(textOf)).toContain("No se pudieron cargar las imágenes.");
  harness.act(() => (byName(harness.tree, "Reintentar").props.onClick as () => void)());
  await settle();
  harness.render();
  expect(byName(harness.tree, /Foto a/, "button")).toBeTruthy();
});

test("spec 005 the banner main media also lists existing videos, labelled as such; upload stays image-only", async () => {
  const video = { ...image("v"), kind: "video", title: "Spot Turquía", url: "https://video.test/v" } as const;
  vi.mocked(listPickerMediaAction).mockResolvedValueOnce({ items: [image("a"), video], nextPage: null });
  const { harness, onSelect } = await open("banners", true);
  expect(listPickerMediaAction).toHaveBeenCalledExactlyOnceWith("banners", { page: 1, pageSize: 24 });
  const button = byName(harness.tree, /Spot Turquía/, "button");
  expect(button.props["aria-label"]).toMatch(/^Video: Spot Turquía/);
  expect(findAll(button, (element) => element.props.children === "Video").length).toBeGreaterThan(0);
  const input = findAll(harness.tree, (element) => element.type === "input" && element.props.type === "file")[0];
  expect(input.props.accept).toBe("image/jpeg,image/png,image/webp,image/avif");
  harness.act(() => (button.props.onClick as () => void)());
  harness.act(() => (byName(harness.tree, "Usar selección").props.onClick as () => void)());
  expect(onSelect).toHaveBeenCalledExactlyOnceWith({ id: "v", title: "Spot Turquía", url: "https://video.test/v", kind: "video" });
});
