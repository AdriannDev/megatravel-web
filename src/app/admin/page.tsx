import { verifySession } from "@/lib/auth/dal";
import { logout } from "./login/actions";

export const instant = false;

export default async function AdminPage() {
  await verifySession();

  return (
    <main>
      <h1>CMS</h1>
      <form action={logout}>
        <button type="submit">Cerrar sesión</button>
      </form>
    </main>
  );
}
