import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import {
  buildCatalogHref, catalogRangeErrors, type CatalogFacetOptions, CATALOG_PAGE_SIZE, parseCatalogParams, type RawCatalogParams,
} from "../../lib/content/public-catalog-params";
import { CatalogFilters } from "./catalog-filters";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const facets: CatalogFacetOptions = {
  countries: ["Turquía", "Grecia"], zones: [{ name: "Europa", count: 3 }], tiers: ["confort"], airlines: ["Iberia"],
  promotions: [{ id: null, value: "nuevo", label: "Nuevo producto", style: "nuevo", design: null },
    { id: "flash", value: "FLASH SALE", label: "FLASH SALE", style: "flash_sale", design: "generica" },
    { id: "feb", value: "Viaje para dos", label: "Viaje para dos", style: "estandar", design: "san_valentin" }],
  months: ["2027-01"], cruiseLines: ["MSC"], price: null,
};
const raw = {
  q: "Estambul hotel", desde: "2027-01-05", hasta: "2027-01-31", pais: ["Turquía", "Grecia"], zona: "Europa", mes: "2027-01",
  duracion: "15+", categoria: "confort", promocion: ["nuevo", "FLASH SALE"], categoria_hotel: "Superior", aerolinea: "Iberia",
  naviera: "MSC", destino: "Estambul", crucero: "1", orden: "precio_asc", vista: "lista", pagina: "2",
};

function render(params: RawCatalogParams, total = 25, page = 2, banner?: React.ReactNode) {
  return renderToStaticMarkup(<CatalogFilters query={parseCatalogParams(params)} rangeErrors={catalogRangeErrors(parseCatalogParams(params))} facets={facets} banner={banner}
    total={total} catalogTotal={25} page={page} totalPages={Math.ceil(total / CATALOG_PAGE_SIZE)}><article>Viaje</article></CatalogFilters>);
}

const pageLinks = (html: string) => [...html.matchAll(/<(a|span)\b[^>]*aria-label="(Página[^"]*)"([^>]*)>/g)]
  .map(([, tag, label, rest]) => `${tag}:${label}${/aria-current="page"/.test(rest) ? ":current" : ""}${/aria-disabled="true"/.test(rest) ? ":disabled" : ""}`);

test("restores the seven ordered groups, cruise toggle, view and order in the native GET panel", () => {
  const html = render(raw);
  expect(html).toMatch(/<form\b(?=[^>]*action="\/")(?=[^>]*method="get")(?=[^>]*role="search")/);
  expect(html).toMatch(/<input\b(?=[^>]*name="q")(?=[^>]*maxLength="120")(?=[^>]*value="Estambul hotel")/);
  const panel = html.match(/<summary\b[^>]*>Filtros<\/summary>(<form\b[^>]*method="get".*?<\/form>)/)?.[1] ?? "";
  expect(panel).toMatch(/<button\b[^>]*type="submit"[^>]*>Aplicar filtros<\/button>/);
  expect(panel).not.toMatch(/Buscar ciudad|Origen|name="pagina"/);
  expect(panel).toMatch(/<form[^>]*noValidate/i);
  expect(panel).toMatch(/Fecha de salida.*>Desde<.*name="desde"[^>]*value="2027-01-05".*>Hasta<.*name="hasta"[^>]*value="2027-01-31".*Zona.*Mes de salida/);
  expect(panel.match(/type="date"/g)).toHaveLength(2);
  expect(panel).toMatch(/<input(?=[^>]*name="hasta")(?=[^>]*min="2027-01-05")/);
  expect(panel).toContain("Selecciona las fechas en el calendario. Para una fecha exacta, elige el mismo día.");
  expect(html).toContain("Salidas desde 5 ene. 2027 hasta 31 ene. 2027");
  const groups = ["zona", "pais", "mes", "aerolinea", "categoria", "promocion", "naviera"] as const;
  const names = [...panel.matchAll(/<input\b(?=[^>]*type="checkbox")(?=[^>]*name="([^"]+)")/g)].map(([, name]) => name);
  expect([...new Set(names)]).toStrictEqual(groups);
  expect(panel).toContain(">Confort<");
  expect(panel).not.toMatch(/name="categoria"[^>]*value="(?:estandar|plus)"/);
  const query = parseCatalogParams(raw);
  for (const name of groups) {
    for (const value of query[name]) {
      expect(panel).toMatch(new RegExp(`<input\\b(?=[^>]*name="${name}")(?=[^>]*type="checkbox")(?=[^>]*value="${value.replace("+", "\\+")}")(?=[^>]*checked="")`));
    }
  }
  expect(html).toMatch(/<select name="orden"[^>]*>(?:(?!<\/select>).)*value="precio_asc" selected=""/);
  expect(panel).not.toMatch(/name="(?:destino|duracion|categoria_hotel)"/);
  for (const [name, value] of [ ["crucero", "1"], ["vista", "lista"], ["orden", "precio_asc"], ["q", "Estambul hotel"]]) {
    expect(panel).toContain(`<input type="hidden" name="${name}" value="${value}"/>`);
  }
  expect(html).toMatch(/>Europa<\/span><small[^>]*>3<\/small><\/label>/);
  expect(html).toContain("Enero de 2027");
  expect(html).not.toContain('name="pagina"');
});

test("lets the skip link move focus to the catalog without adding another tab stop", () => {
  const html = render(raw);
  expect(html.match(/<section id="catalogo"[^>]*>/)?.[0]).toContain('tabindex="-1"');
});

test("builds chip and page links from the same query with accessible names and current position", () => {
  const html = render(raw).replaceAll("&amp;", "&");
  const query = parseCatalogParams(raw);
  const withoutPromotion = buildCatalogHref(query, { promocion: ["nuevo"] });
  expect(html).toContain(`href="${withoutPromotion}"><span class="min-w-0">Promoción: FLASH SALE`);
  expect(html).toContain(`href="${buildCatalogHref(query, { pais: ["Grecia"] })}"><span class="min-w-0">País: Turquía`);
  for (const text of ["Solo cruceros", "Categoría: Confort", "Promoción: Nuevo producto", "Naviera: MSC"]) {
    expect(html).toContain(`aria-label="Quitar filtro: ${text}"`);
  }
  expect(html).toMatch(/href="\/">Limpiar filtros/);
  expect(html).toMatch(/id="catalog-results" tabindex="-1".*role="status"[^>]*><strong[^>]*>25<\/strong> programas encontrados.*<article>Viaje<\/article>.*Páginas de resultados/);
  expect(html).toMatch(new RegExp(`<a\\b(?=[^>]*href="${buildCatalogHref(query, { pagina: 1 }).replace(/[?+]/g, "\\$&")}")(?=[^>]*aria-label="Página anterior")`));
  expect(html).toMatch(new RegExp(`<a\\b(?=[^>]*href="${buildCatalogHref(query, { pagina: 3 }).replace(/[?+]/g, "\\$&")}")(?=[^>]*aria-label="Página siguiente")`));
  expect(pageLinks(html)).toStrictEqual(["a:Página anterior", "a:Página 1", "a:Página 2:current", "a:Página 3", "a:Página siguiente"]);
  const views = [...html.matchAll(/<a\b[^>]*aria-label="Ver en (tarjetas|lista)"[^>]*>/g)].map(([tag]) => tag);
  expect(views[0]).toContain(`href="${buildCatalogHref(query, { vista: "tarjetas" })}"`);
  expect(views[1]).toMatch(/aria-current="true"/);
});

test("numbers the pages with ellipses and disables the arrows at both ends", () => {
  const many = (page: number) => pageLinks(render({}, 120, page));
  expect(many(1)).toStrictEqual(["span:Página anterior:disabled", "a:Página 1:current", "a:Página 2", "a:Página 10", "a:Página siguiente"]);
  expect(many(5)).toStrictEqual(["a:Página anterior", "a:Página 1", "a:Página 4", "a:Página 5:current", "a:Página 6", "a:Página 10", "a:Página siguiente"]);
  expect(many(10)).toStrictEqual(["a:Página anterior", "a:Página 1", "a:Página 9", "a:Página 10:current", "span:Página siguiente:disabled"]);
  expect(render({}, 120, 5).match(/>…</g)).toHaveLength(2);
  expect(render({}, 120, 5)).toMatch(/<a\b(?=[^>]*size-11)(?=[^>]*aria-label="Página 4")/);
  expect(render({}, 12, 1)).not.toContain("Páginas de resultados");
  expect(render({}, 1, 1)).toMatch(/role="status"[^>]*><strong[^>]*>1<\/strong> programa encontrado</);
});

test("R13 toggles a renamed Valentine's promotion without clearing other selections", () => {
  for (const selected of [false, true]) {
    const promocion = selected ? ["nuevo", "Viaje para dos"] : ["nuevo"];
    const html = render({ promocion });
    const nav = html.match(/<nav aria-label="Promociones".*?<\/nav>/)?.[0] ?? "";
    const link = nav.match(/<a\b[^>]*aria-pressed="(true|false)"[^>]*>.*?<\/a>/)?.[0] ?? "";
    expect(link).toContain(`aria-pressed="${selected}"`);
    expect(link).toContain("border-promo-heart");
    expect(link).toContain("focus-visible:outline-current");
    expect(link).toContain(selected ? "bg-promo-heart text-white" : "bg-white text-promo-heart");
    expect(link).toContain(selected ? "hover:bg-promo-heart-active" : "hover:bg-promo-valentine-bg");
    expect(link).toContain("lucide-heart");
    expect(link).toContain("Viaje para dos");
    expect(link.includes("lucide-check")).toBe(selected);
    const href = buildCatalogHref(parseCatalogParams({ promocion }), { promocion: selected ? ["nuevo"] : ["nuevo", "Viaje para dos"] });
    expect(link).toContain(`href="${href.replaceAll("&", "&amp;")}"`);
  }
});

test("uses the prototype heading, tabs and counter", () => {
  const html = render({});
  expect(html).toContain("Una salida, una oportunidad. Encuentra la ideal para tu cliente.");
  expect(html).toMatch(/<svg[^>]*lucide-plane[^>]*>.*?<\/svg>25 programas para descubrir/);
  expect(html).toMatch(/aria-label="Promociones".*>Todas las salidas<\/a>/);
  expect(html).not.toContain("Todos los programas");
  expect(html).toMatch(/<details\b[^>]*open=""[^>]*><summary[^>]*>.*?Promoción/);
});

test("keeps the end-of-catalog banners and the legal note visible with filters and without results", () => {
  const banner = <aside>Banner final</aside>;
  for (const html of [render(raw, 25, 2, banner), render(raw, 0, 1, banner), render({}, 25, 1, banner)]) {
    expect(html).toContain("Banner final");
    expect(html).toContain("Tarifas sujetas a disponibilidad");
  }
});

test("escapes unmatched values and retains them through a native form submission", () => {
  const html = render({ q: '<img src="x">', pais: "<País>", mes: "2027-13", orden: "invalid" }, 0, 1);
  expect(html).toContain("Búsqueda: &lt;img src=&quot;x&quot;&gt;");
  expect(html).toContain('<input type="hidden" name="pais" value="&lt;País&gt;"/>');
  expect(html).toContain('<option value="destacados" selected="">Destacados');
  expect(html).not.toMatch(/<img\b|2027-13/);
});

test("keeps other filters when clearing either or both departure dates and resets pagination", () => {
  for (const dates of [{ desde: "2027-01-05" }, { hasta: "2027-01-31" }, { desde: "2027-01-05", hasta: "2027-01-31" }]) {
    const html = render({ ...dates, q: "Lima", mes: "2027-01", pagina: "2", vista: "lista" }).replaceAll("&amp;", "&");
    expect(html).toContain('href="/?q=Lima&mes=2027-01&vista=lista">Limpiar fechas');
    expect(html).toMatch(/aria-label="Quitar filtro: Salidas .*?href="\/\?q=Lima&mes=2027-01&vista=lista"/);
    expect(html).not.toContain('role="alert"');
  }
});

test("keeps invalid input next to its error without advertising an applied range", () => {
  const invalid = render({ desde: "2027-02-29", hasta: "abc" });
  const reversed = render({ desde: "2027-03-01", hasta: "2027-02-28" });
  expect(invalid).toMatch(/<input(?=[^>]*aria-invalid="true")(?=[^>]*aria-describedby="desde-error")[^>]*value="2027-02-29".*id="desde-error".*AAAA-MM-DD/);
  expect(invalid).toMatch(/<input(?=[^>]*aria-invalid="true")(?=[^>]*aria-describedby="hasta-error")[^>]*value="abc".*id="hasta-error"/);
  expect(reversed).toMatch(/<input(?=[^>]*aria-invalid="true")(?=[^>]*aria-describedby="hasta-error")[^>]*value="2027-02-28".*id="hasta-error".*igual o posterior/);
  for (const html of [invalid, reversed]) {
    expect(html).toContain("Limpiar fechas");
    expect(html).not.toContain("Quitar filtro: Salidas");
  }
});
