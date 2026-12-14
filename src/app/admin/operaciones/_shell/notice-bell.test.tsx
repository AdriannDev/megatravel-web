import Link from "next/link";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { byName, findAll, mountHooks, queryByName, textOf } from "../../../../components/programs/detail/hook-harness";
import type { AlertItem } from "../../../../lib/operations/alert-list";
import { NoticeMenu, type UnreadAlerts } from "./notice-bell";

const refresh = vi.fn();
vi.mock("react", { spy: true });
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

const item = (index: number, level: AlertItem["level"] = "red"): AlertItem => ({
  key: `dep-${index}:dl:${level}`,
  departureId: `dep-${index}`,
  mtpe: `MT-${index}`,
  programName: `Programa ${index}`,
  date: "2027-03-10",
  label: "T/L aéreo",
  dueOn: "2027-01-05",
  level,
  daysLeft: 12,
  sold: 1,
  guaranteed: 10,
  available: 9,
  programType: "bloqueo",
  read: false,
});

const notices = (count: number): UnreadAlerts => ({
  count,
  urgentCount: count,
  latest: Array.from({ length: Math.min(count, 5) }, (_, index) => item(index + 1)),
});

let markRead: ReturnType<typeof vi.fn<(keys: string[] | "all") => Promise<unknown>>>;
beforeEach(() => {
  markRead = vi.fn(async () => ({ marked: 1 }));
});
afterEach(() => {
  vi.resetAllMocks();
});

function mount(data: UnreadAlerts | null) {
  const focus = vi.fn();
  const harness = mountHooks(NoticeMenu, { notices: data, markRead }, (tree) => {
    const [toggle] = findAll(tree, (element) => element.props["aria-haspopup"] === "true" || element.props["aria-controls"] !== undefined && element.type === "button");
    if (toggle) (toggle.props.ref as { current: unknown }).current = { focus };
  });
  const open = () => harness.act(() => (byName(harness.tree, /avisos/i, "button").props.onClick as () => void)());
  return { harness, open, focus };
}

test("R8 the bell announces the unread count and shows it as a badge", () => {
  const html = renderToStaticMarkup(<NoticeMenu notices={notices(7)} markRead={markRead} />);
  expect(html).toMatch(/<button[^>]+aria-label="7 avisos sin leer"[^>]+aria-expanded="false"/);
  expect(html).toMatch(/aria-hidden="true"[^>]*>7<\/span>/);
});

test("UX7 the 34 px bell keeps a 44 px hit area (6 px past its 1 px border)", () => {
  const html = renderToStaticMarkup(<NoticeMenu notices={notices(0)} markRead={markRead} />);
  expect(html).toMatch(/<button[^>]+class="[^"]*relative[^"]*size-\[34px\][^"]*before:absolute before:-inset-\[6px\]/);
});

test("R8 without unread notices the bell has no badge and the menu says the user is up to date", () => {
  const { harness, open } = mount(notices(0));
  expect(byName(harness.tree, "Avisos", "button").props["aria-expanded"]).toBe(false);
  const tree = open();
  expect(textOf(tree)).toContain("Avisos de devolución");
  expect(textOf(tree)).toContain("Estás al día con tus avisos.");
  expect(queryByName(tree, "Marcar como leídos")).toBeUndefined();
  expect(byName(tree, "Ver alertas", Link).props.href).toBe("/admin/operaciones/alertas");
});

test("R8 the menu lists at most 5 notices with level label and due date", () => {
  const data = { ...notices(9), latest: [...notices(5).latest, item(6), item(7)] };
  const { open } = mount(data);
  const tree = open();
  const rows = findAll(tree, (element) => element.type === Link && element.props["data-alert-level"] !== undefined);
  expect(rows).toHaveLength(5);
  expect(rows[0].props.href).toBe("/admin/operaciones/salidas/dep-1/plazos");
  expect(textOf(rows[0])).toMatch(/Programa 1.*Roja · 5 ene. 2027/);
});

test("R8 clicking a notice marks it read, closes the menu and opens the deadlines view", () => {
  const { harness, open } = mount(notices(3));
  const tree = open();
  const [row] = findAll(tree, (element) => element.type === Link && element.props["data-alert-level"] !== undefined);
  harness.act(() => (row.props.onClick as () => void)());
  expect(markRead).toHaveBeenCalledExactlyOnceWith(["dep-1:dl:red"]);
  expect(textOf(harness.tree)).not.toContain("Avisos de devolución");
});

test("R8 «Marcar como leídos» marks every unread notice and refreshes", async () => {
  const { harness, open, focus } = mount(notices(3));
  const tree = open();
  harness.act(() => (byName(tree, "Marcar como leídos").props.onClick as () => void)());
  expect(markRead).toHaveBeenCalledExactlyOnceWith("all");
  await vi.waitFor(() => expect(refresh).toHaveBeenCalledOnce());
  expect(focus).toHaveBeenCalled();
});

test("R10 Escape and «Cerrar» close the menu and return focus to the bell", () => {
  const { harness, open, focus } = mount(notices(1));
  const tree = open();
  const wrapper = findAll(tree, (element) => typeof element.props.onKeyDown === "function")[0];
  harness.act(() => (wrapper.props.onKeyDown as (event: { key: string }) => void)({ key: "Escape" }));
  expect(textOf(harness.tree)).not.toContain("Avisos de devolución");
  expect(focus).toHaveBeenCalledOnce();

  const reopened = open();
  harness.act(() => (byName(reopened, "Cerrar").props.onClick as () => void)());
  expect(focus).toHaveBeenCalledTimes(2);
});

test("a failed load keeps the bell and offers a retry instead of the list", () => {
  const { open } = mount(null);
  const tree = open();
  expect(textOf(tree)).toContain("No se pudieron cargar los avisos.");
  (byName(tree, "Reintentar").props.onClick as () => void)();
  expect(refresh).toHaveBeenCalledOnce();
});
