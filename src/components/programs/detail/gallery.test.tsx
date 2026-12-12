import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import { DetailDialog } from "./dialog";
import { Gallery, GalleryDialog } from "./gallery";
import { byName, findAll, mountHooks, queryByName, stubMatchMedia, textOf } from "./hook-harness";

vi.mock("react", { spy: true });
afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const photo = (name: string) => ({ url: `https://media.example.com/${name}.jpg`, alt: name });
const photos = ["Acrópolis", "Plaka", "Meteora", "Delfos", "Santorini", "Mykonos", "Rodas", "Creta"].map(photo);
type Handler = (event?: unknown) => void;
const call = (element: { props: Record<string, unknown> }, name: string, event?: unknown) => (element.props[name] as Handler)(event);

function openDialog(props: Partial<Parameters<typeof GalleryDialog>[0]> = {}, reducedMotion = false) {
  stubMatchMedia(reducedMotion ? ["(prefers-reduced-motion: reduce)"] : []);
  vi.useFakeTimers();
  const onClose = vi.fn();
  const harness = mountHooks(GalleryDialog, { photos: photos.slice(0, 3), title: "Galería del programa", subtitle: "Grecia clásica", onClose, ...props });
  const dialog = () => findAll(harness.tree, (element) => element.type === DetailDialog)[0];
  const caption = () => textOf(findAll(dialog().props.footer, (element) => element.type === "p")[0]);
  return { harness, dialog, caption, onClose };
}

test("shows the photo, its «i / N · label» caption and moves with the arrows, wrapping at the ends", () => {
  const { harness, caption, dialog } = openDialog({ initialIndex: 1 });
  expect(dialog().props).toMatchObject({ title: "Galería del programa", subtitle: "Grecia clásica", size: "gallery" });
  expect(caption()).toBe("2 / 3 · Plaka");
  harness.act(() => call(byName(harness.tree, "Foto siguiente"), "onClick"));
  expect(caption()).toBe("3 / 3 · Meteora");
  harness.act(() => call(byName(harness.tree, "Foto siguiente"), "onClick"));
  expect(caption()).toBe("1 / 3 · Acrópolis");
  harness.act(() => call(byName(harness.tree, "Foto anterior"), "onClick"));
  expect(caption()).toBe("3 / 3 · Meteora");
  expect(findAll(harness.tree, (element) => element.props.alt === "Meteora")).toHaveLength(1);
});

test("moves with ← and → and ignores other keys", () => {
  const { harness, caption, dialog } = openDialog();
  const key = (name: string) => {
    const event = { key: name, preventDefault: vi.fn() };
    harness.act(() => call(dialog(), "onKeyDown", event));
    return event.preventDefault;
  };
  expect(key("ArrowRight")).toHaveBeenCalled();
  expect(caption()).toBe("2 / 3 · Plaka");
  expect(key("ArrowLeft")).toHaveBeenCalled();
  expect(caption()).toBe("1 / 3 · Acrópolis");
  expect(key("Enter")).not.toHaveBeenCalled();
  expect(caption()).toBe("1 / 3 · Acrópolis");
});

test("changes photo with a touch swipe of at least 45 px", () => {
  const { harness, caption } = openDialog();
  const [stage] = findAll(harness.tree, (element) => typeof element.props.onPointerDown === "function");
  const swipe = (from: number, to: number, pointerType = "touch") => {
    const target = { closest: () => null };
    const currentTarget = { setPointerCapture: vi.fn() };
    harness.act(() => call(stage, "onPointerDown", { pointerType, isPrimary: true, clientX: from, pointerId: 1, target, currentTarget }));
    harness.act(() => call(findAll(harness.tree, (element) => typeof element.props.onPointerUp === "function")[0], "onPointerUp", { clientX: to }));
  };
  swipe(200, 170);
  expect(caption()).toBe("1 / 3 · Acrópolis");
  swipe(200, 155);
  expect(caption()).toBe("2 / 3 · Plaka");
  swipe(100, 160);
  expect(caption()).toBe("1 / 3 · Acrópolis");
  swipe(200, 100, "mouse");
  expect(caption()).toBe("1 / 3 · Acrópolis");
});

test("plays every 2.8 s with a silent caption and stops with «Pausar»", () => {
  const { harness, caption, dialog } = openDialog({ autoplay: true });
  const live = () => findAll(dialog().props.footer, (element) => element.type === "p")[0].props["aria-live"];
  expect(live()).toBe("off");
  harness.act(() => vi.advanceTimersByTime(2800));
  expect(caption()).toBe("2 / 3 · Plaka");
  harness.act(() => call(byName(dialog().props.footer, /Pausar/, "button"), "onClick"));
  expect(live()).toBe("polite");
  harness.act(() => vi.advanceTimersByTime(6000));
  expect(caption()).toBe("2 / 3 · Plaka");
  expect(queryByName(dialog().props.footer, "Reproducir fotos", "button")).toBeDefined();
});

test("does not start the slideshow with prefers-reduced-motion", () => {
  const { harness, caption, dialog } = openDialog({ autoplay: true }, true);
  harness.act(() => vi.advanceTimersByTime(6000));
  expect(caption()).toBe("1 / 3 · Acrópolis");
  expect(queryByName(dialog().props.footer, "Reproducir fotos", "button")).toBeDefined();
});

test("shows «Galería en preparación» without photos", () => {
  const markup = renderToStaticMarkup(<Gallery photos={[]} title="Grecia clásica" />);
  expect(markup).toContain("Galería en preparación");
  expect(markup).not.toContain("<button");
});

test("renders the cover, the counter and up to six thumbnails with «+N fotos»", () => {
  const markup = renderToStaticMarkup(<Gallery photos={photos} title="Grecia clásica" />);
  expect(markup).toContain('aria-label="Ampliar la foto del programa"');
  expect(markup).toContain('aria-label="Abrir galería de 8 fotos"');
  expect(markup).toContain("1 / 8");
  expect(markup.match(/data-thumb=/g)).toHaveLength(6);
  expect(markup).toContain('aria-label="Ver todas las fotos de la galería"');
  expect(markup).toContain("+3 fotos");
  expect(markup).not.toContain("Rodas");

  const few = renderToStaticMarkup(<Gallery photos={photos.slice(0, 2)} title="Grecia clásica" />);
  expect(few.match(/data-thumb=/g)).toHaveLength(2);
  expect(few).not.toContain("fotos</span>");
});

test("opens the dialog on the chosen photo, playing from the third thumbnail", () => {
  stubMatchMedia();
  const harness = mountHooks(Gallery, { photos, title: "Grecia clásica" });
  const dialog = () => findAll(harness.tree, (element) => element.type === GalleryDialog)[0];
  expect(dialog()).toBeUndefined();

  harness.act(() => call(byName(harness.tree, "Ampliar Delfos"), "onClick"));
  expect(dialog().props).toMatchObject({ initialIndex: 3, autoplay: false, title: "Galería del programa", subtitle: "Grecia clásica" });
  harness.act(() => call(dialog(), "onClose"));
  expect(dialog()).toBeUndefined();

  harness.act(() => call(findAll(harness.tree, (element) => element.props["data-thumb"] === 2)[0], "onClick"));
  expect(dialog().props).toMatchObject({ initialIndex: 2, autoplay: true, title: "Vista previa del viaje" });
});
