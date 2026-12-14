import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { verifySession } from "../../../lib/auth/dal";
import { listAlerts } from "../../../lib/operations/alert-list";
import { listOperationRows } from "../../../lib/operations/rows";
import { alertItem, operationRow, pct, ROLES } from "./_dashboard/fixtures";
import DashboardPage from "./page";

vi.mock("../../../lib/auth/dal", () => ({ verifySession: vi.fn() }));
vi.mock("../../../lib/operations/rows", () => ({ listOperationRows: vi.fn() }));
vi.mock("../../../lib/operations/alert-list", () => ({ listAlerts: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }), usePathname: () => "/admin/operaciones", redirect: vi.fn(),
}));

const rows = [
  operationRow({ departureId: "a", date: "2027-03-10", guaranteed: 20, sold: 5, available: 15, alertLevel: "amber" }),
  operationRow({ departureId: "b", date: "2027-03-20", opState: "reduccion", guaranteed: 10, sold: 10, available: 0, alertLevel: "red", status: "vendido" }),
  operationRow({ departureId: "c", date: "2027-04-05", guaranteed: 12, sold: 2, available: 10, alertLevel: "black" }),
  operationRow({ departureId: "d", date: "2027-04-10", type: "tarifa_publicada", guaranteed: 0, sold: 0, available: 0, alertLevel: null, status: "sin_cupo" }),
  operationRow({ departureId: "e", date: "2027-04-15", opState: "cerrada", guaranteed: 8, sold: 3, available: 5, alertLevel: null, status: "cerrada" }),
];
const levels = ["black", "red", "amber", "gray", "outside", "done", "missing", "red", "amber", "gray", "black"] as const;
const alerts = levels.map((level, index) => alertItem({
  key: `alert-${index}`, departureId: `dep-${index}`, programName: `Programa ${index}`, level,
  date: index < 5 ? "2027-03-10" : "2027-04-10",
}));

const render = async (params: Record<string, string> = {}) =>
  renderToStaticMarkup(await DashboardPage({ searchParams: Promise.resolve(params) }));
const dataRows = (html: string) => html.match(/class="mt-excel-data-row/g)?.length ?? 0;

beforeEach(() => {
  vi.mocked(verifySession).mockResolvedValue({ userId: "user-1", role: "producto" } as Awaited<ReturnType<typeof verifySession>>);
  vi.mocked(listOperationRows).mockResolvedValue(rows);
  vi.mocked(listAlerts).mockResolvedValue(alerts);
});
afterEach(() => vi.resetAllMocks());

test.each(ROLES)("R1 %s sees the 4 KPIs computed with seatStats over active blocks", async (role) => {
  vi.mocked(verifySession).mockResolvedValue({ userId: "user-1", role } as Awaited<ReturnType<typeof verifySession>>);
  const html = await render();
  expect(html).toContain("Dashboard de operaciones");
  expect(html).toMatch(new RegExp(`Avance de ventas.*${pct(17 / 42)}.*17 de 42 sillas vigentes`));
  expect(html).toMatch(/Sillas disponibles.*>25<\/strong>.*Sobre los bloqueos activos/);
  expect(html).toMatch(/Salidas prioritarias.*>2<\/strong>.*Alertas negras o rojas/);
  expect(html).toMatch(/Sillas por gestionar.*>10<\/strong>.*Disponibles en salidas prioritarias/);
  expect(listAlerts).toHaveBeenCalledWith("user-1");
});

test("R1 the month filter lists every departure month and scopes KPIs, charts and priorities", async () => {
  const html = await render({ mes: "2027-04" });
  expect(html).toMatch(/Mes de salida/);
  expect(html).toMatch(/<option value="">Todos los meses<\/option><option value="2027-03">Marzo de 2027<\/option><option value="2027-04" selected="">Abril de 2027<\/option>/);
  expect(html).toMatch(new RegExp(`${pct(2 / 12)}.*2 de 12 sillas vigentes`));
  expect(html).toMatch(/Salidas prioritarias.*>1<\/strong>/);
  // April priorities: alerts 7 (red), 8 (amber), 9 (gray), 10 (black); 5 and 6 are «done» and «missing».
  expect(dataRows(html)).toBe(4);
  expect(html).toContain("Programa 7");
  expect(html).not.toContain("Programa 0");
});

test("R1 an unknown month falls back to every month", async () => {
  const html = await render({ mes: "2030-01" });
  expect(html).toMatch(/<option value="" selected="">Todos los meses/);
  expect(html).toContain("17 de 42 sillas vigentes");
});

test("R1 «Prioridades comerciales» shows the first 7 pending alerts and links to every alert", async () => {
  const html = await render();
  expect(html).toMatch(/Prioridades comerciales.*Ordenadas por fecha límite/);
  expect(dataRows(html)).toBe(7);
  expect(html).not.toContain("Programa 4"); // «outside»
  expect(html).not.toContain("Programa 10"); // 8th pending alert
  expect(html).toMatch(/href="\/admin\/operaciones\/alertas"[^>]*>Ver todas las alertas/);
});

test("UX4 R10 each chart panel carries a textual summary and a same-height placeholder until it loads", async () => {
  const html = await render();
  expect(html).toMatch(/Venta de sillas por mes de salida.*Bloqueos activos · cupo vigente/);
  expect(html).toContain("Marzo de 2027: 15 sillas vendidas y 15 disponibles. Abril de 2027: 2 sillas vendidas y 10 disponibles.");
  expect(html).toMatch(/Distribución de salidas.*Bloqueos y tarifa publicada/);
  expect(html).toContain("5 salidas: Disponibles 2, Vendidos 1, Cerrados y anulados 1, Sin cupo 1.");
  expect(html.match(/data-chart-placeholder/g)).toHaveLength(2);
});

test("R1 empty states for charts and priorities", async () => {
  vi.mocked(listOperationRows).mockResolvedValue([]);
  vi.mocked(listAlerts).mockResolvedValue([]);
  const html = await render();
  expect(html).toContain("Sin bloqueos activos en este período.");
  expect(html).toContain("Sin salidas en este período.");
  expect(html).toContain("Sin plazos para mostrar en esta vista.");
  expect(html).not.toContain("data-chart-placeholder");
  expect(html).toContain("0 de 0 sillas vigentes");
});
