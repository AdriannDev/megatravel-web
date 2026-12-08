"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useEffect, useOptimistic, useRef, useState, useSyncExternalStore, useTransition, type FormEvent, type ReactNode } from "react";
import { formatMonthYear } from "../../lib/content/format";
import { homeCopy } from "../../lib/content/home-copy";
import { buildCatalogHref, CATALOG_PAGE_SIZE, parseCatalogParams, type CatalogDurationRange, type CatalogListKey, type CatalogPageResult,
  type CatalogQuery, type CatalogSort, type CatalogView } from "../../lib/content/public-catalog-params";

const durations: Record<CatalogDurationRange, string> = {
  "1-7": "De 1 a 7 días", "8-14": "De 8 a 14 días", "15+": "15 días o más",
};
const sorts: Record<CatalogSort, string> = {
  destacados: "Destacados", proxima: "Salida más próxima", precio_asc: "Menor precio", precio_desc: "Mayor precio", duracion_asc: "Menor duración",
};
const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-home-navy";
const control = `min-h-11 w-full min-w-0 rounded-home-md border border-home-border-strong bg-home-surface px-3 ${focus}`;
const link = `inline-flex min-h-11 min-w-11 items-center justify-center rounded-home-md px-3 wrap-anywhere hover:underline ${focus}`;
const button = `${link} bg-home-blue font-semibold text-white hover:bg-home-blue-hover active:bg-home-navy`;
const searchId = "main-search";
const resultsId = "catalog-results";
const subscribe = () => () => {};
const cityKey = (city: string) => city.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");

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
  const named = (values: string[]) => values.map((value) => ({ value, label: value }));
  // 013 R4: the nine groups; `categoria` and `crucero` (003) have no control, only a chip and a hidden field.
  const fields: { key: Exclude<CatalogListKey, "categoria">; label: string; options: { value: string; label: string }[];
    format?: (value: string) => string }[] = [
    { key: "pais", label: "País", options: named(facets.countries) },
    { key: "zona", label: "Zona", options: facets.zones.map(({ name, count }) => ({ value: name, label: `${name} (${count})` })) },
    { key: "categoria_hotel", label: "Categoría", options: named(facets.hotelCategories) },
    { key: "aerolinea", label: "Aerolínea", options: named(facets.airlines) },
    { key: "promocion", label: "Promoción", options: facets.promotions.map(({ value, label }) => ({ value, label })),
      format: (value) => (value === "activas" ? "Cualquier promoción vigente" : value === "nuevo" ? "Nuevo producto" : value) },
    { key: "mes", label: "Mes de salida", options: facets.months.map((value) => ({ value, label: month(value) })), format: month },
    { key: "duracion", label: "Duración", options: facets.durations.map((value) => ({ value, label: durations[value] })),
      format: (value) => durations[value as CatalogDurationRange] },
    { key: "naviera", label: "Naviera", options: named(facets.cruiseLines) },
    { key: "destino", label: "Destino", options: named(facets.destinations) },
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
  const count = total === 1 ? "1 programa encontrado" : `${total} programas encontrados`;
  const { search, catalog } = homeCopy;
  const hidden = (href: string) => Array.from(new URLSearchParams(href.slice(2)), ([name, value], index) =>
    <input key={`${name}-${index}`} type="hidden" name={name} value={value} />);
  const citySearch = cityKey(city.trim());
  const filters = (
    <form action="/" method="get" noValidate onSubmit={(event) => submit(event)} className="grid min-w-0 gap-3">
      <div className="flex flex-wrap items-center justify-between gap-x-2">
        <h3 className="font-bold">Afina tu búsqueda</h3>
        <Link href="/" className={link} onNavigate={(event) => follow(event, "/")}>Limpiar</Link>
      </div>
      <fieldset className="grid min-w-0 grid-cols-2 gap-2">
        <legend className="font-semibold">Fecha de salida</legend>
        <p className="col-span-2 text-sm text-home-muted">Selecciona las fechas en el calendario. Para una fecha exacta, elige el mismo día.</p>
        {(["desde", "hasta"] as const).map((key) => <label key={key} className="grid min-w-0 gap-1 text-sm">
          {key === "desde" ? "Desde" : "Hasta"}
          <input type="date" name={key} className={`${control} px-1`} value={selected[key] ?? ""}
            min={key === "hasta" ? selected.desde ?? undefined : undefined} onChange={changeFilter} />
        </label>)}
        {selected.desde && selected.hasta && selected.desde > selected.hasta &&
          <p role="alert" className="col-span-2 text-sm text-home-new-bg">La fecha «Hasta» debe ser igual o posterior a «Desde».</p>}
      </fieldset>
      {fields.map(({ key, label, options }) => {
        const values: string[] = selected[key];
        const matches = (value: string) => key !== "destino" || cityKey(value).includes(citySearch);
        return <React.Fragment key={key}>
          {options.length > 0 && <details className="min-w-0 border-t border-home-border">
            <summary className={`min-h-11 cursor-pointer py-3 font-semibold ${focus}`}>{label}</summary>
            {key === "destino" && hydrated && <input type="search" aria-label="Filtrar ciudades" placeholder="Buscar ciudad…"
              className={control} value={city} onChange={(event) => setCity(event.target.value)}
              onKeyDown={(event) => { if (event.key === "Enter") event.preventDefault(); }} />}
            <div className="max-h-60 overflow-y-auto px-1">
              {options.map(({ value, label: text }) => <label key={value}
                className={values.includes(value) || matches(value) ? "flex min-h-11 items-center gap-2 text-sm wrap-anywhere" : "hidden"}>
                <input type="checkbox" name={key} value={value} checked={values.includes(value)} onChange={changeFilter}
                  className={`size-4 shrink-0 accent-home-blue ${focus}`} />{text}
              </label>)}
              {!options.some(({ value }) => matches(value)) && <p className="text-sm text-home-muted">Sin ciudades coincidentes</p>}
            </div>
          </details>}
          {values.filter((value) => !options.some((option) => option.value === value)).map((value) =>
            <input key={value} type="hidden" name={key} value={value} />)}
        </React.Fragment>;
      })}
      {hidden(buildCatalogHref({ ...parseCatalogParams({}), q: query.q, categoria: query.categoria,
        crucero: query.crucero, vista: query.vista, orden: query.orden }))}
      {modal ? <button type="button" className={`${button} sticky bottom-0`}
        onClick={(event) => event.currentTarget.closest("dialog")?.close()}>Ver {total} resultados</button>
        : <button type="submit" className={button}>Aplicar filtros</button>}
    </form>
  );
  const results = (
    <>
      {chips.length > 0 && (
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {chips.map(({ key, text, changes }, index) => {
            const href = buildCatalogHref(query, changes);
            const nextChip = chips[index + 1];
            const target = key === "q" ? "búsqueda" : key === "desde" || key === "hasta" ? "fecha" : "filtro";
            return <Link key={key} id={`catalog-chip-${key}`} href={href} aria-label={`Quitar ${target}: ${text}`}
              className={`${link} max-w-full gap-2 bg-home-chip-bg`}
              onNavigate={(event) => follow(event, href, nextChip ? `catalog-chip-${nextChip.key}` : searchId)}>
              <span className="min-w-0">{text}</span><span aria-hidden="true">×</span>
            </Link>;
          })}
          <Link href="/" className={link} onNavigate={(event) => follow(event, "/", searchId)}>Limpiar filtros</Link>
        </div>
      )}
      <section aria-label="Resultados" className="grid min-w-0 gap-4">
        <div aria-busy={pending} className="grid min-w-0 gap-4">
          {pending ? loading : children}
          {totalPages > 1 && <nav aria-label="Páginas de resultados" className="flex flex-wrap items-center gap-2">
            {previous && <Link href={previous} className={link} onNavigate={(event) => follow(event, previous, resultsId)}>Página anterior</Link>}
            <span aria-current="page">Página {page} de {totalPages}</span>
            {next && <Link href={next} className={link} onNavigate={(event) => follow(event, next, resultsId)}>Página siguiente</Link>}
          </nav>}
          {total > 0 && <p className="text-sm text-home-muted">{catalog.rateNote}</p>}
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
      <section id="catalogo" aria-labelledby="catalog-title" className="relative isolate grid min-w-0 scroll-mt-10 gap-4 py-6 before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:border-t before:border-home-border-subtle before:bg-home-bg before:[clip-path:inset(0_-100vmax)] before:shadow-[0_0_0_100vmax_var(--color-home-bg)]">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-wider text-home-navy">{catalog.eyebrow}</p>
            <h2 id="catalog-title" className="text-2xl font-bold">{catalog.title}</h2>
            <p className="text-home-muted">{catalog.description}</p>
          </div>
          <p className="hidden shrink-0 items-center gap-2 text-sm text-home-muted before:size-2 before:rounded-full before:bg-home-counter-dot min-[761px]:flex">
            {catalog.counter(catalogTotal)}
          </p>
        </div>
        {facets.promotions.length > 0 && <nav aria-label="Promociones" className="flex min-w-0 gap-2 overflow-x-auto p-1">
          {[{ value: "", label: "Todos los programas" }, ...facets.promotions].map(({ value, label }) => {
            const active = value ? query.promocion.includes(value) : !query.promocion.length;
            const href = buildCatalogHref(query, { promocion: !value ? [] : active
              ? query.promocion.filter((promotion) => promotion !== value) : [...query.promocion, value] });
            return <Link key={value} href={href} aria-current={active || undefined}
              className={`${link} shrink-0 border border-home-border ${active ? "bg-home-blue text-white" : "bg-home-surface"}`}
              onNavigate={(event) => follow(event, href)}>{label}</Link>;
          })}
        </nav>}
        <div className="grid min-w-0 items-start gap-4 min-[761px]:grid-cols-[248px_minmax(0,1fr)] xl:grid-cols-[272px_minmax(0,1fr)]">
          <aside aria-label="Filtros del catálogo" className="min-w-0 min-[761px]:sticky min-[761px]:top-12 min-[761px]:max-h-[calc(100dvh-4rem)] min-[761px]:overflow-y-auto">
            {hydrated && <button ref={trigger} type="button" aria-haspopup="dialog" className={`${link} border border-home-border bg-home-surface min-[761px]:hidden`}
              onClick={() => setModal(true)}>Filtros{chips.length > 0 && ` (${chips.length})`}</button>}
            {modal ? <dialog aria-labelledby="catalog-dialog-title" ref={(element) => { if (element && !element.open) element.showModal(); }}
              onClose={() => { setModal(false); setCity(""); trigger.current?.focus(); }}
              className="fixed inset-x-0 top-auto bottom-0 m-0 max-h-[90dvh] w-full max-w-none overflow-y-auto rounded-t-home-xl bg-home-surface p-4 text-home-ink shadow-home-modal backdrop:bg-home-backdrop/60">
              <div className="flex items-center justify-between">
                <h2 id="catalog-dialog-title" className="text-xl font-bold">Filtros del catálogo</h2>
                <button type="button" className={link} onClick={(event) => event.currentTarget.closest("dialog")?.close()}>Cerrar</button>
              </div>
              <p className="mb-3 text-home-muted">Combina destinos, fechas y promociones.</p>
              {filters}
            </dialog> : <details className={`rounded-home-lg border border-home-border bg-home-surface p-3 min-[761px]:[&::details-content]:[content-visibility:visible] ${hydrated ? "hidden min-[761px]:block" : ""}`}>
              <summary className={`min-h-11 cursor-pointer py-3 font-semibold min-[761px]:hidden ${focus}`}>Filtros</summary>
              {filters}
            </details>}
          </aside>
          <div className="grid min-w-0 gap-4">
            {!chips.length && total > 0 && banner}
            <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
              <div id={resultsId} tabIndex={-1} className={focus}>
                <p role="status" className="font-semibold">{pending ? "Cargando programas de Megatravel…" : count}</p>
                <p className="text-sm text-home-muted">{total ? `Mostrando ${(page - 1) * CATALOG_PAGE_SIZE + 1}–${Math.min(page * CATALOG_PAGE_SIZE, total)}` : "Prueba otra búsqueda"}</p>
              </div>
              <div className="flex min-w-0 flex-wrap items-end gap-2">
                <form action="/" method="get" onSubmit={(event) => submit(event)} className="flex min-w-0 flex-wrap items-end gap-2">
                  <label className="grid min-w-0 gap-1 text-sm">Ordenar por
                    <select name="orden" className={control} value={selected.orden} onChange={changeFilter}>
                      {Object.entries(sorts).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                  </label>
                  {hidden(buildCatalogHref(query, { orden: "destacados" }))}
                  {!hydrated && <button className={link}>Aplicar orden</button>}
                </form>
                {(["tarjetas", "lista"] as const).map((view: CatalogView) => {
                  const href = buildCatalogHref(query, { vista: view, pagina: page });
                  const label = view === "tarjetas" ? "Tarjetas" : "Lista";
                  return <Link key={view} href={href} aria-current={query.vista === view || undefined} aria-label={label}
                    className={`${link} gap-2 border border-home-border ${query.vista === view ? "bg-home-blue text-white" : "bg-home-surface"}`}
                    onNavigate={(event) => follow(event, href)}>
                    <span aria-hidden="true">{view === "tarjetas" ? "▦" : "☰"}</span><span className="hidden min-[761px]:inline">{label}</span>
                  </Link>;
                })}
              </div>
            </div>
            {results}
          </div>
        </div>
      </section>
    </>
  );
}
