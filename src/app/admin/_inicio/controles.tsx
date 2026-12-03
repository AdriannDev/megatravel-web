"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useTransition, type KeyboardEvent, type ReactNode } from "react";
import type { BoardFilters, Indicators, Tab } from "@/lib/content/board";

const labels = {
  publicadas: "Publicadas", proximas: "Próximas a retirarse", por_revisar: "Cupos por revisar",
  borradores: "Borradores", retiradas: "Retiradas", todas: "Todas",
} satisfies Record<Tab, string>;
const tabs = Object.keys(labels) as Tab[];
const focusClass = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cms-focus";
const controlClass = `min-h-11 min-w-11 rounded-lg border border-cms-border bg-cms-surface px-2 ${focusClass}`;
const indicatorClass = `grid min-h-24 content-between gap-2 rounded-lg border border-cms-border bg-cms-surface p-4 text-left ${focusClass}`;
const selectedClass = `min-h-11 min-w-11 rounded-lg bg-cms-primary px-2 text-cms-on-primary ${focusClass}`;
const monthLabel = new Intl.DateTimeFormat("es-PE", { month: "long", year: "numeric", timeZone: "UTC" });

export function BoardTabs({ tab, counts, activate }: {
  tab: Tab;
  counts: Indicators;
  activate: (tab: Tab) => void;
}) {
  function onTabKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const next = {
      ArrowLeft: (index + tabs.length - 1) % tabs.length,
      ArrowRight: (index + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    event.currentTarget.parentElement?.querySelectorAll("button")[next]?.focus();
    activate(tabs[next]);
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Link className={`${indicatorClass} hover:underline`} href="/admin/programas">
          <span>Programas</span><strong className="text-xl">{counts.programs}</strong>
        </Link>
        {([
          ["publicadas", "Salidas publicadas", counts.published],
          ["proximas", labels.proximas, counts.retiringSoon],
          ["por_revisar", labels.por_revisar, counts.quotaReview],
        ] as const).map(([target, label, count]) => (
          <button key={target} type="button" className={indicatorClass} onClick={() => activate(target)}>
            <span>{label}</span><strong className="text-xl">{count}</strong>
          </button>
        ))}
      </div>
      <div role="tablist" aria-label="Salidas" className="flex flex-wrap gap-2">
        {tabs.map((target, index) => (
          <button key={target} type="button" role="tab" id={`salidas-${target}`}
            aria-controls="salidas-panel" aria-selected={target === tab} tabIndex={target === tab ? 0 : -1}
            className={target === tab ? selectedClass : controlClass}
            onClick={() => activate(target)} onKeyDown={(event) => onTabKey(event, index)}>
            {labels[target]}
          </button>
        ))}
      </div>
    </>
  );
}

export function BoardControls({ filters, grouped, counts, zones, promotions, months, children }: {
  filters: BoardFilters;
  grouped: boolean;
  counts: Indicators;
  zones: [string, string][];
  promotions: [string, string][];
  months: string[];
  children: ReactNode;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const search = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (search.current) search.current.value = filters.q ?? "";
  }, [filters.q]);

  function navigate(next: BoardFilters, group = grouped) {
    const query = new URLSearchParams();
    for (const [name, value] of Object.entries(next)) {
      if (value) query.set(name, value);
    }
    if (group) query.set("group", "1");
    startTransition(() => router.push(`/admin?${query}`, { scroll: false }));
  }

  return (
    <>
      <BoardTabs tab={filters.tab} counts={counts} activate={(tab) => navigate({ ...filters, tab })} />
      {pending && <span role="status" className="sr-only">Cargando</span>}
      <section id="salidas-panel" role="tabpanel" aria-labelledby={`salidas-${filters.tab}`}
        aria-busy={pending} tabIndex={0} className={`grid gap-4 ${focusClass}`}>
        <form className="grid gap-2 rounded-lg bg-cms-surface p-4 md:grid-cols-2 xl:grid-cols-4"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            navigate({
              tab: filters.tab, q: String(data.get("q")).trim(), zoneId: String(data.get("zoneId")),
              promotionId: String(data.get("promotionId")), month: String(data.get("month")),
            });
          }}>
          <label className="grid min-w-0 gap-2">
            Buscar salidas
            <input ref={search} name="q" type="search" className={`max-w-full ${controlClass}`} defaultValue={filters.q ?? ""} />
          </label>
          {([
            ["zoneId", "Destino", "Todos los destinos", zones],
            ["promotionId", "Promoción", "Todas las promociones", promotions],
            ["month", "Mes", "Todos los meses", months.map((month) => [
              month, monthLabel.format(new Date(`${month}-01T00:00:00Z`)),
            ])],
          ] as const).map(([name, label, all, options]) => (
            <label key={name} className="grid min-w-0 gap-2">
              {label}
              <select name={name} className={`max-w-full ${controlClass}`} value={filters[name] ?? ""}
                onChange={(event) => navigate({ ...filters, [name]: event.currentTarget.value })}>
                <option value="">{all}</option>
                {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
              </select>
            </label>
          ))}
          <div className="flex flex-wrap gap-2 md:col-span-2 xl:col-span-4">
            <button type="submit" className={controlClass}>Buscar</button>
            <button type="button" className={controlClass} onClick={() => {
              if (search.current) search.current.value = "";
              navigate({ tab: filters.tab });
            }}>Limpiar filtros</button>
            {([false, true] as const).map((group) => (
              <button key={String(group)} type="button" aria-pressed={grouped === group}
                className={grouped === group ? selectedClass : controlClass}
                onClick={() => navigate(filters, group)}>
                {group ? "Agrupada por MTPE" : "Plana"}
              </button>
            ))}
          </div>
        </form>
        {children}
      </section>
    </>
  );
}

export function BoardRetry() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <div className="grid justify-items-start gap-2 rounded-lg bg-cms-surface p-4">
      <p role="alert">No se pudo cargar esta sección</p>
      <button type="button" className={controlClass} disabled={pending}
        onClick={() => startTransition(() => router.refresh())}>
        {pending ? "Cargando" : "Reintentar"}
      </button>
    </div>
  );
}
