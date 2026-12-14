import { ChartNoAxesColumnIncreasing, CircleAlert, CircleCheck, Ticket } from "lucide-react";
import Link from "next/link";
import { verifySession } from "../../../lib/auth/dal";
import { listAlerts } from "../../../lib/operations/alert-list";
import { listOperationRows } from "../../../lib/operations/rows";
import { distribution, filterMonth, monthKeys, monthlySeats, seatStats } from "../../../lib/operations/stats";
import { PageHeader } from "../_ui/page-header";
import { buttonSecondary } from "../_ui/styles";
import { DistributionPanel, MonthlySeatsPanel } from "./_dashboard/chart-panels";
import { formatPct, pickMonth } from "./_dashboard/format";
import { MonthFilter } from "./_dashboard/month-filter";
import { AlertTable } from "./_ui/alert-table";
import { Metric } from "./_ui/metric";
import { Panel } from "./_ui/panel";

// Spec 019 · Dashboard (operaciones-next/components/dashboard.tsx). Every role with operations.view opens it.
export const instant = false;
const PENDING = new Set(["black", "red", "amber", "gray"]);

export default async function DashboardPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { userId } = await verifySession();
  const [rows, alerts, params] = await Promise.all([listOperationRows(), listAlerts(userId), searchParams]);
  const months = monthKeys(rows);
  const month = pickMonth(params.mes, months);
  const view = filterMonth(rows, month || undefined);
  const totals = seatStats(view);
  const priorities = filterMonth(alerts, month || undefined).filter(({ level }) => PENDING.has(level));

  return (
    <main className="grid gap-[14px] px-4 pt-2 pb-6 font-sans text-mt-ink md:px-6">
      <PageHeader
        title="Dashboard de operaciones"
        description="Avance de ventas, estado de las salidas y próximos plazos de devolución."
        actions={<MonthFilter value={month} months={months} />}
      />
      <div className="grid grid-cols-4 gap-[11px]">
        <Metric label="Avance de ventas" value={formatPct(totals.progress)} detail={`${totals.sold} de ${totals.current} sillas vigentes`} icon={ChartNoAxesColumnIncreasing} />
        <Metric label="Sillas disponibles" value={totals.free} detail="Sobre los bloqueos activos" icon={CircleCheck} tone="green" />
        <Metric label="Salidas prioritarias" value={totals.urgent} detail="Alertas negras o rojas" icon={CircleAlert} tone="orange" />
        <Metric label="Sillas por gestionar" value={totals.exposed} detail="Disponibles en salidas prioritarias" icon={Ticket} tone="orange" />
      </div>
      <div className="grid grid-cols-[minmax(0,1.7fr)_minmax(245px,1fr)] gap-[13px]">
        <MonthlySeatsPanel data={monthlySeats(view)} />
        <DistributionPanel counts={distribution(view)} />
      </div>
      <Panel
        title="Prioridades comerciales"
        subtitle="Ordenadas por fecha límite"
        actions={<Link href="/admin/operaciones/alertas" className={buttonSecondary}>Ver todas las alertas</Link>}
      >
        <AlertTable rows={priorities} limit={7} />
      </Panel>
    </main>
  );
}
