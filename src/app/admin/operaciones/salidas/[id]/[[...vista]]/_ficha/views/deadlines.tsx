import Link from "next/link";
import { can } from "../../../../../../../../lib/content/permissions";
import { todayIn } from "../../../../../../../../lib/content/time";
import { buttonSecondary } from "../../../../../../_ui/styles";
import { AlertLevelBadge } from "../../../../../_ui/alert-level";
import { Panel } from "../../../../../_ui/panel";
import { formatDate } from "../../../../../consolidado/_consolidado/model";
import { cell, cellMeta, Empty, Sheet } from "../../../../../programas/_programas/sheet";
import type { FichaViewProps } from "../frame";
import { formatTime } from "../format";
import { DeadlineActionButton } from "../openers";
import { detailPath } from "../paths";

// Spec 019 §2 «Plazos» (operaciones-next/components/departure-detail.tsx `Deadlines`), reached from Alertas and the bell.
const DAY = 86_400_000;

export function DeadlinesView({ detail: { row, deadlines: all }, role }: FichaViewProps) {
  // Prototype `departureDeadlines`: the T/L aéreo and the additional ones; the T/L PT (no alert level) lives in Datos.
  const deadlines = all.filter(({ level }) => level !== null);
  const today = todayIn("America/Lima");
  const writes = can("bookings.write", role);
  return (
    <Panel title="Plazos de devolución" subtitle="Producto define las fechas. Reservas registra la acción realizada."
      actions={<Link href={detailPath(row.departureId, "movimientos")} className={buttonSecondary}>Ver movimientos</Link>}>
      {deadlines.length ? (
        <Sheet label="Tabla de plazos de devolución" headers={["Concepto", "Fecha límite", "Alerta", "Gestión"]}>
          {deadlines.map((deadline) => {
            const closable = !deadline.closedAt && deadline.dueOn !== null;
            return (
              <tr key={deadline.id ?? deadline.label} className="mt-excel-data-row bg-white">
                <td className={cell}>{deadline.label}</td>
                <td className={`${cell} whitespace-nowrap`}>{formatDate(deadline.dueOn)}</td>
                <td className="h-px p-0">
                  {deadline.level && <AlertLevelBadge level={deadline.level}
                    daysLeft={deadline.dueOn ? Math.round((Date.parse(deadline.dueOn) - Date.parse(today)) / DAY) : null} />}
                </td>
                <td className={cell}>
                  {deadline.closedAt
                    ? <span className="wrap-anywhere">{deadline.resolution}<small className={cellMeta}>{formatTime(deadline.closedAt)}</small></span>
                    : closable && writes ? <DeadlineActionButton row={row} deadline={deadline} /> : <span className="text-mt-muted">—</span>}
                </td>
              </tr>
            );
          })}
        </Sheet>
      ) : <Empty>Producto aún no ha configurado los plazos de esta salida.</Empty>}
    </Panel>
  );
}
