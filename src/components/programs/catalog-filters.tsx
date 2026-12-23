"use client";

import { Check, Heart } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useEffect, useOptimistic, useRef, useState, useSyncExternalStore, useTransition, type FormEvent, type ReactNode } from "react";
import { formatMonthYear, formatShortDate } from "../../lib/content/format";
import { homeCopy } from "../../lib/content/home-copy";
import { buildCatalogHref, catalogRangeErrors, CATALOG_PAGE_SIZE, parseCatalogParams, type CatalogListKey, type CatalogPageResult,
  type CatalogQuery, type CatalogSort, type CatalogView } from "../../lib/content/public-catalog-params";
import { CatalogDate } from "./catalog-date";
import { CatalogIcon } from "./catalog-icons";
import { CatalogPrice, priceBounds, priceChip, useCatalogPrice } from "./catalog-price";
import { CatalogTour } from "./catalog-tour";

const sorts: Record<CatalogSort, string> = {
  destacados: "Destacados", proxima: "Salida más próxima", precio_asc: "Menor precio", precio_desc: "Mayor precio", duracion_asc: "Menor duración",
};
// Reference catalog (bloqueosweb globals.css `.catalog-*`, `.filter-*`, `.results-toolbar`, catalog-view.css): desktop sizes, then <= 760 px.
const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-home-navy";
const link = `inline-flex min-h-11 min-w-11 items-center justify-center rounded-home-md px-3 wrap-anywhere hover:underline ${focus}`;
const button = `inline-flex min-h-11 w-full items-center justify-center gap-[9px] rounded-home-md bg-home-navy px-[18px] py-2.5 text-[12px] font-semibold text-white hover:bg-home-navy-hover ${focus}`;
const outline = `inline-flex min-h-11 items-center justify-center gap-[9px] rounded-home-md border border-home-chip-border bg-home-surface px-3 py-[9px] text-[11px] font-semibold text-home-navy hover:bg-home-chip-bg ${focus}`;
const checkbox = `m-0 size-3.5 shrink-0 cursor-pointer accent-home-filter-accent ${focus}`;
const pageButton = `grid size-11 place-items-center rounded-[6px] border text-[12px] ${focus}`;
const searchId = "main-search";
const resultsId = "catalog-results";
const subscribe = () => () => {};

type Option = { value: string; label: string; count?: number };

function incompleteDate(field: HTMLInputElement | HTMLSelectElement) {
  return field.type === "date" && (field.value ? !/^[2-9]\d{3}-\d{2}-\d{2}$/.test(field.value) : field.validity.badInput);
}

export function CatalogFilters({ query: initial, rangeErrors, facets, total, catalogTotal, page, totalPages, banner, loading, children }:
  Pick<CatalogPageResult, "rangeErrors" | "facets" | "total" | "catalogTotal" | "page" | "totalPages"> &
  { query: CatalogQuery; banner?: ReactNode; loading?: ReactNode; children: ReactNode }) {
  const router = useRouter();
  const applied: CatalogQuery = { ...initial, ...priceBounds(initial, facets.price) };
  const [pending, startTransition] = useTransition();
  const [selected, select] = useOptimistic(applied);
  const [modal, setModal] = useState(false);
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  const trigger = useRef<HTMLButtonElement>(null);
  const intent = useRef<{ href: string; id: string } | null>(null);
  const appliedHref = buildCatalogHref(applied);
  const price = useCatalogPrice(applied, appliedHref, facets.price);
  const query = { ...applied, ...price.bounds };

  useEffect(() => {
    if (pending || !intent.current) return;
    const { href, id } = intent.current;
    intent.current = null;
    if (href === appliedHref) document.getElementById(id)?.focus();
  }, [pending, appliedHref]);

  function navigate(href: string, id?: string, next?: CatalogQuery) {
    price.cancel();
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
    // Native ranges always submit both limits and round values supplied by shared URLs.
    Object.assign(next, price.bounds);
    // Another filter can submit a partially typed year that the browser pads with zeros.
    for (const name of ["desde", "hasta"] as const) {
      const field = form.elements.namedItem(name);
      if (field instanceof HTMLInputElement && incompleteDate(field)) next[name] = query[name];
    }
    const errors = catalogRangeErrors(next);
    if (errors && form.querySelector("#desde")) id = errors.desde ? "desde" : "hasta";
    if (!errors && (event.nativeEvent as SubmitEvent).submitter?.hasAttribute("data-show-results")) {
      form.closest("dialog")?.close();
    }
    const href = buildCatalogHref(next);
    if (id && href === appliedHref) document.getElementById(id)?.focus();
    navigate(href, id, next);
  }

  function changeFilter({ currentTarget }: { currentTarget: HTMLInputElement | HTMLSelectElement }) {
    if (!incompleteDate(currentTarget)) currentTarget.form?.requestSubmit();
  }

  function follow(event: { preventDefault(): void }, href: string, id?: string) {
    event.preventDefault();
    navigate(href, id);
  }

  const month = (value: string) => formatMonthYear(`${value}-01`).replace(/ (\d+)$/, " de $1");
  const named = (values: string[]): Option[] => values.map((value) => ({ value, label: value }));
  const tierLabel = (value: string) => value === "estandar" ? "Estándar" : value === "confort" ? "Confort" : "Plus";
  const fields: { key: CatalogListKey; label: string; options: Option[]; format?: (value: string) => string }[] = [
    { key: "zona", label: "Zona", options: facets.zones.map(({ name, count }) => ({ value: name, label: name, count })) },
    { key: "pais", label: "País", options: named(facets.countries) },
    { key: "mes", label: "Mes de salida", options: facets.months.map((value) => ({ value, label: month(value) })), format: month },
    { key: "aerolinea", label: "Aerolínea", options: named(facets.airlines) },
    { key: "categoria", label: "Categoría", options: facets.tiers.map((value) => ({ value, label: tierLabel(value) })), format: tierLabel },
    { key: "promocion", label: "Promoción", options: facets.promotions.map(({ value, label }) => ({ value, label })),
      format: (value) => (value === "activas" ? "Cualquier promoción vigente" : value === "nuevo" ? "Nuevo producto" : value) },
    { key: "naviera", label: "Naviera", options: named(facets.cruiseLines) },
  ];
  const hasDates = query.desde || query.hasta;
  const clearDates = { desde: undefined, hasta: undefined };
  const clearHref = buildCatalogHref(query, clearDates);
  const rangeText = rangeErrors ? "" : [
    query.desde && `desde ${formatShortDate(query.desde)}`,
    query.hasta && `hasta ${formatShortDate(query.hasta)}`,
  ].filter(Boolean).join(" ");
  const priceText = priceChip(applied);
  const chips = [
    ...(hasDates && !rangeErrors ? [{ key: "fechas", text: `Salidas ${rangeText}`, changes: clearDates }] : []),
    ...(priceText ? [{ key: "precio", text: priceText, changes: { precioMin: undefined, precioMax: undefined } }] : []),
    ...(query.q ? [{ key: "q", text: `Búsqueda: ${query.q}`, changes: { q: "" } }] : []),
    ...fields.flatMap(({ key, label, format }) =>
      query[key].map((value) => ({
        key: `${key}-${encodeURIComponent(value)}`, text: `${label}: ${format?.(value) ?? value}`,
        changes: { [key]: query[key].filter((other) => other !== value) },
      }))),
    ...(query.crucero ? [{ key: "crucero", text: "Solo cruceros", changes: { crucero: false } }] : []),
  ];
  // Prototype pagination (home.tsx:110-121): first, neighbours and last, with «…» across gaps.
  const pages = [...new Set([1, page - 1, page, page + 1, totalPages])].filter((value) => value >= 1 && value <= totalPages).sort((a, b) => a - b);
  const arrow = (target: number, label: string, icon: "chevronLeft" | "chevronRight") => {
    if (target < 1 || target > totalPages) {
      return <span aria-label={label} aria-disabled="true" role="link" className={`${pageButton} border-home-border bg-home-surface text-home-muted opacity-50`}><CatalogIcon name={icon} /></span>;
    }
    const href = buildCatalogHref(query, { pagina: target });
    return <Link href={href} aria-label={label} className={`${pageButton} border-home-border bg-home-surface hover:border-home-blue`}
      onNavigate={(event) => follow(event, href, resultsId)}><CatalogIcon name={icon} /></Link>;
  };
  const { search, catalog } = homeCopy;
  const hidden = (href: string) => Array.from(new URLSearchParams(href.slice(2)), ([name, value], index) =>
    <input key={`${name}-${index}`} type="hidden" name={name} value={value} />);
  const filters = (
    <form action="/" method="get" noValidate onSubmit={(event) => submit(event)} className="min-w-0 text-home-ink-body"
      ref={(form) => {
        const range = form?.querySelector('input[name="precio_min"]')?.closest("fieldset");
        if (range) range.dataset.tour = "range";
      }}>
      <div className="flex min-h-[59px] items-center justify-between gap-[7px] border-b border-home-border-subtle px-4 py-2.5">
        <h3 className="flex items-center gap-[7px] text-[12px] font-bold max-[760px]:text-[13px]"><CatalogIcon name="sliders" size={16} />Afina tu búsqueda</h3>
        <Link href="/" className={`-my-3 inline-flex min-h-11 shrink-0 items-center px-[3px] text-[12px] font-[580] text-home-navy hover:underline ${focus}`}
          onNavigate={(event) => follow(event, "/")}>Limpiar</Link>
      </div>
      <fieldset className="grid min-w-0 gap-2.5 border-b border-home-border-subtle px-4 pb-4 text-xs max-[760px]:text-[13px]">
        <legend className="mb-2.5 pt-4 font-bold">Fecha de salida</legend>
        <CatalogDate name="desde" value={query.desde} error={rangeErrors?.desde} onChange={changeFilter} />
        <CatalogDate name="hasta" value={query.hasta} min={query.desde} error={rangeErrors?.hasta} onChange={changeFilter} />
        <p className="leading-normal text-home-muted">Selecciona las fechas en el calendario. Para una fecha exacta, elige el mismo día.</p>
        {hasDates && <Link href={clearHref} className={`${link} text-home-navy underline`}
          onNavigate={(event) => follow(event, clearHref, "desde")}>Limpiar fechas</Link>}
      </fieldset>
      {facets.price && <CatalogPrice limits={facets.price} bounds={price.bounds} edit={price.edit} cancel={price.cancel} hydrated={hydrated} />}
      {fields.map(({ key, label, options }) => {
        const values: string[] = selected[key];
        return <React.Fragment key={key}>
          {options.length > 0 && <details open={key === "promocion" || undefined} className="group min-w-0 border-t border-home-border-subtle first-of-type:border-t-0">
            <summary className={`flex min-h-[47px] cursor-pointer list-none items-center gap-1.5 px-4 py-2.5 text-[12px] font-bold max-[760px]:text-[13px] [&::-webkit-details-marker]:hidden ${focus}`}>
              <CatalogIcon name="chevronDown" size={12} className="transition-transform group-not-open:-rotate-90 motion-reduce:transition-none" />{label}
              {values.length > 0 && <span className="ml-auto text-home-filter-accent">{values.length}</span>}
            </summary>
            <div className="grid max-h-[235px] gap-0 overflow-y-auto px-4 pt-px pb-3.5">
              {options.map(({ value, label: text, count }) => <label key={value}
                className="flex min-h-11 cursor-pointer items-center gap-[7px] text-[12px] leading-[1.35] text-home-muted hover:text-home-filter-accent max-[760px]:text-[13px]">
                <input type="checkbox" name={key} value={value} checked={values.includes(value)} onChange={changeFilter} className={checkbox} />
                <span className="min-w-0 flex-1 wrap-anywhere">{text}</span>
                {count !== undefined && <small className="ml-auto shrink-0 text-[11px] text-home-muted">{count}</small>}
              </label>)}
            </div>
          </details>}
          {values.filter((value) => !options.some((option) => option.value === value)).map((value) =>
            <input key={value} type="hidden" name={key} value={value} />)}
        </React.Fragment>;
      })}
      {hidden(buildCatalogHref({ ...parseCatalogParams({}), ...(!facets.price && price.bounds), q: query.q,
        crucero: query.crucero, vista: query.vista, orden: query.orden }))}
      {modal ? <div className="sticky bottom-0 bg-home-surface pt-3"><button type="submit" data-show-results className={button}>
        Ver <span role="status">{total} resultados</span>
      </button></div>
        : !hydrated && <div className="border-t border-home-border-subtle p-[17px]"><button type="submit" className={button}>Aplicar filtros</button></div>}
    </form>
  );
  const results = (
    <>
      {rangeErrors && hydrated && !modal && <button type="button" className={`${outline} mb-3 min-[761px]:hidden`}
        onClick={() => setModal(true)}>Corregir fechas de salida</button>}
      {chips.length > 0 && (
        <div aria-label="Filtros activos" className="flex min-w-0 flex-wrap items-center gap-1.5 pb-[15px]">
          {chips.map(({ key, text, changes }, index) => {
            const href = buildCatalogHref(query, changes);
            const nextChip = chips[index + 1];
            const target = key === "q" ? "búsqueda" : "filtro";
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
          {totalPages > 1 && <nav aria-label="Páginas de resultados" className="mt-[21px] flex flex-wrap items-center justify-center gap-[5px] text-home-ink">
            {arrow(page - 1, "Página anterior", "chevronLeft")}
            {pages.map((value, index) => {
              const href = buildCatalogHref(query, { pagina: value });
              const current = value === page;
              return <React.Fragment key={value}>
                {index > 0 && value - pages[index - 1] > 1 && <span aria-hidden="true" className="text-home-muted">…</span>}
                <Link href={href} aria-label={`Página ${value}`} aria-current={current ? "page" : undefined}
                  className={`${pageButton} ${current ? "border-home-blue bg-home-blue text-white" : "border-home-border bg-home-surface hover:border-home-blue"}`}
                  onNavigate={(event) => follow(event, href, resultsId)}>{value}</Link>
              </React.Fragment>;
            })}
            {arrow(page + 1, "Página siguiente", "chevronRight")}
          </nav>}
          <p className="mt-[17px] text-center text-[11px] leading-[1.6] text-home-muted">{catalog.rateNote}</p>
        </div>
      </section>
    </>
  );

  return (
    <>
      <form key={query.q} action="/" method="get" role="search" data-tour="search" onSubmit={(event) => submit(event, resultsId)}
        className="mt-[30px] mb-[27px] flex min-w-0 items-center gap-[15px] rounded-[10px] border border-home-border-strong bg-home-surface py-[9px] pr-2.5 pl-6 shadow-[0_5px_20px_#063b8008] focus-within:border-home-navy focus-within:shadow-[0_0_0_2px_#063b8018] max-[760px]:gap-1.5 max-[760px]:py-1.5 max-[760px]:pr-1.5 max-[760px]:pl-[11px]">
        <CatalogIcon name="search" size={23} className="text-home-muted max-[530px]:size-[17px]" />
        <label className="sr-only" htmlFor={searchId}>{search.label}</label>
        <input id={searchId} type="search" name="q" defaultValue={query.q} maxLength={120} placeholder={search.placeholder}
          className="h-[39px] min-w-0 flex-1 border-0 bg-transparent text-[12px] text-home-ink outline-none placeholder:text-[#8290a1]" />
        {hidden(buildCatalogHref(query, { q: "" }))}
        <button className={`inline-flex min-h-11 items-center justify-center gap-[9px] rounded-[7px] bg-home-blue px-[27px] py-2.5 text-[11px] leading-[1.4] font-semibold whitespace-nowrap text-white hover:bg-home-blue-hover ${focus} max-[760px]:px-[9px] max-[760px]:text-[12px]`}>
          {search.submit}<CatalogIcon name="search" size={16} className="max-[760px]:hidden" />
        </button>
      </form>
      <section id="catalogo" aria-labelledby="catalog-title" className="relative isolate min-w-0 scroll-mt-10 pt-[35px] pb-10 text-home-ink-body before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:border-t before:border-home-catalog-line before:bg-home-bg before:[clip-path:inset(0_-100vmax)] before:shadow-[0_0_0_100vmax_var(--color-home-bg)] max-[760px]:pt-[26px] max-[760px]:pb-7">
        <div className="mb-[25px] flex items-end justify-between gap-5 max-[760px]:mb-5 max-[760px]:flex-wrap max-[760px]:gap-[9px]">
          <div>
            <p className="flex items-center gap-2 text-[10px] leading-[1.3] font-[780] tracking-[0.17em] text-home-muted">{catalog.eyebrow}</p>
            <h2 id="catalog-title" className="mt-[9px] mb-2 text-[24px] leading-[1.2] font-[750] tracking-[-0.8px] max-[760px]:my-[9px] max-[760px]:text-[22px]">{catalog.title}</h2>
            <p className="mt-[9px] text-[13px] text-home-muted">{catalog.description}</p>
          </div>
          <p data-tour="counter" className="mb-2 inline-flex shrink-0 items-center gap-1.5 rounded-[5px] border border-home-border bg-home-surface px-[11px] py-[7px] text-[12px] text-home-muted max-[760px]:mb-0">
            <CatalogIcon name="plane" size={15} className="text-home-blue" />{catalog.counter(catalogTotal)}
          </p>
        </div>
        <div className="flex min-w-0 items-start justify-end gap-3 pb-[23px] max-[760px]:gap-2 max-[760px]:pb-[21px]">
        {facets.promotions.length > 0 && <nav aria-label="Promociones" data-tour="promotions" className="mr-auto flex min-w-0 gap-[9px] overflow-x-auto max-[760px]:gap-[7px]">
            {[{ value: "", label: catalog.allTab, design: null }, ...facets.promotions].map(({ value, label, design }) => {
              const active = value ? query.promocion.includes(value) : !query.promocion.length;
              const valentine = design === "san_valentin";
              const href = buildCatalogHref(query, { promocion: !value ? [] : active
                ? query.promocion.filter((promotion) => promotion !== value) : [...query.promocion, value] });
              const colors = valentine
                ? "border-promo-heart bg-promo-heart font-bold text-white hover:border-promo-heart-active hover:bg-promo-heart-active aria-pressed:border-promo-heart-active aria-pressed:bg-promo-heart-active focus-visible:outline-white"
                : `font-[550] focus-visible:outline-home-accent ${active ? "border-home-blue bg-home-blue text-white" : "border-home-tab-border bg-home-surface text-home-tab-ink hover:border-home-navy hover:text-home-navy"}`;
              // Reserve the check and gap equally on both sides so the last tab stays in view.
              const padding = valentine && !active ? "px-[27.5px] max-[760px]:px-[24.5px]" : "px-[17px] max-[760px]:px-3.5";
              return <Link key={value} href={href} aria-current={(active && !valentine) || undefined}
                role={valentine ? "button" : undefined} aria-pressed={valentine ? active : undefined}
                onKeyDown={valentine ? (event) => { if (event.key === " " && !event.repeat) follow(event, href); } : undefined}
                className={`inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-[6px] border py-[11px] text-[12px] whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:-outline-offset-4 max-[760px]:py-2.5 max-[760px]:text-[11px] ${padding} ${colors}`}
                onNavigate={(event) => follow(event, href)}>
                {valentine && <Heart size={15} fill="currentColor" aria-hidden="true" />}
                {label}
                {valentine && active && <Check size={15} strokeWidth={3} aria-hidden="true" />}
              </Link>;
            })}
          </nav>}
        <CatalogTour hydrated={hydrated} />
      </div>
        <div className="grid min-w-0 items-start gap-5 max-[760px]:block min-[761px]:grid-cols-[220px_minmax(0,1fr)] min-[761px]:gap-[17px] min-[1141px]:grid-cols-[270px_minmax(0,1fr)] min-[1141px]:gap-[26px]">
          <aside data-tour="filters" aria-label="Filtros del catálogo" className="min-w-0 min-[761px]:sticky min-[761px]:top-12 min-[761px]:max-h-[calc(100dvh-4rem)] min-[761px]:overflow-y-auto min-[761px]:rounded-home-lg min-[761px]:border min-[761px]:border-home-panel-border min-[761px]:bg-home-surface min-[761px]:[scrollbar-width:thin]">
            {modal ? <dialog aria-labelledby="catalog-dialog-title" ref={(element) => { if (element && !element.open) element.showModal(); }}
              onClose={() => { price.flush(); setModal(false); trigger.current?.focus(); }}
              className="fixed inset-x-0 top-auto bottom-0 m-0 max-h-[90dvh] w-full max-w-none overflow-y-auto rounded-t-[15px] bg-home-surface px-[22px] pt-[25px] pb-[max(18px,env(safe-area-inset-bottom))] text-home-ink shadow-home-modal backdrop:bg-home-backdrop/60 [&_details]:px-0 [&_fieldset]:px-0">
              <div className="flex items-center justify-between">
                <h2 id="catalog-dialog-title" className="text-xl font-bold">Filtros del catálogo</h2>
                <button type="button" className={link} onClick={(event) => event.currentTarget.closest("dialog")?.close()}>Cerrar</button>
              </div>
              <p className="mb-3 text-home-muted">Combina los filtros para afinar tu búsqueda.</p>
              {filters}
            </dialog> : <details open={hydrated || !!rangeErrors || undefined} className={`min-w-0 max-[760px]:mb-4 max-[760px]:rounded-home-lg max-[760px]:border max-[760px]:border-home-panel-border max-[760px]:bg-home-surface min-[761px]:[&::details-content]:[content-visibility:visible] ${hydrated ? "hidden min-[761px]:block" : ""}`}>
              <summary className={`flex min-h-11 cursor-pointer list-none items-center gap-[9px] px-4 py-3 text-[11px] font-semibold text-home-navy min-[761px]:hidden ${focus}`}>Filtros</summary>
              {filters}
            </details>}
          </aside>
          <div className="@container min-w-0">
            {banner}
            <div className="flex min-w-0 items-center justify-between gap-2.5 pt-px pb-[17px] @max-[620px]:flex-wrap max-[760px]:flex-wrap max-[760px]:pb-4">
              <div id={resultsId} tabIndex={-1} className={focus}>
                <p role="status" className="mb-[3px] text-[13px] text-home-toolbar-ink max-[760px]:text-[12px]">{pending ? "Cargando programas de Megatravel…"
                  : <><strong className="font-bold text-home-ink-body">{total}</strong> {total === 1 ? "programa encontrado" : "programas encontrados"}</>}</p>
                <p className="text-[11px] text-home-toolbar-hint max-[760px]:text-[10px]">{total ? `Mostrando ${(page - 1) * CATALOG_PAGE_SIZE + 1}–${Math.min(page * CATALOG_PAGE_SIZE, total)}` : "Prueba otra búsqueda"}</p>
              </div>
              <div data-tour="controls" className="flex min-w-0 items-center gap-2.5 @max-[620px]:flex-wrap max-[760px]:flex-wrap max-[760px]:justify-end max-[760px]:gap-[7px]">
                {hydrated && <button data-tour="mobile" ref={trigger} type="button" aria-haspopup="dialog" className={`${outline} min-[761px]:hidden`} onClick={() => setModal(true)}>
                  <CatalogIcon name="sliders" />Filtros
                  {chips.length > 0 && <span className="grid min-h-4 min-w-4 place-items-center rounded-full bg-home-navy text-[9px] text-white">{chips.length}</span>}
                </button>}
                <form action="/" method="get" onSubmit={(event) => submit(event)} className="flex min-w-0 flex-wrap items-center gap-2">
                  <label className="flex min-w-0 items-center gap-2 text-[11px] text-home-sort-label">
                    <span className="max-[760px]:sr-only">Ordenar por</span>
                    <select name="orden" value={selected.orden} onChange={changeFilter}
                      className={`min-h-11 min-w-0 rounded-[6px] border border-home-tab-border bg-home-surface py-[9px] pr-[27px] pl-[11px] text-[12px] font-[550] text-home-sort-ink max-[760px]:max-w-[143px] max-[760px]:pr-[17px] max-[760px]:pl-2 max-[760px]:text-[11px] max-[361px]:max-w-[116px] ${focus}`}>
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
                      className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[4px] px-2.5 py-1.5 text-[10px] font-[650] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-home-blue max-[760px]:min-w-11 max-[760px]:px-[9px] ${current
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
