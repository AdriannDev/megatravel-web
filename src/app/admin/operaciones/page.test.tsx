import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { verifySession } from "../../../lib/auth/dal";
import { listAlerts } from "../../../lib/operations/alert-list";
import { bookingStats } from "../../../lib/operations/booking-stats";
import { listOperationRows } from "../../../lib/operations/rows";
import { alertItem, operationRow, pct, ROLES } from "./_dashboard/fixtures";
import { MonthFilter } from "./_dashboard/month-filter";
import { DashboardFilters } from "./_dashboard/type-filter";
import DashboardPage from "./page";

vi.mock("../../../lib/auth/dal", () => ({ verifySession: vi.fn() }));
vi.mock("../../../lib/operations/rows", () => ({ listOperationRows: vi.fn() }));
vi.mock("../../../lib/operations/alert-list", () => ({ listAlerts: vi.fn() }));
vi.mock("../../../lib/operations/booking-stats", () => ({ bookingStats: vi.fn() }));
const replace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }), usePathname: () => "/admin/operaciones", redirect: vi.fn(),
  useSearchParams: () => new URLSearchParams("mes=2027-04&tipo=bloqueo&ver=zona"),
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
const dataRows = (html: string) => html.split("Prioridades comerciales").at(-1)?.match(/class="mt-excel-data-row/g)?.length ?? 0;
const blockStats = {
  activeBookings: 4, documentsToReview: 3, heldSeats: 2,
  advisors: [{ key: "a", label: "Asesor A", sold: 2, held: 2, bookings: 4 }],
  agencies: [{ key: "b", label: "Agencia B", sold: 2, held: 2, bookings: 4 }],
};

beforeEach(() => {
  vi.mocked(verifySession).mockResolvedValue({ userId: "user-1", role: "producto" } as Awaited<ReturnType<typeof verifySession>>);
  vi.mocked(listOperationRows).mockResolvedValue(rows);
  vi.mocked(listAlerts).mockResolvedValue(alerts);
  vi.mocked(bookingStats).mockImplementation(async ({ type }) => type === "tarifa_publicada" ? {
    activeBookings: 0, documentsToReview: 0, heldSeats: 0, advisors: [], agencies: [],
  } : blockStats);
});
afterEach(() => vi.resetAllMocks());

test.each(ROLES)("R1 R14 %s sees the eight KPIs and only bookings.view can follow the documents link", async (role) => {
  vi.mocked(verifySession).mockResolvedValue({ userId: "user-1", role } as Awaited<ReturnType<typeof verifySession>>);
  const html = await render({ tipo: "bloqueo" });
  expect(html).toContain("Dashboard de operaciones");
  expect(html).toMatch(new RegExp(`Avance de ventas.*${pct(17 / 42)}.*17 de 42 sillas vigentes`));
  expect(html).toMatch(/Sillas disponibles.*>25<\/strong>.*Bloqueos/);
  expect(html).toMatch(/Salidas prioritarias.*>2<\/strong>.*Alertas negras o rojas/);
  expect(html).toMatch(/Sillas por gestionar.*>10<\/strong>.*Disponibles en salidas prioritarias/);
  expect(listAlerts).toHaveBeenCalledWith("user-1");
  expect(html).toMatch(/Sillas vendidas<.*?>17<\/strong>/);
  expect(html).toMatch(/Reservas activas<.*?>4<\/strong>/);
  expect(html).toMatch(/Pasajeros con documentos por revisar<.*?>3<\/strong>/);
  expect(html.includes('href="/admin/operaciones/reservas"')).toBe(role !== "marketing");
});

test("changing or clearing a filter preserves the other filters without scrolling", () => {
  const [month, type] = DashboardFilters({ month: "2027-04", months: ["2027-04"], type: "bloqueo" }).props.children;
  const select = MonthFilter(month.props).props.children[1];
  select.props.onChange({ target: { value: "" } });
  expect(replace).toHaveBeenCalledWith("/admin/operaciones?tipo=bloqueo&ver=zona", { scroll: false });
  type.props.children[1].props.onChange({ target: { value: "tarifa_publicada" } });
  expect(replace).toHaveBeenCalledWith("/admin/operaciones?mes=2027-04&tipo=tarifa_publicada&ver=zona", { scroll: false });
});

test("Todos shows both subtotals but never pools the two capacities", async () => {
  vi.mocked(listOperationRows).mockResolvedValue([
    operationRow({ guaranteed: 10, sold: 4, held: 2, available: 4 }),
    operationRow({ type: "tarifa_publicada", guaranteed: 9, sold: 2, held: 1, available: 6 }),
  ]);
  vi.mocked(bookingStats).mockImplementation(async ({ type }) => type === "tarifa_publicada"
    ? { ...blockStats, activeBookings: 3, documentsToReview: 2 } : blockStats);
  const html = await render();
  expect(html).toContain('value="todos" selected="">Todos</option><option value="bloqueo">Bloqueos</option><option value="tarifa_publicada">Tarifa publicada</option>');
  for (const [label, total, blocks, fares] of [
    ["Sillas vendidas", 6, 4, 2], ["Sillas separadas", 3, 2, 1],
    ["Reservas activas", 7, 4, 3], ["Pasajeros con documentos por revisar", 5, 3, 2],
  ]) {
    expect(html).toMatch(new RegExp(`${label}.*?>${total}</strong><small[^>]*>Bloqueos ${blocks} · Tarifa publicada ${fares}<`));
  }
  expect(html).not.toMatch(/referencial/i);
  expect(html).toContain(`Tarifa publicada: ${pct(2 / 9)}`);
  expect(html).toContain("Tarifa publicada: 6");
  expect(html).toMatch(/Avance de ventas.*?Bloqueos.*?40%.*?4 de 10 sillas vigentes/);
  expect(html).toMatch(/Sillas disponibles.*?Bloqueos.*?>4<\/strong>/);
  expect(html.match(/Solo bloqueos/g)).toHaveLength(3);
});

test("R13 R14 the selected month scopes the booking query, seats and default airline table", async () => {
  vi.mocked(listOperationRows).mockResolvedValue([...rows, operationRow({ date: "2027-04-18", held: 2, available: 13 })]);
  const html = await render({ mes: "2027-04", ver: "desconocida" });
  expect(bookingStats).toHaveBeenCalledWith({ month: "2027-04" });
  expect(html).toMatch(/Sillas vendidas<.*?>7<\/strong>/);
  expect(html).toMatch(/Sillas separadas<.*?>2<\/strong>/);
  expect(html).toMatch(/aria-current="page"[^>]*>Aerolínea/);
  expect(html).toMatch(/>Turkish<.*?>32<.*?>7<.*?>2<.*?>23</);
});

test.each([["asesor", "Asesor A"], ["agencia", "Agencia B"], ["categoria", "Sin categoría"], ["zona", "Europa"]])(
  "R13 ver=%s selects the matching groups", async (ver, name) => {
    expect(await render({ ver })).toContain(">" + name + "<");
  },
);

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

test("an unknown departure type falls back to Todos while retaining month and dimension", async () => {
  const params = { mes: "2027-04", ver: "agencia" };
  const html = await render({ ...params, tipo: "desconocida" });
  expect(html).toBe(await render({ ...params, tipo: "todos" }));
  expect(html).toContain(">Agencia B<");
  expect(html).toContain("?ver=zona&amp;mes=2027-04&amp;tipo=todos");
  expect(html).toContain('value="2027-04" selected=""');
});

test("published fares use their own inventory and omit block priorities", async () => {
  vi.mocked(listOperationRows).mockResolvedValue([
    ...rows,
    operationRow({ date: "2027-04-12", type: "tarifa_publicada", guaranteed: 9, sold: 3, held: 2, available: 4 }),
    operationRow({ date: "2027-03-12", type: "tarifa_publicada", guaranteed: 9, sold: 7, available: 2 }),
  ]);
  const html = await render({ tipo: "tarifa_publicada", mes: "2027-04", ver: "agencia" });
  expect(html).toContain("3 de 9 sillas vigentes");
  expect(html).toContain('value="tarifa_publicada" selected=""');
  expect(html).toContain("?ver=asesor&amp;mes=2027-04&amp;tipo=tarifa_publicada");
  expect(html.match(/No aplica a tarifa publicada/g)).toHaveLength(3);
  expect(html).not.toContain("Ver todas las alertas");
  expect(html).not.toMatch(/referencial/i);
  expect(html).toMatch(/Avance de ventas.*?<small[^>]*>Tarifa publicada · 3 de 9 sillas vigentes/);
  expect(html).toMatch(/Sillas disponibles.*?>4<\/strong><small[^>]*>Tarifa publicada · Salidas activas/);
  expect(html).toMatch(/Sillas vendidas.*?>3<\/strong><small[^>]*>Tarifa publicada/);
  expect(html).toMatch(/Sillas disponibles.*>4<\/strong>/);
  expect(html).toMatch(/Sillas vendidas<.*?>3<\/strong>/);
  expect(html).toMatch(/Sillas separadas<.*?>2<\/strong>/);
  expect(html).toContain("Abril de 2027: Tarifa publicada, 3 sillas vendidas y 4 disponibles.");
  expect(html).toMatch(/Distribución de salidas<\/h2><p[^>]*>Tarifa publicada</);
  expect(html).toContain("2 salidas: Disponibles 1, Vendidos 0, Cerrados y anulados 0, Sin cupo 1.");
  expect(dataRows(html)).toBe(0);
});

test.each([["todos", 6, 4], ["bloqueo", 4, 3], ["tarifa_publicada", 2, 1]])(
  "combines active bookings and documents for tipo=%s and the selected month", async (tipo, active, documents) => {
    vi.mocked(bookingStats).mockImplementation(async ({ type }) => type === "tarifa_publicada" ? {
      activeBookings: 2, documentsToReview: 1, heldSeats: 1, advisors: [], agencies: [],
    } : blockStats);
    const html = await render({ tipo, mes: "2027-04" });
    expect(html).toMatch(new RegExp(`Reservas activas<.*?>${active}</strong>`));
    expect(html).toMatch(new RegExp(`Pasajeros con documentos por revisar<.*?>${documents}</strong>`));
    expect(vi.mocked(bookingStats).mock.calls).toEqual([
      ...(tipo === "tarifa_publicada" ? [] : [[{ month: "2027-04" }]]),
      ...(tipo === "bloqueo" ? [] : [[{ month: "2027-04", type: "tarifa_publicada" }]]),
    ]);
  },
);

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
  expect(html).toMatch(/Venta de sillas por mes de salida.*Bloqueos y tarifa publicada/);
  expect(html).toContain("Marzo de 2027: Bloqueos, 15 sillas vendidas y 15 disponibles. Tarifa publicada, 0 sillas vendidas y 0 disponibles. Abril de 2027: Bloqueos, 2 sillas vendidas y 10 disponibles.");
  expect(html).toMatch(/Distribución de salidas.*Bloqueos y tarifa publicada/);
  expect(html).toContain("5 salidas: Disponibles 2, Vendidos 1, Cerrados y anulados 1, Sin cupo 1.");
  expect(html).toContain("5 salidas · Bloqueos 4 · Tarifa publicada 1");
  expect(html.match(/data-chart-placeholder/g)).toHaveLength(3);
});

test("R1 empty states for charts and priorities", async () => {
  vi.mocked(listOperationRows).mockResolvedValue([]);
  vi.mocked(listAlerts).mockResolvedValue([]);
  const html = await render();
  expect(html).toContain("Sin bloqueos activos ni salidas de tarifa publicada en este período.");
  expect(html).toContain("Sin salidas en este período.");
  expect(html).toContain("Sin plazos para mostrar en esta vista.");
  expect(html).not.toContain("data-chart-placeholder");
  expect(html).toContain("0 de 0 sillas vigentes");
});

test("Bloqueos scopes both chart summaries and keeps closed departures in distribution", async () => {
  const html = await render({ tipo: "bloqueo", mes: "2027-04" });
  expect(html).toContain("Abril de 2027: Bloqueos, 2 sillas vendidas y 10 disponibles.");
  expect(html).toContain("2 salidas: Disponibles 1, Vendidos 0, Cerrados y anulados 1, Sin cupo 0.");
  expect(html).toMatch(/Distribución de salidas<\/h2><p[^>]*>Bloqueos</);
});
