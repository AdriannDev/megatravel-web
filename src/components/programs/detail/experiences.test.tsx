import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import { container } from ".";
import { Experiences } from "./experiences";
import { findAll, mountHooks, stubMatchMedia } from "./hook-harness";

vi.mock("react", { spy: true });
afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

const photos = ["Acrópolis", "Santorini", "Meteora"].map((caption) => ({ url: `https://media.example.com/${caption}.jpg`, alt: caption, caption: `Grupo en ${caption}` }));
const props = { photos };

function setup(reducedMotion = false) {
  stubMatchMedia(reducedMotion ? ["(prefers-reduced-motion: reduce)"] : []);
  let intersect: (entries: { isIntersecting: boolean }[]) => void = () => {};
  const observe = vi.fn();
  const disconnect = vi.fn();
  vi.stubGlobal("IntersectionObserver", class {
    constructor(callback: typeof intersect) { intersect = callback; }
    observe = observe;
    disconnect = disconnect;
  });
  const frames = new Map<number, FrameRequestCallback>();
  let id = 0;
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    frames.set(++id, callback);
    return id;
  });
  vi.stubGlobal("cancelAnimationFrame", (key: number) => frames.delete(key));
  function frame(time: number) {
    const callbacks = [...frames.values()];
    frames.clear();
    callbacks.forEach((callback) => callback(time));
  }
  const doc = { hidden: false, activeElement: null as unknown };
  vi.stubGlobal("document", doc);
  let position = 0;
  const track = {
    children: Array.from({ length: 24 }, (_, index) => ({ offsetLeft: 32 + 100 * index })),
    get scrollLeft() { return position; },
    set scrollLeft(value: number) { position = Math.round(value); },
    contains: (node: unknown) => node === track,
    focusVisible: false,
    matches: (selector: string) => selector === ":focus-visible" && track.focusVisible,
  };
  const harness = mountHooks(Experiences, props, (tree) => {
    const [element] = findAll(tree, (node) => node.props.tabIndex === 0);
    (element.props.ref as { current: unknown }).current = track;
  });
  const [region] = findAll(harness.tree, (node) => node.props.tabIndex === 0);
  const fire = (event: string) => (region.props[event] as (event: { pointerType: string; touches: unknown[] }) => void)({ pointerType: "mouse", touches: [] });
  return { harness, track, doc, observe, disconnect, frames, frame, fire, intersect: (isIntersecting: boolean) => intersect([{ isIntersecting }]) };
}

test("keeps the heading and description above a focusable row without controls or overlays", () => {
  const markup = renderToStaticMarkup(<Experiences {...props} />);
  expect(markup).toMatch(/<section id="experiencias" aria-labelledby="experiencias-titulo"/);
  expect(markup).toMatch(/<h2 id="experiencias-titulo"[^>]*>Recuerdos que disfrutarán tus pasajeros<\/h2>/);
  expect(markup).toContain("Experiencias de pasajeros");
  expect(markup).toContain("Fotos compartidas por agencias y pasajeros en este programa.");
  expect(markup).toContain('role="region" aria-label="Fotos de pasajeros" tabindex="0"');
  expect(markup).not.toMatch(/<button|Foto de pasajero|Grupo en Meteora/);
  expect(renderToStaticMarkup(<Experiences photos={[]} />)).toBe("");
});

test("keeps the heading and scrolling photo track inside the same detail container", () => {
  const { harness } = setup(true);
  const [wrapper] = findAll(harness.tree, (node) => String(node.props.className).includes(container));
  expect(findAll(wrapper, (node) => node.props.id === "experiencias-titulo")).toHaveLength(1);
  expect(findAll(wrapper, (node) => node.props.role === "region")).toHaveLength(1);
  harness.unmount();
});

test.each([1, 3, 8, 11])("cycles %i photos in three complete grid groups and announces each once", (count) => {
  const originals = Array.from({ length: count }, (_, index) => ({ ...photos[0], url: `/photo-${index}.jpg`, alt: `Vista ${index}` }));
  const markup = renderToStaticMarkup(<Experiences photos={originals} />);
  const images = markup.match(/<div[^>]*><img[^>]*>/g) ?? [];
  const group = count > 8 ? 16 : 8;
  expect(images).toHaveLength(3 * group);
  images.forEach((image, index) => {
    const source = index % group % count;
    expect(image).toContain(index < count ? `alt="Vista ${index}"` : 'alt=""');
    expect(image.includes('aria-hidden="true"')).toBe(index >= count);
    for (const attr of ["src", "sizes", "srcSet"]) {
      const pattern = new RegExp(` ${attr}="[^"]+"`);
      expect(image.match(pattern)?.[0]).toEqual(images[source].match(pattern)?.[0]);
    }
  });
});

test("advances at 35 px/s, accumulates fractional steps, respects manual scrolling and wraps by one group", () => {
  const { harness, track, frame, frames, observe, disconnect, intersect } = setup();
  expect(observe).toHaveBeenCalledWith(track);
  expect(frames.size).toBe(0);
  intersect(true);
  for (let time = 0; time <= 400; time += 10) frame(time);
  expect(track.scrollLeft).toBe(14);
  track.scrollLeft = 799;
  frame(480);
  expect(track.scrollLeft).toBe(2);
  intersect(false);
  expect(frames.size).toBe(0);
  intersect(true);
  frame(5000);
  expect(track.scrollLeft).toBe(2);
  harness.unmount();
  expect(disconnect).toHaveBeenCalled();
  expect(frames.size).toBe(0);
});

test.each([
  ["onTouchStart", "onTouchEnd"],
  ["onPointerEnter", "onPointerLeave"],
])("resumes after %s and %s even if the row retains focus", (start, end) => {
  const { track, doc, frame, fire, intersect } = setup();
  intersect(true);
  frame(0);
  fire(start);
  frame(100);
  expect(track.scrollLeft).toBe(0);
  doc.activeElement = track;
  fire(end);
  frame(200);
  frame(300);
  expect(track.scrollLeft).toBe(4);
});

test("stops on pointer, touch, keyboard focus and hidden tabs and resumes without catching up", () => {
  const { track, doc, frame, fire, intersect } = setup();
  intersect(true);
  frame(0);
  fire("onPointerEnter");
  frame(100);
  fire("onTouchStart");
  fire("onPointerLeave");
  frame(200);
  fire("onTouchEnd");
  doc.activeElement = track;
  track.focusVisible = true;
  frame(300);
  frame(350);
  track.focusVisible = false;
  doc.activeElement = null;
  doc.hidden = true;
  frame(400);
  doc.hidden = false;
  expect(track.scrollLeft).toBe(0);
  frame(10000);
  frame(10100);
  expect(track.scrollLeft).toBe(4);
  fire("onTouchStart");
  frame(10200);
  fire("onTouchCancel");
  frame(10300);
  frame(10400);
  expect(track.scrollLeft).toBe(7);
});

test("never starts scrolling with reduced motion", () => {
  const { observe, frames } = setup(true);
  expect(observe).not.toHaveBeenCalled();
  expect(frames.size).toBe(0);
});
