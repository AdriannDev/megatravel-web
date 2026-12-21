import Link from "next/link";
import { Suspense } from "react";
import { verifySession } from "../../../lib/auth/dal";
import { listPrograms } from "../../../lib/content/editor";
import { can } from "../../../lib/content/permissions";
import { logServerError } from "../../../lib/log-server-error";
import { PageHeader } from "../_ui/page-header";
import ProgramList from "./_programas/list";
import NewProgram from "./_programas/new";

const loading = <p role="status" className="min-h-24 rounded-2xl border border-mt-border bg-white p-6 text-sm text-mt-muted">Cargando programas…</p>;

export default function ProgramsPage() {
  return <Suspense fallback={loading}><ProgramsView /></Suspense>;
}

/** Spec 018 §2 «Programas»: the prototype header, filters and cards; actions by role (brechas §5). */
async function ProgramsView() {
  const { role } = await verifySession();
  const canWrite = can("programs.write", role);

  return (
    <main className="grid gap-5 p-4 pb-12 sm:p-6">
      <PageHeader id="titulo-programas" eyebrow="Catálogo Maestro por Código Único" title="Programas (MTPE)" readOnly={!canWrite}
        description="Gestiona la ficha completa de cada programa: itinerario, tablas, opcionales, fotos y salidas en un solo lugar."
        actions={canWrite && <NewProgram />} />
      <Suspense fallback={loading}>
        <Programs canWrite={canWrite} canDelete={role === "administrador"} />
      </Suspense>
    </main>
  );
}

async function Programs({ canWrite, canDelete }: { canWrite: boolean; canDelete: boolean }) {
  const programs = await listPrograms().catch((error) => logServerError("listPrograms", error, null));
  if (!programs) {
    return (
      <p role="alert" className="flex flex-wrap items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-800">
        No se pudo cargar el listado de programas.
        <Link href="/admin/programas" className="inline-flex min-h-11 items-center font-bold underline">Reintentar</Link>
      </p>
    );
  }
  return <ProgramList programs={programs} canWrite={canWrite} canDelete={canDelete} />;
}
