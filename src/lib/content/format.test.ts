import { describe, expect, it } from "vitest";
import { formatDepartureDate, formatMonthYear, formatShortDate, formatUsd, safeHttpsUrl, whatsappQuoteUrl } from "./format";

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

  it.each([null, undefined, "", "(+)"])("returns null for %s", (phone) => {
    expect(whatsappQuoteUrl(phone, "Hola")).toBeNull();
  });
});
