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

test("preloads only the cover and offers every thumbnail, including the cover", () => {
  const markup = renderToStaticMarkup(<Gallery photos={photos} title="Grecia clásica" />);
  expect(markup.match(/rel="preload"/g)).toHaveLength(1);
  expect(markup).toContain("1 / 8");
  expect(markup.match(/data-thumb=/g)).toHaveLength(8);
  expect(markup.match(/aria-pressed="true"/g)).toHaveLength(1);
  expect(markup).toContain("Creta");
});

function mountGallery(items = photos) {
  const harness = mountHooks(Gallery, { photos: items, title: "Grecia clásica" });
  const dialog = () => findAll(harness.tree, (element) => element.type === GalleryDialog)[0];
  const click = (name: string) => harness.act(() => call(byName(harness.tree, name, "button"), "onClick"));
  const status = () => textOf(findAll(harness.tree, (element) => element.props["aria-live"] === "polite")[0]);
  const selected = () => findAll(harness.tree, (element) => element.props["aria-pressed"] === true).map((item) => item.props["data-thumb"]);
  return { harness, dialog, click, status, selected };
}

test("a single image still opens in the dialog without navigation", () => {
  const { harness, click, dialog } = mountGallery(photos.slice(0, 1));
  expect(queryByName(harness.tree, "Imagen anterior")).toBeUndefined();
  expect(queryByName(harness.tree, "Imagen siguiente")).toBeUndefined();
  click("Ampliar galería");
  expect(dialog().props.initialIndex).toBe(0);
});

test("changes the hero inline, stops at each end and keeps the controls focusable", () => {
  const { harness, click, status, selected } = mountGallery(photos.slice(0, 2));
  const inactive = (name: string) => {
    const { props } = byName(harness.tree, name);
    expect(props["aria-disabled"]).toBe(true);
    expect(props.disabled).toBeFalsy();
    click(name);
  };
  inactive("Imagen anterior");
  expect(selected()).toEqual([0]);
  click("Imagen siguiente");
  inactive("Imagen siguiente");
  expect(selected()).toEqual([1]);
  expect(status()).toBe("Imagen 2 de 2");
  expect(findAll(harness.tree, (item) => item.props.alt === "Plaka")[0].props.preload).toBeFalsy();
  click("Imagen anterior");
  expect(status()).toBe("Imagen 1 de 2");
});

test("thumbnail selection never plays or opens the dialog, zoom opens the active item", () => {
  const { harness, click, dialog, selected } = mountGallery();
  click("Ver Meteora");
  expect(dialog()).toBeUndefined();
  expect(selected()).toEqual([2]);
  expect(findAll(harness.tree, (item) => item.props.alt === "Meteora")).toHaveLength(1);
  click("Ampliar galería");
  expect(dialog().props).toMatchObject({ initialIndex: 2, title: "Galería del programa", subtitle: "Grecia clásica" });
  expect(dialog().props.autoplay).toBeFalsy();
  harness.act(() => call(dialog(), "onClose"));
  expect(dialog()).toBeUndefined();
  expect(selected()).toEqual([2]);
});

test("only unmodified horizontal arrows navigate within the focused gallery", () => {
  const { harness, status } = mountGallery();
  const key = (key: string, altKey = false) => {
    const event = { key, altKey, preventDefault: vi.fn() };
    const group = findAll(harness.tree, (item) => typeof item.props.onKeyDown === "function")[0];
    harness.act(() => call(group, "onKeyDown", event));
    return event.preventDefault;
  };
  expect(key("ArrowRight")).toHaveBeenCalled();
  expect(status()).toBe("Imagen 2 de 8");
  expect(key("ArrowDown")).not.toHaveBeenCalled();
  expect(key("ArrowLeft", true)).not.toHaveBeenCalled();
  expect(status()).toBe("Imagen 2 de 8");
  expect(key("ArrowLeft")).toHaveBeenCalled();
  expect(status()).toBe("Imagen 1 de 8");
});

test("announces a direct MP4 and leaves playback to the user in both views", () => {
  const items = [photos[0], { url: "https://media.example.com/viaje.MP4?v=1", alt: "Viaje" }];
  const { harness, click, status } = mountGallery(items);
  click("Imagen siguiente");
  expect(status()).toBe("Video 2 de 2");
  const modal = openDialog({ photos: items, initialIndex: 1 });
  for (const tree of [harness.tree, modal.harness.tree]) {
    const [video] = findAll(tree, (item) => item.type === "video");
    expect(video.props).toMatchObject({ src: items[1].url, controls: true });
    expect(video.props.autoPlay).toBeFalsy();
    expect(findAll(tree, (item) => item.type !== "video" && item.props.src === items[1].url)).toHaveLength(0);
  }
});
