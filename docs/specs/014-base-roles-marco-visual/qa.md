# Spec 014 · QA visual del marco del CMS

Fecha: 2026-12-11 · Rama `AdriannDev/s014-shell` sobre `feat/014-base-roles-marco-visual` (e565803) · Prototipo `prototipos-mega-web` 7ab149e en `http://localhost:3000/admin`.

App: `npm run dev` en el puerto 3100 contra una base de datos QA desechable (migraciones 0000–0008, un Administrador, un usuario Ventas y un programa borrador creado desde el CMS). Capturas con el navegador integrado de Orca. Medidas con `getComputedStyle` y `getBoundingClientRect` sobre el mismo elemento en la app y en el prototipo.

## Capturas

| Vista | App | Prototipo |
|---|---|---|
| `/admin` 1280 px | [1280-admin-app](qa/1280-admin-app.png) | [1280-admin-proto](qa/1280-admin-proto.png) |
| `/admin` 768 px | [768-admin-app](qa/768-admin-app.png) | [768-admin-proto](qa/768-admin-proto.png) |
| `/admin` 360 px (plegado) | [360-admin-app](qa/360-admin-app.png) | [360-admin-proto](qa/360-admin-proto.png) |
| Menú desplegado en 360 px | [360-expanded-app](qa/360-expanded-app.png) | [360-expanded-proto](qa/360-expanded-proto.png) |
| Menú plegado en 1280 px | [1280-collapsed-app](qa/1280-collapsed-app.png) | [1280-collapsed-proto](qa/1280-collapsed-proto.png) |
| `/admin/programas` | [1280-programas-app](qa/1280-programas-app.png) | [1280-programas-proto](qa/1280-programas-proto.png) |
| Editor de programa | [1280-editor-app](qa/1280-editor-app.png) | [1280-editor-proto](qa/1280-editor-proto.png) |
| `/admin/catalogos/paises` | [1280-catalogos-app](qa/1280-catalogos-app.png) | igual al marco de Programas |
| Menú del avatar abierto | [1280-avatar-menu-app](qa/1280-avatar-menu-app.png) | no existe (D3) |
| Ventas · `/admin` | [1280-ventas-admin](qa/1280-ventas-admin.png) | — |
| Ventas · `/admin/programas` | [1280-ventas-programas](qa/1280-ventas-programas.png) | — |
| Portada `/` | [1280-home-after](qa/1280-home-after.png) | `develop`: [1280-home-develop](qa/1280-home-develop.png) |

El contenido interno de cada pantalla (tarjetas, filtros, formularios) no forma parte de esta spec: se rediseña en la 018.

## Diferencias del marco

| # | Diferencia | App → prototipo | Estado |
|---|---|---|---|
| 1 | Interlineado de la ruta de navegación y del correo junto al avatar | 16 px → 18 px (`text-xs` fijaba 1rem) | Corregida: `text-xs/normal` |
| 2 | Color de los títulos de grupo y del rol en el pie | `#94a3b8` sobre blanco = 2,56:1; axe `color-contrast` serio | Desviación por R9: `mt-muted` `#64748b` (4,76:1). El prototipo no cumple AA en ese texto |
| 3 | Nombre accesible del botón del avatar | `aria-label` distinto del texto visible; axe `label-content-name-mismatch` | Corregida: nombre desde el contenido («Cuenta de» + correo, visible desde 1024 px) |
| 4 | Altura de las entradas del menú | 44 px → 40 px | Aceptada (R9) |
| 5 | Búsqueda y «Nuevo programa» en la barra; correo del avatar oculto y botón solo icono por debajo de 1024 px; la barra pasa a dos filas en 360 px | — | Aceptada (D1) |
| 6 | Sin Blog de portada, Biblioteca multimedia, Administración, Operaciones ni campana | — | Aceptada (spec §4) |
| 7 | Pie: correo + rol en lugar de «Equipo Producto · Prototipo CMS v2.0»; avatar con iniciales del correo | — | Aceptada (D3) |
| 8 | Insignia del contador junto a «Salidas y cupos» | No existe en el prototipo | Aceptada (UX-4) |
| 9 | Fuentes cargadas con `next/font` (`"DM Sans"`, `Manrope`) en lugar de `@fontsource-variable` | Mismas familias, sin diferencia visible | Aceptada (R7) |

Medidas que coinciden (1280 px, desplegado y plegado): ancho del menú 252/74 px, cabecera 64 px, logo 36 px, favicon 32 × 32 radio 8 px, botón de plegar 28 px con icono 16 px y su posición, títulos de grupo 10 px negrita `0.12em`, entradas 13,5 px semibold radio 12 px con icono 18 px, colores activo e inactivo, pie 11,5 px con punto `emerald-500`, barra 64 px sticky `z-index: 30` con relleno 7/20 px, ruta 12 px con separador de 13 px, avatar 32 px con texto 11 px peso 760, y relleno del contenido (encabezado en x 94 px plegado, y 88 px).

## Roles

Ventas ve «Solo lectura» en Inicio y Programas, sin «Nuevo programa» en la barra ni en la pantalla, sin «Añadir salida rápida»; el pie muestra «Ventas».

## Páginas públicas

La base QA no tiene programas publicados, así que solo se compara `/` y no `/programas/[codigo]`. En `/` de la app y de `develop`, `body` y el titular usan las mismas fuentes (`Inter`, letter-spacing −1,6 px), `--font-sans` es igual, no hay `.mt-cms` ni se cargan DM Sans o Manrope. El resto de diferencias de la captura vienen de los datos (sin banner ni catálogo en la base QA).

## Teclado

| Prueba | Resultado |
|---|---|
| Orden de Tab (1280 px) | Saltar al contenido → logo → Contraer menú → 6 entradas → Ver sitio público → CMS (ruta) → búsqueda → Nuevo programa → avatar → contenido |
| Saltar al contenido + Enter | Foco en el `h1` «Inicio» |
| Foco visible | `outline` sólido azul `#0049fc` en todos los controles del marco |
| Plegar con Enter | `aria-expanded` pasa a `false`; los 8 enlaces conservan nombre (`aria-label`); Enter de nuevo despliega |
| Escape en 360 px con el menú desplegado | Se pliega y el foco vuelve a «Expandir menú» |
| Menú del avatar | Enter abre (`aria-expanded="true"`), Tab llega a «Cerrar sesión», Escape cierra y devuelve el foco al avatar |

Objetivos táctiles: entradas, búsqueda en móvil, avatar y «Cerrar sesión» de 44 px; el botón de plegar se ve de 28 px con zona de pulsación de 44 px (`::before`). «Nuevo programa» mide 32 px de alto en escritorio y 44 px en móvil.

## axe

axe-core 4.14.1 (WCAG 2.0/2.1/2.2 A y AA + buenas prácticas) sobre `/admin` como Administrador:

| Estado | Violaciones |
|---|---|
| Antes de corregir (1280 px) | `color-contrast` (4 nodos, diferencia 2) y `label-content-name-mismatch` (1 nodo, diferencia 3) |
| Después, 1280 px desplegado | 0 (44 reglas superadas) |
| Después, 360 px | 0 |
| Después, 1280 px plegado y con el menú del avatar abierto | 0; `color-contrast` incompleto por el menú superpuesto |
