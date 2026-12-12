"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import type { Role } from "@/lib/auth/session";
import { Toaster } from "../_ui/toast";
import AdminTopbar from "./admin-topbar";
import { CMS_FOOTER_LINKS, CMS_NAVIGATION, cmsTrail, focusContent } from "./navigation";
import Sidebar from "./sidebar";

// Spec 014 R7: the prototype frame (sidebar + top bar); the page content stays in #contenido-admin (layout.tsx).
// Spec 018 UX2: the Toaster lives here once, so any screen can call useToast().
// Spec 018 (014 D1): the top bar keeps only the trail and the avatar; search and «Nuevo Programa» live in Programas.
export default function CmsShell({
  retirementCount,
  user,
}: {
  retirementCount: Promise<number | null>;
  user: { email: string; role: Role };
}) {
  const pathname = usePathname();
  const previousPathname = useRef(pathname);
  const { trail, page } = cmsTrail(pathname);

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
      <Sidebar groups={CMS_NAVIGATION} footerLinks={CMS_FOOTER_LINKS} user={user} retirementCount={retirementCount} />
      <AdminTopbar trail={trail} page={page} user={user} />
      <Toaster />
    </>
  );
}
