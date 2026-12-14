# Spec 008 · QA de Administración

**Veredicto final · APROBADO** tras el re-test del 2026-12-14 sobre `bfe62c1` en `AdriannDev/s008-retest`. Los dos P1 quedaron cerrados y el P2 no aplica.

La QA inicial se hizo en `AdriannDev/s008-qa` sobre la base integrada `7782da7` (T1 `5624d6e`, T2 `3d5a662`, T3 `7782da7`, T4 `1eb1d40`). [Spec](spec.md) · [UX](ux.md) · [Plan](../../superpowers/plans/2026-12-14-008-administracion.md).

## Hallazgos

| Nivel | Criterio | Estado | Evidencia inicial y cierre |
|---|---|---|---|
| P1 | UX7, R8 · Foco de «Aplicar filtros» | Cerrado | En la QA inicial, `Enter` sobre «Aplicar filtros» con un registro dejó el foco en `BODY` a ambos anchos. El siguiente `Tab` fue a «Saltar al contenido» a 1280 px y a «Configuración y Plantillas» a 1440 px. «Limpiar filtros» sí llevó el foco a `#resultados`. En el re-test, las ocho combinaciones de «Aplicar filtros» dejaron el foco en `#resultados`. |
| P1 | UX9, R8 · Nombre accesible en el menú | Cerrado | Axe registró `label-content-name-mismatch` (WCAG 2.5.3 A) sobre `a[aria-label="Salidas y cupos"]` en Usuarios e Historial a 1440 px y Configuración y Usuarios a 1280 px. El re-test registró cero infracciones a ambos anchos y confirmó el nombre accesible con el rótulo y el contador. |
| P2 | R1, UX1 · Búsqueda de usuarios | No aplica | En `AdminSettingsView.tsx` del prototipo (`7ab149e`, líneas 142–203), la tarjeta contiene Nombre, Correo corporativo, Rol e «Invitar». El botón ejecuta `inviteUser` y la tabla recorre `users` directamente. UX4 prevé el diálogo «Crear usuario» para ese flujo de alta. [Comparativa a 1440 px](qa/t3-comparativa-usuarios-1440.png). |

## Re-test

`npx next dev -H 127.0.0.1 -p 3281` mediante el wrapper de QA. Playwright Core 1.66.0, Chromium 1234 (151.0.7922.34), axe-core 4.14.1 y ventanas de 1280×900 y 1440×900. Se usó una cuenta Administrador temporal. Al finalizar, la consulta de limpieza devolvió cero cuentas y sesiones asociadas.

### UX7 · Foco tras aplicar filtros

Cada caso partió de una carga nueva de Historial. Se activó «Aplicar filtros» con `Enter` sobre el botón o con clic y se leyó `document.activeElement` tras cargar los resultados. El total fue 109 con los filtros vacíos y 39 con `Registro = MTPE`. Las capturas de teclado ocultan los datos de las filas.

| Ancho | Filtros | `Enter` | Clic | Captura de teclado |
|---|---|---|---|---|
| 1280 px | Vacíos | `SECTION#resultados` | `SECTION#resultados` | [1280 px](qa/retest-historial-enter-vacio-1280.png) |
| 1280 px | Registro `MTPE` | `SECTION#resultados` | `SECTION#resultados` | [1280 px](qa/retest-historial-enter-registro-1280.png) |
| 1440 px | Vacíos | `SECTION#resultados` | `SECTION#resultados` | [1440 px](qa/retest-historial-enter-vacio-1440.png) |
| 1440 px | Registro `MTPE` | `SECTION#resultados` | `SECTION#resultados` | [1440 px](qa/retest-historial-enter-registro-1440.png) |

### UX9 · Axe y nombre accesible en el menú

Se ejecutó axe sobre cada página completa con `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa` y `best-practice`. En las páginas con menú, el análisis esperó a que este se expandiera y cargara el contador.

| Pantalla | Infracciones a 1280 px | Infracciones a 1440 px |
|---|---|---|
| Configuración y Plantillas | 0 | 0 |
| Usuarios | 0 | 0 |
| Historial de cambios | 0 | 0 |
| Cambio obligatorio de contraseña | 0 | 0 |
| Dashboard de Operaciones | 0 | 0 |

En ambas resoluciones, el nombre accesible fue «Salidas y cupos 3 salidas próximas a retirarse» en las tres pestañas y «Alertas de acción 3 alertas prioritarias» en el Dashboard. Ambos enlaces tomaron su nombre del contenido del enlace. El cambio obligatorio de contraseña se cargó con una sesión que muestra únicamente el formulario de cambio. [Menú Operaciones a 1280 px](qa/retest-menu-operaciones-1280.png) · [Menú Operaciones a 1440 px](qa/retest-menu-operaciones-1440.png).

Axe dejó 13 elementos del contenido del Dashboard en `incomplete` para `color-contrast` a cada ancho. Esa salida requiere evaluación manual de contraste. Los enlaces del menú y las cuatro pantallas de Administración quedaron sin resultados `incomplete`.

## Entorno y comandos

| Comando o recurso | Evidencia |
|---|---|
| Node 24.22.1 y `npm ci --no-audit --no-fund` | Código 0. Se instalaron 494 paquetes. |
| `npm run db:migrate` mediante el wrapper de QA | Código 0. Migración aplicada a `megatravel_qa` (PostgreSQL 18 en Railway develop). Se encontraron 12 cuentas preexistentes con nombre y último acceso sin dato. |
| `npx next dev -H 127.0.0.1 -p 3261` | App integrada probada con Chromium 1234, Playwright y axe-core a 1280×900 y 1440×900. Se usaron cuentas y programas sintéticos para las escrituras. Las capturas ocultan la contraseña temporal y los datos de cuentas preexistentes. |
| Prototipo Vite local, revisión `7ab149e` | Las tres pestañas a ambos anchos registraron `scrollWidth - clientWidth = 0`, también en la app. |
| `bash scripts/with-test-db.sh npm run check` | Código 1. Lint, typecheck, jscpd (0 clones) y knip pasaron. En Vitest, 35 suites fallaron y 95 pasaron. Se aprobaron 1393 pruebas y se omitieron 745. Las suites fallidas agotaron los 10 s por hook al preparar y limpiar los esquemas en PostgreSQL remoto. |
| `bash scripts/with-test-db.sh npx vitest run src/app/admin/guard.test.ts src/app/admin/administracion src/lib/admin scripts/admin-bootstrap.test.ts --hookTimeout=60000 --testTimeout=60000` | Código 0. 5 archivos, 116 pruebas aprobadas en 206,42 s. Se usaron los límites documentados para Railway. |
| `bash scripts/with-test-db.sh npx vitest run src/lib/content/programs.test.ts src/lib/content/clone.test.ts src/lib/content/public-detail.test.ts --hookTimeout=60000 --testTimeout=60000` | Código 0. 3 archivos, 130 pruebas aprobadas en 390,55 s. |
| `npm run build` mediante el wrapper de QA | Código 0. Compilación, TypeScript y generación de 28 páginas estáticas completadas. |

## Capturas de escritorio

En las comparativas, el prototipo está a la izquierda y la app a la derecha.

| Pantalla | 1280 px | 1440 px |
|---|---|---|
| Configuración y Plantillas | [Comparativa](qa/t3-comparativa-configuracion-1280.png) | [Comparativa](qa/t3-comparativa-configuracion-1440.png) |
| Usuarios | [Comparativa](qa/t3-comparativa-usuarios-1280.png) | [Comparativa](qa/t3-comparativa-usuarios-1440.png) |
| Historial de cambios | [Comparativa](qa/t3-comparativa-historial-1280.png) | [Comparativa](qa/t3-comparativa-historial-1440.png) |
| Historial sin resultados | [App](qa/t3-app-vacio-1280.png) | [App](qa/t3-app-vacio-1440.png) |
| Entrega de contraseña temporal | [App](qa/qa-app-temporal-redactada-1280.png) | [App](qa/qa-app-temporal-redactada-1440.png) |
| Cambio obligatorio de contraseña | [App](qa/t4-app-password-1280.png) | [App](qa/t4-app-password-1440.png) |
| Restaurar notas de hoteles | [App](qa/t4-app-restore-notes-1280.png) | [App](qa/t4-app-restore-notes-1440.png) |
| Restaurar notas de tarifas | [App](qa/t4-app-restore-rates-1280.png) | [App](qa/t4-app-restore-rates-1440.png) |
| Restaurar notas de suplementos | [App](qa/t4-app-restore-supplements-1280.png) | [App](qa/t4-app-restore-supplements-1440.png) |
| Restaurar condiciones | [App](qa/t4-app-restore-conditions-1280.png) | [App](qa/t4-app-restore-conditions-1440.png) |
| Usar aviso legal global | [App](qa/t4-app-restore-legal-1280.png) | [App](qa/t4-app-restore-legal-1440.png) |

Configuración conserva el armazón, el orden principal y el aviso legal. Usa filas por condición o nota, conserva etiqueta de contacto y términos generales, e incorpora suplementos según D4. Vigencia de cupos y Correos observados quedan fuera por D4, D8 y D12. Los filtros de Historial incorporan el contrato de §2 y D6. Los cinco roles, los estados y la creación directa siguen D1, D2 y UX4–UX6.

## Cobertura R1–R8

| Criterio | Evidencia |
|---|---|
| R1 · Fidelidad | Comparativas de las tres pestañas y capturas de T4 sobre la rama integrada. Sin desbordamiento horizontal en ninguna de las seis vistas de Administración. La tarjeta de Usuarios del prototipo corresponde al alta que UX4 traslada al diálogo «Crear usuario». |
| R2 · Permisos | Administrador recibió 200 y tres pestañas. Producto entró por redirección a Historial, vio una pestaña y recibió 404 al forzar Usuarios. Marketing, Ventas y Reservas carecían del enlace y recibieron 404 en las rutas de Administración. `guard.test.ts` y la suite de acciones pasaron. |
| R3 · Contraseña temporal | Alta de los cinco roles comprobada en la interfaz y en base. Contraseña visible una vez, descartada al cerrar, con retorno al botón de origen. El alta con el mismo correo en mayúsculas conservó una cuenta y mostró el conflicto. Tres rutas CMS redirigieron a cambio obligatorio y las tres rutas de subida respondieron 403 con sesión temporal. El formulario rechazó conservar la contraseña temporal, aceptó la nueva, revocó la segunda sesión, registró el acceso y rechazó la temporal en el siguiente login. |
| R4 · Ciclo de acceso | Por navegador, cambiar rol y desactivar revocaron sesiones. Reactivar conservó la revocación anterior. Restablecer revocó la sesión y permitió iniciar el cambio obligatorio con la nueva temporal. Desbloquear limpió contador y vencimiento y permitió volver a entrar. La suite dirigida cubrió la carrera entre las últimas cuentas elegibles. El bootstrap en QA creó la cuenta al faltar, conservó las modificaciones en la segunda ejecución y auditó una recuperación explícita. |
| R5 · Configuración | El editor histórico de Catálogos redirigió a Administración. Dos pestañas abiertas sobre una versión: el primer guardado actualizó número, aviso y condición y generó una fila de auditoría. El segundo obtuvo conflicto, conservó la versión y el recuento, y «Recargar versión actual» mostró el valor guardado. En la ficha pública, el enlace de la salida incluyó el número guardado, el programa y la fecha. Se vio el aviso global. Los valores iniciales se recuperaron al terminar. |
| R6 · Plantillas | Un alta real copió las notas y filas iniciales. Clonar conservó tres notas, condiciones propias y aviso propio. La ficha pública del clon conservó su aviso y sus condiciones después de modificar el programa de origen. Las cinco restauraciones confirmadas actualizaron su grupo y subieron la versión. Pasar a condiciones globales conservó la fila local. La restauración obsoleta conservó versión y recuento tras el primer guardado. La ficha pública mostró las condiciones y el aviso propios antes de restaurar, y los valores globales recién guardados después de restaurar. |
| R7 · Historial | Al combinar fecha, responsable, acción y registro, el navegador paginó 51 eventos empatados en 50 + 1 únicos. `04:59:59Z` quedó en el día anterior en Lima. Con el mismo filtro de cuenta, Administrador vio un evento y Producto cero. La suite dirigida cubrió las fuentes históricas, el recuento autorizado por rol, los campos privados, el rollback de una escritura y el historial tras borrar su registro. |
| R8 · Accesibilidad | El re-test verificó el foco en `#resultados` y registró cero infracciones de axe en Administración y el cambio obligatorio de contraseña a ambos anchos. La QA inicial verificó teclado y nombres accesibles en alta, cambio de rol, desactivación, reactivación, restablecimiento, desbloqueo y cinco confirmaciones de restauración. El foco inicial de alta va al nombre, el de las confirmaciones a «Cancelar». Se comprobó retención del foco y retorno al disparador, además de `aria-current` y foco al añadir una condición. La etiqueta de la casilla de condiciones y los botones de confirmación de Suplementos midieron 44 px de alto. Los cuatro avisos de contraste de Suplementos se midieron a ambos anchos, con razones de 13,97:1, 7,58:1, 7,58:1 y 6,25:1. |

## Cobertura pendiente

- Los fallos de la suite global se debieron al límite de 10 s por hook con PostgreSQL remoto. El orquestador ejecuta la suite completa con `--hookTimeout=60000`. La suite dirigida de Administración aprobó con ese límite. [Runbook de pruebas](../../ops/runbook.md).
- La subida normal de un archivo a R2 y la matriz de cada escritura de medios y Mega Blog quedaron fuera de la evidencia de navegador por falta de infraestructura de medios verificada.
- La medición de objetivos de 44 px cubrió las tres pestañas y controles de restauración descritos en R8. Falta una medición exhaustiva de todos los objetivos de los diálogos y del editor.
