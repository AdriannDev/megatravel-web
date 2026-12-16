import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import { Carousel } from "./carousel";
import { byName, findAll, mountHooks, queryByName, stubMatchMedia } from "./hook-harness";

vi.mock("react", { spy: true });
afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

const slides = ["Atenas", "Delfos", "Meteora", "Santorini", "Mykonos"].map((name) => <article key={name}>{name}</article>);
const props = { label: "Tours opcionales", arrowsLabel: "Opcionales", dotsLabel: "Página de opcionales", heading: <h2>Experiencias</h2>, children: slides };

function setup(reducedMotion = false) {
  stubMatchMedia(reducedMotion ? ["(prefers-reduced-motion: reduce)"] : []);
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  let onScroll = () => {};
  const track = {
    scrollWidth: 1000, clientWidth: 400, scrollLeft: 0,
    scrollTo: vi.fn(),
    addEventListener: (_type: string, listener: () => void) => { onScroll = listener; },
    removeEventListener: vi.fn(),
  };
  const harness = mountHooks(Carousel, props, (tree) => {
    const [element] = findAll(tree, (node) => node.props.tabIndex === 0);
    (element.props.ref as { current: unknown }).current = track;
  });
  return { harness, track, scroll: (left: number) => harness.act(() => { track.scrollLeft = left; onScroll(); }) };
}

test("renders every slide in a focusable, labelled track with the heading and disabled arrows before measuring", () => {
  const markup = renderToStaticMarkup(<Carousel {...props} />);
  expect(markup).toMatch(/<h2>Experiencias<\/h2>/);
  expect(markup).toMatch(/role="region" aria-label="Tours opcionales" tabindex="0"/);
  expect(markup.match(/<article>/g)).toHaveLength(5);
  expect(markup).toMatch(/aria-label="Opcionales anteriores" disabled=""/);
  expect(markup).toMatch(/aria-label="Opcionales siguientes" disabled=""/);
  expect(markup).not.toContain("Página de opcionales 1");
});

test.each([
  ["cards", "anteriores", "bg-home-surface", "text-home-navy", "hover:enabled:bg-home-outline-hover"],
  ["cards", "siguientes", "bg-home-blue", "text-white", "hover:enabled:bg-home-blue-hover"],
  ["single", "anteriores", "bg-white/95", "text-home-navy", "hover:enabled:bg-home-outline-hover"],
  ["single", "siguientes", "bg-white/95", "text-home-navy", "hover:enabled:bg-home-outline-hover"],
] as const)("keeps a single palette on %s arrows (%s), even when disabled", (variant, direction, bg, color, hover) => {
  stubMatchMedia();
  const { tree } = mountHooks(Carousel, { ...props, variant });
  const classes = String(byName(tree, "Opcionales " + direction).props.className).split(/\s+/);
  expect(classes.filter((name) => /^(bg-|text-|hover:)/.test(name)).sort()).toEqual([bg, color, hover].sort());
  expect(classes).not.toContain("disabled:hidden");
  expect(classes).toContain("focus-visible:outline-2");
});

test("measures pages, disables the arrow at each edge and marks the current dot", () => {
  const { harness, scroll } = setup();
  expect(byName(harness.tree, "Opcionales anteriores").props.disabled).toBe(true);
  expect(byName(harness.tree, "Opcionales siguientes").props.disabled).toBe(false);
  expect(byName(harness.tree, "Página de opcionales 1").props["aria-current"]).toBe("true");
  expect(byName(harness.tree, "Página de opcionales 3").props["aria-current"]).toBeUndefined();
  expect(queryByName(harness.tree, "Página de opcionales 4")).toBeUndefined();

  const end = scroll(600);
  expect(byName(end, "Opcionales siguientes").props.disabled).toBe(true);
  expect(byName(end, "Opcionales anteriores").props.disabled).toBe(false);
  expect(byName(end, "Página de opcionales 3").props["aria-current"]).toBe("true");
  expect(String(byName(end, "Página de opcionales 3").props.className)).toMatch(/min-h-11.*min-w-11|min-w-11.*min-h-11/);
});

test.each([[false, "smooth"], [true, "instant"]])("scrolls one page per arrow or dot (reduced motion %s)", (reduced, behavior) => {
  const { harness, track } = setup(reduced);
  (byName(harness.tree, "Opcionales siguientes").props.onClick as () => void)();
  expect(track.scrollTo).toHaveBeenLastCalledWith({ left: 300, behavior });
  (byName(harness.tree, "Página de opcionales 3").props.onClick as () => void)();
  expect(track.scrollTo).toHaveBeenLastCalledWith({ left: 600, behavior });
});

test("announces the slide position in the single-photo variant", () => {
  stubMatchMedia();
  const markup = renderToStaticMarkup(<Carousel {...props} variant="single" />);
  expect(markup).toMatch(/aria-live="polite"[^>]*>1 \/ 5</);
});
