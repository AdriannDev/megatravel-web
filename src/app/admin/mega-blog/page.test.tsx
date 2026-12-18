import { useTransition } from "react";
import { renderToReadableStream } from "react-dom/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { verifySession } from "../../../lib/auth/dal";
import { getMegaBlogPosts, getMegaBlogStatus } from "../../../lib/media/blog";
import { byName, mountHooks, textOf } from "../../../components/programs/detail/hook-harness";
import { queuedTransitions } from "../_picker/queued-transitions";
import { useToast } from "../_ui/toast";
import { SyncButton } from "./_blog/sync-button";
import { syncMegaBlogAction } from "./actions";
import MegaBlogPage from "./page";

vi.mock("../../../lib/auth/dal", () => ({ verifySession: vi.fn() }));
vi.mock("../../../lib/media/blog", () => ({ getMegaBlogPosts: vi.fn(), getMegaBlogStatus: vi.fn() }));
vi.mock("./actions", () => ({ syncMegaBlogAction: vi.fn() }));
vi.mock("../_ui/toast", () => ({ useToast: vi.fn() }));
vi.mock("react", { spy: true });
const [toast, refresh] = [vi.fn(), vi.fn()];
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

type Post = Awaited<ReturnType<typeof getMegaBlogPosts>>[number];
const post = (i: number): Post => ({
  guid: `g${i}`, title: `Artículo ${i}`, summary: "Resumen", category: "Destinos", articleUrl: `https://www.megatravel.pe/es/blog/${i}`,
  publishedAt: new Date(`2026-12-0${i}T12:00:00Z`), imageUrl: i === 1 ? null : `https://media.example.com/blog/${i}.webp`,
});
const okRun = { status: "ok", source: "automatico", itemsCount: 6, errorCode: null, ranAt: new Date("2026-12-14T03:00:00Z") } as const;

beforeEach(() => {
  vi.mocked(verifySession).mockResolvedValue({ userId: "user", role: "marketing" });
  vi.mocked(getMegaBlogPosts).mockResolvedValue([1, 2, 3, 4, 5, 6].map(post));
  vi.mocked(getMegaBlogStatus).mockResolvedValue({ lastRun: okRun, lastOkAt: okRun.ranAt });
  vi.mocked(useToast).mockReturnValue({ toast, dismiss: vi.fn() });
});
afterEach(() => vi.resetAllMocks());

const render = async () => new Response(await renderToReadableStream(await MegaBlogPage())).text();

test("R1 header, stripe with the last ok sync in Lima and 6 cards (UX8, UX9)", async () => {
  const html = await render();
  for (const text of ["Contenido de portada", "Mega Blog", "La portada usa los seis artículos más recientes del",
    'href="https://www.megatravel.pe/es/blog"', "blog oficial de Mega Travel", "Última sincronización:", "13 dic 2026",
    "6 artículos", "Destinos", "Artículo 6", "Leer artículo", 'href="https://www.megatravel.pe/es/blog/6"',
    'src="https://media.example.com/blog/2.webp"', 'alt="Artículo 2"', 'dateTime="2026-12-06"', "06 dic 2026"]) expect(html).toContain(text);
  for (const text of ["simula", "Simular", "de ejemplo", "14 dic 2026", "No se pudo leer"]) expect(html).not.toContain(text);
  expect(html.match(/<article/g)).toHaveLength(6);
  expect(html).toContain('role="img" aria-label="Artículo 1"');
});

test("R1 the stripe warns when the last run failed and keeps the last ok date", async () => {
  vi.mocked(getMegaBlogStatus).mockResolvedValue({
    lastRun: { ...okRun, status: "error", itemsCount: 0, errorCode: "SYNC_FAILED", ranAt: new Date("2026-12-14T15:00:00Z") },
    lastOkAt: okRun.ranAt,
  });
  const html = await render();
  expect(html).toContain("13 dic 2026");
  expect(html).toContain("La última sincronización falló el 14 dic 2026");
  expect(html).toContain("Se mantienen los artículos anteriores.");
});

test("UX8 the time abbreviation ends the failure sentence with a single period", async () => {
  vi.mocked(getMegaBlogStatus).mockResolvedValue({
    lastRun: { ...okRun, status: "error", itemsCount: 0, errorCode: "SYNC_FAILED", ranAt: new Date("2026-12-14T14:29:00Z") },
    lastOkAt: okRun.ranAt,
  });
  expect(await render()).toMatch(/09:29\s+a\.\s+m\. Se mantienen/);
});

test("UX8 empty state without posts nor runs", async () => {
  vi.mocked(getMegaBlogPosts).mockResolvedValue([]);
  vi.mocked(getMegaBlogStatus).mockResolvedValue({ lastRun: null, lastOkAt: null } as never); // Drizzle types `[run]` as always present.
  const html = await render();
  expect(html).toContain("Aún no hay artículos sincronizados.");
  expect(html).toContain("Última sincronización:");
  expect(html).toContain("Nunca");
  expect(html).toContain("0 artículos");
  expect(html).not.toContain("<article");
});

test("R1 a post without date shows a dash", async () => {
  vi.mocked(getMegaBlogPosts).mockResolvedValue([{ ...post(2), publishedAt: null }]);
  expect(await render()).toContain('<time class="text-mt-muted">—</time>');
});

test("R9 a post link that is not https is not rendered", async () => {
  vi.mocked(getMegaBlogPosts).mockResolvedValue([{ ...post(2), articleUrl: "javascript:alert(1)" }]);
  const html = await render();
  expect(html).not.toContain("javascript:");
  expect(html).not.toContain("Leer artículo");
});

test.each([
  ["administrador", true], ["producto", true], ["marketing", true], ["ventas", false], ["reservas", false],
] as const)("R2 %s sees «Sincronizar ahora»: %s (UX5)", async (role, canSync) => {
  vi.mocked(verifySession).mockResolvedValue({ userId: "user", role });
  const html = await render();
  expect(html.includes("Sincronizar ahora")).toBe(canSync);
  expect(html.includes("Solo lectura")).toBe(!canSync);
});

function button() {
  const settle = queuedTransitions();
  const harness = mountHooks(SyncButton, {});
  const click = async () => {
    harness.act(() => (byName(harness.tree, /Sincronizar ahora/, "button").props.onClick as () => void)());
    await settle();
  };
  return { harness, click };
}

test("UX8 ok: toast with the count and router.refresh()", async () => {
  vi.mocked(syncMegaBlogAction).mockResolvedValue({ status: "ok", itemsCount: 6, syncedAt: "2026-12-14T03:00:00.000Z" });
  await button().click();
  expect(toast).toHaveBeenCalledWith("Se sincronizaron 6 artículos");
  expect(refresh).toHaveBeenCalledOnce();
});

test.each([
  ["rate_limited", "Espera un minuto antes de volver a sincronizar", "warning"],
  ["sync_failed", "No se pudo leer el blog. Se mantienen los artículos anteriores.", "error"],
  ["forbidden", "No tienes permiso para sincronizar el blog.", "error"],
] as const)("UX8 %s: toast without refresh", async (error, message, tone) => {
  vi.mocked(syncMegaBlogAction).mockResolvedValue({ error });
  await button().click();
  expect(toast).toHaveBeenCalledWith(message, tone);
  expect(refresh).not.toHaveBeenCalled();
});

test("UX8 a thrown action reads as sync_failed", async () => {
  vi.mocked(syncMegaBlogAction).mockRejectedValue(new Error("network"));
  await button().click();
  expect(toast).toHaveBeenCalledWith("No se pudo leer el blog. Se mantienen los artículos anteriores.", "error");
});

test("UX8 while syncing: «Sincronizando…», spinning icon and disabled button", () => {
  vi.mocked(useTransition).mockReturnValue([true, vi.fn()]);
  const harness = mountHooks(SyncButton, {});
  const control = byName(harness.tree, /Sincronizando…/, "button");
  expect(control.props.disabled).toBe(true);
  expect(textOf(control)).toBe("Sincronizando…");
  expect(JSON.stringify(control.props.children)).toContain("animate-spin");
});
