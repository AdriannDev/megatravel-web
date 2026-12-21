import type { Metadata } from "next";
import { DM_Sans, Manrope } from "next/font/google";
import { cookies } from "next/headers";
import { unstable_rethrow } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { logServerError } from "../../lib/log-server-error";
import CmsShell from "./_shell/shell";

export const metadata = {
  robots: { index: false },
} satisfies Metadata;

// Spec 014 R7: body and heading fonts of the prototype, scoped to the CMS (globals.css `.mt-cms`).
const adminBody = DM_Sans({ subsets: ["latin"], variable: "--font-admin-body" });
const heading = Manrope({ subsets: ["latin"], variable: "--font-heading" });

async function SessionShell() {
  const cookieStore = await cookies();
  const { SESSION_COOKIE, validateSessionToken } = await import("@/lib/auth/session");
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  let session;
  let email;
  try {
    session = await validateSessionToken(token);
    if (!session || session.mustChangePassword) return null;

    const { userEmail } = await import("@/lib/content/board");
    email = (await userEmail(session.userId)) ?? "";
  } catch (error) {
    unstable_rethrow(error);
    return logServerError("SessionShell", error, null);
  }

  const { PERMISSIONS, can } = await import("../../lib/content/permissions");
  // Spec 019 R2: the client shell hides menu entries with the actions the role can do (permissions.ts is server-only).
  const allowed = (Object.keys(PERMISSIONS) as (keyof typeof PERMISSIONS)[]).filter((action) => can(action, session.role));
  // Spec 019 R8: unread notices of this user for the bell and the «Alertas de acción» counter; streamed, never blocking.
  const notices = can("operations.alerts.read", session.role)
    ? import("../../lib/operations/alert-list").then(({ unreadAlerts }) => unreadAlerts(session.userId)).catch((error) => logServerError("unreadAlerts", error, null))
    : undefined;
  return (
    <CmsShell
      user={{ email, role: session.role }}
      allowed={allowed}
      notices={notices}
    />
  );
}

// The frame (grid, canvas, fonts) applies only once SessionShell renders the menu (#menu-admin): /admin/login stays as is.
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`${adminBody.variable} ${heading.variable} mt-cms group/admin has-[#menu-admin]:grid has-[#menu-admin]:min-h-screen has-[#menu-admin]:grid-cols-[var(--mt-sidebar-collapsed-width)_minmax(0,1fr)] has-[#menu-admin]:grid-rows-[auto_1fr] has-[#menu-admin]:bg-mt-canvas has-[#menu-admin]:text-mt-ink sm:has-[#menu-admin]:grid-cols-[auto_minmax(0,1fr)]`}>
      <Suspense fallback={null}>
        <SessionShell />
      </Suspense>
      <div
        id="contenido-admin"
        tabIndex={-1}
        className="min-w-0 col-start-2 row-start-2 group-has-[#menu-admin]/admin:mx-auto group-has-[#menu-admin]/admin:w-full group-has-[#menu-admin]/admin:max-w-[1600px] group-has-[#menu-admin]/admin:py-2 sm:group-has-[#menu-admin]/admin:px-1"
      >
        {children}
      </div>
    </div>
  );
}
