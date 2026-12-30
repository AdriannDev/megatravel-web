import { verifySession } from "../../../lib/auth/dal";
import PasswordChangeForm from "./password-change-form";

export const instant = false;

export default async function PasswordChangePage() {
  await verifySession({ passwordChangeOnly: true });

  return <main className="grid min-h-dvh place-items-center bg-mt-canvas p-6 font-[family-name:var(--font-admin-body)] text-mt-ink">
    <section aria-labelledby="change-title" className="grid w-full max-w-md gap-6 rounded-2xl border border-mt-border bg-white p-8 shadow-xs">
      <div>
        <h1 id="change-title" className="font-heading text-xl font-extrabold">Cambiar contraseña</h1>
        <p className="mt-2 text-sm text-mt-secondary">Para entrar al Panel, reemplaza tu contraseña temporal por una nueva.</p>
      </div>
      <PasswordChangeForm />
    </section>
  </main>;
}
