# Estilo del login del CMS — plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `/admin/login` con la tarjeta de «Cambiar contraseña» y el kit del CMS.
**Architecture:** solo marcado y clases en las dos pantallas sin marco; la lógica de acceso no cambia.
**Tech Stack:** Next.js 16, React 19, Tailwind v4, Vitest.
**Spec:** `docs/superpowers/specs/2026-12-17-login-cms-estilo-design.md`

## Global Constraints
- Sin dependencias, migraciones ni imágenes nuevas. Solo tokens `mt-*` y `src/app/admin/_ui/styles.ts`.
- No cambian `login`, redirecciones, `metadata.robots`, ids `email`/`password`, `autocomplete`, `maxLength`, `required` ni los textos de `errorMessages`.
- Textos visibles exactos: «Iniciar sesión», «Entra con tu email y tu contraseña del CMS.», «Email», «Contraseña», «Ingresar», «Ingresando…».
- CMS solo escritorio: capturas a 1280 y 1440 px.

## Review Focus
- Error de credenciales: el mensaje se anuncia (`role="alert"`) y ambos campos quedan `aria-invalid="true"` con `aria-describedby="login-error"`.
- Envío en curso: botón deshabilitado con «Ingresando…».
- Gestor de contraseñas: `autocomplete` `username` y `current-password` intactos.
- Foco con teclado: anillo visible en campos y botón sin el marco del CMS.
- Visitante con sesión: las redirecciones siguen pasando sus tests.

---

### Task 1: Tarjeta del login

**Files:**
- Modify: `src/app/admin/login/page.tsx`, `src/app/admin/login/login-form.tsx`, `src/app/admin/cambiar-contrasena/page.tsx` (solo la clase de fuente del `<main>`)
- Test: `src/app/admin/login/page.test.tsx`

**Interfaces:** consume `buttonPrimary`, `field` de `../_ui/styles`; nada nuevo exportado.

- [ ] **Step 1: Ajustar los tests.** En el test de render, sustituir las comparaciones exactas de `<h1>` y `<label>` por regex que admitan clases, y añadir: `src="/megatravel-logo.png"` con `alt="Megatravel"`; el texto «Entra con tu email y tu contraseña del CMS.»; `aria-labelledby="login-title"`. Nuevo test `shows the credentials error linked to both fields`: con `useLoginActionState` → `[{ error: "INVALID_CREDENTIALS" }, fn, false]`, el HTML contiene `id="login-error"`, `role="alert"`, «El email o la contraseña no son correctos.» y dos `aria-invalid="true"` con `aria-describedby="login-error"`. Nuevo test `disables the button while signing in`: con `pending=true`, botón `disabled` y texto «Ingresando…».
- [ ] **Step 2:** `npm test -- src/app/admin/login` → FALLA en las nuevas aserciones.
- [ ] **Step 3: Implementar.** `page.tsx`: mismo `<main>` y `<section aria-labelledby="login-title">` que `cambiar-contrasena/page.tsx`, con el logo (`<img>`, `h-9 w-auto`, como `_shell/sidebar.tsx`), `h1#login-title` y la línea de ayuda. `login-form.tsx`: `grid gap-5`, etiquetas `text-sm font-bold`, `field`, error `text-sm text-rose-700` con `id="login-error"`, `buttonPrimary` con `w-full`. En ambos `<main>` sin marco, cuerpo en DM Sans con `font-[family-name:var(--font-admin-body)]`.
- [ ] **Step 4:** `npm test -- src/app/admin/login src/app/admin/cambiar-contrasena` → PASA. `npm run lint && npm run typecheck && npm run dup && npm run knip` → 0.
- [ ] **Step 5: Capturas** con `bash <orquestacion>/bin/with-qa-db.sh` y `npm run dev`, a 1280 y 1440 px: vacío, foco con teclado en el email, error con credenciales sintéticas y pantalla de cambio de contraseña sin regresión (solo si se puede llegar sin datos reales; si no, se omite y se dice). Revisar con la skill impeccable (critique) y corregir lo que contradiga el kit.
- [ ] **Step 6: Commit** `feat(admin): style the CMS login like the password change card`.
