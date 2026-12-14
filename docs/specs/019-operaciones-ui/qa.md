# Spec 019 · QA consolidado de Operaciones

Fecha: 2026-12-14 · Rama `AdriannDev/s019-qa` sobre `feat/019-operaciones-ui` (incluye `14f6d79`, subida de imágenes por route handler) · Veredicto inicial: CAMBIOS REQUERIDOS (Q0). **Veredicto final: APROBADO CON NOTAS** tras `1c20a56` (Q0), `563fc7c` (Q1) y `1c77c13` (Q2); ver «Cierre».

## Entorno

| Elemento | Valor |
|---|---|
| App | `next dev -p 3217` (Next.js 16, Turbopack) sobre la BD desechable de QA (PostgreSQL 18, Railway `develop`), Node 24.22.1 |
| Prototipo | `prototipos-mega-web/operaciones-next` @ `7ab149e`, `npm run dev -- -p 3000`, datos de `lib/seed.ts` |
| Navegador | Chromium headless shell 1234 (Playwright), viewport 1280×900 y 1440×900, capturas a página completa |
| axe | axe-core del repo, `runOnly: wcag2a, wcag2aa, wcag21aa, best-practice`, documento completo |
| Usuarios | `qa-editor-<rol>@example.test` para los 5 roles |
| Salidas usadas | Ficha `86793f79…` (Turquía y Grecia, 1 jun. 2027, borrador, 4 reservas); round trips en `922b7db8…` (Europa clásica con Praga, 20 dic. 2026, publicada) y `c7f6919d…` (Japón y Corea, 18 dic. 2026, alerta negra) |

«Hoy» fue el 14 dic. 2026 (America/Lima). Los round trips dejaron datos en la BD de QA: un movimiento +2, una reserva anulada, una nota, un plazo atendido y el umbral de últimos cupos de `922b7db8…` en 4.

## Capturas (`qa/`)

Todas a página completa salvo los diálogos y la campana (viewport). `proto` = prototipo, `app` = esta rama.

| Pantalla | 1280 proto | 1280 app | 1440 proto | 1440 app |
|---|---|---|---|---|
| Dashboard | `dashboard-1280-proto.png` | `dashboard-1280-app.png` | `dashboard-1440-proto.png` | `dashboard-1440-app.png` |
| Consolidado | `consolidado-1280-proto.png` | `consolidado-1280-app.png` | `consolidado-1440-proto.png` | `consolidado-1440-app.png` |
| Programas | `programas-1280-proto.png` | `programas-1280-app.png` | `programas-1440-proto.png` | `programas-1440-app.png` |
| Programa (detalle) | `programa-detalle-1280-proto.png` | `programa-detalle-1280-app.png` | `programa-detalle-1440-proto.png` | `programa-detalle-1440-app.png` |
| Reservas | `reservas-1280-proto.png` | `reservas-1280-app.png` | `reservas-1440-proto.png` | `reservas-1440-app.png` |
| Alertas | `alertas-1280-proto.png` | `alertas-1280-app.png` | `alertas-1440-proto.png` | `alertas-1440-app.png` |
| Ventas | `ventas-1280-proto.png` | `ventas-1280-app.png` | `ventas-1440-proto.png` | `ventas-1440-app.png` |
| Ficha · Pasajeros | `ficha-pasajeros-1280-proto.png` | `ficha-pasajeros-1280-app.png` | `ficha-pasajeros-1440-proto.png` | `ficha-pasajeros-1440-app.png` |
| Ficha · Notas e imágenes | `ficha-notas-1280-proto.png` | `ficha-notas-1280-app.png` | `ficha-notas-1440-proto.png` | `ficha-notas-1440-app.png` |
| Ficha · Movimientos | `ficha-movimientos-1280-proto.png` | `ficha-movimientos-1280-app.png` | `ficha-movimientos-1440-proto.png` | `ficha-movimientos-1440-app.png` |
| Ficha · Datos | `ficha-datos-1280-proto.png` | `ficha-datos-1280-app.png` | `ficha-datos-1440-proto.png` | `ficha-datos-1440-app.png` |
| Ficha · Plazos | `ficha-plazos-1280-proto.png` | `ficha-plazos-1280-app.png` | `ficha-plazos-1440-proto.png` | `ficha-plazos-1440-app.png` |
| Campana abierta | `campana-1280-proto.png` | `campana-1280-app.png` | `campana-1440-proto.png` | `campana-1440-app.png` |
| Diálogo datos operativos | `dialogo-operacion-1280-proto.png` | `dialogo-operacion-1280-app.png` | `dialogo-operacion-1440-proto.png` | `dialogo-operacion-1440-app.png` |
| Diálogo nueva reserva | `dialogo-reserva-1280-proto.png` | `dialogo-reserva-1280-app.png` | `dialogo-reserva-1440-proto.png` | `dialogo-reserva-1440-app.png` |
| Diálogo editar reserva | `dialogo-editar-reserva-1280-proto.png` | `dialogo-editar-reserva-1280-app.png` | `dialogo-editar-reserva-1440-proto.png` | `dialogo-editar-reserva-1440-app.png` |
| Diálogo movimiento | `dialogo-movimiento-1280-proto.png` | `dialogo-movimiento-1280-app.png` | `dialogo-movimiento-1440-proto.png` | `dialogo-movimiento-1440-app.png` |
| Diálogo acción sobre plazo | `dialogo-plazo-1280-proto.png` | `dialogo-plazo-1280-app.png` | `dialogo-plazo-1440-proto.png` | `dialogo-plazo-1440-app.png` |
| Diálogo anular pasajero | — | `dialogo-anular-1280-app.png` | — | — |

Las capturas de tareas anteriores (`marco-*`, `editor-operacion-*`, `ficha-reserva-dialog-*`) se conservan. Revisión visual lado a lado: estructura, componentes, textos e iconos coinciden con el prototipo; las diferencias de cifras vienen de los datos (BD real frente a `seed.ts`). Diferencias intencionadas: DM Sans/Manrope (D3), «Ver salidas en CMS» en la cabecera de la ficha (spec §2) y sin «Simular salida» ni «Editar programa» (D4).

**Desbordamiento horizontal de la página** (`scrollWidth − clientWidth`): **0** en las 12 pantallas de la app y del prototipo, a 1280 y a 1440 px.

## Teclado (administrador, 1280 px)

| Zona | Resultado |
|---|---|
| Marco y menú | «Saltar al contenido» primero; logo, «Contraer menú» y los 7 enlaces del menú de 227×44 px; migas; campana; cuenta. Foco visible (outline de 2 px) en todos. «Contraer menú» ⇄ «Expandir menú» con Enter y `aria-expanded` correcto. |
| Campana | Enter abre (`aria-expanded=true`); Tab recorre «Cerrar», las 5 filas (316×54 px), «Ver alertas» y «Marcar como leídos»; Escape cierra y el foco vuelve a la campana. |
| Dashboard | Filtro de mes, botones de leyenda de los 2 gráficos (≥ 44 px), «Ver todas las alertas» y región desplazable «Alertas por plazo» enfocable. |
| Consolidado | Exportar CSV, filtros rápidos de la tarjeta, regiones por zona y aerolínea, Buscar, 4 selects, «Más filtros» y «Columnas» (`summary`), «Limpiar filtros», «Grilla de salidas» enfocable y cabeceras ordenables como botones de 44 px. |
| Ficha | «Ver salidas en CMS», «Consolidado», 4 pestañas (enlaces de 44 px), «Registrar reserva», «Lista de pasajeros» enfocable, lápices de 44×44 px. |
| Diálogos | Reserva y movimiento: el foco entra en el primer campo, Tab y Shift+Tab no salen del diálogo (en 40 pulsaciones), Escape cierra y devuelve el foco al botón que lo abrió. |
| Alertas | Filtro de nivel, 4 tarjetas-botón, región «Alertas por plazo» enfocable y enlaces de programa. |

Objetivos por debajo de 44 px: «Contraer menú» 28×28, campana 34×34, migas 18 px de alto, enlaces de programa en tablas de 16–32 px de alto (ver hallazgos).

## axe

| Alcance | Ejecuciones | Violaciones |
|---|---|---|
| 12 pantallas como administrador | 12 | 0 |
| Campana abierta y diálogos abiertos (reserva, editar reserva, anular pasajero, datos operativos, movimiento, plazo) | 7 | 0 |
| 12 pantallas como producto, reservas, ventas y marketing | 48 | 0 |
| **Total** | **67** | **0** |

## Matriz de roles (R2)

Comprobada en el navegador con cada rol; «PII» = nombres, pasaportes, N.º ID o asesores de pasajeros presentes en el HTML servido.

| Pantalla | administrador | producto | reservas | ventas | marketing |
|---|---|---|---|---|---|
| Menú | 7 entradas | 7 | 7 | 7 | sin «Reservas» |
| Dashboard, Alertas, Ventas | ve | ve | ve | ve | ve, sin PII |
| Consolidado | «Acciones» con editar datos y pasajeros; Exportar CSV | igual que administrador | «Acciones» sin editar | «Acciones» sin editar | sin columna «Acciones»; sin PII |
| Programas | + «Nuevo programa / Nueva salida en CMS» | igual | sin enlaces al CMS | sin enlaces al CMS | sin enlaces al CMS |
| Programa (detalle) | columna «Pasajeros», «Editar en CMS», «Nueva salida en CMS» | igual | «Pasajeros», sin CMS | «Pasajeros», sin CMS | sin columna «Pasajeros» |
| `/reservas` | ve | ve | ve | ve | redirige al Dashboard, sin PII |
| Ficha · pestañas | 4 | 4 | 4 | 4 | Movimientos y Datos |
| Ficha · Pasajeros | «Registrar reserva» y lápices | solo lectura | «Registrar reserva» y lápices | solo lectura | `/pasajeros` y `/notas` → 307 a `/datos`, sin PII |
| Ficha · Movimientos | «Registrar movimiento» | «Registrar movimiento» | «Registrar movimiento» | solo lectura | solo lectura |
| Ficha · Datos | «Editar datos» | «Editar datos» | solo lectura | solo lectura | solo lectura |
| Ficha · Plazos | «Registrar acción» | solo lectura | «Registrar acción» | solo lectura | solo lectura |

Coincide con `permissions.ts` y la tabla de la 016 (`bookings.write` incluye las acciones sobre plazos, por eso Producto no las ve). Marketing, por petición directa (HTML y `RSC: 1`) a `/reservas`, `/salidas/{id}/pasajeros`, `/notas`, `/datos`, `/plazos` y `/consolidado`: ninguna respuesta contiene PII, `passport` ni `"bookings"`.

## Round trips en la BD de QA (administrador, por la UI)

| Paso | Resultado |
|---|---|
| Movimiento «Ampliación» +2 con motivo | Toast «Movimiento registrado.»; cupo vigente 12 → 14; API pública `/api/programas/18301`, salida 20 dic.: `quota` 12 → **11** (14 − 3 vendidas). El 12 previo era un dato sembrado sin recalcular. |
| Cerrar sin motivo | Bloqueado: «Indica el motivo del cierre o anulación.», el diálogo sigue abierto. |
| Cerrar con motivo | Cabecera «Cerrado» sin recargar; la salida **desaparece** de la API pública; `state_changes` `publicado → retirado`, `source = operaciones`. |
| Reabrir | Toast «Datos operativos guardados.»; cabecera «Abierto»; la salida **vuelve** a la API pública con `quota` 11; `state_changes` `retirado → publicado`. |
| Reserva con 2 pasajeros (Zoe, luego Ana) | «Reserva guardada.»; la lista conserva el orden introducido; 5 PAX vendidos; `quota` pública 11 → **9**. |
| Anular la reserva | Sin motivo: «Indica el motivo de la anulación.»; con motivo se anula (sin opción de eliminar); 3 PAX; `quota` pública vuelve a **11**. |
| Nota | «Nota guardada.»; la nota aparece y la pestaña pasa a «Notas e imágenes (2)» (2 notas en BD). |
| Acción sobre plazo (T/L aéreo vencido, negra) | «Acción registrada.»; el plazo queda «Atendida» con la resolución; campana **6 → 5** no leídos; contador del menú y KPI «Salidas prioritarias» **4 → 3**. |
| Versión obsoleta | Pestaña B guarda los datos operativos; la A guarda después: toast «Otra persona cambió esta salida. Se cargaron los datos actuales.», el diálogo se cierra y la vista muestra el valor de B (umbral 4). |

## Hallazgos

| ID | Nivel | Hallazgo | Dónde | Estado |
|---|---|---|---|---|
| Q0 | P1 | `npm run dup` (`jscpd --threshold 3 --exit-code 1 src`, dentro de `npm run check`) termina con código 1: hay 1 clon de 7 líneas entre el pie del visor de imágenes de las notas y el panel lateral de pasajeros. Ya falla en la integración `8fa4ca0`, antes de `14f6d79`. La CI de la rama de la spec no pasa. | `src/app/admin/operaciones/salidas/[id]/[[...vista]]/_ficha/notes-board.tsx:166-172` y `_ficha/passenger-board.tsx:126-132` | **Corregido** en `1c20a56` (`attachment-dialog.tsx` compartido; `npm run dup` = 0 en `563fc7c`) |
| Q1 | P2 | Al reabrir una salida, el campo «Motivo» está oculto pero se envía el motivo del cierre anterior: `state_changes` y `state_reason` registran la reapertura con el motivo del cierre («QA 019: cierre de prueba»). La auditoría queda confusa, pero no se pierde ningún dato. | `src/app/admin/operaciones/_editors/operation-editor.tsx:79,119` | **Corregido** en `563fc7c`: la reapertura envía `reason: null` y el campo oculto se vacía (tests del editor) |
| Q2 | P2 | Objetivos < 44 px (R10/UX7): enlaces de programa en tablas de alertas de 16–32 px de alto, migas de 18 px, «Contraer menú» de 28×28 y campana de 34×34. | `_ui/alert-table.tsx`, marco `_shell` | **Corregido** en `1c77c13` (T2b): área de pulsación de 44 px medida en enlaces de alertas, migas, «Contraer menú» y campana |
| Q3 | P3 | La leyenda del anillo «Distribución de salidas» no muestra «Vendidos» cuando vale 0, mientras que el Consolidado sí muestra «Vendidos 0» (no se comprobó cómo se comporta el prototipo con 0). Además, «Salidas totales» roza el anillo a 1280 px. | `_dashboard/charts.tsx` | Abierto → backlog |
| Q4 | P3 | Marketing en `/reservas` recibe HTTP 200 con redirección en el cliente hacia el Dashboard (`/pasajeros` y `/notas` sí devuelven 307). No se filtran datos. | `reservas/page.tsx` | Abierto → backlog |
| Q5 | P3 | El contador de la campana (no leídos con fecha) y el del menú (negras y rojas) difieren por diseño; el catálogo de Programas lista solo programas con salidas desde hoy (D8). | — | Por diseño (019-followups) |
| F1 | P2 | «MTPE MTPE-18302» en AlertTable. | `_ui/alert-table.tsx` | **Corregido**: muestra «MTPE-18302» (`dashboard-1280-app.png`) |
| F2 | — | La ficha debe aceptar `/datos` para Marketing (Ventas enlaza allí). | ficha | **Verificado**: 200, y `/pasajeros` y `/notas` redirigen a `/datos` |

Sin P0. El único P1 (Q0) y los P2 Q1 y Q2 están corregidos; quedan abiertos solo P3 (Q3, Q4) y Q5 por diseño.

## Sensores (sin cambios en `src/`)

| Comando | Resultado |
|---|---|
| `eslint --max-warnings 0` | 0 |
| `knip` | 0 |
| `jscpd --threshold 3 --exit-code 1 src` | **1**: 1 clon, 7 líneas, 0,02 % (Q0); el mismo resultado en `8fa4ca0` |
| `tsc --noEmit` | 2 en este worktree: a su `node_modules` le faltan los tipos de `next` (no hay `next/server.d.ts` ni `node_modules/.bin`), así que hay que repetirlo con `npm ci` |

## No verificado

- Imágenes privadas en R2 (subida, galería, visor y URL firmada ≤ 300 s, R7): el bucket privado no está configurado en QA y la ficha muestra «Las imágenes no están disponibles en este momento». La cubren los tests de acción y de página de T6.
- Cambio de `?mes=` en vivo en el Dashboard y en Ventas, y los tooltips al pasar el ratón por los gráficos (pendiente de T3).
- «Exportar CSV» descargado y abierto (R9): lo cubre el test de la función de exportación.
- Anulación de un pasajero individual de principio a fin: se capturó su diálogo, pero el round trip anuló la reserva completa.

## Cierre (coordinador, 2026-12-14)

Sobre `feat/019-operaciones-ui` @ `563fc7c` (todas las tareas, la QA y las correcciones integradas), con `npm ci`:

| Comprobación | Resultado |
|---|---|
| `npm run lint`, `typecheck`, `dup`, `knip` | 0, 0, 0 (0 clones), 0 |
| `npm run build` | 0 |
| `npm run db:generate` | «No schema changes» |
| Suite completa con la BD de pruebas (`1c20a56`) | 118/118 archivos, 1930/1930 tests |
| `src/lib/operations`, `src/app/admin`, `src/app/api` con la BD de pruebas (`563fc7c`) | 57/57 archivos, 699/699 tests |

Recuento abierto: **P0 0 · P1 0 · P2 0 · P3 2** (Q3, Q4) + Q5 por diseño. Veredicto: **APROBADO CON NOTAS**.
