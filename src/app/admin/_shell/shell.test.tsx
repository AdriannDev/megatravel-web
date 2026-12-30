import { Image, Newspaper, Settings } from "lucide-react";
import { usePathname } from "next/navigation";
import { Children, isValidElement, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { renderToReadableStream, renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { SESSION_COOKIE, validateSessionToken, type Role } from "@/lib/auth/session";
import { userEmail } from "@/lib/content/board";
import { PERMISSIONS, can, type Action } from "../../../lib/content/permissions";
import { unreadAlerts } from "../../../lib/operations/alert-list";
import AdminLayout from "../layout";
import AdminTopbar from "./admin-topbar";
import { CMS_FOOTER_LINKS, CMS_NAVIGATION, OPERATIONS_FOOTER_LINKS, OPERATIONS_NAVIGATION, cmsTrail, operationsTrail } from "./navigation";
import { roleLabel } from "./role-label";
import CmsShell from "./shell";
import Sidebar from "./sidebar";

const getCookie = vi.fn();

vi.mock("react", { spy: true });
vi.mock("next/headers", () => ({ cookies: async () => ({ get: getCookie }) }));
vi.mock("next/font/google", () => ({
  DM_Sans: () => ({ variable: "font-dm-sans" }),
  Manrope: () => ({ variable: "font-manrope" }),
}));
vi.mock("next/navigation", async (original) => ({
  ...(await original<typeof import("next/navigation")>()),
  usePathname: vi.fn(),
  useRouter: () => ({ refresh: vi.fn() }),
}));
vi.mock("@/lib/auth/session", () => ({
  SESSION_COOKIE: "__Host-session",
  validateSessionToken: vi.fn(),
}));
vi.mock("@/lib/content/board", () => ({ userEmail: vi.fn() }));
vi.mock("../login/actions", () => ({ logout: vi.fn() }));
vi.mock("../operaciones/actions", () => ({ markAlertsReadAction: vi.fn() }));
vi.mock("../../../lib/operations/alert-list", () => ({ unreadAlerts: vi.fn() }));

const allowedFor = (role: Role) => (Object.keys(PERMISSIONS) as Action[]).filter((action) => can(action, role));

const user = { email: "ana.perez@megatravel.pe", role: "producto" as Role };

beforeEach(() => {
  getCookie.mockReturnValue({ value: "valid-token" });
  vi.mocked(validateSessionToken).mockResolvedValue({ userId: "user", role: "producto" });
  vi.mocked(userEmail).mockResolvedValue(user.email);
  vi.mocked(usePathname).mockReturnValue("/admin");
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

async function renderLayout(title: string) {
  const stream = await renderToReadableStream(<AdminLayout><h1>{title}</h1></AdminLayout>);
  await stream.allReady;
  return new Response(stream).text();
}

function sidebar(props: Partial<Parameters<typeof Sidebar>[0]> = {}) {
  return <Sidebar groups={CMS_NAVIGATION} footerLinks={CMS_FOOTER_LINKS} user={user} {...props} />;
}

type Props = Record<string, unknown> & { children?: ReactNode };

function find(node: ReactNode, match: (type: unknown, props: Props) => boolean): Props | undefined {
  for (const child of Children.toArray(node)) {
    if (!isValidElement<Props>(child)) continue;
    if (match(child.type, child.props)) return child.props;
    const found = find(child.props.children, match);
    if (found) return found;
  }
}

const links = (html: string) => html.match(/<a [^>]*>/g) ?? [];

test.each<Role>(["administrador", "producto", "marketing", "reservas", "ventas"])("008 R2 only Administración depends on the CMS role (%s)", (role) => {
  const html = renderToStaticMarkup(<CmsShell user={{ ...user, role }} allowed={allowedFor(role)} />);
  const menu = links(html).map((link) => /href="([^"]+)"/.exec(link)?.[1]);
  const expected = ["/admin", "/admin/programas", "/admin/banners", "/admin/promociones", "/admin/mega-blog",
    "/admin/medios", "/admin/catalogos/paises", "/admin/automatizaciones", "/admin/operaciones", "/"];
  expect(menu).toEqual(expect.arrayContaining(expected));
  expect(menu.includes("/admin/administracion")).toBe(role === "administrador" || role === "producto");
});

test("R7 renders the three groups and nine entries with their routes, plus the public site", () => {
  const html = renderToStaticMarkup(sidebar());

  expect(CMS_NAVIGATION.map(({ title }) => title)).toEqual([
    "Programas y salidas", "Contenido público", "Recursos y configuración",
  ]);
  expect(CMS_NAVIGATION.flatMap(({ items }) => items.map(({ label, href }) => [label, href]))).toEqual([
    ["Salidas y cupos", "/admin"],
    ["Programas (MTPE)", "/admin/programas"],
    ["Banners y popups", "/admin/banners"],
    ["Promociones", "/admin/promociones"],
    ["Blog de portada", "/admin/mega-blog"],
    ["Biblioteca multimedia", "/admin/medios"],
    ["Catálogos Maestros", "/admin/catalogos/paises"],
    ["Administración", "/admin/administracion"],
    ["Automatizaciones", "/admin/automatizaciones"],
  ]);
  for (const { title, items } of CMS_NAVIGATION) {
    expect(html).toContain(`>${title}</`);
    for (const { label, href } of items) expect(html).toMatch(new RegExp(`href="${href}"[^>]*>.*?${label.replace(/[()]/g, "\\$&")}`));
  }
  const icons = Object.fromEntries(CMS_NAVIGATION.flatMap(({ items }) => items.map(({ label, icon }) => [label, icon])));
  expect([icons["Blog de portada"], icons["Biblioteca multimedia"]]).toEqual([Newspaper, Image]);
  expect(icons["Administración"]).toBe(Settings);
  expect(html).toMatch(/href="\/"[^>]*>.*?Ver sitio público/);
  expect(html).toMatch(/<a [^>]*href="\/admin"[^>]*><img[^>]+alt="Megatravel"/);
});

test.each([
  ["/admin/programas/abc", "/admin/programas"],
  ["/admin/programas", "/admin/programas"],
  ["/admin", "/admin"],
  ["/admin/catalogos/ciudades", "/admin/catalogos/paises"],
  ["/admin/promociones", "/admin/promociones"],
  ["/admin/medios", "/admin/medios"],
  ["/admin/mega-blog", "/admin/mega-blog"],
])("R9 marks only the active entry for %s with aria-current=page", (pathname, href) => {
  vi.mocked(usePathname).mockReturnValue(pathname);
  const current = links(renderToStaticMarkup(sidebar())).filter((link) => link.includes('aria-current="page"'));

  expect(current).toHaveLength(1);
  expect(current[0]).toContain(`href="${href}"`);
});

/** Calls Sidebar outside React with the viewport (`narrow`) and the user's choice mocked. */
function sidebarTree(narrow: boolean, collapsed: boolean, focus = vi.fn()) {
  const setChoice = vi.fn();
  vi.mocked(useRef).mockReturnValueOnce({ current: { focus } });
  vi.mocked(useSyncExternalStore).mockReturnValueOnce(narrow);
  vi.mocked(useState).mockReturnValueOnce([{ narrow, collapsed }, setChoice]);
  const aside = Sidebar({ groups: CMS_NAVIGATION, footerLinks: CMS_FOOTER_LINKS, user });
  return { aside, setChoice, focus };
}

test("R7 before the client knows the viewport, CSS folds the menu below 640 px", () => {
  const html = renderToStaticMarkup(sidebar());

  expect(html).toMatch(/<aside id="menu-admin" data-sidebar="auto"/);
  expect(html).toMatch(/<button[^>]+aria-expanded="true"[^>]+aria-controls="menu-admin"/);
});

test("R9 the collapse toggle exposes its state and every link keeps an accessible name when collapsed", () => {
  vi.mocked(useSyncExternalStore).mockReturnValueOnce(false);
  vi.mocked(useState).mockReturnValueOnce([null, vi.fn()]);
  const expanded = renderToStaticMarkup(sidebar());
  expect(expanded).toMatch(/data-sidebar="expanded"/);
  expect(expanded).toMatch(/<button[^>]+aria-expanded="true"[^>]+aria-controls="menu-admin"[^>]+aria-label="Contraer menú"/);
  expect(links(expanded).filter((link) => link.includes("aria-label"))).toHaveLength(0);

  const { aside, setChoice } = sidebarTree(false, false);
  (find(aside, (_, props) => props["aria-controls"] === "menu-admin")?.onClick as (() => void))();
  expect(setChoice).toHaveBeenCalledExactlyOnceWith({ narrow: false, collapsed: true });

  vi.mocked(useSyncExternalStore).mockReturnValueOnce(false);
  vi.mocked(useState).mockReturnValueOnce([{ narrow: false, collapsed: true }, vi.fn()]);
  const collapsed = renderToStaticMarkup(sidebar());
  expect(collapsed).toMatch(/data-sidebar="collapsed"/);
  expect(collapsed).toMatch(/aria-expanded="false"[^>]+aria-controls="menu-admin"[^>]+aria-label="Expandir menú"/);
  const navLinks = links(collapsed);
  expect(navLinks).toHaveLength(12);
  for (const link of navLinks) expect(link).toMatch(/aria-label="[^"]+"/);
  expect(collapsed).toMatch(/aria-label="Programas \(MTPE\)" title="Programas \(MTPE\)"/);
});

test("R9 below 640 px Escape collapses the menu and returns focus to the toggle", () => {
  const { aside, setChoice, focus } = sidebarTree(true, false);
  (aside.props as Props & { onKeyDown: (event: { key: string }) => void }).onKeyDown({ key: "Escape" });

  expect(setChoice).toHaveBeenCalledExactlyOnceWith({ narrow: true, collapsed: true });
  expect(focus).toHaveBeenCalledOnce();
});

test("R9 at 640 px and wider Escape leaves the menu as it is", () => {
  const { aside, setChoice, focus } = sidebarTree(false, false);
  (aside.props as Props & { onKeyDown: (event: { key: string }) => void }).onKeyDown({ key: "Escape" });

  expect(setChoice).not.toHaveBeenCalled();
  expect(focus).not.toHaveBeenCalled();
});

test("UX-2 below 640 px choosing an entry folds the menu again", () => {
  const { aside, setChoice } = sidebarTree(true, false);
  (find(aside, (_, props) => props.href === "/admin/promociones")?.onNavigate as (() => void))();

  expect(setChoice).toHaveBeenCalledExactlyOnceWith({ narrow: true, collapsed: true });
});

test.each<[Role, string]>([
  ["administrador", "Administrador"],
  ["producto", "Producto"],
  ["marketing", "Marketing"],
  ["ventas", "Ventas"],
  ["reservas", "Reservas"],
])("D3 the footer shows the email and the role %s in Spanish", (role, label) => {
  expect(roleLabel(role)).toBe(label);
  const html = renderToStaticMarkup(sidebar({ user: { email: "equipo@megatravel.pe", role } }));
  expect(html).toMatch(new RegExp(`equipo@megatravel\\.pe</[^>]+>.*?${label}<`));
});

function renderTrail(pathname: string) {
  vi.mocked(usePathname).mockReturnValue(pathname);
  const html = renderToStaticMarkup(<CmsShell user={user} allowed={allowedFor(user.role)} />);
  return { html, trail: html.match(/<nav aria-label="Ruta de navegación".*?<\/nav>/)?.[0] ?? "" };
}

test("UX-3 the trail of the program editor is CMS › Programas (MTPE) › Editar programa", () => {
  const { trail } = renderTrail("/admin/programas/abc");

  expect(trail).toMatch(/href="\/admin"[^>]*>Panel<\/a>.*href="\/admin\/programas"[^>]*>Programas \(MTPE\)<\/a>.*aria-current="page"[^>]*>.*Editar programa/);
});

test("UX7 the trail links and the collapse toggle keep a 44 px hit area without changing their size", () => {
  const { html, trail } = renderTrail("/admin/programas/abc");

  // 18 px line + 2 × 13 px = 44 px; the 12 px text widens by 2 × 10 px.
  for (const link of links(trail)) expect(link).toMatch(/class="[^"]*relative[^"]*before:absolute before:-inset-x-2\.5 before:-inset-y-\[13px\]/);
  // 16 px icon + 2 × 6 px padding + 2 × 8 px = 44 px.
  expect(html).toMatch(/<button[^>]+aria-label="Contraer menú"[^>]+class="[^"]*relative[^"]*p-1\.5[^"]*before:absolute before:-inset-2\b/);
});

test.each([
  ["/admin", "Salidas y cupos"],
  ["/admin/catalogos/paises", "Catálogos Maestros"],
  ["/admin/administracion", "Administración"],
  ["/admin/automatizaciones", "Automatizaciones"],
])("UX-3 the trail of %s is CMS › %s", (pathname, page) => {
  const { trail } = renderTrail(pathname);

  expect(trail.match(/<a /g)).toHaveLength(1);
  expect(trail).toMatch(new RegExp(`aria-current="page"[^>]*><strong[^>]*>${page}</strong>`));
});

test("D3 the avatar shows the email initials and opens a menu with Cerrar sesión", () => {
  const trail = [{ label: "Panel", href: "/admin" }];
  const closed = renderToStaticMarkup(<AdminTopbar trail={trail} page="Promociones" user={user} />);
  expect(closed).toMatch(/aria-hidden="true"[^>]*>AP<\/span>/);
  expect(closed).toContain("ana.perez@megatravel.pe");
  expect(closed).toMatch(/<button[^>]+aria-expanded="false"[^>]+aria-controls="menu-usuario"/);
  expect(closed).not.toContain("Cerrar sesión");

  // No trail links here: next/link's own state hooks would take the mocked value first.
  vi.mocked(useState).mockReturnValueOnce([true, vi.fn()]);
  const open = renderToStaticMarkup(<AdminTopbar trail={[]} page="Promociones" user={user} />);
  expect(open).toMatch(/aria-expanded="true"[^>]+aria-controls="menu-usuario"/);
  expect(open).toMatch(/id="menu-usuario".*<button type="submit"[^>]*>.*Cerrar sesión/);
});

test.each<Role>(["administrador", "producto", "marketing", "reservas", "ventas"])(
  "spec 018 (014 D1) the top bar keeps the trail and the avatar, without search or «Nuevo Programa» for %s", (role) => {
    const html = renderToStaticMarkup(<CmsShell user={{ ...user, role }} allowed={allowedFor(role)} />);
    expect(html).toContain('aria-label="Ruta de navegación"');
    expect(html).toContain('aria-controls="menu-usuario"');
    expect(html).not.toContain('role="search"');
    expect(html).not.toMatch(/Nuevo programa|programas\?nuevo/i);
  },
);

test.each(["/admin", "/admin/operaciones"])("024 R1 keeps the desktop sidebar in the viewport on %s", (path) => {
  vi.mocked(usePathname).mockReturnValue(path);
  const html = renderToStaticMarkup(<CmsShell user={user} allowed={allowedFor(user.role)} />);
  const aside = html.match(/<aside[^>]*>/)?.[0];
  for (const token of ["sm:sticky", "sm:top-0", "sm:h-dvh", "sm:self-start"]) expect(aside).toContain(token);
});

test("024 R2 keeps Salidas y cupos without a retirement count or error", async () => {
  const html = await renderLayout("CMS");

  expect(getCookie).toHaveBeenCalledWith(SESSION_COOKIE);
  expect(userEmail).toHaveBeenCalledWith("user");
  const active = html.match(/<a [^>]*aria-current="page"[^>]*>.*?<\/a>/)?.[0];
  expect(active).not.toContain("aria-label");
  expect(active?.replace(/<[^>]+>/g, "").trim()).toBe("Salidas y cupos");
  expect(html).not.toContain("No se pudo cargar esta sección");
  expect(html).toContain(user.email);
});

test("R9 the layout keeps the skip link, its destination and the frame tokens", async () => {
  const html = await renderLayout("Programa");

  expect(html).toMatch(/href="#contenido-admin"[^>]*>Saltar al contenido/);
  expect(html).toContain('id="contenido-admin" tabindex="-1"');
  expect(html).toMatch(/class="font-dm-sans font-manrope mt-cms /);
});


test.each([undefined, { value: "invalid-token" }])("UX-4 leaves login without the frame (%j)", async (cookie) => {
  getCookie.mockReturnValue(cookie);
  vi.mocked(validateSessionToken).mockResolvedValue(null);

  const html = await renderLayout("Iniciar sesión");

  expect(html).toContain("<h1>Iniciar sesión</h1>");
  expect(html).not.toContain('id="menu-admin"');
  expect(html).not.toContain("Ruta de navegación");
  expect(userEmail).not.toHaveBeenCalled();
});

test.each([
  ["session", validateSessionToken],
  ["email", userEmail],
] as const)("a failed %s lookup preserves the Panel content without a menu", async (_lookup, read) => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(read).mockRejectedValueOnce(Object.assign(new Error("private query"), { code: "ECONNREFUSED" }));

  const html = await renderLayout("Contenido del Panel");

  expect(html).toContain("<h1>Contenido del Panel</h1>");
  expect(html).not.toContain('id="menu-admin"');
  expect(log.mock.calls).toEqual([["SessionShell Error ECONNREFUSED"]]);
});

test("spec 018 UX2 the shell mounts the Toaster with its polite and alert live regions", () => {
  const html = renderToStaticMarkup(<CmsShell user={user} allowed={allowedFor(user.role)} />);
  expect(html).toMatch(/<div role="status" aria-live="polite">/);
  expect(html).toMatch(/<div role="alert">/);
});

const operationsLinks = (role: Role) =>
  links(renderToStaticMarkup(<CmsShell user={{ ...user, role }} allowed={allowedFor(role)} />));

test("D2 the Operations menu has the six entries of the prototype and «Volver al CMS»", () => {
  vi.mocked(usePathname).mockReturnValue("/admin/operaciones");
  expect(OPERATIONS_NAVIGATION.flatMap(({ items }) => items.map(({ label, href }) => [label, href]))).toEqual([
    ["Dashboard", "/admin/operaciones"],
    ["Consolidado", "/admin/operaciones/consolidado"],
    ["Programas", "/admin/operaciones/programas"],
    ["Reservas", "/admin/operaciones/reservas"],
    ["Alertas de acción", "/admin/operaciones/alertas"],
    ["Venta de sillas", "/admin/operaciones/ventas"],
  ]);
  const html = renderToStaticMarkup(<CmsShell user={user} allowed={allowedFor(user.role)} />);
  expect(html).toContain('<nav aria-label="Operaciones"');
  expect(html).not.toContain("Secciones del Panel");
  expect(html).toMatch(/href="\/admin"[^>]*>.*?Volver al Panel/);
  expect(html).toMatch(/<a [^>]*href="\/admin\/operaciones"[^>]*><img[^>]+alt="Megatravel"/);
});

test.each<[Role, boolean]>([
  ["administrador", true], ["producto", true], ["reservas", true], ["ventas", true], ["marketing", false],
])("R2 Reservas in the Operations menu for %s: %s", (role, visible) => {
  vi.mocked(usePathname).mockReturnValue("/admin/operaciones/consolidado");
  const html = operationsLinks(role).join("");
  expect(html.includes('href="/admin/operaciones/reservas"')).toBe(visible);
  expect(html).toContain('href="/admin/operaciones/alertas"');
});

test.each(["reservas", "ventas"] as const)("R9: %s has no Panel link in the sidebar or breadcrumb", (role) => {
  vi.mocked(usePathname).mockReturnValue("/admin/operaciones/consolidado");
  const html = renderToStaticMarkup(<CmsShell user={{ ...user, role }} allowed={allowedFor(role)} />);
  expect(html).not.toMatch(/Volver al Panel|href="\/admin"|href="\/admin\/programas/);
  expect(html).toContain('href="/admin/operaciones"');
});

test("D2 the CMS menu offers «Operaciones» before the public site", () => {
  const html = renderToStaticMarkup(sidebar());
  expect(CMS_FOOTER_LINKS.map(({ label, href }) => [label, href])).toEqual([["Operaciones", "/admin/operaciones"], ["Ver sitio público", "/"]]);
  expect(html).toMatch(/href="\/admin\/operaciones"[^>]*>.*?Operaciones.*href="\/"/);
});

test.each([
  ["/admin/operaciones", "/admin/operaciones", "Dashboard"],
  ["/admin/operaciones/consolidado", "/admin/operaciones/consolidado", "Consolidado"],
  ["/admin/operaciones/programas/MT-0101", "/admin/operaciones/programas", "Programas"],
  ["/admin/operaciones/salidas/abc/plazos", "/admin/operaciones/reservas", "Reservas"],
  ["/admin/operaciones/ventas", "/admin/operaciones/ventas", "Venta de sillas"],
])("D10 %s marks %s and the trail reads CMS › Operaciones › %s", (pathname, href, page) => {
  vi.mocked(usePathname).mockReturnValue(pathname);
  expect(operationsTrail(pathname)).toEqual({
    trail: [{ label: "Panel", href: "/admin" }, { label: "Operaciones", href: "/admin/operaciones" }],
    page,
  });
  const html = renderToStaticMarkup(<CmsShell user={user} allowed={allowedFor(user.role)} />);
  const current = links(html).filter((link) => link.includes('aria-current="page"'));
  expect(current).toHaveLength(1);
  expect(current[0]).toContain(`href="${href}"`);
  const trail = html.match(/<nav aria-label="Ruta de navegación".*?<\/nav>/)?.[0] ?? "";
  expect(trail).toMatch(new RegExp(`href="/admin"[^>]*>Panel</a>.*href="/admin/operaciones"[^>]*>Operaciones</a>.*aria-current="page"[^>]*><strong[^>]*>${page}</strong>`));
});

test("D10 a path that only starts with the Operations prefix keeps the CMS frame", () => {
  vi.mocked(usePathname).mockReturnValue("/admin/operacionesx");
  const html = renderToStaticMarkup(<CmsShell user={user} allowed={allowedFor(user.role)} />);
  expect(html).toContain("Secciones del Panel");
});

test.each([[3, true], [0, false]])("D2 «Alertas de acción» shows %i urgent alerts: %s", async (urgentCount, shown) => {
  vi.mocked(usePathname).mockReturnValue("/admin/operaciones");
  const stream = await renderToReadableStream(
    sidebar({ groups: OPERATIONS_NAVIGATION, footerLinks: OPERATIONS_FOOTER_LINKS, alerts: Promise.resolve({ urgentCount }) }),
  );
  await stream.allReady;
  const html = await new Response(stream).text();
  const link = html.match(/<a [^>]*href="\/admin\/operaciones\/alertas".*?<\/a>/)?.[0] ?? "";
  expect(link).toContain("Alertas de acción");
  expect(link).not.toContain("aria-label");
  expect(link.includes(`${urgentCount} alertas prioritarias`)).toBe(shown);
});

test("R8 the layout streams the user's unread notices into the bell and the «Alertas de acción» counter", async () => {
  vi.mocked(unreadAlerts).mockResolvedValue({ count: 4, urgentCount: 2, latest: [] });
  vi.mocked(usePathname).mockReturnValue("/admin/operaciones");

  const html = await renderLayout("Dashboard");

  expect(unreadAlerts).toHaveBeenCalledExactlyOnceWith("user");
  expect(html).toContain('aria-label="4 avisos sin leer"');
  expect(html).toMatch(/href="\/admin\/operaciones\/alertas".*?2 alertas prioritarias/);
});

test("R8 a failed notice read keeps the frame and the bell without a count", async () => {
  vi.mocked(unreadAlerts).mockRejectedValue(new Error("Private query details"));

  const html = await renderLayout("CMS");

  expect(html).toMatch(/<button[^>]+aria-label="Avisos"/);
  expect(html).not.toContain("Private query details");
});

test.each([
  ["/admin/mega-blog", "Blog de portada"],
  ["/admin/medios", "Biblioteca multimedia"],
])("spec 010 the top bar names %s like the other entries", (pathname, page) => {
  expect(cmsTrail(pathname)).toEqual({ trail: [{ label: "Panel", href: "/admin" }], page });
});
