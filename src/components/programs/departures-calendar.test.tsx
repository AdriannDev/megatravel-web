import { Children, isValidElement, useEffect, useRef, useState, type ComponentProps, type MouseEvent, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import { DeparturesCalendar } from "./departures-calendar";

vi.mock("react", { spy: true });
afterEach(() => vi.resetAllMocks());

type Props = ComponentProps<typeof DeparturesCalendar>;
type Departure = Props["departures"][number];
const january: Departure = {
  date: "2027-01-28", returnDate: "2027-02-10", priceDouble: 1499.5, pricePrevious: 1699,
  priceCondition: "Por persona en habitación doble", priority: null, retirementDate: "2026-12-29", quota: 4, lastSeats: true, promotion: { label: "Venta anticipada", color: "#384fe8", style: "estandar" },
};
const february: Departure = {
  date: "2027-02-11", returnDate: "2027-02-24", priceDouble: 1549, pricePrevious: 1549,
  priceCondition: "Por persona en habitación doble", priority: null, retirementDate: "2027-01-12", quota: null, lastSeats: false, promotion: null,
};
const excluded = { ...january, date: "2026-12-31", quota: 0 };
const props: Props = {
  code: 10038, title: "Lima & Cusco", bookingUrl: "https://example.com/reserva", whatsapp: "+51 987-654-321",
  departures: [february, excluded, january],
};

type ButtonProps = ComponentProps<"button">;
function button(node: ReactNode, name: string): ButtonProps | undefined {
  for (const child of Children.toArray(node)) {
    if (!isValidElement<ButtonProps>(child)) continue;
    if (child.type === "button" && (child.props["aria-label"]?.startsWith(name) || child.props.children === name)) {
      return child.props;
    }
    const match = button(child.props.children, name);
    if (match) return match;
  }
}

test("starts in the earliest visible month and groups priced departures chronologically", () => {
  const markup = renderToStaticMarkup(<DeparturesCalendar {...props} />);
  expect(markup).toMatch(/role="status"[^>]*>Enero 2027/);
  expect(markup.indexOf("Enero 2027")).toBeLessThan(markup.indexOf("Febrero 2027"));
  expect(markup).toMatch(/aria-label="jueves, 28 de enero de 2027, Disponibilidad: 4, Últimas plazas"/);
  expect(markup).toContain("Disponibilidad: 4</p>");
  expect(markup).toContain("Regreso: <time dateTime=\"2027-02-10\">");
  expect(markup).toContain("USD 1,499.50");
  expect(markup.match(/<s>.*?<\/s>/g)).toEqual(["<s>USD 1,699</s>"]);
  expect(markup).toContain("USD 1,549");
  expect(markup).toContain("Venta anticipada");
  expect(markup).not.toContain(excluded.date);

  const noQuota = renderToStaticMarkup(<DeparturesCalendar {...props} departures={[february]} />);
  expect(noQuota).toContain("jueves, 11 de febrero de 2027, Disponible");
  expect(noQuota).not.toContain("Disponibilidad:");
});

test("navigates months, filters all departures on a day, and restores the filter and date focus", () => {
  const sharedDate = { ...january, priceDouble: 1899, pricePrevious: 1799, priceCondition: "Por persona en habitación doble", priority: null, retirementDate: "2027-01-12", quota: null, lastSeats: false };
  const dates = [february, excluded, january, sharedDate];
  let month: string | null = null;
  let date: string | null = null;
  const setMonth = (value: string | null) => { month = value; };
  const setDate = (value: string | null) => { date = value; };
  const focus = vi.fn();
  const querySelector = vi.fn(() => ({ focus }));
  const calendar = { current: { querySelector } };
  const dateToFocus = { current: null };
  const click = {} as MouseEvent<HTMLButtonElement>;
  const mockState = vi.mocked<(initial: string | null) => [string | null, (value: string | null) => void]>(useState);
  const read = () => {
    mockState.mockReturnValueOnce([month, setMonth]).mockReturnValueOnce([date, setDate]);
    vi.mocked(useRef).mockReturnValueOnce(calendar).mockReturnValueOnce(dateToFocus);
    return DeparturesCalendar({ ...props, departures: dates });
  };
  vi.mocked(useEffect).mockImplementation((run) => { run(); });

  button(read(), "Mes siguiente")?.onClick?.(click);
  const secondMonth = read();
  expect(renderToStaticMarkup(secondMonth)).toMatch(/role="status"[^>]*>Febrero 2027/);
  button(secondMonth, "Mes anterior")?.onClick?.(click);
  button(read(), "jueves, 28 de enero")?.onClick?.(click);
  const filtered = read();
  expect(button(filtered, "jueves, 28 de enero")?.["aria-pressed"]).toBe(true);
  const markup = renderToStaticMarkup(filtered);
  expect(markup).toMatch(/role="status"[^>]*>2 salidas/);
  expect(markup.match(/dateTime="2027-01-28"/g)).toHaveLength(2);
  expect(markup.match(/<s>.*?<\/s>/g)).toEqual(["<s>USD 1,699</s>"]);
  expect(markup).not.toContain("Febrero 2027");

  button(filtered, "Mes siguiente")?.onClick?.(click);
  button(read(), "Ver todas las salidas")?.onClick?.(click);
  const restored = read();
  expect(renderToStaticMarkup(restored)).toMatch(/role="status"[^>]*>3 salidas/);
  expect(button(restored, "jueves, 28 de enero")?.["aria-pressed"]).toBe(false);
  expect(querySelector).toHaveBeenCalledWith('button[data-date="2027-01-28"]');
  expect(focus).toHaveBeenCalledOnce();
  expect(button(restored, "Ver todas las salidas")).toBeUndefined();
});

test("uses safe booking and per-departure WhatsApp links", () => {
  const markup = renderToStaticMarkup(<DeparturesCalendar {...props} />);
  expect(markup).toContain('href="https://example.com/reserva" target="_blank" rel="noopener noreferrer"');
  expect(markup).toContain("Se abre en una pestaña nueva");
  const quotes = [...markup.matchAll(/href="(https:\/\/wa\.me\/[^"]+)"/g)].map(([, href]) => new URL(href));
  expect(quotes.map((url) => url.pathname)).toEqual(["/51987654321", "/51987654321"]);
  expect(quotes.map((url) => url.searchParams.get("text"))).toEqual([
    "Hola, quiero cotizar Lima & Cusco (MTPE-10038) con salida el 28 ene. 2027.",
    "Hola, quiero cotizar Lima & Cusco (MTPE-10038) con salida el 11 feb. 2027.",
  ]);
});

test.each([null, "javascript:alert(1)", "data:text/plain,reserva"])("hides actions with missing or unsafe destinations (%s)", (bookingUrl) => {
  const markup = renderToStaticMarkup(<DeparturesCalendar {...props} bookingUrl={bookingUrl} whatsapp="+" />);
  expect(markup).not.toContain('href=');
});

test.each([{ departures: [] }, { departures: [excluded] }])("keeps the anchor and empty state without calendar controls ($departures.length rows)", ({ departures }) => {
  const markup = renderToStaticMarkup(<DeparturesCalendar {...props} departures={departures} />);
  expect(markup).toContain('id="salidas"');
  expect(markup).toContain("No hay salidas disponibles");
  expect(markup).not.toMatch(/<button|href=/);
});
