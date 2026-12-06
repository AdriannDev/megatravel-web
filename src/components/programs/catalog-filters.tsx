"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useEffect, useRef, useTransition, type FormEvent, type ReactNode } from "react";
import { formatMonthYear } from "../../lib/content/format";
import { buildCatalogHref, CATALOG_DURATIONS, parseCatalogParams, type CatalogDurationRange,
  type CatalogPageResult, type CatalogQuery, type CatalogSort } from "../../lib/content/public-catalog-params";

const durations: Record<CatalogDurationRange, string> = {
  "1-7": "De 1 a 7 días", "8-14": "De 8 a 14 días", "15+": "15 días o más",
};
const sorts: Record<CatalogSort, string> = {
  proxima: "Próxima salida", precio_asc: "Menor precio", precio_desc: "Mayor precio", duracion_asc: "Menor duración",
};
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
    const entries = Array.from(new FormData(form), ([key, value]) => [key, String(value)]);
    const href = buildCatalogHref(parseCatalogParams(Object.fromEntries(entries)));
    if (href === appliedHref) form.reset();
    navigate(href, resultsId);
  }

  function follow(event: { preventDefault(): void }, href: string, id: string) {
    event.preventDefault();
    navigate(href, id);
  }

  const fields: { key: "pais" | "zona" | "mes" | "duracion" | "categoria" | "promocion";
    label: string; all: string; values: string[]; format?: (value: string) => string }[] = [
    { key: "pais", label: "País", all: "Todos los países", values: facets.countries },
    { key: "zona", label: "Zona", all: "Todas las zonas", values: facets.zones },
    { key: "mes", label: "Mes de salida", all: "Todos los meses", values: facets.months,
      format: (value: string) => formatMonthYear(`${value}-01`).replace(/ (\d+)$/, " de $1") },
    { key: "duracion", label: "Duración", all: "Cualquier duración", values: Object.keys(CATALOG_DURATIONS),
      format: (value: string) => durations[value as CatalogDurationRange] },
    { key: "categoria", label: "Categoría", all: "Todas las categorías", values: facets.categories },
    { key: "promocion", label: "Promoción", all: "Con o sin promoción",
      values: facets.promotions.length ? [...new Set(["activas", ...facets.promotions])] : [],
      format: (value: string) => value === "activas" ? "Cualquier promoción vigente" : value },
  ];
  const chips = [
    ...(query.q ? [{ key: "q", text: `Búsqueda: ${query.q}`, changes: { q: "" } }] : []),
    ...fields.flatMap(({ key, label, format }) => {
      const value = query[key];
      return value ? [{ key, text: `${label}: ${format?.(value) ?? value}`, changes: { [key]: null } }] : [];
    }),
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
            {fields.map(({ key, label, all, values, format }) => {
              const selected = query[key];
              return <label key={key} className="grid min-w-0 gap-2">
                {label}
                <select name={key} className={control} defaultValue={selected ?? ""}>
                  <option value="">{all}</option>
                  {selected && !values.includes(selected) && (
                    <option hidden value={selected}>{format?.(selected) ?? selected}</option>
                  )}
                  {values.map((value) => <option key={value} value={value}>{format?.(value) ?? value}</option>)}
                </select>
              </label>;
            })}
            <label className="flex min-h-11 items-center gap-2 self-end">
              <input name="crucero" type="checkbox" value="1" defaultChecked={query.crucero}
                disabled={!facets.hasCruises && !query.crucero} className={`size-5 accent-web-brand ${focus}`} />
              Solo cruceros
            </label>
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
      {(chips.length > 0 || query.orden !== "proxima") && (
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
