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
    total={total} page={page} totalPages={Math.ceil(total / CATALOG_PAGE_SIZE)}><article>Viaje</article></CatalogFilters>);
}

test("restores the nine groups, the date range, the 003 filters, the view and the order in one GET form", () => {
  const html = render(raw);
  expect(html).toMatch(/<form\b(?=[^>]*action="\/")(?=[^>]*method="get")(?=[^>]*role="search")/);
  expect(html).toMatch(/Buscar programas<input\b(?=[^>]*name="q")(?=[^>]*maxLength="120")(?=[^>]*value="Estambul hotel")/);
  expect(html).toMatch(/<details\b.*<summary\b[^>]*>Filtros<\/summary>.*md:grid-cols-2 xl:grid-cols-4/);
  expect(html).toMatch(/<\/details>.*Ordenar por.*<button\b[^>]*>Buscar<\/button><\/div><\/form>/);
  const query = parseCatalogParams(raw);
  for (const name of ["pais", "zona", "mes", "duracion", "promocion", "categoria_hotel", "aerolinea", "naviera", "destino"] as const) {
    for (const value of query[name]) {
      expect(html).toMatch(new RegExp(`<select name="${name}" multiple=""[^>]*>(?:(?!</select>).)*value="${value.replace("+", "\\+")}" selected=""`));
    }
  }
  expect(html).toMatch(/<select name="orden"[^>]*>(?:(?!<\/select>).)*value="precio_asc" selected=""/);
  expect(html).toMatch(/<input\b(?=[^>]*type="date")(?=[^>]*name="desde")(?=[^>]*value="2027-01-05")/);
  expect(html).toMatch(/<input\b(?=[^>]*type="date")(?=[^>]*name="hasta")(?=[^>]*value="2027-01-31")/);
  for (const [name, value] of [["categoria", "Clásico"], ["crucero", "1"], ["vista", "lista"]]) {
    expect(html).toContain(`<input type="hidden" name="${name}" value="${value}"/>`);
  }
  expect(html).toContain(">Europa (3)</option>");
  expect(html).toContain("Enero de 2027");
  expect(html).not.toContain('name="pagina"');
});

test("builds chip and page links from the same query with accessible names and current position", () => {
  const html = render(raw).replaceAll("&amp;", "&");
  const query = parseCatalogParams(raw);
  const withoutPromotion = buildCatalogHref(query, { promocion: ["nuevo"] });
  expect(html).toContain(`href="${withoutPromotion}"><span class="min-w-0">Promoción: FLASH SALE`);
  expect(html).toContain(`href="${buildCatalogHref(query, { pais: ["Grecia"] })}"><span class="min-w-0">País: Turquía`);
  for (const text of ["Solo cruceros", "Categoría: Clásico", "Promoción: Nuevo producto", "Desde: 2027-01-05", "Naviera: MSC"]) {
    expect(html).toContain(`aria-label="Quitar ${text}"`);
  }
  expect(html).toMatch(/href="\/">Limpiar filtros/);
  expect(html).toMatch(/id="catalog-results" tabindex="-1".*role="status"[^>]*>25 programas.*<article>Viaje<\/article>.*Páginas de resultados/);
  expect(html).toContain(`href="${buildCatalogHref(query, { pagina: 1 })}">Anterior`);
  expect(html).toContain('aria-current="page">Página 2 de 3');
  expect(html).toContain(`href="${buildCatalogHref(query, { pagina: 3 })}">Siguiente`);
});

test("omits out-of-range links and hides pagination for one page", () => {
  expect(render({}, 25, 1)).not.toContain(">Anterior<");
  expect(render({}, 25, 3)).not.toContain(">Siguiente<");
  expect(render({}, 12, 1)).not.toContain("Páginas de resultados");
  expect(render({}, 1, 1)).toMatch(/role="status"[^>]*>1 programa</);
});

test("escapes unmatched values and retains them through a native form submission", () => {
  const html = render({ q: '<img src="x">', pais: "<País>", mes: "2027-13", orden: "invalid" }, 0, 1);
  expect(html).toContain("Búsqueda: &lt;img src=&quot;x&quot;&gt;");
  expect(html).toContain('<option hidden="" value="&lt;País&gt;" selected="">&lt;País&gt;</option>');
  expect(html).toContain('<option value="destacados" selected="">Destacados');
  expect(html).not.toMatch(/<img\b|2027-13/);
});
