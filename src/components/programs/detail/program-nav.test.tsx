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
  expect(markup).toMatch(/class="[^"]*sticky[^"]*max-\[760px\]:hidden[^"]*print:hidden/);
});

test.each([null, "javascript:alert(1)"])("sends «Reservar» to the departures without a safe booking URL (%s)", (bookingUrl) => {
  expect(renderToStaticMarkup(<ProgramNav {...props} bookingUrl={bookingUrl} />)).toMatch(/href="#salidas"[^>]*>Reservar/);
});

test("tracks the last section whose top passed 145 px on a passive, frame-throttled scroll listener", () => {
  const tops: Record<string, number> = { salidas: 60, incluye: 400, itinerario: 900 };
  let onScroll = () => {};
  const addEventListener = vi.fn((_type: string, listener: () => void) => { onScroll = listener; });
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
