import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { verifySession } from "../../../../lib/auth/dal";
import { listOperationRows } from "../../../../lib/operations/rows";
import { operationRow, pct, ROLES } from "../_dashboard/fixtures";
import SalesPage from "./page";

vi.mock("../../../../lib/auth/dal", () => ({ verifySession: vi.fn() }));
vi.mock("../../../../lib/operations/rows", () => ({ listOperationRows: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }), usePathname: () => "/admin/operaciones/ventas", redirect: vi.fn(),
}));

const rows = [
  operationRow({ departureId: "late", programName: "Japón", mtpe: "MTPE-20001", date: "2027-04-05", guaranteed: 12, sold: 0, available: 12 }),
  operationRow({ departureId: "full", programName: "Egipto", mtpe: "MTPE-20002", date: "2027-03-20", opState: "reduccion", guaranteed: 10, sold: 10, available: 0 }),
  operationRow({ departureId: "half", programName: "Turquía", mtpe: "MTPE-20003", date: "2027-03-10", guaranteed: 20, sold: 5, available: 15 }),
  operationRow({ departureId: "empty", programName: "Perú", mtpe: "MTPE-20004", date: "2027-03-12", guaranteed: 0, sold: 0, available: 0 }),
  operationRow({ departureId: "fare", programName: "Cancún", date: "2027-03-11", type: "tarifa_publicada" }),
  operationRow({ departureId: "closed", programName: "Cerrada", date: "2027-03-15", opState: "cerrada" }),
  operationRow({ departureId: "void", programName: "Anulada", date: "2027-03-16", opState: "anulada" }),
];

const render = async (params: Record<string, string> = {}) =>
  renderToStaticMarkup(await SalesPage({ searchParams: Promise.resolve(params) }));
const tableRows = (html: string) => [...html.matchAll(/<tr class="mt-excel-data-row[^"]*">(.*?)<\/tr>/g)].map(([, row]) => row);
const asRole = (role: (typeof ROLES)[number]) =>
  vi.mocked(verifySession).mockResolvedValue({ userId: "user-1", role } as Awaited<ReturnType<typeof verifySession>>);

beforeEach(() => {
  asRole("producto");
  vi.mocked(listOperationRows).mockResolvedValue(rows);
});
afterEach(() => vi.resetAllMocks());

test.each(ROLES)("R1 %s sees the 4 KPIs and «Avance por salida» of active blocks, by date", async (role) => {
  asRole(role);
  const html = await render();
  expect(html).toMatch(/Venta de sillas de bloqueos.*Avance de cada salida sobre su cupo vigente\./);
  expect(html).toMatch(new RegExp(`Avance de ventas.*${pct(15 / 42)}.*Vendidas sobre vigentes`));
  expect(html).toMatch(/Sillas vigentes.*>42<\/strong>.*Cupo actualizado/);
  expect(html).toMatch(/Sillas vendidas.*>15<\/strong>.*PAX activos/);
  expect(html).toMatch(/Sillas disponibles.*>27<\/strong>.*Saldo de bloqueos activos/);
  const table = tableRows(html);
  expect(table.map((row) => row.match(/MTPE-(\d+)/)?.[1])).toEqual(["20003", "20004", "20002", "20001"]);
  expect(html).not.toContain("MTPE MTPE");
  expect(html).toMatch(/role="region"[^>]*aria-label="Avance de venta de sillas"[^>]*tabindex="0"|tabindex="0"[^>]*aria-label="Avance de venta de sillas"/i);
});

test("R1 «Estado de venta» comes from saleState and the progress bar shows the advance", async () => {
  const [half, empty, full, late] = tableRows(await render());
  expect(half).toContain(`<strong>${pct(0.25)}</strong>`);
  expect(half).toContain("width:25%");
  expect(half).toContain("En venta");
  expect(full).toContain(`<strong>${pct(1)}</strong>`);
  expect(full).toMatch(/data-tone="done"[^>]*>Venta completa/);
  expect(late).toContain("Sin ventas");
  expect(empty).toContain("<strong>—</strong>");
  expect(empty).toContain("Sin cupo");
});

test("R2 the programme link opens the passenger list only for roles with bookings.view", async () => {
  expect(tableRows(await render())[0]).toContain('href="/admin/operaciones/salidas/half/pasajeros"');
  asRole("marketing");
  const html = await render();
  expect(tableRows(html)[0]).toContain('href="/admin/operaciones/salidas/half/datos"');
  expect(html).not.toContain("/pasajeros");
});

test("R1 the month filter scopes KPIs and table", async () => {
  const html = await render({ mes: "2027-04" });
  expect(html).toMatch(/<option value="2027-04" selected="">Abril de 2027<\/option>/);
  expect(html).toMatch(/Sillas vigentes.*>12<\/strong>/);
  expect(tableRows(html)).toHaveLength(1);
});

test("R1 without active blocks the panel shows the empty state", async () => {
  vi.mocked(listOperationRows).mockResolvedValue([rows[4]]);
  const html = await render();
  expect(html).toContain("Sin bloqueos activos en este período.");
  expect(tableRows(html)).toHaveLength(0);
});
