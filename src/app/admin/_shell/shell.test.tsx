import { usePathname } from "next/navigation";
import { Children, isValidElement, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { renderToReadableStream, renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { SESSION_COOKIE, validateSessionToken, type Role } from "@/lib/auth/session";
import { retiringSoonCount, userEmail } from "@/lib/content/board";
import AdminLayout from "../layout";
import AdminTopbar from "./admin-topbar";
import { CMS_FOOTER_LINKS, CMS_NAVIGATION } from "./navigation";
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
vi.mock("next/navigation", () => ({
  usePathname: vi.fn(),
  useRouter: () => ({ refresh: vi.fn() }),
}));
vi.mock("@/lib/auth/session", () => ({
  SESSION_COOKIE: "__Host-session",
  validateSessionToken: vi.fn(),
}));
vi.mock("@/lib/content/board", () => ({ retiringSoonCount: vi.fn(), userEmail: vi.fn() }));
vi.mock("../login/actions", () => ({ logout: vi.fn() }));
vi.mock("../programas/actions", () => ({ searchProgramsAction: vi.fn() }));

const user = { email: "ana.perez@megatravel.pe", role: "producto" as Role };

beforeEach(() => {
  getCookie.mockReturnValue({ value: "valid-token" });
  vi.mocked(validateSessionToken).mockResolvedValue({ userId: "user", role: "producto" });
  vi.mocked(userEmail).mockResolvedValue(user.email);
  vi.mocked(usePathname).mockReturnValue("/admin");
});

afterEach(() => {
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

test("R7 renders the three groups and six entries of UX-2 with their routes, plus the public site", () => {
  const html = renderToStaticMarkup(sidebar());

  expect(CMS_NAVIGATION.map(({ title }) => title)).toEqual([
    "Programas y salidas", "Contenido público", "Recursos y configuración",
  ]);
  expect(CMS_NAVIGATION.flatMap(({ items }) => items.map(({ label, href }) => [label, href]))).toEqual([
    ["Salidas y cupos", "/admin"],
    ["Programas (MTPE)", "/admin/programas"],
    ["Banners y popups", "/admin/banners"],
    ["Promociones", "/admin/promociones"],
    ["Catálogos Maestros", "/admin/catalogos/paises"],
    ["Automatizaciones", "/admin/automatizaciones"],
  ]);
  for (const { title, items } of CMS_NAVIGATION) {
    expect(html).toContain(`>${title}</`);
    for (const { label, href } of items) expect(html).toMatch(new RegExp(`href="${href}"[^>]*>.*?${label.replace(/[()]/g, "\\$&")}`));
  }
  expect(html).toMatch(/href="\/"[^>]*>.*?Ver sitio público/);
  expect(html).toMatch(/<a [^>]*href="\/admin"[^>]*><img[^>]+alt="Megatravel"/);
});

test.each([
  ["/admin/programas/abc", "/admin/programas"],
  ["/admin/programas", "/admin/programas"],
  ["/admin", "/admin"],
  ["/admin/catalogos/ciudades", "/admin/catalogos/paises"],
  ["/admin/promociones", "/admin/promociones"],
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
  expect(navLinks).toHaveLength(8);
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

test("UX-3 the trail of the program editor is CMS › Programas (MTPE) › Editar programa", () => {
  vi.mocked(usePathname).mockReturnValue("/admin/programas/abc");
  const html = renderToStaticMarkup(<CmsShell canCreate retirementCount={Promise.resolve(0)} user={user} />);
  const trail = html.match(/<nav aria-label="Ruta de navegación".*?<\/nav>/)?.[0] ?? "";

  expect(trail).toMatch(/href="\/admin"[^>]*>CMS<\/a>.*href="\/admin\/programas"[^>]*>Programas \(MTPE\)<\/a>.*aria-current="page"[^>]*>.*Editar programa/);
});

test.each([
  ["/admin", "Salidas y cupos"],
  ["/admin/catalogos/paises", "Catálogos Maestros"],
  ["/admin/automatizaciones", "Automatizaciones"],
])("UX-3 the trail of %s is CMS › %s", (pathname, page) => {
  vi.mocked(usePathname).mockReturnValue(pathname);
  const html = renderToStaticMarkup(<CmsShell canCreate retirementCount={Promise.resolve(0)} user={user} />);
  const trail = html.match(/<nav aria-label="Ruta de navegación".*?<\/nav>/)?.[0] ?? "";

  expect(trail.match(/<a /g)).toHaveLength(1);
  expect(trail).toMatch(new RegExp(`aria-current="page"[^>]*><strong[^>]*>${page}</strong>`));
});

test("D3 the avatar shows the email initials and opens a menu with Cerrar sesión", () => {
  const trail = [{ label: "CMS", href: "/admin" }];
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

test("D1 keeps the global search and shows «Nuevo programa» only with canCreate", () => {
  const allowed = renderToStaticMarkup(<CmsShell canCreate retirementCount={Promise.resolve(0)} user={user} />);
  expect(allowed).toContain('role="search"');
  expect(allowed).toMatch(/href="\/admin\/programas\?nuevo"[^>]*>.*Nuevo programa/);

  const readOnly = renderToStaticMarkup(
    <CmsShell canCreate={false} retirementCount={Promise.resolve(0)} user={{ ...user, role: "ventas" }} />,
  );
  expect(readOnly).toContain('role="search"');
  expect(readOnly).not.toContain("Nuevo programa");
});

test.each([0, 7, 1234])("UX-4 the layout renders the retirement count %i next to Salidas y cupos", async (count) => {
  vi.mocked(retiringSoonCount).mockResolvedValue(count);

  const html = await renderLayout("CMS");

  expect(getCookie).toHaveBeenCalledWith(SESSION_COOKIE);
  expect(userEmail).toHaveBeenCalledWith("user");
  expect(retiringSoonCount).toHaveBeenCalledOnce();
  expect(html).toMatch(new RegExp(`aria-current="page"[^>]*>.*?Salidas y cupos.*?aria-hidden="true">${count}</span><span class="sr-only">${count} salidas próximas a retirarse`));
  expect(html).toContain(user.email);
});

test("R9 the layout keeps the skip link, its destination and the frame tokens", async () => {
  vi.mocked(retiringSoonCount).mockResolvedValue(0);

  const html = await renderLayout("Programa");

  expect(html).toMatch(/href="#contenido-admin"[^>]*>Saltar al contenido/);
  expect(html).toContain('id="contenido-admin" tabindex="-1"');
  expect(html).toMatch(/class="font-dm-sans font-manrope mt-cms /);
});

test("UX-4 announces loading while the retirement count is pending", () => {
  const html = renderToStaticMarkup(sidebar({ retirementCount: new Promise(() => {}) }));

  expect(html).toMatch(/role="status"[^>]*>.*Cargando/);
  expect(html).not.toContain("salidas próximas a retirarse");
});

test("UX-4 offers a local retry when the retirement count fails", async () => {
  vi.mocked(retiringSoonCount).mockRejectedValue(new Error("Private query details"));

  const html = await renderLayout("CMS");

  expect(html).toContain("No se pudo cargar esta sección");
  expect(html).toContain("Reintentar");
  expect(html).not.toContain("Private query details");
  expect(html).not.toContain("salidas próximas a retirarse");
});

test.each([undefined, { value: "invalid-token" }])("UX-4 leaves login without the frame (%j)", async (cookie) => {
  getCookie.mockReturnValue(cookie);
  vi.mocked(validateSessionToken).mockResolvedValue(null);

  const html = await renderLayout("Iniciar sesión");

  expect(html).toContain("<h1>Iniciar sesión</h1>");
  expect(html).not.toContain('id="menu-admin"');
  expect(html).not.toContain("Ruta de navegación");
  expect(retiringSoonCount).not.toHaveBeenCalled();
  expect(userEmail).not.toHaveBeenCalled();
});

test("spec 018 UX2 the shell mounts the Toaster with its polite and alert live regions", () => {
  const html = renderToStaticMarkup(<CmsShell canCreate retirementCount={Promise.resolve(0)} user={user} />);
  expect(html).toMatch(/<div role="status" aria-live="polite">/);
  expect(html).toMatch(/<div role="alert">/);
});
