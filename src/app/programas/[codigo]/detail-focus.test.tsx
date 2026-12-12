import { useEffect } from "react";
import { afterEach, expect, test, vi } from "vitest";
import { DetailFocus } from "./detail-focus";

vi.mock("react", () => ({ useEffect: vi.fn() }));

afterEach(() => vi.unstubAllGlobals());

function heading() {
  return { tabIndex: 0, classList: { add: vi.fn() }, scrollIntoView: vi.fn(), focus: vi.fn() };
}

function mount(hash: string, hasCalendarHeading = true) {
  const elements = {
    "salidas-titulo": hasCalendarHeading ? heading() : null,
    salidas: heading(),
    "detalle-programa": heading(),
    descriptivo: heading(),
  };
  const location = new URL(`https://megatravel.example/programas/10038${hash}`);
  const browser = Object.assign(new EventTarget(), { location });
  vi.stubGlobal("window", browser);
  vi.stubGlobal("document", {
    getElementById: (id: keyof typeof elements) => elements[id],
  });

  DetailFocus({ code: 10038 });
  const dispose = vi.mocked(useEffect).mock.lastCall?.[0]();
  return { browser, elements, dispose };
}

test.each([
  ["#salidas", "salidas-titulo"],
  ["#detalle-programa", "detalle-programa"],
] as const)("scrolls to and focuses the resolved heading for %j", (hash, target) => {
  const { elements } = mount(hash);
  expect(elements[target]?.scrollIntoView).toHaveBeenCalledExactlyOnceWith({ block: "start" });
  expect(elements[target]?.focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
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
