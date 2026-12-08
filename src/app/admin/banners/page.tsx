import { verifySession } from "../../../lib/auth/dal";
import { PERMISSIONS } from "../../../lib/content/permissions";
import { listBannerMediaOptions, listBannersForAdmin } from "../../../lib/media/banners";
import BannersManager from "./_banners/banners-manager";
export const instant = false;
export default async function BannersPage() {
  const { role } = await verifySession();
  const canWrite = PERMISSIONS["banners.write"].some((allowed) => allowed === role);
  const data = await Promise.all([listBannersForAdmin(), canWrite ? listBannerMediaOptions() : []]).catch(() => null);
  if (!data) return <section>
    <h1 className="text-xl font-semibold">Banners y popups</h1>
    <p role="alert">No se pudo cargar esta sección.</p>
    <form action="/admin/banners" method="get"><button className="underline">Reintentar</button></form>
  </section>;
  const [banners, media] = data;
  return <BannersManager banners={banners} media={media.map(({ id, title, kind }) => ({ id, title, kind }))}
    canWrite={canWrite} canDelete={role === "administrador"} />;
}
