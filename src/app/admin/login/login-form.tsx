"use client";

import { useActionState } from "react";
import { login } from "./actions";

const errorMessages = {
  VALIDATION_ERROR: "Escribe un email y una contraseña válidos.",
  INVALID_CREDENTIALS: "El email o la contraseña no son correctos.",
};

export default function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);

  return (
    <form action={action}>
      <div>
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="username" maxLength={254} required />
      </div>
      <div>
        <label htmlFor="password">Contraseña</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          maxLength={1024}
          required
        />
      </div>
      {state && <p role="alert">{errorMessages[state.error]}</p>}
      <button type="submit" disabled={pending}>
        Ingresar
      </button>
    </form>
  );
}
