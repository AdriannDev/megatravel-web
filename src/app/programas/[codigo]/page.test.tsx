import React from "react";
import { renderToReadableStream } from "react-dom/server";
import { connection } from "next/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { loadPublishedCatalogSnapshot } from "../../../lib/content/public-catalog";
import { getPublishedProgramDetail, type PublishedProgramDetail } from "../../../lib/content/public-detail";
import { getPublicMegaBlogPosts } from "../../../lib/media/blog";
import ProgramNotFound from "./not-found";
import ProgramPage, { generateMetadata } from "./page";

vi.mock("next/headers", () => ({ headers: async () => new Headers({ host: "viajes.example" }) }));
vi.mock("next/server", () => ({ connection: vi.fn().mockResolvedValue(undefined) }));
vi.mock("../../../lib/media/blog", () => ({ getPublicMegaBlogPosts: vi.fn() }));
vi.mock("../../../lib/content/public-catalog", () => ({ loadPublishedCatalogSnapshot: vi.fn().mockResolvedValue([]) }));
vi.mock("../../../lib/content/public-detail", async (importOriginal) => ({
  ...await importOriginal<typeof import("../../../lib/content/public-detail")>(),
  getPublishedProgramDetail: vi.fn(),
}));

const program: PublishedProgramDetail["program"] = {
  code: 10038,
  title: "Escapada a Cusco",
  zones: ["Andes", "Selva"],
  destination: "Cusco",
  origin: null,
  days: 5,
  nights: 4,
  countries: ["Perú"],
  cities: ["Cusco"],
  airlines: [],
  itinerary: [],
  hotels: [],
  rates: [],
  supplements: [],
  optionalTours: [],
  tier: null,
  flightLabel: null,
  airRoute: null,
  bookingUrl: null,
  descriptionUrl: null,
  embedUrl: null,
  reel: null,
  fromPrice: 620,
  cruiseLine: null,
  newBadge: null,
  cornerPromotion: null,
  cardPromotions: [],
  departures: [{
    date: "2027-06-12", returnDate: "2027-06-16", priceDouble: 620,
    pricePrevious: null, priceCondition: "Por persona en habitación doble", priority: null, retirementDate: "2027-05-13", quota: 6, lastSeats: false, promotion: null,
  }],
  includes: ["Traslado al hotel"],
  excludes: [],
  requirements: [],
  conditions: [],
  hotelNotes: [], rateNotes: [], supplementNotes: [], legalNotice: "Aviso propio del programa", relatedSubtitle: null,
};

const minimal: PublishedProgramDetail = {
  program: { ...program, zones: [], legalNotice: null },
  agency: { contact: {}, siteUrl: null, timezone: "America/Lima" },
  shareUrl: null,
  relatedPrograms: [],
  media: { heroImage: null, gallery: [], visualImage: null, itineraryPhotos: [] },
  passengerPhotos: [],
  downloads: {},
  countries: [],
  airlines: [],
  optionalTours: [],
  generalTermsUrl: null,
};

async function html(element: React.ReactElement, onError: (error: unknown) => void = () => {}) {
  const stream = await renderToReadableStream(element, { onError });
  await stream.allReady;
  return new Response(stream).text();
}

const renderPage = (codigo = "10038", onError?: (error: unknown) => void) =>
  html(<ProgramPage params={Promise.resolve({ codigo })} />, onError);
const loadDetail = vi.mocked(getPublishedProgramDetail);

beforeEach(() => {
  loadDetail.mockReset();
  vi.mocked(getPublicMegaBlogPosts).mockResolvedValue([]);
  vi.mocked(loadPublishedCatalogSnapshot).mockResolvedValue([]);
});

afterEach(() => vi.unstubAllEnvs());

test.each([true, false])("puts social profiles and Mega Blog before conditions with related programs present: %s", async (related) => {
  loadDetail.mockResolvedValue({ ...minimal, program, relatedPrograms: related ? [{
    program: { ...program, code: 10039 }, detailHref: "/programas/10039", departuresHref: "/programas/10039#salidas",
  }] : [] });
  vi.mocked(getPublicMegaBlogPosts).mockResolvedValue([{
    guid: "cusco", title: "Guía de Cusco", summary: "Valle Sagrado", category: "Perú",
    publishedAt: null, articleUrl: "https://blog.example/cusco", imageUrl: null,
  }]);
  const markup = await renderPage();
  const sections = [...markup.matchAll(/<section [^>]*aria-labelledby="([^"]+)"/g)].map(([, id]) => id);
  expect(sections.slice(related ? -4 : -3)).toEqual([
    ...(related ? ["relacionados-titulo"] : []), "redes-titulo", "megablog-title", "condiciones-titulo",
  ]);
  expect(markup).toMatch(/<section aria-labelledby="megablog-title"[^>]*print:hidden[^>]*>[^]*Guía de Cusco/);
  expect(markup).not.toContain('href="#megablog');
});

test.each(["empty", "failed"])("keeps the program and conditions without an %s blog", async (state) => {
  loadDetail.mockResolvedValue({ ...minimal, program });
  if (state === "failed") vi.mocked(getPublicMegaBlogPosts).mockRejectedValueOnce(new Error("Private blog trace"));
  const markup = await renderPage();
  expect(markup).toContain(program.title);
  expect(markup).toContain("Síguenos en nuestras redes");
  expect(markup).toContain('id="condiciones"');
  expect(markup).not.toMatch(/megablog-|Private blog trace/);
});

test("renders the canonical segment and describes the page using its public title and itinerary", async () => {
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://viajes.example");
  vi.stubEnv("SEO_INDEXABLE", "1");
  vi.stubEnv("RAILWAY_ENVIRONMENT_NAME", "");
  const title = "Cusco </script>";
  const heroImage = { url: "https://media.example/cusco.webp", alt: "Plaza de Cusco" };
  loadDetail.mockResolvedValue({
    ...minimal,
    program: { ...program, title, itinerary: [{ day: 1, title: "Llegada", body: "Visita guiada por el centro histórico." }] },
    media: { heroImage },
  });
  const params = Promise.resolve({ codigo: "10038-cusco-script" });
  const metadata = await generateMetadata({ params });
  const url = "https://viajes.example/programas/10038-cusco-script";
  expect(metadata).toMatchObject({
    title: `${title} | Megatravel`, description: "Visita guiada por el centro histórico.",
    alternates: { canonical: url }, openGraph: { url, images: [heroImage] },
    twitter: { card: "summary_large_image", images: [heroImage] },
  });
  expect(metadata.robots).toBeUndefined();
  const markup = await renderPage("10038-cusco-script");
  const json = markup.match(/<script type="application\/ld\+json">(.*?)<\/script>/)?.[1] ?? "";
  expect(json).toContain("\\u003c/script>");
  expect(JSON.parse(json)).toMatchObject({
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Inicio", item: "https://viajes.example/" },
      { "@type": "ListItem", position: 2, name: title, item: url },
    ],
  });
  expect(markup).toMatch(/id="incluye"[\s\S]*?<details(?![^>]*\bopen\b)[^>]*>[\s\S]*?Traslado al hotel[\s\S]*?<\/details>/);
  expect(markup).toMatch(/id="itinerario"[\s\S]*?<details(?![^>]*\bopen\b)[^>]*>[\s\S]*?Visita guiada por el centro histórico\.[\s\S]*?<\/details>/);
});

test("uses the card image after an unsuitable hero and adds duration and destination when the itinerary is empty", async () => {
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://viajes.example");
  vi.stubEnv("SEO_INDEXABLE", "0");
  const cardImage = { url: "https://media.example/tarjeta.webp", alt: "Cusco" };
  loadDetail.mockResolvedValue({ ...minimal, media: { heroImage: { url: "http://media.example/hero.webp", alt: "Hero" } } });
  vi.mocked(loadPublishedCatalogSnapshot).mockResolvedValue([{ program, words: [], cardImage }]);
  const metadata = await generateMetadata({ params: Promise.resolve({ codigo: "10038-slug-anterior" }) });
  expect(metadata.description).toMatch(/5 días.*Cusco/);
  expect(metadata.alternates?.canonical).toBe("https://viajes.example/programas/10038-escapada-a-cusco");
  expect(metadata.openGraph).toMatchObject({ images: [cardImage] });
  expect(metadata.robots).toEqual({ index: false });
});

test("uses the institutional image when the programme has no public images", async () => {
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://viajes.example");
  loadDetail.mockResolvedValue(minimal);
  const metadata = await generateMetadata({ params: Promise.resolve({ codigo: "10038-escapada-a-cusco" }) });
  expect(metadata.openGraph).toMatchObject({ images: [{ url: "https://viajes.example/seo-og.png", width: 1200, height: 630 }] });
});

test("emits noindex and no canonical for a draft or unavailable programme", async () => {
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://viajes.example");
  vi.stubEnv("SEO_INDEXABLE", "1");
  loadDetail.mockResolvedValue(null);
  const metadata = await generateMetadata({ params: Promise.resolve({ codigo: "10038-borrador" }) });
  expect(metadata).toMatchObject({ title: "Programa no disponible | Megatravel", robots: { index: false } });
  expect(metadata.alternates).toBeUndefined();
});

test("streams an accessible loading state before rendering the program", async () => {
  const detail = Promise.withResolvers<PublishedProgramDetail>();
  loadDetail.mockReturnValue(detail.promise);
  const stream = await renderToReadableStream(<div><ProgramPage params={Promise.resolve({ codigo: "10038" })} /></div>);
  const reader = stream.getReader();
  try {
    // The shell and the fallback may arrive in more than one chunk; the program itself is still pending.
    let loading = "";
    while (!loading.includes("Cargando programa…</p>")) {
      const { value, done } = await reader.read();
      if (done) break;
      loading += new TextDecoder().decode(value);
    }
    expect(loading).toMatch(/role="status"[^>]*>Cargando programa…<\/p>/);
    expect(loading).toContain("<noscript>");
    expect(loading).toContain("div[hidden]:has(#detalle, [data-program-actions], #condiciones)");
    expect(loading).toContain('aria-hidden="true"');
    expect(loading).not.toContain(program.title);
  } finally {
    detail.resolve(minimal);
    await stream.allReady;
    await reader.cancel();
  }
});

test("renders the public breadcrumb, anchor targets and configured actions", async () => {
  loadDetail.mockResolvedValue({
    ...minimal,
    program,
    agency: {
      contact: { whatsapp: "+51999888777", email: "ventas@agencia.pe", phone: "+51 (1) 234-5678" },
      siteUrl: "https://agencia.pe",
      timezone: "America/Lima",
    },
    shareUrl: "https://agencia.pe/programas/10038",
    relatedPrograms: [{
      program: { ...program, code: 10039, title: "Descubre Arequipa" },
      detailHref: "/programas/10039",
      departuresHref: "/programas/10039#salidas",
    }],
    countries: [{ name: "Perú", iso2: "PE", flagUrl: null }],
    optionalTours: [{ name: "Machu Picchu", body: "Excursión de día completo", amount: 120, city: "Cusco", imageUrl: null }],
    generalTermsUrl: "https://agencia.pe/terminos.pdf",
  });

  const markup = (await renderPage()).replace(/\s*\n\s*/g, " ");

  expect(loadDetail).toHaveBeenCalledExactlyOnceWith(10038);
  expect(connection).toHaveBeenCalled(); // request-time render: the shell footer reads the current year
  expect(markup).toMatch(/font-home.*href="#detalle"[^>]*>Saltar al programa.*<main id="detalle" tabindex="-1"/);
  expect(markup).toMatch(/<nav aria-label="Ruta de navegación"[^>]*><ol[^>]*><li[^>]*><a[^>]*href="\/">Inicio<\/a><\/li>.*href="\/#catalogo"[^>]*>.*Bloqueos<\/a><\/li>.*Andes<\/li><li aria-current="page"[^>]*>.*Escapada a Cusco<\/li>/);
  expect(markup).not.toContain("Volver al catálogo");
  expect(markup).toMatch(/<h1 id="detalle-programa" tabindex="-1"[^>]*>Escapada a Cusco<\/h1>/);
  expect(markup).toContain('<section id="salidas" aria-labelledby="salidas-titulo" tabindex="-1"');
  expect(markup).toMatch(/<h2 id="salidas-titulo"[^>]*>Elige tu fecha de salida<\/h2>/);
  expect(markup).toContain('href="#salidas"');
  expect(markup).toContain("Traslado al hotel");
  expect(markup).toContain("6 cupos disponibles");
  expect(markup).toContain('href="https://wa.me/51999888777?text=');
  expect(markup).toMatch(/<a href="https:\/\/wa\.me\/51999888777\?text=[^" ]*"[^>]*class="group fixed [^"]*max-\[761px\]:hidden"/);
  expect(markup).toMatch(/<button[^>]*>Contactar asesor<\/button>/);
  expect(markup).toContain("Cotizar ahora");
  expect(markup.slice(markup.indexOf("<article"), markup.indexOf("</article>"))).not.toContain("Contacto comercial");
  expect(markup.match(/Aviso propio del programa/g)).toHaveLength(1);
  expect(markup.split('id="condiciones"')[1].split("</section>")[0]).toContain("Aviso propio del programa");
  expect(markup).toMatch(/Andes · Selva<\/span>.*MTPE-10038/);
  expect(markup.slice(markup.indexOf('aria-label="Ruta de navegación"'), markup.indexOf("</nav>"))).not.toContain("Selva");
  expect(markup).toMatch(/<button(?![^>]* disabled="")[^>]*>(<svg[^]*?<\/svg>)?Compartir<\/button>/);
  expect(markup).toMatch(/<button(?![^>]* disabled="")[^>]*>(<svg[^]*?<\/svg>)?Copiar enlace<\/button>/);
  expect(markup).toContain('href="/programas/10039"');
  expect(markup).toContain('aria-label="Ver detalles de Descubre Arequipa"');
  expect(markup).toMatch(/<img[^>]*alt=""[^>]*src="\/flags\/pe\.svg"[^>]*\/><\/span><span>Perú<\/span>/);
  expect(markup).toMatch(/href="https:\/\/agencia\.pe\/terminos\.pdf"[^>]*>.*Ver términos y condiciones generales/);
  expect(markup).toMatch(/Machu Picchu.*USD 120.*por persona/);
  expect(markup).toContain('aria-label="Tarifa y reserva"');
  expect(markup).not.toContain("Disponible próximamente");
});

test("keeps a working breadcrumb and calendar when optional public data is absent", async () => {
  loadDetail.mockResolvedValue(minimal);

  const markup = (await renderPage()).replace(/\s*\n\s*/g, " ");

  expect(markup).toMatch(/Bloqueos<\/a><\/li><li aria-current="page"[^>]*>.*Escapada a Cusco<\/li>/);
  expect(markup).toContain("Elige tu fecha de salida");
  const page = markup.slice(markup.indexOf("<article"), markup.indexOf("</article>"));
  expect(page).not.toMatch(/wa\.me|mailto:|tel:|Contactar asesor|Cotizar|Programas relacionados|<iframe/);
  expect(markup).not.toMatch(/<figure|Experiencias de pasajeros|rel="preload" as="image"|términos y condiciones generales/);
  expect(markup).toContain("Galería en preparación");
  expect(markup).toMatch(/<button[^>]*disabled=""[^>]*>(<svg[^]*?<\/svg>)?Compartir<\/button>/);
  expect(markup).toMatch(/<button[^>]*disabled=""[^>]*>(<svg[^]*?<\/svg>)?Copiar enlace<\/button>/);
});

test("010 R6: shows configured downloads and updates the public links after replacement", async () => {
  const previous = "https://media.example/antiguo.docx";
  const social = "https://example.com/social";
  loadDetail.mockResolvedValue({ ...minimal, downloads: { wordUrl: previous, socialContentUrl: social } });
  const initial = await renderPage();
  expect(initial).toContain(`href="${previous}"`);
  expect(initial).toContain(`href="${social}"`);
  expect(initial).not.toContain("Descargar PDF");
  const replacement = "https://media.example/actualizado.docx";
  loadDetail.mockResolvedValue({ ...minimal, downloads: { wordUrl: replacement } });
  const refreshed = await renderPage();
  expect(refreshed).toContain(`href="${replacement}"`);
  expect(refreshed).not.toContain(previous);
  expect(refreshed).not.toContain("Contenido para redes");
});

test("006 R5–R6: serves all three automatic links in the initial HTML in their own sections", async () => {
  const base = "/programas/10038/descargables";
  loadDetail.mockResolvedValue({
    ...minimal, program,
    downloads: { wordUrl: `${base}/word`, pdfUrl: `${base}/pdf`, conditionsUrl: `${base}/condiciones`, conditionsMode: "auto" },
  });
  const markup = (await renderPage()).replace(/\s*\n\s*/g, " ");
  const actions = markup.split('aria-label="Material del programa"')[1].split("</div>")[0];
  const hint = '<span class="sr-only"> (se abre en una pestaña nueva)</span>';
  const links = actions.match(/<a [^>]+>.*?<\/a>/g) ?? [];
  expect(links).toHaveLength(2);
  for (const [index, label] of ["Word", "PDF"].entries()) {
    expect(links[index]).toContain(`href="${base}/${label.toLowerCase()}" target="_blank" rel="noopener noreferrer"`);
    expect(links[index]).toContain(`Descargar ${label}${hint}</a>`);
  }
  expect(actions).not.toContain("Imprimir");
  expect(actions).toMatch(/Descargar Word.*Descargar PDF.*Copiar enlace.*Compartir/);
  expect(actions).not.toContain("condiciones");
  expect(markup).toMatch(/href="#condiciones".*<section id="condiciones"/);
  const conditions = markup.split('id="condiciones"')[1].split("</section>")[0];
  expect(conditions).toMatch(/Aviso propio del programa.*<a href=.*lucide-download.*Ver documento completo de condiciones/);
  expect(conditions).toContain(`href="${base}/condiciones" target="_blank" rel="noopener noreferrer"`);
  expect(conditions).toContain(`Ver documento completo de condiciones (PDF)${hint}</a>`);
});

test("renders the published hero, gallery, visual, itinerary and passenger photos", async () => {
  loadDetail.mockResolvedValue({
    ...minimal,
    program: { ...program, itinerary: [{ day: 1, title: "Llegada a Cusco", body: "Traslado al hotel" }] },
    media: {
      heroImage: { url: "https://media.example/cusco-hero.webp", alt: "Vista de Cusco" },
      gallery: [
        { url: "https://media.example/plaza.webp", alt: "Plaza de Armas" },
        { url: "https://media.example/san-blas.webp", alt: "Barrio de San Blas" },
      ],
      visualImage: { url: "https://media.example/ruta.webp", alt: "Mapa del viaje a Cusco" },
      itineraryPhotos: [{ url: "https://media.example/mercado.webp", alt: "Mercado de San Pedro", caption: "Mercado del primer día" }],
    },
    passengerPhotos: [{ url: "https://media.example/viajeros.webp", alt: "Viajeros en Cusco", caption: "El grupo en Cusco" }],
  });

  const markup = (await renderPage()).replace(/\s*\n\s*/g, " ");

  expect(markup.match(/<link rel="preload"[^>]*>/g)).toEqual([expect.stringContaining("cusco-hero.webp")]);
  expect(markup).toMatch(/<img[^>]*alt="Vista de Cusco".*aria-label="Miniaturas del programa".*aria-label="Ver Plaza de Armas".*san-blas\.webp/);
  expect(markup).toMatch(/<img[^>]*alt="Mapa del viaje a Cusco"/);
  expect(markup).toMatch(/<figure>.*<img[^>]*alt="Mercado de San Pedro".*<figcaption[^>]*>Mercado del primer día<\/figcaption><\/figure>/);
  const experiences = markup.match(/<section id="experiencias"[^>]*>(.*?)<\/section>/)?.[1];
  expect(experiences).toMatch(/<img[^>]*alt="Viajeros en Cusco"[^>]*viajeros\.webp/);
  expect(experiences?.replace(/<[^>]*>/g, "")).not.toMatch(/Foto de pasajero|El grupo en Cusco/);
});

test.each(["abc", "MTPE-10038", "010038", "+10038", "-5", "10038.5", "10038 ", "0", "2147483648", "9999999999"])(
  "returns the 404 signal without loading an invalid code %s",
  async (code) => {
    const onError = vi.fn();
    await renderPage(code, onError);
    expect(onError.mock.calls.map(([error]) => error)).toEqual([expect.objectContaining({ digest: "NEXT_HTTP_ERROR_FALLBACK;404" })]);
    expect(loadDetail).not.toHaveBeenCalled();
  },
);

test.each([
  ["missing", 10040], ["draft", 10041], ["retired", 10042], ["without available departures", 10043],
] as const)("returns the same 404 signal when the public loader excludes a %s program", async (_, code) => {
  loadDetail.mockResolvedValue(null);
  const onError = vi.fn();

  await renderPage(String(code), onError);
  expect(onError.mock.calls.map(([error]) => error)).toEqual([expect.objectContaining({ digest: "NEXT_HTTP_ERROR_FALLBACK;404" })]);
  expect(loadDetail).toHaveBeenCalledExactlyOnceWith(code);
});

test("offers the same catalogue recovery in the public 404", async () => {
  const markup = await html(<ProgramNotFound />);

  expect(markup).toMatch(/<h1[^>]*tabindex="-1"[^>]*>Programa no disponible<\/h1>/);
  expect(markup).toContain("No encontramos este programa con salidas disponibles.");
  expect(markup).toMatch(/href="\/">Ver programas disponibles<\/a>/);
});
