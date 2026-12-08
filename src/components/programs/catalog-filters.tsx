"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useEffect, useRef, useTransition, type FormEvent, type ReactNode } from "react";
import { formatMonthYear } from "../../lib/content/format";
import { buildCatalogHref, parseCatalogParams, type CatalogDurationRange, type CatalogListKey, type CatalogPageResult,
  type CatalogQuery, type CatalogSort, type CatalogView } from "../../lib/content/public-catalog-params";

const durations: Record<CatalogDurationRange, string> = {
  "1-7": "De 1 a 7 días", "8-14": "De 8 a 14 días", "15+": "15 días o más",
};
const sorts: Record<CatalogSort, string> = {
  destacados: "Destacados", proxima: "Próxima salida", precio_asc: "Menor precio", precio_desc: "Mayor precio", duracion_asc: "Menor duración",
};
/** Default `vista` (api.md §2): left out of the URL. */
const defaultView: CatalogView = "tarjetas";
const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-web-focus";
const control = `min-h-11 w-full min-w-0 rounded-lg border border-web-border bg-web-surface px-3 text-web-ink ${focus}`;
const link = `inline-flex min-h-11 min-w-11 items-center rounded-lg px-3 text-web-brand wrap-anywhere hover:underline ${focus}`;
const searchId = "catalog-search";
const resultsId = "catalog-results";

export function CatalogFilters({ query, facets, total, page, totalPages, children }:
  Pick<CatalogPageResult, "facets" | "total" | "page" | "totalPages"> & { query: CatalogQuery; children: ReactNode }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const intent = useRef<{ href: string; id: string } | null>(null);
  const appliedHref = buildCatalogHref(query);

  useEffect(() => {
    if (pending || !intent.current) return;
    const { href, id } = intent.current;
    intent.current = null;
    if (href === appliedHref) document.getElementById(id)?.focus();
  }, [pending, appliedHref]);

  function navigate(href: string, id: string) {
    intent.current = { href, id };
    startTransition(() => router.push(href, { scroll: false }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const raw: Record<string, string[]> = {};
    for (const [key, value] of new FormData(form)) (raw[key] ??= []).push(String(value));
    const href = buildCatalogHref(parseCatalogParams(raw));
    if (href === appliedHref) form.reset();
    navigate(href, resultsId);
  }

  function follow(event: { preventDefault(): void }, href: string, id: string) {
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
    { key: "categoria_hotel", label: "Categoría de hotel", options: named(facets.hotelCategories) },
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
  const count = total === 1 ? "1 programa" : `${total} programas`;

  return (
    <div className="grid min-w-0 gap-8">
      <form key={appliedHref} action="/" method="get" role="search" onSubmit={submit} className="grid min-w-0 gap-4">
        <label className="grid min-w-0 gap-2" htmlFor={searchId}>
          Buscar programas
          <input id={searchId} className={control} type="search" name="q" defaultValue={query.q}
            maxLength={120} placeholder="Destino, hotel o código MTPE" />
        </label>
        <details className="min-w-0 md:[&::details-content]:[content-visibility:visible]" onKeyDown={(event) => {
          const panel = event.currentTarget;
          const trigger = panel.querySelector("summary");
          if (event.key !== "Escape" || !panel.open || !trigger?.getClientRects().length) return;
          event.preventDefault();
          panel.open = false;
          trigger.focus();
        }}>
          <summary className={`min-h-11 cursor-pointer rounded-lg border border-web-border px-3 py-2.5 md:hidden ${focus}`}>Filtros</summary>
          <div className="mt-4 grid min-w-0 gap-4 md:mt-0 md:grid-cols-2 xl:grid-cols-4">
            {(["desde", "hasta"] as const).map((key) => <label key={key} className="grid min-w-0 gap-2">
              {key === "desde" ? "Salida desde" : "Salida hasta"}
              <input type="date" name={key} className={control} defaultValue={query[key] ?? ""} />
            </label>)}
            {fields.map(({ key, label, options, format }) => {
              const selected: string[] = query[key];
              return <label key={key} className="grid min-w-0 gap-2">
                {label}
                <select name={key} multiple className={control} defaultValue={selected}>
                  {selected.filter((value) => !options.some((option) => option.value === value)).map((value) => (
                    <option key={value} hidden value={value}>{format?.(value) ?? value}</option>
                  ))}
                  {options.map(({ value, label: text }) => <option key={value} value={value}>{text}</option>)}
                </select>
              </label>;
            })}
            {query.categoria.map((value) => <input key={value} type="hidden" name="categoria" value={value} />)}
            {query.crucero && <input type="hidden" name="crucero" value="1" />}
            {query.vista !== defaultView && <input type="hidden" name="vista" value={query.vista} />}
          </div>
        </details>
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <label className="grid min-w-0 gap-2">Ordenar por
            <select name="orden" className={control} defaultValue={query.orden}>
              {Object.entries(sorts).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <button className={`min-h-11 min-w-11 rounded-lg bg-web-brand px-4 font-semibold text-web-on-brand ${focus}`}>Buscar</button>
        </div>
      </form>
      {(chips.length > 0 || query.orden !== "destacados") && (
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {chips.map(({ key, text, changes }, index) => {
            const href = buildCatalogHref(query, changes);
            const nextChip = chips[index + 1];
            return <Link key={key} id={`catalog-chip-${key}`} href={href} aria-label={`Quitar ${text}`}
              className={`${link} max-w-full gap-2 border border-web-border`}
              onNavigate={(event) => follow(event, href, nextChip ? `catalog-chip-${nextChip.key}` : searchId)}>
              <span className="min-w-0">{text}</span><span aria-hidden="true">×</span>
            </Link>;
          })}
          <Link href="/" className={link} onNavigate={(event) => follow(event, "/", searchId)}>Limpiar filtros</Link>
        </div>
      )}
      <section aria-labelledby={resultsId} className="grid min-w-0 gap-4">
        <h2 id={resultsId} tabIndex={-1} className={`text-xl font-semibold ${focus}`}>Resultados</h2>
        <p role="status" className="text-web-muted">{pending ? "Buscando programas…" : count}</p>
        <div aria-busy={pending} className="grid min-w-0 gap-4">
          {children}
          {totalPages > 1 && <nav aria-label="Páginas de resultados" className="flex flex-wrap items-center gap-2">
            {previous && <Link href={previous} className={link} onNavigate={(event) => follow(event, previous, resultsId)}>Anterior</Link>}
            <span aria-current="page">Página {page} de {totalPages}</span>
            {next && <Link href={next} className={link} onNavigate={(event) => follow(event, next, resultsId)}>Siguiente</Link>}
          </nav>}
        </div>
      </section>
    </div>
  );
}
