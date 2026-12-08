import Link from "next/link";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test, vi } from "vitest";
import { ProgramCard, type ProgramCardImage, type ProgramCardProps } from "./program-card";
import type { ProgramJson } from "../../lib/content/export";

vi.mock("next/link", async (importOriginal) => {
  const { default: NextLink } = await importOriginal<typeof import("next/link")>();
  return { default: vi.fn((props: React.ComponentProps<typeof NextLink>) => <NextLink {...props} />) };
});

const departure: ProgramJson["departures"][number] = {
  date: "2027-01-14",
  returnDate: "2027-01-27",
  priceDouble: 1499,
  pricePrevious: null,
  quota: null,
  lastSeats: false,
  promotion: null,
};

const program: ProgramJson = {
  code: 10038,
  title: "Turquía, Grecia y Dubái",
  days: 14,
  nights: 13,
  zone: "Medio Oriente",
  countries: ["Turquía", "Grecia", "Emiratos Árabes Unidos"],
  cities: ["Estambul", "Atenas", "Dubái"],
  categories: [],
  airlines: [],
  isCruise: false,
  flightLabel: null,
  airRoute: null,
  featuredLabel: null,
  meganetUrl: "https://reservas.example/10038",
  cafeUrl: null,
  embedUrl: null,
  fromPrice: 1499,
  cruiseLine: null,
  newBadge: null,
  featuredPriority: null,
  departures: [departure],
  rates: [],
  supplements: [],
  itinerary: [],
  includes: [],
  excludes: [],
  requirements: [],
  conditions: [],
  hotels: [],
  optionalTours: [],
  notes: { keepInMind: "", conditions: "" },
};

function render(overrides: Partial<ProgramJson> = {}, props: Partial<Omit<ProgramCardProps, "program">> = {}) {
  return renderToStaticMarkup(
    <ProgramCard
      program={{ ...program, ...overrides }}
      departuresHref="/programas/10038#salidas"
      detailHref="/programas/10038"
      {...props}
    />,
  );
}

describe("ProgramCard", () => {
  test("presents the identification, destinations and first available departure in order", () => {
    const html = render({ departures: [departure, { ...departure, date: "2027-02-05" }] });

    expect(html).toMatch(/<article\b.*14 días \/ 13 noches.*Medio Oriente.*MTPE-10038.*<h3[^>]*>Turquía, Grecia y Dubái<\/h3>/);
    expect(html).toMatch(/Países.*Turquía · Grecia · Emiratos Árabes Unidos.*Ciudades.*Estambul · Atenas · Dubái/);
    expect(html).toMatch(/Próx\. salida.*<time dateTime="2027-01-14"[^>]*>14 ene\. 2027<\/time>/);
    expect(html).not.toContain("2027-02-05");
  });

  test("provides a square branded fallback when no usable image was supplied", () => {
    const images = [
      undefined,
      null,
      { url: "http://media.example/card.webp", alt: "Estambul" },
      { url: "/\t/media.example/card.webp", alt: "Estambul" },
    ];
    for (const image of images) {
      const html = render({}, { image });
      expect(html).toMatch(/aspect-square.*Sin imagen.*14 días \/ 13 noches/);
      expect(html).toMatch(/bg-web-brand text-web-on-brand">Sin imagen/);
      expect(html).not.toContain("<img");
    }
  });

  test.each(["/programas/10038.webp", "https://media.example/card.webp"])("renders %s over an opaque surface", (url) => {
    const image: ProgramCardImage = { url, alt: "Vista de Atenas" };
    const html = render({}, { image });

    expect(html).toMatch(/aspect-square[^>]*bg-web-surface[^>]*><img[^>]*alt="Vista de Atenas"[^>]*data-nimg="fill"/);
    expect(html).toContain(`/_next/image?url=${encodeURIComponent(url)}`);
    expect(html).toMatch(/<img[^>]*sizes="[^"]+"/);
    expect(html).toContain("14 días / 13 noches");
    expect(html).not.toContain("Sin imagen");
  });

  test("preloads the card image only on request", () => {
    const image = { url: "https://media.example/card.webp", alt: "Vista de Atenas" };
    const lazy = render({}, { image });
    const preloaded = render({}, { image, preload: true });

    expect(lazy).toContain('loading="lazy"');
    expect(lazy).not.toContain('rel="preload"');
    expect(preloaded).toContain('<link rel="preload" as="image"');
    expect(preloaded).not.toContain('loading="lazy"');
  });

  test("uses the first departure at the minimum for the crossed-out price", () => {
    const minimum = { ...departure, priceDouble: 1499.5, pricePrevious: 1699 };
    const html = render({
      fromPrice: 1499.5,
      departures: [{ ...departure, priceDouble: 1599, pricePrevious: 1799 }, minimum, { ...minimum, pricePrevious: 1899 }],
    });

    expect(html).toMatch(/Desde.*<del[^>]*>.*Precio anterior .*USD 1,699<\/del>.*Precio vigente .*USD 1,499\.50/);
    expect(html).not.toMatch(/USD 1,799|USD 1,899/);
    expect(html).toContain("Por persona en habitación doble");
  });

  test.each([null, 1499, 1300])("omits the crossed-out price when the first minimum has previous price %s", (pricePrevious) => {
    const html = render({ departures: [{ ...departure, pricePrevious }, { ...departure, pricePrevious: 1699 }] });

    expect(html).toMatch(/USD 1,499<\/strong>/);
    expect(html).not.toContain("<del");
  });

  test("displays all applicable badges and prefers the promotion at the minimum", () => {
    const promo = { label: "Venta relámpago", color: "#ffe4b5", style: "estandar" as const };
    const other = { label: "Otra promoción", color: "#ffffff", style: "estandar" as const };
    const html = render({
      featuredLabel: "Salidas 2027",
      isCruise: true,
      departures: [{ ...departure, priceDouble: 1599, lastSeats: true, promotion: other }, { ...departure, promotion: promo }],
    });

    expect(html).toMatch(/Salidas 2027.*border-inline-start-color:#ffe4b5.*Venta relámpago.*Últimas plazas.*Crucero/);
    expect(html).not.toContain(other.label);
  });

  test("falls back to the first available promotion and omits inapplicable badges and destinations", () => {
    const html = render({
      zone: null,
      countries: [],
      cities: [],
      departures: [departure, { ...departure, promotion: { label: "Semana Santa", color: "#ffcc00", style: "estandar" } }],
    });

    expect(html).toMatch(/<ul[^>]*><li[^>]*>Semana Santa<\/li><\/ul>/);
    expect(html).not.toMatch(/Salidas 2027|Últimas plazas|Crucero|Medio Oriente|Países|Ciudades/);
    expect(render()).not.toContain("<ul");
  });

  test.each([
    { departuresHref: "/programas/10038#salidas", detailHref: "/programas/10038" },
    { departuresHref: "?vista=detalle#salidas", detailHref: "?vista=detalle" },
  ])("uses Next links for both internal actions on $detailHref", ({ departuresHref, detailHref }) => {
    vi.mocked(Link).mockClear();
    const html = render({}, { departuresHref, detailHref });

    expect(vi.mocked(Link).mock.calls.map(([props]) => props.href)).toEqual([departuresHref, detailHref]);
    expect(html.match(/<a\b/g)).toHaveLength(3);
    expect(html.match(/target="_blank"/g)).toHaveLength(1);
    expect(html).toMatch(/href="https:\/\/reservas\.example\/10038" target="_blank" rel="noopener noreferrer">Reservar.*Se abre en una pestaña nueva/);
    expect(html).toContain(`href="${departuresHref}">Ver salidas</a>`);
    expect(html).toContain(`href="${detailHref}">Ver descriptivo</a>`);
  });

  test.each([null, "javascript:alert(1)", "http://reservas.example/10038", "https://user@reservas.example/"])(
    "keeps booking disabled when its URL is %s",
    (meganetUrl) => {
      const html = render({ meganetUrl });

      expect(html.match(/<a\b/g)).toHaveLength(2);
      expect(html).toMatch(/<button[^>]*disabled="">Reservar<\/button>.*Reserva no disponible/);
    },
  );

  test.each([
    { departures: [], fromPrice: null },
    { departures: [], fromPrice: 1499 },
    { departures: [departure], fromPrice: null },
  ])("omits the date and price details with unavailable departures or price (%#)", (overrides) => {
    const html = render(overrides);

    expect(html).toMatch(/MTPE-10038.*Turquía, Grecia y Dubái.*Precio no disponible.*Reservar.*Ver salidas.*Ver descriptivo/);
    expect(html).not.toMatch(/Próx\. salida|<time|<del|Desde|Por persona/);
  });

  test("escapes editorial content as React text and retains all 51 cities", () => {
    const cities = Array.from({ length: 51 }, (_, index) => `Ciudad ${index + 1}`);
    const html = render({ title: '<b>Grecia & "Turquía"</b>', featuredLabel: "<script>", cities });

    expect(html).toContain("&lt;b&gt;Grecia &amp; &quot;Turquía&quot;&lt;/b&gt;");
    expect(html).toContain("&lt;script&gt;");
    expect(html).toContain(cities.join(" · "));
    expect(html).not.toMatch(/<b>|<script>/);
  });
});
