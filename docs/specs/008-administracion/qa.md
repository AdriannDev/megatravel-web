# Spec 008 · QA de Administración

**Veredicto: CAMBIOS REQUERIDOS.** Dos hallazgos P1. Fecha 2026-12-14. Rama `AdriannDev/s008-qa`, base integrada `7782da7` (T1 `5624d6e`, T2 `3d5a662`, T3 `7782da7`, T4 `1eb1d40`). [Spec](spec.md) · [UX](ux.md) · [Plan](../../superpowers/plans/2026-12-14-008-administracion.md).

## Hallazgos

| Nivel | Criterio | Evidencia y condición de cierre |
|---|---|---|
| P1 | UX7, R8 · Foco de «Aplicar filtros» | En Historial, introducir un registro y pulsar `Enter` sobre «Aplicar filtros». Tras renderizar los resultados, `document.activeElement` es `BODY` a 1280 y 1440 px. El siguiente `Tab` lleva a «Saltar al contenido» a 1280 px y a «Configuración y Plantillas» a 1440 px. «Limpiar filtros» lleva el foco a `#resultados` en ambos anchos. |
| P1 | UX9, R8 · Nombre accesible en el menú | Axe registró `label-content-name-mismatch` (WCAG 2.5.3 A) sobre `a[aria-label="Salidas y cupos"]`. Se observó en Usuarios e Historial a 1440 px y se volvió a observar en Configuración y Usuarios a 1280 px tras una carga completa. El enlace muestra el rótulo y el contador de próximas retiradas. R8 exige cero hallazgos de axe en ambas resoluciones. |
| P2 | R1, UX1 · Búsqueda de usuarios | El prototipo muestra una tarjeta de búsqueda y filtro de rol encima de la tabla. La app pasa de las pestañas a «Crear usuario» y a la tabla. Las acciones de gestión siguen disponibles por fila. [Comparativa a 1440 px](qa/t3-comparativa-usuarios-1440.png). |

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
| R1 · Fidelidad | Comparativas de las tres pestañas y capturas de T4 sobre la rama integrada. Sin desbordamiento horizontal en ninguna de las seis vistas de Administración. Divergencia P2 en Usuarios. |
| R2 · Permisos | Administrador recibió 200 y tres pestañas. Producto entró por redirección a Historial, vio una pestaña y recibió 404 al forzar Usuarios. Marketing, Ventas y Reservas carecían del enlace y recibieron 404 en las rutas de Administración. `guard.test.ts` y la suite de acciones pasaron. |
| R3 · Contraseña temporal | Alta de los cinco roles comprobada en la interfaz y en base. Contraseña visible una vez, descartada al cerrar, con retorno al botón de origen. El alta con el mismo correo en mayúsculas conservó una cuenta y mostró el conflicto. Tres rutas CMS redirigieron a cambio obligatorio y las tres rutas de subida respondieron 403 con sesión temporal. El formulario rechazó conservar la contraseña temporal, aceptó la nueva, revocó la segunda sesión, registró el acceso y rechazó la temporal en el siguiente login. |
| R4 · Ciclo de acceso | Por navegador, cambiar rol y desactivar revocaron sesiones. Reactivar conservó la revocación anterior. Restablecer revocó la sesión y permitió iniciar el cambio obligatorio con la nueva temporal. Desbloquear limpió contador y vencimiento y permitió volver a entrar. La suite dirigida cubrió la carrera entre las últimas cuentas elegibles. El bootstrap en QA creó la cuenta al faltar, conservó las modificaciones en la segunda ejecución y auditó una recuperación explícita. |
| R5 · Configuración | El editor histórico de Catálogos redirigió a Administración. Dos pestañas abiertas sobre una versión: el primer guardado actualizó número, aviso y condición y generó una fila de auditoría. El segundo obtuvo conflicto, conservó la versión y el recuento, y «Recargar versión actual» mostró el valor guardado. En la ficha pública, el enlace de la salida incluyó el número guardado, el programa y la fecha. Se vio el aviso global. Los valores iniciales se recuperaron al terminar. |
| R6 · Plantillas | Un alta real copió las notas y filas iniciales. Clonar conservó tres notas, condiciones propias y aviso propio. La ficha pública del clon conservó su aviso y sus condiciones después de modificar el programa de origen. Las cinco restauraciones confirmadas actualizaron su grupo y subieron la versión. Pasar a condiciones globales conservó la fila local. La restauración obsoleta conservó versión y recuento tras el primer guardado. La ficha pública mostró las condiciones y el aviso propios antes de restaurar, y los valores globales recién guardados después de restaurar. |
| R7 · Historial | Al combinar fecha, responsable, acción y registro, el navegador paginó 51 eventos empatados en 50 + 1 únicos. `04:59:59Z` quedó en el día anterior en Lima. Con el mismo filtro de cuenta, Administrador vio un evento y Producto cero. La suite dirigida cubrió las fuentes históricas, el recuento autorizado por rol, los campos privados, el rollback de una escritura y el historial tras borrar su registro. |
| R8 · Accesibilidad | Axe con etiquetas WCAG 2/2.1 A/AA y `best-practice` registró la misma regla y el mismo enlace en varias cargas, según el hallazgo P1. Teclado y nombres accesibles verificados en alta, cambio de rol, desactivación, reactivación, restablecimiento, desbloqueo y cinco confirmaciones de restauración. El foco inicial de alta va al nombre, el de las confirmaciones a «Cancelar». Se comprobó retención del foco y retorno al disparador, además de `aria-current` y foco al añadir una condición. La etiqueta de la casilla de condiciones y los botones de confirmación de Suplementos midieron 44 px de alto. Los cuatro avisos de contraste de Suplementos se midieron a ambos anchos, con razones de 13,97:1, 7,58:1, 7,58:1 y 6,25:1. |

## Cobertura pendiente

- La suite global con la configuración habitual agotó la preparación de varios archivos en PostgreSQL remoto. La prueba dirigida de Administración está en verde. Los límites se tomaron del [runbook](../../ops/runbook.md).
- La subida normal de un archivo a R2 y la matriz de cada escritura de medios y Mega Blog quedaron fuera de la evidencia de navegador por falta de infraestructura de medios verificada.
- La medición de objetivos de 44 px cubrió las tres pestañas y controles de restauración descritos en R8. Falta una medición exhaustiva de todos los objetivos de los diálogos y del editor.
