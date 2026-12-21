"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import type { dashboardGroups, DashboardType, topWithOthers } from "../../../../lib/operations/stats";
import { segmented, segmentedItem } from "../../_ui/styles";
import { Panel } from "../_ui/panel";
import { formatPct } from "./format";

const dimensions = { aerolinea: "Aerolínea", categoria: "Categoría", asesor: "Asesor", zona: "Zona", agencia: "Agencia" };
const series = [
  { key: "sold", label: "Sillas vendidas", color: "var(--color-mt-blue)" },
  { key: "held", label: "Sillas separadas", color: "var(--color-mt-muted)" },
  { key: "available", label: "Sillas disponibles", color: "var(--color-mt-orange)" },
] as const;
const tick = { fill: "var(--color-mt-secondary)", fontSize: 12 };

const DimensionChart = dynamic(() => import("recharts").then(({ Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis }) => {
  return function StackedSeats({ data, showAvailable }: { data: ReturnType<typeof topWithOthers>; showAvailable: boolean }) {
    const lines = series.filter(({ key }) => showAvailable || key !== "available");
    const [visible, setVisible] = useState(() => lines.map(({ key }) => key));
    return (
      <>
        <div className="h-[calc(100%-3.5rem)] px-3" aria-hidden="true">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart layout="vertical" data={data} margin={{ right: 20, top: 4 }} accessibilityLayer={false}>
              <CartesianGrid horizontal={false} stroke="var(--color-mt-border)" strokeDasharray="3 4" />
              <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} tick={tick} />
              <YAxis type="category" dataKey="label" width={165} interval={0} tickLine={false} axisLine={false} tick={tick}
                tickFormatter={(label: string) => label.length > 21 ? label.slice(0, 20) + "…" : label} />
              <Tooltip cursor={{ fill: "var(--color-mt-blue-soft)" }} />
              {lines.filter(({ key }) => visible.includes(key)).map(({ key, label, color }) => (
                <Bar key={key} stackId="seats" dataKey={key} name={label} fill={color} maxBarSize={32} isAnimationActive={false} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div role="group" aria-label="Series por dimensión" className="flex min-h-14 justify-center gap-1.5 pb-1.5">
          {lines.map(({ key, label, color }) => (
            <button key={key} type="button" aria-pressed={visible.includes(key)}
              className="group inline-flex min-h-11 cursor-pointer items-center text-xs text-mt-muted"
              onClick={() => setVisible(visible.includes(key)
                ? visible.length > 1 ? visible.filter((item) => item !== key) : visible
                : [...visible, key])}>
              <span className="inline-flex items-center gap-[5px] rounded-[5px] px-[5px] py-[3px] group-hover:bg-mt-canvas group-aria-pressed:bg-mt-blue-soft group-aria-pressed:text-mt-blue">
                <i aria-hidden="true" className="size-2 rounded-[2px]" style={{ background: color }} />{label}
              </span>
            </button>
          ))}
        </div>
      </>
    );
  };
}), {
  ssr: false,
  loading: () => <div data-chart-placeholder="" aria-hidden="true" className="mx-3 h-full animate-pulse rounded-xl bg-mt-canvas" />,
});

export function DimensionPanel({ dimension, month, type, groups }: {
  dimension: keyof typeof dimensions;
  month: string;
  type: DashboardType;
  groups: ReturnType<typeof dashboardGroups>;
}) {
  const showAvailable = dimension !== "asesor" && dimension !== "agencia";
  const headers = showAvailable
    ? ["Vigente", "Vendidas", "Separadas", "Disponibles", "% avance"]
    : ["Sillas vendidas", "Separadas", "Reservas activas"];
  const primaryType = type === "tarifa_publicada" ? type : "bloqueo";
  const data = groups.chart.flatMap((group) => {
    const selected = group[primaryType];
    return selected ? [{ ...selected, key: group.key }] : [];
  });
  const table = groups.table.flatMap((group) => group[primaryType] ?? []);
  const title = "Sillas por " + dimensions[dimension].toLowerCase();
  return (
    <Panel title={title} subtitle={groups.table.length > 10 ? "Los 10 primeros por sillas vendidas y separadas. El resto se agrupa en «Otros»." : undefined}
      actions={
        <nav aria-label="Ver por" className="flex items-center gap-3 text-xs font-bold text-mt-secondary">
          Ver por:
          <div className={segmented}>
            {Object.entries(dimensions).map(([key, label]) => (
              <Link key={key} href={`?ver=${key}${month ? "&mes=" + month : ""}`} scroll={false}
                className={`${segmentedItem} aria-[current=page]:bg-mt-blue aria-[current=page]:text-white`}
                aria-current={dimension === key ? "page" : undefined}>{label}</Link>
            ))}
          </div>
        </nav>
      }
    >
      {!table.length ? <p className="px-3 py-[22px] text-center text-mt-muted">Sin datos para este mes</p> : (
        <>
          <div style={{ height: Math.max(200, data.length * 40 + 92) }}>
            <DimensionChart data={data} showAvailable={showAvailable} />
          </div>
          <div className="mt-excel-grid-frame max-h-[min(64vh,620px)] overflow-auto rounded-b-2xl border-t border-mt-border" role="region" aria-label={title} tabIndex={0}>
            <table aria-label={title} className="mt-excel-grid w-full text-right text-xs text-mt-ink tabular-nums">
              <thead>
                <tr>
                  {[dimensions[dimension], ...headers].map((header) => (
                    <th key={header} scope="col" className="sticky top-0 z-10 px-2.5 py-2 font-bold tracking-[0.05em] uppercase first:text-left">{header}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.map((group) => (
                  <tr key={group.key} className="mt-excel-data-row bg-white">
                    <th scope="row" className="max-w-xs px-2.5 py-2 text-left wrap-anywhere">{group.label}</th>
                    {"current" in group && <td className="px-2.5 py-2">{group.current}</td>}
                    <td className="px-2.5 py-2">{group.sold}</td>
                    <td className="px-2.5 py-2">{group.held}</td>
                    {"bookings" in group ? <td className="px-2.5 py-2">{group.bookings}</td> : <>
                      <td className="px-2.5 py-2">{group.available}</td>
                      <td className="px-2.5 py-2">{formatPct(group.progress)}</td>
                    </>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Panel>
  );
}
