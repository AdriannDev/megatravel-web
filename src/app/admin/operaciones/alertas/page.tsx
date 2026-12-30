import { Suspense } from "react";
import { verifySession } from "../../../../lib/auth/dal";
import { listAlerts } from "../../../../lib/operations/alert-list";
import { logServerError } from "../../../../lib/log-server-error";
import { OPERATIONS_PATH } from "../programas/_programas/catalog";
import { LoadFailed, Loading } from "../programas/_programas/sheet";
import { AlertBoard } from "./_alertas/board";

export default function AlertsPage() {
  return <Suspense fallback={<Loading>Cargando alertas…</Loading>}><AlertsView /></Suspense>;
}

/** Spec 019 §2 «Alertas»: the deadlines of the signed-in user (B3), from today (D8); listAlerts checks `operations.alerts.read`. */
async function AlertsView() {
  const { userId } = await verifySession();
  const alerts = await listAlerts(userId).catch((error) => logServerError("listAlerts", error, null));
  return (
    <main className="grid gap-4 p-4 pb-12 sm:p-6">
      {alerts ? <AlertBoard alerts={alerts} /> : <LoadFailed what="las alertas" href={`${OPERATIONS_PATH}/alertas`} />}
    </main>
  );
}
