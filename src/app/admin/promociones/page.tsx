import { Suspense } from "react";
import { verifySession } from "../../../lib/auth/dal";
import { PERMISSIONS } from "../../../lib/content/permissions";
import { listPromotions } from "../../../lib/content/promotions";
import PromotionEditor from "./_promociones/editor";

export default function PromotionsPage() {
  return (
    <main className="grid gap-4 p-4">
      <h1 id="titulo-promociones" tabIndex={-1} className="text-xl font-semibold">Promociones</h1>
      <Suspense fallback={<p role="status" className="min-h-24 rounded-lg bg-cms-surface p-4">Cargando</p>}>
        <PromotionRows />
      </Suspense>
    </main>
  );
}

async function PromotionRows() {
  const { role } = await verifySession();
  const items = await listPromotions().catch(() => null);
  const canWrite = PERMISSIONS["promotions.write"].some((allowed) => allowed === role);
  return <PromotionEditor items={items} canWrite={canWrite} canDelete={role === "administrador"} />;
}
