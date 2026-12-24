# Spec 014 · UX del marco del CMS

Fuente: `cms-prototipo/src/components/layout/Sidebar.tsx`, `AdminTopbar.tsx`, `Topbar.tsx`, `theme.css`, `admin-topbar.css` y `App.tsx` del prototipo. Los valores de abajo se copian de esos archivos; ante cualquier duda manda el prototipo levantado (`npm run dev` en `prototipos-mega-web`, `http://localhost:3000/admin`).

## UX-1 · Composición

```
┌──────────────┬──────────────────────────────────────────────┐
│ [logo]     ‹ │ CMS › Programas (MTPE) › Editar programa   … │ ← barra 64 px, sticky
├──────────────┤──────────────────────────────────────────────┤
│ PROGRAMAS Y  │                                              │
│ SALIDAS      │   <main> px 12–20, py 24, max-w 1600 px,     │
│ ▣ Salidas y  │   centrado, fondo mt-canvas #f6f8fb          │
│   cupos      │                                              │
│ ▣ Programas  │                                              │
│ CONTENIDO    │                                              │
│ PÚBLICO      │                                              │
│ ▣ Banners    │                                              │
│ ▣ Promociones│                                              │
│ RECURSOS Y   │                                              │
│ CONFIGURAC.  │                                              │
│ ▣ Catálogos  │                                              │
│ ▣ Automatiz. │                                              │
│──────────────│                                              │
│ ▣ Ver sitio  │                                              │
│   público    │                                              │
│──────────────│                                              │
│ correo · rol │                                              │
└──────────────┴──────────────────────────────────────────────┘
```

Contenedor raíz: clase `mt-cms`, `min-h-screen flex bg-mt-canvas text-mt-ink`, cuerpo DM Sans 16 px / 1.5; `h1–h4` en Manrope con `letter-spacing: -0.025em`.

## UX-2 · Menú lateral

- Ancho 252 px (`--mt-sidebar-width`), plegado 74 px (`--mt-sidebar-collapsed-width`), fondo blanco, borde derecho `mt-border` `#e0e7ef`.
- Cabecera 64 px con borde inferior: logo `logo-megatravel.png` (alto 36 px) que enlaza a `/admin`; plegado: `favicon-megatravel.png` 32 × 32 con radio 8 px. Botón de plegar `ChevronLeft` / desplegar `ChevronRight` 16 px.
- Grupos con título 10 px, negrita, mayúsculas, `tracking 0.12em`, color `#94a3b8` (ocultos al plegar):

| Grupo | Entrada | Icono | Ruta | Activa cuando |
|---|---|---|---|---|
| Programas y salidas | Salidas y cupos | `LayoutDashboard` | `/admin` | ruta exacta `/admin` |
| | Programas (MTPE) | `Briefcase` | `/admin/programas` | `/admin/programas` y subrutas (incluido el editor) |
| Contenido público | Banners y popups | `Megaphone` | `/admin/banners` | sección |
| | Promociones | `Tag` | `/admin/promociones` | sección |
| Recursos y configuración | Catálogos Maestros | `BookOpen` | `/admin/catalogos/paises` | `/admin/catalogos/*` |
| | Automatizaciones | `Workflow` | `/admin/automatizaciones` | sección |

- Separador con borde superior y enlace «Ver sitio público» (`Globe`) a `/` (misma pestaña, como el prototipo).
- Entrada: 13.5 px, semibold, `px-2.5 py-2.5`, radio 12 px, icono 18 px. Activa: fondo `mt-blue-soft` `#edf3fa`, texto e icono `mt-blue` `#0049fc`. Inactiva: texto `mt-secondary` `#475569`, icono `mt-muted` `#64748b`; hover fondo `mt-canvas`, texto `mt-blue`. Altura mínima 44 px.
- Plegado: solo iconos centrados; cada enlace con `aria-label` y `title` con su nombre.
- Pie con borde superior: correo (negrita, `mt-ink`) y rol en español (11 px, `#94a3b8`), con punto verde `emerald-500` de 10 px; plegado solo el punto.
- Móvil (< 640 px): arranca plegado; desplegado pasa a `position: fixed` sobre el contenido con sombra `8px 0 25px #152d4922`, el contenido conserva margen de 74 px; Escape lo pliega y devuelve el foco al botón; elegir una entrada lo pliega.

## UX-3 · Barra superior

- `position: sticky; top: 0; z-index: 30`, alto mínimo 64 px, `padding: 7px 20px` (12 px laterales en móvil), borde inferior `mt-border`, fondo blanco, 13 px.
- Izquierda: ruta (`nav aria-label="Ruta de navegación"`, 12 px, `mt-muted`, separador `ChevronRight` 13 px): `CMS` (enlace a `/admin`) › [sección padre si aplica, enlace] › **página actual** (`aria-current="page"`, `mt-ink`). Ejemplos: Inicio → `CMS › Salidas y cupos`; editor → `CMS › Programas (MTPE) › Editar programa`; catálogos → `CMS › Catálogos Maestros`.
- Derecha (`gap 12px`): búsqueda global y «Nuevo programa» (si `can("programs.write")`) — decisión D1; avatar circular 32 px, fondo `mt-blue-soft`, texto `mt-blue-dark` 11 px peso 760 con las iniciales del correo; correo en 12 px negrita (oculto en móvil). El avatar abre un menú con «Cerrar sesión».

## UX-4 · Estados

- Sin sesión (`/admin/login`): sin marco.
- Rol sin permiso de edición en la pantalla: el aviso «Solo lectura» existente se mantiene en el encabezado de la pantalla.
- El contador de salidas próximas a retirarse se muestra como insignia junto a «Salidas y cupos» (texto 11 px, fondo `mt-orange-soft` `#fff0e3`, texto `mt-orange-ink` `#ab490e`); si falla la carga, «No se pudo cargar» con «Reintentar» como hoy.
