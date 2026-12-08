"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, use, useEffect, useRef, useState } from "react";
import { logout } from "../login/actions";
import TopBar from "./top-bar";

const navigation = [
  { label: "Inicio", href: "/admin", section: "/admin" },
  { label: "Programas", href: "/admin/programas", section: "/admin/programas" },
  { label: "Catálogos", href: "/admin/catalogos/paises", section: "/admin/catalogos" },
  { label: "Promociones", href: "/admin/promociones", section: "/admin/promociones" },
  { label: "Banners y popups", href: "/admin/banners", section: "/admin/banners" },
  { label: "Automatizaciones", href: "/admin/automatizaciones", section: "/admin/automatizaciones" },
] as const;

const navControl =
  "flex min-h-11 min-w-11 items-center gap-2 rounded-lg px-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cms-focus";

function focusContent() {
  const content = document.getElementById("contenido-admin");
  const heading = content?.querySelector("h1");
  if (heading && !heading.hasAttribute("tabindex")) heading.tabIndex = -1;
  (heading ?? content)?.focus();
}

function RetirementBadge({ count }: { count: Promise<number | null> }) {
  const value = use(count);
  const router = useRouter();

  if (value === null) {
    return (
      <div className="text-sm text-cms-muted">
        <p role="status">No se pudo cargar esta sección</p>
        <button type="button" className={navControl} onClick={() => router.refresh()}>
          Reintentar
        </button>
      </div>
    );
  }

  return (
    <span className="min-w-6 rounded-lg bg-cms-page px-2 text-center text-sm font-semibold text-cms-warning">
      <span aria-hidden="true">{value}</span>
      <span className="sr-only">{`${value} salidas próximas a retirarse`}</span>
    </span>
  );
}

export default function CmsShell({
  canCreate,
  retirementCount,
}: {
  canCreate: boolean;
  retirementCount: Promise<number | null>;
}) {
  const pathname = usePathname();
  const previousPathname = useRef(pathname);
  const menuToggle = useRef<HTMLButtonElement>(null);
  const [openForPath, setOpenForPath] = useState<string | null>(null);
  const menuOpen = openForPath === pathname;

  useEffect(() => {
    if (previousPathname.current === pathname) return;
    previousPathname.current = pathname;
    focusContent();
  }, [pathname]);

  return (
    <>
      <div className="absolute z-10">
        <a
          href="#contenido-admin"
          className="sr-only min-h-11 min-w-11 rounded-lg bg-cms-surface p-4 underline focus:not-sr-only focus:inline-flex focus:items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cms-focus"
          onClick={(event) => {
            event.preventDefault();
            focusContent();
          }}
        >
          Saltar al contenido
        </a>
      </div>
      <div className="min-w-0 bg-cms-surface px-4 pt-4 xl:row-span-2 xl:border-r xl:border-cms-border">
        <button
          type="button"
          className={`${navControl} xl:hidden`}
          ref={menuToggle}
          aria-expanded={menuOpen}
          aria-controls="menu-admin"
          onClick={() => setOpenForPath(menuOpen ? null : pathname)}
        >
          {menuOpen ? "Cerrar menú" : "Abrir menú"}
        </button>
        <nav
          id="menu-admin"
          aria-label="Menú del CMS"
          className={menuOpen ? "block" : "hidden xl:block"}
          onKeyDown={(event) => {
            if (event.key !== "Escape" || !menuOpen) return;
            setOpenForPath(null);
            menuToggle.current?.focus();
          }}
        >
          <ul className="grid gap-2">
            {navigation.map(({ label, href, section }) => {
              const inSection = pathname === section ||
                (section !== "/admin" && pathname.startsWith(`${section}/`));

              return (
                <li key={href} className="flex flex-wrap items-center gap-2">
                  <Link
                    href={href}
                    className={inSection ? `${navControl} bg-cms-page font-semibold` : navControl}
                    aria-current={pathname === href ? "page" : inSection ? "true" : undefined}
                    onNavigate={() => {
                      setOpenForPath(null);
                      if (pathname === href) focusContent();
                    }}
                  >
                    {label}
                  </Link>
                  {href === "/admin" && (
                    <Suspense
                      fallback={
                        <span role="status" className="min-w-6 rounded-lg bg-cms-page px-2 text-sm">
                          <span className="invisible" aria-hidden="true">0</span>
                          <span className="sr-only">Cargando</span>
                        </span>
                      }
                    >
                      <RetirementBadge count={retirementCount} />
                    </Suspense>
                  )}
                </li>
              );
            })}
          </ul>
          <form action={logout} className="mt-4">
            <button type="submit" className={navControl}>Cerrar sesión</button>
          </form>
        </nav>
      </div>
      <TopBar canCreate={canCreate} />
    </>
  );
}
