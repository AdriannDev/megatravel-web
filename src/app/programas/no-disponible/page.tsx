import { notFound } from "next/navigation";
import React, { Suspense } from "react";
import ProgramNotFound from "../[codigo]/not-found";

function NotFoundStatus(): never {
  notFound();
}

/**
 * Spec 004 R16: static target of the proxy rewrite. A shell-level notFound() makes Next 16 send an empty `__next_error__`
 * document (the view only travels in Flight data), so the uniform view is rendered in the shell and notFound() is thrown
 * inside Suspense: the prerender completes with HTTP 404 + noindex and the HTML carries the full view without JavaScript.
 */
export default function UnavailableProgramPage() {
  return <>
    <ProgramNotFound />
    <Suspense fallback={null}><NotFoundStatus /></Suspense>
  </>;
}
