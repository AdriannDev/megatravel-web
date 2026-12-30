"use client";

import Link from "next/link";
import { PublicShell } from "../components/public/site-shell";

export default function PublicError({ retry }: { retry: () => void }) {
  return (
    <PublicShell>
      <div className="grid max-w-lg gap-4 bg-web-surface p-4">
        <h1 className="text-3xl font-semibold text-balance text-web-ink">No pudimos cargar la página</h1>
        <p className="text-base text-web-muted">Inténtalo de nuevo en unos segundos o vuelve al inicio.</p>
        <div className="grid gap-2 sm:flex sm:flex-wrap sm:gap-4">
          <button type="button" onClick={() => retry()}
            className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-lg bg-web-brand px-4 py-2 font-semibold text-web-on-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-web-focus">
            Reintentar
          </button>
          <Link href="/" className="inline-flex min-h-11 items-center justify-center rounded-lg px-4 py-2 font-semibold text-web-brand underline underline-offset-4 hover:decoration-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-web-focus">
            Volver al inicio
          </Link>
        </div>
      </div>
    </PublicShell>
  );
}
