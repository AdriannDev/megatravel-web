import { text } from "node:stream/consumers";
import { redirect } from "next/navigation";
import React from "react";
import { renderToString } from "react-dom/server";
import { prerenderToNodeStream } from "react-dom/static";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import {
  type CatalogEntry, filterCatalogSnapshot, indexProgram, listPublishedCatalog,
} from "../lib/content/public-catalog";
import { parseCatalogParams, type RawCatalogParams } from "../lib/content/public-catalog-params";
import { getAgencyConfig } from "../lib/content/public-detail";
import { getPublicActiveBanners } from "../lib/media/banners";
import { getPublicMegaBlogPosts } from "../lib/media/blog";
import HomePage, { generateMetadata } from "./page";

vi.mock("next/headers", () => ({ headers: async () => new Headers({ host: "viajes.example" }) }));
vi.mock("next/navigation", async (importOriginal) => ({
  ...await importOriginal<typeof import("next/navigation")>(),
  redirect: vi.fn(),
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock("next/server", () => ({ connection: vi.fn().mockResolvedValue(undefined) }));
vi.mock("../lib/content/public-catalog", async (importOriginal) => ({
  ...await importOriginal<typeof import("../lib/content/public-catalog")>(),
  listPublishedCatalog: vi.fn(),
}));
vi.mock("../lib/content/public-detail", () => ({ getAgencyConfig: vi.fn() }));
vi.mock("../lib/media/banners", () => ({ getPublicActiveBanners: vi.fn() }));
vi.mock("../lib/media/blog", () => ({ getPublicMegaBlogPosts: vi.fn() }));

const snapshot = Array.from({ length: 25 }, (_, index) => indexProgram({
  code: 10001 + index, title: `Crucero por Perú ${index + 1}`, days: 10, nights: 9,
  zones: ["Sudamérica"], countries: ["Perú"], destination: null, origin: null, cities: ["Lima"], airlines: [],
  tier: null, flightLabel: null, airRoute: null, reel: null,
  bookingUrl: "https://reservas.example/viaje", descriptionUrl: index ? "https://cafe.example/viaje" : null, embedUrl: null, fromPrice: 800,
  cruiseLine: "MSC", newBadge: null, cardPromotions: [], cornerPromotion: null,
  departures: [{
    date: "2027-03-02", returnDate: "2027-03-11", priceDouble: 800, pricePrevious: null,
    priceCondition: "Por persona en habitación doble", priority: null, retirementDate: "2027-01-31", quota: null, lastSeats: false,
    promotion: { id: "flash", label: "FLASH SALE", color: "#004488", style: "estandar", design: "generica" },
  }],
  rates: [], supplements: [], itinerary: [], includes: [], excludes: [], requirements: [], conditions: [],
  hotels: [], optionalTours: [], hotelNotes: [], rateNotes: [], supplementNotes: [], legalNotice: null, relatedSubtitle: null,
}));

const filters = {
  q: "crucero Peru", pais: "Perú", zona: "Sudamérica", mes: "2027-03", duracion: "8-14",
  categoria: "Turismo", promocion: "FLASH SALE", crucero: "1", orden: "precio_asc",
};
const filteredHref = "/?q=crucero+Peru&zona=Sudam%C3%A9rica&pais=Per%C3%BA&mes=2027-03&promocion=FLASH+SALE&crucero=1&orden=precio_asc";

const heroBanner = {
  id: "hero", slot: "hero", alt: "Viajes destacados", title: "Viajes destacados", subtitle: null, linkUrl: null, countdownEndsAt: null,
  startsOn: null, endsOn: null, position: 1, state: "publicado", updatedAt: new Date("2026-12-01T12:00:00Z"),
  media: { kind: "image", url: "https://media.example/hero.webp", alt: "Vista de Cusco", width: 1200, height: 675 },
  // Spec 013 R2 fields (api.md §5).
  eyebrow: null, buttonLabel: null, countdownEnabled: false, version: 1, mobileMedia: null, popupFormat: null, popupKind: null,
  popupFrequency: null, popupDelaySeconds: null, slides: [] as never[],
} as const;
const activeBanners = {
  hero: [heroBanner],
  fin_catalogo: [{ ...heroBanner, id: "rectangular", slot: "fin_catalogo" as const, title: null, alt: "Oferta en el catálogo" }],
  fin_catalogo_contador: [{ ...heroBanner, id: "contador", slot: "fin_catalogo_contador" as const,
    title: "Oferta con contador", countdownEnabled: true, countdownEndsAt: new Date("2027-01-01T05:00:00Z") }],
  rompetrafico: [{ ...heroBanner, id: "franja", slot: "rompetrafico" as const, title: "Escapadas de temporada" }],
  popup: [{ ...heroBanner, id: "popup", slot: "popup" as const, title: "Promoción de bienvenida", popupFormat: "texto" as const, media: null }],
};
const posts = [{
  guid: "cusco", title: "Guía de Cusco", summary: "Recorre el Valle Sagrado", category: "Destinos", publishedAt: null,
  articleUrl: "https://blog.example/cusco", imageUrl: "https://media.example/blog.webp",
}];
const cardImage = { url: "https://media.example/card.webp", alt: "Centro histórico de Lima", width: 800, height: 800 };

const escape = (text: string) => text.replace(/[?+]/g, "\\$&");

function useSnapshot(entries: CatalogEntry[]) {
  vi.mocked(listPublishedCatalog).mockImplementation(async (raw) => filterCatalogSnapshot(entries, parseCatalogParams(raw)));
}

async function render(params: RawCatalogParams = {}) {
  const { prelude } = await prerenderToNodeStream(<HomePage searchParams={Promise.resolve(params)} />);
  return (await text(prelude)).replaceAll("<!-- -->", "").replaceAll("&amp;", "&");
}

beforeEach(() => {
  vi.resetAllMocks();
  useSnapshot(snapshot);
  vi.mocked(getAgencyConfig).mockResolvedValue({
    contact: { email: "ventas@example.com" }, siteUrl: null, timezone: "America/Lima",
  });
  vi.mocked(getPublicActiveBanners).mockResolvedValue({ hero: [], fin_catalogo: [], fin_catalogo_contador: [], rompetrafico: [], popup: [] });
  vi.mocked(getPublicMegaBlogPosts).mockResolvedValue([]);
});

afterEach(() => vi.unstubAllEnvs());

test.each(["tarjetas", "lista"])("marks only the first result for the tour in %s, even with a hero image", async (vista) => {
  vi.mocked(getPublicActiveBanners).mockResolvedValue(activeBanners);
  vi.mocked(getPublicMegaBlogPosts).mockResolvedValue(posts);
  const html = await render({ vista });
  const cards = html.match(/<article\b.*?<\/article>/g)?.filter((card) => card.includes("Crucero por Perú")) ?? [];
  expect(cards.length).toBeGreaterThan(2);
  for (const marker of ["search", "promotions", "counter", "filters", "banners", "controls", "card", "price", "actions", "blog"]) {
    expect(html.split(`data-tour="${marker}"`), marker).toHaveLength(2);
  }
  expect(cards[0]).toMatch(/data-tour="card".*Crucero por Perú 1.*data-tour="price".*USD 800.*data-tour="actions".*Reservar.*Ver más información.*Descargar descriptivo/);
  expect(html).toMatch(/Vista de Cusco.*data-tour="banners".*Oferta en el catálogo/);
  expect(html).not.toMatch(/<button[^>]*aria-label="Cómo funciona"|<dialog[^>]*Cómo funciona/);
});

test("logs a failed agency read without interrupting the catalog", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    const cause = Object.assign(new Error("private host"), { code: "08006" });
    vi.mocked(getAgencyConfig).mockRejectedValueOnce(new Error("private query params", { cause }));

    expect(await render()).toContain("Crucero por Perú 1");
    expect(log.mock.calls).toEqual([["getAgencyConfig Error 08006"]]);
  } finally {
    log.mockRestore();
  }
});

test("indexes the clean catalogue on its public host and shares the public hero on social cards", async () => {
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://viajes.example");
  vi.stubEnv("SEO_INDEXABLE", "1");
  vi.stubEnv("RAILWAY_ENVIRONMENT_NAME", "");
  vi.mocked(getPublicActiveBanners).mockResolvedValue(activeBanners);
  const metadata = await generateMetadata({ searchParams: Promise.resolve({ utm_source: "newsletter" }) });
  expect(metadata).toMatchObject({
    title: "Megatravel",
    description: expect.stringContaining("programas"),
    alternates: { canonical: "https://viajes.example/" },
    openGraph: { locale: "es_PE", url: "https://viajes.example/", images: [{ url: heroBanner.media.url, alt: heroBanner.media.alt, width: 1200, height: 675 }] },
    twitter: { card: "summary_large_image", images: [{ url: heroBanner.media.url }] },
  });
  expect(metadata.robots).toBeUndefined();
  const markup = await render();
  expect(markup).toContain('<script type="application/ld+json">');
  expect(markup).toContain('"@type":"Organization"');
  expect(markup).toContain('"logo":"https://viajes.example/megatravel-logo.png"');
});

test.each([
  { zona: "Sudamérica" }, { pagina: "2" }, { pagina: "1" }, { vista: "lista" },
  { desde: "2027-05-01" }, { hasta: "2027-05-31" }, { precio_min: "0" }, { precio_max: "invalid" },
])(
  "points catalogue variants to the clean home and marks them noindex",
  async (query) => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://viajes.example");
    vi.stubEnv("SEO_INDEXABLE", "1");
    vi.stubEnv("RAILWAY_ENVIRONMENT_NAME", "");
    const metadata = await generateMetadata({ searchParams: Promise.resolve(query) });
    expect(metadata.alternates?.canonical).toBe("https://viajes.example/");
    expect(metadata.robots).toEqual({ index: false });
  },
);

test("keeps the empty home indexable and uses the default social image with a stale catalog setting", async () => {
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://viajes.example");
  vi.stubEnv("SEO_INDEXABLE", "1");
  vi.stubEnv("RAILWAY_ENVIRONMENT_NAME", "");
  vi.stubEnv("HOME_DEMO_CATALOG", "1");
  useSnapshot([]);
  const metadata = await generateMetadata({ searchParams: Promise.resolve({}) });
  expect(metadata.robots).toBeUndefined();
  expect(metadata.openGraph).toMatchObject({ images: [{ url: "https://viajes.example/seo-og.png" }] });
  expect(await render()).toContain('"@type":"Organization"');
});

test("shows the public shell and hides card silhouettes from assistive technology while loading", () => {
  const searchParams = new Promise<RawCatalogParams>(() => {});
  const html = renderToString(<HomePage searchParams={searchParams} />);

  expect(html).toContain("Programas con Bloqueos de");
  expect(html).toMatch(/role="status"[^>]*>Cargando programas de Megatravel…/);
  expect(html).toMatch(/aria-hidden="true"[^>]*>.*aspect-square/);
  expect(listPublishedCatalog).not.toHaveBeenCalled();
});

test("renders a shared filtered URL with the public footer and all three card actions", async () => {
  useSnapshot(snapshot.map((entry) => entry.program.code === 10013
    ? { ...entry, contentPortalUrl: "https://portal.example/10013" } : entry));
  const params = { ...filters, pagina: "2" };
  const html = await render(params);

  expect(listPublishedCatalog).toHaveBeenCalledWith(params);
  expect(html).toContain("Tu próximo destino de venta");
  expect(html).toMatch(/<form[^>]*action="\/"[^>]*method="get"/);
  expect(html).toMatch(/name="q"[^>]*value="crucero Peru"/);
  expect(html).toMatch(/name="pais"[^>]*checked=""[^>]*value="Perú"/);
  expect(html).toMatch(/role="status"[^>]*><strong[^>]*>25<\/strong> programas/);
  expect(html).toMatch(/min-\[531px\]:grid-cols-2 min-\[961px\]:grid-cols-3/);
  expect(html.match(/<article\b/g)).toHaveLength(12);
  expect(html).toContain("Sin imagen");
  expect(html).toContain('href="https://reservas.example/viaje"');
  expect(html).toContain('href="/programas/10013-crucero-por-peru-13">Ver más información');
  expect(html).toMatch(/href="https:\/\/portal\.example\/10013" target="_blank" rel="noopener noreferrer"><svg[^>]*>.*?<\/svg>Descargar descriptivo/);
  expect(html).toMatch(/href="\/programas\/10014-crucero-por-peru-14#descriptivo"><svg[^>]*>.*?<\/svg>Descargar descriptivo<\/a>/);
  expect(html).toMatch(/<footer\b.*href="mailto:ventas@example.com".*<\/footer>/);
  expect(html).toMatch(/aria-label="Página 2" aria-current="page"/);
  expect(html).toMatch(new RegExp(`<a\\b(?=[^>]*href="${escape(filteredHref)}")(?=[^>]*aria-label="Página anterior")`));
  expect(html).toMatch(new RegExp(`<a\\b(?=[^>]*href="${escape(filteredHref)}&pagina=3")(?=[^>]*aria-label="Página siguiente")`));
  expect(html).not.toMatch(/Mega Blog|<dialog|rel="preload"|wa\.me/);
  expect(html).toContain("Síguenos en nuestras redes");
});

test.each([6, 7])("mounts the home in order and shows the break banner only after a 6th card that is not the last (%i cards)", async (size) => {
  useSnapshot([{ ...snapshot[0], cardImage }, ...snapshot.slice(1, size)]);
  vi.mocked(getPublicActiveBanners).mockResolvedValue(activeBanners);
  vi.mocked(getPublicMegaBlogPosts).mockResolvedValue(posts);
  vi.mocked(getAgencyConfig).mockResolvedValue({
    contact: {}, siteUrl: null, timezone: "America/Bogota",
  });

  const html = await render();

  const sections = ["Programas con Bloqueos de", "Respuesta rápida y viajes organizados", "Vista de Cusco", "Buscar viajes",
    "Tu próximo destino de venta", "Todas las salidas", "Afina tu búsqueda", "Oferta en el catálogo", "Oferta con contador", "Ordenar por",
    "Crucero por Perú 6", ...(size === 7 ? ['aria-label="Promoción entre resultados"', "Crucero por Perú 7"] : []),
    "Tarifas sujetas", "Síguenos en nuestras redes", '>Ideas que inspiran mejores viajes</h2>',
    "ESTAMOS CERCA DE TU AGENCIA", "<footer", "Promoción de bienvenida"];
  const positions = sections.map((section) => html.indexOf(section));
  expect(positions[0]).toBeGreaterThanOrEqual(0);
  expect(positions).toEqual([...positions].sort((a, b) => a - b));
  expect(html).toMatch(/<dialog[^>]*>.*Cerrar promoción.*Promoción de bienvenida/);
  expect(html).toMatch(/<time[^>]*dateTime="2027-01-01T05:00:00.000Z">[^<]*\(America\/Bogota\)<\/time>/);
  expect(html.match(/<link rel="preload"[^>]*>/g)).toEqual([expect.stringContaining("hero.webp")]);
  expect(html).toMatch(/<img alt="Centro histórico de Lima"[^>]*card.webp/);
  expect(html.match(/>Sin imagen<\/span>/g)).toHaveLength(size - 1);
  expect(html.includes("Promoción entre resultados")).toBe(size === 7);
});

test("links «con un asesor» to the agency WhatsApp with the program code", async () => {
  vi.mocked(getAgencyConfig).mockResolvedValue({
    contact: { whatsapp: "+51 973 473 808" }, siteUrl: null, timezone: "America/Lima",
  });
  const html = await render();

  expect(html).toMatch(/<a href="https:\/\/wa\.me\/51973473808\?text=[^"]*MTPE-10001[^"]*"[^>]*>con un asesor/);
});

test.each(["empty", "video"])("only preloads the first card with a %s hero", async (heroType) => {
  const secondImage = { ...cardImage, url: "https://media.example/second.webp" };
  useSnapshot([{ ...snapshot[0], cardImage }, { ...snapshot[1], cardImage: secondImage }]);
  if (heroType === "video") {
    const video = { ...heroBanner, id: "video", media: { ...heroBanner.media, kind: "video" as const, url: "/hero.webm" } };
    vi.mocked(getPublicActiveBanners).mockResolvedValue({ ...activeBanners, hero: [video, heroBanner] });
  }

  expect((await render()).match(/<link rel="preload"[^>]*>/g)).toEqual([expect.stringContaining("card.webp")]);
});

test("preloads the first mobile hero image when the desktop hero starts with video", async () => {
  useSnapshot([{ ...snapshot[0], cardImage }]);
  const video = { ...heroBanner, id: "video", media: { ...heroBanner.media, kind: "video" as const, url: "/hero.webm" } };
  const mobileMedia = { ...heroBanner.media, url: "/phone.webp" };
  vi.mocked(getPublicActiveBanners).mockResolvedValue({ ...activeBanners, hero: [video, { ...heroBanner, mobileMedia }] });
  const links = (await render()).match(/<link rel="preload"[^>]*>/g);
  expect(links).toContainEqual(expect.stringMatching(/media="\(max-width: 760px\)".*phone.webp/));
});

test.each(["banners", "blog", "both"])("keeps catalog results when reading %s fails", async (failure) => {
  vi.mocked(getPublicActiveBanners).mockResolvedValue(activeBanners);
  vi.mocked(getPublicMegaBlogPosts).mockResolvedValue(posts);
  if (failure !== "blog") vi.mocked(getPublicActiveBanners).mockRejectedValue(new Error("Private banner trace"));
  if (failure !== "banners") vi.mocked(getPublicMegaBlogPosts).mockRejectedValue(new Error("Private blog trace"));

  const html = await render();

  expect(html).toContain("Crucero por Perú 1");
  expect(html.includes("Oferta en el catálogo")).toBe(failure === "blog");
  expect(html.includes("Guía de Cusco")).toBe(failure === "banners");
  expect(html).not.toMatch(/Private .* trace|No pudimos cargar los programas/);
});

test.each(["unavailable", "empty"])("omits both result promotions when the catalog is %s", async (state) => {
  vi.mocked(getPublicActiveBanners).mockResolvedValue(activeBanners);
  vi.mocked(getPublicMegaBlogPosts).mockResolvedValue(posts);
  if (state === "unavailable") vi.mocked(listPublishedCatalog).mockRejectedValue(new Error("Database unavailable"));
  if (state === "empty") useSnapshot([]);

  const html = await render();

  for (const title of ["Vista de Cusco", "Guía de Cusco", "Promoción de bienvenida"]) {
    expect(html).toContain(title);
  }
  expect(html).not.toMatch(/Oferta en el catálogo|Oferta con contador|Promoción entre resultados/);
});

test.each([
  { q: "Perú" }, { zona: "Sudamérica" }, { pais: "Perú" }, { mes: "2027-03" }, { aerolinea: "Aire" },
  { categoria: "confort" }, { promocion: "FLASH SALE" }, { naviera: "MSC" }, { crucero: "1" },
  { desde: "2027-03-02" }, { hasta: "2027-03-02" }, { pais: "Japón" },
])("hides both catalog placements while filtering by %j", async (query) => {
  vi.mocked(getPublicActiveBanners).mockResolvedValue(activeBanners);
  const html = await render(query);

  expect(html).not.toMatch(/Oferta en el catálogo|Oferta con contador|Promoción entre resultados/);
  expect(html).toContain(`alt="${heroBanner.media.alt}"`);
  expect(html).toContain("Tarifas sujetas");
});

test("keeps both placements when only sorting, paging or changing view", async () => {
  vi.mocked(getPublicActiveBanners).mockResolvedValue(activeBanners);
  const html = await render({ orden: "precio_asc", vista: "lista", pagina: "2", mes: "2027-13" });
  expect(html).toMatch(/Oferta en el catálogo.*Oferta con contador.*Promoción entre resultados/);
});

test("normalizes malformed parameters before rendering their values and escapes search text", async () => {
  const query = `<svg>${"x".repeat(115)}`;
  const html = await render({
    q: [`  ${query}recortado`, "segundo valor"], pais: "p".repeat(81), mes: "2027-13",
    duracion: "0-99", orden: "desconocido", pagina: "-3", crucero: "no",
  });

  expect(html).toContain(`value="${query.replace("<svg>", "&lt;svg&gt;")}"`);
  expect(html).toContain('value="destacados" selected=""');
  for (const invalid of ["<svg>", "recortado", "segundo valor", "2027-13", "0-99", "desconocido", "p".repeat(81)]) {
    expect(html).not.toContain(invalid);
  }
  expect(html).toContain("No encontramos programas");
});

test.each([
  { requested: "0", page: 1, cards: 12, previous: null, next: `${filteredHref}&pagina=2` },
  { requested: "999", page: 3, cards: 1, previous: `${filteredHref}&pagina=2`, next: null },
])("renders the effective page and its available navigation for pagina=$requested", async ({ requested, page, cards, previous, next }) => {
  const html = await render({ ...filters, pagina: requested });

  expect(html.match(/<article\b/g)).toHaveLength(cards);
  expect(html).toMatch(new RegExp(`aria-label="Página ${page}" aria-current="page"`));
  if (previous) expect(html).toMatch(new RegExp(`<a\\b(?=[^>]*href="${escape(previous)}")(?=[^>]*aria-label="Página anterior")`));
  else expect(html).toMatch(/<span aria-label="Página anterior" aria-disabled="true"/);
  if (next) expect(html).toMatch(new RegExp(`<a\\b(?=[^>]*href="${escape(next)}")(?=[^>]*aria-label="Página siguiente")`));
  else expect(html).toMatch(/<span aria-label="Página siguiente" aria-disabled="true"/);
});

test("omits pagination when the results fit on one page", async () => {
  useSnapshot(snapshot.slice(0, 12));
  const html = await render(filters);

  expect(html.match(/<article\b/g)).toHaveLength(12);
  expect(html).not.toContain('aria-label="Páginas de resultados"');
});

test("shows the empty catalog message and a link to consult it again", async () => {
  useSnapshot([]);
  const html = await render();

  expect(html).toContain("Por ahora no hay programas con salidas disponibles");
  expect(html).toContain('href="/">Volver a consultar');
  expect(html).not.toMatch(/<form\b|<article\b|Páginas de resultados/);
});

test("keeps active filters and offers a recovery action when no programs match", async () => {
  const html = await render({ pais: "Japón", q: "Tokio" });

  expect(html).toContain('aria-label="Quitar filtro: País: Japón"');
  expect(html).toContain('aria-label="Quitar búsqueda: Búsqueda: Tokio"');
  expect(html).toMatch(/role="status"[^>]*><strong[^>]*>0<\/strong> programas/);
  expect(html).toMatch(/<svg[^>]*lucide-search[^>]*>.*?<\/svg><h3[^>]*>No encontramos programas<\/h3><p[^>]*>Prueba otro destino, ajusta las fechas o limpia los filtros\.<\/p>/);
  expect(html).toMatch(/href="\/"[^>]*>Limpiar filtros<\/a><\/div>/);
  expect(html).not.toMatch(/<article\b|Páginas de resultados/);
});

test("keeps the public shell and retries the failed query without exposing the error", async () => {
  vi.mocked(listPublishedCatalog).mockRejectedValueOnce(new Error("SELECT id FROM programs"));
  const params = { ...filters, pagina: "2" };
  const html = await render(params);

  expect(html).toContain('href="mailto:ventas@example.com"');
  expect(html).toContain("El catálogo no está disponible en este momento");
  expect(html).toContain(`href="${filteredHref}&pagina=2">Volver a intentar`);
  expect(html).not.toMatch(/SELECT id FROM programs|<article\b/);
  expect(await render(params)).toMatch(/aria-label="Página 2" aria-current="page"/);
});

test("renders the catalog when agency configuration cannot be loaded", async () => {
  vi.mocked(getAgencyConfig).mockRejectedValueOnce(new Error("Agency configuration read failed"));
  const html = await render();

  expect(html.match(/<article\b/g)).toHaveLength(12);
  expect(html).toContain("<footer");
  expect(html).not.toMatch(/Volver a intentar|Agency configuration read failed/);
});

test.each([
  ["empty", "Por ahora no hay programas con salidas disponibles", "Volver a consultar"],
  ["unavailable", "El catálogo no está disponible en este momento", "Volver a intentar"],
])("shows the %s state even with a stale catalog setting", async (state, message, action) => {
  vi.stubEnv("HOME_DEMO_CATALOG", "1");
  if (state === "empty") useSnapshot([]);
  else vi.mocked(listPublishedCatalog).mockRejectedValue(new Error("Database unavailable"));
  const html = await render();

  expect(html).toContain(message);
  expect(html).toContain(action);
  expect(html).not.toMatch(/\/demo\/|megablog-title|Database unavailable/);
});

test("shows the cheapest matching offer and the earliest matching date without changing the other card details", async () => {
  const program = snapshot[0].program;
  const first = { ...program.departures[0], lastSeats: true };
  useSnapshot([indexProgram({ ...program, departures: [
    first,
    { ...first, lastSeats: false, date: "2027-04-02", priceDouble: 3200 },
    { ...first, lastSeats: false, date: "2027-05-02", priceDouble: 2100, pricePrevious: 2700, priceCondition: "En triple" },
  ] })]);
  const original = (await render()).match(/<article\b.*?<\/article>/)?.[0];
  expect(original).toMatch(/dateTime="2027-03-02".*USD 800<\/strong>/);
  expect(original).not.toMatch(/En triple|<del/);

  const html = await render({ precio_min: "2000" });
  const card = html.match(/<article\b.*?<\/article>/)?.[0];
  expect(card).toMatch(/dateTime="2027-04-02".*USD 2,100<\/strong>.*<del.*USD 2,700<\/del>.*En triple/);
  expect(card).toContain("¡Últimos cupos!");
  expect(card).not.toContain("USD 800");
});

test("cleans native GET slider defaults from the URL without dropping a changed price or other filters", async () => {
  const program = snapshot[0].program;
  useSnapshot([indexProgram({ ...program, departures: [
    ...program.departures, { ...program.departures[0], priceDouble: 3220 },
  ] })]);
  await render({ q: "Perú", precio_min: "800", precio_max: "3300" });
  expect(redirect).toHaveBeenCalledWith("/?q=Per%C3%BA");
  await render({ q: "Perú", precio_min: "2000", precio_max: "3300" });
  expect(redirect).toHaveBeenLastCalledWith("/?q=Per%C3%BA&precio_min=2000");
  await render({ precio_min: "410", precio_max: "9999" });
  expect(redirect).toHaveBeenCalledTimes(2);
});

test("uses the general recovery when a price and dates together have no matches", async () => {
  const html = await render({ desde: "2027-01-01", precio_max: "500" });
  expect(html).toContain("No encontramos programas");
  expect(html).not.toContain("No hay salidas vigentes en esas fechas");
});

test("offers a date-only recovery for an empty range and preserves errors for correction", async () => {
  const html = await render({ pais: "Perú", hasta: "2000-01-01" });
  expect(html).toContain("No hay salidas vigentes en esas fechas");
  expect(html).toContain('href="/?pais=Per%C3%BA">Limpiar fechas');
  const invalid = await render({ desde: "2027-02-30" });
  expect(invalid).toContain('aria-describedby="desde-error"');
  expect(invalid).toContain('value="2027-02-30"');
  expect(invalid).not.toContain("No hay salidas vigentes en esas fechas");
});
