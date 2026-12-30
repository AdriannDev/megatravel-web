import { notFound, redirect } from "next/navigation";
import { readFileSync } from "node:fs";
import { renderToReadableStream } from "react-dom/server";
import { beforeEach, expect, test, vi } from "vitest";
import { verifySession } from "../../../../../../lib/auth/dal";
import type { Role } from "../../../../../../lib/auth/session";
import { departureDetail, type DepartureDetail } from "../../../../../../lib/operations/detail";
import { operationRow } from "../../../consolidado/_consolidado/test-row";
import DepartureDetailPage from "./page";

vi.mock("next/navigation", () => ({
  redirect: vi.fn(), notFound: vi.fn(), useRouter: () => ({ refresh: vi.fn() }),
}));
vi.mock("../../../../../../lib/auth/dal", () => ({ verifySession: vi.fn() }));
vi.mock("../../../../../../lib/operations/detail", () => ({ departureDetail: vi.fn() }));
vi.mock("../../../../../../lib/content/time", () => ({ todayIn: () => "2026-12-13" }));
vi.mock("./actions", () => ({ saveBookingAction: vi.fn(), cancelBookingAction: vi.fn(), cancelPassengerAction: vi.fn() }));

const ID = "00000000-0000-4000-8000-000000000001";
const at = new Date("2026-12-01T15:00:00Z");
const stamps = { createdAt: at, updatedAt: at, createdBy: "user-1", updatedBy: "user-1" };
type Booking = NonNullable<DepartureDetail["bookings"]>[number];
type Passenger = Booking["passengers"][number];
const booking = (id: string, overrides: Partial<Booking>, passengers: (Partial<Passenger> & {
  passportStatus?: Passenger["documents"][number]["status"];
})[]): Booking => ({
  id, departureId: ID, advisor: "Carla Ruiz", advisorId: null, agency: "Viajes Sol", agencyId: null, agencyCity: "Lima", externalId: "R-77", bookedOn: "2026-11-20",
  status: "activa", kind: "reserva", heldSeats: null, reservationStatus: "Pago confirmado", version: 2,
  cancelReason: null, cancelledAt: null, cancelledBy: null, ...stamps, ...overrides,
  passengers: passengers.map(({ passportStatus = "ok", ...passenger }, index) => ({
    id: `${id}-p${index}`, bookingId: id, name: "Pasajero", title: "MR", birthDate: "1980-05-04",
    documents: [{ type: "pasaporte", number: "PA123", expiresOn: "2030-01-01", status: passportStatus }],
    room: "Doble", assistCard: "emitida", document: null, observations: null, advisor: null, status: "activo", version: 1,
    cancelReason: null, cancelledAt: null, cancelledBy: null, ...stamps, ...passenger,
  })),
});
const detail = (overrides: Partial<DepartureDetail> = {}): DepartureDetail => ({
  row: operationRow({
    departureId: ID, programId: "prog-1", programName: "Europa Clásica", mtpe: "MTPE-0101", route: "LIM-MAD-LIM", date: "2027-02-10",
    initialQuota: 20, guaranteed: 22, sold: 3, held: 3, available: 16, webLabel: "16 disponibles", notesCount: 2, attachmentsCount: 1,
  }),
  movements: [], deadlines: [],
  notes: [{ id: "note-2", departureId: ID, body: "Confirmar habitaciones triples", ...stamps }, { id: "note-1", departureId: ID, body: "Nota antigua", ...stamps }],
  attachments: [{ id: "img-1", departureId: ID, storageKey: "k", name: "rooming.jpg", mime: "image/jpeg", bytes: 1, width: 1, height: 1, url: "https://signed.example/rooming.jpg?X-Amz-Expires=300", ...stamps }],
  attachmentsUnavailable: false,
  bookings: [
    booking("b-1", {}, [{ name: "Ana Pérez" }, { name: "Luis Pérez", title: "CHD", birthDate: "2018-03-01", passportStatus: "vencido", assistCard: "pendiente" }]),
    booking("b-2", { agency: "Mundo Tours", externalId: null }, [{ name: "Rosa Vega", documents: [
      { type: "dni", number: "00001111", expiresOn: null, status: "ok" },
      { type: "pasaporte", number: "DEMO1", expiresOn: null, status: "pendiente" },
    ] }]),
    booking("b-5", { kind: "separacion", heldSeats: 3, externalId: null, bookedOn: null, agency: "Agencia Demo" }, []),
    booking("b-3", { status: "anulada", cancelReason: "Cliente desiste" }, [{ name: "Marco Díaz" }]),
    booking("b-4", { agency: "Andes Travel" }, [{ name: "Sofía Quispe", status: "anulado", cancelReason: "Prueba" }]),
    booking("b-6", { kind: "separacion", heldSeats: 2, status: "anulada", cancelReason: "Devolución", cancelledAt: at }, []),
  ],
  ...overrides,
});
const withoutBookings = () => {
  const rest = detail({ notes: [], attachments: [] });
  delete rest.bookings;
  return rest;
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(redirect).mockImplementation(() => { throw new Error("NEXT_REDIRECT"); });
  vi.mocked(notFound).mockImplementation(() => { throw new Error("NEXT_NOT_FOUND"); });
  vi.mocked(departureDetail).mockResolvedValue(detail());
});

async function render(role: Role, vista?: string[], id = ID) {
  vi.mocked(verifySession).mockResolvedValue({ userId: "user", role });
  const errors: unknown[] = [];
  const page = await DepartureDetailPage({ params: Promise.resolve({ id, vista }) });
  const stream = await renderToReadableStream(page, { onError: (error) => { errors.push(error); } });
  await stream.allReady;
  const html = await new Response(stream).text();
  if (errors.length) throw errors[0];
  return html;
}
const tabs = (html: string) => [...html.matchAll(/<nav aria-label="Ficha de salida".*?<\/nav>/g)].flatMap(([nav]) =>
  [...nav.matchAll(/<a [^>]*>(.*?)<\/a>/g)].map(([, text]) => text.replace(/<!-- -->/g, "")));

test("header and cards come from the OperationRow", async () => {
  const html = (await render("producto")).replace(/<!-- -->/g, "");
  expect(html).toMatch(/<h1[^>]*>Europa Clásica<\/h1>/);
  expect(html).toContain("MTPE-0101 · 10 feb. 2027 · Iberia · LIM-MAD-LIM");
  expect(html).toContain("Abierto");
  expect(html).toContain('href="/admin/programas/prog-1?seccion=departures"');
  expect(html).toContain("Ver salidas en el Panel");
  expect(html).toMatch(/href="\/admin\/operaciones\/consolidado"[^>]*>.*Consolidado<\/a>/);
  expect(html).toMatch(/grid-cols-5.*Cupo inicial.*>20<.*Bloqueo.*Cupo vigente.*>22<.*Incluye movimientos.*Vendido.*>3<.*Reservas activas.*Separados.*>3<.*Disponible.*>16<.*Web · 16 disponibles/);
  expect(departureDetail).toHaveBeenCalledExactlyOnceWith(ID);
});

test.each([
  ["producto", false], ["administrador", true], ["reservas", true], ["ventas", false],
] as const)("R2 %s opens Pasajeros by default with its tabs; booking controls only with bookings.write", async (role, writes) => {
  const html = (await render(role)).replace(/<!-- -->/g, "");
  expect(tabs(html)).toEqual(["Pasajeros", "Anulados o Devueltos (3)", "Notas e imágenes (3)", "Movimientos", "Datos de la salida"]);
  expect(html.includes('href="/admin/programas/')).toBe(role !== "reservas" && role !== "ventas");
  expect(html).toMatch(/<a [^>]*aria-current="page"[^>]*href="[^"]*\/pasajeros"|<a [^>]*href="[^"]*\/pasajeros"[^>]*aria-current="page"/);
  expect(html).toContain("Registro de pasajeros");
  expect(html).toContain("3 reservas · 3 PAX vendidos");
  expect(html.includes('aria-label="Editar reserva de Andes Travel"')).toBe(writes);
  expect(html.includes("Registrar reserva")).toBe(writes);
  expect(html).toContain("Agencia Demo");
  for (const label of ["Editar", "Completar con pasajeros", "Devolver"]) expect(html.includes(`>${label}</button>`)).toBe(writes);
  expect(html.includes('aria-label="Editar reserva de Ana Pérez"')).toBe(writes);
  expect(html.includes('aria-label="Editar reserva de Rosa Vega"')).toBe(writes);
  expect(html).not.toContain('aria-label="Editar reserva de Luis Pérez"');
  expect(html).not.toContain('aria-label="Editar reserva de Marco Díaz"');
});

test("Pasajeros shows compact documents, one row per passenger and the side column", async () => {
  const html = (await render("reservas")).replace(/<!-- -->/g, "");
  const headers = [...html.matchAll(/<th scope="col"[^>]*>(.*?)<\/th>/g)].map(([, text]) => text);
  expect(headers).toEqual([
    "N.º", "Asesor", "N.º ID", "Pasajero", "Título", "Fecha de nacimiento", "Edad", "Documentos",
    "Acomodación", "Agencia", "Ciudad de la agencia", "Estado de reserva", "AssistCard",
  ]);
  expect(html).toMatch(/role="region"[^>]*aria-label="Lista de pasajeros"[^>]*tabindex="0"|aria-label="Lista de pasajeros"[^>]*tabindex="0"/i);
  expect(html).toMatch(/>1<.*Carla Ruiz.*R-77.*Ana Pérez.*MR.*4 may\. 1980.*>46<.*PA123.*1 ene\. 2030.*OK.*Doble.*Viajes Sol.*Lima.*Pago confirmado.*Emitido/);
  expect(html).toMatch(/Luis Pérez.*CHD.*>8<.*Vencido.*Pendiente/);
  expect(html).toMatch(/Rosa Vega.*DNI.*00001111.*OK.*Pasaporte.*DEMO1.*Pendiente.*Mundo Tours/);
  expect(html).not.toMatch(/Marco Díaz|Cliente desiste|Sofía Quispe|Devolución/);
  expect(html).toContain("Sin pasajeros activos");
  expect(html).toContain("Confirmar habitaciones triples");
  expect(html).not.toContain("Nota antigua");
  expect(html).toContain("rooming.jpg");
  expect(html).toContain("https://signed.example/rooming.jpg?X-Amz-Expires=300");
  expect(html).toContain(`href="/admin/operaciones/salidas/${ID}/notas"`);
  expect(html).toContain("Gestionar notas e imágenes");
  expect(html).not.toMatch(/eliminar/i);
});

test("R14 numbers only active passengers across gaps and empty bookings", async () => {
  vi.mocked(departureDetail).mockResolvedValue(detail({ bookings: [
    booking("a", {}, [{ name: "Uno" }, { name: "Baja", status: "anulado" }]),
    booking("b", {}, [{ status: "anulado" }]),
    booking("c", { status: "anulada" }, [{ name: "Fuera" }]),
    booking("d", {}, [{ name: "Dos" }]),
  ] }));
  const html = await render("reservas");
  expect(html).not.toMatch(/Baja|Fuera/);
  expect([...html.matchAll(/<tr[^>]*><td[^>]*>(\d+)<\/td>/g)].map((match) => match[1])).toEqual(["1", "2"]);
  expect(html).toMatch(/Uno.*Sin pasajeros activos.*Dos/);
});

test("R13 returns and cancellations are read-only even for writers", async () => {
  const html = (await render("reservas", ["anulados"])).replace(/<!-- -->/g, "");
  expect(html).toContain(`href="/admin/operaciones/salidas/${ID}/anulados"`);
  expect(html).toContain('aria-label="Lista de anulaciones y devoluciones"');
  expect(html).toMatch(/Separación devuelta.*Viajes Sol.*Carla Ruiz.*2 sillas.*Devolución.*1 dic\. 2026/);
  expect(html).toMatch(/Reserva anulada.*Marco Díaz.*Cliente desiste/);
  expect(html.match(/Marco Díaz/g)).toHaveLength(1);
  expect(html).toMatch(/Pasajero anulado.*Andes Travel.*Sofía Quispe.*Prueba/);
  expect(html).not.toMatch(/<button|<form|Ana Pérez|Agencia Demo/);
});

test("R13 shows an empty state and zero total", async () => {
  vi.mocked(departureDetail).mockResolvedValue(detail({ bookings: [] }));
  const html = await render("ventas", ["anulados"]);
  expect(tabs(html)).toContain("Anulados o Devueltos (0)");
  expect(html).toContain("No hay anulaciones ni devoluciones en esta salida.");
});

test("R13 wraps long agencies and reasons inside fixed table columns", async () => {
  const agency = "A".repeat(100);
  const cancelReason = "M".repeat(500);
  vi.mocked(departureDetail).mockResolvedValue(detail({ bookings: [
    booking("a", { status: "anulada", agency, cancelReason }, [{ name: "Demo" }]),
  ] }));
  const html = await render("producto", ["anulados"]);
  expect(html).toContain("table-fixed");
  expect(html).toContain("wrap-anywhere");
  expect(html).toContain(agency);
  expect(html).toContain(cancelReason);
});

test("Pasajeros without bookings nor materials shows the prototype empty states", async () => {
  vi.mocked(departureDetail).mockResolvedValue(detail({ bookings: [], notes: [], attachments: [] }));
  const html = await render("reservas");
  expect(html).toContain("Todavía no hay reservas en esta salida.");
  expect(html).toContain("Todavía no hay materiales adjuntos.");
});

test("signed images that could not be read are announced instead of hidden", async () => {
  vi.mocked(departureDetail).mockResolvedValue(detail({ attachments: [], attachmentsUnavailable: true }));
  expect(await render("reservas")).toContain("Las imágenes no están disponibles en este momento.");
});

test("Review Focus 1: Marketing only gets Movimientos and Datos, opens Datos by default and never receives passenger data", async () => {
  vi.mocked(departureDetail).mockResolvedValue(withoutBookings());
  const html = (await render("marketing")).replace(/<!-- -->/g, "");
  expect(tabs(html)).toEqual(["Movimientos", "Datos de la salida"]);
  expect(html).toMatch(/aria-current="page"[^>]*>Datos de la salida|href="[^"]*\/datos"[^>]*aria-current="page"/);
  expect(html).not.toMatch(/Registro de pasajeros|Registrar reserva|Notas e imágenes|pasaporte/i);
});

test.each([["pasajeros"], ["anulados"], ["notas"]])("Review Focus 1: Marketing opening /%s by URL is redirected to /datos before any read", async (view) => {
  await expect(render("marketing", [view])).rejects.toThrow("NEXT_REDIRECT");
  expect(redirect).toHaveBeenCalledExactlyOnceWith(`/admin/operaciones/salidas/${ID}/datos`);
  expect(departureDetail).not.toHaveBeenCalled();
});

test.each([["notas", "Notas de la salida"], ["movimientos", "Movimientos de cupo"], ["datos", "Datos de la salida"], ["plazos", "Plazos de devolución"]])(
  "the %s view renders inside the frame", async (view, title) => {
    const html = (await render("producto", [view])).replace(/<!-- -->/g, "");
    expect(html).toContain(`>${title}</h2>`);
    expect(html).not.toContain("Registro de pasajeros");
    if (view === "plazos") expect(html).not.toContain('aria-current="page"');
  });

test.each([[["otra"]], [["datos", "extra"]]])("an unknown view %j is a 404", async (vista) => {
  await expect(render("producto", vista)).rejects.toThrow("NEXT_NOT_FOUND");
  expect(departureDetail).not.toHaveBeenCalled();
});

test("an unknown departure is a 404", async () => {
  vi.mocked(departureDetail).mockResolvedValue(null);
  await expect(render("producto")).rejects.toThrow("NEXT_NOT_FOUND");
});

test("D8 a past departure still opens by URL", async () => {
  vi.mocked(departureDetail).mockResolvedValue(detail({ row: operationRow({ departureId: ID, date: "2026-01-15", programName: "Salida pasada" }) }));
  const html = (await render("producto", ["datos"])).replace(/<!-- -->/g, "");
  expect(html).toMatch(/<h1[^>]*>Salida pasada<\/h1>/);
  expect(html).toContain("15 ene. 2026");
});

test("a failed read shows «Reintentar»", async () => {
  vi.mocked(departureDetail).mockRejectedValue(new Error("db"));
  const html = await render("producto");
  expect(html).toContain("No se pudo cargar la salida.");
  expect(html).toContain(`href="/admin/operaciones/salidas/${ID}"`);
});

test("Review Focus 5: the page reads (and signs) per request and is never cached", async () => {
  await render("reservas");
  await render("reservas");
  expect(departureDetail).toHaveBeenCalledTimes(2);
  const source = readFileSync(new URL("./page.tsx", import.meta.url), "utf8");
  expect(source).not.toMatch(/["']use cache|unstable_cache|revalidate\s*=|force-static|generateStaticParams/);
  expect(source).toMatch(/export const instant = false/);
});
