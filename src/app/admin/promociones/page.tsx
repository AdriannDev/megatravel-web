import { Suspense } from "react";
import { verifySession } from "../../../lib/auth/dal";
import { can } from "../../../lib/content/permissions";
import { listPromotions } from "../../../lib/content/promotions";
import { logServerError } from "../../../lib/log-server-error";
import { PageHeader } from "../_ui/page-header";
import PromotionEditor from "./_promociones/editor";

export const instant = false;

export default async function PromotionsPage() {
  const { role } = await verifySession();
  const canWrite = can("promotions.write", role);
  return (
    <main className="grid gap-5 p-4 pb-12 sm:p-6">
      <PageHeader eyebrow="Campañas Comerciales" title="Promociones" id="titulo-promociones" readOnly={!canWrite}
        description="Crea etiquetas públicas (Flash Sale, Cyber Travel, etc.) asignables en bloque desde la tabla de Salidas." />
      <Suspense fallback={<p role="status" className="min-h-24 rounded-2xl border border-mt-border bg-white p-5 text-sm text-mt-muted">Cargando promociones…</p>}>
        <PromotionRows canWrite={canWrite} canDelete={role === "administrador"} />
      </Suspense>
    </main>
  );
}

async function PromotionRows({ canWrite, canDelete }: { canWrite: boolean; canDelete: boolean }) {
  const items = await listPromotions().catch((error) => logServerError("listPromotions", error, null));
  if (!items) return <div className="grid justify-items-start gap-2">
    <p role="alert" className="text-sm text-rose-800">No se pudo cargar esta sección.</p>
    <form action="/admin/promociones" method="get"><button className="min-h-11 text-sm font-bold text-mt-blue underline">Reintentar</button></form>
  </div>;
  return <PromotionEditor items={items} canWrite={canWrite} canDelete={canDelete} />;
}
