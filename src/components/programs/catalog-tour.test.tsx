import { useOptimistic, useTransition } from "react";
import { afterEach, expect, test, vi } from "vitest";
import { parseCatalogParams, type CatalogFacetOptions } from "../../lib/content/public-catalog-params";
import { CatalogFilters } from "./catalog-filters";
import { byName, findAll, mountHooks, textOf } from "./detail/hook-harness";

const router = { push: vi.fn() };
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("react", { spy: true });
afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

const steps = [
  ["Bienvenido al centro de bloqueos de MegaTravel", "Aquí podrás encontrar todos los programas con bloqueos, las promociones, las salidas y el detalle de cada programa."],
  ["Busca un programa", "Escribe una ciudad, un país, el nombre del programa, la aerolínea o el código MTPE y pulsa «Buscar viajes»."],
  ["Filtros rápidos", "Con un clic ves los programas de una promoción o los productos nuevos. «Todas las salidas» quita esta selección."],
  ["Programas disponibles", "Es el total de programas con salidas disponibles en este momento."],
  ["Afina tu búsqueda", "Combina fecha, zona, país, mes, aerolínea y más. Los resultados se actualizan con cada cambio y «Limpiar» los quita todos."],
  ["Elige un rango de precio", "Mueve los dos extremos según el presupuesto de tu cliente. Verás los programas con salidas en ese rango."],
  ["Campañas vigentes", "Aquí se anuncian las promociones y novedades. Se ocultan mientras buscas o filtras para dejar los resultados a la vista."],
  ["Ordena los resultados", "Ordena por salida más próxima, precio o duración, y elige entre tarjetas o lista."],
  ["Conoce el programa", "Cada tarjeta indica la zona, el código MTPE, la duración, el origen, el destino y la próxima salida. Las cintas y etiquetas señalan sus promociones."],
  ["Precio desde", "Es el precio más bajo del programa, con su condición. Si filtras por precio, es el más bajo dentro de tu rango."],
  ["Reserva o revisa el detalle", "«Reservar» inicia la solicitud, «Ver más información» abre el programa completo y «Descargar descriptivo» te da el material para tu cliente."],
  ["Mega Blog", "Artículos con novedades y destinos para inspirar tus ventas. Usa las flechas para ver más; cada artículo se abre en otra pestaña."],
];

function mountTour(width = 1280, promotions = true, hiddenFirst = false) {
  vi.mocked(useTransition).mockReturnValue([false, (action) => { action(); }]);
  vi.mocked(useOptimistic).mockImplementation((value) => [value, vi.fn()]);
  const facets: CatalogFacetOptions = {
    zones: [], countries: [], months: [], airlines: [], tiers: [], cruiseLines: [], price: { min: 1000, max: 5000 },
    promotions: promotions ? [{ id: null, value: "nuevo", label: "Nuevo producto", style: "nuevo", design: null }] : [],
  };
  const props = { facets, total: 1, catalogTotal: 5, page: 1, totalPages: 1, children: "Viajes", query: parseCatalogParams({ q: "Roma" }) };
  const next = { focus: vi.fn() };
  const close = { focus: vi.fn() };
  const rect = { width: 200, height: 60, top: 150, bottom: 210, left: 20, right: 220 };
  const targets = new Map(["search", "counter", "filters", "mobile", "range", "banners", "controls", "card", "price", "actions", "blog",
    ...promotions ? ["promotions"] : []].map((id) => [id, {
      dataset: { tour: id }, getBoundingClientRect: () => ({ ...rect }), top: "48px", scrollTop: 0, visibility: "visible",
    }]));
  const hidden = { ...targets.get("search")!, visibility: "hidden" };
  const page = {
    querySelectorAll: (selector: string) => {
      const target = targets.get(selector.split('"')[1]);
      if (!target) return [];
      return hiddenFirst && target.dataset.tour === "search" ? [hidden, target] : [target];
    },
  };
  const trigger = { focus: vi.fn(), closest: (selector: string) => selector === "#home-catalog-document" ? page : null };
  const root = { style: { overflow: "auto" }, scrollPaddingTop: "0px", clientWidth: width, scrollHeight: 2400 };
  const body = { style: { overflow: "scroll" } };
  const modal = { open: false, showModal: vi.fn(() => { modal.open = true; }), close: vi.fn(() => { modal.open = false; }) };
  const box = { style: {} as Record<string, string>, offsetWidth: 332, offsetHeight: 220 };
  const highlight = { style: {} as Record<string, string> };
  const viewport = Object.assign(new EventTarget(), { innerWidth: width, innerHeight: 700, scrollY: 0, scrollBy: vi.fn() });
  const storage = { getItem: vi.fn(), setItem: vi.fn() };
  vi.stubGlobal("window", viewport);
  vi.stubGlobal("localStorage", storage);
  vi.stubGlobal("sessionStorage", storage);
  vi.stubGlobal("getComputedStyle", (node: object) => node);
  vi.stubGlobal("document", {
    documentElement: root, body,
    querySelector: (selector: string) => hiddenFirst ? hidden : targets.get(selector.split('"')[1]) ?? null,
    querySelectorAll: () => hiddenFirst ? [hidden, ...targets.values()] : [...targets.values()],
  });
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  vi.stubGlobal("MutationObserver", class { observe() {} disconnect() {} });
  const harness = mountHooks(CatalogFilters, props, (tree) => {
    for (const node of findAll(tree, (element) => !!element.props.ref)) {
      const ref = node.props.ref as { current: unknown };
      if (node.type === "dialog") ref.current = modal;
      else if (node.type === "button") ref.current = node.props["aria-label"] === "Cómo funciona" ? trigger
        : node.props["aria-label"] === "Cerrar recorrido" ? close : next;
      else if (node.type === "div") ref.current = node.props["aria-hidden"] ? highlight : box;
    }
  }, ["CatalogTour"]);
  const button = (name: string) => byName(harness.tree, name, "button");
  const click = (name: string) => harness.act(() => (button(name).props.onClick as () => void)());
  const dialog = () => findAll(harness.tree, (node) => node.type === "dialog")[0];
  const resize = (value: number) => harness.act(() => {
    viewport.innerWidth = root.clientWidth = value;
    viewport.dispatchEvent(new Event("resize"));
  });
  return { harness, modal, dialog, button, click, trigger, close, next, root, body, targets, storage, resize, box, highlight, viewport };
}

test("opens only on request and announces the 12 steps in order, without navigation or storage", () => {
  const { click, button, modal, dialog, next, trigger, storage, harness } = mountTour();
  expect(modal.showModal).not.toHaveBeenCalled();
  expect(findAll(byName(harness.tree, "Promociones", "nav"), (node) => node === button("Cómo funciona"))).toHaveLength(0);
  click("Cómo funciona");
  expect(modal.showModal).toHaveBeenCalledOnce();
  expect(button("Anterior").props.disabled).toBe(true);
  click("Siguiente");
  click("Anterior");
  expect(next.focus).toHaveBeenCalled();
  for (const [index, [title, description]] of steps.entries()) {
    const regions = findAll(dialog(), (node) => node.props["aria-live"] === "polite");
    expect(regions).toHaveLength(1);
    expect(regions[0].props["aria-atomic"]).toBe("true");
    const announcement = textOf(regions[0]);
    expect(announcement).toContain(`Paso ${index + 1} de 12`);
    expect(announcement).toContain(title);
    expect(announcement).toContain(description);
    click(index === 11 ? "Finalizar" : "Siguiente");
  }
  expect(modal.open).toBe(false);
  expect(trigger.focus).toHaveBeenCalledWith({ preventScroll: true });
  expect(router.push).not.toHaveBeenCalled();
  expect(storage.getItem).not.toHaveBeenCalled();
  expect(storage.setItem).not.toHaveBeenCalled();
  harness.unmount();
});

test("keeps help without promotions and skips missing, hidden, empty and disappearing targets", () => {
  const { targets, dialog, click, resize, harness } = mountTour(768, false);
  targets.delete("banners");
  targets.get("blog")!.visibility = "hidden";
  targets.get("card")!.getBoundingClientRect = () => ({ width: 0, height: 0, top: 0, bottom: 0, left: 0, right: 0 });
  targets.delete("price");
  targets.delete("actions");
  click("Cómo funciona");
  expect(textOf(dialog())).toContain("Paso 1 de 6");
  click("Siguiente");
  targets.delete("search");
  resize(770);
  expect(textOf(dialog())).toContain("Paso 2 de 5");
  expect(textOf(dialog())).toContain("Programas disponibles");
  harness.unmount();
});

test("switches the filters target and omits the price range at 760px", () => {
  const { click, dialog, resize, harness } = mountTour(360);
  click("Cómo funciona");
  for (let index = 1; index < 5; index++) click("Siguiente");
  expect(textOf(dialog())).toContain("Paso 5 de 11");
  expect(textOf(dialog())).toContain("Toca «Filtros» para combinar fecha, precio, zona, país, aerolínea y más.");
  resize(761);
  expect(textOf(dialog())).toContain(steps[4][1]);
  click("Siguiente");
  expect(textOf(dialog())).toContain(steps[5][0]);
  resize(760);
  expect(textOf(dialog())).toContain("Paso 6 de 11");
  expect(textOf(dialog())).toContain("Campañas vigentes");
  harness.unmount();
});

test("starts on Siguiente and cycles Tab and Shift+Tab between the first and last controls", () => {
  const { click, dialog, close, next, harness } = mountTour();
  click("Cómo funciona");
  expect(next.focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
  expect(close.focus).not.toHaveBeenCalled();
  const keyDown = dialog().props.onKeyDown as (event: unknown) => void;
  const preventDefault = vi.fn();
  keyDown({ key: "Tab", target: next, preventDefault });
  expect(close.focus).toHaveBeenCalledOnce();
  keyDown({ key: "Tab", target: close, preventDefault, shiftKey: true });
  expect(next.focus).toHaveBeenCalledTimes(2);
  expect(preventDefault).toHaveBeenCalledTimes(2);
  harness.unmount();
});

test("uses the opener's page when Next keeps a hidden copy first and skips hidden matches inside it", () => {
  const { click, dialog, resize, harness } = mountTour(1280, true, true);
  click("Cómo funciona");
  expect(textOf(dialog())).toContain("Paso 1 de 12");
  click("Siguiente");
  resize(360);
  expect(textOf(dialog())).toContain("Paso 2 de 11");
  expect(textOf(dialog())).toContain("Busca un programa");
  harness.unmount();
});

test.each([[360, 75], [1280, 88]])("reveals the search and its highlight below the sticky header at %i px", (width, height) => {
  const { click, targets, viewport, root, highlight, harness } = mountTour(width);
  root.scrollPaddingTop = height + "px";
  viewport.scrollY = 200;
  viewport.scrollBy.mockImplementation(({ top }) => { viewport.scrollY += top; });
  targets.get("search")!.getBoundingClientRect = () => ({
    left: 16, right: 344, width: 328, height: 60, top: 220 - viewport.scrollY, bottom: 280 - viewport.scrollY,
  });
  click("Cómo funciona");
  click("Siguiente");
  expect(220 - viewport.scrollY).toBeGreaterThan(height);
  expect(parseFloat(highlight.style.top)).toBeGreaterThanOrEqual(height);
  harness.unmount();
});

test.each([360, 1280])("scrolls only enough to fit the box below, without drift on return or resize at %i px", (width) => {
  const { click, box, targets, viewport, resize, harness } = mountTour(width);
  viewport.scrollBy.mockImplementation(({ top }) => { viewport.scrollY += top; });
  const search = targets.get("search")!;
  search.getBoundingClientRect = () => ({
    left: 16, right: 344, width: 328, height: 60, top: 600 - viewport.scrollY, bottom: 660 - viewport.scrollY,
  });
  click("Cómo funciona");
  click("Siguiente");
  expect(viewport.scrollBy).toHaveBeenCalledExactlyOnceWith({ top: 212, behavior: "instant" });
  expect(box.style.top).toBe("466px");
  viewport.dispatchEvent(new Event("scroll"));
  resize(width);
  click("Siguiente");
  click("Anterior");
  expect(viewport.scrollBy).toHaveBeenCalledOnce();
  expect(box.style.top).toBe("466px");
  harness.unmount();
});

test("places the box above at the end of the page and below a tall target, inside the 360px viewport", () => {
  const { click, box, highlight, targets, harness, viewport, root } = mountTour(360);
  viewport.scrollY = root.scrollHeight - viewport.innerHeight;
  targets.get("search")!.getBoundingClientRect = () => ({ left: 16, right: 344, width: 328, height: 60, top: 600, bottom: 660 });
  targets.get("promotions")!.getBoundingClientRect = () => ({ left: 16, right: 280, width: 264, height: 800, top: 14, bottom: 814 });
  click("Cómo funciona");
  expect(box.style).toMatchObject({ left: "14px", top: "240px" });
  click("Siguiente");
  expect(parseFloat(box.style.top) + box.offsetHeight).toBeLessThan(600);
  expect(viewport.scrollBy).not.toHaveBeenCalled();
  click("Siguiente");
  expect(parseFloat(highlight.style.top) + parseFloat(highlight.style.height)).toBeLessThan(parseFloat(box.style.top));
  expect(parseFloat(box.style.top) + box.offsetHeight).toBeLessThanOrEqual(686);
  harness.unmount();
});

test("keeps the sticky panel still on scroll and reveals the price range within it", () => {
  const { click, targets, viewport, harness } = mountTour();
  const panel = targets.get("filters")!;
  panel.getBoundingClientRect = () => ({ top: 48, bottom: 684, height: 636, width: 220, left: 20, right: 240 });
  targets.get("range")!.getBoundingClientRect = () => ({
    top: 660 - panel.scrollTop, bottom: 780 - panel.scrollTop, height: 120, width: 210, left: 20, right: 230,
  });
  click("Cómo funciona");
  for (let i = 1; i < 5; i++) click("Siguiente");
  viewport.scrollBy.mockClear();
  viewport.dispatchEvent(new Event("scroll"));
  expect(viewport.scrollBy).not.toHaveBeenCalled();
  click("Siguiente");
  expect(panel.scrollTop).toBeGreaterThanOrEqual(96);
  expect(viewport.scrollBy).not.toHaveBeenCalled();
  harness.unmount();
});

test.each(["Cerrar recorrido", "Escape", "unmount"])("restores scroll after %s", (action) => {
  const { click, modal, dialog, harness, root, body, trigger } = mountTour();
  click("Cómo funciona");
  expect(root.style.overflow).toBe("hidden");
  expect(dialog().props.onClick).toBeUndefined();
  if (action === "unmount") harness.unmount();
  else {
    if (action === "Escape") harness.act(() => (dialog().props.onCancel as (event: Event) => void)(new Event("cancel")));
    else click(action);
    expect(trigger.focus).toHaveBeenCalledWith({ preventScroll: true });
    harness.unmount();
  }
  expect(modal.open).toBe(false);
  expect(root.style.overflow).toBe("auto");
  expect(body.style.overflow).toBe("scroll");
});
