# API · Spec 001b · Sesiones, login y logout del CMS

Estado: implementado (rama `MEG-48-Backend-Engineer`). Son Server Actions, no endpoints HTTP: Frontend las importa desde `src/app/admin/login/actions.ts` y no necesita leer el servidor.

## Server Action: `login(prevState, formData)`
- **Propósito:** autenticar con email y contraseña y abrir una sesión del CMS. **Uso:** `const [state, action, pending] = useActionState(login, undefined)` en `src/app/admin/login/page.tsx`.
- **Autenticación y permisos:** pública.
- **Entrada (`FormData`):** `email` (requerido; se recortan los extremos y se pasa a minúsculas; máx. 254; forma `x@y`) y `password` (requerido; 1–1024 caracteres; no se recorta).
- **Éxito:** no devuelve estado. Pone la cookie `__Host-session` (HttpOnly, Secure, SameSite=Lax, Path=/, caduca a las 8 h, igual que la sesión) y hace `redirect("/admin")`.
- **Bloqueo (R6):** tras 5 fallos seguidos, la cuenta queda bloqueada 15 min, también con la contraseña correcta, y esos intentos no suman fallos. Pasado el bloqueo, un login correcto pone los fallos a 0.
- **Límite por origen (ADR-003, enmienda 2026-12-21):** tras 30 fallos en 15 min desde la misma `X-Real-IP`, la acción devuelve `INVALID_CREDENTIALS` sin consultar la BD. `VALIDATION_ERROR` no cuenta.
- **Estado devuelto:** `LoginState = { error: "VALIDATION_ERROR" | "INVALID_CREDENTIALS" } | undefined` (`undefined` = estado inicial).

### Errores y mensajes exactos
Frontend muestra en `role="alert"` el texto exacto del código. Hay un único mensaje genérico para credenciales erróneas y cuenta bloqueada: no revela si el email existe ni si la cuenta está bloqueada. Si falla la BD, la acción lanza `login: database error <código>` (SQLSTATE o código de conexión como `ECONNREFUSED`), sin datos sensibles.

| `error` | Cuándo | Mensaje exacto |
|---|---|---|
| `VALIDATION_ERROR` | Falta un campo o no cumple las reglas. No consulta la BD ni suma fallos | `Escribe un email y una contraseña válidos.` |
| `INVALID_CREDENTIALS` | Email inexistente, contraseña errónea, cuenta bloqueada u origen limitado: el mismo estado en todos los casos (R5, R6) | `El email o la contraseña no son correctos.` |

## Server Action: `logout()`
- **Uso:** `<form action={logout}>` con un botón de envío. Sin entrada. **Permisos:** sesión válida (§8).
- **Efecto:** borra la fila de la sesión y la cookie y hace `redirect("/admin/login")`; ese token ya no vale (R9). Sin sesión válida (sin cookie, token desconocido o caducado) solo redirige a `/admin/login` y no escribe nada: no borra la cookie ni filas, tampoco la de una sesión caducada (R7).

## DAL (solo servidor): `src/lib/auth/dal.ts`
| Función | Devuelve | Si falla |
|---|---|---|
| `verifySession()` | `{ userId: string; role: "marketing" \| "producto" \| "administrador" }` | `redirect("/admin/login")` sin cookie, con token desconocido o con la sesión caducada, cuya fila borra (R7) |
| `requireRole(...roles)` | La misma sesión | Sin sesión, como `verifySession`. Con otro rol lanza `ForbiddenError` (`code: "FORBIDDEN"`) antes de escribir (R8). Sustituye a `forbidden()` de Next, que exige `experimental.authInterrupts` |

## Cambios
| Fecha | Acción | Cambio | Compatibilidad |
|---|---|---|---|
| 2026-11-28 | `login`, `logout`, `verifySession`, `requireRole` | Alta (MEG-48) | Nuevo |
| 2026-11-30 | `login`, `logout` | Mensajes exactos; `logout` exige sesión válida y sin ella no escribe (rondas 1–2 del Auditor). La DAL no se importa desde `"use client"` | Nuevo, sin publicar |
