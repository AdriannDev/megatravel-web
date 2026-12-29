import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import type { ProgramJson } from "../../lib/content/export";
import { findAll, mountHooks } from "./detail/hook-harness";
import { ProgramDetail, type ProgramDetailProps } from "./program-detail";
import { DetailSections } from "./program-detail-sections";

vi.mock("react", { spy: true });
afterEach(() => vi.resetAllMocks());

const minimal: ProgramJson = {
  code: 10038, title: "Islas del Egeo", days: 8, nights: 7,
  zones: [], destination: null, origin: null, tier: null, flightLabel: null, airRoute: null,
  countries: [], cities: [], airlines: [],
  bookingUrl: null, descriptionUrl: null, embedUrl: null, reel: null, fromPrice: null, departures: [],
  cruiseLine: null, newBadge: null, cardPromotions: [], cornerPromotion: null,
  includes: [], excludes: [], requirements: [], itinerary: [], hotels: [], rates: [], supplements: [],
  optionalTours: [], conditions: [], hotelNotes: [], rateNotes: [], supplementNotes: [], legalNotice: null, relatedSubtitle: null,
};
const departure = { date: "2027-01-14", returnDate: "2027-01-21", priceDouble: 1499, pricePrevious: 1699,
  priceCondition: "Por persona en habitación doble", priority: null, retirementDate: "2026-12-15", quota: 4, lastSeats: true, promotion: null };
const photo = { url: "https://media.example/egeo.jpg", alt: "Casas frente al mar" };
const booking = "https://reservas.example/egeo";

test("offers contextual consent on a social reel without contacting Instagram", () => {
  const html = markup(<ProgramDetail program={{ ...minimal, embedUrl: "https://www.instagram.com/reel/abc/" }} />);
  expect(html).toContain("Ver video de Instagram");
  expect(html).toContain("Se conectará con Instagram");
  expect(html).toContain("Ver más en Instagram");
  expect(html).not.toMatch(/<iframe|src="https:\/\/www.instagram.com/);
});
const days = Array.from({ length: 6 }, (_, index) => ({ day: index + 1, title: `Día ${index + 1} en ruta`, body: `Visita número ${index + 1}` }));
const card = (code: number) => ({
  program: { ...minimal, code, title: `Relacionado ${code}`, cities: ["Atenas", "Rodas"], fromPrice: 999 },
  departuresHref: `/programas/${code}#salidas`, detailHref: `/programas/${code}`, image: { ...photo, alt: `Portada ${code}` },
});

const complete: ProgramDetailProps = {
  program: {
    ...minimal, zones: ["Europa", "Mediterráneo"], countries: ["Grecia", "Turquía", "Chipre"], cities: ["Atenas", "Rodas"],
    flightLabel: "Vuelo incluido", airRoute: "Lima – Atenas", airlines: ["Aegean", "Iberia"], fromPrice: 1499, bookingUrl: booking,
    descriptionUrl: "https://docs.example/descriptivo.pdf",
    departures: [departure, { ...departure, date: "2027-02-04", quota: null, lastSeats: false, pricePrevious: null }],
    includes: ["Desayuno"], excludes: ["Propinas"], requirements: ["Pasaporte"], itinerary: days,
    hotels: [{ country: "Grecia", city: "Atenas", hotel: "Hotel Ática", category: "4 estrellas" }],
    rates: [{ label: "Doble", amount: 1499.5 }],
    supplements: [{ label: "Temporada alta", amount: 320 }, { label: "Provincias", amount: 180 }, { label: "Seguro premium", amount: 95 }],
    conditions: ["Reserva con depósito"], hotelNotes: ["Hoteles similares"], rateNotes: ["Tarifas en USD"], supplementNotes: ["Se pagan al reservar"],
    legalNotice: "Precios sujetos a cambio", relatedSubtitle: "Más rutas por el Mediterráneo",
  },
  contact: { whatsapp: "+51 999 000 111", email: "ventas@example.com", phone: "+51 1 400 5000" },
  shareUrl: "https://agencia.example/programas/10038",
  media: {
    heroImage: photo, gallery: [{ ...photo, alt: "Puerto de Rodas" }], visualImage: { ...photo, alt: "Mapa del viaje" },
    itineraryPhotos: [{ ...photo, alt: "Atenas de noche", caption: "Atenas al anochecer" }],
  },
  passengerPhotos: [{ ...photo, alt: "Grupo", caption: "Viajeros en Rodas" }],
  relatedPrograms: Array.from({ length: 10 }, (_, index) => card(20000 + index)),
  countries: [
    { name: "Grecia", iso2: "GR", flagUrl: "https://media.example/paises_banderas/gr.svg" },
    { name: "Turquía", iso2: "TR", flagUrl: null },
    { name: "Chipre", iso2: null, flagUrl: null },
  ],
  airlines: [
    { name: "Aegean", iata: "A3", logoUrl: "https://media.example/aerolineas/a3.png", logoBg: "#ffffff" },
    { name: "Iberia", iata: "IB", logoUrl: null, logoBg: null },
  ],
  optionalTours: [
    { name: "Acrópolis", body: "Visita guiada", amount: 95, city: "Atenas", imageUrl: "https://media.example/tours/acropolis.webp" },
    { name: "Mercado", body: "Paseo libre", amount: null, city: null, imageUrl: null },
  ],
  generalTermsUrl: "https://docs.example/terminos.pdf",
};

// Class lists may span lines in the source; collapse them so `.` patterns read the markup as one line.
const markup = (element: React.ReactElement) => renderToStaticMarkup(element).replace(/\s*\n\s*/g, " ");
const render = (props: Partial<ProgramDetailProps> = {}) => markup(<ProgramDetail {...complete} {...props} />);
const between = (html: string, from: string, to: string) => html.slice(html.indexOf(from), html.indexOf(to, html.indexOf(from)));

test("uses electric blue for the title and current prices, keeping previous prices muted", () => {
  const html = render();
  expect(html).toMatch(/<h1[^>]*text-home-blue[^>]*>Islas del Egeo/);
  const prices = html.match(/<(?:strong|td) [^>]*>(?:<span class="sr-only">Precio vigente <\/span>)?(?:USD [\d,.]+|Precio a consultar)</g);
  expect(prices?.length).toBeGreaterThan(10);
  for (const price of prices ?? []) expect(price).toContain("text-home-blue");
  expect(html).toMatch(/text-home-catalog-muted">Desde<del class="ms-2 tabular-nums">/);
  expect(html).toMatch(/<del[^>]*text-home-catalog-muted[^>]*>/);
  expect(html).not.toMatch(/<del[^>]*text-home-blue/);
});

test("uses the price color for Consultar in the summary, related programs and mobile bar", () => {
  const html = render({ program: minimal, relatedPrograms: [{ ...card(20000), program: minimal }] });
  expect(html.match(/<strong[^>]*text-home-blue[^>]*>Consultar<\/strong>/g)).toHaveLength(3);
});

test("023 R12: omits the country column when empty and labels the dash in a mixed table", () => {
  const hotel = { country: "", city: "Villa Prisma", hotel: "Posada del Arco", category: "3 estrellas" };
  const withoutCountry = render({ program: { ...complete.program, hotels: [hotel] } });
  expect(withoutCountry).not.toMatch(/scope="col"[^>]*>País<|· <\/span>/);
  expect(withoutCountry).toContain("Posada del Arco");
  const mixed = render({ program: { ...complete.program, hotels: [...complete.program.hotels, hotel] } });
  expect(mixed).toMatch(/scope="col"[^>]*>País</);
  expect(mixed).toContain("País sin indicar");
  expect(mixed).toContain("· Grecia");
});

test.each([true, false])("keeps the gap before the blog on the social strip with related programs present: %s", (related) => {
  const blogPosts = [{ guid: "1", title: "Grecia", summary: "Guía", category: "Europa", articleUrl: booking,
    publishedAt: new Date("2026-11-27"), imageUrl: photo.url }];
  const html = render({ blogPosts, relatedPrograms: related ? complete.relatedPrograms : [] });
  expect(html.includes('id="relacionados"')).toBe(related);
  const strip = between(html, 'id="redes"', ">");
  expect(strip).toContain("my-5 min-[761px]:my-7");
  expect(html).toContain('</section><section aria-labelledby="megablog-title"');
  const blog = between(html, 'aria-labelledby="megablog-title"', ">");
  expect(blog).toContain("pb-12 max-[760px]:pb-8");
  expect(blog).not.toMatch(/p[ty]-/);
});

test("026 R16: floats a desktop-only quote for this program only with WhatsApp configured", () => {
  const html = render();
  const links = html.match(/<a [^>]*class="group fixed [^>]*bg-home-whatsapp[^>]*>/g);
  expect(links).toHaveLength(1);
  const link = decodeURIComponent(links?.[0] ?? "");
  expect(link).toContain("Islas del Egeo (MTPE-10038)");
  expect(link).toContain("print:hidden");
  expect(link).toContain("max-[761px]:hidden");
  expect(html).toContain("[--detail-gutter:80px]");
  const withoutNumber = render({ contact: {} });
  expect(withoutNumber).not.toContain("bg-home-whatsapp");
  expect(withoutNumber).not.toContain("[--detail-gutter:80px]");
});

test("026 R1–R2: only the four long sections start collapsed with their full HTML", () => {
  const html = render();
  expect(html.match(/<details\b/g)).toHaveLength(4);
  for (const [id, content] of [["incluye", "Desayuno"], ["itinerario", "Visita número 6"], ["tarifas", "Hotel Ática"], ["opcionales", "Visita guiada"]]) {
    const section = between(html, `id="${id}"`, "</details>");
    expect(section).toMatch(/<details(?![^>]*\b(?:open|name)=)[^>]*><summary[^>]*cursor-pointer/);
    expect(between(section, "<summary", ">")).toMatch(/print:focus-visible:outline-none .*focus-visible:outline-2/);
    expect(between(section, "<summary", "</summary>")).toContain(`<h2 id="${id}-titulo"`);
    expect(section.slice(section.indexOf("</summary>"))).toContain(content);
  }
  for (const id of ["experiencias", "relacionados", "condiciones", "salidas"]) {
    expect(between(html, `id="${id}"`, "</section>")).not.toContain("<details");
  }
});

test("renders the spec §3 sections in the prototype order", () => {
  const html = render();
  const marks = ['aria-label="Ruta de navegación"', 'id="detalle-programa"', 'aria-label="Secciones del programa"', 'id="salidas"',
    'id="incluye"', 'id="itinerario"', 'id="tarifas"', 'id="opcionales"', 'id="experiencias"', 'id="relacionados"',
    'id="condiciones"', 'aria-label="Tarifa y reserva"'];
  const positions = marks.map((mark) => html.indexOf(mark));
  expect(positions).not.toContain(-1);
  expect(positions).toEqual([...positions].sort((a, b) => a - b));
  expect(html).toMatch(/<div id="descriptivo"[^>]*>.*id="incluye".*id="condiciones"/);
  const nav = between(html, 'aria-label="Secciones del programa"', "</nav>");
  expect([...nav.matchAll(/href="#([a-z]+)"/g)].map(([, id]) => id))
    .toEqual(["salidas", "incluye", "itinerario", "tarifas", "opcionales", "experiencias", "relacionados", "condiciones"]);
});

test.each([["estandar", "Estándar"], ["confort", "Confort"], ["plus", "Plus"]] as const)(
  "shows the %s badge only once beside the header price", (tier, label) => {
    const html = render({ program: { ...complete.program, tier } });
    const header = html.slice(0, html.indexOf('aria-label="Secciones del programa"'));
    expect(header).toContain(`src="/categorias/${tier}.svg"`);
    expect(html.match(/<img[^>]*alt="Categoría [^"]+"[^>]*>/g)).toHaveLength(1);
    expect(header).toContain(`alt="Categoría ${label}"`);
  },
);

test("renders the presentation: eyebrow, code, actions, stats, price, flight and date summary", () => {
  const html = render();
  expect(html).not.toContain("/categorias/");
  const header = html.slice(0, html.indexOf('aria-label="Secciones del programa"'));
  expect(header).toMatch(/Europa · Mediterráneo.*MTPE-10038.*<h1 id="detalle-programa" tabindex="-1"[^>]*>Islas del Egeo<\/h1>/);
  expect(header).toMatch(/<h1 [^>]*text-balance[^>]*font-semibold/);
  expect(header).toContain(`href="${booking}"`);
  expect(header).toMatch(/>Reservar ahora</);
  expect(header).toMatch(/<button[^>]*>Contactar asesor<\/button>/);
  expect(header).toMatch(/<strong[^>]*>8<\/strong><span[^>]*>días<\/span>.*<strong[^>]*>7<\/strong><span[^>]*>noches<\/span>.*<strong[^>]*>3<\/strong><span[^>]*>países<\/span>.*<strong[^>]*>2<\/strong><span[^>]*>ciudades<\/span>/);
  expect(header).toMatch(/<del[^>]*>.*USD 1,699<\/del>.*USD 1,499/);
  expect(header).toContain("Por persona en habitación doble");
  expect(header).toMatch(/Vuelo incluido.*Lima – Atenas/);
  expect(header).toMatch(/Ciudades:<\/strong> Atenas - Rodas/);
  expect(header).toContain("2 fechas de salida");
  expect(header).not.toContain("Imprimir");
  expect(header).toMatch(/<img[^>]*alt="Casas frente al mar"/);
  expect(html).not.toContain("Contacto comercial");
});

test("shows only local country flags and always keeps the country name", () => {
  const countries = between(render(), "Países", "Ciudades:");
  expect(countries).toMatch(/<img[^>]*alt=""[^>]*src="\/flags\/gr\.svg"[^>]*\/><\/span><span>Grecia<\/span>/);
  expect(countries).toMatch(/<img[^>]*alt=""[^>]*src="\/flags\/tr\.svg"[^>]*\/><\/span><span>Turquía<\/span>/);
  expect(countries).toMatch(/<span class="[^"]*">Chipre<\/span>/);
});

test("shows the decorative plane without a background tile beside the flight label", () => {
  const flight = between(render(), "Por persona en habitación doble", "Vuelo incluido");
  const plane = flight.match(/<svg[^>]*lucide-plane[^>]*>/)?.[0] ?? "";
  expect(plane).toContain('aria-hidden="true"');
  expect(plane).toContain('width="28"');
  expect(plane).toContain('stroke-width="1.75"');
  expect(plane).toContain("shrink-0 text-home-navy");
  expect(flight).not.toContain("bg-home-outline-hover");
});

test("groups the flight label and route together before a separate airline column", () => {
  const flight = between(render(), "Vuelo incluido", "fechas de salida");
  expect(flight).toMatch(/^Vuelo incluido<\/strong><p[^>]*>Lima – Atenas<\/p><\/div><\/div><div[^>]*aria-label="Aerolíneas"/);
  const row = between(flight, 'aria-label="Aerolíneas"', "</div>");
  const logo = row.match(/<img[^>]*alt="Aegean"[^>]*>/)?.[0] ?? "";
  expect(logo).toContain("aerolineas%2Fa3.png");
  expect(logo).toContain("background-color:#ffffff");
  expect(logo).toContain('width="120"');
  expect(logo).toContain('height="28"');
  expect(logo).toContain("object-contain");
  expect(row).not.toContain(">Aegean<");
  expect(row).toContain(">Iberia<");
});

test("sizes airline logos by aspect ratio and only uses 120px as a width limit", () => {
  const row = between(render(), 'aria-label="Aerolíneas"', "</div>");
  const classes = row.match(/<img[^>]*class="([^"]*)"/)?.[1].split(" ") ?? [];
  expect(classes).toEqual(expect.arrayContaining(["h-7", "w-auto", "max-w-[120px]"]));
  expect(classes).not.toContain("w-[120px]");
  expect(classes).not.toContain("w-30");
});

test("keeps several airline logos in order and falls back to text for an unusable logo", () => {
  const html = render({ airlines: [
    { name: "Iberia", iata: "IB", logoUrl: "https://media.example/aerolineas/ib.png", logoBg: null },
    { name: "Aegean", iata: "A3", logoUrl: "https://media.example/aerolineas/a3.png", logoBg: null },
    { name: "Sky", iata: null, logoUrl: "javascript:alert(1)", logoBg: null },
  ] });
  const row = between(html, 'aria-label="Aerolíneas"', "</div>");
  expect(row).toMatch(/alt="Iberia".*alt="Aegean".*>Sky</);
  expect(row).not.toMatch(/background-color|javascript:|>Iberia<|>Aegean</);
});

test("omits the airline column entirely when there are no airlines", () => {
  const flight = between(render({ airlines: [] }), "Vuelo incluido", "fechas de salida");
  expect(flight).toContain("Lima – Atenas</p></div></div></div>");
  expect(flight).not.toMatch(/Aerolíneas|<img|Aegean|Iberia/);
});

test("keeps carriers and routes separate from an optional flight label", () => {
  for (const airRoute of [null, "Lima – Atenas"]) {
    const html = render({ program: { ...complete.program, flightLabel: null, airRoute } });
    const flight = between(html, "Ciudades", "fechas de salida");
    expect(flight).not.toMatch(/Vuelo incluido|<strong[^>]*>Aegean<\/strong>/);
    expect(flight).toContain('alt="Aegean"');
    expect(flight).toContain(">Iberia<");
    if (airRoute) expect(flight).toContain(airRoute);
  }
});

test("shows the quota number only for departures with a visible quota", () => {
  const html = between(render(), 'id="salidas"', 'id="incluye"');
  expect(html.match(/cupos disponibles/g)).toHaveLength(1);
  expect(html).toContain("4 cupos disponibles");
  expect(html).not.toMatch(/Agotado|Disponibilidad:/);
});

test("renders includes, excludes, requirements, the dedicated image", () => {
  const html = between(render(), 'id="incluye"', 'id="itinerario"');
  expect(html).toMatch(/El viaje incluye.*Desayuno.*El viaje no incluye.*Propinas.*Requisitos del viaje.*Pasaporte/);
  expect(html).not.toMatch(/descriptivo\.pdf|Ver descriptivo original/);
  expect(html).toMatch(/<img[^>]*alt="Mapa del viaje"/);
});

test("hides legacy fields and prioritizes the block 4 player over a saved photo", () => {
  const reel = { url: "https://instagram.com/reel/xyz", caption: "Recorrido en barco" };
  const html = render({ program: { ...complete.program, reel, embedUrl: "https://youtu.be/abc" } });
  const section = between(html, 'id="incluye"', 'id="itinerario"');
  expect(html).not.toMatch(/Ampliar galería|instagram.com\/reel\/xyz|Recorrido en barco/);
  expect(section).toContain("Ver video de YouTube");
  expect(section).toContain('sizes="(max-width: 760px) 288px, min(43vw, 439px)"');
  expect(section).not.toMatch(/iframe|Mapa del viaje|Recorrido en barco/);
  expect(markup(<ProgramDetail program={{ ...minimal, reel, descriptionUrl: "https://docs.example/old.pdf" }} />)).not.toContain('id="incluye"');
});

test.each([
  ["visual.jpg", "hero.jpg", "first.jpg", "card.jpg", "visual.jpg"],
  [null, "hero.jpg", "first.jpg", "card.jpg", "hero.jpg"],
  [null, "clip.mp4", "first.jpg", "card.jpg", "first.jpg"],
  [null, null, null, "card.jpg", "card.jpg"],
  [null, null, null, null, null],
])("selects the cover from %s, %s, %s and %s", (visual, hero, first, card, expected) => {
  const image = (name: string) => ({ url: "https://media.example/" + name, alt: name });
  const media = {
    visualImage: visual ? image(visual) : null, heroImage: hero ? image(hero) : null,
    gallery: first ? [image(first), image("second.jpg")] : [], cardImage: card ? image(card) : null,
  };
  const html = render({ program: { ...complete.program, embedUrl: "https://instagram.com/reel/abc" }, media });
  const section = between(html, 'id="incluye"', 'id="itinerario"');
  expect(section).toContain("Ver video de Instagram");
  expect(section).not.toContain(complete.program.title);
  if (expected) {
    expect(section.match(/<img /g)).toHaveLength(1);
    expect(section).toContain(encodeURIComponent(image(expected).url));
    expect(section).toContain('sizes="(max-width: 760px) 304px, min(43vw, 407px)"');
    expect(section).toContain('alt=""');
  } else expect(section).not.toContain("<img");
});

test.each([
  { first: "first.jpg", order: ["hero.jpg", "first.jpg", "card.jpg"] },
  { first: "hero.jpg", order: ["hero.jpg", "card.jpg"] },
])("tries each distinct cover once with $first first in the gallery", ({ first, order }) => {
  const image = (name: string) => ({ url: "https://media.example/" + name, alt: name });
  const ui = mountHooks(DetailSections, {
    program: { ...minimal, embedUrl: "https://instagram.com/reel/abc" },
    media: { heroImage: image("hero.jpg"), gallery: [image(first), image("second.jpg")], cardImage: image("card.jpg") },
    tours: [], passengerPhotos: [], relatedPrograms: [], conditions: null,
  }, undefined, ["Inclusions", "VisualResource"]);
  const cover = () => findAll(ui.tree, (el) => typeof el.props.src === "string")[0];
  for (const name of order) {
    expect(cover().props.src).toBe(image(name).url);
    ui.act(cover().props.onError as () => void);
  }
  expect(cover()).toBeUndefined();
  expect(findAll(ui.tree, (el) => String(el.props.className).includes("bg-home-navy"))).toHaveLength(1);
  ui.unmount();
});

test("plays native MP4 and keeps safe unsupported URLs navigable without mounting them", () => {
  const mp4 = render({ program: { ...minimal, embedUrl: "https://media.example/clip.mp4" } });
  expect(mp4).toMatch(/id="incluye".*<video[^>]+controls=""[^>]+clip.mp4/);
  const legacy = render({ program: { ...minimal, embedUrl: "https://example.org/legacy" } });
  expect(legacy).toContain('href="https://example.org/legacy" target="_blank" rel="noopener noreferrer"');
  expect(legacy).toContain('alt="Mapa del viaje"');
  expect(legacy).not.toContain("<iframe");
});

test("opens generated conditions in a new tab and keeps the local anchor", () => {
  const html = render({ downloads: { conditionsMode: "auto", conditionsUrl: "/programas/10038/descargables/condiciones" } });
  expect(html).toMatch(/href="#condiciones"[^>]*>/);
  expect(html).toMatch(/descargables\/condiciones" target="_blank" rel="noopener noreferrer".*pestaña nueva/);
});

test("previews three itinerary days with the rest reachable without JavaScript and in print", () => {
  const html = between(render(), 'id="itinerario"', 'id="tarifas"');
  expect(html).toContain("Itinerario · 8 días / 7 noches");
  expect(html).toContain("3 días más");
  expect(html).toMatch(/<button[^>]*>.*Ver itinerario completo<\/button>/);
  const full = html.slice(html.indexOf("noscript:block"));
  expect(full).toMatch(/Día 1 en ruta.*Día 6 en ruta/);
  expect(html).toMatch(/<img[^>]*alt="Atenas de noche".*Atenas al anochecer/);
  expect(html).not.toContain("Foto:");
});

test("lists hotels, rates with notes and two supplements with the rest reachable without JavaScript", () => {
  const html = between(render(), 'id="tarifas"', 'id="opcionales"');
  expect(html).toMatch(/Hotel Ática.*4 estrellas.*Hoteles similares/);
  expect(html).toMatch(/Doble.*USD 1,499\.50.*Tarifas en USD/);
  expect(html).toMatch(/Temporada alta.*USD 320.*Provincias.*USD 180/);
  expect(html).toMatch(/<tr class="[^"]*hidden[^"]*noscript:table-row[^"]*print:table-row[^"]*"><td[^>]*>Seguro premium/);
  expect(html).toMatch(/Ver suplementos completos.*Se pagan al reservar/);
});

test("hides the supplements dialog button with two supplements or fewer", () => {
  const program = { ...complete.program, supplements: complete.program.supplements.slice(0, 2) };
  expect(render({ program })).not.toContain("Ver suplementos completos");
});

test("024 R3 and R4 keep itinerary photos widescreen and related covers square at every width", () => {
  const html = render();
  const itinerary = between(html, 'id="itinerario"', 'id="tarifas"');
  expect(itinerary).toMatch(/aspect-video[^>]*><img[^>]*object-cover/);
  expect(itinerary).not.toMatch(/:aspect-/);
  const related = between(html, 'id="relacionados"', "</section>");
  expect(related.match(/aspect-square[^>]*><img[^>]*object-cover/g)).toHaveLength(8);
});

test("024 R5 prints the cover and complete cards with eagerly loaded images", () => {
  const html = render();
  const cover = html.match(/<div class="[^"]*order-0 [^"]*"><div role="group" aria-label="Galería del programa"/)?.[0];
  expect(cover).toContain("print:break-inside-avoid");
  expect(cover).not.toContain("print:hidden");
  const tours = between(html, 'id="opcionales"', 'id="experiencias"');
  expect(tours).toMatch(/<p title="Visita guiada"[^>]*print:line-clamp-none/);
  for (const section of [tours, between(html, 'id="relacionados"', "</section>")]) {
    expect(section).toMatch(/<article[^>]*break-inside-avoid[^>]*print:overflow-visible/);
    expect(section).toContain('loading="eager"');
    expect(section).not.toContain('loading="lazy"');
  }
});

test("renders optional tours with the catalog image and city, or a styled placeholder without a sample photo", () => {
  const html = between(render(), 'id="opcionales"', 'id="experiencias"');
  expect(html).toMatch(/<img[^>]*tours%2Facropolis\.webp.*Atenas.*Acrópolis.*USD 95.*por persona/);
  const placeholder = html.slice(html.indexOf("Mercado") - 1200, html.indexOf("Mercado"));
  expect(placeholder).not.toContain("<img");
  expect(placeholder).toContain("Imagen no disponible");
});

test("026 R6: leaves one gap before related programs with or without passenger photos", () => {
  const html = render();
  const experiences = between(html, 'id="experiencias"', ">");
  expect(experiences).toContain("py-12 max-[761px]:py-8");
  expect(experiences).toContain("[@media_screen]:[&amp;+#relacionados]:pt-0");
  expect(html).toContain('</section><section id="relacionados"');
  const withoutPhotos = render({ passengerPhotos: [] });
  expect(withoutPhotos).not.toContain('id="experiencias"');
  expect(between(withoutPhotos, 'id="relacionados"', ">")).toContain("py-12 max-[760px]:py-8");
});

test("links both the title and details of up to eight related programs to their pages", () => {
  const html = between(render(), 'id="relacionados"', "</section>");
  expect(html).toContain("Más rutas por el Mediterráneo");
  expect(html.match(/<article/g)).toHaveLength(8);
  expect(html).toContain('href="/programas/20007"');
  expect(html).not.toContain("20008");
  expect(html.match(/<a [^>]*aria-label="Ver detalles de Relacionado \d+"[^>]*>Ver detalles/g)).toHaveLength(8);
  expect(html.match(/href="\/programas\/20007"/g)).toHaveLength(2);
  expect(html).not.toContain('target="_blank"');
  expect(html).toMatch(/Atenas · Rodas/);
});

test("uses the same safe external destination for both links regardless of the departures URL", () => {
  const external = { ...card(20000), detailHref: "https://example.com/viaje", departuresHref: "" };
  const html = between(render({ relatedPrograms: [external, { ...card(20001), detailHref: "javascript:void(0)" }] }), 'id="relacionados"', "</section>");
  expect(html.match(/href="https:\/\/example.com\/viaje"/g)).toHaveLength(2);
  expect(html.match(/target="_blank" rel="noopener noreferrer"/g)).toHaveLength(2);
  expect(html).not.toContain("Relacionado 20001");
});

test("renders the conditions, the general terms button and the legal notice", () => {
  const html = render().slice(render().indexOf('id="condiciones"'));
  expect(html).toMatch(/Condiciones del programa.*href="https:\/\/docs\.example\/terminos\.pdf"[^>]*>.*Ver términos y condiciones generales.*Reserva con depósito.*Precios sujetos a cambio/);
});

test("hides the general terms button without a URL", () => {
  const html = render({ generalTermsUrl: null });
  expect(html).toContain("Condiciones del programa");
  expect(html).not.toContain("términos y condiciones generales");
});

test("summarizes the first four nonblank conditions with a document and keeps the rest for print", () => {
  const program = { ...complete.program, conditions: ["Depósito", "   ", "Saldo", "Cambios", "Anulaciones", "Reembolsos"] };
  const downloads = { conditionsUrl: "https://docs.example/completo", conditionsMode: "link" } as const;
  const section = between(render({ program, downloads }), 'id="condiciones"', "</section>");
  expect(section).toMatch(/Ver términos y condiciones generales.*Depósito.*Saldo.*Cambios.*Anulaciones/);
  expect(section.match(/<li /g)).toHaveLength(5);
  expect(section.match(/hidden print:list-item/g)).toHaveLength(1);
  expect(section).toMatch(/<li class="[^"]*hidden print:list-item[^"]*">Reembolsos/);
  expect(section).toMatch(/Precios sujetos a cambio.*href="https:\/\/docs.example\/completo".*Ver documento completo de condiciones</);
  expect(section).not.toContain("(PDF)");
  expect(between(render({ program }), 'id="condiciones"', "</section>")).not.toContain("print:list-item");
});

test.each(["upload", "link"] as const)("keeps a standalone conditions %s and its navigation anchor", (conditionsMode) => {
  const conditionsUrl = "https://docs.example/documento";
  const html = markup(<ProgramDetail program={minimal} downloads={{ conditionsMode, conditionsUrl }} />);
  expect(html).toMatch(/href="#condiciones".*Condiciones del programa.*href="https:\/\/docs.example\/documento"[^>]*target="_blank".*Ver documento completo de condiciones.*pestaña nueva/);
  expect(html.includes("condiciones (PDF)")).toBe(conditionsMode === "upload");
  expect(html.includes('data-download="pdf"')).toBe(conditionsMode === "upload");
  expect(html).not.toContain("Ver términos");
});

test("keeps general terms alone and omits the section and anchor when all resources are empty or unsafe", () => {
  const terms = markup(<ProgramDetail program={minimal} generalTermsUrl={complete.generalTermsUrl} />);
  expect(terms).toMatch(/href="#condiciones".*Condiciones del programa.*Ver términos y condiciones generales/);
  expect(terms).not.toContain("documento completo");
  const empty = markup(<ProgramDetail program={{ ...minimal, conditions: [" "], legalNotice: " " }} generalTermsUrl="javascript:alert(1)"
    downloads={{ conditionsMode: "link", conditionsUrl: "//example.org/doc" }} />);
  expect(empty).not.toMatch(/href="#condiciones"|id="condiciones"/);
});

test("hides every empty section of a minimal program and never shows example content", () => {
  const html = markup(<ProgramDetail program={{ ...minimal, bookingUrl: "javascript:alert(1)", embedUrl: "data:text/html,unsafe" }} />);
  for (const text of ["MTPE-10038", "Islas del Egeo", 'id="salidas"', "No hay salidas disponibles", "Galería en preparación"]) {
    expect(html).toContain(text);
  }
  for (const text of ['id="incluye"', 'id="itinerario"', 'id="tarifas"', 'id="opcionales"', 'id="experiencias"',
    'id="relacionados"', 'id="condiciones"', "Contactar asesor", "Contacto comercial", "Vuelo", "Países", "<img",
    "<iframe", "javascript:", "data:text/html", "Imagen referencial", "Ejemplo"]) {
    expect(html).not.toContain(text);
  }
  const nav = between(html, 'aria-label="Secciones del programa"', "</nav>");
  expect([...nav.matchAll(/href="#([a-z]+)"/g)].map(([, id]) => id)).toEqual(["salidas"]);
  expect(html).toMatch(/>8<\/strong><span[^>]*>días<\/span>.*>7<\/strong><span[^>]*>noches<\/span>/);
  expect(html).not.toMatch(/>0<\/strong><span[^>]*>(países|ciudades)</);
});

test("does not render the old home program card on the program page", () => {
  expect(render()).not.toMatch(/Ver salidas<\/a>|bg-web-reserve/);
});

test.each(["https://youtu.be/abc", "https://cdn.example.com/viaje.mp4", "https://cdn.example.com/viaje.WebM?v=1", "javascript:alert(1)"])(
  "leaves %s out of the photo gallery", (url) => {
    const html = render({ media: { heroImage: { url, alt: "Vídeo" }, gallery: [photo] } });
    expect(html).not.toMatch(/youtu\.be|viaje\.(mp4|WebM)|javascript:|alt="Vídeo"/);
    expect(html).toMatch(/<img[^>]*alt="Casas frente al mar"/);
  },
);
