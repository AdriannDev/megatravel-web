"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import type { BoardRow } from "../../../../../lib/content/board";
import type { Confirmation } from "../../../../../lib/content/delete";
import { formatShortDate, formatUsd } from "../../../../../lib/content/format";
import { formatMtpe } from "../../../../../lib/content/mtpe";
import { returnDate } from "../../../../../lib/content/rules";
import { QuickAdd } from "../../../_inicio/alta";
import { InlineEdit, report } from "../../../_inicio/edicion";
import { ConfirmDelete } from "../../../_ui/confirm-delete";
import { StatePill } from "../../../_ui/state-pill";
import { deleteDeparturesAction, previewDeleteDeparturesAction } from "../../../salidas/actions";

/** What the role can do in section 2 (brechas §5): Reservas only changes the quota; removing is Administrador only. */
export type DepartureCan = { edit: boolean; quota: boolean; promote: boolean; publish: boolean; remove: boolean };

const STATES: [string, string][] = [["borrador", "Borrador"], ["publicado", "Publicado"], ["retirado", "Retirado"]];
const th = "px-3 py-3 text-xs font-bold tracking-wider whitespace-nowrap uppercase";
const td = "px-3 py-1.5 whitespace-nowrap align-middle";
const isClosed = (row: BoardRow) => row.opState === "cerrada" || row.opState === "anulada";

function Cell({ allowed, children, ...props }: { allowed: boolean; children: ReactNode } & Omit<Parameters<typeof InlineEdit>[0], "children">) {
  return <td className="p-0.5">{allowed ? <InlineEdit {...props}>{children}</InlineEdit>
    : <div className="flex min-h-11 items-center px-3">{children}</div>}</td>;
}

function Remove({ row, name }: { row: BoardRow; name: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const targets = [{ id: row.id, version: row.version }];
  return <>
    <button type="button" aria-label={`Quitar salida ${name}`} onClick={() => setOpen(true)}
      className="grid min-h-11 min-w-11 place-items-center rounded-lg text-mt-secondary transition-colors hover:bg-rose-50 hover:text-rose-700">
      <Trash2 className="size-4" aria-hidden="true" /></button>
    {open && <ConfirmDelete title={`¿Quitar la salida del ${formatShortDate(row.date)}?`} description="Se elimina la salida con su historial de cupos."
      confirmLabel="Eliminar salida" onClose={() => setOpen(false)}
      preview={() => previewDeleteDeparturesAction(targets) as Promise<Confirmation | { error: string }>}
      confirm={(confirmation) => deleteDeparturesAction(targets, confirmation)}
      onDeleted={() => { report({}, () => router.refresh(), "Salida eliminada"); setOpen(false); }} />}
  </>;
}

function Row({ row, days, can, promotions }: { row: BoardRow; days: number; can: DepartureCan; promotions: [string, string][] }) {
  const name = `${formatMtpe(row.program.mtpeCode)}, ${formatShortDate(row.date)}`;
  const low = row.quota <= row.lastSeatsThreshold;
  const muted = (text: ReactNode) => <span className="text-xs text-mt-secondary">{text}</span>;
  return <tr id={`salida-${row.id}`} tabIndex={-1} className="mt-excel-data-row scroll-mt-48">
    <td className={`${td} mt-excel-frozen mt-excel-frozen-edge`}>
      <p className="font-semibold text-mt-ink"><time dateTime={row.date}>{formatShortDate(row.date)}</time></p>
      <p className="text-xs text-mt-secondary">Reg. {formatShortDate(returnDate(row.date, days))}</p>
    </td>
    <Cell allowed={can.edit} row={row} name={name} field="priceDouble" label="Precio USD">
      <strong className="text-mt-ink">{formatUsd(row.priceDouble)}</strong></Cell>
    <Cell allowed={can.edit} row={row} name={name} field="pricePrevious" label="Precio anterior">
      {row.pricePrevious === null ? muted("—") : <span className="text-xs text-mt-secondary line-through">{formatUsd(row.pricePrevious)}</span>}</Cell>
    <Cell allowed={can.quota} row={row} name={name} field="quota" label="Disponibles">
      {row.quota === 0 ? row.state === "borrador" ?
        <span className="text-xs font-bold text-mt-orange-ink">Sin cupo asignado</span> : <StatePill state="agotada" />
        : <span className={`text-xs font-bold ${low ? "text-mt-orange-ink" : "text-emerald-800"}`}>{row.quota} cupos</span>}</Cell>
    <td className={td}>{can.edit ? <InlineEdit row={row} name={name} field="lastSeats" label="Últimos cupos">{null}</InlineEdit>
      : muted(row.lastSeats ? (row.lastSeatsSource === "forced" ? "Activo" : "Auto") : "Off")}</td>
    <Cell allowed={can.promote} row={row} name={name} field="promotion" label="Promoción" options={promotions}>
      {row.promotion ? <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-mt-secondary">
        <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: row.promotion.color }} aria-hidden="true" />
        {row.promotion.label}</span> : muted("Sin promo")}</Cell>
    <Cell allowed={can.edit} row={row} name={name} field="priceCondition" label="Condición">
      <span className="block max-w-48 truncate text-xs text-mt-secondary">{row.priceCondition}</span></Cell>
    <Cell allowed={can.edit} row={row} name={name} field="priority" label="Prioridad">{muted(row.priority ?? "—")}</Cell>
    <Cell allowed={can.edit} row={row} name={name} field="retirementLeadDays" label="Días de retiro">{muted(`${row.retirementLeadDays} d`)}</Cell>
    <td className={td}>{muted(formatShortDate(row.retirementDate))}</td>
    <td className="p-0.5"><div className="flex items-center gap-1.5">
      {can.edit ? <InlineEdit row={row} name={name} field="state" label="Estado" options={STATES}><StatePill state={row.state} /></InlineEdit>
        : <div className="flex min-h-11 items-center px-3"><StatePill state={row.state} /></div>}
      {isClosed(row) && <StatePill state="cerrada" className="me-2" />}
    </div></td>
    {can.remove && <td className={`${td} text-right`}><Remove row={row} name={name} /></td>}
  </tr>;
}

/** Section 2 «Salidas y cupos»: «estilo Excel» grid of the program's departures (spec 018 D3, R3, R4, R9); no origin column. */
export default function Departures({ rows, program, can, promotions }: {
  rows: BoardRow[]; program: { days: number; mtpeCode: number }; can: DepartureCan; promotions: [string, string][];
}) {
  const columns = ["Precio USD", "Anterior", "Disponibles", "Últ. cupos", "Promoción", "Condición", "Prioridad", "Días ret.", "Retiro auto.", "Estado"];
  return <div className="grid min-w-0 gap-4">
    {can.edit && <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-orange-200 bg-mt-orange-soft p-4">
      <p className="max-w-prose text-xs text-mt-secondary">Añade una o varias fechas con precio, cupos, promoción, condición, prioridad y días de retiro por fecha.</p>
      <QuickAdd program={program} promotions={can.promote ? promotions : []} canPublish={can.publish} />
    </div>}
    {!rows.length ? <p className="rounded-2xl border border-dashed border-mt-border-strong p-6 text-center text-sm text-mt-secondary">
      Este programa aún no tiene salidas.</p>
      : <div className="relative mt-excel-grid-frame overflow-x-auto rounded-xl border border-mt-border" role="region" aria-label="Tabla de salidas del programa" tabIndex={0}>
        <table className="mt-excel-grid w-full text-left text-sm">
          <thead className="text-mt-secondary"><tr>
            <th scope="col" className={`${th} mt-excel-frozen mt-excel-frozen-edge`}>Salida / Regreso</th>
            {columns.map((column) => <th key={column} scope="col" className={th}>{column}</th>)}
            {can.remove && <th scope="col" className={`${th} text-right`}>Quitar</th>}
          </tr></thead>
          <tbody>{rows.map((row) => <Row key={row.id} row={row} days={program.days} can={can} promotions={promotions} />)}</tbody>
        </table>
      </div>}
  </div>;
}
