"use client";

import dynamic from "next/dynamic";
import type { dashboardInventory, DashboardType } from "../../../../lib/operations/stats";
import { Panel } from "../_ui/panel";
import { formatMonth } from "./format";

// UX4: recharts loads on demand in the client; the placeholder keeps the chart and legend height so nothing jumps.
const placeholder = (height: string) => function ChartPlaceholder() {
  return <div data-chart-placeholder="" aria-hidden="true" className={`${height} mx-3 mb-3 animate-pulse rounded-xl bg-mt-canvas`} />;
};
const MonthlyChart = dynamic(() => import("./charts").then((module) => module.MonthlySeatsChart), { ssr: false, loading: placeholder("h-full") });
const DistributionChart = dynamic(() => import("./charts").then((module) => module.StockChart), { ssr: false, loading: placeholder("h-[210px]") });

const empty = "px-3 py-[22px] text-center text-mt-muted";
const summary = "sr-only";

type Inventory = ReturnType<typeof dashboardInventory>;
export const typeNames = { todos: "Bloqueos y tarifa publicada", bloqueo: "Bloqueos", tarifa_publicada: "Tarifa publicada" };

export function MonthlySeatsPanel({ data, type }: { data: Inventory["monthly"]; type: DashboardType }) {
  const noSeats = {
    todos: "Sin bloqueos activos ni salidas de tarifa publicada en este período.",
    bloqueo: "Sin bloqueos activos en este período.",
    tarifa_publicada: "Sin salidas activas de tarifa publicada en este período.",
  };
  return (
    <Panel title="Venta de sillas por mes de salida" subtitle={type === "bloqueo" ? "Bloqueos activos · cupo vigente" : typeNames[type]}>
      {data.length > 0 ? <>
        <p className={summary}>
          {data.map(({ month, bloqueo, tarifa_publicada: fare }) => {
            const blocks = `Bloqueos, ${bloqueo.sold} sillas vendidas y ${bloqueo.available} disponibles.`;
            const fares = `Tarifa publicada, ${fare.sold} sillas vendidas y ${fare.available} disponibles (referencial).`;
            return `${formatMonth(month)}: ${type === "bloqueo" ? blocks : type === "tarifa_publicada" ? fares : blocks + " " + fares}`;
          }).join(" ")}
        </p>
        <div className={type === "todos" ? "h-[314px]" : "h-[276px]"}>
          <MonthlyChart key={type} data={data} type={type} />
        </div>
      </> : <p className={empty}>{noSeats[type]}</p>}
    </Panel>
  );
}

export function DistributionPanel({ counts, totals, type }: Inventory["distribution"] & { type: DashboardType }) {
  const { total } = totals;
  const label = `${total} ${total === 1 ? "salida" : "salidas"}`;
  return (
    <Panel title="Distribución de salidas" subtitle={typeNames[type]}>
      {total > 0 ? <>
        <p className={summary}>
          {`${label}: Disponibles ${counts.available}, Vendidos ${counts.sold}, Cerrados y anulados ${counts.closed}, Sin cupo ${counts.noQuota}.`}
        </p>
        <DistributionChart key={type} counts={counts} type={type} />
        {type === "todos" && <p className="px-3 pb-3 text-center text-xs text-mt-secondary tabular-nums">
          {`${label} · Bloqueos ${totals.bloqueo} · Tarifa publicada ${totals.tarifa_publicada}`}
        </p>}
      </> : <p className={empty}>Sin salidas en este período.</p>}
    </Panel>
  );
}
