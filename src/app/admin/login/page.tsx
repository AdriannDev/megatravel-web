import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, validateSessionToken } from "@/lib/auth/session";
import LoginForm from "./login-form";

export const instant = false;

export default async function LoginPage() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (token && (await validateSessionToken(token))) {
    redirect("/admin");
  }

  return (
    <main>
      <h1>Iniciar sesión</h1>
      <LoginForm />
    </main>
  );
}
