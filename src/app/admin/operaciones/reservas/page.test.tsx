import { renderToReadableStream } from "react-dom/server";
import { beforeEach, expect, test, vi } from "vitest";
import { verifySession } from "../../../../lib/auth/dal";
import type { Role } from "../../../../lib/auth/session";
import { listOperationRows } from "../../../../lib/operations/rows";
import { redirect } from "next/navigation";
import { operationRow } from "../programas/_programas/fixtures";
import { bookingRows } from "./_reservas/rows";
import BookingsPage from "./page";

vi.mock("next/navigation", () => ({
  redirect: vi.fn(() => { throw new Error("NEXT_REDIRECT"); }),
  useRouter: () => ({ refresh: vi.fn() }),
}));
vi.mock("../../../../lib/auth/dal", () => ({ verifySession: vi.fn() }));
vi.mock("../../../../lib/operations/rows", () => ({ listOperationRows: vi.fn() }));

const sold = operationRow({
  departureId: "dep-1", date: "2027-04-01", sold: 14, notesCount: 2, attachmentsCount: 1,
  airline: { iata: "TK", name: "Turkish Airlines", logoUrl: "https://media.example.org/tk.png", logoBg: "#112233" },
});
const earlier = operationRow({ departureId: "dep-2", programName: "Circuito Perú", mtpe: "MTPE-55", date: "2027-02-01", sold: 3, airline: null });
const empty = operationRow({ departureId: "dep-3", sold: 0 });

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(redirect).mockImplementation(() => { throw new Error("NEXT_REDIRECT"); });
  vi.mocked(listOperationRows).mockResolvedValue([sold, earlier, empty]);
});

async function render(role: Role) {
  vi.mocked(verifySession).mockResolvedValue({ userId: "user", role });
  const stream = await renderToReadableStream(<BookingsPage />, { onError: () => {} });
  await stream.allReady;
  return new Response(stream).text();
}

test("bookingRows keeps departures with sold seats, by date, without passenger data", () => {
  const rows = bookingRows([sold, earlier, empty]);
  expect(rows.map(({ departureId }) => departureId)).toEqual(["dep-2", "dep-1"]);
  expect(Object.keys(rows[0]).sort()).toEqual(["airline", "attachmentsCount", "date", "departureId", "mtpe", "notesCount", "programName", "sold"]);
  expect(rows[0].airline).toBeNull();
  expect(rows[1].airline).toEqual({ name: "Turkish Airlines", logoUrl: "https://media.example.org/tk.png", logoBg: "#112233" });
});

test("Buscar salida shows the catalog logo beside the name and a dash for an unassigned airline", async () => {
  const markup = await render("reservas");
  expect(markup).toMatch(/<img [^>]*tk\.png[^>]*>.*?Turkish Airlines/);
  expect(markup).toContain("background-color:#112233");
  expect(markup).toMatch(/<td[^>]*>—<\/td>/);
});

test.each(["producto", "reservas", "ventas", "administrador"] as const)("%s sees «Buscar salida» with the prototype columns", async (role) => {
  const markup = await render(role);
  expect(markup).toMatch(/<h1[^>]*>Reservas<\/h1>/);
  expect(markup).toContain("Consulta las salidas con reservas ingresadas y abre su lista de pasajeros.");
  expect(markup).toContain("Buscar salida");
  expect(markup).toMatch(/placeholder="Programa, MTPE o aerolínea"/);
  const headers = [...markup.matchAll(/<th scope="col"[^>]*>(.*?)<\/th>/g)].map(([, text]) => text);
  expect(headers).toEqual(["Programa", "Salida", "Aerolínea", "PAX vendidos", "Notas", "Imágenes", "Pasajeros"]);
  expect(markup).toMatch(/Circuito Perú.*MTPE-55.*1 feb\. 2027.*Turquía Clásica.*MTPE-101.*1 abr\. 2027.*Turkish Airlines.*>14<.*>2<.*>1<.*Ver lista/);
  expect(markup).toMatch(/href="\/admin\/operaciones\/salidas\/dep-1\/pasajeros"/);
  expect(markup).not.toContain("dep-3");
});

test("Marketing is redirected before any read: no route, no bookings data (R2, Review Focus 1)", async () => {
  await expect(render("marketing")).resolves.not.toContain("Buscar salida");
  expect(redirect).toHaveBeenCalledWith("/admin/operaciones");
  expect(listOperationRows).not.toHaveBeenCalled();
});

test("Reservas shows the empty message when no departure has bookings", async () => {
  vi.mocked(listOperationRows).mockResolvedValue([empty]);
  expect(await render("reservas")).toContain("Sin salidas con reservas ingresadas para esta búsqueda.");
});
