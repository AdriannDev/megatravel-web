import React from "react";
import { renderToReadableStream } from "react-dom/server";
import { beforeEach, expect, test, vi } from "vitest";
import { getPublishedProgramDetail, type PublishedProgramDetail } from "../../../lib/content/public-detail";
import ProgramNotFound from "./not-found";
import ProgramPage from "./page";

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
  category: "Circuito",
  airlines: [],
  itinerary: [],
  hotels: [],
  rates: [],
  supplements: [],
  optionalTours: [],
  flightLabel: null,
  airRoute: null,
  bookingUrl: null,
  descriptionUrl: null,
  embedUrl: null,
  reel: null,
  fromPrice: 620,
  cruiseLine: null,
  newBadge: null,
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
  agency: { contact: {}, legalNotice: null, siteUrl: null, timezone: "America/Lima" },
  shareUrl: null,
  relatedPrograms: [],
  media: { heroImage: null, gallery: [], visualImage: null, itineraryPhotos: [] },
  passengerPhotos: [],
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
});

test("streams an accessible loading state before rendering the program", async () => {
  const detail = Promise.withResolvers<PublishedProgramDetail>();
  loadDetail.mockReturnValue(detail.promise);
  const stream = await renderToReadableStream(<div><ProgramPage params={Promise.resolve({ codigo: "10038" })} /></div>);
  const reader = stream.getReader();
  try {
    const { value } = await reader.read();
    const loading = new TextDecoder().decode(value);
    expect(loading).toMatch(/role="status"[^>]*>Cargando programa…<\/p>/);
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
      legalNotice: "Sujeto a disponibilidad de la agencia",
      siteUrl: "https://agencia.pe",
      timezone: "America/Lima",
    },
    shareUrl: "https://agencia.pe/programas/10038",
    relatedPrograms: [{
      program: { ...program, code: 10039, title: "Descubre Arequipa" },
      detailHref: "/programas/10039",
      departuresHref: "/programas/10039#salidas",
    }],
  });

  const markup = await renderPage();

  expect(loadDetail).toHaveBeenCalledExactlyOnceWith(10038);
  expect(markup).toMatch(/<nav aria-label="Ruta de navegación"><ol[^>]*><li><a[^>]*href="\/">Inicio<\/a><\/li><li><span[^>]*>›<\/span>Andes<\/li><li aria-current="page"><span[^>]*>›<\/span>Escapada a Cusco<\/li>/);
  expect(markup).toMatch(/href="\/">Volver al catálogo<\/a>/);
  expect(markup).toMatch(/<h1 id="detalle-programa" tabindex="-1"[^>]*>Escapada a Cusco<\/h1>/);
  expect(markup).toContain('<section id="salidas" aria-labelledby="salidas-titulo" tabindex="-1"');
  expect(markup).toMatch(/<h2 id="salidas-titulo"[^>]*>Elige tu fecha de salida<\/h2>/);
  expect(markup).toContain('href="#salidas"');
  expect(markup).toContain("Traslado al hotel");
  expect(markup).toContain("Disponibilidad: 6");
  expect(markup).toContain('href="https://wa.me/51999888777?text=');
  expect(markup).toContain("Contactar asesor");
  expect(markup).toContain("Cotizar ahora");
  expect(markup.match(/href="mailto:ventas@agencia\.pe"/g)).toHaveLength(2);
  expect(markup.match(/href="tel:\+5112345678"/g)).toHaveLength(2);
  expect(markup.match(/Sujeto a disponibilidad de la agencia/g)).toHaveLength(1);
  expect(markup).toContain("Aviso propio del programa");
  expect(markup).not.toContain("Selva");
  expect(markup).toMatch(/<button(?![^>]* disabled="")[^>]*>Compartir<\/button>/);
  expect(markup).toMatch(/<button(?![^>]* disabled="")[^>]*>Copiar enlace<\/button>/);
  expect(markup).toContain('href="/programas/10039"');
  expect(markup).toContain('href="/programas/10039#salidas"');
  expect(markup).not.toContain("Disponible próximamente");
});

test("keeps a working breadcrumb and calendar when optional public data is absent", async () => {
  loadDetail.mockResolvedValue(minimal);

  const markup = await renderPage();

  expect(markup).toMatch(/>Inicio<\/a><\/li><li aria-current="page"><span[^>]*>›<\/span>Escapada a Cusco<\/li>/);
  expect(markup).toContain("Elige tu fecha de salida");
  expect(markup).not.toMatch(/wa\.me|mailto:|tel:|Contactar asesor|Cotizar ahora|Programas relacionados|<iframe/);
  expect(markup).not.toMatch(/<figure|Experiencias de pasajeros|rel="preload" as="image"/);
  expect(markup).toMatch(/<button[^>]*disabled=""[^>]*>Compartir<\/button>/);
  expect(markup).toMatch(/<button[^>]*disabled=""[^>]*>Copiar enlace<\/button>/);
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

  const markup = await renderPage();

  expect(markup.match(/<link rel="preload"[^>]*>/g)).toEqual([expect.stringContaining("cusco-hero.webp")]);
  expect(markup).toMatch(/<img[^>]*alt="Vista de Cusco".*<img[^>]*alt="Plaza de Armas".*<img[^>]*alt="Barrio de San Blas"/);
  expect(markup).toMatch(/<img[^>]*alt="Mapa del viaje a Cusco"/);
  expect(markup).toMatch(/<img[^>]*alt="Mercado de San Pedro"[^>]*\/><figcaption[^>]*>Mercado del primer día<\/figcaption>/);
  expect(markup).toMatch(/Experiencias de pasajeros.*<img[^>]*alt="Viajeros en Cusco"[^>]*\/><figcaption[^>]*>El grupo en Cusco<\/figcaption>/);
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
