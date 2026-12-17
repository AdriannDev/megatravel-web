import { cookies } from "next/headers";
import Image from "next/image";
import { redirect } from "next/navigation";
import { PASSWORD_CHANGE_PATH, SESSION_COOKIE, validateSessionToken } from "@/lib/auth/session";
import LoginForm from "./login-form";

export const instant = false;

export default async function LoginPage() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = token ? await validateSessionToken(token) : null;
  if (session) redirect(session.mustChangePassword ? PASSWORD_CHANGE_PATH : "/admin");

  return (
    <main className="grid min-h-dvh place-items-center bg-mt-canvas p-6 font-[family-name:var(--font-admin-body)] text-mt-ink">
      <section aria-labelledby="login-title" className="grid w-full max-w-md gap-6 rounded-2xl border border-mt-border bg-white p-8 shadow-xs">
        <Image src="/megatravel-logo.png" alt="Megatravel" width={1600} height={536} unoptimized className="mx-auto h-14 w-auto" />
        <div className="text-center">
          <h1 id="login-title" className="font-heading text-xl font-extrabold">Iniciar sesión</h1>
          <p className="mt-2 text-sm text-mt-secondary">Entra con tu email y tu contraseña.</p>
        </div>
        <LoginForm />
      </section>
    </main>
  );
}
