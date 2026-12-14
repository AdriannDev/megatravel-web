import Link from "next/link";
import { formatShortDate } from "../../../../lib/content/format";
import type { AlertItem } from "../../../../lib/operations/alert-list";
import { AlertLevelBadge, alertLevels } from "./alert-level";

// Spec 019: «Plazos por salida» of Alertas and «Prioridades comerciales» of the Dashboard
// (operaciones-next/components/operations-views.tsx `AlertTable`), on the 018 `.mt-excel-*` grid.
const HEADERS = [
  "Programa / salida", "Tipo de programa", "Fecha límite", "Alerta",
  "Sillas vendidas", "Sillas garantizadas", "Sillas disponibles", "Gestión",
];
const TYPE_LABELS: Record<string, string> = { bloqueo: "Bloqueo", tarifa_publicada: "Tarifa publicada" };

const cell = "px-2.5 py-2 align-middle";
const meta = "mt-[3px] block text-xs text-mt-muted";

export function AlertTable({ rows, limit }: { rows: AlertItem[]; limit?: number }) {
  if (rows.length === 0) {
    return <p className="border-t border-mt-border px-3 py-[22px] text-center text-mt-muted">Sin plazos para mostrar en esta vista.</p>;
  }
  return (
    <div className="mt-excel-grid-frame max-h-[min(64vh,620px)] overflow-auto border-t border-mt-border" role="region" aria-label="Alertas por plazo" tabIndex={0}>
      <table className="mt-excel-grid w-full text-left text-xs text-mt-ink">
        <thead>
          <tr>
            {HEADERS.map((header) => (
              <th key={header} scope="col" className={`${cell} sticky top-0 z-10 text-xs font-bold uppercase tracking-[0.05em]`}>{header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.slice(0, limit).map((row) => (
            <tr key={row.key} className="mt-excel-data-row bg-white">
              {/* UX7: the link covers its whole cell (≥ 44 px tall), its text keeps the look. */}
              <td className={`${cell} relative`}>
                <Link href={`/admin/operaciones/salidas/${encodeURIComponent(row.departureId)}/plazos`} className="font-[690] text-mt-blue before:absolute before:inset-0 before:content-[''] hover:underline">{row.programName}</Link>
                <small className={meta}>{`${row.mtpe} · ${formatShortDate(row.date)}`}</small>
              </td>
              <td className={cell}>
                <span className="inline-flex min-h-[21px] items-center rounded-[5px] bg-mt-blue-soft px-1.5 py-0.5 text-xs font-bold text-mt-blue-dark">
                  {TYPE_LABELS[row.programType] ?? row.programType}
                </span>
              </td>
              <td className={cell}>
                {row.dueOn ? formatShortDate(row.dueOn) : "—"}
                <small className={meta}>{row.dueOn ? row.label : "T/L aéreo por definir"}</small>
              </td>
              <td className="h-px p-0"><AlertLevelBadge level={row.level} daysLeft={row.daysLeft} /></td>
              <td className={cell}>{row.sold}</td>
              <td className={cell}>{row.guaranteed}</td>
              <td className={cell}><strong>{row.available}</strong></td>
              <td className={cell}>{alertLevels[row.level].action}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
