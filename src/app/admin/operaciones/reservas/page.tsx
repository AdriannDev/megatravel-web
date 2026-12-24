import { redirect } from "next/navigation";
import { Suspense } from "react";
import { verifySession } from "../../../../lib/auth/dal";
import { can } from "../../../../lib/content/permissions";
import { listOperationRows } from "../../../../lib/operations/rows";
import { logServerError } from "../../../../lib/log-server-error";
import { PageHeader } from "../../_ui/page-header";
import { OPERATIONS_PATH } from "../programas/_programas/catalog";
import { LoadFailed, Loading } from "../programas/_programas/sheet";
import { BookingSearch } from "./_reservas/booking-search";
import { bookingRows } from "./_reservas/rows";

export default function BookingsPage() {
  return <Suspense fallback={<Loading>Cargando reservas…</Loading>}><BookingsView /></Suspense>;
}

/** Spec 019 §2 «Reservas»: hidden and rejected without `bookings.view` (Marketing, R2) before any read. */
async function BookingsView() {
  const { role } = await verifySession();
  if (!can("bookings.view", role)) redirect(OPERATIONS_PATH);
  const rows = await listOperationRows().catch((error) => logServerError("listOperationRows", error, null));
  return (
    <main className="grid gap-4 p-4 pb-12 sm:p-6">
      <PageHeader title="Reservas" description="Consulta las salidas con reservas ingresadas y abre su lista de pasajeros." />
      {rows ? <BookingSearch rows={bookingRows(rows)} /> : <LoadFailed what="las salidas con reservas" href={`${OPERATIONS_PATH}/reservas`} />}
    </main>
  );
}
