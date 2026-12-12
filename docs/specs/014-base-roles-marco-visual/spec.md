# Spec 014 · Base: roles Ventas y Reservas, matriz de permisos y marco visual del CMS

Estado: **aprobada** por el responsable (2026-12-11)
Diseño de origen: `docs/superpowers/specs/2026-12-11-prototipo-fidelidad-y-operaciones-design.md` (§4 roles, §9 fase 1).
Referencia visual: repo `prototipos-mega-web` en el commit `7ab149e`. Archivos: `cms-prototipo/src/components/layout/{Sidebar,AdminTopbar,Topbar}.tsx`, `cms-prototipo/src/{theme,admin-topbar}.css`, `cms-prototipo/src/App.tsx` (composición del marco), `cms-prototipo/public/{logo,favicon}-megatravel.png`.
ADR: ADR-001 a ADR-006 aceptados; **ADR-007 (`lucide-react`) propuesto con esta spec**. Plan: `docs/superpowers/plans/2026-12-11-014-base-roles-marco-visual.md`.

## 1. Problema y objetivo

El CMS tiene 3 roles y decide en varias páginas quién edita con `role !== "marketing"`. Con los roles nuevos `ventas` y `reservas`, esas páginas les mostrarían controles de edición. Además, el marco del CMS (menú de enlaces de texto y barra superior con búsqueda) no se parece al del prototipo, que tiene menú lateral plegable con iconos, logo y grupos, barra superior con ruta y avatar, y otra tipografía y paleta.

Al terminar esta spec:
- Existen los roles `ventas` y `reservas`; los dos entran al CMS en solo lectura.
- Los permisos del CMS siguen la matriz del diseño (§4) y las páginas deciden qué controles mostrar con esa misma matriz, no comparando nombres de rol.
- Queda una sola acción para asignar promociones a salidas.
- Todo `/admin` (menos `/admin/login`) se ve dentro del marco del prototipo: menú lateral, barra superior, fuentes DM Sans y Manrope, tokens `mt-*`.
- Los componentes del marco quedan listos para que Operaciones (spec 019) los use con su propio menú.

## 2. Requisitos

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| R1 | La migración `drizzle/0008_roles_ventas_reservas.sql` **deberá** añadir los valores `ventas` y `reservas` al enum `user_role`, sin tocar `0000`–`0007`. `userRole` en `src/db/schema.ts` los incluye. | `npm run db:migrate` en BD vacía y sobre BD con `0007` sin error; `npm run db:generate` sin diff; `git diff -- drizzle/000[0-7]_*` vacío; test de esquema que inserta un usuario con cada rol nuevo. |
| R2 | `PERMISSIONS` (`src/lib/content/permissions.ts`) **deberá** quedar así: `programs.write`, `programs.state`, `departures.write`, `departures.state`, `rates.write`, `quotas.write`, `taxonomies.write`, `promotions.assign` → `producto`, `administrador`; `media.write`, `program_media.write`, `banners.write`, `banners.state`, `blog.sync` → `marketing`, `producto`, `administrador`; `promotions.write` → `marketing`, `administrador`. `ventas` y `reservas` no aparecen en ninguna acción de escritura. Eliminar sigue con `requireRole("administrador")`. | Test de tabla en `permissions.test.ts` que recorre los 5 roles × todas las acciones contra la matriz exacta de este requisito. |
| R3 | `permissions.ts` **deberá** exportar `can(action: Action, role: Role): boolean` como única comprobación pura de permisos. Las copias locales de `can()` (`src/app/admin/medios/actions.ts`, `src/app/api/admin/medios/imagen/route.ts`) se reemplazan por esta. | `search_graph` / grep: una sola definición de `can`; tests existentes de medios en verde. |
| R4 | Las páginas y componentes del CMS **deberán** decidir controles de edición con `can()` y nunca comparando `role` con `"marketing"`: Inicio (`canEdit` = `can("departures.write")`), Programas (crear = `can("programs.write")`), editor de programa (`canEdit` = `can("programs.write")`), Automatizaciones, y el botón «Nuevo programa». El aviso «Solo lectura» aparece para todo rol sin el permiso correspondiente. | Tests de página con los 5 roles: `ventas` y `reservas` ven «Solo lectura» y ningún control de edición en Inicio, Programas, editor, Promociones, Banners y Catálogos; Producto y Administrador sí los ven; Marketing igual que hoy salvo banners (R2). `grep -rn 'role [!=]== "marketing"' src` sin resultados fuera de tests. |
| R5 | La asignación de promociones a salidas **deberá** existir solo como `assignPromotionAction` en `src/app/admin/salidas/actions.ts`, protegida por `promotions.assign`. Se elimina `assignPromotion` de `src/app/admin/promociones/actions.ts` y sus tests. | grep sin `assignPromotion(` exportada en `promociones/actions.ts`; test: Marketing → `forbidden`, Producto y Administrador → éxito. |
| R6 | Toda acción de **lectura** que hoy pide roles explícitos (por ejemplo, búsqueda global u opciones de catálogos) **deberá** admitir los 5 roles; toda acción de **escritura** sigue protegida por su permiso. | `guard.test.ts` en verde y ampliado: cada `actions.ts` del CMS llama a `requireRole`/`assertCan` en cada acción exportada; test que llama a cada acción de lectura con `ventas` y obtiene datos. |
| R7 | El CMS **deberá** mostrarse dentro del marco del prototipo (`ux.md`): menú lateral de 252 px plegable a 74 px con logo, 3 grupos e iconos `lucide-react`; barra superior sticky de 64 px con ruta de navegación y avatar; tokens `mt-*` y fuentes DM Sans (cuerpo) y Manrope (títulos) cargadas con `next/font/google`. `/admin/login` no usa el marco. | Tests de `shell.test.tsx` (grupos, enlaces, `aria-current`, plegado, Escape en móvil); capturas a 360, 768 y 1280 px junto al prototipo en el informe de QA; `npm run check && npm run build` en verde. |
| R8 | Los tokens nuevos **deberán** añadirse de forma aditiva en `src/app/globals.css` (`--color-mt-*`, `--font-admin-body`, `--font-heading`, `--mt-sidebar-width`, `--mt-sidebar-collapsed-width`), sin borrar `--color-cms-*` (las pantallas internas los siguen usando hasta la spec 018), `--color-web-*`, `--color-home-*` ni `--font-home`. | `git diff -- src/app/globals.css` solo con líneas añadidas en esos grupos; la portada y la ficha pública sin cambios visuales (captura antes/después). |
| R9 | El marco **deberá** mantener la accesibilidad actual: enlace «Saltar al contenido» que enfoca el `h1`, foco visible (`outline` 2 px azul), objetivos táctiles de al menos 44 × 44 px en menú, plegado y menú de usuario, `aria-current="page"` en la sección activa, `aria-expanded`/`aria-controls` en el botón de plegado, nombre accesible en cada enlace cuando el menú está plegado, y cierre con Escape en móvil devolviendo el foco al botón. | Tests de `shell.test.tsx` para cada punto; revisión con teclado en el informe de QA; axe sin hallazgos nuevos. |
| R10 | `lucide-react@0.511.0` **deberá** añadirse como dependencia exacta solo tras aprobarse ADR-007, con `npm install --save-exact`, y usarse importando cada icono por nombre. | `package.json` con `"lucide-react": "0.511.0"`; `package-lock.json` actualizado por npm; `npm ci && npm run build` en verde. |

## 3. No debe cambiar

- Autenticación, sesión y `requireRole` (`src/lib/auth/**`), salvo el tipo `Role` que crece con el enum.
- Las reglas de negocio de programas, salidas, cupos, promociones, banners y medios (solo cambian quién puede, según R2).
- La portada `/` y la ficha `/programas/[codigo]`.
- El contenido interno de cada pantalla del CMS (tablas, formularios, editor): se rediseña en la spec 018. Esta spec solo cambia el marco y los controles que dependen del rol.
- `/admin/login`.

## 4. Fuera de alcance

- Crear usuarios con los roles nuevos desde el CMS (spec 008). Para probar, los tests crean usuarios directamente; en `develop`, el Administrador los crea por SQL siguiendo el runbook.
- Cualquier pantalla o permiso de Operaciones (specs 016 y 019). El marco se construye reutilizable, pero `/admin/operaciones` no se crea aquí.
- Las pantallas Blog de portada, Biblioteca multimedia y Administración: sus entradas del menú aparecen cuando existan (010 y 008).
- Avisos (campana) de la barra superior: llegan con Operaciones (019).

## 5. Decisiones de esta spec

- **D1 · Búsqueda y «Nuevo programa».** El prototipo no tiene búsqueda en la barra superior y pone «Nuevo programa» e «Importar Word» en la pantalla de Programas. Para no perder la búsqueda global (spec 009) ni el alta, la barra superior conserva la búsqueda y «Nuevo programa» a la derecha, antes del avatar, hasta que la spec 018 los reubique como en el prototipo.
- **D2 · Automatizaciones.** No existe en el prototipo (allí el historial está en Administración). Se mantiene como entrada del grupo «Recursos y configuración» hasta que la 008 la absorba.
- **D3 · Pie del menú y avatar.** En lugar de «Equipo Producto · Prototipo CMS v2.0» y «MT · Equipo Mega», muestran el correo del usuario y su rol en español (Administrador, Producto, Marketing, Ventas, Reservas), con iniciales del correo en el avatar. El menú del avatar contiene «Cerrar sesión».
- **D4 · Versión de `lucide-react`.** Se fija la del prototipo (`0.511.0`) para que los iconos sean idénticos; actualizarla es un cambio aparte con su ADR.
- **D5 · Producto edita contenido visual.** Según el diseño (§4), Producto también escribe banners, medios y Mega Blog; cambia la regla de la spec 005 R7 («Producto nunca escribe banners»), que queda enmendada por esta spec.

## 6. Riesgos

- Los hooks del repo bloquean editar lockfiles a mano: la instalación se hace con `npm install` dentro de la tarea que tenga el ADR aprobado.
- `ALTER TYPE ... ADD VALUE` no puede usarse en la misma transacción que inserta el valor; la migración solo añade valores.
