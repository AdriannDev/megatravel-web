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
  priceCondition: "Por persona en habitación doble",
  priority: null,
  retirementDate: "2026-12-15",
  quota: null,
  lastSeats: false,
  promotion: null,
};

const program: ProgramJson = {
  code: 10038,
  title: "Turquía, Grecia y Dubái",
  days: 14,
  nights: 13,
  zones: ["Medio Oriente", "Mediterráneo"],
  destination: null,
  origin: null,
  countries: ["Turquía", "Grecia", "Emiratos Árabes Unidos"],
  cities: ["Estambul", "Atenas", "Dubái"],
  airlines: [],
  tier: null,
  flightLabel: null,
  airRoute: null,
  bookingUrl: "https://reservas.example/10038",
  descriptionUrl: null,
  embedUrl: null,
  reel: null,
  fromPrice: 1499,
  cruiseLine: null,
  newBadge: null,
  cornerPromotion: null,
  cardPromotions: [],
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
  hotelNotes: [], rateNotes: [], supplementNotes: [], legalNotice: null, relatedSubtitle: null,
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
  test.each([{}, { variant: "home" }, { variant: "home", view: "lista" }] as const)("opens the content portal in %j", (props) => {
    const html = render({ descriptionUrl: "https://docs.example/viaje.pdf" }, {
      ...props, contentPortalUrl: "https://portal.example/10038",
    });
    expect(html).toMatch(/href="https:\/\/portal\.example\/10038" target="_blank" rel="noopener noreferrer">(?:<svg[^>]*>.*?<\/svg>)?Descargar descriptivo<span class="sr-only">\. Se abre en una pestaña nueva<\/span>/);
    expect(html).not.toContain("https://docs.example/viaje.pdf");
  });

  test.each([{}, { variant: "home" }, { variant: "home", view: "lista" }] as const)("falls back to the detail section with no safe portal in %j", (props) => {
    for (const contentPortalUrl of [undefined, "https://user@portal.example/10038"]) {
      const html = render({ descriptionUrl: "https://docs.example/viaje.pdf" }, { ...props, contentPortalUrl });
      expect(html).toMatch(/href="\/programas\/10038#descriptivo">(?:<svg[^>]*>.*?<\/svg>)?Descargar descriptivo<\/a>/);
      expect(html).not.toContain("https://docs.example/viaje.pdf");
    }
  });

  test.each([{}, { variant: "home" }, { variant: "home", view: "lista" }] as const)(
    "shows plain country names only on the default card in %j", (props) => {
      const html = render({ countries: ["Perú", "Chile"], airlines: ["Aire Sur"] }, props);
      expect(html).not.toMatch(/<img|Aerolínea|Aire Sur/);
      if ("variant" in props) {
        expect(html).not.toMatch(/País|Perú|Chile/);
      } else {
        expect(html).toContain("Perú · Chile");
      }
    },
  );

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
    const promo = { id: "venta", label: "Venta relámpago", color: "#ffe4b5", style: "estandar", design: "generica" } as const;
    const other = { id: "otra", label: "Otra promoción", color: "#ffffff", style: "estandar", design: "generica" } as const;
    const html = render({
      cruiseLine: "MSC",
      departures: [{ ...departure, priceDouble: 1599, lastSeats: true, promotion: other }, { ...departure, promotion: promo }],
    });

    expect(html).toMatch(/border-inline-start-color:#ffe4b5.*Venta relámpago.*Últimos cupos.*Crucero/);
    expect(html).not.toContain(other.label);
  });

  test("falls back to the first available promotion and omits inapplicable badges and destinations", () => {
    const html = render({
      zones: [],
      countries: [],
      cities: [],
      departures: [departure, { ...departure, promotion: { id: "semana", label: "Semana Santa", color: "#ffcc00", style: "estandar", design: "semana_santa" } }],
    });

    expect(html).toMatch(/<ul[^>]*><li[^>]*>Semana Santa<\/li><\/ul>/);
    expect(html).not.toMatch(/Últimos cupos|Crucero|Medio Oriente|Países|Ciudades/);
    expect(render()).not.toContain("<ul");
  });

  test.each([
    { departuresHref: "/programas/10038#salidas", detailHref: "/programas/10038" },
    { departuresHref: "?vista=detalle#salidas", detailHref: "?vista=detalle" },
  ])("uses Next links for both internal actions on $detailHref", ({ departuresHref, detailHref }) => {
    vi.mocked(Link).mockClear();
    const html = render({}, { departuresHref, detailHref });

    expect(vi.mocked(Link).mock.calls.map(([props]) => props.href)).toEqual([detailHref, `${detailHref}#descriptivo`]);
    expect(html.match(/<a\b/g)).toHaveLength(3);
    expect(html.match(/target="_blank"/g)).toHaveLength(1);
    expect(html).toMatch(/href="https:\/\/reservas\.example\/10038" target="_blank" rel="noopener noreferrer">Reservar.*Se abre en una pestaña nueva/);
    expect(html).toContain(`href="${detailHref}">Ver más información</a>`);
    expect(html).toContain(`href="${detailHref}#descriptivo">Descargar descriptivo</a>`);
  });

  test.each([null, "javascript:alert(1)", "http://reservas.example/10038", "https://user@reservas.example/"])(
    "links booking to departures when its URL is %s",
    (bookingUrl) => {
      const html = render({ bookingUrl });

      expect(html.match(/<a\b/g)).toHaveLength(3);
      expect(html).toMatch(/href="\/programas\/10038#salidas">Reservar<\/a>/);
    },
  );

  test.each([
    { departures: [], fromPrice: null },
    { departures: [], fromPrice: 1499 },
    { departures: [departure], fromPrice: null },
  ])("omits the date and price details with unavailable departures or price (%#)", (overrides) => {
    const html = render(overrides);

    expect(html).toMatch(/MTPE-10038.*Turquía, Grecia y Dubái.*Precio no disponible.*Reservar.*Ver más información.*Descargar descriptivo/);
    expect(html).not.toMatch(/Próx\. salida|<time|<del|Desde|Por persona/);
  });

  test("escapes editorial content as React text and retains all 51 cities", () => {
    const cities = Array.from({ length: 51 }, (_, index) => `Ciudad ${index + 1}`);
    const html = render({ title: '<b>Grecia & "Turquía"</b>', zones: ["<script>"], cities });

    expect(html).toContain("&lt;b&gt;Grecia &amp; &quot;Turquía&quot;&lt;/b&gt;");
    expect(html).toContain("&lt;script&gt;");
    expect(html).toContain(cities.join(" · "));
    expect(html).not.toMatch(/<b>|<script>/);
  });

  test("keeps the explicit default identical to the existing related card", () => {
    expect(render({}, { variant: "default", view: "lista" })).toBe(render());
    expect(render()).toMatch(/font-sans.*href="\/programas\/10038#descriptivo">Descargar descriptivo/);
  });
});

describe("ProgramCard home", () => {
  const home = { variant: "home" } as const;
  const whatsapp = "+51 973 473 808";

  test.each(["tarjetas", "lista"] as const)("renders the prototype card with its accessible actions in %s", (view) => {
    vi.mocked(Link).mockClear();
    const html = render({ origin: "Lima", destination: "Estambul" }, { ...home, view, whatsapp, contentPortalUrl: "https://portal.example/10038" });

    expect(html.match(/<article\b/g)).toHaveLength(1);
    expect(html).toMatch(/<article[^>]*font-home[^>]*>.*Medio Oriente · Mediterráneo.*<h3[^>]*>Turquía, Grecia y Dubái<\/h3>/);
    expect(html).toMatch(/<dt[^>]*><svg[^>]*>.*?<\/svg><span class="sr-only">Origen<\/span><\/dt><dd>Lima<\/dd>/);
    expect(html).toMatch(/<dt[^>]*><svg[^>]*>.*?<\/svg><span class="sr-only">Destino<\/span><\/dt><dd>Estambul<\/dd>/);
    expect(html).toMatch(/bg-home-date-bg[^>]*><svg[^>]*>.*?<\/svg><span[^>]*>Próxima salida<\/span><time dateTime="2027-01-14"[^>]*>14 ene\. 2027<\/time>/);
    expect(html).toMatch(/Consulta disponibilidad <a[^>]*href="https:\/\/wa\.me\/51973473808\?text=[^"]*MTPE-10038[^"]*"[^>]*target="_blank"[^>]*>con un asesor/);
    expect(html).toMatch(/<a[^>]*bg-home-orange[^>]*text-home-reserve-ink[^>]*href="https:\/\/reservas\.example\/10038"[^>]*>Reservar<span class="sr-only">/);
    expect(html).toMatch(/<a[^>]*bg-home-blue[^>]*href="\/programas\/10038">Ver más información<\/a>/);
    expect(html).toMatch(/<a[^>]*href="https:\/\/portal\.example\/10038"[^>]*><svg[^>]*>.*?<\/svg>Descargar descriptivo/);
    expect(html.match(/<a\b[^>]*min-h-11/g)).toHaveLength(3);
    expect(html).not.toMatch(/Reservar en Meganet|Desde Lima|disabled/);
    expect(vi.mocked(Link).mock.calls.map(([props]) => props.href)).toEqual(["/programas/10038"]);
  });

  test("falls back to «Por confirmar», hides a missing destination and leaves the advisor as text without WhatsApp", () => {
    const html = render({}, home);

    expect(html).toMatch(/Origen<\/span><\/dt><dd>Por confirmar<\/dd>/);
    expect(html).not.toContain("Destino");
    expect(html).toMatch(/Consulta disponibilidad <span[^>]*>con un asesor<\/span>/);
    expect(html).not.toContain("wa.me");
  });

  test("links Reservar to the departures and Descargar descriptivo to the description section without their URLs", () => {
    vi.mocked(Link).mockClear();
    const html = render({ bookingUrl: "javascript:alert(1)", descriptionUrl: "http://cafe.example/10038" }, home);

    expect(vi.mocked(Link).mock.calls.map(([props]) => props.href))
      .toEqual(["/programas/10038#salidas", "/programas/10038", "/programas/10038#descriptivo"]);
    expect(html).toMatch(/href="\/programas\/10038#salidas">Reservar<\/a>/);
    expect(html).toMatch(/href="\/programas\/10038#descriptivo"><svg[^>]*>.*?<\/svg>Descargar descriptivo<\/a>/);
    expect(html).not.toMatch(/target="_blank"|<button|Reserva no disponible/);
  });

  test.each([1699, null])("shows Desde, the price and the crossed-out previous price inline (%s)", (pricePrevious) => {
    const html = render({ departures: [
      { ...departure, priceDouble: 1599, pricePrevious: 1799, priceCondition: "Por persona en triple" },
      { ...departure, date: "2027-02-05", pricePrevious, priceCondition: "Por persona en habitación doble con desayuno" },
      { ...departure, date: "2027-03-05", pricePrevious: 1899 },
    ] }, home);

    expect(html).toMatch(/<small[^>]*>Desde<\/small><strong[^>]*text-home-ink[^>]*>USD 1,499<\/strong>/);
    expect(html).toContain("Por persona en habitación doble con desayuno");
    expect(html).not.toMatch(/USD 1,799|USD 1,899|Por persona en triple|Antes/);
    if (pricePrevious === null) expect(html).not.toContain("<del");
    else expect(html).toMatch(/<\/strong><del[^>]*><span class="sr-only">Precio anterior: <\/span>USD 1,699<\/del>/);
  });

  test.each(["tarjetas", "lista"] as const)("R10 and R11 use the selected campaign ahead of Nuevo in %s", (view) => {
    const newBadge = { label: "Novedad", endsOn: null };
    const promotion = { id: "promo", color: "#004488", design: "generica", style: "triple_incentivo" } as const;
    const card = (label: string, style: "flash_sale" | "triple_incentivo" = "triple_incentivo") =>
      render({ newBadge, cornerPromotion: { ...promotion, style, label } }, { ...home, view });
    const blue = card("   ");
    expect(blue).toContain(">Triple Incentivo</span>");
    expect(blue).not.toContain("Novedad");
    expect(blue).toContain("--color-promo-blue");
    expect(card("123456789012345678")).not.toContain('data-long="true"');
    expect(card("1234567890123456789")).toContain('data-long="true"');
    const flash = card("Campaña", "flash_sale");
    expect(flash).toContain(">Flash Sale</span>");
    expect(flash).toContain("--color-home-flash-from");
    expect(flash).not.toContain("Novedad");
  });

  test.each([["", "short"], ["  MMMMMMMM  ", "short"], ["MMMMMMMMM", "medium"], ["Más oportunidades", "long"]])(
    "R10 sizes the red ribbon by text width for '%s'", (label, size) => {
      const html = render({ newBadge: { label, endsOn: null } }, home);
      expect(html).toContain(`data-text-size="${size}"`);
      expect(html).toContain(`>${label.trim() || "NUEVO"}</span>`);
    },
  );

  test("keeps body promotions alongside the new ribbon", () => {
    const cardPromotions = [
      { id: "semana", label: "Semana Santa", color: "#4c2673", style: "estandar", design: "semana_santa" } as const,
      { id: "otra", label: "Otra", color: "#000000", style: "estandar", design: "generica" } as const,
    ];
    const both = render({ cardPromotions, newBadge: { label: "Nuevo", endsOn: null } }, home);
    const onlyNew = render({ newBadge: { label: " ", endsOn: null } }, home);

    expect(both).toContain(">Semana Santa</span>");
    expect(both).toContain(">Otra</span>");
    expect(both).toContain(">Nuevo</span>");
    expect(onlyNew).toContain(">NUEVO</span>");
    expect(render({}, home)).not.toContain("bg-promo-red");
  });

  test("R12 renders each campaign design in the body, excluding the corner promotion", () => {
    const designs = ["generica", "fiestas_patrias", "semana_santa", "crucero_mega", "ano_nuevo", "san_valentin"] as const;
    const labels = designs.map((design) => ({ design, id: design, label: `Viaje ${design}`, color: "#123456", style: "estandar" as const }));
    for (const style of ["estandar", "flash_sale", "triple_incentivo"] as const) {
      const corner = style === "estandar" ? null : { ...labels[0], style, id: "corner", label: "Especial" };
      const cardPromotions = corner ? [...labels, corner] : labels;
      const card = render({ title: "Ruta", cornerPromotion: corner, cardPromotions }, home);
      expect(card.match(/>Especial</g) ?? []).toHaveLength(style === "triple_incentivo" ? 1 : 0);
      for (const { label } of labels) expect(card.indexOf(label)).toBeGreaterThan(-1);
      expect(card.indexOf("Viaje san_valentin")).toBeLessThan(card.indexOf(">Ruta<"));
      expect(card).toContain("text-promo-flag-ink");
      expect(card).toContain("text-promo-easter-ink");
      expect(card).toContain("fill-promo-ship");
      expect(card).toContain("lucide-sparkles");
      expect(card.match(/lucide-heart/g)).toHaveLength(2);
      expect(card.includes("bg-promo-gold-bg")).toBe(style !== "flash_sale");
      expect(card.includes("border-home-promo-border")).toBe(style === "estandar");
      const list = render({ title: "Ruta", cornerPromotion: corner, cardPromotions }, { ...home, view: "lista" });
      expect(list.indexOf("Viaje generica")).toBeGreaterThan(list.indexOf(">Ruta<"));
    }
  });

  test("keeps the last seats notice with the new copy and never shows the quota", () => {
    const html = render({ departures: [{ ...departure, lastSeats: true, quota: 987 }] }, home);

    expect(html).toMatch(/bg-home-last-seats-bg.*¡Últimos cupos!/);
    expect(html).not.toMatch(/987|Últimas plazas/);
  });

  test("shares spare grid space across the details above the price", () => {
    const html = render({}, home);
    expect(html).toMatch(/<div class="[^"]*flex-col justify-between[^"]*"><div[^>]*>.*Medio Oriente.*<h3.*<dl.*Próxima salida.*Consulta disponibilidad/);
    expect(html).not.toMatch(/<dl class="[^"]*mt-auto/);
  });

  test("keeps the flash_sale featured style with the prototype buttons", () => {
    const promotion = { id: "escapada", label: "Escapada", color: "#ffffff", style: "flash_sale", design: "generica" } as const;
    const html = render({ cornerPromotion: promotion, departures: [
      { ...departure, priceDouble: 1599, promotion },
      { ...departure, pricePrevious: 1699 },
    ] }, home);

    expect(html).toMatch(/<article[^>]*--color-home-flash-from[^>]*--color-home-flash-to/);
    expect(html).toMatch(/bg-home-flash-highlight text-home-ink[^>]*>14 días \/ 13 noches/);
    expect(html).toMatch(/<a[^>]*bg-home-flash-highlight text-home-ink[^>]*>Reservar/);
    expect(html).toMatch(/<a[^>]*bg-home-promo-bg text-home-promo-ink[^>]*>Ver más información/);
    expect(html).toContain("-rotate-45");
    expect(html).not.toContain(">Escapada<");
  });

  test("renders an opaque square fallback and respects Next Image preload", () => {
    const missing = render({ departures: [], fromPrice: null }, home);
    const withImage = render({}, { ...home, image: { url: "/programas/10038.webp", alt: "Estambul" }, preload: true });

    expect(missing).toMatch(/aspect-square.*bg-home-navy text-white">Sin imagen/);
    expect(missing).toContain("Precio no disponible");
    expect(missing).not.toContain("<time");
    expect(withImage).toMatch(/aspect-square.*<img[^>]*alt="Estambul"[^>]*color:transparent/);
    expect(withImage).toContain('<link rel="preload" as="image"');
    expect(withImage).not.toContain("Sin imagen");
  });
});
