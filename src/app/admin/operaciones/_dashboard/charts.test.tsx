import { Bar, Pie } from "recharts";
import { afterEach, expect, test, vi } from "vitest";
import { byName, findAll, mountHooks, textOf } from "../../../../components/programs/detail/hook-harness";
import { MonthlySeatsChart, StockChart } from "./charts";

vi.mock("react", { spy: true });
afterEach(() => vi.resetAllMocks());

const click = (harness: { act: (run: () => void) => unknown; tree: unknown }, name: RegExp) =>
  harness.act(() => (byName(harness.tree, name, "button").props.onClick as () => void)());
const bars = (tree: unknown) => findAll(tree, (element) => element.type === Bar).map((bar) => bar.props.dataKey);

test("UX4 the legend toggles each series but never hides the last one", () => {
  const harness = mountHooks(MonthlySeatsChart, { data: [{ month: "2027-03", sold: 15, available: 15 }] });
  expect(bars(harness.tree)).toEqual(["sold", "available"]);
  const sold = findAll(harness.tree, (element) => element.type === Bar)[0];
  expect(sold.props.fill).toBe("#0049FC");
  expect(findAll(harness.tree, (element) => element.type === Bar)[1].props.fill).toBe("#FF7420");

  click(harness, /^Sillas vendidas/);
  expect(bars(harness.tree)).toEqual(["available"]);
  expect(byName(harness.tree, /^Sillas vendidas/, "button").props["aria-pressed"]).toBe(false);
  click(harness, /^Sillas disponibles/);
  expect(bars(harness.tree)).toEqual(["available"]);
  click(harness, /^Sillas vendidas/);
  expect(bars(harness.tree)).toEqual(["sold", "available"]);
});

test("UX4 selecting a donut segment shows its value at the centre and dims the rest", () => {
  const harness = mountHooks(StockChart, { counts: { available: 2, sold: 1, closed: 0, noQuota: 1 } });
  expect(textOf(harness.tree)).toMatch(/4\s*Salidas totales/);
  expect(findAll(harness.tree, (element) => element.type === "button").map(textOf)).toEqual(["Disponibles 2", "Vendidos 1", "Sin cupo 1"]);

  click(harness, /^Vendidos/);
  expect(textOf(harness.tree)).toMatch(/1\s*Vendidos/);
  const data = findAll(harness.tree, (element) => element.type === Pie)[0].props.data as { label: string; fill: string }[];
  expect(data.map(({ fill }) => fill)).toEqual(["#dce6f5", "#FF7420", "#dce6f5"]);
  expect(byName(harness.tree, /^Vendidos/, "button").props["aria-pressed"]).toBe(true);

  const pie = findAll(harness.tree, (element) => element.type === Pie)[0];
  harness.act(() => (pie.props.onClick as (entry: { name: string }) => void)({ name: "Vendidos" }));
  expect(textOf(harness.tree)).toMatch(/4\s*Salidas totales/);
});
