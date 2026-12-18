import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import { Gallery } from "./gallery";
import { byName, findAll, mountHooks, queryByName, textOf } from "./hook-harness";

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

test("shows «Galería en preparación» without photos", () => {
  const markup = renderToStaticMarkup(<Gallery photos={[]} />);
  expect(markup).toContain("Galería en preparación");
  expect(markup).toContain("aspect-video");
  expect(markup).not.toContain("<button");
});

test("preloads only the cover and offers every thumbnail, including the cover", () => {
  const markup = renderToStaticMarkup(<Gallery photos={photos} />);
  expect(markup.match(/rel="preload"/g)).toHaveLength(1);
  expect(markup).not.toMatch(/Ampliar|aria-haspopup/);
  expect(markup.match(/data-thumb=/g)).toHaveLength(8);
  expect(markup.match(/aria-pressed="true"/g)).toHaveLength(1);
  expect(markup).toContain("Creta");
  expect(markup.match(/aspect-video/g)).toHaveLength(1 + photos.length);
  expect(markup.match(/object-cover/g)).toHaveLength(1 + photos.length);
});

function mountGallery(items = photos) {
  const harness = mountHooks(Gallery, { photos: items });
  const click = (name: string) => harness.act(() => call(byName(harness.tree, name, "button"), "onClick"));
  const status = () => textOf(findAll(harness.tree, (element) => element.props["aria-live"] === "polite")[0]);
  const selected = () => findAll(harness.tree, (element) => element.props["aria-pressed"] === true).map((item) => item.props["data-thumb"]);
  return { harness, click, status, selected };
}

test("a single image has no navigation or zoom", () => {
  const { harness } = mountGallery(photos.slice(0, 1));
  expect(queryByName(harness.tree, "Imagen anterior")).toBeUndefined();
  expect(queryByName(harness.tree, "Imagen siguiente")).toBeUndefined();
  expect(findAll(harness.tree, (item) => item.type === "button")).toHaveLength(0);
});

test("places both arrows on translucent 44px circles with visible keyboard focus", () => {
  const { harness } = mountGallery();
  for (const name of ["Imagen anterior", "Imagen siguiente"]) {
    const classes = byName(harness.tree, name).props.className;
    expect(classes).toContain("size-11");
    expect(classes).toContain("rounded-full");
    expect(classes).toMatch(/bg-[\w-]+\/\d+/);
    expect(classes).toContain("focus-visible:outline-2");
  }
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
  const [current] = findAll(harness.tree, (item) => item.props.alt === "Plaka");
  expect(current.props.preload).toBeFalsy();
  expect(current.props.className).toContain("print:hidden");
  const [cover] = findAll(harness.tree, (item) => item.props.alt === photos[0].alt);
  expect(cover.props.className).toContain("print:block");
  click("Imagen anterior");
  expect(status()).toBe("Imagen 1 de 2");
});

test("thumbnail selection only changes the inline photo", () => {
  const { harness, click, selected } = mountGallery();
  click("Ver Meteora");
  expect(queryByName(harness.tree, "Ampliar galería")).toBeUndefined();
  expect(selected()).toEqual([2]);
  expect(findAll(harness.tree, (item) => item.props.alt === "Meteora")).toHaveLength(1);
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

test("announces a direct MP4 and leaves playback to the user", () => {
  const items = [photos[0], { url: "https://media.example.com/viaje.MP4?v=1", alt: "Viaje" }];
  const { harness, click, status } = mountGallery(items);
  click("Imagen siguiente");
  expect(status()).toBe("Video 2 de 2");
  const [video] = findAll(harness.tree, (item) => item.type === "video");
  expect(video.props).toMatchObject({ src: items[1].url, controls: true });
  expect(video.props.autoPlay).toBeFalsy();
});
