import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import { DepartureDateSummary, DeparturesCalendar } from "./departures-calendar";
import { byName, findAll, mountHooks, queryByName, stubMatchMedia, textOf, type Element } from "./detail/hook-harness";

vi.mock("react", { spy: true });
afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

type Departure = Parameters<typeof DeparturesCalendar>[0]["departures"][number];
const departure = (date: string, extra: Partial<Departure> = {}): Departure => ({
  date, returnDate: "2027-12-31", priceDouble: 1499.5, pricePrevious: 1699, priceCondition: "Precio por persona en doble, sin vuelos",
  priority: null, retirementDate: "2026-12-01", quota: null, lastSeats: false, promotion: null, ...extra,
});
const jan14 = departure("2027-01-14", { returnDate: "2027-01-27", quota: 4,
  promotion: { id: "anticipada", label: "Venta anticipada", color: "#384fe8", style: "estandar", design: "generica" } });
const jan28 = departure("2027-01-28", { quota: 1, lastSeats: true, priceCondition: "Otra condición" });
const apr08 = departure("2027-04-08", { priceDouble: 1899 });
const feb28 = departure("2028-02-28");
const soldOut = departure("2027-02-11", { quota: 0 });
const props = { code: 10038, title: "Grecia & islas", bookingUrl: "https://reservas.example.com/10038", whatsapp: "+51 987 654 321", departures: [apr08, soldOut, feb28, jan28, jan14] };

type Handler = (event?: unknown) => void;
const click = (element: Element, event?: unknown) => (element.props.onClick as Handler)(event);
const rows = (tree: Element) => findAll(tree, (element) => element.type === "article");
const rowDates = (tree: Element) => rows(tree).map((row) => row.props.id);
const selectedRows = (tree: Element) => rows(tree).filter((row) => row.props["data-selected"]).map((row) => row.props.id);
const select = (tree: Element) => findAll(tree, (element) => element.type === "select")[0];

function mount(overrides: Partial<typeof props> = {}, layout: { height: number; compact?: boolean; wrap?: boolean } = { height: 0 }) {
  stubMatchMedia(layout.compact ? ["(max-width: 760px)"] : []);
  const listeners: Record<string, (event: unknown) => void> = {};
  vi.stubGlobal("window", {
    addEventListener: (type: string, listener: (event: unknown) => void) => { listeners[type] = listener; },
    removeEventListener: vi.fn(),
    dispatchEvent: (event: { type: string }) => listeners[event.type]?.(event),
  });
  const target = { focus: vi.fn(), scrollIntoView: vi.fn() };
  const fonts = new EventTarget();
  vi.stubGlobal("document", { getElementById: vi.fn(() => target), fonts });
  const harness = mountHooks(DeparturesCalendar, { ...props, ...overrides }, (tree) => {
    // The hook harness has no layout engine. Give each real group a heading, borders and variable row heights.
    const refs = findAll(tree, (node) => !!node.props.ref);
    if (!refs.length) return;
    const box = (bottom: number, height = bottom) => ({ getBoundingClientRect: () => ({ bottom, height }) });
    let bottom = 0;
    const list = findAll(tree, (node) => node.props.id === "lista-salidas")[0];
    const groups = (list.props.children as Element[]).map((group, index) => {
      bottom += (index ? 24 : 0) + 32;
      if (layout.wrap && /· \d+ de \d+ salidas/.test(textOf(group))) bottom += 21;
      const articles = rows(group).map((row) => {
        const height = textOf(row).includes("cupo") ? 92 : 75;
        bottom += height;
        return box(bottom, height);
      });
      return { ...box(bottom), querySelectorAll: () => articles };
    });
    const button = queryByName(tree, /^Ver /, "button");
    (refs[0].props.ref as { current: unknown }).current = box(layout.height);
    (refs[1].props.ref as { current: unknown }).current = {
      ...box(bottom + (button ? 68 : 0)), firstElementChild: { ...box(bottom), children: groups, removeAttribute: vi.fn() },
    };
  }, ["Calendar", "DepartureRow"]);
  return { harness, listeners, target, fonts };
}

test("introduces the departures with years, count and the price condition of the shown month", () => {
  const markup = renderToStaticMarkup(<DeparturesCalendar {...props} />);
  expect(markup).toContain('<section id="salidas" aria-labelledby="salidas-titulo" tabindex="-1"');
  expect(markup).toMatch(/Salidas 2027 \/ 2028 · 4 fechas/);
  expect(markup).toMatch(/<h2 id="salidas-titulo"[^>]*>Elige tu fecha de salida<\/h2>/);
  expect(markup).toContain("Precio por persona en doble, sin vuelos");
  expect(markup).not.toContain(soldOut.date);
  expect(markup).not.toContain("Agotado");
});

test("keeps future months in the server markup and hides them only on script-enabled screens before hydration", () => {
  const markup = renderToStaticMarkup(<DeparturesCalendar {...props} />);
  expect(markup.match(/<article/g)).toHaveLength(4);
  expect(markup).toMatch(/Enero 2027[^]*2 salidas[^]*Abril 2027[^]*1 salida[^]*Febrero 2028/);
  const { harness } = mount();
  const list = (tree: Element) => findAll(tree, (element) => element.props.id === "lista-salidas")[0];
  expect(markup).toContain('id="lista-salidas" data-unmeasured=""');
  expect(markup).toContain("[@media(scripting:enabled)]:[&amp;[data-unmeasured]&gt;div+div]:hidden");
  expect(list(harness.render()).props["data-unmeasured"]).toBeUndefined();
});

test("R12 uses distinct flag gradients for departures with the same campaign", () => {
  const promotion = { ...jan14.promotion!, design: "fiestas_patrias" as const };
  const departures = [jan14, jan28].map((row) => ({ ...row, promotion }));
  const markup = renderToStaticMarkup(<DeparturesCalendar {...props} departures={departures} />);
  const gradients = Array.from(markup.matchAll(/<linearGradient id="([^"]+)"/g), ([, id]) => id);
  expect(new Set(gradients).size).toBe(2);
  for (const id of gradients) expect(markup).toContain(`url(#${id})`);
});

test("renders a row with dates, visible quota, badges, price and both actions", () => {
  const markup = renderToStaticMarkup(<DeparturesCalendar {...props} />);
  expect(markup).toContain('id="salida-2027-01-14"');
  expect(markup).toMatch(/Jue 14 ene\. 2027[^]*Regreso: Mié 27 ene\. 2027[^]*4 cupos disponibles[^]*Desde[^]*USD 1,499\.50[^]*Disponible[^]*Promoción [^]*Venta anticipada/);
  expect(markup).toMatch(/Jue 28 ene\. 2027[^]*1 cupo disponible[^]*Últimos cupos/);
  expect(markup.match(/cupos? disponibles?/g)).toHaveLength(2);
  expect(markup).not.toMatch(/<s>|Últimas plazas/);
  expect(markup).toMatch(/href="https:\/\/reservas\.example\.com\/10038"[^>]*>Reservar/);
  const quotes = [...markup.matchAll(/href="(https:\/\/wa\.me\/[^"]+)"/g)].map(([, href]) => new URL(href.replaceAll("&amp;", "&")).searchParams.get("text"));
  expect(quotes[0]).toBe("Hola, quiero cotizar Grecia & islas (MTPE-10038) con salida el Jue 14 ene. 2027.");
});

test("shows a higher previous price only on its own departure", () => {
  const departures = [null, 1499.5, 1200, 1700].map((pricePrevious, index) =>
    departure(`2027-01-1${index}`, { pricePrevious }));
  const markup = renderToStaticMarkup(<DeparturesCalendar {...props} departures={departures} />);
  const articles = markup.match(/<article[^]*?<\/article>/g);
  expect(articles).toHaveLength(4);
  expect(articles?.slice(0, 3).join("")).not.toMatch(/<del|Precio anterior/);
  expect(articles?.[3]).toMatch(/USD 1,499\.50<\/strong><del[^>]*><span class="sr-only">Precio anterior <\/span>USD 1,700<\/del>/);
});

test.each([null, "javascript:alert(1)"])("hides unsafe or missing actions (%s)", (bookingUrl) => {
  const markup = renderToStaticMarkup(<DeparturesCalendar {...props} bookingUrl={bookingUrl} whatsapp="+" />);
  expect(markup).not.toMatch(/>Reservar|Cotizar ahora/);
});

test("lists the months of the shown year in the select, disabling those without departures, plus other years", () => {
  const markup = renderToStaticMarkup(<DeparturesCalendar {...props} />);
  expect(markup).toMatch(/<option value="2027-01"[^>]*>Enero<\/option>/);
  expect(markup).toMatch(/<option value="2027-02" disabled="" aria-label="Febrero, sin salidas">Febrero —<\/option>/);
  expect(markup.match(/<option value="2027-/g)).toHaveLength(12);
  expect(markup).toMatch(/<optgroup label="Otros años"><option value="2028-02">Febrero 2028<\/option><\/optgroup>/);
  expect(markup).toContain('aria-label="jueves, 14 de enero de 2027, Disponible"');
  expect(markup).toContain('aria-label="jueves, 28 de enero de 2027, Últimos cupos"');
});

test("moves only between months with departures and lists the chosen month", () => {
  const { harness } = mount();
  expect(rowDates(harness.tree)).toEqual(["salida-2027-01-14", "salida-2027-01-28"]);
  expect(byName(harness.tree, "Mes anterior con salidas", "button").props.disabled).toBe(true);

  harness.act(() => click(byName(harness.tree, "Mes siguiente con salidas", "button")));
  expect(select(harness.tree).props.value).toBe("2027-04");
  expect(rowDates(harness.tree)).toEqual(["salida-2027-04-08"]);
  harness.act(() => click(byName(harness.tree, "Mes siguiente con salidas", "button")));
  expect(select(harness.tree).props.value).toBe("2028-02");
  expect(byName(harness.tree, "Mes siguiente con salidas", "button").props.disabled).toBe(true);
  harness.act(() => click(byName(harness.tree, "Mes anterior con salidas", "button")));
  expect(select(harness.tree).props.value).toBe("2027-04");

  harness.act(() => (select(harness.tree).props.onChange as Handler)({ currentTarget: { value: "2027-02" } }));
  expect(select(harness.tree).props.value).toBe("2027-04");
  harness.act(() => (select(harness.tree).props.onChange as Handler)({ currentTarget: { value: "2027-01" } }));
  expect(rowDates(harness.tree)).toEqual(["salida-2027-01-14", "salida-2027-01-28"]);
});

test("toggles between the chosen month and every departure", () => {
  const { harness } = mount();
  const toggle = () => byName(harness.tree, /^Ver (las|menos)/, "button");
  expect(textOf(toggle()).trim()).toBe("Ver las 4 salidas de 2027 / 2028");
  expect(toggle().props).toMatchObject({ "aria-expanded": false, "aria-controls": "lista-salidas" });
  harness.act(() => click(toggle()));
  expect(rowDates(harness.tree)).toHaveLength(4);
  expect(textOf(toggle()).trim()).toBe("Ver menos salidas");
  expect(toggle().props["aria-expanded"]).toBe(true);
  harness.act(() => click(toggle()));
  expect(rowDates(harness.tree)).toHaveLength(2);
});

const dates = [jan14, apr08, departure("2027-04-15"), departure("2027-04-22"), feb28];

test("fills to the button edge with whole rows of the next month, then expands and restores the fill", () => {
  const { harness } = mount({ departures: dates }, { height: 398 });
  const filled = ["salida-2027-01-14", "salida-2027-04-08", "salida-2027-04-15"];
  expect(rowDates(harness.tree)).toEqual(filled);
  expect(textOf(harness.tree)).toContain("Abril 2027 · 2 de 3 salidas");
  expect(textOf(harness.tree)).not.toContain("Febrero 2028 ·");
  harness.act(() => click(byName(harness.tree, /^Ver las/, "button")));
  expect(rowDates(harness.tree)).toEqual(dates.map(({ date }) => `salida-${date}`));
  harness.act(() => click(byName(harness.tree, "Ver menos salidas", "button")));
  expect(rowDates(harness.tree)).toEqual(filled);
});

test("allows for an extra line when a partial month heading wraps", () => {
  const { harness } = mount({ departures: dates }, { height: 398, wrap: true });
  expect(rowDates(harness.tree)).toEqual(["salida-2027-01-14", "salida-2027-04-08"]);
  expect(textOf(harness.tree)).toContain("Abril 2027 · 1 de 3 salidas");
});

test("fills the last month with the nearest previous departures in date order", () => {
  const { harness, listeners } = mount({ departures: dates }, { height: 381 });
  harness.act(() => listeners["megatravel:departure"]({ detail: feb28.date }));
  expect(rowDates(harness.tree)).toEqual(["salida-2028-02-28", "salida-2027-04-15", "salida-2027-04-22"]);
  expect(textOf(harness.tree)).toContain("Abril 2027 · 2 de 3 salidas");
  expect(selectedRows(harness.tree)).toEqual(["salida-2028-02-28"]);
  harness.act(() => click(byName(harness.tree, /^Ver las/, "button")));
  expect(rowDates(harness.tree)).toEqual(dates.map(({ date }) => `salida-${date}`));
});

test("keeps a tall chosen month complete and recalculates after changing month", () => {
  const departures = [...dates, departure("2027-04-23"), departure("2027-04-24")];
  const { harness } = mount({ departures }, { height: 398 });
  expect(rowDates(harness.tree)).toHaveLength(3);
  harness.act(() => click(byName(harness.tree, "Mes siguiente con salidas", "button")));
  expect(rowDates(harness.tree)).toEqual(["08", "15", "22", "23", "24"].map((day) => `salida-2027-04-${day}`));
  expect(textOf(harness.tree)).toContain("Abril 2027 · 5 salidas");
});

test("fits all months without reserving space for an unnecessary button", () => {
  const { harness } = mount({}, { height: 478 });
  expect(rowDates(harness.tree)).toHaveLength(4);
  expect(queryByName(harness.tree, /^Ver /, "button")).toBeUndefined();
  harness.act(() => click(byName(harness.tree, "Mes siguiente con salidas", "button")));
  expect(rowDates(harness.tree)).toEqual(["salida-2027-04-08", "salida-2028-02-28", "salida-2027-01-14", "salida-2027-01-28"]);
});

test("rechecks available space after resize and font loading without leaving an orphan heading", () => {
  const layout = { height: 322 };
  const { harness, listeners, fonts } = mount({ departures: dates }, layout);
  expect(rowDates(harness.tree)).toHaveLength(1);
  expect(textOf(harness.tree)).not.toContain("Abril 2027 ·");
  layout.height = 398;
  harness.act(() => listeners.resize(new Event("resize")));
  expect(rowDates(harness.tree)).toHaveLength(3);
  layout.height = 397;
  harness.act(() => fonts.dispatchEvent(new Event("loadingdone")));
  expect(rowDates(harness.tree)).toHaveLength(2);
});

test("does not fill the stacked list even with a tall calendar", () => {
  const { harness } = mount({}, { height: 600, compact: true });
  expect(rowDates(harness.tree)).toEqual(["salida-2027-01-14", "salida-2027-01-28"]);
  harness.act(() => click(byName(harness.tree, /^Ver las/, "button")));
  expect(textOf(harness.tree)).toContain("Ver menos salidas");
});

test("selects a departure from its calendar day and highlights its row", () => {
  const { harness } = mount();
  const day = () => byName(harness.tree, "jueves, 28 de enero de 2027, Últimos cupos", "button");
  expect(day().props["aria-pressed"]).toBe(false);
  harness.act(() => click(day()));
  expect(day().props["aria-pressed"]).toBe(true);
  expect(selectedRows(harness.tree)).toEqual(["salida-2027-01-28"]);
  expect(textOf(findAll(harness.tree, (element) => element.type === "header")[0])).toContain("Otra condición");
});

test("follows a date picked in the dates summary: changes month, selects the row and focuses it", () => {
  const { harness, listeners, target } = mount();
  harness.act(() => click(byName(harness.tree, /^Ver las/, "button")));
  harness.act(() => listeners["megatravel:departure"]({ detail: "2027-04-08" }));
  expect(select(harness.tree).props.value).toBe("2027-04");
  expect(rowDates(harness.tree)).toEqual(["salida-2027-04-08"]);
  expect(selectedRows(harness.tree)).toEqual(["salida-2027-04-08"]);
  expect(document.getElementById).toHaveBeenCalledWith("salida-2027-04-08");
  expect(target.scrollIntoView).toHaveBeenCalledWith({ block: "start", behavior: "smooth" });
  expect(target.focus).toHaveBeenCalledWith({ preventScroll: true });

  harness.act(() => listeners["megatravel:departure"]({ detail: "2030-01-01" }));
  expect(select(harness.tree).props.value).toBe("2027-04");
});

test("keeps the anchor and an empty state without controls when nothing is published", () => {
  for (const departures of [[], [soldOut]]) {
    const markup = renderToStaticMarkup(<DeparturesCalendar {...props} departures={departures} />);
    expect(markup).toContain('id="salidas"');
    expect(markup).toContain("No hay salidas disponibles");
    expect(markup).not.toMatch(/<button|<select|href=/);
  }
});

test("summarizes the dates by month with chips that link to their rows", () => {
  const markup = renderToStaticMarkup(<DepartureDateSummary departures={props.departures} />);
  expect(markup).toMatch(/aria-expanded="true"[^>]*text-\[17px\][^>]*>[^]*4 fechas de salida/);
  expect(markup).toMatch(/<p[^>]*text-xs[^>]*>Salidas 2027/);
  expect(markup).toMatch(/<strong[^>]*text-\[15px\][^>]*>Febrero 2028/);
  expect(markup).toMatch(/<a[^>]*text-\[14\.5px\][^>]*>14</);
  expect(markup).toMatch(/Salidas 2027[^]*Enero[^]*Abril[^]*Febrero 2028/);
  expect(markup).toMatch(/href="#salida-2027-01-14" aria-label="jueves, 14 de enero de 2027"[^>]*>14</);
  expect(markup).toMatch(/href="#salida-2027-01-28" aria-label="jueves, 28 de enero de 2027, Últimos cupos" class="[^"]*detail-last-seats/);
  expect(markup).toMatch(/href="#salidas"[^>]*text-\[15px\][^>]*>Ver salidas con precios/);
  expect(markup).not.toContain(soldOut.date);
});

test("starts collapsed on small screens and sends a chosen date to the calendar", () => {
  const markup = renderToStaticMarkup(<DepartureDateSummary departures={props.departures} />);
  expect(markup).toContain("max-[760px]:[@media(scripting:enabled)]:hidden");
  stubMatchMedia(["(max-width: 760px)"]);
  const dispatchEvent = vi.fn();
  vi.stubGlobal("window", { dispatchEvent });
  vi.stubGlobal("CustomEvent", class { constructor(public type: string, public init: { detail: string }) {} });
  const harness = mountHooks(DepartureDateSummary, { departures: props.departures });
  const toggle = () => byName(harness.tree, /fechas de salida/, "button");
  expect(toggle().props["aria-expanded"]).toBe(false);
  expect(queryByName(harness.tree, "jueves, 14 de enero de 2027", "a")).toBeUndefined();
  harness.act(() => click(toggle()));
  const preventDefault = vi.fn();
  click(byName(harness.tree, "jueves, 14 de enero de 2027", "a"), { preventDefault });
  expect(preventDefault).toHaveBeenCalled();
  expect(dispatchEvent).toHaveBeenCalledWith(expect.objectContaining({ type: "megatravel:departure", init: { detail: "2027-01-14" } }));
});
