import { can } from "../../../../../../../../lib/content/permissions";
import { Panel } from "../../../../../_ui/panel";
import { cell, cellMeta, Empty, Sheet } from "../../../../../programas/_programas/sheet";
import type { FichaViewProps } from "../frame";
import { formatTime } from "../format";
import { MovementButton } from "../openers";

// Spec 019 §2 «Movimientos» (operaciones-next/components/departure-detail.tsx `Movements`), newest first.
const KIND_LABELS = { ampliacion: "Ampliación", devuelto: "Devuelto", no_devuelto: "No devuelto" } as const;
const ORIGIN_LABELS = { operaciones: "Operaciones", cms: "Desde el Panel" } as const;

export function MovementsView({ detail: { row, movements }, role }: FichaViewProps) {
  return (
    <Panel title="Movimientos de cupo" subtitle="Ampliaciones y resultados de devoluciones aéreas"
      actions={can("operations.movements", role) && <MovementButton row={row} />}>
      {movements.length ? (
        <Sheet label="Historial de cupos" headers={["Fecha", "Movimiento", "Sillas", "Motivo"]}>
          {movements.toReversed().map((movement, index) => (
            <tr key={`${movement.date}-${index}`} className="mt-excel-data-row bg-white">
              <td className={`${cell} whitespace-nowrap`}>{formatTime(movement.date)}</td>
              <td className={cell}>{KIND_LABELS[movement.kind]}<small className={cellMeta}>{ORIGIN_LABELS[movement.origin]}</small></td>
              <td className={`${cell} font-bold tabular-nums`}>{movement.delta > 0 ? "+" : ""}{movement.delta}</td>
              <td className={`${cell} wrap-anywhere`}>{movement.reason}</td>
            </tr>
          ))}
        </Sheet>
      ) : <Empty>Todavía no hay movimientos de cupo.</Empty>}
    </Panel>
  );
}
