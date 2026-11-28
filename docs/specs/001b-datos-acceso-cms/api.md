# API · Spec 001b · Sesiones, login y logout del CMS

Estado: implementado (rama `MEG-48-Backend-Engineer`) · Fuente única: este archivo y el tipo `LoginState` de `src/app/admin/login/actions.ts`

<!-- Son Server Actions, no endpoints HTTP: Frontend las importa desde "./actions" y no lee el código del servidor. -->

## Server Action: `login(prevState, formData)`
- **Propósito:** autenticar con email y contraseña y abrir una sesión del CMS.
- **Uso:** `useActionState(login, undefined)` en `src/app/admin/login/page.tsx`.
- **Autenticación y permisos:** pública.
- **Bloqueo (R6):** tras 5 fallos seguidos, la cuenta queda bloqueada 15 min, también con la contraseña correcta. En ese tiempo los intentos no suman fallos. Al terminar el bloqueo, el siguiente login correcto pone los fallos a 0. El estado devuelto no indica si la cuenta está bloqueada.
- **Compatibilidad:** Nuevo.

### Entrada (`FormData`)
| Campo | Tipo | Requerido | Reglas |
|---|---|---|---|
| `email` | string | sí | Se quitan los espacios de los extremos y se pasa a minúsculas; máx. 254; forma `x@y` |
| `password` | string | sí | 1–1024 caracteres; no se recorta |

### Estado devuelto
```ts
export type LoginState = { error: "VALIDATION_ERROR" | "INVALID_CREDENTIALS" } | undefined;
```
- `undefined`: estado inicial. La acción nunca devuelve `undefined`.
- Si el login va bien, la acción no devuelve nada. Pone la cookie y hace `redirect("/admin")`.
- La cookie es `__Host-session`, con HttpOnly, Secure, SameSite=Lax y Path=/, y caduca en 8 h, igual que la sesión.

### Errores
| `error` | Cuándo |
|---|---|
| `VALIDATION_ERROR` | Falta un campo o no cumple las reglas. No consulta la BD ni suma fallos |
| `INVALID_CREDENTIALS` | El email no existe, la contraseña es errónea o la cuenta está bloqueada. Es el mismo estado en los tres casos (R5) |

Sin mensajes para el usuario: el copy de cada `error` lo define UX/UI en `ux.md`. Para `INVALID_CREDENTIALS` tiene que ser un único mensaje genérico, que no diga si el email existe ni si la cuenta está bloqueada. Si falla la BD, la acción lanza un error sin datos sensibles (`login: database error <SQLSTATE>`).

## Server Action: `logout()`
- **Propósito:** cerrar la sesión actual.
- **Uso:** `<form action={logout}>` con un botón de envío.
- **Entrada:** ninguna.
- **Efecto:** borra la fila de la sesión y la cookie `__Host-session` y luego hace `redirect("/admin/login")`. Sin cookie solo redirige. Después, el mismo token lleva a `/admin/login` (R9).

## DAL (servidor): `src/lib/auth/dal.ts`
Es solo para servidor: no se importa desde módulos `"use client"`.

| Función | Devuelve | Si falla |
|---|---|---|
| `verifySession()` | `{ userId: string; role: "marketing" \| "producto" \| "administrador" }` | `redirect("/admin/login")` sin cookie, con un token desconocido o con la sesión caducada (borra la fila) (R7) |
| `requireRole(...roles)` | La misma sesión | Sin sesión, igual que `verifySession`. Con un rol no permitido lanza `ForbiddenError` (`code: "FORBIDDEN"`) antes de escribir nada (R8) |

`LOGIN_PATH = "/admin/login"`. `ForbiddenError` sustituye a `forbidden()` de Next, que exige `experimental.authInterrupts` en la configuración.

### Ejemplo
```tsx
"use client";
const [state, action, pending] = useActionState(login, undefined);
// state?.error === "INVALID_CREDENTIALS" → copy de ux.md
```

## Cambios
| Fecha | Acción | Cambio | Compatibilidad |
|---|---|---|---|
| 2026-11-28 | `login`, `logout`, `verifySession`, `requireRole` | Alta (MEG-48) | Nuevo |
