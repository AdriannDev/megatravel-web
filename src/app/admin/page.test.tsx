import { redirect } from "next/navigation";
import { Children, isValidElement, useId, useLayoutEffect, useRef, useState, useTransition, type ComponentProps, type ReactNode } from "react";
import { renderToReadableStream, renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { verifySession } from "../../lib/auth/dal";
import { indicators, listDepartures, listPromotions, type BoardRow, type Tab } from "../../lib/content/board";
import { BoardTabs } from "./_inicio/controles";
import { InlineEdit } from "./_inicio/edicion";
import { DepartureList } from "./_inicio/salidas";
import { metadata } from "./layout";
import { logout } from "./login/actions";
import AdminPage from "./page";
import { reviewQuota, updateDeparture, updateQuota } from "./programas/actions";
import { setDepartureStateAction } from "./salidas/actions";

const refresh = vi.fn();
vi.mock("react", async (original) => {
  const react = await original<typeof import("react")>();
  return { ...react, useId: vi.fn(react.useId), useLayoutEffect: vi.fn(react.useLayoutEffect),
    useRef: vi.fn(react.useRef), useState: vi.fn(react.useState), useTransition: vi.fn(react.useTransition) };
});

vi.mock("../../lib/auth/dal", () => ({ verifySession: vi.fn() }));
vi.mock("../../lib/content/board", () => ({
  TABS: ["publicadas", "proximas", "por_revisar", "borradores", "retiradas", "todas"],
  indicators: vi.fn(), listDepartures: vi.fn(), listPromotions: vi.fn(),
}));
vi.mock("./salidas/actions", () => ({ assignPromotionAction: vi.fn(), setDepartureStateAction: vi.fn() }));
vi.mock("./login/actions", () => ({ logout: vi.fn() }));
vi.mock("./programas/actions", () => ({
  reviewQuota: vi.fn(), updateDeparture: vi.fn(), updateQuota: vi.fn(),
}));
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()), useRouter: () => ({ push: vi.fn(), refresh }),
}));

const counts = { programs: 1, published: 1, retiringSoon: 1, quotaReview: 0 };
const row: BoardRow = {
  id: "departure", version: 1, date: "2027-03-13", retirementDate: "2027-03-06", state: "publicado",
  quota: 0, quotaVisible: true, quotaReview: "por_revisar", lastSeats: false,
  lastSeatsThreshold: null, showsLastSeats: false, priceDouble: 1595, pricePrevious: null, promotion: null,
  program: { id: "program", mtpeCode: 10038, title: "Europa clásica", zoneId: "zone", zone: "Europa" },
};
const page = (tab?: Tab) => AdminPage({ searchParams: Promise.resolve({ tab }) });
const html = async (tab?: Tab) => new Response(await renderToReadableStream(await page(tab))).text();

beforeEach(() => {
  vi.mocked(verifySession).mockResolvedValue({ userId: "user", role: "marketing" });
  vi.mocked(indicators).mockResolvedValue(counts);
  vi.mocked(listDepartures).mockResolvedValue([row]);
  vi.mocked(listPromotions).mockResolvedValue([{ id: "promo", label: "Temporada", color: "#112233", startsOn: "2027-01-01", endsOn: "2027-12-31" }]);
});
afterEach(() => vi.resetAllMocks());

test("shows Inicio in read-only mode for Marketing without a departure origin filter or column", async () => {
  const markup = await html();

  expect(verifySession).toHaveBeenCalledOnce();
  expect(markup).toContain("Solo lectura");
  expect(markup).toContain('<option value="promo">Temporada</option>');
  expect(markup).toContain("oculta en la web");
  expect(markup).toContain('href="/admin/programas/program"');
  expect(markup).not.toMatch(/origen|type="checkbox"|aria-label="Editar |>Revisar|>Duplicar/iu);
  expect((await page()).props.children).toContainEqual(
    expect.objectContaining({ type: "form", props: expect.objectContaining({ action: logout }) }),
  );
});

test("enables inline controls for Producto and blocks last seats when quota is zero", async () => {
  vi.mocked(verifySession).mockResolvedValue({ userId: "user", role: "producto" });
  const markup = await html();

  expect(markup).toMatch(/aria-label="Editar Precio desde, MTPE-10038,/u);
  expect(markup).toMatch(/aria-label="Editar Últimas plazas, MTPE-10038,[^"]+"[^>]*disabled/u);
  expect(markup).toContain("0 · oculta en la web");
  expect(markup).toContain("Últimas plazas requiere un cupo mayor que cero");
  expect(markup).toMatch(/aria-label="Revisar cupo, MTPE-10038,/u);
  vi.mocked(listDepartures).mockResolvedValue([{ ...row, quotaReview: "vigente" }]);
  expect(await html()).not.toMatch(/Revisar cupo|Por revisar/u);
});

test("activates the retiring departures tab when clicking its indicator", async () => {
  const activate = vi.fn<(tab: Tab) => void>();
  const [indicators] = BoardTabs({ tab: "publicadas", counts, activate }).props.children;
  const indicator = Children.toArray(indicators.props.children).find((child) =>
    isValidElement(child) && child.type === "button" && renderToStaticMarkup(child).includes("Próximas a retirarse"));
  if (!isValidElement<{ onClick: () => void }>(indicator)) throw new Error("Missing indicator");

  indicator.props.onClick();
  expect(activate).toHaveBeenCalledWith("proximas");
  expect(await html(activate.mock.calls[0][0])).toMatch(/id="salidas-proximas"[^>]*aria-selected="true"/);
});

test("renders the formatted MTPE and minimum price in the grouped heading", () => {
  const markup = renderToStaticMarkup(<DepartureList results={[{ program: row.program, minPrice: 980, rows: [row] }]} />);
  expect(markup).toMatch(/<summary[^>]*>.*MTPE-10038.*1 salida · desde USD\s*980.*<\/summary>/);
});

test("propagates the login redirect when the session is invalid", async () => {
  vi.mocked(verifySession).mockImplementation(async () => redirect("/admin/login"));

  await expect(page()).rejects.toMatchObject({ digest: expect.stringContaining(";/admin/login;") });
  expect(listDepartures).not.toHaveBeenCalled();
});

test("disables indexing across the CMS layout", () => {
  expect(metadata.robots.index).toBe(false);
});

function elements(node: ReactNode): { type: unknown; props: Record<string, unknown> }[] {
  return Children.toArray(node).flatMap((child) => isValidElement<{ children?: ReactNode }>(child)
    ? [child, ...elements(child.props.children)] : []);
}
function editor(field: ComponentProps<typeof InlineEdit>["field"], options?: [string, string][]) {
  let slot = 0;
  const state: unknown[] = [];
  vi.mocked(useId).mockReturnValue("feedback");
  vi.mocked(useLayoutEffect).mockImplementation(() => {});
  vi.mocked(useRef).mockImplementation((current) => ({ current }));
  vi.mocked(useTransition).mockReturnValue([false, (start) => { action = start(); }]);
  vi.mocked<(initial: unknown) => [unknown, (next: unknown) => void]>(useState).mockImplementation((initial) => {
    const index = slot++;
    if (index === state.length) state.push(initial);
    return [state[index], (next: unknown) => { state[index] = next; }];
  });
  return (version = row.version) => {
    slot = 0;
    return elements(InlineEdit({ row: { ...row, version }, field, options, name: "MTPE-10038", label: field, children: "Actual" }));
  };
}
type Event = { key?: string; target?: unknown; nativeEvent?: object; currentTarget?: { value: string }; preventDefault?: () => void };
function fire(tree: ReturnType<ReturnType<typeof editor>>, type: string, handler: string, event: Event = {}, index = 0) {
  const callback = tree.filter((element) => element.type === type)[index]?.props[handler];
  if (typeof callback !== "function") throw new Error(`Missing ${type}.${handler}`);
  callback(handler === "ref" ? event.target : { preventDefault: vi.fn(), ...event });
}
let action: unknown;
test("renders every secondary inline control with the CMS surface and ink tokens", async () => {
  vi.mocked(updateQuota).mockRejectedValue(new Error("offline"));
  const render = editor("quota");
  const classes = (label: string) => render().find(({ type, props }) => type === "button" && props.children === label)?.props.className;
  for (const label of ["Actual", "Revisar"]) expect(classes(label)).toContain("bg-cms-surface text-cms-ink");
  fire(render(), "button", "onClick");
  expect(classes("Cancelar")).toContain("bg-cms-surface text-cms-ink");
  fire(render(), "form", "onSubmit");
  await action;
  expect(classes("Ver datos actuales")).toContain("bg-cms-surface text-cms-ink");
});

test.each(["Enter", "Escape"])("%s uses the shown version or cancels, and a conflict refreshes once", async (key) => {
  vi.mocked(updateDeparture).mockResolvedValue({ error: "conflict" });
  const render = editor("priceDouble");
  fire(render(), "button", "onClick");
  fire(render(), "input", "onChange", { currentTarget: { value: "195,50" } });
  const current = render(8);
  const target = { focus: vi.fn() };
  fire(current, "input", "ref", { target });
  fire(current, "form", "onKeyDown", { key, target, nativeEvent: {} });
  await action;
  if (key === "Escape") expect(updateDeparture).not.toHaveBeenCalled();
  else expect(updateDeparture).toHaveBeenCalledExactlyOnceWith("departure", 1, { priceDouble: 195.5 });
  expect(refresh).toHaveBeenCalledTimes(key === "Enter" ? 1 : 0);
  expect(render().find(({ props }) => props.role === "alert")?.props.children)
    .toBe(key === "Enter" ? "Los datos cambiaron. Revisa la versión actual antes de guardar" : undefined);
});

test("Revisar verifies the displayed version and preserves quota", async () => {
  vi.mocked(reviewQuota).mockResolvedValue({ version: 2, quotaReviewedAt: new Date() });
  fire(editor("quota")(), "button", "onClick", {}, 1);
  await action;
  expect(reviewQuota).toHaveBeenCalledExactlyOnceWith("departure", 1);
  expect(updateQuota).not.toHaveBeenCalled();
});

test("retiring requires a nonblank reason for Otro", async () => {
  vi.mocked(setDepartureStateAction).mockResolvedValue({ version: 2 });
  const render = editor("state", [["borrador", "Borrador"], ["retirado", "Retirada"]]);
  fire(render(), "button", "onClick");
  expect(render().some(({ props }) => props.value === "borrador")).toBe(false);
  fire(render(), "select", "onChange", { currentTarget: { value: "retirado" } });
  fire(render(), "form", "onSubmit");
  fire(render(), "select", "onChange", { currentTarget: { value: "Otro" } });
  fire(render(), "form", "onSubmit");
  expect(setDepartureStateAction).not.toHaveBeenCalled();
  fire(render(), "input", "onChange", { currentTarget: { value: " Reprogramación " } });
  fire(render(), "form", "onSubmit");
  await action;
  expect(setDepartureStateAction).toHaveBeenCalledExactlyOnceWith("departure", 1, "retirado", "Reprogramación");
});
