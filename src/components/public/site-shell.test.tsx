import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { PublicShell } from "./site-shell";

test("shares home navigation and places the passed content in a single main landmark", () => {
  const html = renderToStaticMarkup(<PublicShell><h1>Viajes</h1></PublicShell>);
  expect(html).toMatch(/<header\b.*href="\/">Megatravel<\/a>.*<nav\b.*href="\/">Catálogo<\/a>.*<\/header>/);
  expect(html).toMatch(/<main\b[^>]*><h1>Viajes<\/h1><\/main><footer\b/);
  expect(html).not.toContain("Contacto comercial");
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
