import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import { buildCatalogHref, CATALOG_PAGE_SIZE, parseCatalogParams, type RawCatalogParams } from "../../lib/content/public-catalog-params";
import { CatalogFilters } from "./catalog-filters";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const facets = {
  countries: ["Turquía"], zones: ["Europa"], months: ["2027-01"], categories: ["Clásico"],
  promotions: ["FLASH SALE"], hasCruises: true,
};
const raw = {
  q: "Estambul hotel", pais: "Turquía", zona: "Europa", mes: "2027-01", duracion: "15+",
  categoria: "Clásico", promocion: "FLASH SALE", crucero: "1", orden: "precio_asc", pagina: "2",
};

function render(params: RawCatalogParams, total = 25, page = 2) {
  return renderToStaticMarkup(<CatalogFilters query={parseCatalogParams(params)} facets={facets}
    total={total} page={page} totalPages={Math.ceil(total / CATALOG_PAGE_SIZE)}><article>Viaje</article></CatalogFilters>);
}

test("restores the seven filters and order in one progressively enhanced GET form", () => {
  const html = render(raw);
  expect(html).toMatch(/<form\b(?=[^>]*action="\/")(?=[^>]*method="get")(?=[^>]*role="search")/);
  expect(html).toMatch(/Buscar programas<input\b(?=[^>]*name="q")(?=[^>]*maxLength="120")(?=[^>]*value="Estambul hotel")/);
  expect(html).toMatch(/<details\b.*<summary\b[^>]*>Filtros<\/summary>.*md:grid-cols-2 xl:grid-cols-4/);
  expect(html).toMatch(/<\/details>.*Ordenar por.*<button\b[^>]*>Buscar<\/button><\/div><\/form>/);
  for (const name of ["pais", "zona", "mes", "duracion", "categoria", "promocion", "orden"] as const) {
    expect(html).toMatch(new RegExp(`<select name="${name}"[^>]*>(?:(?!</select>).)*value="${raw[name].replace("+", "\\+")}" selected=""`));
  }
  expect(html).toMatch(/<input\b(?=[^>]*type="checkbox")(?=[^>]*name="crucero")(?=[^>]*checked="")(?=[^>]*value="1")/);
  expect(html).toContain("Enero de 2027");
  expect(html).not.toContain('name="pagina"');
});

test("builds chip and page links from the same query with accessible names and current position", () => {
  const html = render(raw).replaceAll("&amp;", "&");
  const query = parseCatalogParams(raw);
  const withoutPromotion = buildCatalogHref(query, { promocion: null });
  expect(html).toContain(`href="${withoutPromotion}"><span class="min-w-0">Promoción: FLASH SALE`);
  expect(html).toContain('aria-label="Quitar Solo cruceros"');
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
  expect(html).toContain('<option value="proxima" selected="">Próxima salida');
  expect(html).not.toMatch(/<img\b|2027-13/);
});
