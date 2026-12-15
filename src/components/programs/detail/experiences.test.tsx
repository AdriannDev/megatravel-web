import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import { Experiences } from "./experiences";
import { byName, findAll, mountHooks, stubMatchMedia } from "./hook-harness";

vi.mock("react", { spy: true });
afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const photos = ["Acrópolis", "Santorini", "Meteora"].map((caption) => ({ url: `https://media.example.com/${caption}.jpg`, alt: caption, caption: `Grupo en ${caption}` }));
const props = { photos };

function setup({ reducedMotion = false, hovered = false } = {}) {
  stubMatchMedia([...(reducedMotion ? ["(prefers-reduced-motion: reduce)"] : []), "(hover: hover) and (pointer: fine)"]);
  vi.useFakeTimers();
  let intersect: (entries: { isIntersecting: boolean }[]) => void = () => {};
  const observe = vi.fn();
  vi.stubGlobal("IntersectionObserver", class {
    connected = true;
    constructor(callback: typeof intersect) { intersect = (entries) => { if (this.connected) callback(entries); }; }
    observe = observe;
    disconnect() { this.connected = false; }
  });
  const doc = { hidden: false, activeElement: null as unknown };
  vi.stubGlobal("document", doc);
  const track = { scrollWidth: 1200, clientWidth: 400, scrollLeft: 0, contains: (node: unknown) => node === "inside", matches: () => hovered };
  const harness = mountHooks(Experiences, props, (tree) => {
    const [element] = findAll(tree, (node) => node.props.tabIndex === 0);
    (element.props.ref as { current: unknown }).current = track;
  });
  return { harness, track, doc, observe, intersect: (isIntersecting: boolean) => intersect([{ isIntersecting }]) };
}

test("renders the passenger photos as static images in a focusable track, and nothing without photos", () => {
  const markup = renderToStaticMarkup(<Experiences {...props} />);
  expect(markup).toMatch(/<section id="experiencias" aria-labelledby="experiencias-titulo"/);
  expect(markup).toMatch(/<h2 id="experiencias-titulo"[^>]*>Así viajan los pasajeros de tus colegas<\/h2>/);
  expect(markup).toContain('role="region" aria-label="Fotos de pasajeros" tabindex="0"');
  expect(markup).not.toContain("Ampliar");
  expect(markup.match(/<button/g)).toHaveLength(1);
  expect(markup).toContain('alt="Santorini"');
  expect(markup).toContain("Foto de pasajero · Grupo en Meteora");
  expect(renderToStaticMarkup(<Experiences photos={[]} />)).toBe("");
});

test("scrolls by itself while visible, wraps at the end and stops on focus, hover or a hidden tab", () => {
  const { harness, track, doc, observe, intersect } = setup();
  expect(observe).toHaveBeenCalledWith(track);
  vi.advanceTimersByTime(500);
  expect(track.scrollLeft).toBe(0);

  intersect(true);
  vi.advanceTimersByTime(500);
  expect(track.scrollLeft).toBe(10);
  track.scrollLeft = 800;
  vi.advanceTimersByTime(50);
  expect(track.scrollLeft).toBe(0);

  doc.activeElement = "inside";
  vi.advanceTimersByTime(500);
  expect(track.scrollLeft).toBe(0);
  doc.activeElement = null;
  doc.hidden = true;
  vi.advanceTimersByTime(500);
  expect(track.scrollLeft).toBe(0);
  doc.hidden = false;

  intersect(false);
  vi.advanceTimersByTime(500);
  expect(track.scrollLeft).toBe(0);
  harness.unmount();
});

test("does not scroll under a hovering pointer", () => {
  const { track, intersect } = setup({ hovered: true });
  intersect(true);
  vi.advanceTimersByTime(500);
  expect(track.scrollLeft).toBe(0);
});

test("pauses and resumes with its button", () => {
  const { harness, track, intersect } = setup();
  harness.act(() => (byName(harness.tree, "Pausar", "button").props.onClick as () => void)());
  intersect(true);
  vi.advanceTimersByTime(500);
  expect(track.scrollLeft).toBe(0);
  harness.act(() => (byName(harness.tree, "Reanudar", "button").props.onClick as () => void)());
  intersect(true);
  vi.advanceTimersByTime(100);
  expect(track.scrollLeft).toBe(2);
});

test("starts paused with prefers-reduced-motion", () => {
  const { harness, observe } = setup({ reducedMotion: true });
  expect(observe).not.toHaveBeenCalled();
  expect(byName(harness.tree, "Reanudar", "button")).toBeDefined();
});
