"use client";

import { AlertTriangle, Ban, Briefcase, CheckCircle2, Layers, Search, SlidersHorizontal, Table } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type KeyboardEvent, type ReactNode } from "react";
import type { BoardFilters, Indicators, Tab } from "../../../lib/content/board";
import { buttonSecondary, field, segmented, segmentedItem } from "../_ui/styles";

const TAB_LABELS = {
  publicadas: "Publicadas", proximas: "Próximas a retirarse", borradores: "Borradores",
  retiradas: "Retiradas", agotadas: "Agotadas", todas: "Todas",
} satisfies Record<Tab, string>;
const tabs = Object.keys(TAB_LABELS) as Tab[];
const monthLabel = new Intl.DateTimeFormat("es-PE", { month: "long", year: "numeric", timeZone: "UTC" });
const card = "group grid content-between gap-3 rounded-2xl border bg-white p-5 text-left transition cursor-pointer hover:shadow-md";
const filterClass = `${field} w-auto max-w-full text-mt-secondary`;

function Kpi({ title, icon, tone, value, note, footer, alert = false }: {
  title: string; icon: ReactNode; tone: string; value: number; note: string; footer: ReactNode; alert?: boolean;
}) {
  return <>
    <span className="flex items-center justify-between gap-2">
      <span className={`text-xs font-bold tracking-wider uppercase ${alert ? tone : "text-mt-muted"}`}>{title}</span>
      <span className="rounded-xl bg-mt-canvas p-2" aria-hidden="true">{icon}</span>
    </span>
    <span className="flex items-baseline gap-2">
      <strong className="font-heading text-3xl font-extrabold text-mt-ink">{value}</strong>
      <span className={`text-xs font-semibold ${tone}`}>{note}</span>
    </span>
    <span className="text-xs text-mt-muted">{footer}</span>
  </>;
}

/** The 4 KPI cards (D1: the 4th is «Agotadas»); the last 3 switch to their tab. */
function BoardKpis({ tab, counts, activate }: { tab: Tab; counts: Indicators; activate: (tab: Tab) => void }) {
  const cards = [
    ["publicadas", "Salidas publicadas", <CheckCircle2 key="i" className="size-4 text-emerald-700" />, "text-emerald-700", counts.published, "con estado Publicado",
      `${counts.tabCounts.borradores} borrador(es) · ${counts.tabCounts.retiradas} retirada(s)`, "border-mt-blue ring-2 ring-mt-blue-soft"],
    ["proximas", "Próximas a retirarse", <AlertTriangle key="i" className="size-4 text-mt-orange-ink" />, "text-mt-orange-ink", counts.retiringSoon, "en ≤ 7 días",
      "Requieren seguimiento o ajuste de anticipación", "border-mt-orange ring-2 ring-mt-orange-soft"],
    ["agotadas", "Agotadas", <Ban key="i" className="size-4 text-amber-800" />, "text-amber-800", counts.soldOut, "sin cupos",
      "Ocultas en la web hasta que vuelva a haber cupos", "border-amber-500 ring-2 ring-amber-50"],
  ] as const;
  return <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
    <Link href="/admin/programas" className={`${card} border-mt-border hover:border-mt-blue`}>
      <Kpi title="Programas (MTPE)" icon={<Briefcase className="size-4 text-mt-blue" />} tone="text-mt-blue" value={counts.programs} note="códigos únicos"
        footer={<span className="flex justify-between gap-2"><span>{counts.publishedPrograms} publicados</span>
          <span className="font-semibold text-mt-blue group-hover:underline">Ver programas →</span></span>} />
    </Link>
    {cards.map(([target, title, icon, tone, value, note, footer, ring]) => (
      <button key={target} type="button" aria-pressed={tab === target} onClick={() => activate(target)}
        className={`${card} ${tab === target ? ring : "border-mt-border hover:border-mt-blue"}`}>
        <Kpi title={title} icon={icon} tone={tone} value={value} note={note} footer={footer} alert={target === "proximas"} />
      </button>
    ))}
  </div>;
}

/** Tabs with counters, flat/grouped switch and filters (destination, promotion, month and text that filters while typing). */
export function BoardControls({ filters, grouped, counts, destinations, promotions, months, children }: {
  filters: BoardFilters; grouped: boolean; counts: Indicators;
  destinations: [string, string][]; promotions: [string, string][]; months: string[]; children: ReactNode;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [query, setQuery] = useState(filters.q ?? "");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const active = Boolean(filters.q || filters.destinationId || filters.promotionId || filters.month);

  function navigate(next: BoardFilters, group = grouped) {
    const params = new URLSearchParams();
    for (const [name, value] of Object.entries(next)) if (value) params.set(name, value);
    if (group) params.set("group", "1");
    startTransition(() => router.push(`/admin?${params}`, { scroll: false }));
  }
  const activate = (tab: Tab) => navigate({ ...filters, tab });

  function onTabKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const next = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: tabs.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const target = (next + tabs.length) % tabs.length;
    event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>("[role=tab]")[target]?.focus();
    activate(tabs[target]);
  }

  return <>
    <BoardKpis tab={filters.tab} counts={counts} activate={activate} />
    <section className="overflow-hidden rounded-2xl border border-mt-border bg-white shadow-xs" aria-busy={pending}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-mt-border px-4 pt-3.5 pb-3">
        <div role="tablist" aria-label="Vistas de salidas" className="flex flex-wrap items-center gap-1.5">
          {tabs.map((target, index) => {
            const selected = target === filters.tab;
            return <button key={target} type="button" role="tab" id={`salidas-${target}`} aria-selected={selected} aria-controls="salidas-panel"
              tabIndex={selected ? 0 : -1} className={segmentedItem} onClick={() => activate(target)} onKeyDown={(event) => onTabKey(event, index)}>
              {TAB_LABELS[target]}
              <span className={`rounded-full px-1.5 py-0.5 text-xs leading-none ${selected ? "bg-mt-blue-dark text-white" : "bg-slate-100 text-mt-secondary"}`}>
                {counts.tabCounts[target]}
              </span>
            </button>;
          })}
        </div>
        <div className={segmented} role="group" aria-label="Presentación de la tabla">
          {([[false, "Vista plana (Excel)", Table], [true, "Agrupada por MTPE", Layers]] as const).map(([group, label, Icon]) => (
            <button key={label} type="button" aria-pressed={grouped === group} className={segmentedItem} onClick={() => navigate(filters, group)}>
              <Icon className="size-3.5" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
      </div>
      <div id="salidas-panel" role="tabpanel" aria-labelledby={`salidas-${filters.tab}`}>
        <div className="flex flex-wrap items-center gap-2.5 border-b border-mt-border bg-mt-canvas px-4 py-3">
          <label className="relative max-w-xs min-w-52 flex-1">
            <span className="sr-only">Filtrar por MTPE, programa o destino</span>
            <Search className="pointer-events-none absolute start-3 top-1/2 size-3.5 -translate-y-1/2 text-mt-muted" aria-hidden="true" />
            <input type="search" className={`${field} ps-8`} placeholder="Filtrar MTPE, programa..." value={query}
              onChange={(event) => {
                const value = event.currentTarget.value;
                setQuery(value);
                clearTimeout(timer.current);
                timer.current = setTimeout(() => navigate({ ...filters, q: value.trim() }), 350);
              }} />
          </label>
          {([
            ["destinationId", "Destino", "Todos los destinos", destinations],
            ["promotionId", "Promoción", "Todas las promos", promotions],
            ["month", "Mes", "Todos los meses", months.map((month) => [month, monthLabel.format(new Date(`${month}-01T00:00:00Z`))])],
          ] as const).map(([name, label, all, options]) => (
            <label key={name}>
              <span className="sr-only">{label}</span>
              <select className={filterClass} value={filters[name] ?? ""} onChange={(event) => navigate({ ...filters, [name]: event.currentTarget.value })}>
                <option value="">{all}</option>
                {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
              </select>
            </label>
          ))}
          {active && <button type="button" className="inline-flex min-h-11 cursor-pointer items-center px-2 text-xs font-semibold text-mt-orange-ink hover:underline"
            onClick={() => { setQuery(""); navigate({ tab: filters.tab }); }}>
            Limpiar filtros
          </button>}
          <p className="ms-auto hidden items-center gap-1.5 text-xs text-mt-secondary lg:flex">
            <SlidersHorizontal className="size-3.5 text-mt-blue" aria-hidden="true" />
            Edición inline activa en celdas resaltadas
          </p>
          {pending && <span role="status" className="sr-only">Cargando</span>}
        </div>
        {children}
      </div>
    </section>
  </>;
}

export function BoardRetry() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return <div className="grid justify-items-start gap-3 rounded-2xl border border-mt-border bg-white p-5">
    <p role="alert" className="font-semibold text-mt-ink">No se pudo cargar esta sección</p>
    <button type="button" className={buttonSecondary} disabled={pending} onClick={() => startTransition(() => router.refresh())}>
      {pending ? "Cargando" : "Reintentar"}
    </button>
  </div>;
}
