"use client";

import React from "react";
import { PublicShell } from "../../../components/public/site-shell";

export default function ProgramError({ retry }: { retry: () => void }) {
  return <PublicShell>
    <div className="grid max-w-lg gap-4 bg-web-surface p-4">
      <h1 className="text-3xl font-semibold text-web-ink">No pudimos cargar el programa</h1>
      <button type="button" onClick={() => retry()}
        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg bg-web-brand px-4 py-2 text-center font-semibold text-web-on-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-web-focus sm:justify-self-start">
        Reintentar
      </button>
    </div>
  </PublicShell>;
}
