import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import { dashboardGroups, seatsBy } from "../../../../lib/operations/stats";
import { DimensionPanel } from "./dimension-panel";
import { operationRow, pct } from "./fixtures";

// Inspect the data passed to the browser-only chart independently of the full table.
vi.mock("next/dynamic", () => ({ default: () => ({ data }: { data: { label: string; sold: number }[] }) =>
  <output>{data.map((group) => group.label + "=" + group.sold).join(",")}</output>,
}));

test("R13 the five view links preserve the month and mark only the selected view", () => {
  const html = renderToStaticMarkup(<DimensionPanel dimension="zona" month="2027-04" type="bloqueo" groups={{ chart: [], table: [] }} />);
  for (const view of ["aerolinea", "categoria", "asesor", "zona", "agencia"]) {
    expect(html).toContain("?ver=" + view + "&amp;mes=2027-04");
  }
  expect(html.match(/aria-current/g)).toHaveLength(1);
  expect(html).toMatch(/aria-current="page"[^>]*>Zona/);
  expect(html).toContain("Sin datos para este mes");
  expect(html).not.toMatch(/<table|<output/);
});

test("R13 seat groups show quota, sales, holds, availability and progress", () => {
  const rows = [operationRow({ held: 3, available: 12 })];
  const groups = dashboardGroups({ bloqueo: seatsBy(rows, "aerolinea"), tarifa_publicada: [] }, "bloqueo");
  const html = renderToStaticMarkup(<DimensionPanel dimension="aerolinea" month="" type="bloqueo" groups={groups} />);
  expect(html).toMatch(/Vigente.*Vendidas.*Separadas.*Disponibles.*% avance/);
  expect(html).toMatch(/>Turkish<.*?>20<.*?>5<.*?>3<.*?>12</);
  expect(html).toContain(pct(0.25));
  expect(html).not.toContain("mes=");
});

test("R13 only the chart aggregates agencies after the first ten", () => {
  const bloqueo = Array.from({ length: 12 }, (_, i) => ({
    key: String(i), label: "Agencia " + i, sold: 12 - i, held: 1, bookings: 2,
  }));
  const groups = dashboardGroups({ bloqueo, tarifa_publicada: [] }, "bloqueo");
  const html = renderToStaticMarkup(<DimensionPanel dimension="agencia" month="" type="bloqueo" groups={groups} />);
  expect(html).toContain("Agencia 9=3,Otros=3</output>");
  expect(html).toMatch(/Sillas vendidas.*Separadas.*Reservas activas/);
  expect(html).not.toContain("Disponibles");
  expect(html.match(/scope="row"/g)).toHaveLength(12);
  expect(html).toMatch(/>Agencia 11<.*?>1<.*?>1<.*?>2</);
});

test("projects published fare groups in the fare-only view", () => {
  const tarifa_publicada = [{ key: "fare", label: "Agencia Tarifa", sold: 1, held: 2, bookings: 1 }];
  const groups = dashboardGroups({ bloqueo: [], tarifa_publicada }, "tarifa_publicada");
  const html = renderToStaticMarkup(<DimensionPanel dimension="agencia" month="" type="tarifa_publicada" groups={groups} />);
  expect(html).toContain("Agencia Tarifa=1</output>");
  expect(html).toMatch(/>Agencia Tarifa<.*?>1<.*?>2<.*?>1</);
});
