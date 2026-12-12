import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import type { ProgramJson } from "../../lib/content/export";
import { ProgramDetail, type AgencyContact, type PassengerPhoto, type ProgramDetailMedia, type ProgramDownloads } from "./program-detail";

const minimal: ProgramJson = {
  code: 10038, title: "Islas del Egeo", days: 8, nights: 7,
  zones: [], destination: null, origin: null, flightLabel: null, airRoute: null,
  countries: [], cities: [], category: "Circuito", airlines: [],
  bookingUrl: null, descriptionUrl: null, embedUrl: null, reel: null, fromPrice: null, departures: [],
  cruiseLine: null, newBadge: null, cardPromotions: [],
  includes: [], excludes: [], requirements: [], itinerary: [], hotels: [], rates: [], supplements: [],
  optionalTours: [], conditions: [], hotelNotes: [], rateNotes: [], supplementNotes: [], legalNotice: null, relatedSubtitle: null,
};
const departure = { date: "2027-01-14", returnDate: "2027-01-21", priceDouble: 1499, pricePrevious: 1699,
  priceCondition: "Por persona en habitación doble", priority: null, retirementDate: "2026-12-15", quota: 4, lastSeats: true, promotion: null };
const photo = { url: "https://media.example/egeo.jpg", alt: "Casas frente al mar" };
const booking = "https://reservas.example/egeo";

test("renders the hero from the first visible departure at the quoted price", () => {
  const program = { ...minimal, zones: ["Europa", "Mediterráneo"], category: "Islas", cruiseLine: "MSC",
    countries: ["Grecia"], cities: ["Atenas", "Rodas"], flightLabel: "Vuelo incluido", airRoute: "Lima – Atenas",
    airlines: ["Aerolínea de prueba"], fromPrice: 1499, bookingUrl: booking,
    departures: [{ ...departure, date: "2027-02-04", pricePrevious: 1899 },
      { ...departure, date: "2026-12-12", pricePrevious: 1999, quota: 0 }, departure] };
  const html = renderToStaticMarkup(<ProgramDetail program={program} contact={{ whatsapp: "+51 999 000 111" }}
    media={{ heroImage: photo, gallery: [{ ...photo, alt: "Puerto de Rodas" }] }} />);
  const hero = html.slice(0, html.indexOf("</header>"));
  for (const text of ["Europa", "Islas", "Crucero", "MTPE-10038", "Islas del Egeo", "días", "noches", "países",
    "ciudades", "Países", "Grecia", "Ciudades", "Atenas · Rodas", "Vuelo incluido", "Lima – Atenas", "Aerolínea de prueba",
    "Enero 2027", "Febrero 2027", "Casas frente al mar", "Puerto de Rodas", "Ver salidas con precios", "Imprimir"]) {
    expect(hero).toContain(text);
  }
  expect(hero).toMatch(/<del[^>]*>.*USD 1,699<\/del>.*Precio vigente .*USD 1,499/);
  expect(hero).not.toMatch(/1,899|1,999|Diciembre 2026|Mediterráneo/);
  expect(hero).toContain('href="#salidas"');
  expect(hero).toContain(`href="${booking}" target="_blank" rel="noopener noreferrer"`);
  expect(hero).toContain(`href="https://wa.me/51999000111?text=${encodeURIComponent("Hola, quiero cotizar Islas del Egeo (MTPE-10038).")}"`);
  expect(html).toContain('id="salidas"');
  expect(html).toContain("Disponibilidad: 4");
});

test.each([1499, 1400, null])("hides a previous price of %s that does not exceed the current price", (pricePrevious) => {
  const html = renderToStaticMarkup(<ProgramDetail program={{ ...minimal, fromPrice: 1499,
    departures: [{ ...departure, pricePrevious }] }} />);
  expect(html).not.toContain("Precio anterior");
});

test("retains identification and the empty calendar while omitting unused sections and unsafe links", () => {
  const html = renderToStaticMarkup(<ProgramDetail program={{ ...minimal, bookingUrl: "javascript:alert(1)", embedUrl: "data:text/html,unsafe" }}
    contact={{ email: "ventas@example.com?bcc=otro@example.com", phone: "javascript:1" }}
    downloads={{ conditionsUrl: "data:text/html,unsafe", wordUrl: "javascript:alert(1)" }} />);
  for (const text of ["MTPE-10038", "Precio no disponible", 'id="salidas"', "No hay salidas disponibles"]) expect(html).toContain(text);
  for (const text of ["Reservar ahora", "Contactar asesor", "Ver salidas con precios", "El viaje incluye", "El viaje no incluye",
    "Requisitos del viaje", "Día a día del programa", "Hoteles previstos", "Ten en cuenta", "Tours opcionales",
    "Experiencias de pasajeros", "Programas relacionados", "Condiciones del programa", "Contacto comercial",
    "<img", "<iframe", "javascript:", "data:text/html"]) expect(html).not.toContain(text);
});

test("renders a responsive passenger collage with captions inside each figure", () => {
  const html = renderToStaticMarkup(<ProgramDetail program={minimal}
    passengerPhotos={[{ ...photo, caption: "Viajeros en Rodas" }]} />);
  const collage = html.slice(html.indexOf("Experiencias de pasajeros"));

  expect(collage).toContain('class="grid gap-4 md:grid-cols-2 xl:grid-cols-3"');
  expect(collage).toContain('sizes="(min-width: 1280px) 405px, (min-width: 768px) 50vw, calc(100vw - 2rem)"');
  expect(collage).toMatch(/<figure[^>]*><img[^>]*alt="Casas frente al mar"[^>]*\/><figcaption[^>]*>Viajeros en Rodas<\/figcaption><\/figure>/);
});

test("renders the editorial sections, formatted tables, related cards and contact channels", () => {
  const program = { ...minimal, embedUrl: "https://youtu.be/abc", includes: ["Desayuno"], excludes: ["Propinas"],
    requirements: ["Pasaporte"], itinerary: [{ day: 2, title: "Rodas", body: "Paseo" }, { day: 1, title: "Atenas", body: "<b>Llegada</b>" }],
    hotels: [{ country: "Grecia", city: "Atenas", hotel: "Hotel Ática", category: "4 estrellas" }],
    rates: [{ label: "Doble", amount: 1499.5 }], supplements: [{ label: "Individual", amount: 320 }],
    optionalTours: [{ name: "Acrópolis", body: "Visita guiada", amount: 95 }, { name: "Mercado", body: "Paseo libre", amount: null }],
    conditions: ["Reserva con depósito", "Revisar plazos"], hotelNotes: ["Sujeto a cambios"], legalNotice: "Aviso del programa" };
  const media: ProgramDetailMedia = { itineraryPhotos: [{ ...photo, caption: "Atenas al anochecer" }] };
  const passengerPhotos: PassengerPhoto[] = [{ ...photo, caption: "Viajeros en Rodas" }];
  const contact: AgencyContact = { email: "ventas@example.com", phone: "+51 (1) 400-5000", whatsapp: "51999000111" };
  const downloads: ProgramDownloads = { conditionsUrl: "https://docs.example/condiciones.pdf" };
  const html = renderToStaticMarkup(<ProgramDetail program={program} embedsAllowed={false} media={media} passengerPhotos={passengerPhotos}
    relatedPrograms={[{ program: { ...minimal, title: "Cícladas", bookingUrl: booking }, departuresHref: "/programas/10039#salidas", detailHref: "/programas/10039" }]}
    contact={contact} downloads={downloads} />);
  for (const text of ["Desayuno", "Propinas", "Pasaporte", "acepta las cookies de terceros", "Atenas al anochecer", "Hotel Ática",
    "4 estrellas", "USD 1,499.50", "USD 320", "Ten en cuenta", "Sujeto a cambios", "USD 95", "Mercado", "Viajeros en Rodas",
    "Cícladas", "Ver salidas", "Ver descriptivo", "Reserva con depósito", "Revisar plazos", "Aviso del programa",
    'href="https://docs.example/condiciones.pdf"', 'href="mailto:ventas@example.com"', 'href="tel:+5114005000"', "WhatsApp"]) {
    expect(html).toContain(text);
  }
  expect(html).toMatch(/Día 1 · Atenas.*&lt;b&gt;Llegada&lt;\/b&gt;.*Día 2 · Rodas/);
  expect(html).toMatch(/<h3[^>]*>Mercado<\/h3><p[^>]*>Paseo libre<\/p><\/li>/);
  expect(html).not.toContain("<iframe");
});
