"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useEffect, useOptimistic, useRef, useState, useSyncExternalStore, useTransition, type FormEvent, type ReactNode } from "react";
import { formatMonthYear } from "../../lib/content/format";
import { homeCopy } from "../../lib/content/home-copy";
import { buildCatalogHref, CATALOG_PAGE_SIZE, parseCatalogParams, type CatalogDurationRange, type CatalogListKey, type CatalogPageResult,
  type CatalogQuery, type CatalogSort, type CatalogView } from "../../lib/content/public-catalog-params";
import { CatalogIcon } from "./catalog-icons";

const durations: Record<CatalogDurationRange, string> = {
  "1-7": "De 1 a 7 días", "8-14": "De 8 a 14 días", "15+": "15 días o más",
};
const sorts: Record<CatalogSort, string> = {
  destacados: "Destacados", proxima: "Salida más próxima", precio_asc: "Menor precio", precio_desc: "Mayor precio", duracion_asc: "Menor duración",
};
// Reference catalog (bloqueosweb globals.css `.catalog-*`, `.filter-*`, `.results-toolbar`, catalog-view.css): desktop sizes, then <= 760 px.
const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-home-navy";
const link = `inline-flex min-h-11 min-w-11 items-center justify-center rounded-home-md px-3 wrap-anywhere hover:underline ${focus}`;
const button = `inline-flex min-h-11 w-full items-center justify-center gap-[9px] rounded-home-md bg-home-navy px-[18px] py-2.5 text-[12px] font-semibold text-white hover:bg-home-navy-hover ${focus}`;
const outline = `inline-flex min-h-11 items-center justify-center gap-[9px] rounded-home-md border border-home-chip-border bg-home-surface px-3 py-[9px] text-[11px] font-semibold text-home-navy hover:bg-home-chip-bg ${focus}`;
const field = `h-11 w-full min-w-0 rounded-home-sm border border-home-filter-input bg-home-surface p-[9px] text-[13px] text-home-filter-value max-[760px]:text-[16px] ${focus}`;
const checkbox = `relative m-0 size-[13px] shrink-0 cursor-pointer appearance-none rounded-[3px] border border-home-checkbox checked:border-home-navy checked:bg-home-navy checked:after:absolute checked:after:top-[3px] checked:after:left-[3px] checked:after:block checked:after:h-[3px] checked:after:w-1.5 checked:after:-rotate-45 checked:after:border-b-[1.5px] checked:after:border-l-[1.5px] checked:after:border-white checked:after:content-[''] ${focus}`;
const searchId = "main-search";
const resultsId = "catalog-results";
const subscribe = () => () => {};
const cityKey = (city: string) => city.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");

type Option = { value: string; label: string; count?: number };

export function CatalogFilters({ query, facets, total, catalogTotal, page, totalPages, banner, loading, children }:
  Pick<CatalogPageResult, "facets" | "total" | "catalogTotal" | "page" | "totalPages"> &
  { query: CatalogQuery; banner?: ReactNode; loading?: ReactNode; children: ReactNode }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [selected, select] = useOptimistic(query);
  const [city, setCity] = useState("");
  const [modal, setModal] = useState(false);
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  const trigger = useRef<HTMLButtonElement>(null);
  const intent = useRef<{ href: string; id: string } | null>(null);
  const appliedHref = buildCatalogHref(query);

  useEffect(() => {
    if (pending || !intent.current) return;
    const { href, id } = intent.current;
    intent.current = null;
    if (href === appliedHref) document.getElementById(id)?.focus();
  }, [pending, appliedHref]);

  function navigate(href: string, id?: string, next?: CatalogQuery) {
    intent.current = id ? { href, id } : null;
    startTransition(() => {
      if (next) select(next);
      router.push(href, { scroll: false });
    });
  }

  function submit(event: FormEvent<HTMLFormElement>, id?: string) {
    event.preventDefault();
    const form = event.currentTarget;
    const raw: Record<string, string[]> = {};
    for (const [key, value] of new FormData(form)) (raw[key] ??= []).push(String(value));
    const next = parseCatalogParams(raw);
    const href = buildCatalogHref(next);
    if (id && href === appliedHref) document.getElementById(id)?.focus();
    navigate(href, id, next);
  }

  function changeFilter({ currentTarget: { form } }: { currentTarget: HTMLInputElement | HTMLSelectElement }) { form?.requestSubmit(); }

  function follow(event: { preventDefault(): void }, href: string, id?: string) {
    event.preventDefault();
    navigate(href, id);
  }

  const month = (value: string) => formatMonthYear(`${value}-01`).replace(/ (\d+)$/, " de $1");
  const named = (values: string[]): Option[] => values.map((value) => ({ value, label: value }));
  // 013 R4: the nine groups, in the reference panel order; `categoria` and `crucero` (003) have no control, only a chip and a hidden field.
  const fields: { key: Exclude<CatalogListKey, "categoria">; label: string; options: Option[]; format?: (value: string) => string }[] = [
    { key: "zona", label: "Zona", options: facets.zones.map(({ name, count }) => ({ value: name, label: name, count })) },
    { key: "destino", label: "Destino", options: named(facets.destinations) },
    { key: "pais", label: "País", options: named(facets.countries) },
    { key: "mes", label: "Mes de salida", options: facets.months.map((value) => ({ value, label: month(value) })), format: month },
    { key: "duracion", label: "Duración", options: facets.durations.map((value) => ({ value, label: durations[value] })),
      format: (value) => durations[value as CatalogDurationRange] },
    { key: "categoria_hotel", label: "Categoría", options: named(facets.hotelCategories) },
    { key: "aerolinea", label: "Aerolínea", options: named(facets.airlines) },
    { key: "naviera", label: "Naviera", options: named(facets.cruiseLines) },
    { key: "promocion", label: "Promoción", options: facets.promotions.map(({ value, label }) => ({ value, label })),
      format: (value) => (value === "activas" ? "Cualquier promoción vigente" : value === "nuevo" ? "Nuevo producto" : value) },
  ];
  const chips = [
    ...(query.q ? [{ key: "q", text: `Búsqueda: ${query.q}`, changes: { q: "" } }] : []),
    ...(query.desde ? [{ key: "desde", text: `Desde: ${query.desde}`, changes: { desde: null } }] : []),
    ...(query.hasta ? [{ key: "hasta", text: `Hasta: ${query.hasta}`, changes: { hasta: null } }] : []),
    ...[...fields, { key: "categoria" as const, label: "Categoría", format: undefined }].flatMap(({ key, label, format }) =>
      query[key].map((value) => ({
        key: `${key}-${encodeURIComponent(value)}`, text: `${label}: ${format?.(value) ?? value}`,
        changes: { [key]: query[key].filter((other) => other !== value) },
      }))),
    ...(query.crucero ? [{ key: "crucero", text: "Solo cruceros", changes: { crucero: false } }] : []),
  ];
  const previous = page > 1 && buildCatalogHref(query, { pagina: page - 1 });
  const next = page < totalPages && buildCatalogHref(query, { pagina: page + 1 });
  const { search, catalog } = homeCopy;
  const hidden = (href: string) => Array.from(new URLSearchParams(href.slice(2)), ([name, value], index) =>
    <input key={`${name}-${index}`} type="hidden" name={name} value={value} />);
  const citySearch = cityKey(city.trim());
  const filters = (
    <form action="/" method="get" noValidate onSubmit={(event) => submit(event)} className="min-w-0 text-home-ink-body">
      <div className="flex items-center justify-between gap-[7px] border-b border-home-border-subtle px-[17px] py-[19px]">
        <h3 className="flex items-center gap-[7px] text-[12px] font-[650] max-[760px]:text-[13px]"><CatalogIcon name="sliders" />Afina tu búsqueda</h3>
        <Link href="/" className={`-my-3 inline-flex min-h-11 items-center px-[3px] text-[11px] text-home-filter-clear hover:text-home-navy hover:underline ${focus}`}
          onNavigate={(event) => follow(event, "/")}>Limpiar</Link>
      </div>
      <fieldset className="m-0 grid min-w-0 grid-cols-1 items-center gap-2 border-0 border-b border-home-border-subtle px-[17px] pt-[18px] pb-[15px]">
        <legend className="float-left col-span-full mb-1 w-full text-[12px] font-[650] max-[760px]:text-[13px]">Fecha de salida</legend>
        {(["desde", "hasta"] as const).map((key) => <label key={key} className="grid min-w-0 gap-2 text-[11px] text-home-filter-label max-[760px]:text-[12px]">
          {key === "desde" ? "Desde" : "Hasta"}
          <input type="date" name={key} className={`${field} cursor-pointer`} value={selected[key] ?? ""}
            min={key === "hasta" ? selected.desde ?? undefined : undefined} onChange={changeFilter} />
        </label>)}
        <p className="col-span-full m-0 text-[11px] leading-[1.6] text-home-filter-help max-[760px]:text-[10px]">Selecciona las fechas en el calendario. Para una fecha exacta, elige el mismo día.</p>
        {selected.desde && selected.hasta && selected.desde > selected.hasta &&
          <p role="alert" className="col-span-full rounded-home-sm bg-home-promo-bg p-3 text-[12px] text-home-promo-ink">La fecha «Hasta» debe ser igual o posterior a «Desde».</p>}
      </fieldset>
      {fields.map(({ key, label, options }) => {
        const values: string[] = selected[key];
        const matches = (value: string) => key !== "destino" || cityKey(value).includes(citySearch);
        return <React.Fragment key={key}>
          {options.length > 0 && <details className="min-w-0 border-b border-home-border-subtle px-[17px] last-of-type:border-b-0">
            <summary className={`cursor-pointer list-inside px-px py-4 text-[12px] font-[650] marker:text-[8px] marker:text-home-filter-marker max-[760px]:text-[13px] ${focus}`}>
              {label}{values.length > 0 && <span className="ml-1.5 inline-block rounded-[3px] bg-home-filter-count px-[5px] py-px text-[8px] text-home-navy">{values.length}</span>}
            </summary>
            {key === "destino" && hydrated && <input type="search" aria-label="Filtrar ciudades" placeholder="Buscar ciudad…"
              className={`${field} mb-2`} value={city} onChange={(event) => setCity(event.target.value)}
              onKeyDown={(event) => { if (event.key === "Enter") event.preventDefault(); }} />}
            <div className="grid max-h-72 gap-[3px] overflow-y-auto px-0.5 pb-3.5">
              {options.map(({ value, label: text, count }) => <label key={value}
                className={values.includes(value) || matches(value)
                  ? "flex min-h-11 cursor-pointer items-center gap-2 py-[3px] text-[12px] leading-[1.45] text-home-filter-option hover:text-home-navy max-[760px]:text-[13px]"
                  : "hidden"}>
                <input type="checkbox" name={key} value={value} checked={values.includes(value)} onChange={changeFilter} className={checkbox} />
                <span className="min-w-0 flex-1 wrap-anywhere">{text}</span>
                {count !== undefined && <small className="ml-auto shrink-0 text-[9px] text-home-option-count">{count}</small>}
              </label>)}
              {!options.some(({ value }) => matches(value)) && <p className="text-[12px] text-home-filter-help">Sin ciudades coincidentes</p>}
            </div>
          </details>}
          {values.filter((value) => !options.some((option) => option.value === value)).map((value) =>
            <input key={value} type="hidden" name={key} value={value} />)}
        </React.Fragment>;
      })}
      {hidden(buildCatalogHref({ ...parseCatalogParams({}), q: query.q, categoria: query.categoria,
        crucero: query.crucero, vista: query.vista, orden: query.orden }))}
      {modal ? <div className="sticky bottom-0 bg-home-surface pt-3"><button type="button" className={button}
        onClick={(event) => event.currentTarget.closest("dialog")?.close()}>Ver {total} resultados</button></div>
        : !hydrated && <div className="border-t border-home-border-subtle p-[17px]"><button type="submit" className={button}>Aplicar filtros</button></div>}
    </form>
  );
  const results = (
    <>
      {chips.length > 0 && (
        <div aria-label="Filtros activos" className="flex min-w-0 flex-wrap items-center gap-1.5 pb-[15px]">
          {chips.map(({ key, text, changes }, index) => {
            const href = buildCatalogHref(query, changes);
            const nextChip = chips[index + 1];
            const target = key === "q" ? "búsqueda" : key === "desde" || key === "hasta" ? "fecha" : "filtro";
            return <Link key={key} id={`catalog-chip-${key}`} href={href} aria-label={`Quitar ${target}: ${text}`}
              className={`inline-flex min-h-11 max-w-full items-center gap-[7px] rounded-[4px] border border-home-chip-border bg-home-chip-bg px-[9px] py-1.5 text-[11px] text-home-navy wrap-anywhere hover:bg-home-blue-soft ${focus}`}
              onNavigate={(event) => follow(event, href, nextChip ? `catalog-chip-${nextChip.key}` : searchId)}>
              <span className="min-w-0">{text}</span><span aria-hidden="true">×</span>
            </Link>;
          })}
          <Link href="/" className={`${link} text-[11px] text-home-catalog-muted underline`} onNavigate={(event) => follow(event, "/", searchId)}>Limpiar filtros</Link>
        </div>
      )}
      <section aria-label="Resultados" className="grid min-w-0 gap-4">
        <div aria-busy={pending} className="grid min-w-0 gap-4">
          {pending ? loading : children}
          {totalPages > 1 && <nav aria-label="Páginas de resultados" className="mt-[30px] flex flex-wrap items-center justify-center gap-2 text-[12px] text-home-toolbar-ink">
            {previous && <Link href={previous} className={outline} onNavigate={(event) => follow(event, previous, resultsId)}>Página anterior</Link>}
            <span aria-current="page">Página {page} de {totalPages}</span>
            {next && <Link href={next} className={outline} onNavigate={(event) => follow(event, next, resultsId)}>Página siguiente</Link>}
          </nav>}
          {total > 0 && <p className="mt-[25px] text-[11px] leading-[1.9] text-home-toolbar-hint max-[760px]:text-[10px]">{catalog.rateNote}</p>}
        </div>
      </section>
    </>
  );

  return (
    <>
      <form key={query.q} action="/" method="get" role="search" onSubmit={(event) => submit(event, resultsId)}
        className="mt-[30px] mb-[27px] flex min-w-0 items-center gap-[15px] rounded-[10px] border border-home-border-strong bg-home-surface py-[9px] pr-2.5 pl-6 shadow-[0_5px_20px_#063b8008] focus-within:border-home-navy focus-within:shadow-[0_0_0_2px_#063b8018] max-[760px]:flex-wrap max-[760px]:pl-4">
        <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2"
          strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-[#8293a8]"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></svg>
        <label className="sr-only" htmlFor={searchId}>{search.label}</label>
        <input id={searchId} type="search" name="q" defaultValue={query.q} maxLength={120} placeholder={search.placeholder}
          className="h-[39px] min-w-0 flex-1 border-0 bg-transparent text-[12px] text-home-ink outline-none placeholder:text-[#8290a1]" />
        {hidden(buildCatalogHref(query, { q: "" }))}
        <button className={`inline-flex min-h-[42px] items-center justify-center gap-[9px] rounded-[7px] bg-home-blue px-[27px] py-2.5 text-[11px] leading-[1.4] font-semibold whitespace-nowrap text-white hover:bg-home-blue-hover ${focus} max-[760px]:w-full`}>
          {search.submit}
          <svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2"
            strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14m-7-7 7 7-7 7" /></svg>
        </button>
      </form>
      <section id="catalogo" aria-labelledby="catalog-title" className="relative isolate min-w-0 scroll-mt-10 pt-[35px] pb-10 text-home-ink-body before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:border-t before:border-home-catalog-line before:bg-home-bg before:[clip-path:inset(0_-100vmax)] before:shadow-[0_0_0_100vmax_var(--color-home-bg)] max-[760px]:pt-[26px] max-[760px]:pb-7">
        <div className="mb-[25px] flex items-center justify-between gap-5 max-[760px]:mb-5 max-[760px]:block">
          <div>
            <p className="flex items-center gap-2 text-[10px] font-[750] tracking-[1.7px] text-home-eyebrow max-[760px]:text-[7px]">{catalog.eyebrow}</p>
            <h2 id="catalog-title" className="mt-[9px] mb-2 text-[24px] leading-[1.2] font-[750] tracking-[-0.8px] max-[760px]:my-[9px] max-[760px]:text-[22px]">{catalog.title}</h2>
            <p className="text-[13px] text-home-catalog-muted max-[760px]:text-[12px] max-[760px]:leading-[1.7]">{catalog.description}</p>
          </div>
          <p className="flex shrink-0 items-center gap-[7px] rounded-[6px] border border-home-counter-border bg-home-surface px-3 py-[9px] text-[11px] text-home-counter-ink max-[760px]:hidden">
            <span aria-hidden="true" className="size-[5px] rounded-full bg-home-counter-dot" />{catalog.counter(catalogTotal)}
          </p>
        </div>
        {facets.promotions.length > 0 && <nav aria-label="Promociones" className="flex min-w-0 gap-[9px] overflow-x-auto pb-[23px] max-[760px]:gap-[7px] max-[760px]:pb-[21px]">
          {[{ value: "", label: "Todos los programas" }, ...facets.promotions].map(({ value, label }) => {
            const active = value ? query.promocion.includes(value) : !query.promocion.length;
            const href = buildCatalogHref(query, { promocion: !value ? [] : active
              ? query.promocion.filter((promotion) => promotion !== value) : [...query.promocion, value] });
            return <Link key={value} href={href} aria-current={active || undefined}
              className={`inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-[6px] border px-[17px] py-[11px] text-[12px] font-[550] whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-home-accent max-[760px]:px-3.5 max-[760px]:py-2.5 max-[760px]:text-[11px] ${active
                ? "border-home-blue bg-home-blue text-white" : "border-home-tab-border bg-home-surface text-home-tab-ink hover:border-home-navy hover:text-home-navy"}`}
              onNavigate={(event) => follow(event, href)}>{label}</Link>;
          })}
        </nav>}
        <div className="grid min-w-0 items-start gap-5 max-[760px]:block min-[761px]:grid-cols-[248px_minmax(0,1fr)] min-[1101px]:grid-cols-[272px_minmax(0,1fr)] min-[1101px]:gap-[26px]">
          <aside aria-label="Filtros del catálogo" className="min-w-0 min-[761px]:sticky min-[761px]:top-12 min-[761px]:max-h-[calc(100dvh-4rem)] min-[761px]:overflow-y-auto min-[761px]:rounded-home-lg min-[761px]:border min-[761px]:border-home-panel-border min-[761px]:bg-home-surface min-[761px]:[scrollbar-width:thin]">
            {modal ? <dialog aria-labelledby="catalog-dialog-title" ref={(element) => { if (element && !element.open) element.showModal(); }}
              onClose={() => { setModal(false); setCity(""); trigger.current?.focus(); }}
              className="fixed inset-x-0 top-auto bottom-0 m-0 max-h-[90dvh] w-full max-w-none overflow-y-auto rounded-t-[15px] bg-home-surface px-[22px] pt-[25px] pb-[max(18px,env(safe-area-inset-bottom))] text-home-ink shadow-home-modal backdrop:bg-home-backdrop/60 [&_details]:px-0 [&_fieldset]:px-0">
              <div className="flex items-center justify-between">
                <h2 id="catalog-dialog-title" className="text-xl font-bold">Filtros del catálogo</h2>
                <button type="button" className={link} onClick={(event) => event.currentTarget.closest("dialog")?.close()}>Cerrar</button>
              </div>
              <p className="mb-3 text-home-muted">Combina destinos, fechas y promociones.</p>
              {filters}
            </dialog> : <details className={`min-w-0 max-[760px]:mb-4 max-[760px]:rounded-home-lg max-[760px]:border max-[760px]:border-home-panel-border max-[760px]:bg-home-surface min-[761px]:[&::details-content]:[content-visibility:visible] ${hydrated ? "hidden min-[761px]:block" : ""}`}>
              <summary className={`flex min-h-11 cursor-pointer list-none items-center gap-[9px] px-4 py-3 text-[11px] font-semibold text-home-navy min-[761px]:hidden ${focus}`}>Filtros</summary>
              {filters}
            </details>}
          </aside>
          <div className="@container min-w-0">
            {!chips.length && total > 0 && banner}
            <div className="flex min-w-0 items-center justify-between gap-2.5 pt-px pb-[17px] @max-[620px]:flex-wrap max-[760px]:flex-wrap max-[760px]:pb-4">
              <div id={resultsId} tabIndex={-1} className={focus}>
                <p role="status" className="mb-[3px] text-[13px] text-home-toolbar-ink max-[760px]:text-[12px]">{pending ? "Cargando programas de Megatravel…"
                  : <><strong className="font-bold text-home-ink-body">{total}</strong> {total === 1 ? "programa encontrado" : "programas encontrados"}</>}</p>
                <p className="text-[11px] text-home-toolbar-hint max-[760px]:text-[10px]">{total ? `Mostrando ${(page - 1) * CATALOG_PAGE_SIZE + 1}–${Math.min(page * CATALOG_PAGE_SIZE, total)}` : "Prueba otra búsqueda"}</p>
              </div>
              <div className="flex min-w-0 items-center gap-2.5 @max-[620px]:flex-wrap max-[760px]:flex-wrap max-[760px]:justify-end max-[760px]:gap-[7px]">
                {hydrated && <button ref={trigger} type="button" aria-haspopup="dialog" className={`${outline} min-[761px]:hidden`} onClick={() => setModal(true)}>
                  <CatalogIcon name="sliders" />Filtros
                  {chips.length > 0 && <span className="grid min-h-4 min-w-4 place-items-center rounded-full bg-home-navy text-[9px] text-white">{chips.length}</span>}
                </button>}
                <form action="/" method="get" onSubmit={(event) => submit(event)} className="flex min-w-0 flex-wrap items-center gap-2">
                  <label className="flex min-w-0 items-center gap-2 text-[11px] text-home-sort-label">
                    <span className="max-[760px]:sr-only">Ordenar por</span>
                    <select name="orden" value={selected.orden} onChange={changeFilter}
                      className={`min-h-10 min-w-0 rounded-[6px] border border-home-tab-border bg-home-surface py-[9px] pr-[27px] pl-[11px] text-[12px] font-[550] text-home-sort-ink max-[760px]:min-h-11 max-[760px]:max-w-[143px] max-[760px]:pr-[17px] max-[760px]:pl-2 max-[760px]:text-[11px] max-[361px]:max-w-[116px] ${focus}`}>
                      {Object.entries(sorts).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                  </label>
                  {hidden(buildCatalogHref(query, { orden: "destacados" }))}
                  {!hydrated && <button className={outline}>Aplicar orden</button>}
                </form>
                <div role="group" aria-label="Vista de los resultados" className="inline-flex shrink-0 rounded-[7px] border border-home-tab-border bg-home-surface p-[3px]">
                  {(["tarjetas", "lista"] as const).map((view: CatalogView) => {
                    const href = buildCatalogHref(query, { vista: view, pagina: page });
                    const label = view === "tarjetas" ? "Tarjetas" : "Lista";
                    const current = query.vista === view;
                    return <Link key={view} href={href} aria-current={current || undefined} aria-label={`Ver en ${label.toLowerCase()}`} title={`Ver en ${label.toLowerCase()}`}
                      className={`inline-flex min-h-9 items-center justify-center gap-1.5 rounded-[4px] px-2.5 py-1.5 text-[10px] font-[650] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-home-blue max-[760px]:min-h-[38px] max-[760px]:min-w-[42px] max-[760px]:px-[9px] ${current
                        ? "bg-home-blue-soft text-home-blue" : "text-home-toggle-ink hover:bg-home-toggle-hover hover:text-home-ink"}`}
                      onNavigate={(event) => follow(event, href)}>
                      <CatalogIcon name={view === "tarjetas" ? "grid" : "list"} size={view === "tarjetas" ? 17 : 18} /><span className="max-[760px]:hidden">{label}</span>
                    </Link>;
                  })}
                </div>
              </div>
            </div>
            {results}
          </div>
        </div>
      </section>
    </>
  );
}
