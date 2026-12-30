import Link from "next/link";
import React from "react";
import { PublicShell } from "../../../components/public/site-shell";

export default function ProgramNotFound() {
  return <PublicShell>
    <div className="grid max-w-lg gap-4 bg-web-surface p-4">
      <h1 tabIndex={-1} className="text-3xl font-semibold text-web-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-web-focus">
        Programa no disponible
      </h1>
      <p className="text-base text-web-muted">No encontramos este programa con salidas disponibles. Puedes consultar otros viajes en el catálogo.</p>
      <Link href="/" className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg bg-web-brand px-4 py-2 text-center font-semibold text-web-on-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-web-focus sm:justify-self-start">
        Ver programas disponibles
      </Link>
    </div>
  </PublicShell>;
}
