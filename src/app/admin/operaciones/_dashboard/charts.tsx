"use client";

import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { distribution, monthlySeats } from "../../../../lib/operations/stats";
import { formatMonth } from "./format";

// Charts of the prototype (operaciones-next/components/charts.tsx), loaded in the client only (UX4, ADR-009).
type MonthlySeats = ReturnType<typeof monthlySeats>;
type Distribution = ReturnType<typeof distribution>;

const SERIES = [
  { key: "sold", label: "Sillas vendidas", color: "#0049FC" },
  { key: "available", label: "Sillas disponibles", color: "#FF7420" },
] as const;
type SeriesKey = (typeof SERIES)[number]["key"];

const tick = { fill: "#4f6077", fontSize: 12 };
// The legend keeps the prototype pill but the button reaches the 44 px target (UX7).
const legend = "flex min-h-14 flex-wrap items-start justify-center gap-x-1.5 px-[13px] pb-1.5";
const legendButton = "group inline-flex min-h-11 cursor-pointer items-center text-xs text-mt-muted";
const legendPill = "inline-flex items-center gap-[5px] rounded-[5px] px-[5px] py-[3px] group-hover:bg-mt-canvas group-aria-pressed:bg-mt-blue-soft group-aria-pressed:text-mt-blue";
const swatch = "size-2 rounded-[2px]";

export function MonthlySeatsChart({ data }: { data: MonthlySeats }) {
  const [visible, setVisible] = useState<SeriesKey[]>(["sold", "available"]);
  const points = data.map((seats) => ({ ...seats, label: formatMonth(seats.month, true), fullMonth: formatMonth(seats.month) }));
  const toggle = (key: SeriesKey) => setVisible((previous) => previous.includes(key)
    ? previous.length > 1 ? previous.filter((value) => value !== key) : previous
    : SERIES.map((line) => line.key).filter((value) => value === key || previous.includes(value)));
  return (
    <>
      <div className="h-[220px] w-full min-w-0 px-3 pt-0.5 pb-[5px]" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 470, height: 216 }}>
          <BarChart data={points} margin={{ top: 9, right: 6, left: -16, bottom: 2 }} accessibilityLayer={false}>
            <CartesianGrid vertical={false} stroke="#dde7f4" strokeDasharray="3 4" />
            <XAxis dataKey="label" axisLine={false} tickLine={false} tick={tick} />
            <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={tick} />
            <Tooltip cursor={{ fill: "#edf4ff" }} labelFormatter={(label, entries) => entries[0]?.payload?.fullMonth ?? label} />
            {SERIES.filter((line) => visible.includes(line.key)).map((line) => (
              <Bar key={line.key} dataKey={line.key} name={line.label} fill={line.color} radius={[4, 4, 0, 0]} maxBarSize={38} isAnimationActive={false} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className={legend} role="group" aria-label="Series del gráfico">
        {SERIES.map((line) => (
          <button type="button" key={line.key} className={legendButton} aria-pressed={visible.includes(line.key)} onClick={() => toggle(line.key)}>
            <span className={legendPill}><i aria-hidden="true" className={swatch} style={{ background: line.color }} />{line.label}</span>
          </button>
        ))}
      </div>
    </>
  );
}

export function StockChart({ counts }: { counts: Distribution }) {
  const [selected, setSelected] = useState("");
  const pieces = [
    { label: "Disponibles", value: counts.available, fill: "#0049FC" },
    { label: "Vendidos", value: counts.sold, fill: "#FF7420" },
    { label: "Cerrados y anulados", value: counts.closed, fill: "#667793" },
    { label: "Sin cupo", value: counts.noQuota, fill: "#FFD43B" },
  ].filter((piece) => piece.value > 0);
  const total = counts.available + counts.sold + counts.closed + counts.noQuota;
  const current = pieces.find((piece) => piece.label === selected);
  const select = (label: string) => setSelected((previous) => previous === label ? "" : label);
  return (
    <>
      <div className="relative h-[166px] w-full min-w-0 px-3 pt-0.5 pb-[5px]">
        <div className="size-full" aria-hidden="true">
          <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 300, height: 160 }}>
            <PieChart accessibilityLayer={false}>
              <Tooltip />
              <Pie
                data={pieces.map((piece) => ({ ...piece, fill: !current || current.label === piece.label ? piece.fill : "#dce6f5" }))}
                dataKey="value" nameKey="label" innerRadius="68%" outerRadius="93%" paddingAngle={3} stroke="none"
                isAnimationActive={false} rootTabIndex={-1} onClick={(entry) => select(String(entry.name))}
                className="cursor-pointer"
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center" aria-live="polite">
          <strong className="text-2xl tracking-tight text-mt-ink tabular-nums">{current?.value ?? total}</strong>
          <span className="max-w-32 text-xs text-mt-muted">{current?.label ?? "Salidas totales"}</span>
        </div>
      </div>
      <div className={legend} role="group" aria-label="Estatus del gráfico">
        {pieces.map((piece) => (
          <button type="button" key={piece.label} className={legendButton} aria-pressed={current?.label === piece.label} onClick={() => select(piece.label)}>
            <span className={legendPill}><i aria-hidden="true" className={swatch} style={{ background: piece.fill }} />{`${piece.label} ${piece.value}`}</span>
          </button>
        ))}
      </div>
    </>
  );
}
