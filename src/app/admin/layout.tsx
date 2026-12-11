import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Suspense, type ReactNode } from "react";
import { can } from "../../lib/content/permissions";
import CmsShell from "./_shell/shell";

export const metadata = {
  robots: { index: false },
} satisfies Metadata;

async function SessionShell() {
  const cookieStore = await cookies();
  const { SESSION_COOKIE, validateSessionToken } = await import("@/lib/auth/session");
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await validateSessionToken(token);
  if (!session) return null;

  const { retiringSoonCount } = await import("@/lib/content/board");
  return (
    <CmsShell
      canCreate={can("programs.write", session.role)}
      retirementCount={retiringSoonCount().catch(() => null)}
    />
  );
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="has-[#menu-admin]:min-h-screen has-[#menu-admin]:bg-cms-page has-[#menu-admin]:font-sans has-[#menu-admin]:text-cms-ink xl:grid xl:grid-cols-[auto_minmax(0,1fr)] xl:grid-rows-[auto_1fr]">
      <Suspense fallback={null}>
        <SessionShell />
      </Suspense>
      <div id="contenido-admin" tabIndex={-1} className="min-w-0 xl:col-start-2 xl:row-start-2">
        {children}
      </div>
    </div>
  );
}
