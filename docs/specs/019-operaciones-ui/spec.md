# Spec 019 · Pantallas de Operaciones

Estado: **aprobada** por el responsable (2026-12-13)
Diseño de origen: `docs/superpowers/specs/2026-12-11-prototipo-fidelidad-y-operaciones-design.md` (§2 regla de prioridad, §4 roles, §5 cupo, §7 datos personales, §9 fase 4).
Referencia: `prototipos-mega-web` @ `7ab149e` — `operaciones-next/app/admin/operaciones/`, `operaciones-next/components/` (`shell.tsx`, `operations-notices.tsx`, `dashboard.tsx`, `charts.tsx`, `consolidated.tsx`, `operations-views.tsx`, `departure-detail.tsx`, `editors.tsx`, `ui.tsx`), `operaciones-next/lib/operations.ts` (reglas y formatos) y `operations.css`.
UX: `ux.md`. ADR: `docs/arquitectura/adr/ADR-009-graficos-recharts.md`. Plan: `docs/superpowers/plans/2026-12-13-019-operaciones-ui.md`.
Depende de: 014 (roles y marco), 016 (modelo de Operaciones) y 018 (kit `_ui`, rejilla Excel). Sin migraciones. Dependencias nuevas: `recharts` y `react-is` (ADR-009).

## 1. Problema y objetivo

La spec 016 dejó el modelo y las escrituras de Operaciones (cupo inicial, movimientos, estado operativo, reservas, pasajeros, plazos, notas, imágenes privadas, auditoría), pero no hay ninguna pantalla: Reservas sigue con el Excel. Al terminar esta spec, `/admin/operaciones` tiene todas las pantallas del prototipo con datos reales, permisos por rol comprobados en el servidor, y la web pública sigue recibiendo el disponible sin intervención manual.

Uso interno y solo escritorio (D6). «Hoy» es America/Lima (`todayIn`), nunca la fecha fija del prototipo.

## 2. Pantallas

Todas bajo `/admin/operaciones`, con el menú lateral propio de Operaciones (D2).

| Pantalla | Ruta | Qué muestra |
|---|---|---|
| Dashboard | `/admin/operaciones` | Filtro «Mes de salida»; 4 KPI (Avance de ventas, Sillas disponibles, Salidas prioritarias, Sillas por gestionar); barras «Venta de sillas por mes de salida» (vendidas frente a disponibles, leyenda que oculta series); anillo «Distribución de salidas» (Disponibles, Vendidos, Cerrados y anulados, Sin cupo; segmento seleccionable, total al centro); panel «Prioridades comerciales» con las 7 primeras alertas y «Ver todas las alertas». |
| Consolidado | `/consolidado` | 3 tarjetas (Bloqueos disponibles con filtros rápidos; Bloqueos por zona; Bloqueo por aerolínea); filtros visibles (Buscar, Zona, Aerolínea, Mes, Estatus), «Más filtros» (Tipo, Alerta, Desde, Hasta, Visibilidad web) y «Columnas»; leyenda de filtros activos con «Limpiar filtros»; tabla Excel ordenable con separadores de mes, columnas fijas a izquierda y «Acciones» a la derecha (editar datos internos, ver pasajeros); pie con totales; «Exportar CSV». |
| Programas | `/programas`, `/programas/[codigo]` | Catálogo con buscador (Programa, MTPE o zona) y conteos por nivel de alerta; detalle con las salidas del programa (Fecha, Aerolínea, Tipo, Disponibles, Estatus, Alerta, Pasajeros) y enlaces «Editar en CMS», «Nueva salida en CMS». |
| Reservas | `/reservas` | «Buscar salida»: Programa, Salida, Aerolínea, PAX vendidos, Notas, Imágenes, «Ver lista». Oculta y rechazada para Marketing. |
| Alertas | `/alertas` | 4 tarjetas de nivel que filtran (Negra · Vencida, Roja, Ámbar, Gris, con su rango y acción); filtro «Nivel de alerta»; tabla «Plazos por salida» con «En N días» / «Venció hace…» y enlace de gestión a la vista de plazos. |
| Ventas | `/ventas` | «Venta de sillas de bloqueos»: filtro por mes, 4 KPI, tabla «Avance por salida» con barra de avance y «Estado de venta» (Venta completa, En venta, Sin ventas, Sin cupo). |
| Ficha de salida | `/salidas/[id]/[[...vista]]` | Cabecera (nombre, MTPE · fecha · aerolínea · ruta, estatus, «Ver salidas en CMS», «← Consolidado»); 4 tarjetas (Cupo inicial, Cupo vigente, PAX vendidos, Disponibles con etiqueta web); pestañas Pasajeros, «Notas e imágenes (n)», Movimientos, «Datos de la salida»; vista `plazos` sin pestaña (se llega desde Alertas y la campana). |
| Campana | barra superior | «Avisos de devolución»: contador de no leídos, hasta 5 filas por nivel, clic = marcar leído y abrir `plazos`, «Ver alertas», «Marcar como leídos», vacío «Estás al día con tus avisos.» |

Diálogos (`AdminDialog` del kit 018): datos internos de la salida (`OperationEditor`: tarifa, tipo, cupo inicial, umbral, estatus operativo con motivo, PT y cantidad, días de T/L aéreo y PT con fecha calculada, plazos adicionales), reserva con pasajeros (`BookingEditor`), acción sobre plazo (`DeadlineActionEditor`), movimiento de cupo (`MovementEditor`), anular reserva o pasajero con motivo.

## 3. Backend (sin migraciones)

Lecturas nuevas en `src/lib/operations/` (o donde indique `mapa-de-codigo.md`), con tests sobre la base de pruebas; las escrituras ya existen (016).

| ID | Cambio |
|---|---|
| B1 | Fila de Operaciones por salida: datos del CMS (MTPE, programa, zona, aerolínea, ruta, fecha, duración, visibilidad web) + datos internos + garantizadas, vendidas, disponibles, estatus derivado y nivel de alerta, con las reglas de `rules.ts`. Base del Consolidado, Programas, Reservas, Ventas y Dashboard. |
| B2 | Agregados del Dashboard y Ventas por mes de salida: KPI del prototipo (`dashboard.tsx:15-23`, `operations-views.tsx:142-172`), serie mensual vendidas/disponibles y distribución de salidas. Definidos de forma que añadir otra dimensión (aerolínea, asesor, agencia) sea otra consulta, sin cambiar el modelo. |
| B3 | Alertas: lista de plazos con nivel (solo `bloqueo` en operación con disponible > 0, clave salida + plazo + nivel, «sin fecha límite» si falta el T/L aéreo); no leídos por usuario cruzando `alert_reads`; últimos 5 para la campana. |
| B4 | Ficha de salida: datos internos, movimientos, plazos (incluido el T/L aéreo calculado), reservas con pasajeros (`bookings.view`), notas y adjuntos con URL firmada ≤ 300 s, contadores. |
| B6 | Escrituras compuestas todo o nada (D9): guardar los datos internos de la salida (tarifa, tipo, cupo inicial, umbral, PT, días de T/L, estatus con motivo y plazos adicionales) y guardar una reserva con sus pasajeros nuevos o editados, cada una en una transacción que reutiliza la lógica de la 016 y comprueba las versiones implicadas. |
| B5 | Server actions en `src/app/admin/operaciones/**/actions.ts` sobre las funciones de la 016, con `requireRole`, `version` (ADR-005), mensajes de conflicto y revalidación; `markAlertsRead`. |

## 4. Requisitos

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| R1 | Las pantallas de §2 **deberán** seguir al prototipo en estructura, componentes, textos e interacciones, salvo las excepciones de §6. | Capturas lado a lado a 1280 y 1440 px en `qa/`; `qa.md` sin P0 ni P1. |
| R2 | Cada pantalla, pestaña, columna y acción **deberá** respetar la matriz de permisos (`permissions.ts`, diseño §4): Marketing no ve ni recibe reservas ni pasajeros (rutas, pestañas, columnas y acciones ocultas y rechazadas en el servidor); los demás ven y editan según su clave. | Tests de página y de acción por los 5 roles; `guard.test.ts` en verde. |
| R3 | Los números (garantizadas, vendidas, disponibles, estatus, nivel de alerta) **deberán** salir de las reglas de la 016 y coincidir en todas las vistas y en la web pública. | Tests de B1–B3 contra `rules.ts`; misma salida con el mismo valor en Consolidado, Ficha y Dashboard. |
| R4 | Toda escritura **deberá** enviar la `version` que corresponde (tabla de la 016) y mostrar un aviso y refrescar ante `conflict`. | Tests con versión obsoleta. |
| R5 | Cerrar, anular, anular reserva o pasajero y mover cupo **deberán** pedir motivo; no habrá «eliminar» de reservas ni pasajeros. | Tests de acción y de página. |
| R6 | Cerrar o anular en Operaciones **deberá** retirar la salida de la web y reabrir republicarla (016), y la pantalla lo **deberá** reflejar sin recargar a mano. | Test de acción + comprobación en QA. |
| R7 | Las imágenes **deberán** subirse al bucket privado (JPEG 1280 px, ADR-008) y mostrarse solo con URL firmada ≤ 300 s, sin guardarse en caché pública. | Tests de acción y de página. |
| R8 | La campana y el contador del menú **deberán** reflejar los no leídos por usuario y marcarlos al abrir o con «Marcar como leídos». | Tests de B3 y de la acción. |
| R9 | «Exportar CSV» del Consolidado **deberá** exportar las filas y columnas visibles con `;`, BOM UTF-8 y protección contra inyección de fórmulas, sin datos de pasajeros. | Test de la función de exportación. |
| R10 | Accesibilidad AA: objetivos ≥ 44 px, foco visible, texto ≥ 12 px con contraste AA, estado con icono o texto, tablas desplazables enfocables, diálogos con foco atrapado y devuelto, gráficos con resumen textual. | axe sin hallazgos y prueba de teclado en `qa.md`. |

## 5. No debe cambiar

- El modelo de datos (sin migraciones) y las reglas de `rules.ts`.
- La web pública, el API público y el CMS (salvo la entrada «Operaciones» del menú).
- La matriz de permisos de las specs 014 y 016.

## 6. Decisiones

- **D1 · Gráficos** (responsable, 2026-12-13): `recharts` como el prototipo (ADR-009), pensando en futuras estadísticas por aerolínea, asesor o agencia.
- **D2 · Navegación** (diseñador, aprobada con la spec): menú lateral propio de Operaciones (Dashboard, Consolidado, Programas, Reservas, «Alertas de acción» con contador de negras y rojas, «Venta de sillas», «Volver al CMS»), plegable, y entrada «Operaciones» en el menú del CMS. Misma barra superior con migas «CMS › Operaciones › [página]» y la campana.
- **D3 · Fuentes** (diseñador, aprobada con la spec): DM Sans y Manrope (014), no Inter del prototipo.
- **D4 · Descartes** (diseño §6): sin «Simular salida» ni «Editar programa»; todo programa y salida nacen en el CMS; los botones del prototipo que llevan al CMS se conservan como enlaces.
- **D5 · Datos personales** (diseño §7): sin enmascarar pasaporte ni nacimiento y sin auditar lecturas; altas, cambios y anulaciones auditados (016); reservas y pasajeros se anulan, no se borran.
- **D6 · Solo escritorio** (responsable, 2026-12-13): aceptación a 1280 px (mínimo) y 1440 px, sin desbordamiento horizontal de la página; 360 y 768 px no son criterio.
- **D8 · Salidas que se muestran** (responsable, 2026-12-13): por defecto, salidas de hoy (America/Lima) en adelante en Consolidado, Programas, Reservas, Ventas, Alertas y Dashboard; las pasadas se consultan con «Desde/Hasta» del Consolidado y su ficha sigue accesible por enlace. Entran las salidas en borrador (tienen cupo inicial) con la etiqueta «No visible en web»; «Vista web» usa el mismo criterio que el catálogo público.
- **D9 · Guardado todo o nada** (diseñador): los diálogos de datos internos y de reserva con pasajeros guardan en una sola transacción (B6); un `conflict` no deja cambios a medias.
- **D10 · Rutas** (diseñador): para el menú propio (D2), `/admin/operaciones` no usa el marco del CMS; se separan los layouts de `/admin` con grupos de rutas (o un layout condicionado) sin cambiar las URLs del CMS.
- **D7** · Rutinarias: los filtros del Consolidado trabajan en el cliente sobre todas las filas (cientos de salidas), sin paginar; las imágenes se aceptan en JPG, PNG o WebP de hasta 5 MB y se guardan como JPEG; la ficha usa segmentos de ruta como el prototipo (`/salidas/[id]/pasajeros`, `/notas`, `/movimientos`, `/datos`, `/plazos`).
- **D11 · Color por zona** (responsable, 2026-12-22): la barra que precede al código MTPE en el Consolidado usa Medio Oriente `#fdb913`, Europa `#005baa`, Caribe `#32bcad`, Sur América `#50b848`, Asia `#b8292f`, Centro América `#a6ce39`, Estados Unidos `#32327f`, África `#e07e27`, Canadá `#ed1b34`, Cruceros `#94b0be` y México `#a6ce39` (repetido a propósito). La zona se reconoce sin distinguir mayúsculas, tildes ni espacios, y también como «Sudamérica», «Centroamérica» o «Crucero». Sin zona o con otra zona, gris `#687b95`.
