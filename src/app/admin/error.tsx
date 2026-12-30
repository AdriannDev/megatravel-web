"use client";

import Link from "next/link";
import { PageHeader } from "./_ui/page-header";
import { buttonPrimary, buttonSecondary } from "./_ui/styles";

export default function AdminError({ retry }: { retry: () => void }) {
  return (
    <main className="grid gap-5 p-6 font-sans text-mt-ink">
      <PageHeader
        title="No pudimos cargar esta sección"
        description="Inténtalo de nuevo en unos segundos o vuelve al inicio del Panel."
      />
      <div className="flex flex-wrap gap-2">
        <button type="button" className={buttonPrimary} onClick={() => retry()}>Reintentar</button>
        <Link href="/admin" className={buttonSecondary}>Volver al Panel</Link>
      </div>
    </main>
  );
}
