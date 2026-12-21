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
    expect(html).toContain("?ver=" + view + "&amp;mes=2027-04&amp;tipo=bloqueo");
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

test("Todos ranks shared agencies once, summarises Otros and keeps the complete table with booking totals", () => {
  const bloqueo = Array.from({ length: 12 }, (_, i) => ({
    key: String(i), label: "Agencia " + i, sold: 12 - i, held: 1, bookings: 2,
  }));
  const tarifa_publicada = [{ key: "11", label: "Agencia 11", sold: 13, held: 2, bookings: 5 }];
  const groups = dashboardGroups({ bloqueo, tarifa_publicada }, "todos");
  const html = renderToStaticMarkup(<DimensionPanel dimension="agencia" month="2027-04" type="todos" groups={groups} />);
  const bars = html.match(/<output>(.*?)<\/output>/)?.[1].split(",");
  expect(bars).toHaveLength(11);
  expect(bars?.[0]).toBe("Agencia 11=14");
  expect(bars?.at(-1)).toBe("Otros=5");
  expect(html).toContain("Otros: Bloqueos, vendidas 5, separadas 2. Tarifa publicada, vendidas 0, separadas 0.");
  expect(html.match(/scope="row"/g)).toHaveLength(12);
  expect(html).toMatch(/scope="colgroup"[^>]*>Bloqueos<.*?>Tarifa publicada<.*?>Total</);
  expect(html.match(/>Reservas activas</g)).toHaveLength(3);
  expect(html).not.toContain("referencial");
  expect(html).toContain("?ver=asesor&amp;mes=2027-04&amp;tipo=todos");
  const firstRow = html.split("<tbody>")[1].split("</tr>")[0];
  expect(firstRow.replace(/<[^>]*>/g, " ").trim().split(/\s+/)).toEqual([
    "Agencia", "11", "1", "1", "2", "13", "2", "5", "14", "3", "7",
  ]);
});

test.each(["aerolinea", "categoria", "zona"] as const)("keeps capacity and progress separate for %s", (dimension) => {
  const rows = [operationRow({ held: 3, available: 12 }), operationRow({ type: "tarifa_publicada", guaranteed: 9, sold: 2, held: 1, available: 6 })];
  const byType = { bloqueo: seatsBy(rows, dimension), tarifa_publicada: seatsBy(rows, dimension, "tarifa_publicada") };
  const render = (type: "todos" | "tarifa_publicada") => renderToStaticMarkup(
    <DimensionPanel dimension={dimension} month="" type={type} groups={dashboardGroups(byType, type)} />,
  );
  const html = render("todos");
  expect(html).toContain("Tarifa publicada · cupo referencial");
  expect(html.match(/>Vigente</g)).toHaveLength(2);
  expect(html.match(/>Disponibles</g)).toHaveLength(2);
  expect(html.match(/>% avance</g)).toHaveLength(2);
  expect([...html.matchAll(/<td[^>]*>(.*?)<\/td>/g)].map((match) => match[1])).toEqual([
    "20", "5", "3", "12", pct(5 / 20), "9", "2", "1", "6", pct(2 / 9), "7", "4",
  ]);
  const fare = render("tarifa_publicada");
  expect(fare).toContain("Tarifa publicada · cupo referencial");
  expect(fare).toContain("vendidas 2, separadas 1, disponibles 6 (referencial)");
  expect(fare).toContain("?ver=agencia&amp;tipo=tarifa_publicada");
  expect(fare).not.toContain("Bloqueos");
});
