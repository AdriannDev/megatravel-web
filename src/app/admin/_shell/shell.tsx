"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import type { Role } from "@/lib/auth/session";
import type { Action } from "@/lib/content/permissions";
import { Toaster } from "../_ui/toast";
import { markAlertsReadAction } from "../operaciones/actions";
import NoticeBell, { type UnreadAlerts } from "../operaciones/_shell/notice-bell";
import AdminTopbar from "./admin-topbar";
import {
  CMS_FOOTER_LINKS, CMS_NAVIGATION, OPERATIONS_FOOTER_LINKS, OPERATIONS_NAVIGATION, cmsTrail, focusContent, isOperationsPath, navigationFor,
  operationsTrail,
} from "./navigation";
import Sidebar from "./sidebar";

// Spec 014 R7: the prototype frame (sidebar + top bar); the page content stays in #contenido-admin (layout.tsx).
// Spec 018 UX2: the Toaster lives here once, so any screen can call useToast().
// Spec 018 (014 D1): the top bar keeps only the trail and the avatar; search and «Nuevo Programa» live in Programas.
// Spec 019 D2/D10: under /admin/operaciones the same frame shows the Operations menu and trail; the bell is in both, as in the prototype.
export default function CmsShell({
  user,
  allowed,
  notices,
}: {
  user: { email: string; role: Role };
  /** Actions the user can do (permissions.ts is server-only), to hide menu entries (019 R2). */
  allowed: readonly Action[];
  /** Unread alerts of the user (019 R8); without it there is no bell. */
  notices?: Promise<UnreadAlerts | null>;
}) {
  const pathname = usePathname();
  const previousPathname = useRef(pathname);
  const operations = isOperationsPath(pathname);
  const showPanel = user.role !== "reservas" && user.role !== "ventas";
  const { trail, page } = operations ? operationsTrail(pathname, showPanel) : cmsTrail(pathname);

  useEffect(() => {
    if (previousPathname.current === pathname) return;
    previousPathname.current = pathname;
    focusContent();
  }, [pathname]);

  return (
    <>
      <div className="absolute z-50">
        <a
          href="#contenido-admin"
          className="sr-only min-h-11 min-w-11 rounded-lg bg-white p-4 font-semibold text-mt-blue underline focus:not-sr-only focus:inline-flex focus:items-center"
          onClick={(event) => {
            event.preventDefault();
            focusContent();
          }}
        >
          Saltar al contenido
        </a>
      </div>
      {operations ? (
        <Sidebar
          groups={navigationFor(OPERATIONS_NAVIGATION, allowed)}
          footerLinks={showPanel ? OPERATIONS_FOOTER_LINKS : []}
          user={user}
          alerts={notices}
          label="Operaciones"
          home="/admin/operaciones"
        />
      ) : (
        <Sidebar groups={navigationFor(CMS_NAVIGATION, allowed)} footerLinks={CMS_FOOTER_LINKS} user={user} />
      )}
      <AdminTopbar
        trail={trail}
        page={page}
        user={user}
        actions={notices && <NoticeBell notices={notices} markRead={markAlertsReadAction} />}
      />
      <Toaster />
    </>
  );
}
