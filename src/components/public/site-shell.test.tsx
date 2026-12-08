import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { HeroBenefits } from "./hero-benefits";
import { PublicShell } from "./site-shell";

test("shares home navigation and places the passed content in a single main landmark", () => {
  const html = renderToStaticMarkup(<PublicShell><h1>Viajes</h1></PublicShell>);
  expect(html).toMatch(/<header\b.*href="\/">Megatravel<\/a>.*<nav\b.*href="\/">Catálogo<\/a>.*<\/header>/);
  expect(html).toMatch(/<main\b[^>]*><h1>Viajes<\/h1><\/main><footer\b/);
  expect(html).not.toContain("Contacto comercial");
  expect(html).not.toMatch(/font-home|Ir al catálogo|¿Tienes consultas\?/);
  expect(html).toContain("focus-visible:outline-web-focus");
});

test("offers configured channels and displays the notice as plain text", () => {
  const html = renderToStaticMarkup(<PublicShell contact={{
    email: "ventas+web@example.com", phone: "+51 (1) 555-0123", whatsapp: "+51 999 888 777",
  }} legalNotice="<Aviso> & condiciones"><p>Detalle</p></PublicShell>);
  expect(html).toMatch(/<footer\b.*Contacto comercial.*mailto:ventas%2Bweb@example.com.*Correo.*tel:\+5115550123.*Teléfono.*https:\/\/wa\.me\/51999888777\?text=.*WhatsApp/);
  expect(html).toContain("&lt;Aviso&gt; &amp; condiciones");
});

test("omits invalid channels independently", () => {
  const html = renderToStaticMarkup(<PublicShell contact={{
    email: "mal@ejemplo.com?subject=Hola", phone: "555-1234", whatsapp: "https://example.com/123",
  }}><p>Detalle</p></PublicShell>);
  expect(html).toContain('href="tel:5551234"');
  expect(html).not.toMatch(/mailto:|wa\.me|Correo|WhatsApp/);
});

test("renders the home landmarks, inline brand and editorial benefits in order", () => {
  const html = renderToStaticMarkup(<PublicShell variant="home"><HeroBenefits /><section id="catalogo">Catálogo</section></PublicShell>);
  expect(html).toMatch(/font-home.*href="#catalogo"[^>]*>Ir al catálogo.*Exclusivo para agencias.*<header\b.*Catálogo de bloqueos.*Café Megatravel.*<main\b.*id="home-title".*Programas con Bloqueos de.*Mega Travel.*id="catalogo".*ESTAMOS CERCA DE TU AGENCIA.*<\/main><footer\b/);
  expect(html.match(/<main\b/g)).toHaveLength(1);
  expect(html.match(/<h1\b/g)).toHaveLength(1);
  expect(html.match(/<svg role="img" aria-label="Mega Travel"/g)).toHaveLength(2);
  expect(html).not.toMatch(/<(?:img|image|use)\b/);
  expect(html.match(/<li[^>]*snap-start/g)).toHaveLength(5);
  expect(html).toMatch(/Desliza para ver más.*aria-controls="home-benefits".*>Pausar<\/button>/);
  expect(html).toMatch(/<footer\b.*Mega Travel Perú.*Nuestros destinos.*Contacto comercial.*Miraflores.*Política de privacidad.*href="\/admin"/);
});

test("uses the configured WhatsApp in all four home placements and preserves the other channels", () => {
  const html = renderToStaticMarkup(<PublicShell variant="home" contact={{
    email: "ventas+web@example.com", phone: "+51 (1) 555-0123", whatsapp: "+51 999 888 777",
  }} legalNotice="Condiciones particulares"><p>Portada</p></PublicShell>);
  expect(html.match(/href="https:\/\/wa\.me\/51999888777\?text=/g)).toHaveLength(4);
  expect(html).toMatch(/Equipo comercial.*Contactar al equipo.*<footer\b.*mailto:ventas%2Bweb@example.com.*tel:\+5115550123.*Condiciones particulares.*<\/footer>.*¿Tienes consultas\?.*Escríbenos/);
  expect(html.match(/focus-visible:bg-home-orange/g)).toHaveLength(5);
});

test.each([null, "  ", "123", "https://example.com/123"])("keeps the institutional footer when home WhatsApp is unavailable (%s)", whatsapp => {
  const html = renderToStaticMarkup(<PublicShell variant="home" contact={whatsapp === null ? null : { whatsapp }}><p>Portada</p></PublicShell>);
  expect(html).not.toMatch(/wa\.me|Equipo comercial|Contactar al equipo|¿Tienes consultas\?|mailto:|tel:/);
  expect(html).toContain("Nuestro equipo comercial te acompaña en cada venta.");
  expect(html).toContain("www.megatravel.pe");
});
