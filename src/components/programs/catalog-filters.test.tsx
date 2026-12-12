import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import {
  buildCatalogHref, type CatalogFacetOptions, CATALOG_PAGE_SIZE, parseCatalogParams, type RawCatalogParams,
} from "../../lib/content/public-catalog-params";
import { CatalogFilters } from "./catalog-filters";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const facets: CatalogFacetOptions = {
  countries: ["Turquía", "Grecia"], zones: [{ name: "Europa", count: 3 }], hotelCategories: ["Superior"], airlines: ["Iberia"],
  promotions: [{ value: "nuevo", label: "Nuevo producto", style: "nuevo" }, { value: "FLASH SALE", label: "FLASH SALE", style: "flash_sale" }],
  months: ["2027-01"], durations: ["15+"], cruiseLines: ["MSC"], destinations: ["Estambul"],
};
const raw = {
  q: "Estambul hotel", desde: "2027-01-05", hasta: "2027-01-31", pais: ["Turquía", "Grecia"], zona: "Europa", mes: "2027-01",
  duracion: "15+", categoria: "Clásico", promocion: ["nuevo", "FLASH SALE"], categoria_hotel: "Superior", aerolinea: "Iberia",
  naviera: "MSC", destino: "Estambul", crucero: "1", orden: "precio_asc", vista: "lista", pagina: "2",
};

function render(params: RawCatalogParams, total = 25, page = 2) {
  return renderToStaticMarkup(<CatalogFilters query={parseCatalogParams(params)} facets={facets}
    total={total} catalogTotal={25} page={page} totalPages={Math.ceil(total / CATALOG_PAGE_SIZE)}><article>Viaje</article></CatalogFilters>);
}

test("restores the nine groups, dates, legacy filters, view and order in the native GET panel", () => {
  const html = render(raw);
  expect(html).toMatch(/<form\b(?=[^>]*action="\/")(?=[^>]*method="get")(?=[^>]*role="search")/);
  expect(html).toMatch(/<input\b(?=[^>]*name="q")(?=[^>]*maxLength="120")(?=[^>]*value="Estambul hotel")/);
  const panel = html.match(/<summary\b[^>]*>Filtros<\/summary>(<form\b[^>]*method="get".*?<\/form>)/)?.[1] ?? "";
  expect(panel).toMatch(/<button\b[^>]*type="submit"[^>]*>Aplicar filtros<\/button>/);
  expect(panel).not.toMatch(/Buscar ciudad|Origen|name="pagina"/);
  const query = parseCatalogParams(raw);
  for (const name of ["pais", "zona", "mes", "duracion", "promocion", "categoria_hotel", "aerolinea", "naviera", "destino"] as const) {
    for (const value of query[name]) {
      expect(panel).toMatch(new RegExp(`<input\\b(?=[^>]*name="${name}")(?=[^>]*type="checkbox")(?=[^>]*value="${value.replace("+", "\\+")}")(?=[^>]*checked="")`));
    }
  }
  expect(html).toMatch(/<select name="orden"[^>]*>(?:(?!<\/select>).)*value="precio_asc" selected=""/);
  expect(html).toMatch(/<input\b(?=[^>]*type="date")(?=[^>]*name="desde")(?=[^>]*value="2027-01-05")/);
  expect(html).toMatch(/<input\b(?=[^>]*type="date")(?=[^>]*name="hasta")(?=[^>]*value="2027-01-31")/);
  for (const [name, value] of [["categoria", "Clásico"], ["crucero", "1"], ["vista", "lista"], ["orden", "precio_asc"], ["q", "Estambul hotel"]]) {
    expect(panel).toContain(`<input type="hidden" name="${name}" value="${value}"/>`);
  }
  expect(html).toMatch(/>Europa<\/span><small[^>]*>3<\/small><\/label>/);
  expect(html).toContain("Enero de 2027");
  expect(html).not.toContain('name="pagina"');
});

test("builds chip and page links from the same query with accessible names and current position", () => {
  const html = render(raw).replaceAll("&amp;", "&");
  const query = parseCatalogParams(raw);
  const withoutPromotion = buildCatalogHref(query, { promocion: ["nuevo"] });
  expect(html).toContain(`href="${withoutPromotion}"><span class="min-w-0">Promoción: FLASH SALE`);
  expect(html).toContain(`href="${buildCatalogHref(query, { pais: ["Grecia"] })}"><span class="min-w-0">País: Turquía`);
  for (const text of ["Solo cruceros", "Categoría: Clásico", "Promoción: Nuevo producto", "Naviera: MSC"]) {
    expect(html).toContain(`aria-label="Quitar filtro: ${text}"`);
  }
  expect(html).toContain('aria-label="Quitar fecha: Desde: 2027-01-05"');
  expect(html).toMatch(/href="\/">Limpiar filtros/);
  expect(html).toMatch(/id="catalog-results" tabindex="-1".*role="status"[^>]*><strong[^>]*>25<\/strong> programas encontrados.*<article>Viaje<\/article>.*Páginas de resultados/);
  expect(html).toContain(`href="${buildCatalogHref(query, { pagina: 1 })}">Página anterior`);
  expect(html).toContain('aria-current="page">Página 2 de 3');
  expect(html).toContain(`href="${buildCatalogHref(query, { pagina: 3 })}">Página siguiente`);
  const views = [...html.matchAll(/<a\b[^>]*aria-label="Ver en (tarjetas|lista)"[^>]*>/g)].map(([tag]) => tag);
  expect(views[0]).toContain(`href="${buildCatalogHref(query, { vista: "tarjetas" })}"`);
  expect(views[1]).toMatch(/aria-current="true"/);
});

test("omits out-of-range links and hides pagination for one page", () => {
  expect(render({}, 25, 1)).not.toContain(">Página anterior<");
  expect(render({}, 25, 3)).not.toContain(">Página siguiente<");
  expect(render({}, 12, 1)).not.toContain("Páginas de resultados");
  expect(render({}, 1, 1)).toMatch(/role="status"[^>]*><strong[^>]*>1<\/strong> programa encontrado</);
});

test("escapes unmatched values and retains them through a native form submission", () => {
  const html = render({ q: '<img src="x">', pais: "<País>", mes: "2027-13", orden: "invalid" }, 0, 1);
  expect(html).toContain("Búsqueda: &lt;img src=&quot;x&quot;&gt;");
  expect(html).toContain('<input type="hidden" name="pais" value="&lt;País&gt;"/>');
  expect(html).toContain('<option value="destacados" selected="">Destacados');
  expect(html).not.toMatch(/<img\b|2027-13/);
});
