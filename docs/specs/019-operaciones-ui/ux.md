# Spec 019 · UX

| ID | Criterio |
|---|---|
| UX1 | Fidelidad de escritorio a 1280 y 1440 px contra el prototipo, con capturas lado a lado en `qa/` por pantalla y sin desbordamiento horizontal de la página (D6). |
| UX2 | Reutilizar el kit de la 018 (`src/app/admin/_ui/*`: `PageHeader`, `AdminDialog`, `StatePill`, `Toaster`, estilos de botón, campo y segmentado) y la rejilla `.mt-excel-*`; tokens `--color-mt-*`. Piezas nuevas de Operaciones (tarjeta KPI, panel, tabla de alertas) en `src/app/admin/operaciones/_ui/` solo si se usan en 3 o más sitios. |
| UX3 | Colores de nivel de alerta del prototipo (negra, roja, ámbar, gris) como tokens `--color-mt-alert-*`, siempre con texto («Vencida», «En N días») además del color. |
| UX4 | Gráficos: colores del prototipo (vendidas `#0049FC`, disponibles `#FF7420`), tooltip, leyenda que oculta series, segmento seleccionable con total al centro; cargados en el cliente bajo demanda con un marcador del mismo alto; resumen textual accesible de cada gráfico. |
| UX5 | Solo lectura: los controles que el rol no puede usar se ocultan, no se desactivan; Marketing no ve Reservas, la pestaña Pasajeros ni las columnas e iconos de pasajeros. |
| UX6 | Textos del prototipo en español; fechas con `Intl` en es-PE; precios con `formatUsd`. |
| UX7 | Objetivos ≥ 44 px, foco visible, texto ≥ 12 px en `mt-muted` o más oscuro, nunca solo color; tablas desplazables con `tabIndex=0` y nombre accesible. |
| UX8 | Iconos `lucide-react` (ADR-007) con los mismos nombres que el prototipo. |
