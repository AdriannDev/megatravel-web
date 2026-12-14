import { ChevronRight, Filter } from "lucide-react";
import Link from "next/link";
import type { listAdminAudit, listAdminAuditOptions } from "@/lib/admin/audit";
import { buttonPrimary, buttonSecondary, field, pill } from "../../_ui/styles";

export const historyUrl = "/admin/administracion?pestana=historial";

type Props = {
  history: Awaited<ReturnType<typeof listAdminAudit>>;
  options: Awaited<ReturnType<typeof listAdminAuditOptions>>;
  filters: URLSearchParams;
};

const dateTime = new Intl.DateTimeFormat("es-PE", {
  day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "America/Lima",
});

export function AuditHistory({ history, options, filters }: Props) {
  const next = new URLSearchParams(filters);
  next.delete("cursor");
  const empty = next.size ? "No hay cambios para estos filtros" : "Aún no hay cambios registrados";
  if (history.nextCursor) next.set("cursor", history.nextCursor);
  const { desde, hasta, responsable, accion, registro } = Object.fromEntries(filters);
  return <>
    <form key={filters.toString()} action="/admin/administracion#resultados" method="get"
      className="grid grid-cols-[10rem_10rem_1fr_1fr_1fr] gap-3 rounded-2xl border border-mt-border bg-white p-5 text-xs font-bold text-mt-secondary [&>label]:grid [&>label]:min-w-0 [&>label]:gap-1.5">
      <input type="hidden" name="pestana" value="historial" />
      <label>Desde<input type="date" name="desde" className={field} defaultValue={desde} /></label>
      <label>Hasta<input type="date" name="hasta" className={field} defaultValue={hasta} /></label>
      <label>Responsable<select name="responsable" className={field} defaultValue={responsable}>
        <option value="">Todos</option>
        {options.actors.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
      </select></label>
      <label>Acción<select name="accion" className={field} defaultValue={accion}>
        <option value="">Todas</option>
        {options.actions.map(action => <option key={action}>{action}</option>)}
      </select></label>
      <label>Registro<input type="search" name="registro" className={field} defaultValue={registro} placeholder="Ej. MTPE" /></label>
      <div className="col-span-full flex justify-end gap-2">
        <a href={historyUrl + "#resultados"} className={buttonSecondary}>Limpiar filtros</a>
        <button type="submit" className={buttonPrimary}><Filter className="size-4" aria-hidden="true" />Aplicar filtros</button>
      </div>
    </form>
    <section id="resultados" tabIndex={-1} autoFocus={filters.size > 0} aria-label={`Historial de cambios (${history.total})`}
      className="overflow-hidden rounded-2xl border border-mt-border bg-white focus-visible:outline-2 focus-visible:outline-mt-blue">
      {history.items.length === 0 ? <p role="status" className="p-8 text-center text-sm text-mt-secondary">{empty}</p> :
        <table className="w-full table-fixed text-left text-xs wrap-anywhere text-mt-ink [&_td]:px-4 [&_td]:py-3 [&_th]:px-4 [&_th]:py-3">
          <caption className="sr-only">Historial de cambios</caption>
          <thead className="border-b border-mt-border bg-mt-canvas text-mt-secondary uppercase">
            <tr><th className="w-40">Fecha/Hora</th><th>Registro</th><th>Acción</th><th>Responsable</th><th className="w-1/4">Detalle</th></tr>
          </thead>
          <tbody className="divide-y divide-mt-border">
            {history.items.map(row => <tr key={row.key} className="hover:bg-mt-canvas">
              <td><time dateTime={row.timestamp}>{dateTime.format(new Date(row.timestamp))}</time></td>
              <td className="font-bold">{row.record}</td>
              <td><span className={`${pill} max-w-full border-mt-border bg-mt-blue-soft whitespace-normal! text-mt-blue`}>{row.action}</span></td>
              <td>{row.actor}</td><td>{row.summary || "—"}</td>
            </tr>)}
          </tbody>
        </table>}
      {history.nextCursor && <div className="flex justify-end border-t border-mt-border p-3">
        <Link className={buttonSecondary} href={`${historyUrl}&${next}#resultados`}>Siguiente<ChevronRight className="size-4" aria-hidden="true" /></Link>
      </div>}
    </section>
  </>;
}
