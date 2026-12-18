import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { MobileBooking } from "./mobile-booking";

const props = { title: "Grecia & islas", code: 10038, fromPrice: 1499.5, bookingUrl: "https://reservas.example.com/10038", whatsapp: "+51 987 654 321" };

test("shows the price, «Cotizar» on WhatsApp and «Reservar» in a fixed bar only up to 760 px", () => {
  const markup = renderToStaticMarkup(<MobileBooking {...props} />);
  expect(markup).toMatch(/<aside aria-label="Tarifa y reserva" class="[^"]*fixed[^"]*min-\[761px\]:hidden[^"]*print:hidden/);
  expect(markup).toContain("env(safe-area-inset-bottom)");
  expect(markup).toMatch(/Desde[^]*USD 1,499\.50/);
  const quote = new URL(/href="(https:\/\/wa\.me\/[^"]+)"/.exec(markup)?.[1].replaceAll("&amp;", "&") ?? "");
  expect(quote.pathname).toBe("/51987654321");
  expect(quote.searchParams.get("text")).toBe("Hola, quiero cotizar Grecia & islas (MTPE-10038).");
  expect(markup).toMatch(/href="https:\/\/reservas\.example\.com\/10038"[^>]*>Reservar</);
});

test("renders only the bar: the detail shell pads the page bottom so the bar never covers the content or the footer", () => {
  const markup = renderToStaticMarkup(<MobileBooking {...props} />);
  expect(markup).toMatch(/^<aside /);
  expect(markup).not.toContain('aria-hidden="true" class="h-[calc(83px');
});

test("hides «Cotizar» without WhatsApp, links «Reservar» to the departures without a booking URL and reads «Consultar» without price", () => {
  const markup = renderToStaticMarkup(<MobileBooking {...props} whatsapp={null} bookingUrl="javascript:alert(1)" fromPrice={null} />);
  expect(markup).not.toContain("Cotizar");
  expect(markup).toMatch(/href="#salidas"[^>]*>Reservar</);
  expect(markup).toMatch(/Tarifa[^]*Consultar/);
  expect(markup).not.toContain("Desde");
});
