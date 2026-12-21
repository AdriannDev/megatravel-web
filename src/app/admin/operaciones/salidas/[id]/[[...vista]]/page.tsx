import { notFound, redirect } from "next/navigation";
import { Suspense, type ComponentType } from "react";
import { verifySession } from "../../../../../../lib/auth/dal";
import type { Role } from "../../../../../../lib/auth/session";
import { can } from "../../../../../../lib/content/permissions";
import { departureDetail } from "../../../../../../lib/operations/detail";
import { logServerError } from "../../../../../../lib/log-server-error";
import { LoadFailed, Loading } from "../../../programas/_programas/sheet";
import { DepartureFrame, PRIVATE_VIEWS, type FichaViewProps } from "./_ficha/frame";
import { detailPath, VIEWS, type FichaView } from "./_ficha/paths";
import { CancelledView } from "./_ficha/views/cancelled";
import { DataView } from "./_ficha/views/data";
import { DeadlinesView } from "./_ficha/views/deadlines";
import { MovementsView } from "./_ficha/views/movements";
import { NotesView } from "./_ficha/views/notes";
import { PassengersView } from "./_ficha/views/passengers";

// Dynamic on purpose: the session decides what is read and attachment URLs are signed per request (R7, Review Focus 5).
export const instant = false;

type Params = Promise<{ id: string; vista?: string[] }>;

const RENDERERS: Record<FichaView, ComponentType<FichaViewProps>> = {
  pasajeros: PassengersView, anulados: CancelledView, notas: NotesView, movimientos: MovementsView, datos: DataView, plazos: DeadlinesView,
};
const isView = (value: string): value is FichaView => (VIEWS as readonly string[]).includes(value);

/**
 * Spec 019 «Ficha de salida» (`/salidas/[id]/[[...vista]]`, D7): Pasajeros by default, Datos for Marketing. Without `bookings.view`
 * private tabs redirect to Datos before any read (R2). Past departures open by URL too (D8).
 */
export default async function DepartureDetailPage({ params }: { params: Params }) {
  const [{ id, vista = [] }, { role }] = await Promise.all([params, verifySession()]);
  const bookings = can("bookings.view", role);
  const view = vista[0] ?? (bookings ? "pasajeros" : "datos");
  if (vista.length > 1 || !isView(view)) notFound();
  if (!bookings && PRIVATE_VIEWS.includes(view)) redirect(detailPath(id, "datos"));
  return (
    <main className="grid min-w-0 gap-4 p-4 pb-12 sm:p-6">
      <Suspense fallback={<Loading>Cargando salida…</Loading>}>
        <Detail id={id} view={view} role={role} />
      </Suspense>
    </main>
  );
}

async function Detail({ id, view, role }: { id: string; view: FichaView; role: Role }) {
  const detail = await departureDetail(id).catch((error) => logServerError("departureDetail", error, undefined));
  if (detail === undefined) return <LoadFailed what="la salida" href={detailPath(id)} />;
  if (!detail) notFound();
  const Render = RENDERERS[view];
  return <DepartureFrame detail={detail} view={view} role={role}><Render detail={detail} role={role} /></DepartureFrame>;
}
