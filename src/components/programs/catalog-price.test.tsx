import React, { useOptimistic, useTransition } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import { parseCatalogParams, type CatalogFacetOptions, type RawCatalogParams } from "../../lib/content/public-catalog-params";
import { CatalogFilters } from "./catalog-filters";
import { byName, findAll, mountHooks, textOf, type Element } from "./detail/hook-harness";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("react", { spy: true });
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

const facets: CatalogFacetOptions = {
  zones: [], countries: ["Perú"], months: [], airlines: [], tiers: [], cruiseLines: [], price: { min: 1000, max: 5000 },
  promotions: [{ id: null, value: "nuevo", label: "Nuevo producto", style: "nuevo", design: null }],
};
const props = { facets, total: 25, catalogTotal: 25, page: 1, totalPages: 3, children: "Viajes" };
const both = { precio_min: "2000", precio_max: "4000" };

function render(raw: RawCatalogParams, price = facets.price) {
  return renderToStaticMarkup(<CatalogFilters {...props} facets={{ ...facets, price }} query={parseCatalogParams(raw)} />)
    .replaceAll("&amp;", "&");
}

test("labels both read-only amounts separately, including five-digit prices", () => {
  const html = render({}, { min: 1000, max: 12300 });
  expect(html).toMatch(/<dt[^>]*>Mínimo<\/dt><dd[^>]*>USD 1,000<\/dd>/);
  expect(html).toMatch(/<dt[^>]*>Máximo<\/dt><dd[^>]*>USD 12,300<\/dd>/);
});

test("places native price fields after the dates in the GET form and keeps both bounds across catalog actions", () => {
  const html = render(both);
  expect(html).toMatch(/Fecha de salida.*Precio por persona.*USD 2,000.*USD 4,000.*Aplicar filtros/);
  expect(html.match(/<input[^>]*type="range"[^>]*step="100"/g)).toHaveLength(2);
  for (const [name, value] of Object.entries(both)) {
    expect(html.match(new RegExp('<input type="hidden" name="' + name + '" value="' + value + '"', "g"))).toHaveLength(2);
  }
  expect(html).toContain('href="/?precio_min=2000&precio_max=4000&pagina=2"');
  expect(html).toContain('href="/?precio_min=2000&precio_max=4000&vista=lista"');
  expect(html).toContain('href="/?promocion=nuevo&precio_min=2000&precio_max=4000"');
});

test.each([
  [both, "USD 2,000 – 4,000"],
  [{ precio_min: "2000" }, "desde USD 2,000"],
  [{ precio_max: "4000" }, "hasta USD 4,000"],
] as const)("removes the whole price chip and keeps the search for %o", (raw, label) => {
  const html = render({ ...raw, q: "Roma", pagina: "2" });
  expect(html).toContain('aria-label="Quitar filtro: Precio: ' + label + '"');
  expect(html).toMatch(/aria-label="Quitar filtro: Precio:[^>]*href="\/\?q=Roma"/);
});

test("omits the slider but preserves an active price in all three forms without price facets", () => {
  const html = render({ precio_max: "4000" }, null);
  expect(html).not.toContain("Precio por persona");
  expect(html.match(/type="hidden" name="precio_max" value="4000"/g)).toHaveLength(3);
  expect(html).toContain("Quitar filtro: Precio: hasta USD 4,000");
});

test("drops exact default bounds from the hidden fields, chip and links", () => {
  const html = render({ precio_min: "1000", precio_max: "5000" });
  expect(html).not.toMatch(/type="hidden" name="precio_|Quitar filtro: Precio:|precio_(min|max)=/);
});

function mount(raw: RawCatalogParams = {}) {
  vi.useFakeTimers();
  vi.mocked(useTransition).mockReturnValue([false, (action) => { action(); }]);
  vi.mocked(useOptimistic).mockImplementation((value) => [value, vi.fn()]);
  vi.stubGlobal("HTMLInputElement", class {});
  vi.stubGlobal("FormData", class extends URLSearchParams {});
  const harness = mountHooks(CatalogFilters, { ...props, query: parseCatalogParams(raw) }, undefined, ["CatalogPrice"]);
  const field = (name: string) => byName(harness.tree, name, "input");
  const submit = (extra = {}) => {
    const form = findAll(harness.tree, (node) => node.type === "form" && !!node.props.noValidate)[0];
    const currentTarget = { ...extra, elements: { namedItem: () => null } };
    for (const node of findAll(form, (node) => node.props.type === "range")) {
      Object.assign(currentTarget, { [String(node.props.name)]: String(node.props.value) });
    }
    (form.props.onSubmit as (event: unknown) => void)({ preventDefault: vi.fn(), nativeEvent: {}, currentTarget });
  };
  const form = { requestSubmit: () => submit() };
  const fire = (node: Element, handler: string, value?: number) => harness.act(() => {
    const currentTarget = { form, value: String(value), valueAsNumber: value, setPointerCapture: vi.fn(), focus: vi.fn() };
    (node.props[handler] as (event: unknown) => void)({ currentTarget, target: currentTarget, pointerId: 1 });
  });
  const change = (name: string, value: number) => fire(field(name), "onChange", value);
  return { harness, field, change, fire, submit };
}

const low = "Precio mínimo";
const high = "Precio máximo";

test("updates amounts during a drag, stops at the other thumb and submits once on release", () => {
  const { harness, field, change, fire } = mount(both);
  fire(field(low), "onPointerDown");
  change(low, 2900);
  expect(textOf(harness.tree)).toContain("USD 2,900");
  change(low, 4900);
  expect(field(low).props["aria-valuetext"]).toBe("USD 4,000");
  vi.advanceTimersByTime(800);
  expect(push).not.toHaveBeenCalled();
  fire(field(low), "onPointerUp");
  vi.advanceTimersByTime(800);
  expect(push.mock.calls.map(([href]) => href)).toEqual(["/?precio_min=4000&precio_max=4000"]);
});

test("debounces keyboard input and removes limits, including after the URL changes", () => {
  const { harness, change, field } = mount(both);
  change(high, 1100);
  expect(field(high).props.value).toBe(2000);
  vi.advanceTimersByTime(300);
  change(high, 5000);
  vi.advanceTimersByTime(300);
  expect(push).not.toHaveBeenCalled();
  vi.advanceTimersByTime(100);
  expect(push.mock.calls.map(([href]) => href)).toEqual(["/?precio_min=2000"]);
  harness.render({ query: parseCatalogParams({ precio_min: "2000" }) });
  change(low, 1000);
  vi.advanceTimersByTime(400);
  expect(push.mock.calls[1][0]).toBe("/");
  harness.render({ query: parseCatalogParams(both) });
  expect(field(low).props.value).toBe(2000);
  expect(field(high).props.value).toBe(4000);
});

test("keeps exact out-of-range URL bounds when another filter submits", () => {
  const { field, submit } = mount({ precio_min: "710", precio_max: "9999" });
  expect(field(low).props.value).toBe(1000);
  expect(field(high).props.value).toBe(5000);
  submit({ pais: "Perú" });
  expect(push.mock.calls[0][0]).toBe("/?pais=Per%C3%BA&precio_min=710&precio_max=9999");
});

test("another filter includes the pending keyboard price and cancels the delay", () => {
  const { change, submit } = mount();
  change(low, 2000);
  submit({ pais: "Perú" });
  vi.advanceTimersByTime(800);
  expect(push.mock.calls.map(([href]) => href)).toEqual(["/?pais=Per%C3%BA&precio_min=2000"]);
});

test("following a promotion while typing a price keeps the draft in a single navigation", () => {
  const { harness, change } = mount();
  change(low, 2000);
  const promotion = findAll(harness.tree, (node) => String(node.props.href).startsWith("/?promocion=nuevo"))[0];
  (promotion.props.onNavigate as (event: unknown) => void)({ preventDefault: vi.fn() });
  vi.advanceTimersByTime(800);
  expect(push.mock.calls.map(([href]) => href)).toEqual(["/?promocion=nuevo&precio_min=2000"]);
});

test("closing the mobile panel applies the pending price immediately and only once", () => {
  const { harness, change, fire } = mount({ precio_max: "4000" });
  fire(byName(harness.tree, "Filtros1", "button"), "onClick");
  change(low, 2000);
  fire(findAll(harness.tree, (node) => node.type === "dialog")[0], "onClose");
  expect(push).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(800);
  expect(push.mock.calls.map(([href]) => href)).toEqual(["/?precio_min=2000&precio_max=4000"]);
});

test("unmount cancels pending navigation", () => {
  const { harness, change } = mount();
  change(low, 2000);
  harness.unmount();
  vi.advanceTimersByTime(800);
  expect(push).not.toHaveBeenCalled();
});

test("starting a drag pauses a pending key change, even if a vertical scroll cancels the drag", () => {
  const { change, field, fire } = mount();
  change(low, 2300);
  fire(field(high), "onPointerDown");
  vi.advanceTimersByTime(500);
  expect(push).not.toHaveBeenCalled();
  change(high, 3900);
  fire(field(high), "onPointerCancel");
  expect(field(high).props.value).toBe(5000);
  vi.advanceTimersByTime(500);
  expect(push.mock.calls.map(([href]) => href)).toEqual(["/?precio_min=2300"]);
});

test("a new URL cancels the old debounce and resets both values", () => {
  const { harness, field, change } = mount(both);
  change(high, 3500);
  harness.render({ query: parseCatalogParams({}) });
  vi.advanceTimersByTime(500);
  expect(push).not.toHaveBeenCalled();
  expect(field(low).props.value).toBe(1000);
  expect(field(high).props.value).toBe(5000);
});
