"use client";

import { useActionState } from "react";
import { buttonPrimary, field } from "../_ui/styles";
import { login } from "./actions";

const loginButton = buttonPrimary.replace("text-xs", "text-base").replace("min-h-11", "min-h-12");

const errorMessages = {
  VALIDATION_ERROR: "Escribe un email y una contraseña válidos.",
  INVALID_CREDENTIALS: "El email o la contraseña no son correctos.",
};

export default function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);
  const errorId = state ? "login-error" : undefined;

  return (
    <form action={action} className="grid gap-5">
      <div className="grid gap-1.5">
        <label htmlFor="email" className="text-sm font-bold">Email</label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          maxLength={254}
          required
          className={field}
          aria-invalid={Boolean(state)}
          aria-describedby={errorId}
        />
      </div>
      <div className="grid gap-1.5">
        <label htmlFor="password" className="text-sm font-bold">Contraseña</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          maxLength={1024}
          required
          className={field}
          aria-invalid={Boolean(state)}
          aria-describedby={errorId}
        />
      </div>
      {state && <p id={errorId} role="alert" className="text-sm text-rose-700">{errorMessages[state.error]}</p>}
      <button type="submit" className={`${loginButton} w-full`} disabled={pending}>
        {pending ? "Ingresando…" : "Ingresar"}
      </button>
    </form>
  );
}
