# «Panel» en lugar de «CMS» y logo del login — plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** ningún texto visible de `/admin` dice «CMS»; se llama «Panel». En el login el logo es más grande y va centrado.
**Architecture:** solo textos visibles y clases. Identificadores, rutas, comentarios, docs y datos ya guardados no cambian.
**Tech Stack:** Next.js 16, React 19, Tailwind v4, Vitest.
**Spec:** pedido del responsable del 2026-12-17 (ruta corta) y `docs/superpowers/specs/2026-12-17-login-cms-estilo-design.md`.

## Global Constraints
- «Panel» con mayúscula, como nombre propio. Sin dependencias, migraciones ni imágenes nuevas.
- No se renombran variables, claves (`cms` en `ORIGIN_LABELS`), rutas, clases (`mt-cms`) ni comentarios.
- Las filas ya guardadas con «… desde el CMS» se quedan como están.

## Textos (exactos)
| Archivo | Antes | Después |
|---|---|---|
| `login/page.tsx` | Entra con tu email y tu contraseña del CMS. | Entra con tu email y tu contraseña. |
| `cambiar-contrasena/page.tsx` | Para entrar al CMS, … | Para entrar al Panel, … |
| `_shell/navigation.ts` | Volver al CMS · migas «CMS» (2) | Volver al Panel · «Panel» |
| `_shell/sidebar.tsx` | Secciones del CMS · Megatravel CMS | Secciones del Panel · Panel de Megatravel |
| `administracion/_administracion/users.tsx` | …perderá el acceso al CMS. · Usuarios del CMS | …al Panel. · Usuarios del Panel |
| `catalogos/[tipo]/page.tsx` | Datos Reutilizables del CMS | Datos Reutilizables del Panel |
| `operaciones/programas/page.tsx` | catálogo del CMS · Nuevo programa en CMS · Nueva salida en CMS | del Panel · en el Panel (ambos) |
| `operaciones/programas/[codigo]/page.tsx` | Editar en CMS · Nueva salida en CMS | Editar en el Panel · Nueva salida en el Panel |
| `operaciones/salidas/…/_ficha/frame.tsx` | Ver salidas en CMS | Ver salidas en el Panel |
| `operaciones/salidas/…/views/movements.tsx` | Desde el CMS | Desde el Panel |
| `operaciones/_editors/operation-editor.tsx` | Datos del CMS | Datos del Panel |
| `programas/[id]/_editor/downloads.tsx` | Auto CMS · Volver a Auto CMS · Guardar Auto CMS · Auto CMS por defecto | Automático · Volver a automático · Guardar automático · Automático por defecto |
| `programas/[id]/_editor/editor.tsx`, `_inicio/edicion.tsx` | Publicación desde el CMS | Publicación desde el Panel |
| `src/lib/content/batch.ts` | Publicación en lote desde el CMS | Publicación en lote desde el Panel |
| `programas/_programas/delete.tsx` | …salidas del CMS. | …salidas del Panel. |
| `_inicio/lote.tsx` | …se eliminarán del CMS. … | …se eliminarán del Panel. … |

## Review Focus
- Un texto «CMS» visible que no esté en la tabla: se busca con grep al final y se cambia con el mismo criterio.
- Tests que comprueban los textos antiguos: se actualizan al texto nuevo, sin borrar aserciones.
- Historial: los motivos nuevos dicen «Panel»; los antiguos siguen con «CMS».

---

### Task 1: Textos
- [ ] Actualizar primero las aserciones de los tests afectados (`shell`, `catalogos`, `login`, `operaciones/programas`, `operation-editor`, `_ficha/views`, `salidas/…/page`, `blocks-3-8`, `blocks-4-6`, `editor`, y los de medios/descargas si comprueban textos visibles) y ver que fallan.
- [ ] Cambiar los textos de la tabla.
- [ ] `grep -rn "CMS" src --include=*.tsx --include=*.ts` sin tests ni comentarios → solo identificadores o comentarios.
- [ ] Commit `refactor(admin): rename visible CMS labels to Panel`.

### Task 2: Logo del login
- [ ] En `login/page.tsx`, logo a `h-14` (56 px) y centrado. Se centran también el título y la línea de ayuda; los campos y el botón no cambian.
- [ ] Test: el logo lleva `mx-auto` y `h-14`; la cabecera, `text-center`.
- [ ] Capturas del login a 1280 y 1440 px (vacío y con error) y de una pantalla con el menú lateral y las migas.
- [ ] Commit `feat(admin): enlarge and center the login logo`.

### Verificación
`bash scripts/with-test-db.sh npx vitest run src/app/admin src/lib/content src/lib/media --hookTimeout=60000 --testTimeout=60000` y `npm run lint && npm run typecheck && npm run dup && npm run knip`, todos con código 0.
