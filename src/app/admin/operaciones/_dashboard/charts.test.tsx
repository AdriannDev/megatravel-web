import { Bar, Pie } from "recharts";
import { afterEach, expect, test, vi } from "vitest";
import { byName, findAll, mountHooks, textOf } from "../../../../components/programs/detail/hook-harness";
import { MonthlySeatsChart, StockChart } from "./charts";

vi.mock("react", { spy: true });
afterEach(() => vi.resetAllMocks());

const click = (harness: { act: (run: () => void) => unknown; tree: unknown }, name: RegExp) =>
  harness.act(() => (byName(harness.tree, name, "button").props.onClick as () => void)());
const bars = (tree: unknown) => findAll(tree, (element) => element.type === Bar).map((bar) => bar.props.dataKey);

const data = [{ month: "2027-03", bloqueo: { sold: 15, available: 15 }, tarifa_publicada: { sold: 3, available: 6 } }];

test.each(["todos", "bloqueo", "tarifa_publicada"] as const)("monthly series and tooltip names match %s", (type) => {
  const { tree } = mountHooks(MonthlySeatsChart, { data, type });
  const expected = [
    ...(type === "tarifa_publicada" ? [] : ["bloqueo.sold", "bloqueo.available"]),
    ...(type === "bloqueo" ? [] : ["tarifa_publicada.sold", "tarifa_publicada.available"]),
  ];
  expect(bars(tree)).toEqual(expected);
  const names = findAll(tree, (element) => element.type === Bar).map((bar) => bar.props.name);
  expect(names).toEqual([
    ...(type === "tarifa_publicada" ? [] : ["Bloqueos · Vendidas", "Bloqueos · Disponibles"]),
    ...(type === "bloqueo" ? [] : ["Tarifa publicada · Vendidas", "Tarifa publicada · Disponibles (referencial)"]),
  ]);
  expect(findAll(tree, (element) => element.type === "button").map((button) => button.props["aria-label"])).toEqual(names);
});

test("UX4 the legend toggles series independently but never hides the last one", () => {
  const harness = mountHooks(MonthlySeatsChart, { data, type: "todos" });
  click(harness, /^Bloqueos · Vendidas/);
  expect(bars(harness.tree)).toEqual(["bloqueo.available", "tarifa_publicada.sold", "tarifa_publicada.available"]);
  expect(byName(harness.tree, /^Bloqueos · Vendidas/, "button").props["aria-pressed"]).toBe(false);
  click(harness, /^Bloqueos · Disponibles/);
  click(harness, /^Tarifa publicada · Vendidas/);
  click(harness, /^Tarifa publicada · Disponibles/);
  expect(bars(harness.tree)).toEqual(["tarifa_publicada.available"]);
  click(harness, /^Bloqueos · Vendidas/);
  expect(bars(harness.tree)).toEqual(["bloqueo.sold", "tarifa_publicada.available"]);
});

test("UX4 selecting a donut segment shows its value at the centre and dims the rest", () => {
  const harness = mountHooks(StockChart, { type: "todos", counts: { available: 2, sold: 1, closed: 0, noQuota: 1 } });
  expect(textOf(harness.tree)).toMatch(/4\s*Salidas totales/);
  expect(findAll(harness.tree, (element) => element.type === "button").map(textOf)).toEqual(["Disponibles 2", "Vendidos 1", "Sin cupo 1"]);

  click(harness, /^Vendidos/);
  expect(textOf(harness.tree)).toMatch(/1\s*Vendidos/);
  const data = findAll(harness.tree, (element) => element.type === Pie)[0].props.data as { label: string; fill: string }[];
  expect(data.map(({ fill }) => fill)).toEqual(["var(--color-mt-blue-selected)", "var(--color-mt-orange-ink)", "var(--color-mt-blue-selected)"]);
  expect(byName(harness.tree, /^Vendidos/, "button").props["aria-pressed"]).toBe(true);

  const pie = findAll(harness.tree, (element) => element.type === Pie)[0];
  harness.act(() => (pie.props.onClick as (entry: { name: string }) => void)({ name: "Vendidos" }));
  expect(textOf(harness.tree)).toMatch(/4\s*Salidas totales/);
});
