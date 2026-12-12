import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import { ContactDialogButton, ItineraryDialogButton, ItineraryTimeline, RelatedDetailsButton, SupplementsDialogButton } from "./detail-dialogs";
import { DetailDialog } from "./dialog";
import { byName, findAll, mountHooks, queryByName, type Element } from "./hook-harness";

vi.mock("react", { spy: true });
afterEach(() => vi.resetAllMocks());

const whatsapp = "+51 987 654 321";
const program = { title: "Grecia & islas", code: 10038 };
const itinerary = Array.from({ length: 5 }, (_, index) => ({ day: index + 1, title: `Día ${index + 1}: Atenas`, body: `Visita ${index + 1}` }));
const quoteText = (markup: string) => new URL(/href="(https:\/\/wa\.me\/[^"]+)"/.exec(markup)?.[1].replaceAll("&amp;", "&") ?? "https://x").searchParams.get("text");

/** Mounts a trigger island, opens its dialog with the named button and returns the dialog element and its markup. */
function open<P extends object>(component: (props: P) => React.ReactNode, props: P, trigger: string | RegExp) {
  const harness = mountHooks(component, props);
  const dialog = () => findAll(harness.tree, (element) => element.type === DetailDialog)[0] as Element | undefined;
  expect(dialog()).toBeUndefined();
  harness.act(() => (byName(harness.tree, trigger, "button").props.onClick as () => void)());
  const opened = dialog() as Element;
  vi.resetAllMocks();
  const markup = renderToStaticMarkup(<>{opened.props.children}<footer>{opened.props.footer as React.ReactNode}</footer></>);
  harness.install();
  return { harness, dialog, opened, markup, close: () => harness.act(() => (opened.props.onClose as () => void)()) };
}

test("numbers the itinerary days and can limit the preview to the first three", () => {
  const preview = renderToStaticMarkup(<ItineraryTimeline days={itinerary} limit={3} />);
  expect(preview.match(/<li/g)).toHaveLength(3);
  expect(preview).toMatch(/aria-hidden="true"[^>]*>01<[^]*Día 1: Atenas[^]*Visita 1[^]*03<[^]*Día 3/);
  expect(preview).not.toContain("Día 4");
  expect(renderToStaticMarkup(<ItineraryTimeline days={itinerary} />).match(/<li/g)).toHaveLength(5);
});

test("opens the full itinerary with its notice and a dated quote action", () => {
  const { opened, markup, close, dialog } = open(ItineraryDialogButton, { ...program, days: 8, nights: 7, itinerary, whatsapp }, "Ver itinerario completo");
  expect(opened.props).toMatchObject({ title: "Grecia & islas", eyebrow: "Itinerario completo · 8 días / 7 noches", subtitle: "MTPE-10038", size: "reference" });
  expect(markup.match(/<li/g)).toHaveLength(5);
  expect(markup).toContain("El orden de las visitas puede variar sin alterar los servicios.");
  expect(markup).toContain("Cotizar ahora");
  expect(quoteText(markup)).toBe("Hola, quiero cotizar Grecia & islas (MTPE-10038).");
  expect(markup).not.toContain("PDF");
  close();
  expect(dialog()).toBeUndefined();
});

test("omits the quote action without WhatsApp", () => {
  const { markup } = open(ItineraryDialogButton, { ...program, days: 8, nights: 7, itinerary, whatsapp: null }, "Ver itinerario completo");
  expect(markup).not.toContain("Cotizar");
});

test("opens every supplement with the notes and closes with «Entendido»", () => {
  const supplements = [{ label: "Temporada alta", amount: 120 }, { label: "Single", amount: 450.5 }, { label: "Noche extra", amount: 95 }];
  const { opened, markup, harness, dialog } = open(SupplementsDialogButton,
    { ...program, supplements, notes: ["Sujeto a cambios"] }, "Ver suplementos completos");
  expect(opened.props).toMatchObject({ title: "Grecia & islas", eyebrow: "Suplementos completos", subtitle: "MTPE-10038 · Importes adicionales en USD" });
  expect(markup.match(/<tr/g)).toHaveLength(4);
  expect(markup).toMatch(/Noche extra[^]*USD 95/);
  expect(markup).toMatch(/Ten en cuenta[^]*Sujeto a cambios/);
  expect(markup).toContain("Los importes se reconfirman al momento de reservar.");
  harness.act(() => (byName(opened.props.footer, "Entendido", "button").props.onClick as () => void)());
  expect(dialog()).toBeUndefined();
});

test("summarizes a related program with links to its departures and a quote", () => {
  const item = { code: 20001, title: "Turquía mágica", country: "Turquía", duration: "10 días", route: "Estambul - Capadocia", fromPrice: 1890,
    image: { url: "https://media.example.com/t.jpg", alt: "Capadocia" }, href: "/programas/20001#salidas" };
  const { opened, markup } = open(RelatedDetailsButton, { item, whatsapp }, "Ver detalles de Turquía mágica");
  expect(opened.props).toMatchObject({ title: "Turquía mágica", eyebrow: "MTPE-20001", subtitle: "Turquía · 10 días", size: "compact" });
  expect(markup).toMatch(/Estambul - Capadocia[^]*Desde[^]*USD 1,890[^]*por persona en habitación doble/);
  expect(markup).toMatch(/href="\/programas\/20001#salidas"[^>]*>Ver programa y salidas/);
  expect(quoteText(markup)).toBe("Hola, quiero cotizar Turquía mágica (MTPE-20001).");

  const bare = open(RelatedDetailsButton, { item: { ...item, country: null, route: null, fromPrice: null, image: null }, whatsapp: null }, /Ver detalles/);
  expect(bare.opened.props.subtitle).toBe("10 días");
  expect(bare.markup).not.toMatch(/Desde|Cotizar|<img/);
});

test("offers WhatsApp, phone and email to contact an advisor", () => {
  const contact = { whatsapp, phone: "+51 1 480 0033", email: "ventas@example.com" };
  const { opened, markup } = open(ContactDialogButton, { ...program, contact }, "Contactar asesor");
  expect(opened.props).toMatchObject({ title: "Contactar a un asesor", eyebrow: "MTPE-10038", subtitle: "Grecia & islas", size: "compact" });
  expect(markup).toContain("Cotizar por WhatsApp");
  expect(markup).toMatch(/href="tel:\+5114800033"[^>]*>[^]*Llamar al \+51 1 480 0033/);
  expect(markup).toContain('href="mailto:ventas@example.com?subject=MTPE-10038%20%C2%B7%20Grecia%20%26%20islas"');

  const phoneOnly = open(ContactDialogButton, { ...program, contact: { phone: "014800033" } }, "Contactar asesor");
  expect(phoneOnly.markup).not.toMatch(/WhatsApp|mailto/);
});

test("hides the contact button when the agency has no contact channel", () => {
  const harness = mountHooks(ContactDialogButton, { ...program, contact: { whatsapp: "+", phone: null, email: null } });
  expect(queryByName(harness.tree, "Contactar asesor", "button")).toBeUndefined();
});
