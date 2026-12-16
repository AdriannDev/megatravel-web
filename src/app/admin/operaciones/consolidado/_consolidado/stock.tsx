import { Plane } from "lucide-react";
import { AirlineName } from "../../../../../components/programs/country-airline";
import type { OperationRow } from "../../../../../lib/operations/rows";
import { useId } from "react";
import type { StatusFilter, StockTotal, stockStats } from "./model";

// Spec 019 «Consolidado»: the three stock cards (operaciones-next/components/consolidated.tsx `StockSummary`, `StockDetail`).
const card = "flex min-w-0 flex-col overflow-hidden rounded-2xl border border-mt-border-strong bg-white";
const breakdownButton = "flex min-h-11 min-w-0 flex-col items-start justify-between gap-1 border-e border-mt-border px-2.5 py-2 text-start last:border-e-0 hover:bg-mt-canvas aria-pressed:bg-mt-blue-soft";

export function StockSummary({ totals, status, onStatus }: {
  totals: ReturnType<typeof stockStats>;
  status: string;
  onStatus: (value: StatusFilter) => void;
}) {
  const select = (key: StatusFilter) => onStatus(status === key ? "" : key);
  return (
    <section className={card} aria-label="Estadísticas de bloqueos">
      <div className="flex items-center justify-between gap-2 bg-mt-canvas px-3 py-2.5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-[42px] shrink-0 place-items-center rounded-[11px] bg-mt-blue text-white"><Plane size={23} aria-hidden="true" /></span>
          <div className="min-w-0">
            <h2 className="font-heading text-base font-[740] tracking-[-0.025em] text-mt-ink">Bloqueos disponibles</h2>
            <p className="text-xs text-mt-secondary">Incluye salidas de bloqueo y tarifa publicada</p>
          </div>
        </div>
        <button type="button" aria-pressed={status === "available"} onClick={() => select("available")}
          aria-label={`Filtrar ${totals.available} bloqueos disponibles`}
          className="min-h-11 min-w-[53px] rounded-lg p-1.5 text-[38px]/none font-extrabold tracking-[-0.06em] text-mt-blue tabular-nums hover:bg-mt-blue-selected aria-pressed:bg-mt-blue-selected">
          {totals.available}
        </button>
      </div>
      <div className="grid flex-1 grid-cols-3 border-t border-mt-border">
        <button type="button" className={breakdownButton} onClick={() => onStatus("")} aria-pressed={!status}>
          <span className="text-xs font-semibold text-mt-secondary">Bloqueos totales</span>
          <strong className="text-[19px]/none font-bold text-mt-ink tabular-nums">{totals.total}</strong>
        </button>
        <button type="button" className={breakdownButton} onClick={() => select("vendido")} aria-pressed={status === "vendido"}>
          <span className="flex items-baseline gap-1.5 text-xs font-semibold text-mt-secondary"><i className="size-[7px] shrink-0 rounded-full bg-orange-400" />Vendidos</span>
          <strong className="text-[19px]/none font-bold text-mt-ink tabular-nums">{totals.sold}</strong>
        </button>
        <button type="button" className={breakdownButton} onClick={() => select("closed-group")} aria-pressed={status === "closed-group"}>
          <span className="flex items-baseline gap-1.5 text-xs font-semibold text-mt-secondary"><i className="size-[7px] shrink-0 rounded-full bg-slate-400" />Cerrados y anulados</span>
          <strong className="text-[19px]/none font-bold text-mt-ink tabular-nums">{totals.closed}</strong>
        </button>
      </div>
    </section>
  );
}

export function StockDetail({ title, dimension, count, breakdown, carriers }: {
  title: string; dimension: string; count: string; breakdown: StockTotal[]; carriers?: Map<string, OperationRow["airline"]>;
}) {
  const titleId = useId();
  const tableLabel = `Salidas y cupos por ${dimension.toLowerCase()}`;
  return (
    <section className={card} aria-labelledby={titleId}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-2.5 gap-y-0.5 border-b border-mt-border bg-mt-canvas px-3 py-2">
        <h2 id={titleId} className="font-heading text-base font-[740] tracking-[-0.025em] text-mt-ink">{title}</h2>
        <span className="text-xs font-semibold text-mt-secondary">{count}</span>
      </div>
      {breakdown.length > 0 ? (
        <div className="max-h-[143px] flex-1 overflow-auto focus-visible:-outline-offset-2" role="region" aria-label={tableLabel} tabIndex={0}>
          <table className="w-full border-separate border-spacing-0 text-xs tabular-nums" aria-label={tableLabel} aria-describedby="stock-available-note">
            <thead className={carriers ? "text-[11px] tracking-tight [&>tr>th]:px-1" : undefined}>
              <tr className="[&>th]:sticky [&>th]:top-0 [&>th]:border-b [&>th]:border-mt-border [&>th]:bg-white [&>th]:px-1.5 [&>th]:py-1 [&>th]:text-end [&>th]:font-bold [&>th]:text-mt-secondary">
                <th scope="col" className="ps-2.5 !text-start">{dimension}</th><th scope="col">Salidas</th><th scope="col">Vendidas</th><th scope="col" className="pe-2.5">Disponibles</th>
              </tr>
            </thead>
            <tbody>
              {breakdown.map(({ key, name, departures, sold, available }) => (
                <tr key={key} className="[&>*]:border-b [&>*]:border-mt-border [&>*]:px-1.5 [&>*]:py-1 [&>td]:text-end">
                  <th scope="row" className="ps-2.5 text-start font-semibold wrap-anywhere">
                    {carriers?.get(name) ? <AirlineName {...carriers.get(name)} name={name} compact /> : name}
                  </th>
                  <td>{departures}</td><td>{sold}</td><td className="pe-2.5 font-bold text-mt-blue-dark">{available}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p className="px-3 py-2 text-xs text-mt-secondary">No hay salidas para los filtros seleccionados.</p>}
    </section>
  );
}
