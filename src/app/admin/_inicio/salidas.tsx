import Link from "next/link";
import type { BoardGroup, BoardRow } from "../../../lib/content/board";
import { formatMtpe } from "../../../lib/content/mtpe";
import { InlineEdit } from "./edicion";

const columns = [
  "Programa", "Destino", "Salida", "Retiro", "Precio desde", "Precio anterior",
  "Cupo y revisión", "Últimas plazas", "Promoción", "Estado",
];
const price = new Intl.NumberFormat("es-PE", { style: "currency", currency: "USD", currencyDisplay: "code" });
const date = new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeZone: "UTC" });
const states = { borrador: "Borrador", publicado: "Publicada", retirado: "Retirada" };
const stateOptions = Object.entries(states);
type Editable = { canEdit?: boolean; promotions?: [string, string][] };

function DateLabel({ value }: { value: string }) {
  return <time dateTime={value}>{date.format(new Date(`${value}T00:00:00Z`))}</time>;
}

function DepartureTable({ rows, canEdit, promotions }: { rows: BoardRow[] } & Editable) {
  return (
    <table aria-label="Salidas" role="table" className="block w-full text-left text-sm xl:table xl:table-fixed">
      <thead role="rowgroup" className="hidden bg-cms-page xl:table-header-group">
        <tr role="row">
          {columns.map((label) => <th key={label} role="columnheader" scope="col" className="p-2">{label}</th>)}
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
            <DateLabel key="retirement" value={row.retirementDate} />,
            canEdit ? <InlineEdit row={row} name={name} field="priceDouble" label={columns[4]}>{double}</InlineEdit> : double,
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
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function DepartureList({ results, canEdit, promotions }: { results: BoardGroup[] | BoardRow[] } & Editable) {
  if (!results.length) return null;
  if ("rows" in results[0]) {
    return (results as BoardGroup[]).map(({ program, rows, minPrice }) => (
      <details key={program.id} open className="rounded-lg border border-cms-border bg-cms-surface">
        <summary className="min-h-11 cursor-pointer rounded-lg bg-cms-page p-2 wrap-anywhere focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cms-focus">
          <strong>{formatMtpe(program.mtpeCode)} · {program.title}</strong>
          {" · "}{rows.length} {rows.length === 1 ? "salida" : "salidas"} · desde {price.format(minPrice)}
        </summary>
        <DepartureTable rows={rows} canEdit={canEdit} promotions={promotions} />
      </details>
    ));
  }
  return <DepartureTable rows={results as BoardRow[]} canEdit={canEdit} promotions={promotions} />;
}
