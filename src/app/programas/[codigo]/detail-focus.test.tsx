import { useEffect } from "react";
import { afterEach, expect, test, vi } from "vitest";
import { DetailFocus } from "./detail-focus";

vi.mock("react", () => ({ useEffect: vi.fn() }));

afterEach(() => vi.unstubAllGlobals());

function heading() {
  return { tabIndex: 0, classList: { add: vi.fn() }, scrollIntoView: vi.fn(), focus: vi.fn() };
}

function mount(hash: string, hasCalendarHeading = true, hasSectionNav = false) {
  const itinerary = { open: false, removeAttribute: vi.fn() };
  const rates = { open: false, removeAttribute: vi.fn() };
  const nav = hasSectionNav ? { getBoundingClientRect: () => ({ height: 65 }) } : null;
  const elements = {
    "salidas-titulo": hasCalendarHeading ? heading() : null,
    salidas: { ...heading(), id: "salidas", previousElementSibling: nav, getBoundingClientRect: () => ({ top: 65.1875 }) },
    "detalle-programa": heading(),
    descriptivo: { ...heading(), querySelector: () => null },
    experiencias: { ...heading(), querySelector: () => null },
    itinerario: { ...heading(), querySelector: () => itinerary },
    tarifas: { ...heading(), querySelector: () => rates },
    condiciones: { ...heading(), id: "condiciones", querySelector: () => null, style: { paddingBottom: "" },
      getBoundingClientRect: () => ({ top: 720 }) },
  };
  const location = new URL(`https://megatravel.example/programas/10038${hash}`);
  const browser = Object.assign(new EventTarget(), { location, scrollY: 100, scrollTo: vi.fn() });
  const frames = new Map<number, FrameRequestCallback>();
  let frame = 0;
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    frames.set(++frame, callback);
    return frame;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => frames.delete(id));
  vi.stubGlobal("window", browser);
  vi.stubGlobal("document", {
    documentElement: { clientHeight: 800, scrollHeight: 1400 },
    getElementById: (id: keyof typeof elements) => elements[id],
    querySelectorAll: () => [itinerary, rates].filter((item) => !item.open),
  });
  vi.stubGlobal("getComputedStyle", (element: unknown) => ({
    position: element === nav ? "sticky" : "static", scrollPaddingTop: "88px", scrollMarginTop: "0px", paddingBottom: "48px",
  }));

  DetailFocus({ code: 10038 });
  const dispose = vi.mocked(useEffect).mock.lastCall?.[0]();
  function paint() {
    for (const [id, callback] of [...frames]) {
      if (frames.delete(id)) callback(0);
    }
  }
  return { browser, elements, dispose, itinerary, rates, paint };
}

test("opens a section on arrival, on hash change and again on a repeated link", () => {
  const { browser, elements, itinerary, rates } = mount("#itinerario");
  expect(itinerary.open).toBe(true);
  expect(itinerary.removeAttribute).toHaveBeenCalledExactlyOnceWith("data-anchor-pending");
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
  const { elements, paint } = mount("#detalle-programa");
  paint();
  paint();
  expect(elements["detalle-programa"].scrollIntoView).toHaveBeenCalledExactlyOnceWith({ block: "start" });
  expect(elements["detalle-programa"].focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
});

test.each(["arrival", "hash change", "repeated click"])("scrolls to #salidas and focuses its title on %s", (action) => {
  const { browser, elements, paint } = mount(action === "hash change" ? "" : "#salidas");
  paint();
  paint();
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

test.each(["arrival", "hash change"])("rounds up the scroll to #salidas so its navigation sticks on %s", (action) => {
  const { browser, elements, paint } = mount(action === "arrival" ? "#salidas" : "", true, true);
  if (action === "arrival") {
    paint();
    paint();
  } else {
    browser.location.hash = "#salidas";
    browser.dispatchEvent(new Event("hashchange"));
  }
  expect(browser.scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 101 });
  expect(elements.salidas.scrollIntoView).not.toHaveBeenCalled();
});

test("keeps the adjusted scroll and title focus when clicking #salidas again", () => {
  const { browser, elements } = mount("#salidas", true, true);
  vi.clearAllMocks();
  const click = new Event("click", { cancelable: true });
  vi.stubGlobal("Element", EventTarget);
  Object.assign(browser, { closest: () => ({ getAttribute: () => "#salidas" }) });
  browser.dispatchEvent(click);

  expect(click.defaultPrevented).toBe(true);
  expect(browser.scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 101 });
  expect(elements["salidas-titulo"]?.focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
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
  const { elements, paint } = mount("#salidas", false);
  paint();
  paint();
  expect(elements.salidas.scrollIntoView).toHaveBeenCalledExactlyOnceWith({ block: "start" });
  expect(elements.salidas.focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
});

test("waits for hydration layout before scrolling to the card's #descriptivo", () => {
  const { browser, elements, paint } = mount("#descriptivo");
  paint();
  expect(elements.descriptivo.scrollIntoView).not.toHaveBeenCalled();
  paint();
  expect(elements.descriptivo.scrollIntoView).toHaveBeenCalledExactlyOnceWith({ block: "start" });
  browser.dispatchEvent(new Event("hashchange")); // in-page anchors (sticky nav) keep the browser's own smooth scroll
  expect(elements.descriptivo.scrollIntoView).toHaveBeenCalledTimes(1);
  expect(elements.descriptivo.focus).not.toHaveBeenCalled();
  expect(elements["detalle-programa"].focus).not.toHaveBeenCalled();
});

test("leaves the visitor's scroll position alone if they scroll before the fragment is placed", () => {
  const { browser, elements, paint } = mount("#descriptivo");
  paint();
  browser.dispatchEvent(new Event("wheel"));
  paint();
  expect(elements.descriptivo.scrollIntoView).not.toHaveBeenCalled();
});

test("gives a short conditions section only the space needed to reach its scroll offset", () => {
  const { browser, elements } = mount("");
  browser.location.hash = "#condiciones";
  browser.dispatchEvent(new Event("hashchange"));
  expect(elements.condiciones.style.paddingBottom).toBe("180px");
  expect(elements.condiciones.scrollIntoView).toHaveBeenCalledExactlyOnceWith({ block: "start" });
});
