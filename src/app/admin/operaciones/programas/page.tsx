import { Plus } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { verifySession } from "../../../../lib/auth/dal";
import { can } from "../../../../lib/content/permissions";
import { listOperationRows } from "../../../../lib/operations/rows";
import { logServerError } from "../../../../lib/log-server-error";
import { PageHeader } from "../../_ui/page-header";
import { buttonPrimary, buttonSecondary } from "../../_ui/styles";
import { programPath, programSummaries } from "./_programas/catalog";
import { ProgramCatalog } from "./_programas/program-catalog";
import { LoadFailed, Loading } from "./_programas/sheet";

const loading = <Loading>Cargando programas…</Loading>;

export default function ProgramsPage() {
  return <Suspense fallback={loading}><ProgramsView /></Suspense>;
}

/** Spec 019 §2 «Programas»: catalog of the programs with departures from today (D8); programs and departures are born in the CMS (D4). */
async function ProgramsView() {
  const { role } = await verifySession();
  const rows = await listOperationRows().catch((error) => logServerError("listOperationRows", error, null));
  return (
    <main className="grid gap-4 p-4 pb-12 sm:p-6">
      <PageHeader title="Programas" description="Consulta el catálogo del Panel y sus fechas de viaje." actions={<>
        {can("programs.write", role) && <Link href="/admin/programas" className={buttonSecondary}><Plus size={16} aria-hidden="true" /> Nuevo programa en el Panel</Link>}
        {can("departures.write", role) && <Link href="/admin/programas" className={buttonPrimary}><Plus size={16} aria-hidden="true" /> Nueva salida en el Panel</Link>}
      </>} />
      {rows ? <ProgramCatalog programs={programSummaries(rows)} /> : <LoadFailed what="el catálogo de programas" href={programPath()} />}
    </main>
  );
}
