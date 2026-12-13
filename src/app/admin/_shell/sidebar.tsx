"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, use, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import type { Role } from "@/lib/auth/session";
import { focusContent, isActive, type NavGroup, type NavItem } from "./navigation";
import { roleLabel } from "./role-label";

// Spec 014 UX-2, from cms-prototipo/src/components/layout/Sidebar.tsx.
// Spec 019 D2: the same rail carries the Operations menu (operaciones-next/components/shell.tsx).

const NARROW = "(max-width: 639px)";

function subscribeNarrow(onChange: () => void) {
  const query = window.matchMedia(NARROW);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** The user's choice holds until the viewport crosses 640 px, as in the prototype. */
type Choice = { narrow: boolean; collapsed: boolean };

const entry =
  "flex min-h-11 w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-[13.5px] font-semibold transition mt-folded:justify-center mt-folded:px-0";
const pill = "shrink-0 rounded-full bg-mt-orange-soft px-2 py-0.5 text-[11px] font-bold leading-4 text-mt-orange-ink tabular-nums mt-folded:hidden";

function RetirementBadge({ count }: { count: Promise<number | null> }) {
  const value = use(count);
  if (value === null) return null;
  return (
    <span className={pill}>
      <span aria-hidden="true">{value}</span>
      <span className="sr-only">{`${value} salidas próximas a retirarse`}</span>
    </span>
  );
}

/** D2: urgent (black + red) unread alerts next to «Alertas de acción»; hidden at 0, as in the prototype. */
function AlertsBadge({ alerts }: { alerts: Promise<{ urgentCount: number } | null> }) {
  const value = use(alerts)?.urgentCount ?? 0;
  if (value === 0) return null;
  return (
    <span className={pill}>
      <span aria-hidden="true">{value}</span>
      <span className="sr-only">{`${value} alertas prioritarias`}</span>
    </span>
  );
}

const loadingPill = (
  <span role="status" className={pill}>
    <span className="invisible" aria-hidden="true">0</span>
    <span className="sr-only">Cargando</span>
  </span>
);

function RetirementError({ count }: { count: Promise<number | null> }) {
  const value = use(count);
  const router = useRouter();
  if (value !== null) return null;
  return (
    <div className="px-2.5 pb-1 text-[11.5px] text-mt-muted mt-folded:hidden">
      <p role="status">No se pudo cargar esta sección</p>
      <button
        type="button"
        className="min-h-11 font-semibold text-mt-blue underline-offset-2 hover:underline"
        onClick={() => router.refresh()}
      >
        Reintentar
      </button>
    </div>
  );
}

export default function Sidebar({
  groups,
  footerLinks,
  user,
  retirementCount,
  alerts,
  label = "Secciones del CMS",
  home = "/admin",
}: {
  groups: NavGroup[];
  footerLinks: NavItem[];
  user: { email: string; role: Role };
  retirementCount?: Promise<number | null>;
  /** Spec 019: unread alerts of the user, for the «Alertas de acción» counter. */
  alerts?: Promise<{ urgentCount: number } | null>;
  label?: string;
  home?: string;
}) {
  const pathname = usePathname();
  const toggle = useRef<HTMLButtonElement>(null);
  const narrow = useSyncExternalStore(subscribeNarrow, () => window.matchMedia(NARROW).matches, () => null);
  const [choice, setChoice] = useState<Choice | null>(null);
  // null until the client knows the viewport: CSS folds the menu below 640 px (data-sidebar="auto").
  const collapsed = narrow === null ? null : choice?.narrow === narrow ? choice.collapsed : narrow;
  const setCollapsed = (value: boolean) => {
    if (narrow !== null) setChoice({ narrow, collapsed: value });
  };

  const badgeFor = (href: string): ReactNode => {
    if (href === "/admin" && retirementCount) {
      return <Suspense fallback={loadingPill}><RetirementBadge count={retirementCount} /></Suspense>;
    }
    if (href === "/admin/operaciones/alertas" && alerts) {
      return <Suspense fallback={null}><AlertsBadge alerts={alerts} /></Suspense>;
    }
    return null;
  };

  const navLink = (item: NavItem, badge?: ReactNode) => {
    const active = isActive(item, pathname);
    const Icon = item.icon;
    return (
      <Link
        href={item.href}
        aria-current={active ? "page" : undefined}
        aria-label={collapsed === false ? undefined : item.label}
        title={collapsed ? item.label : undefined}
        className={`${entry} ${active ? "bg-mt-blue-soft text-mt-blue" : "text-mt-secondary hover:bg-mt-canvas hover:text-mt-blue"}`}
        onNavigate={() => {
          if (narrow) setCollapsed(true);
          if (pathname === item.href) focusContent();
        }}
      >
        <Icon aria-hidden="true" className={`size-[18px] shrink-0 ${active ? "text-mt-blue" : "text-mt-muted"}`} />
        <span className="flex-1 truncate text-left mt-folded:hidden">{item.label}</span>
        {badge}
      </Link>
    );
  };

  return (
    <aside
      id="menu-admin"
      data-sidebar={collapsed === null ? "auto" : collapsed ? "collapsed" : "expanded"}
      className="relative col-start-1 row-span-2 row-start-1 flex w-(--mt-sidebar-width) shrink-0 select-none flex-col border-r border-mt-border bg-white transition-all duration-200 mt-folded:w-(--mt-sidebar-collapsed-width) max-sm:data-[sidebar=expanded]:fixed max-sm:data-[sidebar=expanded]:inset-y-0 max-sm:data-[sidebar=expanded]:left-0 max-sm:data-[sidebar=expanded]:z-40 max-sm:data-[sidebar=expanded]:shadow-[8px_0_25px_#152d4922]"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || collapsed !== false || !narrow) return;
        setCollapsed(true);
        toggle.current?.focus();
      }}
    >
      <div className="flex h-16 items-center justify-between border-b border-mt-border px-4">
        <Link
          href={home}
          aria-label={collapsed === false ? undefined : "Megatravel"}
          title={collapsed ? "Megatravel CMS" : undefined}
          className="flex items-center gap-2.5 rounded-lg mt-folded:mx-auto"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- static brand assets, as in the prototype */}
          <img src="/megatravel-logo.png" alt="Megatravel" className="h-9 w-auto object-contain mt-folded:hidden" />
          {/* eslint-disable-next-line @next/next/no-img-element -- static brand assets, as in the prototype */}
          <img src="/favicon-megatravel.png" alt="Megatravel" className="hidden size-8 rounded-lg object-contain mt-folded:block" />
        </Link>
      </div>

      <div className="absolute right-4 top-[18px] mt-folded:static mt-folded:flex mt-folded:justify-center mt-folded:pt-2">
        <button
          type="button"
          ref={toggle}
          aria-expanded={collapsed !== true}
          aria-controls="menu-admin"
          aria-label={collapsed ? "Expandir menú" : "Contraer menú"}
          title={collapsed ? "Expandir menú" : "Contraer menú"}
          className="relative block rounded-lg p-1.5 text-mt-muted transition before:absolute before:-inset-2 before:content-[''] hover:bg-mt-blue-soft hover:text-mt-blue"
          onClick={() => setCollapsed(collapsed !== true)}
        >
          <ChevronLeft aria-hidden="true" className="size-4 mt-folded:hidden" />
          <ChevronRight aria-hidden="true" className="hidden size-4 mt-folded:block" />
        </button>
      </div>

      <nav aria-label={label} className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {groups.map(({ title, items }) => (
          <div key={title}>
            <p className="mb-2 px-2.5 text-[10px] font-bold uppercase tracking-[0.12em] text-mt-muted mt-folded:hidden">
              {title}
            </p>
            <ul className="space-y-1">
              {items.map((item) => (
                <li key={item.href}>
                  {navLink(item, badgeFor(item.href))}
                  {item.href === "/admin" && retirementCount && (
                    <Suspense fallback={null}>
                      <RetirementError count={retirementCount} />
                    </Suspense>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
        <ul className="space-y-1 border-t border-mt-border pt-3">
          {footerLinks.map((item) => <li key={item.href}>{navLink(item)}</li>)}
        </ul>
      </nav>

      <div className="border-t border-mt-border px-4 py-3 text-[11.5px] text-mt-muted">
        <div className="flex items-center justify-between gap-2 mt-folded:justify-center">
          <div className="min-w-0 mt-folded:hidden">
            <p className="truncate font-bold text-mt-ink">{user.email}</p>
            <p className="text-[11px] text-mt-muted">{roleLabel(user.role)}</p>
          </div>
          <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full bg-emerald-500 ring-4 ring-emerald-50 mt-folded:ring-0" />
        </div>
      </div>
    </aside>
  );
}
