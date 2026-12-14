"use client";

import dynamic from "next/dynamic";
import type { distribution, monthlySeats } from "../../../../lib/operations/stats";
import { Panel } from "../_ui/panel";
import { formatMonth } from "./format";

// UX4: recharts loads on demand in the client; the placeholder keeps the chart and legend height so nothing jumps.
const placeholder = (height: string) => function ChartPlaceholder() {
  return <div data-chart-placeholder="" aria-hidden="true" className={`${height} mx-3 mb-3 animate-pulse rounded-xl bg-mt-canvas`} />;
};
const MonthlyChart = dynamic(() => import("./charts").then((module) => module.MonthlySeatsChart), { ssr: false, loading: placeholder("h-[264px]") });
const DistributionChart = dynamic(() => import("./charts").then((module) => module.StockChart), { ssr: false, loading: placeholder("h-[210px]") });

const empty = "px-3 py-[22px] text-center text-mt-muted";
const summary = "sr-only";

export function MonthlySeatsPanel({ data }: { data: ReturnType<typeof monthlySeats> }) {
  return (
    <Panel title="Venta de sillas por mes de salida" subtitle="Bloqueos activos · cupo vigente">
      {data.length > 0 ? <>
        <p className={summary}>
          {data.map(({ month, sold, available }) => `${formatMonth(month)}: ${sold} sillas vendidas y ${available} disponibles.`).join(" ")}
        </p>
        <MonthlyChart data={data} />
      </> : <p className={empty}>Sin bloqueos activos en este período.</p>}
    </Panel>
  );
}

export function DistributionPanel({ counts }: { counts: ReturnType<typeof distribution> }) {
  const total = counts.available + counts.sold + counts.closed + counts.noQuota;
  return (
    <Panel title="Distribución de salidas" subtitle="Bloqueos y tarifa publicada">
      {total > 0 ? <>
        <p className={summary}>
          {`${total} salidas: Disponibles ${counts.available}, Vendidos ${counts.sold}, Cerrados y anulados ${counts.closed}, Sin cupo ${counts.noQuota}.`}
        </p>
        <DistributionChart counts={counts} />
      </> : <p className={empty}>Sin salidas en este período.</p>}
    </Panel>
  );
}
