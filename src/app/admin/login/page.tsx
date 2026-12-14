import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { PASSWORD_CHANGE_PATH, SESSION_COOKIE, validateSessionToken } from "@/lib/auth/session";
import LoginForm from "./login-form";

export const instant = false;

export default async function LoginPage() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = token ? await validateSessionToken(token) : null;
  if (session) redirect(session.mustChangePassword ? PASSWORD_CHANGE_PATH : "/admin");

  return (
    <main>
      <h1>Iniciar sesión</h1>
      <LoginForm />
    </main>
  );
}
