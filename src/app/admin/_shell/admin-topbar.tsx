"use client";

import { ChevronRight, LogOut } from "lucide-react";
import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import type { Role } from "@/lib/auth/session";
import { logout } from "../login/actions";
import type { Crumb } from "./navigation";
import { roleLabel } from "./role-label";

// Spec 014 UX-3, from cms-prototipo/src/components/layout/AdminTopbar.tsx and admin-topbar.css.

/** D3: "ana.perez@…" → "AP"; a single word gives its first two letters. */
function initials(email: string) {
  const words = email.split("@")[0].split(/[._+-]+/).filter(Boolean);
  const letters = words.length > 1 ? words[0][0] + words[1][0] : (words[0] ?? email).slice(0, 2);
  return letters.toUpperCase();
}

function UserMenu({ email, role }: { email: string; role: Role }) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);

  return (
    <div
      className="relative"
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !open) return;
        setOpen(false);
        button.current?.focus();
      }}
    >
      <button
        type="button"
        ref={button}
        aria-expanded={open}
        aria-controls="menu-usuario"
        className="flex min-h-11 items-center gap-3 rounded-xl px-1 hover:text-mt-blue-dark"
        onClick={() => setOpen(!open)}
      >
        <span
          aria-hidden="true"
          className="grid size-8 shrink-0 place-items-center rounded-full bg-mt-blue-soft text-[11px] font-[760] text-mt-blue-dark"
        >
          {initials(email)}
        </span>
        <strong className="max-w-56 truncate text-xs/normal max-lg:sr-only"><span className="sr-only">Cuenta de </span>{email}</strong>
      </button>
      {open && (
        <div
          id="menu-usuario"
          className="absolute right-0 top-[calc(100%+5px)] z-40 w-64 max-w-[calc(100vw-24px)] rounded-[10px] border border-mt-border bg-white p-1.5 shadow-[0_8px_28px_#0a264627]"
        >
          <div className="border-b border-mt-border px-2.5 pt-1.5 pb-2.5">
            <p className="truncate text-xs font-bold text-mt-ink">{email}</p>
            <p className="text-[11px] text-mt-muted">{roleLabel(role)}</p>
          </div>
          <form action={logout} className="pt-1.5">
            <button
              type="submit"
              className="flex min-h-11 w-full items-center gap-2.5 rounded-lg px-2.5 text-[13px] font-semibold text-mt-secondary transition hover:bg-mt-canvas hover:text-mt-blue"
            >
              <LogOut aria-hidden="true" className="size-4 text-mt-muted" />
              Cerrar sesión
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export default function AdminTopbar({
  trail,
  page,
  actions,
  user,
}: {
  trail: Crumb[];
  page: string;
  actions?: ReactNode;
  user: { email: string; role: Role };
}) {
  return (
    <header className="sticky top-0 z-30 col-start-2 row-start-1 flex min-h-16 min-w-0 flex-wrap items-center justify-between gap-x-2 gap-y-1.5 border-b border-mt-border bg-white px-5 py-[7px] text-[13px]/normal text-mt-ink max-sm:px-3">
      <nav aria-label="Ruta de navegación" className="min-w-0 text-xs/normal text-mt-muted">
        <ol className="flex flex-wrap items-center gap-1.5">
          {trail.map(({ label, href }) => (
            <li key={href} className="flex items-center gap-1.5">
              <Link href={href} className="relative before:absolute before:-inset-x-2.5 before:-inset-y-[13px] before:content-[''] hover:text-mt-blue-dark hover:underline">{label}</Link>
              <ChevronRight size={13} aria-hidden="true" />
            </li>
          ))}
          <li aria-current="page" className="flex items-center gap-1.5"><strong className="text-mt-ink">{page}</strong></li>
        </ol>
      </nav>
      <div className="flex min-w-0 items-center gap-3 max-sm:w-full max-sm:justify-end">
        {actions}
        <UserMenu email={user.email} role={user.role} />
      </div>
    </header>
  );
}
