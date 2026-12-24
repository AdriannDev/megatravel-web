import { Armchair, ArrowLeft, CalendarDays, Plane, Ticket, UsersRound } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { adminLandingPath, type Role } from "../../../../../../../lib/auth/session";
import { can } from "../../../../../../../lib/content/permissions";
import type { DepartureDetail } from "../../../../../../../lib/operations/detail";
import type { OperationRow } from "../../../../../../../lib/operations/rows";
import { PageHeader } from "../../../../../_ui/page-header";
import { buttonSecondary } from "../../../../../_ui/styles";
import { Metric } from "../../../../_ui/metric";
import { detailPath, type FichaView } from "./paths";
import { cancelledEntries } from "./views/cancelled";
import { airlineName, formatDate, STATUS_LABELS, TYPE_LABELS } from "../../../../consolidado/_consolidado/model";

// Spec 019 §2 «Ficha de salida» (operaciones-next/components/departure-detail.tsx `DepartureDetail`): header, 4 cards and tabs.

/** Every view of the detail receives the same props; 6b fills `notas`, `movimientos`, `datos` and `plazos`. */
export type FichaViewProps = { detail: DepartureDetail; role: Role };
/** Views with bookings, passengers, notes or images: only with `bookings.view` (Marketing never, R2). */
export const PRIVATE_VIEWS: readonly FichaView[] = ["pasajeros", "anulados", "notas"];

const TABS = [
  ["pasajeros", "Pasajeros"], ["anulados", "Anulados o Devueltos"], ["notas", "Notas e imágenes"],
  ["movimientos", "Movimientos"], ["datos", "Datos de la salida"],
] as const;

// Prototype `.badge[data-tone]` of the derived status (rules.ts), always with its text.
const STATUS_TONES: Record<OperationRow["status"], string> = {
  abierta: "bg-[#e5f7ed] text-[#14623d]", reduccion: "bg-[#fff0d4] text-[#754b08]", cerrada: "bg-[#edf1f7] text-[#425571]",
  anulada: "bg-[#fde9ed] text-[#9d273c]", vendido: "bg-[#e8f0ff] text-[#0c4b9a]", sin_cupo: "bg-[#edf1f7] text-[#425571]",
};

export function DepartureFrame({ detail: { row, bookings }, view, role, children }: FichaViewProps & { view: FichaView; children: ReactNode }) {
  const materials = row.notesCount + row.attachmentsCount;
  const tabs = TABS.filter(([tab]) => can("bookings.view", role) || !PRIVATE_VIEWS.includes(tab));
  return (
    <>
      <PageHeader title={row.programName} description={[row.mtpe, formatDate(row.date), row.airline && airlineName(row), row.route].filter(Boolean).join(" · ")}
        actions={<>
          <span className={`inline-flex min-h-[21px] items-center rounded-[5px] px-1.5 py-0.5 text-xs/tight font-bold ${STATUS_TONES[row.status]}`}>{STATUS_LABELS[row.status]}</span>
          {adminLandingPath(role) === "/admin" && (
            <Link href={`/admin/programas/${encodeURIComponent(row.programId)}?seccion=departures`} className={buttonSecondary}>Ver salidas en el Panel</Link>
          )}
          <Link href="/admin/operaciones/consolidado" className={buttonSecondary}><ArrowLeft size={16} aria-hidden="true" /> Consolidado</Link>
        </>} />
      <div className="grid grid-cols-5 gap-[11px]">
        <Metric label="Cupo inicial" value={row.initialQuota} detail={TYPE_LABELS[row.type]} icon={Ticket} />
        <Metric label="Cupo vigente" value={row.guaranteed} detail="Incluye movimientos" icon={Plane} />
        <Metric label="Vendido" value={row.sold} detail="Reservas activas" icon={UsersRound} />
        <Metric label="Separados" value={row.held} detail="Sillas sin pasajero" icon={Armchair} />
        <Metric label="Disponible" value={row.available} detail={`Web · ${row.webLabel}`} icon={CalendarDays} tone="green" />
      </div>
      <nav aria-label="Ficha de salida" className="flex gap-[3px] overflow-x-auto border-b border-mt-border whitespace-nowrap">
        {tabs.map(([tab, label]) => (
          <Link key={tab} href={detailPath(row.departureId, tab)} aria-current={view === tab ? "page" : undefined}
            className="-mb-px inline-flex min-h-11 items-center border-b-2 border-transparent px-2.5 text-[13px] font-[650] text-mt-secondary transition-colors hover:text-mt-ink aria-[current=page]:border-mt-blue aria-[current=page]:text-mt-ink">
            {label}{tab === "anulados" && ` (${cancelledEntries(bookings ?? []).length})`}
            {tab === "notas" && materials > 0 ? ` (${materials})` : ""}
          </Link>
        ))}
      </nav>
      {children}
    </>
  );
}
