import { Armchair, Bookmark, ChartNoAxesColumnIncreasing, CircleAlert, CircleCheck, ClipboardList, FileSearch, Ticket } from "lucide-react";
import Link from "next/link";
import { verifySession } from "../../../lib/auth/dal";
import { can } from "../../../lib/content/permissions";
import { listAlerts } from "../../../lib/operations/alert-list";
import { bookingStats } from "../../../lib/operations/booking-stats";
import { listOperationRows } from "../../../lib/operations/rows";
import { countByType, dashboardGroups, dashboardInventory, filterMonth, monthKeys, seatsBy } from "../../../lib/operations/stats";
import { PageHeader } from "../_ui/page-header";
import { buttonSecondary } from "../_ui/styles";
import { DistributionPanel, MonthlySeatsPanel } from "./_dashboard/chart-panels";
import { DimensionPanel } from "./_dashboard/dimension-panel";
import { dashboardFilters, formatPct } from "./_dashboard/format";
import { MonthFilter } from "./_dashboard/month-filter";
import { AlertTable } from "./_ui/alert-table";
import { Metric } from "./_ui/metric";
import { Panel } from "./_ui/panel";

// Spec 019 · Dashboard (operaciones-next/components/dashboard.tsx). Every role with operations.view opens it.
export const instant = false;
const PENDING = new Set(["black", "red", "amber", "gray"]);

export default async function DashboardPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { userId, role } = await verifySession();
  const [rows, alerts, params] = await Promise.all([listOperationRows(), listAlerts(userId), searchParams]);
  const months = monthKeys(rows);
  const { month, type, dimension } = dashboardFilters(params, months);
  const view = filterMonth(rows, month || undefined);
  const { seats, monthly, distribution } = dashboardInventory(view, type);
  const primaryType = type === "tarifa_publicada" ? type : "bloqueo";
  const totals = seats[primaryType];
  const sold = countByType(type, seats.bloqueo.sold, seats.tarifa_publicada.sold);
  const held = countByType(type, seats.bloqueo.held, seats.tarifa_publicada.held);
  const bookingMonth = month || undefined;
  const [blockBookings, fareBookings] = await Promise.all([
    type === "tarifa_publicada" ? undefined : bookingStats({ month: bookingMonth }),
    type === "bloqueo" ? undefined : bookingStats({ month: bookingMonth, type: "tarifa_publicada" }),
  ]);
  const activeBookings = countByType(type, blockBookings?.activeBookings ?? 0, fareBookings?.activeBookings ?? 0);
  const documentsToReview = countByType(type, blockBookings?.documentsToReview ?? 0, fareBookings?.documentsToReview ?? 0);
  const groups = dashboardGroups(
    dimension === "asesor" ? { bloqueo: blockBookings?.advisors ?? [], tarifa_publicada: fareBookings?.advisors ?? [] }
      : dimension === "agencia" ? { bloqueo: blockBookings?.agencies ?? [], tarifa_publicada: fareBookings?.agencies ?? [] }
        : { bloqueo: seatsBy(view, dimension), tarifa_publicada: seatsBy(view, dimension, "tarifa_publicada") },
    type,
  );
  const documents = (
    <Metric label="Pasajeros con documentos por revisar" value={documentsToReview.total} detail="Pendientes o vencidos" icon={FileSearch} tone="orange" />
  );
  const priorities = type === "tarifa_publicada" ? []
    : filterMonth(alerts, month || undefined).filter(({ level, programType }) => programType === "bloqueo" && PENDING.has(level));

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
        <Metric label="Sillas vendidas" value={sold.total} detail="Sobre los bloqueos activos" icon={Armchair} />
        <Metric label="Sillas separadas" value={held.total} detail="Pendientes de venta" icon={Bookmark} />
        <Metric label="Reservas activas" value={activeBookings.total} detail="Sin incluir separaciones" icon={ClipboardList} />
        {can("bookings.view", role) ? (
          <Link href="/admin/operaciones/reservas" className="grid rounded-2xl hover:ring-2 hover:ring-mt-blue">
            {documents}
          </Link>
        ) : documents}
      </div>
      <div className="grid grid-cols-[minmax(0,1.7fr)_minmax(245px,1fr)] gap-[13px]">
        <MonthlySeatsPanel data={monthly.map((point) => ({ month: point.month, ...point[primaryType] }))} />
        <DistributionPanel counts={distribution.counts} />
      </div>
      <DimensionPanel key={dimension} dimension={dimension} month={month} type={type} groups={groups} />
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
