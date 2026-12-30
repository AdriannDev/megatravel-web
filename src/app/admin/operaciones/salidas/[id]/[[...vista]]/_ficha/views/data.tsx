import { AirlineName } from "../../../../../../../../components/programs/country-airline";
import type { ReactNode } from "react";
import { can } from "../../../../../../../../lib/content/permissions";
import type { OperationRow } from "../../../../../../../../lib/operations/rows";
import { Panel } from "../../../../../_ui/panel";
import {
  airlineName, formatDate, formatDuration, formatFare, leadDays, STATUS_LABELS, TYPE_LABELS, zoneName,
} from "../../../../../consolidado/_consolidado/model";
import type { FichaViewProps } from "../frame";
import { EditDataButton } from "../openers";

// Spec 019 §2 «Datos de la salida» (operaciones-next/components/departure-detail.tsx `DepartureData`): 19 fields in 2 columns.
const STATUS_TONE: Record<OperationRow["status"], string> = {
  abierta: "bg-[#e5f7ed] text-[#14623d]", reduccion: "bg-[#fff0d4] text-[#754b08]", vendido: "bg-[#e8f0ff] text-[#0c4b9a]",
  anulada: "bg-[#fde9ed] text-[#9d273c]", cerrada: "bg-[#edf1f7] text-[#425571]", sin_cupo: "bg-[#edf1f7] text-[#425571]",
};
const text = (value: string | number | null | undefined) => value === null || value === undefined || value === "" ? "—" : value;

export function DataView({ detail: { row, deadlines }, role }: FichaViewProps) {
  const fields: [string, ReactNode][] = [
    ["MTPE", row.mtpe], ["Programa", row.programName], ["Zona", zoneName(row)], ["Aerolínea", row.airline ? <AirlineName key="airline" {...row.airline} name={airlineName(row)} /> : airlineName(row)],
    ["Fecha de salida", formatDate(row.date)], ["Tipo", TYPE_LABELS[row.type]], ["Duración", formatDuration(row)],
    ["Regla de tarifa (USD)", formatFare(row.internalPrice)], ["Estado web", row.webLabel], ["Cupo inicial", row.initialQuota],
    ["Estatus", <span key="status" className={`inline-flex min-h-[21px] items-center rounded-[5px] px-1.5 py-0.5 text-xs/tight font-bold ${STATUS_TONE[row.status]}`}>{STATUS_LABELS[row.status]}</span>],
    ["Motivo de estatus", text(row.stateReason)], ["T/L aéreo", formatDate(row.airDeadline)],
    ["Días de anticipación para T/L aéreo", text(leadDays(row.date, row.airDeadline))], ["PT", text(row.pt)], ["Cantidad PT", text(row.ptQty)],
    ["T/L PT", formatDate(row.ptDeadline)], ["Días de anticipación para T/L PT", text(leadDays(row.date, row.ptDeadline))],
    ["Umbral de últimos cupos", row.threshold],
  ];
  return (
    <Panel title="Datos de la salida" subtitle="Producto completa los datos operativos desde el Consolidado."
      actions={can("operations.write", role) && <EditDataButton row={row} deadlines={deadlines} canEditState={can("operations.state", role)} />}>
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-b-2xl border-t border-mt-border bg-mt-border">
        {fields.map(([label, value]) => (
          <div key={label} className="min-w-0 bg-white px-3 py-2">
            <dt className="text-xs text-mt-muted">{label}</dt>
            <dd className="text-sm font-[650] text-mt-ink wrap-anywhere">{value}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}
