"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import type { dashboardGroups, DashboardType } from "../../../../lib/operations/stats";
import { segmented, segmentedItem } from "../../_ui/styles";
import { Panel } from "../_ui/panel";
import { typeNames } from "./chart-panels";
import { formatPct } from "./format";

const dimensions = { aerolinea: "Aerolínea", categoria: "Categoría", asesor: "Asesor", zona: "Zona", agencia: "Agencia" };
type Groups = ReturnType<typeof dashboardGroups>;
type Group = Groups["table"][number];
const tick = { fill: "var(--color-mt-secondary)", fontSize: 12 };

const DimensionChart = dynamic(async () => {
  const [{ Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis }, { useSeatSeries }] =
    await Promise.all([import("recharts"), import("./charts")]);
  return function StackedSeats({ data, type, showAvailable }: { data: Groups["chart"]; type: DashboardType; showAvailable: boolean }) {
    const { visible, controls } = useSeatSeries(type, showAvailable ? ["sold", "held", "available"] : ["sold", "held"]);
    const zero = { sold: 0, held: 0 };
    const points = data.map(({ label, bloqueo, tarifa_publicada }) => ({
      label, bloqueo: bloqueo ?? zero, tarifa_publicada: tarifa_publicada ?? zero,
    }));
    return (
      <>
        <div className="min-h-0 flex-1 px-3" aria-hidden="true">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart layout="vertical" data={points} margin={{ right: 20, top: 4 }} accessibilityLayer={false}>
              <CartesianGrid horizontal={false} stroke="var(--color-mt-border)" strokeDasharray="3 4" />
              <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} tick={tick} />
              <YAxis type="category" dataKey="label" width={165} interval={0} tickLine={false} axisLine={false} tick={tick}
                tickFormatter={(label: string) => label.length > 21 ? label.slice(0, 20) + "…" : label} />
              <Tooltip itemStyle={{ color: "var(--color-mt-ink)" }} cursor={{ fill: "var(--color-mt-blue-soft)" }} />
              {visible.map(({ key, name, fill }) => (
                <Bar key={key} stackId="seats" dataKey={key} name={name} fill={fill} stroke="white" strokeWidth={0.75} maxBarSize={32} isAnimationActive={false} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
        {controls}
      </>
    );
  };
}, {
  ssr: false,
  loading: () => <div data-chart-placeholder="" aria-hidden="true" className="mx-3 h-full animate-pulse rounded-xl bg-mt-canvas" />,
});

function bookings(group: Group["bloqueo"]) {
  return group && "bookings" in group ? group.bookings : 0;
}

function cells(group: Group["bloqueo"], inventory: boolean) {
  const seats = group && "current" in group ? group : null;
  const counts = [group?.sold ?? 0, group?.held ?? 0];
  return inventory
    ? [seats?.current ?? "—", ...counts, seats?.available ?? "—", formatPct(seats?.progress ?? null)]
    : [...counts, bookings(group)];
}

export function DimensionPanel({ dimension, month, type, groups }: {
  dimension: keyof typeof dimensions;
  month: string;
  type: DashboardType;
  groups: Groups;
}) {
  const inventory = dimension !== "asesor" && dimension !== "agencia";
  const all = type === "todos";
  const showAvailable = inventory && !all;
  const headers = inventory
    ? ["Vigente", "Vendidas", "Separadas", "Disponibles", "% avance"]
    : ["Sillas vendidas", "Separadas", "Reservas activas"];
  const columns = all ? [...headers, ...headers, ...(inventory ? ["Vendidas", "Separadas"] : headers)] : headers;
  const kinds = all ? ["bloqueo", "tarifa_publicada"] as const : [type];
  const fareLabel = inventory ? "Tarifa publicada · cupo referencial" : typeNames.tarifa_publicada;
  const title = "Sillas por " + dimensions[dimension].toLowerCase();
  const subtitle = type === "tarifa_publicada" ? fareLabel : typeNames[type];
  const cutoff = groups.table.length > 10 ? " · Los 10 primeros por sillas vendidas y separadas. El resto se agrupa en «Otros»." : "";
  return (
    <Panel title={title} subtitle={subtitle + cutoff}
      actions={
        <nav aria-label="Ver por" className="flex items-center gap-3 text-xs font-bold text-mt-secondary">
          Ver por:
          <div className={segmented}>
            {Object.entries(dimensions).map(([key, label]) => (
              <Link key={key} href={`?ver=${key}${month ? "&mes=" + month : ""}&tipo=${type}`} scroll={false}
                className={`${segmentedItem} aria-[current=page]:bg-mt-blue aria-[current=page]:text-white`}
                aria-current={dimension === key ? "page" : undefined}>{label}</Link>
            ))}
          </div>
        </nav>
      }
    >
      {!groups.table.length ? <p className="px-3 py-[22px] text-center text-mt-muted">Sin datos para este mes</p> : (
        <>
          <p className="sr-only">
            {groups.chart.map((group) => {
              const summary = kinds.map((kind) => {
                const row = group[kind];
                const available = showAvailable && row && "available" in row
                  ? `, disponibles ${row.available}${kind === "tarifa_publicada" ? " (referencial)" : ""}` : "";
                return `${typeNames[kind]}, vendidas ${row?.sold ?? 0}, separadas ${row?.held ?? 0}${available}.`;
              });
              return `${group.label}: ${summary.join(" ")}`;
            }).join(" ")}
          </p>
          <div className="flex flex-col" style={{ height: Math.max(200, groups.chart.length * 40 + 92) + (all ? 38 : 0) }}>
            <DimensionChart key={type} data={groups.chart} type={type} showAvailable={showAvailable} />
          </div>
          <div className="mt-excel-grid-frame max-h-[min(64vh,620px)] overflow-auto rounded-b-2xl border-t border-mt-border" role="region" aria-label={title} tabIndex={0}>
            <table aria-label={title} className="mt-excel-grid w-full text-right text-xs text-mt-ink tabular-nums">
              <thead className="sticky top-0 z-10">
                {all && <tr className="text-center">
                  <th scope="col" rowSpan={2} className="px-2.5 text-left">{dimensions[dimension]}</th>
                  <th scope="colgroup" colSpan={headers.length} className="py-2">Bloqueos</th>
                  <th scope="colgroup" colSpan={headers.length} className="py-2">{fareLabel}</th>
                  <th scope="colgroup" colSpan={inventory ? 2 : 3} className="py-2">Total</th>
                </tr>}
                <tr className={all ? "[&>th]:px-1.5" : "tracking-[0.05em] uppercase [&>th]:px-2.5"}>
                  {!all && <th scope="col" className="py-2 text-left">{dimensions[dimension]}</th>}
                  {columns.map((header, index) => (
                    <th key={index} scope="col" className="py-2">{header}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {groups.table.map((group) => {
                  const values = kinds.flatMap((kind) => cells(group[kind], inventory));
                  const total = [group.sold, group.held];
                  if (!inventory) total.push(bookings(group.bloqueo) + bookings(group.tarifa_publicada));
                  return (
                    <tr key={group.key} className="mt-excel-data-row bg-white">
                      <th scope="row" className="max-w-xs min-w-28 px-2.5 py-2 text-left wrap-anywhere">{group.label}</th>
                      {values.map((value, index) => <td key={index} className={all ? "px-1.5 py-2" : "px-2.5 py-2"}>{value}</td>)}
                      {all && total.map((value, index) => <td key={index} className="px-1.5 py-2 font-bold">{value}</td>)}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Panel>
  );
}
