import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import type { BoardRow } from "../../../lib/content/board";
import { parseCsv } from "../../../lib/imports/csv";
import { CsvDialog } from "./csv-dialog";
import { departuresCsv, editableCsv } from "./exportar";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const row = {
  id: "9dc503a2-0000-4000-8000-000000000001", version: 4, date: "2028-03-17", retirementLeadDays: 7,
  priceCondition: "=Tarifa; doble", priceDouble: 425.5, pricePrevious: null, quotaVisible: false,
  quota: 8, initialQuota: 11, program: { mtpeCode: 20301, days: 4, title: "Ruta sur" },
} as BoardRow;

test("R2: the editable view round-trips the identity and terms, never the current or initial quota", () => {
  const csv = editableCsv([row]);
  expect(csv).toContain("425,50");
  expect(parseCsv("departures", new TextEncoder().encode(csv))).toEqual({
    dataset: "departures", rows: [{ line: 2, cells: {
      salida_id: row.id, version: "4", mtpe: "20301", fecha_salida: row.date, precio_doble: "425,50",
      precio_anterior: "", cupo_inicial: "", mostrar_cupo: "No", dias_antes_retiro: "7", condicion_precio: row.priceCondition,
    } }],
  });
});

test("R2: only the editable download is bounded by the import size", () => {
  const rows = Array<BoardRow>(501).fill({ ...row, state: "publicado", retirementDate: "2028-03-10" });
  expect(() => editableCsv(rows)).toThrow(/Acota la vista/);
  expect(departuresCsv(rows).split("\r\n")).toHaveLength(502);
});

test("R5: the report remains directly available without departure write permission", () => {
  const render = (canWrite: boolean) => renderToStaticMarkup(
    <CsvDialog rows={[row]} view="publicadas" filterLabel="Publicadas" canWrite={canWrite} />,
  );
  expect(render(false)).toContain("Exportar reporte");
  expect(render(false)).not.toMatch(/Importar|para editar|plantilla/);
  expect(render(true)).toContain("Importar / Exportar CSV");
});
