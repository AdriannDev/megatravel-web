import type { BoardRow } from "../../../../../lib/content/board";
import { formatMtpe } from "../../../../../lib/content/mtpe";
import { returnDate } from "../../../../../lib/content/rules";
import { QuickAdd } from "../../../_inicio/alta";
import { InlineEdit } from "../../../_inicio/edicion";
const date = new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeZone: "UTC" });
const price = new Intl.NumberFormat("es-PE", { style: "currency", currency: "USD", currencyDisplay: "code" });
const states: [BoardRow["state"], string][] = [["borrador", "Borrador"], ["publicado", "Publicada"], ["retirado", "Retirada"]];
const formatDate = (value: string) => date.format(new Date(`${value}T00:00:00Z`));
export default function Departures({ rows, program, canEdit, promotions }: {
  rows: BoardRow[]; program: { days: number; mtpeCode: number }; canEdit: boolean; promotions: [string, string][];
}) {
  return <>{canEdit && <QuickAdd program={program} />}
  {!rows.length ? <p>{canEdit ? "No hay salidas en esta vista" : "Sin datos"}</p> : <ul className="grid gap-4">{rows.map((row) => {
    const name = `${formatMtpe(row.program.mtpeCode)}, ${formatDate(row.date)}`;
    const fields = [
      ["retirementLeadDays", "Días de anticipación para el retiro", row.retirementLeadDays],
      ["priceDouble", "Precio desde", price.format(row.priceDouble)],
      ["priceCondition", "Condición de precio", row.priceCondition],
      ["priority", "Prioridad en Destacados", row.priority ?? "—"],
      ["pricePrevious", "Precio anterior", row.pricePrevious === null ? "—" : price.format(row.pricePrevious)],
      ["quota", "Cupo", row.quota === 0 ? "0 · oculta en la web" : row.quota ?? "Sin informar"],
      ["lastSeats", "Últimas plazas", row.quota !== 0 && row.lastSeats ? "Sí" : "No"],
      ["promotion", "Promoción", row.promotion?.label ?? "—"],
      ["state", "Estado", states.find(([state]) => state === row.state)?.[1]],
    ] as const;
    return <li key={row.id} id={`salida-${row.id}`} tabIndex={-1} className="grid gap-2 rounded-lg border border-cms-border p-4 wrap-anywhere">
      <h3 className="font-semibold">Salida <time dateTime={row.date}>{formatDate(row.date)}</time></h3>
      <dl className="grid gap-2 md:grid-cols-3">
        <div><dt>Regreso</dt><dd>{formatDate(returnDate(row.date, program.days))}</dd></div>
        <div><dt>Retiro</dt><dd>{formatDate(row.retirementDate)}</dd></div>
        {fields.map(([field, label, value]) => <div key={field} className="min-w-0"><dt>{label}</dt><dd>
          {canEdit ? <InlineEdit row={row} field={field} name={name} label={label}
            options={field === "state" ? states : promotions}>{value}</InlineEdit> : value}
          {!canEdit && field === "quota" && row.quotaReview === "por_revisar" && <span className="block text-cms-warning">Por revisar</span>}
        </dd></div>)}
      </dl>
    </li>;
  })}</ul>}</>;
}
