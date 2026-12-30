"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, ChevronUp, Columns3, Download, ListFilter, Pencil, Plane, RotateCcw, Search, UsersRound } from "lucide-react";
import { Fragment, useEffect, useRef, useState, type ReactNode, type ToggleEvent } from "react";
import type { DeadlineView } from "../../../../../lib/operations/detail";
import type { OperationRow } from "../../../../../lib/operations/rows";
import { PageHeader } from "../../../_ui/page-header";
import { buttonSecondary, field } from "../../../_ui/styles";
import { useToast } from "../../../_ui/toast";
import { AlertLevelBadge } from "../../_ui/alert-level";
import { OperationEditor } from "../../_editors/operation-editor";
import { operationDeadlinesAction, saveConsolidatedColumnsAction } from "../actions";
import {
  COLUMNS, CSV_FILE_NAME, EMPTY_FILTERS, STATUS_CHOICES, STATUS_LABELS, TYPE_LABELS, activeFilterCount, airlineName, alertChoices,
  filterRows, footerTotals, formatDate, formatFare, formatMonth, groupStock, inOperation, monthStarts, sortRows, stockStats, tierChoices, tierKey, toCsv, zoneColor, zoneName,
  type Column, type ColumnId, type Filters, type Sort, type StatusFilter,
} from "./model";
import { StockDetail, StockSummary } from "./stock";

// Spec 019 «Consolidado» (operaciones-next/components/consolidated.tsx) on real rows; filters run in the client (D7),
// «Desde/Hasta» also go to the URL so the server reads past departures (D8).
const PATH = "/admin/operaciones/consolidado";
const ACTIONS_WIDTH = 96;
const labelClass = "grid min-w-0 gap-1 text-xs font-bold text-mt-secondary";
const fieldClass = `${field} !min-h-11 !rounded-[10px] !px-2 !text-xs`;
const detailPath = (id: string, view: string) => `/admin/operaciones/salidas/${encodeURIComponent(id)}/${view}`;

const badgeTones: Record<string, string> = {
  abierta: "bg-[#e5f7ed] text-[#14623d]", vendido: "bg-[#e8f0ff] text-[#0c4b9a]", bloqueo: "bg-[#e8f0ff] text-[#0c4b9a]",
  tarifa_publicada: "bg-[#f3edff] text-[#654182]", anulada: "bg-[#fde9ed] text-[#9d273c]", reduccion: "bg-[#fff0d4] text-[#754b08]",
};
function Badge({ tone, children }: { tone: string; children: ReactNode }) {
  return <span className={`inline-flex min-h-[21px] max-w-full items-center justify-center rounded-[5px] px-1.5 py-0.5 text-center text-xs/tight font-bold ${badgeTones[tone] ?? "bg-[#edf1f7] text-[#425571]"}`}>{children}</span>;
}

function SelectField({ label, value, onChange, choices, all }: {
  label: string; value: string; onChange: (value: string) => void; choices: readonly (readonly [string, string])[]; all: string;
}) {
  return (
    <label className={labelClass}>{label}
      <select className={fieldClass} value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">{all}</option>
        {choices.map(([key, name]) => <option key={key} value={key}>{name}</option>)}
      </select>
    </label>
  );
}

/** The cell of each column (the CSV keeps `column.value`). */
function cell(column: Column, row: OperationRow, today: string): ReactNode {
  switch (column.id) {
    case "code": return (
      <span className="flex items-center gap-1.5 font-semibold wrap-anywhere">
        <span className="h-[18px] w-[3px] shrink-0 rounded-[1px]" style={{ backgroundColor: zoneColor(zoneName(row)) }} aria-hidden="true" />{row.mtpe}
      </span>
    );
    case "name": return (
      <Link href={detailPath(row.departureId, "datos")} className="grid gap-0.5 text-mt-blue hover:underline">
        <strong className="font-bold">{row.programName}</strong>{row.route && <small className="text-xs font-medium text-mt-muted">{row.route}</small>}
      </Link>
    );
    case "airline": return <span className="wrap-anywhere">{airlineName(row)}</span>;
    case "type": return <Badge tone={row.type}>{TYPE_LABELS[row.type]}</Badge>;
    case "fare": return row.internalPrice === null ? "—" : (
      <span className="inline-flex items-center gap-1.5 font-semibold whitespace-nowrap">
        <Plane size={12} aria-hidden="true" className="shrink-0 text-mt-muted" /><span className="sr-only">Tarifa aérea: </span>{formatFare(row.internalPrice)}
      </span>
    );
    case "free": {
      const selling = inOperation(row, today);
      return <span title={selling ? undefined : "Saldo interno de una salida fuera de venta"}>
        <Badge tone={selling && row.available > 0 ? "abierta" : "neutral"}>{row.available}</Badge>
      </span>;
    }
    case "status": return <Badge tone={row.status}>{STATUS_LABELS[row.status]}</Badge>;
    case "pt":
    case "ptQty": return <span className="wrap-anywhere">{column.value(row)}</span>;
    default: return column.value(row);
  }
}

function download(csv: string) {
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = CSV_FILE_NAME;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function Consolidated({ rows: all, today, range, initialColumns, canEdit, canEditState, canSeePassengers }: {
  rows: OperationRow[];
  today: string;
  range: { from?: string; to?: string };
  initialColumns?: ColumnId[];
  canEdit: boolean;
  canEditState: boolean;
  canSeePassengers: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [filters, setFilters] = useState<Filters>(() => ({ ...EMPTY_FILTERS, from: range.from ?? "", to: range.to ?? "" }));
  const [sort, setSort] = useState<Sort>({ key: "date", direction: 1 });
  const [extraColumns, setExtraColumns] = useState<ColumnId[]>(initialColumns ?? []);
  const savedColumns = useRef(extraColumns);
  const [menu, setMenu] = useState<HTMLDetailsElement | null>(null);
  const [loadingId, setLoadingId] = useState<string>();
  const [editing, setEditing] = useState<{ row: OperationRow; deadlines: DeadlineView[] }>();

  function toggleMenu({ currentTarget }: ToggleEvent<HTMLDetailsElement>) {
    if (currentTarget.open) setMenu(currentTarget);
    else setMenu((open) => open === currentTarget ? null : open);
  }

  useEffect(() => {
    if (!menu) return;
    function close() {
      if (!menu?.open) return;
      menu.open = false;
      menu.querySelector("summary")?.focus();
    }
    function outside(event: MouseEvent) {
      if (!menu?.contains(event.target as Node)) close();
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") close();
    }
    document.addEventListener("click", outside, true);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("click", outside, true);
      document.removeEventListener("keydown", escape);
    };
  }, [menu]);

  async function toggleColumn(id: ColumnId, checked: boolean) {
    const next = checked ? [...extraColumns, id] : extraColumns.filter((item) => item !== id);
    setExtraColumns(next);
    const result = await saveConsolidatedColumnsAction(next).catch(() => null);
    if (result && !("error" in result)) {
      savedColumns.current = next;
      return;
    }
    const previous = savedColumns.current;
    setExtraColumns((current) => current === next ? previous : current);
    toast("No se pudieron guardar las columnas. Inténtalo de nuevo.", "warning");
  }

  const navigate = (next: Filters) => {
    const params = new URLSearchParams();
    if (next.from) params.set("desde", next.from);
    if (next.to) params.set("hasta", next.to);
    const query = params.toString();
    router.replace(query ? `${PATH}?${query}` : PATH, { scroll: false });
  };
  const change = (key: keyof Filters, value: string) => {
    const next = { ...filters, [key]: value };
    setFilters(next);
    if (key === "from" || key === "to") navigate(next);
  };
  const clear = () => {
    if (filters.from || filters.to) navigate(EMPTY_FILTERS);
    setFilters(EMPTY_FILTERS);
  };

  async function openEditor(row: OperationRow) {
    if (loadingId) return;
    setLoadingId(row.departureId);
    const result = await operationDeadlinesAction(row.departureId).catch(() => null);
    setLoadingId(undefined);
    if (result && "deadlines" in result) setEditing({ row, deadlines: result.deadlines });
    else toast("No se pudieron cargar los plazos de la salida. Inténtalo de nuevo.", "error");
  }

  const { scoped, rows: filtered } = filterRows(all, filters);
  const rows = sortRows(filtered, sort);
  const shown = COLUMNS.filter((column) => !column.optional || extraColumns.includes(column.id));
  const frozen = shown.slice(0, 3).map((column, index) => ({ id: column.id, start: shown.slice(0, index).reduce((sum, { width }) => sum + width, 0) }));
  const starts = sort.key === "date" ? monthStarts(rows) : new Set<string>();
  const totals = footerTotals(rows, today);
  const zoneStock = groupStock(rows, "zone", today);
  const airlineStock = groupStock(rows, "airline", today);
  const zones = [...new Set(all.map(zoneName))].sort((a, b) => a.localeCompare(b, "es"));
  const airlines = [...new Set(all.map(airlineName))].sort((a, b) => a.localeCompare(b, "es"));
  const tiers = new Set<string>(all.map(tierKey));
  const months = [...new Set(all.map(({ date }) => date.slice(0, 7)))].sort();
  const active = activeFilterCount(filters);
  const groupedStatus = filters.status === "available" ? "Disponibles" : filters.status === "closed-group" ? "Cerrados y anulados" : "";
  const hasActions = canEdit || canSeePassengers;
  const span = shown.length + (hasActions ? 1 : 0);
  const thClass = "sticky top-0 h-11 border-b border-mt-grid-heading-divider bg-mt-grid-header px-0 text-xs font-bold tracking-[0.05em] text-mt-muted uppercase";

  return (
    <>
      <PageHeader title="Consolidado de salidas" description="Consulta el catálogo y completa los datos operativos por salida."
        actions={<button type="button" className={buttonSecondary} onClick={() => download(toCsv(rows, shown))}>
          <Download className="size-4" aria-hidden="true" />Exportar CSV</button>} />

      <div>
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.92fr)] gap-3">
          <StockSummary totals={stockStats(scoped)} status={filters.status} onStatus={(value: StatusFilter) => change("status", value)} />
          <StockDetail title="Bloqueos por zona" dimension="Zona" breakdown={zoneStock} count={`${zoneStock.length} ${zoneStock.length === 1 ? "zona" : "zonas"}`} />
          <StockDetail title="Bloqueo por aerolínea" dimension="Aerolínea" breakdown={airlineStock} compactHeader
            count={`${airlineStock.length} ${airlineStock.length === 1 ? "aerolínea" : "aerolíneas"}`} />
        </div>
        {rows.length > 0 && <p id="stock-available-note" className="mt-1.5 text-xs text-mt-secondary">Los cupos disponibles corresponden a salidas en operación.</p>}
      </div>

      <section aria-label="Salidas" className="min-w-0 rounded-2xl border border-mt-border bg-white">
        <div className="flex flex-wrap items-end gap-2 border-b border-mt-border p-3">
          <label className={`${labelClass} flex-[1.6_1_212px]`}>Buscar
            <span className="relative block">
              <Search size={17} aria-hidden="true" className="pointer-events-none absolute start-2.5 top-1/2 -translate-y-1/2 text-mt-muted" />
              <input type="search" className={`${fieldClass} !ps-8`} value={filters.search} placeholder="Programa, MTPE o aerolínea"
                onChange={(event) => change("search", event.target.value)} />
            </span>
          </label>
          <div className="min-w-0 flex-[1_1_125px]"><SelectField label="Zona" value={filters.zone} onChange={(value) => change("zone", value)}
            choices={zones.map((name) => [name, name])} all="Todas las zonas" /></div>
          <div className="min-w-0 flex-[1_1_115px]"><SelectField label="Aerolínea" value={filters.airline} onChange={(value) => change("airline", value)}
            choices={airlines.map((name) => [name, name])} all="Todas" /></div>
          <div className="min-w-0 flex-[1_1_115px]"><SelectField label="Categoría" value={filters.tier} onChange={(value) => change("tier", value)}
            choices={tierChoices.filter(([key]) => tiers.has(key))} all="Todas" /></div>
          <div className="min-w-0 flex-[1_1_115px]"><SelectField label="Mes de salida" value={filters.month} onChange={(value) => change("month", value)}
            choices={months.map((key) => [key, formatMonth(key)])} all="Todos" /></div>
          <div className="min-w-0 flex-[1_1_115px]"><SelectField label="Estatus" value={groupedStatus ? "" : filters.status} onChange={(value) => change("status", value)}
            choices={STATUS_CHOICES} all="Todos" /></div>
          <div className="ms-auto flex flex-none gap-2">
            <details className="relative" onToggle={toggleMenu}>
              <summary className={`${buttonSecondary} list-none [&::-webkit-details-marker]:hidden`}><ListFilter className="size-4" aria-hidden="true" />Más filtros</summary>
              <div className="absolute end-0 top-[calc(100%+5px)] z-20 grid w-[232px] gap-2 rounded-[10px] border border-mt-border bg-white p-3 shadow-[0_8px_28px_#0a264627]">
                <SelectField label="Tipo" value={filters.type} onChange={(value) => change("type", value)} choices={Object.entries(TYPE_LABELS)} all="Todos" />
                <SelectField label="Alerta" value={filters.urgency} onChange={(value) => change("urgency", value)} choices={alertChoices} all="Todas" />
                <label className={labelClass}>Desde<input type="date" name="from" className={fieldClass} value={filters.from} onChange={(event) => change("from", event.target.value)} /></label>
                <label className={labelClass}>Hasta<input type="date" name="to" className={fieldClass} value={filters.to} onChange={(event) => change("to", event.target.value)} /></label>
                <SelectField label="Visibilidad web" value={filters.public} onChange={(value) => change("public", value)}
                  choices={[["visible", "Visible"], ["hidden", "Oculta"]]} all="Todas" />
              </div>
            </details>
            <details className="relative" onToggle={toggleMenu}>
              <summary className={`${buttonSecondary} list-none [&::-webkit-details-marker]:hidden`}><Columns3 className="size-4" aria-hidden="true" />Columnas</summary>
              <fieldset className="absolute end-0 top-[calc(100%+5px)] z-20 grid w-[212px] rounded-[10px] border border-mt-border bg-white p-3 shadow-[0_8px_28px_#0a264627]">
                <legend className="float-left mb-1 text-sm font-bold text-mt-ink">Columnas adicionales</legend>
                {COLUMNS.filter((column) => column.optional).map((column) => (
                  <label key={column.id} className="flex min-h-11 items-center gap-2 text-xs text-mt-ink">
                    <input type="checkbox" name={`column:${column.id}`} className="size-4 accent-mt-blue" checked={extraColumns.includes(column.id)}
                      onChange={(event) => toggleColumn(column.id, event.target.checked)} />
                    {column.label}
                  </label>
                ))}
              </fieldset>
            </details>
          </div>
        </div>

        <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-2.5 gap-y-1.5 px-3 py-1 text-xs text-mt-muted">
          <p aria-live="polite"><strong className="text-mt-ink">{`${rows.length} ${rows.length === 1 ? "salida" : "salidas"}`}</strong>{` de ${all.length}`}
            {active > 0 && <span className="text-mt-secondary">{` · ${active} ${active === 1 ? "filtro activo" : "filtros activos"}`}</span>}
            {groupedStatus && <span className="text-mt-secondary">{` · ${groupedStatus}`}</span>}
          </p>
          <button type="button" onClick={clear} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 text-xs font-bold text-mt-blue hover:bg-mt-blue-soft">
            <RotateCcw className="size-3.5" aria-hidden="true" />Limpiar filtros
          </button>
        </div>

        <div className="mt-excel-grid-frame max-h-[min(64vh,620px)] overflow-auto border-t border-mt-border" tabIndex={0} role="region" aria-label="Grilla de salidas">
          <table className="mt-excel-grid w-full table-fixed text-start text-xs text-mt-ink" aria-label="Consolidado de salidas">
            <colgroup>
              {shown.map((column) => <col key={column.id} style={{ width: column.width }} />)}
              {hasActions && <col style={{ width: ACTIONS_WIDTH }} />}
            </colgroup>
            <thead>
              <tr>
                {shown.map((column) => {
                  const pin = frozen.find(({ id }) => id === column.id);
                  const sorted = sort.key === column.id;
                  return (
                    <th key={column.id} scope="col" aria-sort={sorted ? sort.direction > 0 ? "ascending" : "descending" : undefined}
                      className={`${thClass} ${pin ? `mt-excel-frozen !z-[3] ${column.id === "name" ? "mt-excel-frozen-edge" : ""}` : "z-[1]"}`}
                      style={pin ? { insetInlineStart: pin.start } : undefined}>
                      <button type="button" onClick={() => setSort({ key: column.id, direction: sorted ? (-sort.direction as 1 | -1) : 1 })}
                        className={`flex min-h-11 w-full items-center gap-1 px-2 text-start uppercase hover:text-mt-blue ${sorted ? "text-mt-blue" : ""}`}>
                        {column.label}{sorted && (sort.direction > 0 ? <ChevronDown size={13} aria-hidden="true" /> : <ChevronUp size={13} aria-hidden="true" />)}
                      </button>
                    </th>
                  );
                })}
                {hasActions && <th scope="col" className={`${thClass} end-0 !z-[3] border-s-2 !border-s-mt-grid-frozen-divider px-2 text-center`}>Acciones</th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const label = `${row.programName}, ${formatDate(row.date)}`;
                return (
                  <Fragment key={row.departureId}>
                    {starts.has(row.departureId) && (
                      <tr className="mt-excel-group-row">
                        <th colSpan={span} scope="rowgroup" className="bg-mt-blue-soft px-2.5 py-1.5 text-start text-xs font-bold text-mt-blue-dark">{formatMonth(row.date)}</th>
                      </tr>
                    )}
                    <tr className="mt-excel-data-row bg-white" data-departure={row.departureId}>
                      {shown.map((column) => {
                        const pin = frozen.find(({ id }) => id === column.id);
                        const className = `${pin ? `mt-excel-frozen ${column.id === "name" ? "mt-excel-frozen-edge" : ""}` : ""}`;
                        return column.id === "urgency"
                          ? <td key={column.id} className="h-px p-0">{row.alertLevel ? <AlertLevelBadge level={row.alertLevel} daysLeft={null} /> : <span className="block px-2 text-center text-mt-muted">—</span>}</td>
                          : <td key={column.id} className={`px-2 py-2 align-middle ${className}`} style={pin ? { insetInlineStart: pin.start } : undefined}>{cell(column, row, today)}</td>;
                      })}
                      {hasActions && (
                        <td className="sticky end-0 z-[1] border-s-2 !border-s-mt-grid-frozen-divider bg-inherit px-1 py-0.5 text-center">
                          <div className="inline-flex gap-0.5">
                            {canEdit && (
                              <button type="button" onClick={() => void openEditor(row)} aria-busy={loadingId === row.departureId || undefined}
                                aria-label={`Editar datos operativos de ${label}`} title="Editar datos operativos"
                                className="grid size-11 place-items-center rounded-lg text-mt-muted hover:bg-mt-blue-soft hover:text-mt-blue aria-busy:opacity-60">
                                <Pencil size={16} aria-hidden="true" />
                              </button>
                            )}
                            {canSeePassengers && (
                              <Link href={detailPath(row.departureId, "pasajeros")} aria-label={`Lista de pasajeros de ${label}`} title="Lista de pasajeros"
                                className="grid size-11 place-items-center rounded-lg text-mt-muted hover:bg-mt-blue-soft hover:text-mt-blue">
                                <UsersRound size={17} aria-hidden="true" />
                              </Link>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  </Fragment>
                );
              })}
              {rows.length === 0 && <tr><td colSpan={span} className="px-3 py-6 text-center text-mt-muted">Sin resultados para estos filtros.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-2.5 gap-y-1.5 border-t border-mt-border px-3 py-2 text-xs text-mt-muted">
          <span>Sillas de las salidas en operación · Incluye tarifa publicada</span>
          <div className="flex flex-wrap gap-x-3 gap-y-1.5">
            <span>Garantizadas <strong className="text-mt-ink">{totals.guaranteed}</strong></span>
            <span>Vendidas <strong className="text-mt-ink">{totals.sold}</strong></span>
            <span>Disponibles <strong className="text-mt-ink">{totals.available}</strong></span>
          </div>
        </div>
      </section>
      {editing && <OperationEditor key={editing.row.departureId}
        row={all.find(({ departureId }) => departureId === editing.row.departureId) ?? editing.row}
        deadlines={editing.deadlines} canEditState={canEditState}
        onRefresh={async () => {
          const id = editing.row.departureId;
          const result = await operationDeadlinesAction(id).catch(() => null);
          if (result && "deadlines" in result) {
            setEditing((open) => open?.row.departureId === id ? { ...open, deadlines: result.deadlines } : open);
          }
        }}
        onClose={() => setEditing(undefined)} />}
    </>
  );
}
