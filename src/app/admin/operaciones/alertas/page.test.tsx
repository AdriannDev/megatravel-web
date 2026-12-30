import { renderToReadableStream } from "react-dom/server";
import { beforeEach, expect, test, vi } from "vitest";
import { byName, findAll, mountHooks } from "../../../../components/programs/detail/hook-harness";
import { verifySession } from "../../../../lib/auth/dal";
import type { Role } from "../../../../lib/auth/session";
import { listAlerts, type AlertItem } from "../../../../lib/operations/alert-list";
import { Panel } from "../_ui/panel";
import { AlertBoard, visibleAlerts } from "./_alertas/board";
import AlertsPage from "./page";

vi.mock("react", { spy: true });
vi.mock("../../../../lib/auth/dal", () => ({ verifySession: vi.fn() }));
vi.mock("../../../../lib/operations/alert-list", () => ({ listAlerts: vi.fn() }));

const alert = (overrides: Partial<AlertItem>): AlertItem => ({
  key: "dep-1:dl-1:red", departureId: "dep-1", mtpe: "MTPE-101", programName: "Turquía Clásica", date: "2027-03-10",
  label: "T/L aéreo", dueOn: "2027-01-05", level: "red", daysLeft: 12, sold: 14, guaranteed: 30, available: 16,
  programType: "bloqueo", read: false, ...overrides,
});
const black = alert({ key: "dep-2:dl:black", departureId: "dep-2", level: "black", daysLeft: -3, dueOn: "2026-12-10" });
const red = alert({});
const red2 = alert({ key: "dep-1:dl-2:red", label: "Devolución parcial", daysLeft: 5 });
const done = alert({ key: "dep-3:dl:done", departureId: "dep-3", level: "done", daysLeft: -1 });
const all = [black, red, red2, done];

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(listAlerts).mockResolvedValue(all);
});

async function render(role: Role = "reservas") {
  vi.mocked(verifySession).mockResolvedValue({ userId: "user-7", role });
  const stream = await renderToReadableStream(<AlertsPage />);
  await stream.allReady;
  return new Response(stream).text();
}

test("visibleAlerts shows every pending level by default and one level when filtered", () => {
  expect(visibleAlerts(all, "")).toEqual([black, red, red2]);
  expect(visibleAlerts(all, "red")).toEqual([red, red2]);
  expect(visibleAlerts(all, "done")).toEqual([done]);
});

test("Alertas reads the signed-in user's alerts and shows the prototype heading, cards and table", async () => {
  const markup = await render();
  expect(listAlerts).toHaveBeenCalledWith("user-7");
  expect(markup).toMatch(/<h1[^>]*>Alertas de acción<\/h1>/);
  expect(markup).toContain("Consulta plazos de devolución y abre la ficha de la salida para registrar su gestión.");
  expect(markup).toMatch(/<label[^>]*>.*Nivel de alerta.*<select/);
  expect(markup).toMatch(/<option value=""[^>]*>Todos los pendientes<\/option>/);
  expect(markup).toMatch(/role="group"[^>]*aria-label="Filtrar por nivel de alerta"/);
  const cards = [...markup.matchAll(/<button[^>]*data-alert-level="(\w+)"[^>]*aria-pressed="false"[^>]*>(.*?)<\/button>/g)];
  expect(cards.map(([, level]) => level)).toEqual(["black", "red", "amber", "gray"]);
  expect(cards[0][2]).toMatch(/Negra · Vencida.*1 día o más después del límite.*Revisar devolución vencida/);
  expect(cards[2][2]).toMatch(/Ámbar.*De 21 a 60 días antes del límite.*Acelerar ventas/);
  expect(markup).toMatch(/Plazos por salida.*3 plazos · 2 salidas/);
  expect(markup).toContain("Venció hace 3 días");
  expect(markup).toContain("En 12 días");
  expect(markup).toMatch(/href="\/admin\/operaciones\/salidas\/dep-2\/plazos"/);
  expect(markup).not.toContain("dep-3");
});

test("a level card filters the table and a second click clears it; the select stays in sync", () => {
  const board = mountHooks(AlertBoard, { alerts: all });
  const card = () => byName(board.tree, /^Roja/, "button");
  board.act(() => (card().props.onClick as () => void)());
  expect(card().props["aria-pressed"]).toBe(true);
  const subtitle = () => findAll(board.tree, (element) => element.type === Panel)[0].props.subtitle;
  expect(subtitle()).toBe("2 plazos · 1 salidas");
  const select = findAll(board.tree, (element) => element.type === "select")[0];
  expect(select.props.value).toBe("red");
  board.act(() => (card().props.onClick as () => void)());
  expect(card().props["aria-pressed"]).toBe(false);
  board.act(() => (select.props.onChange as (event: { target: { value: string } }) => void)({ target: { value: "done" } }));
  expect(subtitle()).toBe("1 plazos · 1 salidas");
});

test("Alertas shows a retry message when the read fails", async () => {
  vi.mocked(listAlerts).mockRejectedValue(new Error("db"));
  expect(await render()).toMatch(/role="alert"[^>]*>No se pudo cargar/);
});
