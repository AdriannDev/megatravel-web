import type { ReactNode } from "react";
import { renderToReadableStream } from "react-dom/server";
import { beforeEach, expect, test, vi } from "vitest";
import { verifySession } from "../../../../lib/auth/dal";
import type { Role } from "../../../../lib/auth/session";
import { listOperationRows } from "../../../../lib/operations/rows";
import { matchesSearch, programSummaries } from "./_programas/catalog";
import { operationRow } from "./_programas/fixtures";
import ProgramPage from "./[codigo]/page";
import ProgramsPage from "./page";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("../../../../lib/auth/dal", () => ({ verifySession: vi.fn() }));
vi.mock("../../../../lib/operations/rows", () => ({ listOperationRows: vi.fn() }));

const turkey = operationRow({ airline: { iata: "TK", name: "Turkish Airlines", logoUrl: "https://media.example.org/tk.png" } });
const turkeyLater = operationRow({ departureId: "dep-2", date: "2027-05-02", alertLevel: "amber", airline: null, status: "vendido", available: 0 });
const turkeyGray = operationRow({ departureId: "dep-3", date: "2027-08-20", alertLevel: "gray" });
const peru = operationRow({
  departureId: "dep-9", programId: "prog-2", mtpe: "MTPE-55", programName: "Circuito Perú", zone: { id: "z-2", name: "Sudamérica" },
  days: 1, nights: 0, alertLevel: null, type: "tarifa_publicada",
});

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(listOperationRows).mockResolvedValue([turkey, turkeyLater, turkeyGray, peru]);
});

async function html(node: ReactNode, role: Role = "producto") {
  vi.mocked(verifySession).mockResolvedValue({ userId: "user", role });
  const stream = await renderToReadableStream(node);
  await stream.allReady;
  return new Response(stream).text();
}

const detail = (codigo: string, role?: Role) => html(<ProgramPage params={Promise.resolve({ codigo })} />, role);
const headers = (markup: string) => [...markup.matchAll(/<th scope="col"[^>]*>(.*?)<\/th>/g)].map(([, text]) => text);

test("programSummaries groups departures by program, sorted by name, with alert counts per action level", () => {
  const [first, second] = programSummaries([turkey, turkeyLater, turkeyGray, peru]);
  expect(first).toMatchObject({ programId: "prog-2", mtpe: "MTPE-55", name: "Circuito Perú", zone: "Sudamérica", departures: 1,
    counts: { black: 0, red: 0, amber: 0, gray: 0 } });
  expect(second).toMatchObject({ programId: "prog-1", name: "Turquía Clásica", departures: 3, counts: { black: 0, red: 1, amber: 1, gray: 1 } });
});

test("the catalog search matches Programa, MTPE or zona, ignoring case and accents", () => {
  const [peruSummary, turkeySummary] = programSummaries([turkey, peru]);
  const search = (text: string) => [peruSummary, turkeySummary].filter((program) =>
    matchesSearch(text, program.name, program.mtpe, program.zone)).map(({ name }) => name);
  expect(search("turquia")).toEqual(["Turquía Clásica"]);
  expect(search("mtpe-55")).toEqual(["Circuito Perú"]);
  expect(search("SUDAMÉRICA")).toEqual(["Circuito Perú"]);
  expect(search("")).toEqual(["Circuito Perú", "Turquía Clásica"]);
});

test("Programas lists the catalog with the prototype columns, links and alert counts", async () => {
  const markup = await html(<ProgramsPage />);
  expect(markup).toContain("<h1");
  expect(markup).toContain("Consulta el catálogo del Panel y sus fechas de viaje.");
  expect(markup).toMatch(/Catálogo de programas/);
  expect(markup).toMatch(/placeholder="Programa, MTPE o zona"/);
  expect(headers(markup)).toEqual(["MTPE", "Programa", "Zona", "Duración", "Salidas", "Alerta negra", "Alerta roja", "Alerta ámbar", "Alerta gris"]);
  expect(markup).toMatch(/href="\/admin\/operaciones\/programas\/MTPE-101"[^>]*>Turquía Clásica<\/a>/);
  expect(markup).toContain("10 días / 9 noches");
  expect(markup).toContain("1 día / 0 noches");
  expect(markup).toMatch(/aria-label="Programas registrados"[^>]*tabindex="0"|tabindex="0"[^>]*aria-label="Programas registrados"/);
});

test("Programas fills only nonzero alert cells with the level's background and ink", async () => {
  vi.mocked(listOperationRows).mockResolvedValue([
    peru, turkey, turkeyLater, turkeyGray, operationRow({ departureId: "dep-4", alertLevel: "black" }),
  ]);
  const markup = await html(<ProgramsPage />);
  const cells = [...markup.matchAll(/<td([^>]*)>(.*?)<\/td>/g)];
  const alerts = cells.filter(([, attrs]) => attrs.includes("data-alert-level"));
  expect(alerts).toHaveLength(4);
  alerts.forEach(([, attrs, count], index) => {
    const level = ["black", "red", "amber", "gray"][index];
    expect(attrs).toContain(`data-alert-level="${level}"`);
    expect(attrs).toContain(`bg-mt-alert-${level}`);
    expect(attrs).toContain(`text-mt-alert-${level}-ink`);
    expect(count).toBe("1");
  });
  const zeros = cells.filter(([, , content]) => content === "0");
  expect(zeros).toHaveLength(4);
  for (const [, attrs] of zeros) {
    expect(attrs).toContain("text-mt-muted");
    expect(attrs).not.toMatch(/data-alert-level|bg-|text-mt-alert-/);
  }
});

test("Programas shows CMS links only to roles that edit the CMS (UX5)", async () => {
  expect(await html(<ProgramsPage />, "producto")).toMatch(/href="\/admin\/programas"[^>]*>.*Nuevo programa en el Panel/);
  const sales = await html(<ProgramsPage />, "ventas");
  expect(sales).not.toContain("en el Panel");
});

test("Programas shows a retry message when the read fails", async () => {
  vi.mocked(listOperationRows).mockRejectedValue(new Error("db"));
  const markup = await html(<ProgramsPage />);
  expect(markup).toMatch(/role="alert"[^>]*>No se pudo cargar/);
  expect(markup).toContain('href="/admin/operaciones/programas"');
});

test("the program detail lists its departures with the prototype columns and CMS links (D4)", async () => {
  const markup = await detail("MTPE-101");
  expect(markup).toMatch(/<h1[^>]*>Turquía Clásica<\/h1>/);
  expect(markup).toContain("MTPE-101 · Europa");
  expect(markup).toMatch(/Salidas del programa.*3 fechas registradas/);
  expect(headers(markup)).toEqual(["Fecha", "Aerolínea", "Tipo", "Disponibles", "Estatus", "Alerta", "Pasajeros"]);
  expect(markup).toMatch(/href="\/admin\/operaciones\/salidas\/dep-1\/datos"[^>]*>10 mar\. 2027<\/a>/);
  expect(markup).toMatch(/href="\/admin\/operaciones\/salidas\/dep-1\/pasajeros"[^>]*>.*Ver lista/);
  expect(markup).toMatch(/Turkish Airlines.*Bloqueo.*>16<.*Abierto.*Roja/);
  expect(markup).toMatch(/<img [^>]*tk\.png[^>]*>.*?Turkish Airlines/);
  expect(markup).toMatch(/<td[^>]*>—<\/td>/);
  expect(markup).toMatch(/Vendido/);
  expect(markup).toMatch(/href="\/admin\/operaciones\/programas"[^>]*>.*Programas/);
  expect(markup).toMatch(/href="\/admin\/programas\/prog-1"[^>]*>.*Editar en el Panel/);
  expect(markup).toMatch(/href="\/admin\/programas\/prog-1\?seccion=departures"[^>]*>.*Nueva salida en el Panel/);
  expect(markup).not.toMatch(/Simular salida|Editar programa/);
});

test("a departure without an alert reads «Sin alerta»", async () => {
  expect(await detail("mtpe-55")).toContain("Sin alerta");
});

test("Marketing sees the program detail without the Pasajeros column nor CMS links (R2, UX5)", async () => {
  const markup = await detail("MTPE-101", "marketing");
  expect(headers(markup)).toEqual(["Fecha", "Aerolínea", "Tipo", "Disponibles", "Estatus", "Alerta"]);
  expect(markup).not.toMatch(/Ver lista|pasajeros|en el Panel/);
});

test("an unknown program reads «Programa sin resultados» with a way back", async () => {
  const markup = await detail("MTPE-999");
  expect(markup).toMatch(/Programa sin resultados\..*href="\/admin\/operaciones\/programas"[^>]*>Volver a programas/);
  expect(await detail("nada")).toContain("Programa sin resultados.");
});
