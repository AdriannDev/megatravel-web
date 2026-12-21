import Link from "next/link";
import { verifySession } from "../../../lib/auth/dal";
import { can } from "../../../lib/content/permissions";
import { listLibrary } from "../../../lib/media/library";
import { logServerError } from "../../../lib/log-server-error";
import { PageHeader } from "../_ui/page-header";
import { MediaLibrary } from "./_biblioteca/library";

export const instant = false;

/** Spec 010 §2: «Biblioteca Visual». Every role of the CMS reads it (media.read); controls follow R2 and UX5. */
export default async function MediaLibraryPage() {
  const { role } = await verifySession();
  const initial = await listLibrary({}).catch((error) => logServerError("listLibrary", error, null));
  return (
    <main className="grid gap-5 p-4 pb-12 sm:p-6">
      {initial ? <MediaLibrary initial={initial} canWrite={can("media.write", role)} canDelete={can("media.delete", role)} />
        : <>
          <PageHeader eyebrow="Activos Reutilizables Ordenados" title="Biblioteca Visual" id="titulo-biblioteca" />
          <div className="grid justify-items-start gap-2">
            <p role="alert" className="text-sm text-rose-800">No se pudo cargar la Biblioteca Visual.</p>
            <Link href="/admin/medios" className="inline-flex min-h-11 items-center text-sm font-bold text-mt-blue underline">Reintentar</Link>
          </div>
        </>}
    </main>
  );
}
