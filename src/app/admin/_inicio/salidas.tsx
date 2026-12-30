"use client";

import { ChevronDown, ChevronRight, SquarePen } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import type { BoardGroup, BoardRow } from "../../../lib/content/board";
import { formatShortDate, formatUsd } from "../../../lib/content/format";
import { formatMtpe } from "../../../lib/content/mtpe";
import { returnDate } from "../../../lib/content/rules";
import { StatePill } from "../_ui/state-pill";
import { DuplicateDeparture } from "./alta";
import { InlineEdit } from "./edicion";
import { BatchBar } from "./lote";

export type Can = { edit: boolean; quota: boolean; promote: boolean; remove: boolean };
type Grid = { can: Can; promotions: [string, string][]; today: string };

const STATES: [string, string][] = [["borrador", "Borrador"], ["publicado", "Publicado"], ["retirado", "Retirado"]];
const th = "px-3 py-3 text-xs font-bold tracking-wider whitespace-nowrap uppercase";
const td = "px-3 py-1.5 whitespace-nowrap align-middle";
const SELECT_WIDTH = "3.25rem";
const DAY = 86_400_000;
const nameOf = (row: BoardRow) => `${formatMtpe(row.program.mtpeCode)}, ${formatShortDate(row.date)}`;
const isClosed = (row: BoardRow) => row.opState === "cerrada" || row.opState === "anulada";

function Editable({ allowed, children, ...props }: { allowed: boolean; children: ReactNode } & Omit<Parameters<typeof InlineEdit>[0], "children">) {
  return allowed ? <InlineEdit {...props}>{children}</InlineEdit> : <div className="flex min-h-11 items-center px-3">{children}</div>;
}

function Row({ row, can, promotions, today, selected, toggle }: Grid & { row: BoardRow; selected?: boolean; toggle?: () => void }) {
  const name = nameOf(row);
  const days = Math.round((Date.parse(row.retirementDate) - Date.parse(today)) / DAY);
  const expiring = row.state === "publicado" && days >= 0 && days <= 7;
  const low = row.quota <= row.lastSeatsThreshold;
  const flame = <span className={`inline-flex min-h-8 items-center gap-1 rounded-full border px-2.5 text-xs font-bold ${
    row.lastSeats ? "border-orange-300 bg-mt-orange-soft text-mt-orange-ink" : "border-mt-border text-mt-secondary"}`}>
    {row.lastSeats ? (row.lastSeatsSource === "forced" ? "Activo" : "Auto") : "Off"}
  </span>;
  return (
    <tr className="mt-excel-data-row" data-selected={selected || undefined}>
      {toggle && <td className="mt-excel-frozen w-13 min-w-13 p-0">
        <label className="grid min-h-11 cursor-pointer place-items-center">
          <input type="checkbox" className="size-4 cursor-pointer accent-mt-blue" aria-label={`Seleccionar ${name}`} checked={selected} onChange={toggle} />
        </label>
      </td>}
      <td className={`${td} mt-excel-frozen mt-excel-frozen-edge`} style={toggle ? { insetInlineStart: SELECT_WIDTH } : undefined}>
        <Link href={`/admin/programas/${row.program.id}`} prefetch={false} aria-label={`Abrir ficha de ${formatMtpe(row.program.mtpeCode)}`}
          className="inline-flex min-h-11 items-center">
          <span className="rounded-md bg-mt-blue-soft px-2 py-1 font-mono text-xs font-bold text-mt-blue transition-colors hover:bg-mt-blue hover:text-white">
            {formatMtpe(row.program.mtpeCode)}
          </span>
        </Link>
      </td>
      <td className={`${td} max-w-72 min-w-56 whitespace-normal`}>
        <Link href={`/admin/programas/${row.program.id}`} prefetch={false}
          className="relative block font-semibold text-mt-ink after:absolute after:inset-x-0 after:-bottom-4 after:-top-2 hover:text-mt-blue">
          <span className="line-clamp-1">{row.program.title}</span>
        </Link>
        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-mt-secondary">
          {row.program.destination && <>
            <span title={row.program.destination} className="relative min-w-0 truncate">{row.program.destination}</span>
            <span aria-hidden="true">·</span>
          </>}
          <span className="shrink-0 font-semibold text-mt-blue">{row.program.days}D / {row.program.nights}N</span>
        </p>
      </td>
      <td className={td}>
        <p className="font-semibold text-mt-ink"><time dateTime={row.date}>{formatShortDate(row.date)}</time></p>
        <p className="text-xs text-mt-secondary">Reg. {formatShortDate(returnDate(row.date, row.program.days))}</p>
      </td>
      <td className="p-0.5">
        <Editable allowed={can.edit} row={row} name={name} field="priceDouble" label="Precio desde">
          <strong className="text-mt-ink">{formatUsd(row.priceDouble)}</strong>
        </Editable>
      </td>
      <td className="p-0.5">
        <Editable allowed={can.edit} row={row} name={name} field="pricePrevious" label="Precio anterior">
          {row.pricePrevious === null ? <span className="text-xs text-mt-secondary">—</span>
            : <span className="text-xs text-mt-secondary line-through">{formatUsd(row.pricePrevious)}</span>}
        </Editable>
      </td>
      <td className="p-0.5">
        <Editable allowed={can.quota} row={row} name={name} field="quota" label="Disponibles">
          {row.quota === 0 ? <StatePill state="agotada" />
            : <span className={`text-xs font-bold ${low ? "text-mt-orange-ink" : "text-emerald-800"}`}>{row.quota} cupos</span>}
        </Editable>
      </td>
      <td className={td}>
        {can.edit ? <InlineEdit row={row} name={name} field="lastSeats" label="Últimos cupos">{null}</InlineEdit> : flame}
      </td>
      <td className="p-0.5">
        <Editable allowed={can.promote} row={row} name={name} field="promotion" label="Promoción" options={promotions}>
          {row.promotion ? <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-mt-secondary">
            <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: row.promotion.color }} aria-hidden="true" />
            {row.promotion.label}
          </span> : <span className="text-xs text-mt-secondary">Sin promo</span>}
        </Editable>
      </td>
      <td className={td}>
        <span className="flex items-center gap-1.5">
          <span className={`text-xs ${expiring ? "font-bold text-mt-orange-ink" : "font-medium text-mt-secondary"}`}>{formatShortDate(row.retirementDate)}</span>
          {expiring && <span className="rounded border border-orange-200 bg-mt-orange-soft px-1.5 py-0.5 text-xs font-bold text-mt-orange-ink">
            {days === 0 ? "Hoy" : `${days}d`}
          </span>}
        </span>
      </td>
      <td className="p-0.5">
        <div className="flex items-center gap-1.5">
          <Editable allowed={can.edit} row={row} name={name} field="state" label="Estado" options={STATES}>
            <StatePill state={row.state} />
          </Editable>
          {isClosed(row) && <StatePill state="cerrada" className="me-2" />}
        </div>
      </td>
      {can.edit && <td className={`${td} text-right`}>
        <span className="inline-flex items-center gap-1">
          <Link href={`/admin/programas/${row.program.id}?seccion=departures#salida-${row.id}`} prefetch={false}
            aria-label={`Editar programa y fechas de ${name}`}
            className="grid min-h-11 min-w-11 place-items-center rounded-lg text-mt-secondary transition-colors hover:bg-mt-blue-soft hover:text-mt-blue">
            <SquarePen className="size-4" aria-hidden="true" />
          </Link>
          <DuplicateDeparture row={row} name={name} />
        </span>
      </td>}
    </tr>
  );
}

/** «Estilo Excel» grid of Salidas y cupos (spec 018 UX3, R9): frozen selection and MTPE, flat or grouped by MTPE. */
export function DepartureList({ results, can, promotions, today }: Grid & { results: BoardRow[] | BoardGroup[] }) {
  const [ids, setIds] = useState<string[]>([]);
  const [folded, setFolded] = useState<string[]>([]);
  const groups = results.length > 0 && "rows" in results[0] ? results as BoardGroup[] : null;
  const rows = groups ? groups.flatMap((group) => group.rows) : results as BoardRow[];
  const selecting = can.quota || can.edit;
  const selected = rows.filter((row) => ids.includes(row.id));
  const all = rows.length > 0 && selected.length === rows.length;
  const columns = 10 + (selecting ? 1 : 0) + (can.edit ? 1 : 0);
  const toggle = (id: string) => setIds(ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]);
  const row = (item: BoardRow) => <Row key={item.id} row={item} can={can} promotions={promotions} today={today}
    selected={ids.includes(item.id)} toggle={selecting ? () => toggle(item.id) : undefined} />;
  const pen = (allowed: boolean) => allowed && <span aria-hidden="true"> ✎</span>;

  return <>
    <div className="relative mt-excel-grid-frame overflow-x-auto" role="region" aria-label="Tabla de salidas y cupos" tabIndex={0}>
      <table className="mt-excel-grid w-full min-w-[1160px] text-left text-sm">
        <thead>
          <tr>
            {selecting && <th className="mt-excel-frozen w-13 min-w-13 p-0">
              <label className="grid min-h-11 cursor-pointer place-items-center">
                <input type="checkbox" className="size-4 cursor-pointer accent-mt-blue" aria-label="Seleccionar todas las salidas de la vista"
                  checked={all} disabled={!rows.length} onChange={() => setIds(all ? [] : rows.map(({ id }) => id))} />
              </label>
            </th>}
            <th className={`${th} mt-excel-frozen mt-excel-frozen-edge`} style={selecting ? { insetInlineStart: SELECT_WIDTH } : undefined}>MTPE</th>
            <th className={th}>Programa y destino</th>
            <th className={th}>Fecha salida</th>
            <th className={th}>Precio desde{pen(can.edit)}</th>
            <th className={th}>Anterior{pen(can.edit)}</th>
            <th className={th}>Disponibles{pen(can.quota)}</th>
            <th className={th}>Últ. cupos</th>
            <th className={th}>Promoción{pen(can.promote)}</th>
            <th className={th}>Retiro auto.</th>
            <th className={th}>Estado{pen(can.edit)}</th>
            {can.edit && <th className={`${th} text-right`}>Acciones</th>}
          </tr>
        </thead>
        <tbody>
          {!rows.length ? <tr>
            <td colSpan={columns} className="px-6 py-12 text-center text-sm text-mt-secondary">No hay salidas que coincidan con esta vista y filtros.</td>
          </tr> : groups ? groups.map(({ program, rows: items, minPrice }) => {
            const open = !folded.includes(program.id);
            return <GroupRows key={program.id} open={open} columns={columns} program={program} count={items.length} minPrice={minPrice}
              toggle={() => setFolded(open ? [...folded, program.id] : folded.filter((id) => id !== program.id))}>
              {open && items.map(row)}
            </GroupRows>;
          }) : rows.map(row)}
        </tbody>
      </table>
    </div>
    {selected.length > 0 && <BatchBar rows={selected} promotions={promotions} clear={() => setIds([])} can={can} />}
  </>;
}

function GroupRows({ program, count, minPrice, open, columns, toggle, children }: {
  program: BoardGroup["program"]; count: number; minPrice: number; open: boolean; columns: number; toggle: () => void; children: ReactNode;
}) {
  const Chevron = open ? ChevronDown : ChevronRight;
  return <>
    <tr className="mt-excel-group-row bg-mt-blue-soft">
      <td colSpan={columns} className="px-2 py-1">
        <div className="sticky start-2 flex w-max max-w-[calc(100vw-4rem)] flex-wrap items-center gap-x-3 gap-y-1">
          <button type="button" aria-expanded={open} onClick={toggle} className="flex min-h-11 cursor-pointer flex-wrap items-center gap-2.5 rounded-lg px-2 text-left">
            <Chevron className="size-4 text-mt-blue" aria-hidden="true" />
            <span className="rounded bg-mt-blue px-2 py-0.5 font-mono text-xs font-bold text-white">{formatMtpe(program.mtpeCode)}</span>
            <span className="font-heading text-sm font-bold text-mt-ink">{program.title}</span>
            {program.destination && <span title={program.destination} className="max-w-56 truncate text-xs text-mt-secondary">· {program.destination}</span>}
            <span className="rounded-full border border-mt-border-strong bg-white px-2 py-0.5 text-xs font-semibold text-mt-blue">
              {count} {count === 1 ? "salida" : "salidas"} · desde {formatUsd(minPrice)}
            </span>
          </button>
          <Link href={`/admin/programas/${program.id}`} prefetch={false} className="inline-flex min-h-11 items-center px-2 text-xs font-bold text-mt-blue hover:underline">
            Editar ficha completa →
          </Link>
        </div>
      </td>
    </tr>
    {children}
  </>;
}
