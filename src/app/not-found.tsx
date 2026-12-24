import Link from "next/link";
import { PublicShell } from "../components/public/site-shell";

export default function NotFound() {
  return (
    <PublicShell>
      <div className="grid max-w-lg gap-4 bg-web-surface p-4">
        <h1 className="text-3xl font-semibold text-balance text-web-ink">No encontramos esta página</h1>
        <p className="text-base text-web-muted">Revisa la dirección o busca tu viaje en el catálogo.</p>
        <Link href="/" className="inline-flex min-h-11 items-center justify-center rounded-lg bg-web-brand px-4 py-2 font-semibold text-web-on-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-web-focus sm:justify-self-start">
          Ver catálogo
        </Link>
      </div>
    </PublicShell>
  );
}
