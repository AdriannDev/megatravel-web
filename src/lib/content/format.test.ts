import { describe, expect, it } from "vitest";
import { formatDepartureDate, formatMonthYear, formatShortDate, formatUsd, normalizeWhatsApp, safeHttpsUrl, whatsappQuoteUrl } from "./format";

describe("formatUsd", () => {
  it.each([
    [0, "USD 0"],
    [1499, "USD 1,499"],
    [1499.5, "USD 1,499.50"],
    [1234567.89, "USD 1,234,567.89"],
  ])("formats %s as %s", (amount, expected) => {
    expect(formatUsd(amount)).toBe(expected);
  });
});

describe("calendar dates", () => {
  it.each([["2027-01-14", "Jue 14 ene. 2027"], ["2027-01-18", "Lun 18 ene. 2027"]])(
    "formats the weekday and date in Lima's locale for %s", (iso, expected) => {
      expect(formatDepartureDate(iso)).toBe(expected);
    });

  it("preserves the day across the year boundary", () => {
    expect(formatShortDate("2026-12-31")).toBe("31 dic. 2026");
    expect(formatShortDate("2027-01-01")).toBe("1 ene. 2027");
  });

  it("formats the calendar month and year with an initial capital", () => {
    expect(formatMonthYear("2026-12-31")).toBe("Diciembre 2026");
    expect(formatMonthYear("2027-01-01")).toBe("Enero 2027");
  });
});

describe("safeHttpsUrl", () => {
  it("accepts an absolute HTTPS URL with query and fragment", () => {
    const url = "https://example.com/reservas?codigo=10038#salidas";
    expect(safeHttpsUrl(url)).toBe(url);
  });

  it.each([
    null,
    undefined,
    "",
    "not a URL",
    "/reservas",
    "//example.com",
    "http://example.com",
    "javascript:alert(1)",
    "https:example.com",
    "https:///example.com",
    "https://example .com",
    "https://agent@example.com",
    "https://:password@example.com",
  ])("rejects %s", (url) => {
    expect(safeHttpsUrl(url)).toBeNull();
  });
});

describe("whatsappQuoteUrl", () => {
  it("keeps only phone digits and encodes the message as one query value", () => {
    expect(whatsappQuoteUrl("+51 (987) 654-321", "Cotización MTPE-10038 & salidas?"))
      .toBe("https://wa.me/51987654321?text=Cotizaci%C3%B3n%20MTPE-10038%20%26%20salidas%3F");
  });

  it.each([null, undefined, "", "(+)", "123456789", "1000000000000000", "01000000000", "ext10000000000"])("returns null for %s", (phone) => {
    expect(whatsappQuoteUrl(phone, "Hola")).toBeNull();
  });
});

describe("normalizeWhatsApp", () => {
  it.each([
    ["https://api.whatsapp.com/send?phone=10000000000&text=EJEMPLO", "10000000000"],
    ["https://api.whatsapp.com/send/?phone=10000000000&text=EJEMPLO&type=phone_number&app_absent=0", "10000000000"],
    ["https://api.whatsapp.com/send?phone=%2B1000000000", "1000000000"],
    ["https://web.whatsapp.com/send/?phone=+100000000000000", "100000000000000"],
    ["https://api.whatsapp.com/send?phone=0010000000000", "10000000000"],
    ["https://web.whatsapp.com/send?text=Ejemplo&phone=10000000000", "10000000000"],
    ["https://wa.me/10000000000?text=Ejemplo", "10000000000"],
    ["https://wa.me/10000000000/?text=Ejemplo", "10000000000"],
    ["+1 (000) 000-0000", "10000000000"],
    ["00 1.000.000.0000", "10000000000"],
    ["\u200e+1\u00a0000\u202f000\u200b0000\ufeff", "10000000000"],
    ["\u200bhttps://api.whatsapp.com/send?phone=1000%E2%80%8B0000000", "10000000000"],
    ["1000000000", "1000000000"],
    ["100000000000000", "100000000000000"],
    ["  \u200b ", ""],
  ])("normalizes %s to '%s'", (input, digits) => {
    expect(normalizeWhatsApp(input)).toEqual({ digits });
  });

  it.each(["123456789", "00123456789", "https://wa.me/123456789"])("requests a country code for %s", (input) => {
    expect(normalizeWhatsApp(input)).toEqual({ error: "whatsapp_country_code" });
  });

  it("checks the length after stripping the prefix from the query value", () => {
    expect(normalizeWhatsApp("https://api.whatsapp.com/send/?phone=%2B123456789"))
      .toEqual({ error: "whatsapp_country_code" });
    expect(normalizeWhatsApp("https://web.whatsapp.com/send?phone=001000000000000000"))
      .toEqual({ error: "whatsapp_number" });
    expect(normalizeWhatsApp("https://api.whatsapp.com/send?phone=1+0000000000"))
      .toEqual({ error: "whatsapp_number" });
  });

  it.each(["1000000000000000", "01000000000", "+0010000000000", "1 000 000 0000 ext 5", "１００００００００００"])("rejects the number %s", (input) => {
    expect(normalizeWhatsApp(input)).toEqual({ error: "whatsapp_number" });
  });

  it.each([
    "http://api.whatsapp.com/send?phone=10000000000",
    "https://api.whatsapp.com.example.test/send?phone=10000000000",
    "https://foo.wa.me/10000000000",
    "https://example.test@wa.me/10000000000",
    "https://wa.me:8443/10000000000",
    "https://wa.me/10000000000/extra",
    "https://wa.me/10000000000//",
    "https://api.whatsapp.com/extra/../send?phone=10000000000",
    "https://api.whatsapp.com/send//?phone=10000000000",
    "https://api.whatsapp.com/send?text=EJEMPLO",
    "https://api.whatsapp.com/send/?phone=%2B10000000000&phone=0010000000001",
  ])("rejects the link %s", (input) => {
    expect(normalizeWhatsApp(input)).toEqual({ error: "whatsapp_link" });
  });
});
