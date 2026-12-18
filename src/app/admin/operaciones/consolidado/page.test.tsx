import { renderToReadableStream } from "react-dom/server";
import { PgDialect } from "drizzle-orm/pg-core";
import type { SQL } from "drizzle-orm";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { getDb } from "../../../../db/client";
import { verifySession } from "../../../../lib/auth/dal";
import { todayIn } from "../../../../lib/content/time";
import { listOperationRows } from "../../../../lib/operations/rows";
import { operationRow } from "./_consolidado/test-row";
import ConsolidadoPage from "./page";

vi.mock("../../../../lib/auth/dal", () => ({ verifySession: vi.fn() }));
vi.mock("../../../../db/client", () => ({ getDb: vi.fn() }));
vi.mock("../../../../lib/operations/rows", () => ({ listOperationRows: vi.fn() }));
vi.mock("../../../../lib/content/time", () => ({ todayIn: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), replace: vi.fn() }) }));
vi.mock("./actions", () => ({ saveOperationAction: vi.fn(), operationDeadlinesAction: vi.fn() }));

const rows = [
  operationRow(),
  operationRow({ departureId: "dep-2", programName: "Japón Imperial", date: "2027-03-01", status: "cerrada", opState: "cerrada", alertLevel: null }),
];

beforeEach(() => {
  vi.mocked(listOperationRows).mockResolvedValue(rows);
  vi.mocked(todayIn).mockReturnValue("2026-12-13");
  vi.mocked(getDb).mockReturnValue({
    select: () => ({ from: () => ({ where: async (filter: SQL) =>
      new PgDialect().sqlToQuery(filter).params[0] === "with-columns"
        ? [{ consolidatedColumns: ["duration", "initial", "public", "unknown"] }]
        : [{ consolidatedColumns: [] }],
    }) }),
  } as unknown as ReturnType<typeof getDb>);
});
afterEach(() => {
  vi.resetAllMocks();
});

async function render(params: Record<string, string> = {}) {
  const page = await ConsolidadoPage({ searchParams: Promise.resolve(params) });
  return new Response(await renderToReadableStream(page)).text();
}

test.each([
  ["producto", true, true], ["administrador", true, true], ["reservas", false, true], ["ventas", false, true], ["marketing", false, false],
] as const)("R2 %s sees the consolidated grid with its own controls", async (role, canEdit, seesPassengers) => {
  vi.mocked(verifySession).mockResolvedValue({ userId: "user", role });
  const html = await render();
  for (const text of [
    "Consolidado de salidas", "Consulta el catálogo y completa los datos operativos por salida.", "Exportar CSV", "Bloqueos disponibles",
    "Bloqueos por zona", "Bloqueo por aerolínea", "Más filtros", "Columnas", "Limpiar filtros", "Europa Clásica", "Japón Imperial",
    "Febrero de 2027", "Marzo de 2027", "2 salidas", "Garantizadas", "Sillas de las salidas en operación · Incluye cupos referenciales",
  ]) expect(html).toContain(text);
  expect(html.includes('aria-label="Editar datos operativos de Europa Clásica, 10 feb. 2027"')).toBe(canEdit);
  expect(html.includes('aria-label="Lista de pasajeros de Europa Clásica, 10 feb. 2027"')).toBe(seesPassengers);
  expect(html.includes("/admin/operaciones/salidas/dep-1/pasajeros")).toBe(seesPassengers);
  expect(html.includes(">Acciones<")).toBe(canEdit || seesPassengers);
  expect(html).toContain('href="/admin/operaciones/salidas/dep-1/datos"');
  expect(html).not.toMatch(/pasaporte|nacimiento/i);
  expect(listOperationRows).toHaveBeenCalledExactlyOnceWith({});
});

test("the airline summary fits the logo in a 16px line and keeps the regular logo in the departures grid", async () => {
  vi.mocked(verifySession).mockResolvedValue({ userId: "user", role: "producto" });
  vi.mocked(listOperationRows).mockResolvedValue([
    operationRow({ airline: { iata: "IB", name: "Iberia", logoUrl: "https://media.example.org/ib.png" } }),
  ]);
  const html = await render();
  const logos = html.match(/<img [^>]*ib\.png[^>]*>/g);
  expect(logos).toHaveLength(2);
  expect(logos?.[0]).toContain('height="16"');
  expect(logos?.[1]).toContain('height="20"');
});

test("D8 «Desde/Hasta» in the URL read past departures; malformed dates are ignored", async () => {
  vi.mocked(verifySession).mockResolvedValue({ userId: "user", role: "producto" });
  await render({ desde: "2026-01-01", hasta: "2026-06-30" });
  expect(listOperationRows).toHaveBeenLastCalledWith({ from: "2026-01-01", to: "2026-06-30" });
  await render({ desde: "ayer", hasta: "2026-13-45x" });
  expect(listOperationRows).toHaveBeenLastCalledWith({});
});

test("a failed read shows an alert with «Reintentar»", async () => {
  vi.mocked(verifySession).mockResolvedValue({ userId: "user", role: "producto" });
  vi.mocked(listOperationRows).mockRejectedValue(new Error("db"));
  const html = await render();
  expect(html).toContain("No se pudo cargar esta sección.");
  expect(html).toContain("Reintentar");
});

test("R7 renders only the current user's valid saved optional columns", async () => {
  vi.mocked(verifySession).mockResolvedValueOnce({ userId: "with-columns", role: "ventas" })
    .mockResolvedValueOnce({ userId: "another-user", role: "ventas" });
  const html = await render();
  expect(html.match(/<th\b[^]*?<\/th>/g)?.some((heading) => heading.includes("Duración"))).toBe(true);
  expect(html).not.toMatch(/Cupo inicial|Vista web/);
  expect((await render()).match(/<th\b[^]*?<\/th>/g)?.some((heading) => heading.includes("Duración"))).toBe(false);
});
