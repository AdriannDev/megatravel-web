# Spec 018 · UX

Referencia: prototipo @ `7ab149e` (`cms-prototipo/src/`), corriendo con `npm run dev -- -p 3000` en `operaciones-next`, ruta `/admin`. Detalle por pantalla en `brechas.md` §1 y componentes en §2.

| ID | Criterio |
|---|---|
| UX1 | Fidelidad de escritorio a 1280 y 1440 px contra el prototipo, con capturas lado a lado en `qa/` por pantalla y sin desbordamiento horizontal de la página (D5: el CMS es solo de escritorio; 360 y 768 px no son criterio). |
| UX2 | Kit mínimo en `src/app/admin/_ui/`: clases de botón, campo, pastilla y segmentado (`styles.ts`), `PageHeader`, `AdminDialog` (`<dialog>` nativo), `ConfirmDelete` (2 pasos con recuento en cascada), `StatePill` (icono + texto), `SafeImage`, `Toaster` con `useToast()` (`aria-live=polite`; errores con `role=alert`). Nada más hasta un tercer uso real. |
| UX3 | Tabla «estilo Excel»: CSS compartido `.mt-excel-grid*` y los 6 tokens de rejilla de `brechas.md` §3, columnas congeladas, región desplazable con `tabIndex=0`, celdas editables como `<button>` con popover; Enter guarda, Escape cancela. |
| UX4 | Cupo: popover con «Cupos disponibles», «Motivo» (≤ 380) y ayuda «Garantizadas: N». |
| UX5 | Solo lectura: pastilla en `PageHeader`; los controles que el rol no puede usar se ocultan, no se desactivan. |
| UX6 | Textos del prototipo en español; «Últimos cupos»; precios con `formatUsd`. |
| UX7 | Objetivos ≥ 44 px (relleno o área táctil), foco visible, texto ≥ 12 px en `mt-muted` o más oscuro, nunca solo color. |
| UX8 | Iconos `lucide-react`; DM Sans y Manrope ya cargadas (014). |
