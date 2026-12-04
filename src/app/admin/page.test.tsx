import { redirect } from "next/navigation";
import { Children, isValidElement } from "react";
import { renderToReadableStream, renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { verifySession } from "@/lib/auth/dal";
import { indicators, listDepartures, type BoardRow, type Tab } from "@/lib/content/board";
import { BoardTabs } from "./_inicio/controles";
import { DepartureList } from "./_inicio/salidas";
import { metadata } from "./layout";
import { logout } from "./login/actions";
import AdminPage from "./page";

vi.mock("@/lib/auth/dal", () => ({ verifySession: vi.fn() }));
vi.mock("@/lib/content/board", () => ({
  TABS: ["publicadas", "proximas", "por_revisar", "borradores", "retiradas", "todas"],
  indicators: vi.fn(), listDepartures: vi.fn(),
}));
vi.mock("./login/actions", () => ({ logout: vi.fn() }));
vi.mock("./programas/actions", () => ({
  reviewQuota: vi.fn(), updateDeparture: vi.fn(), updateQuota: vi.fn(),
}));
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()), useRouter: () => ({ push: vi.fn() }),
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
});
afterEach(() => vi.resetAllMocks());

test("shows Inicio in read-only mode for Marketing without a departure origin filter or column", async () => {
  const markup = await html();

  expect(verifySession).toHaveBeenCalledOnce();
  expect(markup).toContain("Solo lectura");
  expect(markup).toContain("oculta en la web");
  expect(markup).toContain('href="/admin/programas/program"');
  expect(markup).not.toMatch(/origen|type="checkbox"|>Editar|>Revisar|>Duplicar/iu);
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
  expect(markup).not.toMatch(/[a]gotado|[p]rogramado/iu);
  expect(markup).toMatch(/aria-label="Revisar cupo, MTPE-10038,/u);
});

test("offers review only for quotas marked for review", () => {
  const result = { ...row, quotaReview: "vigente" } satisfies BoardRow;
  const markup = renderToStaticMarkup(<DepartureList canEdit results={[result]} />);

  expect(markup).not.toContain("Revisar cupo");
  expect(markup).not.toContain("Por revisar");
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
