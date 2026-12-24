import { verifySession } from "../../../lib/auth/dal";
import { can } from "../../../lib/content/permissions";
import { listBannersForAdmin } from "../../../lib/media/banners";
import { logServerError } from "../../../lib/log-server-error";
import { PageHeader } from "../_ui/page-header";
import { buttonSecondary } from "../_ui/styles";
import BannersManager from "./_banners/banners-manager";

export const instant = false;

export default async function BannersPage() {
  const { role } = await verifySession();
  const banners = await listBannersForAdmin().catch((error) => logServerError("listBannersForAdmin", error, null));
  if (!banners) return <main className="grid gap-5 p-4 pb-12 sm:p-6">
    <PageHeader eyebrow="bloqueosmegatravel.pe" title="Banners y popups de portada" />
    <p role="alert" className="text-sm text-rose-800">No se pudo cargar esta sección.</p>
    <form action="/admin/banners" method="get"><button className={buttonSecondary}>Reintentar</button></form>
  </main>;
  return <main className="grid gap-5 p-4 pb-12 sm:p-6">
    <BannersManager banners={banners} canWrite={can("banners.write", role)} canDelete={role === "administrador"} />
  </main>;
}
