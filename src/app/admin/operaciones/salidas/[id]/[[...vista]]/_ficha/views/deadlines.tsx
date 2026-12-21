import Link from "next/link";
import { can } from "../../../../../../../../lib/content/permissions";
import { todayIn } from "../../../../../../../../lib/content/time";
import { buttonSecondary } from "../../../../../../_ui/styles";
import { Panel } from "../../../../../_ui/panel";
import type { FichaViewProps } from "../frame";
import { DeadlineActions } from "../openers";
import { detailPath } from "../paths";

// Spec 019 §2 «Plazos» (operaciones-next/components/departure-detail.tsx `Deadlines`), reached from Alertas and the bell.
export function DeadlinesView({ detail: { row, deadlines: all }, role }: FichaViewProps) {
  // Prototype `departureDeadlines`: the T/L aéreo and the additional ones; the T/L PT (no alert level) lives in Datos.
  const deadlines = all.filter(({ level }) => level !== null);
  const today = todayIn("America/Lima");
  const writes = can("bookings.write", role);
  return (
    <Panel title="Plazos de devolución" subtitle="Producto define las fechas. Reservas registra la acción realizada."
      actions={<Link href={detailPath(row.departureId, "movimientos")} className={buttonSecondary}>Ver movimientos</Link>}>
      <DeadlineActions row={row} deadlines={deadlines} today={today} canWrite={writes} />
    </Panel>
  );
}
