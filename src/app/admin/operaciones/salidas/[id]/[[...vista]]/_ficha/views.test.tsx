import type { ReactNode } from "react";
import { renderToReadableStream } from "react-dom/server";
import { beforeEach, expect, test, vi } from "vitest";
import type { DepartureDetail } from "../../../../../../../lib/operations/detail";
import { operationRow } from "../../../../consolidado/_consolidado/test-row";
import { DataView } from "./views/data";
import { DeadlinesView } from "./views/deadlines";
import { MovementsView } from "./views/movements";
import { NotesView } from "./views/notes";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("../../../../../../../lib/content/time", () => ({ todayIn: () => "2026-12-13" }));
vi.mock("../actions", () => ({}));
vi.mock("../../../../consolidado/actions", () => ({}));

const ID = "00000000-0000-4000-8000-000000000001";
const at = new Date("2026-12-01T15:00:00Z");
const stamps = { createdAt: at, updatedAt: at, createdBy: "user-1", updatedBy: "user-1" };
const ROLES = ["producto", "administrador", "reservas", "ventas", "marketing"] as const;
const detail = (overrides: Partial<DepartureDetail> = {}): DepartureDetail => ({
  row: operationRow({
    departureId: ID, programName: "Europa Clásica", mtpe: "MTPE-0101", date: "2027-02-10", type: "bloqueo", initialQuota: 20,
    internalPrice: 2490, webLabel: "15 disponibles", stateReason: "Reducción por baja venta", opState: "reduccion", status: "reduccion",
    airDeadline: "2027-01-01", ptDeadline: "2027-01-31", pt: "PT Madrid", ptQty: "4", threshold: 3,
  }),
  movements: [
    { date: "2026-11-02T15:00:00.000Z", kind: "ampliacion", delta: 2, reason: "Ampliación aprobada", origin: "operaciones", author: "user-1" },
    { date: "2026-11-20T15:00:00.000Z", kind: "devuelto", delta: -3, reason: "Devolución confirmada", origin: "cms", author: "user-2" },
    { date: "2026-11-25T15:00:00.000Z", kind: "no_devuelto", delta: 0, reason: "La aerolínea no aceptó", origin: "operaciones", author: null },
  ],
  deadlines: [
    { id: null, label: "T/L aéreo", dueOn: "2027-01-01", level: "amber", resolution: null, closedAt: null, version: null },
    { id: null, label: "T/L PT", dueOn: "2027-01-31", level: null, resolution: null, closedAt: null, version: null },
    { id: "dl-1", label: "Devolución hoteles", dueOn: "2026-12-10", level: "done", resolution: "Se devolvió al hotel", closedAt: "2026-12-09T15:00:00.000Z", version: 4 },
  ],
  notes: [{ id: "note-2", departureId: ID, body: "Confirmar habitaciones triples", ...stamps }, { id: "note-1", departureId: ID, body: "Nota antigua", ...stamps }],
  attachments: [{ id: "img-1", departureId: ID, storageKey: "k", name: "rooming.jpg", mime: "image/jpeg", bytes: 1, width: 1, height: 1, url: "https://signed.example/rooming.jpg?X-Amz-Expires=300", ...stamps }],
  attachmentsUnavailable: false,
  bookings: [],
  ...overrides,
} as DepartureDetail);

async function html(node: ReactNode) {
  const errors: unknown[] = [];
  const stream = await renderToReadableStream(node, { onError: (error) => { errors.push(error); } });
  await stream.allReady;
  const markup = await new Response(stream).text();
  if (errors.length) throw errors[0];
  return markup.replace(/<!-- -->/g, "");
}
const strip = (markup: string) => markup.replace(/<[^>]+>/g, "|").replace(/\|+/g, "|");

beforeEach(() => {
  vi.clearAllMocks();
});

test.each(ROLES.filter((role) => role !== "marketing"))("Notas e imágenes for %s: notes and signed thumbnails; write controls only with bookings.write", async (role) => {
  const markup = await html(<NotesView detail={detail()} role={role} />);
  const writes = role === "reservas" || role === "administrador";
  expect(markup).toContain(">Notas de la salida</h2>");
  expect(markup).toContain("2 registradas");
  expect(markup).toContain(">Imágenes adjuntas</h2>");
  expect(markup).toContain("1 en esta salida");
  expect(strip(markup)).toMatch(/Confirmar habitaciones triples.*Nota antigua/);
  expect(markup).toContain("https://signed.example/rooming.jpg?X-Amz-Expires=300");
  expect(markup).toContain("rooming.jpg");
  expect(markup.includes("Nueva nota")).toBe(writes);
  expect(markup.includes("Guardar nota")).toBe(writes);
  expect(markup.includes("Subir imágenes")).toBe(writes);
  expect(markup.includes('accept="image/jpeg,image/png,image/webp"')).toBe(writes);
  expect(markup).not.toMatch(/disabled=""/);
});

test("attachmentsUnavailable shows a clear notice instead of the gallery and of the upload zone", async () => {
  const markup = await html(<NotesView detail={detail({ attachments: [], attachmentsUnavailable: true })} role="reservas" />);
  expect(markup).toMatch(/role="status"[^>]*>Las imágenes no están disponibles en este momento\. No se pueden ver ni subir imágenes hasta que el servicio responda\./);
  expect(markup).not.toContain("Subir imágenes");
  expect(markup).not.toContain("Todavía no hay imágenes.");
  expect(markup).toContain("Guardar nota");
});

test("Notas e imágenes empty states", async () => {
  const markup = await html(<NotesView detail={detail({ notes: [], attachments: [] })} role="producto" />);
  expect(markup).toContain("Todavía no hay notas.");
  expect(markup).toContain("Todavía no hay imágenes.");
});

test.each(ROLES)("Movimientos for %s: the history newest first; «Registrar movimiento» only with operations.movements", async (role) => {
  const markup = await html(<MovementsView detail={detail()} role={role} />);
  expect(markup).toContain(">Movimientos de cupo</h2>");
  expect(markup).toContain("Ampliaciones y resultados de devoluciones aéreas");
  expect(markup).toMatch(/role="region"[^>]*aria-label="Historial de cupos"[^>]*tabindex="0"/i);
  const headers = [...markup.matchAll(/<th scope="col"[^>]*>(.*?)<\/th>/g)].map(([, text]) => text);
  expect(headers).toEqual(["Fecha", "Movimiento", "Sillas", "Motivo"]);
  expect(strip(markup)).toMatch(/No devuelto\|Operaciones\|0\|La aerolínea no aceptó.*Devuelto\|Desde el Panel\|-3\|Devolución confirmada.*Ampliación\|Operaciones\|\+2\|Ampliación aprobada/);
  expect(markup.includes("Registrar movimiento")).toBe(role === "producto" || role === "reservas" || role === "administrador");
});

test("Movimientos empty state", async () => {
  expect(await html(<MovementsView detail={detail({ movements: [] })} role="producto" />)).toContain("Todavía no hay movimientos de cupo.");
});

test.each(ROLES)("Datos de la salida for %s: the 19 prototype fields; «Editar datos» only with operations.write", async (role) => {
  const markup = await html(<DataView detail={detail()} role={role} />);
  const terms = [...markup.matchAll(/<dt[^>]*>(.*?)<\/dt>/g)].map(([, text]) => text);
  expect(terms).toEqual([
    "MTPE", "Programa", "Zona", "Aerolínea", "Fecha de salida", "Tipo", "Duración", "Regla de tarifa (USD)", "Estado web", "Cupo inicial",
    "Estatus", "Motivo de estatus", "T/L aéreo", "Días de anticipación para T/L aéreo", "PT", "Cantidad PT", "T/L PT",
    "Días de anticipación para T/L PT", "Umbral de últimos cupos",
  ]);
  const values = [...markup.matchAll(/<dd[^>]*>(.*?)<\/dd>/g)].map(([, text]) => strip(text).replace(/\|/g, ""));
  expect(values).toEqual([
    "MTPE-0101", "Europa Clásica", "Europa", "Iberia", "10 feb. 2027", "Bloqueo", "15 días / 13 noches", expect.stringMatching(/2[,.]?490/), "15 disponibles", "20",
    "Reducción", "Reducción por baja venta", "1 ene. 2027", "40", "PT Madrid", "4", "31 ene. 2027", "10", "3",
  ]);
  expect(markup).toContain("Producto completa los datos operativos desde el Consolidado.");
  expect(markup.includes("Editar datos")).toBe(role === "producto" || role === "administrador");
});

test.each(["AB12-X", "0045", "4"])("Datos de la salida displays the original Cantidad PT value %s", async (ptQty) => {
  const row = operationRow({ departureId: ID, pt: "PT Madrid", ptQty });
  const markup = await html(<DataView detail={detail({ row })} role="ventas" />);
  expect(strip(markup)).toContain(`|PT|PT Madrid|Cantidad PT|${ptQty}|`);
});

test("Datos de la salida shows a dash for missing values", async () => {
  const row = operationRow({ departureId: ID, internalPrice: null, stateReason: null, airDeadline: null, ptDeadline: null, pt: null, ptQty: null });
  const values = [...(await html(<DataView detail={detail({ row })} role="ventas" />)).matchAll(/<dd[^>]*>(.*?)<\/dd>/g)].map(([, text]) => strip(text).replace(/\|/g, ""));
  expect(values.filter((value) => value === "—")).toHaveLength(8);
});

test.each(ROLES)("Plazos for %s: concept, due date, level and management; «Registrar acción» only with bookings.write", async (role) => {
  const markup = await html(<DeadlinesView detail={detail()} role={role} />);
  expect(markup).toContain(">Plazos de devolución</h2>");
  expect(markup).toContain("Producto define las fechas. Reservas registra la acción realizada.");
  expect(markup).toContain(`href="/admin/operaciones/salidas/${ID}/movimientos"`);
  expect(markup).toContain("Ver movimientos");
  const headers = [...markup.matchAll(/<th scope="col"[^>]*>(.*?)<\/th>/g)].map(([, text]) => text);
  expect(headers).toEqual(["Concepto", "Fecha límite", "Alerta", "Gestión"]);
  expect(strip(markup)).toMatch(/T\/L aéreo\|1 ene\. 2027\|Ámbar\|En 19 días\|/);
  expect(markup).not.toContain("T/L PT");
  expect(strip(markup)).toMatch(/Devolución hoteles\|10 dic\. 2026\|Atendida\|Se devolvió al hotel\|9 dic\. 2026/);
  const writes = role === "reservas" || role === "administrador";
  expect((markup.match(/Registrar acción<\/button>/g) ?? []).length).toBe(writes ? 1 : 0);
});

test("Plazos empty state", async () => {
  expect(await html(<DeadlinesView detail={detail({ deadlines: [] })} role="reservas" />)).toContain("Producto aún no ha configurado los plazos de esta salida.");
});
