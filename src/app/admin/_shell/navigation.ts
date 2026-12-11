import { BookOpen, Briefcase, Globe, LayoutDashboard, Megaphone, Tag, Workflow, type LucideIcon } from "lucide-react";

// Spec 014 UX-2: menu of the CMS frame, in the order and with the icons of the prototype.

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  /** exact: only `href`; section: `section` (default `href`) and its subroutes. */
  match: "exact" | "section";
  section?: string;
};
export type NavGroup = { title: string; items: NavItem[] };
export type Crumb = { label: string; href: string };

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
    ],
  },
  {
    title: "Recursos y configuración",
    items: [
      { label: "Catálogos Maestros", href: "/admin/catalogos/paises", icon: BookOpen, match: "section", section: "/admin/catalogos" },
      { label: "Automatizaciones", href: "/admin/automatizaciones", icon: Workflow, match: "section" },
    ],
  },
];

export const CMS_FOOTER_LINKS: NavItem[] = [
  { label: "Ver sitio público", href: "/", icon: Globe, match: "exact" },
];

export function isActive({ href, match, section = href }: NavItem, pathname: string) {
  if (match === "exact") return pathname === href;
  return pathname === section || pathname.startsWith(`${section}/`);
}

/** UX-3: `CMS › [parent section] › current page`. */
export function cmsTrail(pathname: string): { trail: Crumb[]; page: string } {
  const root = { label: "CMS", href: "/admin" };
  const item = CMS_NAVIGATION.flatMap(({ items }) => items).find((entry) => isActive(entry, pathname));
  if (!item) return { trail: [], page: root.label };
  if (item.href === "/admin/programas" && pathname !== item.href) {
    return { trail: [root, { label: item.label, href: item.href }], page: "Editar programa" };
  }
  return { trail: [root], page: item.label };
}

/** Moves focus to the page heading (or the content) after navigation and from the skip link. */
export function focusContent() {
  const content = document.getElementById("contenido-admin");
  const heading = content?.querySelector("h1");
  if (heading && !heading.hasAttribute("tabindex")) heading.tabIndex = -1;
  (heading ?? content)?.focus();
}
