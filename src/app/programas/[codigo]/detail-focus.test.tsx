import { useEffect } from "react";
import { afterEach, expect, test, vi } from "vitest";
import { DetailFocus } from "./detail-focus";

vi.mock("react", () => ({ useEffect: vi.fn() }));

afterEach(() => vi.unstubAllGlobals());

function heading() {
  return { tabIndex: 0, classList: { add: vi.fn() }, scrollIntoView: vi.fn(), focus: vi.fn() };
}

function mount(hash: string, hasCalendarHeading = true) {
  const itinerary = { open: false };
  const rates = { open: false };
  const elements = {
    "salidas-titulo": hasCalendarHeading ? heading() : null,
    salidas: heading(),
    "detalle-programa": heading(),
    descriptivo: { ...heading(), querySelector: () => null },
    experiencias: { ...heading(), querySelector: () => null },
    itinerario: { ...heading(), querySelector: () => itinerary },
    tarifas: { ...heading(), querySelector: () => rates },
  };
  const location = new URL(`https://megatravel.example/programas/10038${hash}`);
  const browser = Object.assign(new EventTarget(), { location });
  vi.stubGlobal("window", browser);
  vi.stubGlobal("document", {
    getElementById: (id: keyof typeof elements) => elements[id],
    querySelectorAll: () => [itinerary, rates].filter((item) => !item.open),
  });

  DetailFocus({ code: 10038 });
  const dispose = vi.mocked(useEffect).mock.lastCall?.[0]();
  return { browser, elements, dispose, itinerary, rates };
}

test("opens a section on arrival, on hash change and again on a repeated link", () => {
  const { browser, elements, itinerary, rates } = mount("#itinerario");
  expect(itinerary.open).toBe(true);
  browser.location.hash = "#tarifas";
  browser.dispatchEvent(new Event("hashchange"));
  expect(rates.open).toBe(true);
  rates.open = false;
  const click = new Event("click");
  vi.stubGlobal("Element", EventTarget);
  Object.assign(browser, { closest: () => ({ getAttribute: () => "#tarifas" }) });
  browser.dispatchEvent(click);
  expect(rates.open).toBe(true);
  expect(elements.tarifas.scrollIntoView).toHaveBeenCalledTimes(2);
});

test.each(["#descriptivo", "#experiencias"])("only scrolls to %s", (hash) => {
  const { itinerary, rates } = mount(hash);
  expect([itinerary.open, rates.open]).toEqual([false, false]);
});

test("restores only the sections opened for printing", () => {
  const { browser, itinerary, rates } = mount("#itinerario");
  browser.dispatchEvent(new Event("beforeprint"));
  expect([itinerary.open, rates.open]).toEqual([true, true]);
  browser.dispatchEvent(new Event("afterprint"));
  expect([itinerary.open, rates.open]).toEqual([true, false]);
});

test("scrolls to and focuses the detail heading for #detalle-programa", () => {
  const { elements } = mount("#detalle-programa");
  expect(elements["detalle-programa"].scrollIntoView).toHaveBeenCalledExactlyOnceWith({ block: "start" });
  expect(elements["detalle-programa"].focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
});

test.each(["arrival", "hash change", "repeated click"])("scrolls to #salidas and focuses its title on %s", (action) => {
  const { browser, elements } = mount(action === "hash change" ? "" : "#salidas");
  const title = elements["salidas-titulo"];
  if (action === "hash change") {
    browser.location.hash = "#salidas";
    browser.dispatchEvent(new Event("hashchange"));
  } else if (action === "repeated click") {
    vi.clearAllMocks();
    vi.stubGlobal("Element", EventTarget);
    Object.assign(browser, { closest: () => ({ getAttribute: () => "#salidas" }) });
    browser.dispatchEvent(new Event("click"));
  }
  expect(elements.salidas.scrollIntoView).toHaveBeenCalledExactlyOnceWith({ block: "start" });
  expect(title?.focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
  expect(title?.scrollIntoView).not.toHaveBeenCalled();
  expect(elements.salidas.focus).not.toHaveBeenCalled();
});

test("focuses the detail heading without scrolling when there is no fragment", () => {
  const { elements } = mount("");
  expect(elements["detalle-programa"].focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
  expect(elements["detalle-programa"].scrollIntoView).not.toHaveBeenCalled();
});

test("makes the calendar heading programmatically focusable and handles hash changes until unmount", () => {
  const { browser, elements, dispose } = mount("");
  const title = elements["salidas-titulo"];

  browser.location.hash = "salidas";
  browser.dispatchEvent(new Event("hashchange"));
  expect(title?.tabIndex).toBe(-1);
  expect(title?.classList.add).toHaveBeenCalledWith(
    "focus-visible:outline-2", "focus-visible:outline-offset-2", "focus-visible:outline-home-navy",
  );
  expect(title?.focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });

  dispose?.();
  browser.location.hash = "detalle-programa";
  browser.dispatchEvent(new Event("hashchange"));
  expect(elements["detalle-programa"].focus).toHaveBeenCalledTimes(1);
});

test("falls back to the departures section when the calendar heading is absent", () => {
  const { elements } = mount("#salidas", false);
  expect(elements.salidas.scrollIntoView).toHaveBeenCalledExactlyOnceWith({ block: "start" });
  expect(elements.salidas.focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
});

test("scrolls to any other anchor of the page, such as the card's #descriptivo, without moving the focus", () => {
  const { browser, elements } = mount("#descriptivo");
  expect(elements.descriptivo.scrollIntoView).toHaveBeenCalledExactlyOnceWith({ block: "start" });
  browser.dispatchEvent(new Event("hashchange")); // in-page anchors (sticky nav) keep the browser's own smooth scroll
  expect(elements.descriptivo.scrollIntoView).toHaveBeenCalledTimes(1);
  expect(elements.descriptivo.focus).not.toHaveBeenCalled();
  expect(elements["detalle-programa"].focus).not.toHaveBeenCalled();
});
