import { redirect } from "next/navigation";
import { renderToReadableStream } from "react-dom/server";
import { beforeEach, expect, test, vi } from "vitest";
import { verifySession } from "../../../../../lib/auth/dal";
import { previewProgram } from "../../../../../lib/content/editor";
import type { ProgramJson } from "../../../../../lib/content/export";
import { getProgramMedia } from "../../../../../lib/media/program-media";
import PreviewPage from "./page";

vi.mock("../../../../../lib/auth/dal", () => ({ verifySession: vi.fn() }));
vi.mock("../../../../../lib/content/editor", () => ({ previewProgram: vi.fn() }));
vi.mock("../../../../../lib/media/program-media", () => ({ getProgramMedia: vi.fn() }));

const id = "056d04a0-38e6-4a64-9a06-89bd4c1a89d0";
const editorHref = `/admin/programas/${id}`;
const cardHref = `${editorHref}/vista-previa`;
const detailHref = `${cardHref}?vista=detalle`;
const program: ProgramJson = {
  code: 10038, title: "Perú esencial", days: 8, nights: 7,
  zone: "Perú", featuredLabel: null, flightLabel: null, airRoute: null, isCruise: false,
  countries: ["Perú"], cities: ["Cusco"], categories: [], airlines: [],
  meganetUrl: null, cafeUrl: null, embedUrl: null, fromPrice: 1499,
  departures: [{ date: "2027-03-12", returnDate: "2027-03-19", priceDouble: 1499,
    pricePrevious: null, quota: 4, lastSeats: false, promotion: null }],
  includes: ["Traslado al hotel"], excludes: [], requirements: [], itinerary: [], hotels: [], rates: [], supplements: [],
  optionalTours: [], conditions: [], notes: { keepInMind: "", conditions: "Reserva con depósito" },
};

const page = (vista?: string) => PreviewPage({ params: Promise.resolve({ id }), searchParams: Promise.resolve({ vista }) });

async function html(vista?: string) {
  const stream = await renderToReadableStream(await page(vista));
  await stream.allReady;
  return new Response(stream).text();
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(verifySession).mockResolvedValue({ userId: "user", role: "marketing" });
  vi.mocked(previewProgram).mockResolvedValue(program);
  vi.mocked(getProgramMedia).mockResolvedValue({ cardImage: null, media: {}, passengerPhotos: [] });
});

test("opens the catalogue card by default and links both actions to the protected detail", async () => {
  const markup = await html();

  expect(previewProgram).toHaveBeenCalledExactlyOnceWith(id);
  expect(markup).toMatch(/aria-current="page"[^>]*>Card del catálogo<\/a>/);
  expect(markup).toMatch(/<a class="[^"]* bg-cms-surface text-cms-ink [^"]*" href="[^"]*">Detalle del programa<\/a>/);
  expect(markup).toContain(">Solo lectura</span>");
  expect(markup).toContain("MTPE-10038");
  expect(markup).toContain("Perú esencial");
  expect(markup).toContain(`href="${editorHref}"`);
  expect(markup).toContain(`href="${detailHref}#salidas"`);
  expect(markup).toContain(`href="${detailHref}#detalle-programa"`);
  expect(markup).toMatch(/aspect-square[^>]*>.*bg-web-brand text-web-on-brand">Sin imagen/);
  expect(markup).not.toContain("<img");
  expect(markup).not.toContain('id="salidas"');
});

test("renders the shared detail and keeps draft sharing and pending downloads disabled", async () => {
  const markup = await html("detalle");

  expect(previewProgram).toHaveBeenCalledExactlyOnceWith(id);
  expect(markup).toMatch(/aria-current="page"[^>]*>Detalle del programa<\/a>/);
  expect(markup).toContain(">Solo lectura</span>");
  expect(markup).toContain('id="detalle-programa" tabindex="-1"');
  expect(markup).toContain('id="salidas"');
  expect(markup).toContain("Disponibilidad: 4");
  expect(markup).toContain("Traslado al hotel");
  expect(markup).toContain("Reserva con depósito");
  expect(markup).toContain("Disponible próximamente");
  expect(markup).toMatch(/<button[^>]*disabled=""[^>]*>Compartir<\/button>/);
  expect(markup).toMatch(/<button[^>]*disabled=""[^>]*>Copiar enlace<\/button>/);
  expect(markup).not.toContain("<img");
});

test("renders stored images in the catalogue card and draft detail", async () => {
  const cardImage = { url: "https://media.example/programas/card.webp", alt: "Cusco en la card" };
  const heroImage = { url: "https://media.example/programas/hero.webp", alt: "Vista principal de Cusco" };
  const galleryImage = { url: "https://media.example/programas/gallery.webp", alt: "Calle de Cusco" };
  vi.mocked(getProgramMedia).mockResolvedValue({ cardImage, media: { heroImage, gallery: [galleryImage] }, passengerPhotos: [] });

  const card = await html();
  expect(card).toMatch(/aspect-square[^>]*bg-web-surface[^>]*><img[^>]*alt="Cusco en la card"/);
  expect(card).toContain(encodeURIComponent(cardImage.url));
  expect(card).not.toContain("Sin imagen");

  const detail = await html("detalle");
  expect(detail).toMatch(/<img[^>]*alt="Vista principal de Cusco"/);
  expect(detail).toMatch(/<img[^>]*alt="Calle de Cusco"/);
  expect(detail).toContain(encodeURIComponent(heroImage.url));
  expect(detail).toContain(encodeURIComponent(galleryImage.url));
  expect(detail.match(/<link rel="preload" as="image"[^>]*>/g)).toEqual([expect.stringContaining(encodeURIComponent(heroImage.url))]);
  expect(getProgramMedia).toHaveBeenCalledTimes(2);
  expect(getProgramMedia).toHaveBeenNthCalledWith(1, id);
  expect(getProgramMedia).toHaveBeenNthCalledWith(2, id);
});

test("keeps the empty departures section and editor link available", async () => {
  vi.mocked(verifySession).mockResolvedValueOnce({ userId: "user", role: "producto" });
  vi.mocked(previewProgram).mockResolvedValueOnce({ ...program, fromPrice: null, departures: [] });

  const markup = await html("detalle");

  expect(markup).toMatch(/<section id="salidas"[^>]*>.*No hay salidas disponibles.*<\/section>/);
  expect(markup).toContain(`href="${editorHref}">Volver al editor`);
  expect(markup).not.toContain("Solo lectura");
});

test("redirects unauthenticated visitors before reading the draft", async () => {
  vi.mocked(verifySession).mockImplementationOnce(async () => redirect("/admin/login"));

  await expect(page()).rejects.toHaveProperty("digest", expect.stringContaining(";/admin/login;"));
  expect(previewProgram).not.toHaveBeenCalled();
  expect(getProgramMedia).not.toHaveBeenCalled();
});

test("shows recovery links on a missing draft or a failed read", async () => {
  vi.mocked(previewProgram).mockResolvedValueOnce(null).mockRejectedValueOnce(new Error("unavailable"));

  expect(await html()).toContain("No encontramos este programa");
  const markup = await html("detalle");
  expect(markup).toContain("No se pudo cargar esta sección");
  expect(markup).toContain(`href="${detailHref}">Reintentar`);
  expect(markup).toContain(`href="${editorHref}">Volver al editor`);
  expect(getProgramMedia).not.toHaveBeenCalled();
});
