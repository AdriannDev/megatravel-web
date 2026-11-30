import { getURLFromRedirectError } from "next/dist/client/components/redirect";
import { isRedirectError } from "next/dist/client/components/redirect-error";
import { redirect } from "next/navigation";
import { verifySession } from "@/lib/auth/dal";
import LoginForm from "./login-form";

export const instant = false;

export default async function LoginPage() {
  try {
    await verifySession();
  } catch (error) {
    // The DAL redirects anonymous requests here. Render the form to end that redirect.
    if (!isRedirectError(error) || getURLFromRedirectError(error) !== "/admin/login") {
      throw error;
    }

    return (
      <main>
        <h1>Iniciar sesión</h1>
        <LoginForm />
      </main>
    );
  }

  redirect("/admin");
}
