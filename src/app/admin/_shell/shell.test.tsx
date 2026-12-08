import { usePathname } from "next/navigation";
import { renderToReadableStream, renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, test, vi } from "vitest";
import { SESSION_COOKIE, validateSessionToken } from "@/lib/auth/session";
import { retiringSoonCount } from "@/lib/content/board";
import AdminLayout from "../layout";
import CmsShell from "./shell";
import TopBar from "./top-bar";

const getCookie = vi.fn();

vi.mock("next/headers", () => ({ cookies: async () => ({ get: getCookie }) }));
vi.mock("next/navigation", () => ({
  usePathname: vi.fn(),
  useRouter: () => ({ refresh: vi.fn() }),
}));
vi.mock("@/lib/auth/session", () => ({
  SESSION_COOKIE: "__Host-session",
  validateSessionToken: vi.fn(),
}));
vi.mock("@/lib/content/board", () => ({ retiringSoonCount: vi.fn() }));
vi.mock("../login/actions", () => ({ logout: vi.fn() }));

beforeEach(() => {
  vi.resetAllMocks();
  getCookie.mockReturnValue({ value: "valid-token" });
  vi.mocked(validateSessionToken).mockResolvedValue({ userId: "user", role: "producto" });
  vi.mocked(usePathname).mockReturnValue("/admin");
});

async function renderLayout(title: string) {
  const stream = await renderToReadableStream(<AdminLayout><h1>{title}</h1></AdminLayout>);
  await stream.allReady;
  return new Response(stream).text();
}

test("R14 renders the three top bar actions and the search slot", () => {
  const html = renderToStaticMarkup(<TopBar canCreate />);

  expect(html).toContain('id="busqueda-global"');
  expect(html).toMatch(/<a[^>]+href="\/admin\/programas\?nuevo"[^>]*>Nuevo programa<\/a>/);
  expect(html).toMatch(/<button[^>]+disabled[^>]+aria-describedby="ayuda-importar-word"[^>]*>Importar Word<\/button>/);
  expect(html).toContain("Disponible con la importación de Word");
  expect(html).toMatch(/<a[^>]+href="https:\/\/bloqueosmegatravel\.pe\/"[^>]+target="_blank"[^>]+rel="noopener"[^>]*>Ver catálogo público/);
  expect(html).toContain("(abre en una pestaña nueva)");
});

test("keeps the public catalog available to Marketing", () => {
  const html = renderToStaticMarkup(<TopBar canCreate={false} />);

  expect(html).toContain("Ver catálogo público");
  expect(html).not.toContain("Nuevo programa");
  expect(html).not.toContain("Importar Word");
});

test.each([0, 7, 1234])("R18 renders the retirement count %i next to Inicio", async (count) => {
  vi.mocked(retiringSoonCount).mockResolvedValue(count);

  const html = await renderLayout("CMS");
  const menu = html.match(/<nav[^>]*>.*?<\/nav>/)?.[0] ?? "";

  expect(getCookie).toHaveBeenCalledWith(SESSION_COOKIE);
  expect(retiringSoonCount).toHaveBeenCalledOnce();
  expect(menu).toMatch(new RegExp(`aria-current="page"[^>]*>Inicio</a>.*?aria-hidden="true">${count}</span>.*?${count} salidas próximas a retirarse`));
  expect(menu).toMatch(/Inicio.*Programas.*Catálogos.*Promociones.*Banners y popups.*Automatizaciones.*Cerrar sesión/);
});

test.each([["/admin/promociones", "Promociones"], ["/admin/banners", "Banners y popups"]])(
  "R6 marks the current CMS section %s", async (pathname, label) => {
    vi.mocked(usePathname).mockReturnValue(pathname);
    vi.mocked(retiringSoonCount).mockResolvedValue(0);
    expect(await renderLayout(label)).toMatch(new RegExp(`aria-current="page"[^>]*href="${pathname}"[^>]*>${label}</a>`));
  },
);

test("R20 exposes disclosure controls, the current section and the skip destination", async () => {
  vi.mocked(retiringSoonCount).mockResolvedValue(7);
  vi.mocked(usePathname).mockReturnValue("/admin/programas/123");

  const html = await renderLayout("Programa");

  expect(html).toMatch(/href="#contenido-admin"[^>]*>Saltar al contenido/);
  expect(html).toContain('id="contenido-admin" tabindex="-1"');
  expect(html).toMatch(/aria-expanded="false" aria-controls="menu-admin"[^>]*>Abrir menú/);
  expect(html).toMatch(/aria-expanded="false" aria-controls="acciones-admin"[^>]*>Acciones/);
  expect(html).toMatch(/aria-current="true"[^>]*>Programas/);
});

test("announces loading while the retirement count is pending", () => {
  const html = renderToStaticMarkup(
    <CmsShell canCreate retirementCount={new Promise(() => {})} />,
  );

  expect(html).toMatch(/role="status"[^>]*>.*Cargando/);
  expect(html).not.toContain("salidas próximas a retirarse");
});

test("offers a local retry when the retirement count fails", async () => {
  vi.mocked(retiringSoonCount).mockRejectedValue(new Error("Private query details"));

  const html = await renderLayout("CMS");

  expect(html).toContain("No se pudo cargar esta sección");
  expect(html).toContain("Reintentar");
  expect(html).not.toContain("Private query details");
  expect(html).not.toContain("0 salidas próximas a retirarse");
});

test.each([undefined, { value: "invalid-token" }])("leaves login available without a valid session (%j)", async (cookie) => {
  getCookie.mockReturnValue(cookie);
  vi.mocked(validateSessionToken).mockResolvedValue(null);

  const html = await renderLayout("Iniciar sesión");

  expect(html).toContain("<h1>Iniciar sesión</h1>");
  expect(html).not.toContain('id="menu-admin"');
  expect(retiringSoonCount).not.toHaveBeenCalled();
});
