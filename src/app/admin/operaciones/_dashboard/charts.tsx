"use client";

import { useId, useState } from "react";
import { Bar, BarChart, CartesianGrid, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { dashboardInventory, DashboardType, distribution } from "../../../../lib/operations/stats";
import { typeNames } from "./chart-panels";
import { formatMonth } from "./format";

// Charts of the prototype (operaciones-next/components/charts.tsx), loaded in the client only (UX4, ADR-009).
type MonthlySeats = ReturnType<typeof dashboardInventory>["monthly"];
type Distribution = ReturnType<typeof distribution>;
const tick = { fill: "var(--color-mt-secondary)", fontSize: 12 };
// The legend keeps the prototype pill but the button reaches the 44 px target (UX7).
const legend = "flex min-h-14 flex-wrap items-start justify-center gap-x-1.5 px-[13px] pb-1.5";
const legendButton = "group inline-flex min-h-11 cursor-pointer items-center text-xs text-mt-muted";
const legendPill = "inline-flex items-center gap-[5px] rounded-[5px] px-[5px] py-[3px] group-hover:bg-mt-canvas group-aria-pressed:bg-mt-blue-soft group-aria-pressed:text-mt-blue";
const swatch = "size-2 rounded-[2px]";

export function useSeatSeries(type: DashboardType, measures: readonly ("sold" | "held" | "available")[]) {
  const id = useId();
  const types = type === "todos" ? ["bloqueo", "tarifa_publicada"] as const : [type];
  const [hidden, setHidden] = useState<string[]>([]);
  const rows = types.map((kind) => {
    const fare = kind === "tarifa_publicada";
    const lines = measures.map((measure) => {
      const key = `${kind}.${measure}`;
      const available = measure === "available";
      const label = available ? `Disponibles${fare ? " (referencial)" : ""}` : measure === "sold" ? "Vendidas" : "Separadas";
      const color = fare || (type === "bloqueo" && available) ? "var(--color-mt-orange-ink)"
        : type === "bloqueo" && measure === "held" ? "var(--color-mt-muted)" : "var(--color-mt-blue)";
      const pattern = `${id}-${kind}-${measure}`;
      const fill = measure === "sold" && !fare ? color : `url(#${pattern})`;
      return { key, label, name: `${typeNames[kind]} · ${label}`, color, pattern, fill, measure };
    });
    return { kind, lines };
  });
  const visible = rows.flatMap(({ lines }) => lines).filter(({ key }) => !hidden.includes(key));
  const controls = (
    <div className="grid min-h-14 justify-center gap-x-2 px-3 pb-1.5 text-xs text-mt-secondary"
      style={{ gridTemplateColumns: `auto repeat(${measures.length}, auto)` }} role="group" aria-label="Series del gráfico">
      {rows.map(({ kind, lines }) => (
        <div className="contents" key={kind}>
          <span className="self-center font-bold">{typeNames[kind]}</span>
          {lines.map(({ key, name, label, pattern, color, fill, measure }) => (
            <button key={key} type="button" className={`${legendButton} aria-[pressed=false]:line-through`} aria-label={name} aria-pressed={!hidden.includes(key)}
              onClick={() => setHidden(hidden.includes(key) ? hidden.filter((item) => item !== key)
                : visible.length > 1 ? [...hidden, key] : hidden)}>
              <span className={legendPill}>
                <svg width="14" height="14" aria-hidden="true">
                  <defs>
                    <pattern id={pattern} width="6" height="6" patternUnits="userSpaceOnUse"
                      patternTransform={kind === "tarifa_publicada" ? "rotate(90)" : undefined}>
                      <rect width="6" height="6" fill={color} />
                      {measure === "held" ? <rect x="2" y="1" width="2" height="4" rx="1" fill="white" /> :
                        <path d={measure === "sold" ? "M0 3h6" : "M-1 1l2-2M0 6l6-6M5 7l2-2"} stroke="white" strokeWidth="1.5" />}
                    </pattern>
                  </defs>
                  <rect width="14" height="14" rx="2" fill={fill} />
                </svg>
                {label}
              </span>
            </button>
          ))}
        </div>
      ))}
    </div>
  );
  return { visible, controls };
}

export function MonthlySeatsChart({ data, type }: { data: MonthlySeats; type: DashboardType }) {
  const { visible, controls } = useSeatSeries(type, ["sold", "available"]);
  const points = data.map((seats) => ({ ...seats, label: formatMonth(seats.month, true), fullMonth: formatMonth(seats.month) }));
  return (
    <>
      <div className="h-[220px] w-full min-w-0 px-3 pt-0.5 pb-[5px]" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 470, height: 216 }}>
          <BarChart data={points} margin={{ top: 9, right: 6, left: -16, bottom: 2 }} accessibilityLayer={false}>
            <CartesianGrid vertical={false} stroke="var(--color-mt-border)" strokeDasharray="3 4" />
            <XAxis dataKey="label" axisLine={false} tickLine={false} tick={tick} />
            <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={tick} />
            <Tooltip itemStyle={{ color: "var(--color-mt-ink)" }} cursor={{ fill: "var(--color-mt-blue-soft)" }} labelFormatter={(label, entries) => entries[0]?.payload?.fullMonth ?? label} />
            {visible.map((line) => (
              <Bar key={line.key} dataKey={line.key} name={line.name} fill={line.fill} radius={[4, 4, 0, 0]} maxBarSize={38} isAnimationActive={false} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
      {controls}
    </>
  );
}

export function StockChart({ counts, type }: { counts: Distribution; type: DashboardType }) {
  const [selected, setSelected] = useState("");
  const pieces = [
    { label: "Disponibles", value: counts.available, fill: "var(--color-mt-blue)" },
    { label: "Vendidos", value: counts.sold, fill: "var(--color-mt-orange-ink)" },
    { label: "Cerrados y anulados", value: counts.closed, fill: "var(--color-mt-muted)" },
    { label: "Sin cupo", value: counts.noQuota, fill: "var(--color-mt-alert-missing-ink)" },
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
              <Tooltip formatter={(value, name) => [value, `${typeNames[type]} · ${name}`]} />
              <Pie
                data={pieces.map((piece) => ({ ...piece, fill: !current || current.label === piece.label ? piece.fill : "var(--color-mt-blue-selected)" }))}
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
