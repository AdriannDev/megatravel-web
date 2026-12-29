import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import { mountHooks } from "../programs/detail/hook-harness";
import { HeroBenefits } from "./hero-benefits";
import { SiteHeader } from "./site-header";
import { PublicShell } from "./site-shell";

vi.mock("react", { spy: true });
afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

test("raises the header only while the agency strip is out of view", () => {
  const strip = {};
  const header = { previousElementSibling: strip, dataset: {} };
  let notify: (entries: { isIntersecting: boolean }[]) => void = () => {};
  vi.stubGlobal("IntersectionObserver", class {
    constructor(callback: typeof notify) { notify = callback; }
    observe(target: unknown) { if (target === strip) notify([{ isIntersecting: false }]); }
    disconnect() {}
  });
  const harness = mountHooks(SiteHeader, { className: "site-header", children: null }, (tree) => {
    if (tree.props.ref) (tree.props.ref as { current: unknown }).current = header;
  });
  expect(header.dataset).toHaveProperty("stuck");
  notify([{ isIntersecting: true }]);
  expect(header.dataset).not.toHaveProperty("stuck");
  harness.unmount();
});

test.each(["home", "detail", "default"] as const)("omits privacy settings and empty slots in the %s footer without GA", (variant) => {
  const html = renderToStaticMarkup(<PublicShell analytics={null} variant={variant}><p>Viajes</p></PublicShell>);
  expect(html).not.toMatch(/Preferencias de cookies|googletagmanager|Configurar|<li><\/li>/);
  if (variant === "default") expect(html).not.toContain("<footer");
});

test.each(["home", "detail", "default"] as const)("offers settings in the %s footer with GA", (variant) => {
  const analytics = { measurementId: "G-ABCDEFGHIJ", page: { kind: "home", canonicalUrl: "https://example.org/" } } as const;
  const html = renderToStaticMarkup(<PublicShell analytics={analytics} variant={variant}><p>Viajes</p></PublicShell>);
  expect(html).toMatch(/<footer.*Preferencias de cookies.*<\/footer>/);
  expect(html).not.toMatch(/googletagmanager|Configurar/);
});

test("017 R2: detail shares the home chrome and gives the program a full-width skip target", () => {
  const html = renderToStaticMarkup(<PublicShell variant="detail"><h1>Viajes</h1></PublicShell>);
  expect(html).toMatch(/font-home.*href="#detalle"[^>]*>Saltar al programa/);
  expect(html).toMatch(/<header\b.*megatravel-logo\.png.*href="\/#catalogo"[^>]*>Catálogo de bloqueos.*<\/header>/);
  expect(html).toMatch(/<main id="detalle" tabindex="-1" class="w-full min-w-0 flex-1"><h1>Viajes<\/h1><\/main><footer\b.*Mega Travel Perú/);
  expect(html).not.toMatch(/ESTAMOS CERCA|aria-current="page"/);
});

test("017 UX8 and UX12: detail leaves room for the mobile booking bar and prints without the chrome", () => {
  const html = renderToStaticMarkup(<PublicShell variant="detail"><h1>Viajes</h1></PublicShell>);
  expect(html).toMatch(/^<div class="[^"]*max-\[760px\]:pb-\[calc\(83px\+env\(safe-area-inset-bottom\)\)\]/);
  expect(html).toMatch(/<a href="#detalle" class="[^"]*print:hidden/);
  expect(html).toMatch(/<div class="[^"]*print:hidden[^"]*"><div[^>]*>.*Exclusivo para agencias/);
  expect(html).toMatch(/<header class="[^"]*print:hidden/);
  expect(html).toMatch(/<footer class="[^"]*print:hidden/);
  const home = renderToStaticMarkup(<PublicShell variant="home"><p>Portada</p></PublicShell>);
  expect(home).not.toContain("pb-[calc(83px");
});

test("Task 2 P2: the header always ends with «Equipo comercial», on the prototype default contact without a configured WhatsApp", () => {
  const html = renderToStaticMarkup(<PublicShell variant="home"><p>Portada</p></PublicShell>);
  const header = html.slice(html.indexOf("<header"), html.indexOf("</header>"));
  expect(header).toMatch(/<nav[^>]*ml-auto[^>]*>.*Café Megatravel.*<\/nav><a href="https:\/\/api\.whatsapp\.com\/send\?phone=5114800033&amp;text=Hola%20quiero%20cotizar%20un%20producto" target="_blank"[^>]*>.*Equipo comercial/);
});

test("shares home navigation and places the passed content in a single main landmark", () => {
  const html = renderToStaticMarkup(<PublicShell><h1>Viajes</h1></PublicShell>);
  expect(html).toMatch(/<header\b.*href="\/">Megatravel<\/a>.*<nav\b.*href="\/">Catálogo<\/a>.*<\/header>/);
  expect(html).toMatch(/<main\b[^>]*><h1>Viajes<\/h1><\/main>/);
  expect(html).not.toContain("Contacto comercial");
  expect(html).not.toMatch(/font-home|Ir al catálogo|¿Tienes consultas\?/);
  expect(html).toContain("focus-visible:outline-web-focus");
});

test.each(["home", "detail", "default"] as const)("keeps the global notice out of the %s footer", (variant) => {
  const props = { variant, legalNotice: "Aviso global de la agencia" };
  const html = renderToStaticMarkup(<PublicShell {...props}><p>Viajes</p></PublicShell>);
  expect(html).not.toContain("Aviso global de la agencia");
});

test("offers configured channels in the simple footer", () => {
  const html = renderToStaticMarkup(<PublicShell contact={{
    email: "ventas+web@example.com", phone: "+51 (1) 555-0123", whatsapp: "+51 999 888 777",
  }}><p>Detalle</p></PublicShell>);
  expect(html).toMatch(/<footer\b.*Contacto comercial.*mailto:ventas%2Bweb@example.com.*Correo.*tel:\+5115550123.*Teléfono.*https:\/\/wa\.me\/51999888777\?text=.*WhatsApp/);
});

test("omits invalid channels independently", () => {
  const html = renderToStaticMarkup(<PublicShell contact={{
    email: "mal@ejemplo.com?subject=Hola", phone: "555-1234", whatsapp: "https://example.com/123",
  }}><p>Detalle</p></PublicShell>);
  expect(html).toContain('href="tel:5551234"');
  expect(html).not.toMatch(/mailto:|wa\.me|Correo|WhatsApp/);
});

test("renders the home landmarks, official logo and hero benefits in order", () => {
  const html = renderToStaticMarkup(<PublicShell variant="home"><HeroBenefits /><section id="catalogo">Catálogo</section></PublicShell>);
  expect(html).toMatch(/font-home.*href="#catalogo"[^>]*>Ir al catálogo.*Exclusivo para agencias.*<header\b.*Catálogo de bloqueos.*Café Megatravel.*<main\b.*id="home-title".*Programas con Bloqueos de.*Mega Travel.*id="catalogo".*ESTAMOS CERCA DE TU AGENCIA.*<\/main><footer\b/);
  expect(html.match(/<main\b/g)).toHaveLength(1);
  expect(html.match(/<h1\b/g)).toHaveLength(1);
  expect(html).toMatch(/<header\b.*<img\b[^>]*alt="Mega Travel"[^>]*megatravel-logo\.png.*<\/header>/);
  expect(html).toMatch(/href="https:\/\/cafe\.megatravel\.pe\/" target="_blank" rel="noopener noreferrer"[^>]*>Café Megatravel.*<span class="sr-only">, abre otra pestaña<\/span><\/a>/);
  expect(html).toMatch(/Programas con Bloqueos de<br\/><span[^>]*>Mega Travel<\/span>/);
  expect(html.match(/<li[^>]*snap-start/g)).toHaveLength(5);
  expect(html.match(/class="benefit-icon-accent /g)).toHaveLength(4);
  expect(html.match(/stroke-width="1\.5"/g)).toHaveLength(5);
  expect(html).toMatch(/Desliza para ver más.*aria-controls="home-benefits" aria-label="Pausar movimiento de beneficios".*<\/svg>Pausar<\/button>/);
  expect(html).toMatch(/<footer\b.*Mega Travel Perú.*Nuestros destinos.*Contacto comercial.*Miraflores.*Política de privacidad.*href="\/admin\/login"/);
});

test("uses the configured WhatsApp in all four home placements and preserves the other channels", () => {
  const html = renderToStaticMarkup(<PublicShell variant="home" contact={{
    email: "ventas+web@example.com", phone: "+51 (1) 555-0123", whatsapp: "+51 999 888 777",
  }}><p>Portada</p></PublicShell>);
  expect(html.match(/href="https:\/\/wa\.me\/51999888777\?text=/g)).toHaveLength(4);
  expect(html).toMatch(/Equipo comercial.*Contactar al equipo.*<footer\b.*tel:\+5115550123.*mailto:ventas%2Bweb@example.com.*<\/footer>.*¿Tienes consultas\?.*Escríbenos/);
  expect(html.match(/focus-visible:bg-home-orange/g)).toHaveLength(5);
  const floating = html.match(/<a [^>]*class="group fixed [^>]*bg-home-whatsapp[^>]*>.*?<\/a>/g);
  expect(floating).toHaveLength(1);
  expect(floating?.[0]).toMatch(/print:hidden.*stroke-width="1.4".*size-\[26px\]/);
  expect(floating?.[0]).not.toContain("max-[761px]:hidden");
});

test.each([null, "  ", "123", "https://example.com/123"])("keeps the institutional footer when home WhatsApp is unavailable (%s)", whatsapp => {
  const html = renderToStaticMarkup(<PublicShell variant="home" contact={whatsapp === null ? null : { whatsapp }}><p>Portada</p></PublicShell>);
  expect(html).not.toMatch(/wa\.me|Contactar al equipo|¿Tienes consultas\?/);
  expect(html.match(/api\.whatsapp\.com/g)).toHaveLength(1); // only the header «Equipo comercial» fallback
  expect(html).toContain("Nuestro equipo comercial te acompaña en cada venta.");
  expect(html).toMatch(/href="tel:\+5114800033"[^>]*>\+51 \(01\) 480 0033<\/a> · \+51 973 473 808<\/span>/);
  expect(html).toMatch(/href="mailto:reservasweb@megatravel\.pe"[^>]*>reservasweb@megatravel\.pe<\/a>/);
  expect(html).toContain("www.megatravel.pe");
});

test("renders the prototype help block and footer with the white logo, social marks and team access", () => {
  const html = renderToStaticMarkup(<PublicShell variant="home" contact={{ whatsapp: "+51 999 888 777" }}><p>Portada</p></PublicShell>);
  expect(html).toMatch(/ESTAMOS CERCA DE TU AGENCIA.*El siguiente gran viaje, lo planeamos juntos\..*href="https:\/\/wa\.me\/51999888777\?text=[^"]*" target="_blank"[^>]*>Contactar al equipo <svg.*<\/main>/);
  const footer = html.slice(html.indexOf("<footer"));
  expect(footer).toMatch(/<img\b[^>]*alt="Mega Travel"[^>]*class="[^"]*brightness-0 invert/);
  expect(footer).toMatch(/<ul aria-label="Redes sociales de Mega Travel Perú"/);
  expect(footer.match(/aria-label="(Facebook|Instagram|TikTok|YouTube|LinkedIn) de Mega Travel Perú, abre otra pestaña"/g)).toHaveLength(5);
  expect(footer.match(/<nav aria-label="(Enlaces de la empresa|Destinos destacados)"/g)).toHaveLength(2);
  expect(footer.match(/text-home-orange/g)).toHaveLength(4);
  expect(footer).toMatch(/\+51 \(01\) 480 0033<\/a> · <a href="https:\/\/wa\.me\/51999888777[^>]*>\+51 999 888 777/);
  expect(footer).toMatch(/Todos los derechos reservados\.<\/p><ul\b.*Política de privacidad.*href="\/admin\/login"[^>]*>Acceso al equipo<\/a>/);
  expect(footer).not.toContain("Preferencias de analítica");
});
