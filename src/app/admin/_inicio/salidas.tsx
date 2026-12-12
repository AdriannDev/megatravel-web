"use client";

import Link from "next/link";
import { useState } from "react";
import type { BoardGroup, BoardRow } from "../../../lib/content/board";
import { formatMtpe } from "../../../lib/content/mtpe";
import { DuplicateDeparture } from "./alta";
import { InlineEdit, secondary } from "./edicion";
import { BatchDialog, batchActions, type BatchAction } from "./lote";

const columns = [
  "Programa", "Destino", "Salida", "Retiro", "Precio desde", "Precio anterior",
  "Cupo y revisión", "Últimas plazas", "Promoción", "Estado",
];
const price = new Intl.NumberFormat("es-PE", { style: "currency", currency: "USD", currencyDisplay: "code" });
const date = new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeZone: "UTC" });
const states = { borrador: "Borrador", publicado: "Publicada", retirado: "Retirada" };
const stateOptions = Object.entries(states);
type Editable = { canEdit?: boolean; promotions?: [string, string][] };
type Selection = { ids: string[]; toggle: (id: string) => void; retire: (row: BoardRow) => void };

function DateLabel({ value }: { value: string }) {
  return <time dateTime={value}>{date.format(new Date(`${value}T00:00:00Z`))}</time>;
}

function DepartureTable({ rows, canEdit, promotions, selection }: { rows: BoardRow[]; selection?: Selection } & Editable) {
  return (
    <table aria-label="Salidas" role="table" className="block w-full text-left text-sm xl:table xl:table-fixed">
      <thead role="rowgroup" className="hidden bg-cms-page xl:table-header-group">
        <tr role="row">
          {selection && <th scope="col" className="w-12"><span className="sr-only">Selección</span></th>}
          {columns.map((label) => <th key={label} role="columnheader" scope="col" className="p-2">{label}</th>)}
          {selection && <th scope="col" className="w-32 p-2">Acciones</th>}
        </tr>
      </thead>
      <tbody role="rowgroup" className="grid gap-2 xl:table-row-group">
        {rows.map((row) => {
          const name = `${formatMtpe(row.program.mtpeCode)}, ${date.format(new Date(`${row.date}T00:00:00Z`))}`;
          const double = <strong>{price.format(row.priceDouble)}</strong>;
          const previous = row.pricePrevious === null ? "—" : price.format(row.pricePrevious);
          const quota = row.quota === 0 ? "0 · oculta en la web" : row.quota ?? "Sin informar";
          const lastSeats = row.quota !== 0 && row.lastSeats ? "Sí" : "No";
          const promotion = row.promotion?.label ?? "—";
          const state = states[row.state];
          const values = [
            <Link key="program" href={`/admin/programas/${row.program.id}`} prefetch={false}
              className="flex min-h-11 min-w-11 flex-col justify-center hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cms-focus">
              <strong>{formatMtpe(row.program.mtpeCode)}</strong>
              {row.program.title}
            </Link>,
            row.program.zone ?? "—",
            <DateLabel key="departure" value={row.date} />,
            <div key="retirement" className="grid gap-1">
              <DateLabel value={row.retirementDate} />
              {canEdit ? <InlineEdit row={row} name={name} field="retirementLeadDays" label="Días de anticipación para el retiro">
                {row.retirementLeadDays} días de anticipación</InlineEdit> : <span>{row.retirementLeadDays} días de anticipación</span>}
            </div>,
            <div key="price" className="grid gap-1">
              {canEdit ? <>
                <InlineEdit row={row} name={name} field="priceDouble" label={columns[4]}>{double}</InlineEdit>
                <InlineEdit row={row} name={name} field="priceCondition" label="Condición de precio">{row.priceCondition}</InlineEdit>
                <InlineEdit row={row} name={name} field="priority" label="Prioridad en Destacados">Prioridad {row.priority ?? "—"}</InlineEdit>
              </> : <>{double}<span>{row.priceCondition}</span><span>Prioridad {row.priority ?? "—"}</span></>}
            </div>,
            canEdit ? <InlineEdit row={row} name={name} field="pricePrevious" label={columns[5]}>{previous}</InlineEdit> : previous,
            <>
              {canEdit ? <InlineEdit row={row} name={name} field="quota" label="Cupo">{quota}</InlineEdit> : quota}
              {!canEdit && row.quotaReview === "por_revisar" && <span className="block text-cms-warning">Por revisar</span>}
            </>,
            canEdit ? <InlineEdit row={row} name={name} field="lastSeats" label={columns[7]}>{lastSeats}</InlineEdit> : lastSeats,
            canEdit ? <InlineEdit row={row} name={name} field="promotion" label={columns[8]} options={promotions}>{promotion}</InlineEdit> : promotion,
            canEdit ? <InlineEdit row={row} name={name} field="state" label={columns[9]} options={stateOptions}>{state}</InlineEdit> : state,
          ];
          return (
            <tr key={row.id} role="row"
              className="grid grid-cols-2 items-start gap-2 rounded-lg border-t border-cms-border bg-cms-surface p-4 xl:table-row">
              {selection && <td role="cell" className="col-span-2 align-top"><label className="flex size-11 items-center justify-center">
                <input type="checkbox" aria-label={`Seleccionar ${name}`} checked={selection.ids.includes(row.id)} onChange={() => selection.toggle(row.id)} />
              </label></td>}
              {columns.map((label, index) => (
                <td key={label} role="cell"
                  className={`min-w-0 wrap-anywhere xl:p-2 xl:align-top ${index === 0 ? "col-span-2" : index === 2 ? "hidden xl:table-cell" : ""}`}>
                  {index === 0 ? (
                    <div className="grid gap-2">
                      {values[0]}
                      <span className="text-cms-muted xl:hidden">Salida <DateLabel value={row.date} /></span>
                    </div>
                  ) : (
                    <>
                      <span className="block font-semibold text-cms-muted xl:hidden">{label}</span>
                      {values[index]}
                    </>
                  )}
                </td>
              ))}
              {selection && <td role="cell" className="col-span-2 xl:p-2"><div className="flex flex-wrap items-start gap-2">
                <Link href={`/admin/programas/${row.program.id}#bloque-2`} aria-label={`Editar ${name}`} prefetch={false} className={`${secondary} inline-flex items-center`}>Editar</Link>
                <DuplicateDeparture row={row} name={name} />
                {row.state !== "retirado" && <button type="button" aria-label={`Retirar ${name}`} className={secondary} onClick={() => selection.retire(row)}>Retirar</button>}
              </div></td>}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function DepartureList({ results, canEdit, promotions = [], canDelete, currentRows }: {
  results: BoardGroup[] | BoardRow[]; currentRows?: BoardRow[]; canDelete?: boolean;
} & Editable) {
  const [ids, setIds] = useState<string[]>([]), [dialog, setDialog] = useState<{ action: BatchAction; rows: BoardRow[] } | null>(null);
  const [status, setStatus] = useState("");
  const rows = results.flatMap((result) => "rows" in result ? result.rows : [result]);
  const selected = rows.filter((row) => ids.includes(row.id));
  const allSelected = rows.length > 0 && selected.length === rows.length;
  const selection = canEdit ? { ids, toggle: (id: string) => setIds(ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]),
    retire: (row: BoardRow) => setDialog({ action: "Retirar", rows: [row] }) } : undefined;
  return <>
    {canEdit && rows.length > 0 && <label className="flex min-h-11 items-center gap-2">
      <input id="seleccionar-salidas" type="checkbox" checked={allSelected} onChange={() => setIds(allSelected ? [] : rows.map(({ id }) => id))} />
      Seleccionar todo
    </label>}
    {canEdit && selected.length > 0 && <div className="flex flex-wrap items-center gap-2 rounded-lg border border-cms-border bg-cms-surface p-2">
      <p role="status" className="w-full">{selected.length} salidas seleccionadas</p>
      {batchActions.filter((action) => action !== "Eliminar" || canDelete).map((action) =>
        <button key={action} type="button" className={secondary} onClick={() => setDialog({ action, rows: selected })}>{action}</button>)}
      <button type="button" className={secondary} onClick={clearSelection}>Limpiar selección</button>
    </div>}
    {status && <p role="status">{status}</p>}
    {results[0] && "rows" in results[0] ? (results as BoardGroup[]).map(({ program, rows, minPrice }) => (
      <details key={program.id} open className="rounded-lg border border-cms-border bg-cms-surface">
        <summary className="min-h-11 cursor-pointer rounded-lg bg-cms-page p-2 wrap-anywhere focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cms-focus">
          <strong>{formatMtpe(program.mtpeCode)} · {program.title}</strong>
          {" · "}{rows.length} {rows.length === 1 ? "salida" : "salidas"} · desde {price.format(minPrice)}
        </summary>
        <DepartureTable rows={rows} canEdit={canEdit} promotions={promotions} selection={selection} />
      </details>
    )) : rows.length > 0 && <DepartureTable rows={rows} canEdit={canEdit} promotions={promotions} selection={selection} />}
    {dialog && <BatchDialog {...dialog} promotions={promotions} currentRows={currentRows ?? rows} close={(saved) => {
      setDialog(null);
      if (!saved) return;
      clearSelection(); setStatus(`${dialog.action} · ${dialog.rows.length} salidas actualizadas`);
    }} />}
  </>;
  function clearSelection() {
    (document.getElementById("seleccionar-salidas") ?? document.getElementById("salidas-panel"))?.focus(); setIds([]);
  }
}
