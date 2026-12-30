"use client";

import { useActionState } from "react";
import { buttonPrimary, buttonSecondary, field } from "../_ui/styles";
import { logout } from "../login/actions";
import { changeRequiredPasswordAction } from "./actions";

const errors = {
  length: "Usa de 15 a 1024 caracteres.",
  confirmation: "Las contraseñas no coinciden.",
  validation: "Elige una contraseña distinta de la temporal.",
  conflict: "Tu sesión cambió. Cierra sesión y vuelve a entrar.",
};

export async function submitPassword(_previous: keyof typeof errors | undefined, data: FormData) {
  const password = data.get("password");
  if (typeof password !== "string" || password.length < 15 || password.length > 1024) return "length" as const;
  if (password !== data.get("confirmation")) return "confirmation" as const;
  return (await changeRequiredPasswordAction(undefined, data))?.error;
}

export default function PasswordChangeForm() {
  const [error, submit, pending] = useActionState(submitPassword, undefined);
  const invalid = error === "length" || error === "validation";
  return <div className="grid gap-3">
    <form action={submit} noValidate className="grid gap-5">
      <div className="grid gap-1.5">
        <label htmlFor="new-password" className="text-sm font-bold">Nueva contraseña</label>
        <input id="new-password" name="password" type="password" autoComplete="new-password" required minLength={15} maxLength={1024}
          className={field} aria-invalid={invalid} aria-describedby={invalid ? "password-help password-error" : "password-help"} />
        <p id="password-help" className="text-xs text-mt-secondary">Usa de 15 a 1024 caracteres. Debe ser distinta de la temporal.</p>
        {invalid && <p id="password-error" role="alert" className="text-sm text-rose-700">{errors[error]}</p>}
      </div>
      <div className="grid gap-1.5">
        <label htmlFor="confirmation" className="text-sm font-bold">Confirmar contraseña</label>
        <input id="confirmation" name="confirmation" type="password" autoComplete="new-password" required minLength={15} maxLength={1024}
          className={field} aria-invalid={error === "confirmation"} aria-describedby={error === "confirmation" ? "confirmation-error" : undefined} />
        {error === "confirmation" && <p id="confirmation-error" role="alert" className="text-sm text-rose-700">{errors[error]}</p>}
      </div>
      {error === "conflict" && <p role="alert" className="text-sm text-rose-700">{errors[error]}</p>}
      <button className={buttonPrimary} disabled={pending || error === "conflict"}>
        {pending ? "Guardando…" : "Guardar contraseña"}
      </button>
      <span role="status" className="sr-only">{pending && "Guardando contraseña…"}</span>
    </form>
    <form action={logout}>
      <button className={`${buttonSecondary} w-full`} disabled={pending}>Cerrar sesión</button>
    </form>
  </div>;
}
