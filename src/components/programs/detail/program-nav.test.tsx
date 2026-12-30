import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import { byName, mountHooks } from "./hook-harness";
import { ProgramNav } from "./program-nav";

vi.mock("react", { spy: true });
afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

const sections = [{ id: "salidas", label: "Salidas" }, { id: "incluye", label: "Incluye" }, { id: "itinerario", label: "Itinerario" }];
const props = { title: "Grecia clásica", code: 10038, sections, bookingUrl: "https://reservas.example.com/10038" };

test("lists only the given sections as anchors with the title, MTPE code and «Reservar»", () => {
  const markup = renderToStaticMarkup(<ProgramNav {...props} />);
  expect(markup).toContain('aria-label="Secciones del programa"');
  expect([...markup.matchAll(/href="(#[^"]+)"/g)].map(([, href]) => href)).toEqual(["#salidas", "#incluye", "#itinerario"]);
  expect(markup).toMatch(/href="#salidas" aria-current="location"/);
  expect(markup).toMatch(/Grecia clásica[^]*MTPE-10038/);
  expect(markup).toMatch(/href="https:\/\/reservas\.example\.com\/10038"[^>]*>Reservar/);
  expect(markup).toMatch(/class="[^"]*sticky[^"]*max-\[761px\]:hidden[^"]*print:hidden/);
});

test.each([null, "javascript:alert(1)"])("sends «Reservar» to the departures without a safe booking URL (%s)", (bookingUrl) => {
  expect(renderToStaticMarkup(<ProgramNav {...props} bookingUrl={bookingUrl} />)).toMatch(/href="#salidas"[^>]*>Reservar/);
});

test("pushes the header out on anchor load and restores it after scrolling, resizing or returning", () => {
  const viewport = new EventTarget();
  const header = { style: { translate: "" }, dataset: {}, inert: false, offsetHeight: 88 };
  const main = { parentElement: { querySelector: () => header } };
  const bounds = { top: 0, height: 65 };
  const nav = { dataset: {}, closest: () => main, getBoundingClientRect: () => bounds };
  let resize = () => {};
  vi.stubGlobal("ResizeObserver", class {
    constructor(update: () => void) { resize = update; }
    observe() {}
    disconnect() {}
  });
  vi.stubGlobal("getComputedStyle", () => ({ position: "sticky" }));
  vi.stubGlobal("window", viewport);
  vi.stubGlobal("document", { getElementById: () => null });
  const frames: FrameRequestCallback[] = [];
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => frames.push(callback));
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  const harness = mountHooks(ProgramNav, props, (tree) => {
    if (tree.props.ref) (tree.props.ref as { current: unknown }).current = nav;
  });
  const flush = () => harness.act(() => frames.splice(0).forEach((frame) => frame(0)));
  expect(header.inert).toBe(true);
  expect(header.dataset).toHaveProperty("pushed");
  expect(nav.dataset).toHaveProperty("stuck");
  bounds.top = -12;
  viewport.dispatchEvent(new Event("scroll"));
  flush();
  expect(nav.dataset).not.toHaveProperty("stuck");
  bounds.top = 34.5;
  viewport.dispatchEvent(new Event("scroll"));
  flush();
  expect(header.style.translate).toBe("0 -53.5px");
  expect(header.inert).toBe(false);
  expect(header.dataset).toHaveProperty("pushed");
  expect(nav.dataset).not.toHaveProperty("stuck");
  bounds.top = 210;
  resize();
  flush();
  expect(header.style.translate).toBe("");
  expect(header.dataset).not.toHaveProperty("pushed");
  bounds.top = 0;
  viewport.dispatchEvent(new Event("pageshow"));
  flush();
  expect(header.inert).toBe(true);
  expect(nav.dataset).toHaveProperty("stuck");
  bounds.height = 0;
  viewport.dispatchEvent(new Event("resize"));
  flush();
  expect(header.style.translate).toBe("");
  expect(header.inert).toBe(false);
  expect(header.dataset).not.toHaveProperty("pushed");
  expect(nav.dataset).not.toHaveProperty("stuck");
  harness.unmount();
});

test("tracks the last section whose top passed 145 px on a passive, frame-throttled scroll listener", () => {
  const tops: Record<string, number> = { salidas: 60, incluye: 400, itinerario: 900 };
  let onScroll = () => {};
  const addEventListener = vi.fn((type: string, listener: () => void) => { if (type === "scroll") onScroll = listener; });
  const removeEventListener = vi.fn();
  const frames: FrameRequestCallback[] = [];
  vi.stubGlobal("window", { addEventListener, removeEventListener });
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => frames.push(callback));
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  vi.stubGlobal("document", { getElementById: (id: string) => ({ getBoundingClientRect: () => ({ top: tops[id] }) }) });
  const harness = mountHooks(ProgramNav, props);
  const flush = () => harness.act(() => frames.splice(0).forEach((frame) => frame(0)));
  const current = () => sections.map(({ label }) => byName(harness.tree, label, "a").props["aria-current"]);

  flush();
  expect(addEventListener).toHaveBeenCalledWith("scroll", expect.any(Function), { passive: true });
  expect(current()).toEqual(["location", undefined, undefined]);

  Object.assign(tops, { salidas: -600, incluye: 145, itinerario: 500 });
  onScroll();
  flush();
  expect(current()).toEqual([undefined, "location", undefined]);

  Object.assign(tops, { incluye: -900, itinerario: 20 });
  onScroll();
  flush();
  expect(current()).toEqual([undefined, undefined, "location"]);

  harness.unmount();
  expect(removeEventListener).toHaveBeenCalledWith("scroll", onScroll);
});
