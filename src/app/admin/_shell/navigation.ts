import {
  ArrowLeft, Bell, BookOpen, Briefcase, ChartNoAxesColumnIncreasing, Globe, Image, LayoutDashboard, Megaphone, Newspaper, Plane, Table2, Tag, Users,
  Settings, Workflow, type LucideIcon,
} from "lucide-react";
import type { Action } from "@/lib/content/permissions";

// Spec 014 UX-2: menu of the CMS frame, in the order and with the icons of the prototype.
// Spec 019 D2: Operations has its own menu (operaciones-next/components/shell.tsx); D10 the shell picks it by pathname.

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  /** exact: only `href`; section: `section` (default `href`) and its subroutes. */
  match: "exact" | "section";
  section?: string;
  /** Another section that also marks this entry (match "section"). */
  also?: string;
  /** Hidden for roles that cannot do this action (spec 019 R2). */
  permission?: Action;
};
export type NavGroup = { title: string; items: NavItem[] };
export type Crumb = { label: string; href: string };

const OPERATIONS = "/admin/operaciones";

export const CMS_NAVIGATION: NavGroup[] = [
  {
    title: "Programas y salidas",
    items: [
      { label: "Salidas y cupos", href: "/admin", icon: LayoutDashboard, match: "exact" },
      { label: "Programas (MTPE)", href: "/admin/programas", icon: Briefcase, match: "section" },
    ],
  },
  {
    title: "Contenido público",
    items: [
      { label: "Banners y popups", href: "/admin/banners", icon: Megaphone, match: "section" },
      { label: "Promociones", href: "/admin/promociones", icon: Tag, match: "section" },
      // Spec 010 §2: prototype `Sidebar.tsx:29-30, 66-75`.
      { label: "Blog de portada", href: "/admin/mega-blog", icon: Newspaper, match: "section" },
    ],
  },
  {
    title: "Recursos y configuración",
    items: [
      { label: "Biblioteca multimedia", href: "/admin/medios", icon: Image, match: "section" },
      { label: "Catálogos Maestros", href: "/admin/catalogos/paises", icon: BookOpen, match: "section", section: "/admin/catalogos" },
      { label: "Administración", href: "/admin/administracion", icon: Settings, match: "section", permission: "audit.read" },
      { label: "Automatizaciones", href: "/admin/automatizaciones", icon: Workflow, match: "section" },
    ],
  },
];

export const CMS_FOOTER_LINKS: NavItem[] = [
  { label: "Operaciones", href: OPERATIONS, icon: Workflow, match: "exact" },
  { label: "Ver sitio público", href: "/", icon: Globe, match: "exact" },
];

export const OPERATIONS_NAVIGATION: NavGroup[] = [
  {
    title: "Operaciones",
    items: [
      { label: "Dashboard", href: OPERATIONS, icon: LayoutDashboard, match: "exact" },
      { label: "Consolidado", href: `${OPERATIONS}/consolidado`, icon: Table2, match: "section" },
      { label: "Programas", href: `${OPERATIONS}/programas`, icon: Plane, match: "section" },
      // As in the prototype, a departure detail belongs to Reservas.
      { label: "Reservas", href: `${OPERATIONS}/reservas`, icon: Users, match: "section", also: `${OPERATIONS}/salidas`, permission: "bookings.view" },
      { label: "Alertas de acción", href: `${OPERATIONS}/alertas`, icon: Bell, match: "section" },
      { label: "Venta de sillas", href: `${OPERATIONS}/ventas`, icon: ChartNoAxesColumnIncreasing, match: "section" },
    ],
  },
];

export const OPERATIONS_FOOTER_LINKS: NavItem[] = [
  { label: "Volver al Panel", href: "/admin", icon: ArrowLeft, match: "exact" },
];

/** D10: `/admin/operaciones` and its subroutes use the Operations frame. */
export function isOperationsPath(pathname: string) {
  return pathname === OPERATIONS || pathname.startsWith(`${OPERATIONS}/`);
}

/** R2: drops the entries the user cannot open; `allowed` comes from the server (permissions.ts is server-only). */
export function navigationFor(groups: NavGroup[], allowed: readonly Action[]): NavGroup[] {
  return groups.map((group) => ({ ...group, items: group.items.filter(({ permission }) => !permission || allowed.includes(permission)) }));
}

const within = (pathname: string, section: string) => pathname === section || pathname.startsWith(`${section}/`);

export function isActive({ href, match, section = href, also }: NavItem, pathname: string) {
  if (match === "exact") return pathname === href;
  return within(pathname, section) || (also !== undefined && within(pathname, also));
}

/** UX-3: `CMS › [parent section] › current page`. */
export function cmsTrail(pathname: string): { trail: Crumb[]; page: string } {
  const root = { label: "Panel", href: "/admin" };
  const item = CMS_NAVIGATION.flatMap(({ items }) => items).find((entry) => isActive(entry, pathname));
  if (!item) return { trail: [], page: root.label };
  if (item.href === "/admin/programas" && pathname !== item.href) {
    return { trail: [root, { label: item.label, href: item.href }], page: "Editar programa" };
  }
  return { trail: [root], page: item.label };
}

/** D2: `CMS › Operaciones › current page`. */
export function operationsTrail(pathname: string, showPanel = true): { trail: Crumb[]; page: string } {
  const item = OPERATIONS_NAVIGATION.flatMap(({ items }) => items).find((entry) => isActive(entry, pathname));
  const trail = [{ label: "Operaciones", href: OPERATIONS }];
  if (showPanel) trail.unshift({ label: "Panel", href: "/admin" });
  return { trail, page: item?.label ?? "Dashboard" };
}

/** Moves focus to the page heading (or the content) after navigation and from the skip link. */
export function focusContent() {
  const content = document.getElementById("contenido-admin");
  const heading = content?.querySelector("h1");
  if (heading && !heading.hasAttribute("tabindex")) heading.tabIndex = -1;
  (heading ?? content)?.focus();
}
