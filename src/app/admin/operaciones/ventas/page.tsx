import { ChartNoAxesColumnIncreasing, CircleCheck, Ticket, UsersRound } from "lucide-react";
import Link from "next/link";
import { verifySession } from "../../../../lib/auth/dal";
import { formatShortDate } from "../../../../lib/content/format";
import { can } from "../../../../lib/content/permissions";
import { listOperationRows } from "../../../../lib/operations/rows";
import { filterMonth, monthKeys, saleState, seatStats } from "../../../../lib/operations/stats";
import { PageHeader } from "../../_ui/page-header";
import { formatPct, pickMonth } from "../_dashboard/format";
import { MonthFilter } from "../_dashboard/month-filter";
import { Metric } from "../_ui/metric";
import { Panel } from "../_ui/panel";

// Spec 019 · Venta de sillas (operaciones-next/components/operations-views.tsx `SeatSales`), on the 018 `.mt-excel-*` grid.
export const instant = false;
const HEADERS = ["Programa", "Salida", "Vendidas", "Vigentes", "Disponibles", "Avance", "Estado de venta"];
const cell = "px-2.5 py-2 align-middle";
const badge = "inline-flex min-h-[21px] items-center rounded-[5px] px-1.5 py-0.5 text-xs font-bold";
const tones = { done: "bg-mt-alert-done text-mt-alert-done-ink", neutral: "bg-mt-alert-outside text-mt-alert-outside-ink" };

export default async function SalesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ role }, rows, params] = await Promise.all([verifySession(), listOperationRows(), searchParams]);
  const months = monthKeys(rows);
  const month = pickMonth(params.mes, months);
  const blocks = filterMonth(rows, month || undefined)
    .filter(({ type, opState }) => type === "bloqueo" && opState !== "cerrada" && opState !== "anulada")
    .sort((a, b) => a.date.localeCompare(b.date));
  const totals = seatStats(blocks);
  // R2: Marketing never opens the passenger list.
  const view = can("bookings.view", role) ? "pasajeros" : "datos";

  return (
    <main className="grid gap-[14px] px-4 pt-2 pb-6 font-sans text-mt-ink md:px-6">
      <PageHeader
        title="Venta de sillas de bloqueos"
        description="Avance de cada salida sobre su cupo vigente."
        actions={<MonthFilter value={month} months={months} />}
      />
      <div className="grid grid-cols-4 gap-[11px]">
        <Metric label="Avance de ventas" value={formatPct(totals.progress)} detail="Vendidas sobre vigentes" icon={ChartNoAxesColumnIncreasing} />
        <Metric label="Sillas vigentes" value={totals.current} detail="Cupo actualizado" icon={Ticket} />
        <Metric label="Sillas vendidas" value={totals.sold} detail="PAX activos" icon={UsersRound} />
        <Metric label="Sillas disponibles" value={totals.free} detail="Saldo de bloqueos activos" icon={CircleCheck} tone="green" />
      </div>
      <Panel title="Avance por salida">
        {blocks.length > 0 ? (
          <div className="mt-excel-grid-frame overflow-x-auto border-t border-mt-border" role="region" aria-label="Avance de venta de sillas" tabIndex={0}>
            <table className="mt-excel-grid w-full text-left text-xs text-mt-ink">
              <thead>
                <tr>
                  {HEADERS.map((header) => (
                    <th key={header} scope="col" className={`${cell} text-xs font-bold uppercase tracking-[0.05em]`}>{header}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {blocks.map((row) => {
                  const advance = row.guaranteed > 0 ? row.sold / row.guaranteed : null;
                  const state = saleState(row);
                  return (
                    <tr key={row.departureId} className="mt-excel-data-row bg-white">
                      <td className={`${cell} relative`}>
                        {/* UX7: the whole programme cell is the link target (≥ 44 px). */}
                        <Link href={`/admin/operaciones/salidas/${encodeURIComponent(row.departureId)}/${view}`} className="font-[690] text-mt-blue after:absolute after:inset-0 hover:underline">{row.programName}</Link>
                        <small className="mt-[3px] block text-xs text-mt-muted">{row.mtpe}</small>
                      </td>
                      <td className={cell}>{formatShortDate(row.date)}</td>
                      <td className={cell}>{row.sold}</td>
                      <td className={cell}>{row.guaranteed}</td>
                      <td className={cell}>{row.available}</td>
                      <td className={cell}>
                        <strong>{formatPct(advance)}</strong>
                        <div className="mt-1 h-1.5 min-w-[58px] overflow-hidden rounded-[5px] bg-mt-blue-soft" aria-hidden="true">
                          <span className="block h-full bg-mt-blue" style={{ width: `${Math.min(1, advance ?? 0) * 100}%` }} />
                        </div>
                      </td>
                      <td className={cell}>
                        <span data-tone={state === "Venta completa" ? "done" : "neutral"} className={`${badge} ${tones[state === "Venta completa" ? "done" : "neutral"]}`}>{state}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : <p className="border-t border-mt-border px-3 py-[22px] text-center text-mt-muted">Sin bloqueos activos en este período.</p>}
      </Panel>
    </main>
  );
}
