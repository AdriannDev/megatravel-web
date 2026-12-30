# QA de integración · Spec 011

14 de diciembre de 2026 · `feat/011-importacion` · Código probado `ef6247d10204f44bcae348571f54d57eaf87d602` · Next.js 16.4.6 sobre Node 24.22.1. Se ejecutó `next start` tras el build de producción, con Chromium a 1280 × 800 y 1440 × 900 y un esquema aislado de PostgreSQL de pruebas. [Spec](spec.md) · [UX](ux.md) · [Plan](../../superpowers/plans/2026-12-14-011-importacion.md) · [ADR-011](../../arquitectura/adr/ADR-011-importacion-word.md).

**Veredicto · APROBADO CON NOTAS** (P0 0 · P1 0 · P2 0 · P3 2).

| Nivel | Pantalla y criterio | Pasos | Esperado | Observado y evidencia |
| --- | --- | --- | --- | --- |
| P3 | Encabezado de Word · UX1 y UX6 | Abrir **Importar Word**, analizar un documento válido y revisar la cabecera azul. | La referencia 06 muestra un recuadro con un icono de documento a la izquierda del título del diálogo. [Referencia 06](../../diseno/cms/capturas/06-programas-modal-importar-word.png) | En ambos anchos, el título comienza junto al margen izquierdo. El icono junto al nombre del archivo aparece en el cuerpo del diálogo. [1280](qa/integracion/word-analisis-1280.png) · [1440](qa/integracion/word-analisis-1440.png) |
| P3 | Indicadores de confianza de Word · UX6 y UX7 | Analizar el documento sintético y comparar una tarjeta **Alta** y otra **Revisar** con el prototipo. | Los indicadores de confianza del prototipo incluyen iconos de validación y advertencia junto al texto. | En ambos anchos, los indicadores usan solo texto y color. Los rótulos **Alta** y **Revisar** cumplen UX7. [1280](qa/integracion/word-analisis-1280.png) · [1440](qa/integracion/word-analisis-1440.png) |

## Criterios y evidencia

| Criterios | Resultado observado |
| --- | --- |
| B1 · R1 | Excel 16.0 en Windows `es-PE` abrió la plantilla de salidas en diez columnas. Su CSV UTF-8 guardado con BOM y separador `;` devolvió `200` en la previsualización. Conservó `05/06/2027` como 5 de junio, `745.25` como precio y el texto con tilde, punto y coma y comillas. En los dos anchos, una fila sin cupo bloqueó todo el lote. Corregir y subir el mismo lote habilitó la confirmación. Los parsers cubrieron los dos separadores, decimal con coma, líneas múltiples, filas vacías y el límite de tamaño. |
| B2 · R2 | Cuatro altas de salidas (dos por ancho) quedaron en borrador con los cupos iniciales `0` y `8` y un movimiento por salida. La exportación del reporte conservó las columnas y filas del filtro. La exportación editable dejó `cupo_inicial` vacío y reimportarla devolvió **Sin cambios**. Editar el cupo devolvió **Edita el cupo en Operaciones**. Cambiar USD 745,25 a 812,40 agregó un solo `cambio` y conservó cupo, historial y estado. En ambos anchos, editar con versión vencida, repetir la confirmación o cambiar los bytes del archivo devolvió `409`, sin auditoría adicional. |
| B3 · R3 | Dos CSV de programas crearon dos fichas base por ancho. El resultado mostró fila, MTPE y borrador. **Abrir borrador** llevó al editor de la ficha. En el ensayo, un borrador creado por CSV se completó con Word y se publicó desde el editor. |
| B4 · R4 | El Word sintético devolvió los seis bloques. Datos generales y hoteles quedaron en **Revisar** y los otros cuatro en **Alta**. El MTPE de otro programa mostró los dos códigos y bloqueó la selección. Un archivo ilegible, uno cifrado y uno sobredimensionado devolvieron `400`, `400` y `413` con `no-store`. El análisis válido devolvió `200` con `no-store`. Las pruebas del parser cubrieron referencias ambiguas, partes excluidas, moneda y plazo. |
| B5 · R4/R5 | En ambos anchos, el alta por Word señaló los campos mínimos pendientes y dejó la ficha fuera del catálogo hasta la publicación explícita. En fichas publicadas, cancelar conservó la edición previa y los bloques aplicados quedaron locales hasta guardar. Confirmar el guardado conservó el estado público, las exclusiones y la herencia de condiciones y dejó auditoría por grupo. Tanto la ficha pública como su API devolvieron `200` con el nuevo título. **Ver datos actuales → Volver a editar** recuperó la propuesta tras un conflicto de versión. El original no apareció como adjunto. |
| B1/B2/B4 · R5 | Producto completó los flujos. Un administrador recibió `200` al analizar Word y `403` al enviar cargas CSV o Word desde otro origen. En quince llamadas directas, Marketing, Reservas, Ventas y sesión restringida recibieron `403` y las llamadas sin sesión recibieron `401`, siempre con `no-store`. Marketing conservó acceso al reporte. Dos confirmaciones concurrentes devolvieron `200/409`, con una sola alta, auditoría e inicialización de cupo. |
| R6 · Ensayo y regresiones | En un MTPE sintético se reconciliaron borrador CSV, selección de Word, publicación y salida con siete cupos en Operaciones. La ficha y la API respondieron `200`. El alta rápida permitió otra salida manual para el mismo MTPE y fecha, en borrador con cupo `0` y su historial. La primera retirada registró `departures=1 programs=3` sobre datos sintéticos y elevó la auditoría automática de 12 a 16. La salida vencida y su programa registraron actor `retire-departures`. El segundo pase devolvió `departures=0 programs=0` y la auditoría siguió en 16. [Runbook de carga](../../ops/runbook.md#carga-inicial-de-programas-rf-45) |
| UX1 · Jerarquía | Los diálogos conservaron los tokens y el tipo de letra del CMS a 1280 y 1440 px, sin desborde horizontal de página. La referencia CSV conserva su orden de título, archivo, revisión y acciones. Word mantiene el encabezado destacado, cuerpo desplazable y acciones a la vista. [Referencia 04](../../diseno/cms/capturas/04-inicio-salidas-modal-csv.png) · [Referencia 06](../../diseno/cms/capturas/06-programas-modal-importar-word.png) |
| UX2 | Inicio conserva la vista filtrada y los rótulos de reporte, exportación editable y plantilla. Marketing pudo exportar el reporte. |
| UX3 | Los diálogos CSV mostraron selección de archivo y zona de arrastre, formato, límite, nombre, totales, errores por fila y campo y los valores anterior y propuesto. |
| UX4 | Aplicar se habilitó para una vista previa válida con cambios. Se comprobó el aviso para una salida publicada, el resultado por fila y la conservación del archivo en un conflicto con nueva previsualización por teclado. |
| UX5 | Programas mostró la plantilla, el resultado por fila con MTPE, el enlace al borrador y el acceso a Word en el alta y el editor existente. |
| UX6 | Word mostró nombre, formato y límite. El foco llegó al resumen compacto con bloques y confianza, con la opción de cambiar de archivo tras los errores. |
| UX7 | Los bloques iniciaron desmarcados y compararon el editor con los datos de Word. Se comprobaron el aviso de cambios locales, los MTPE incompatibles y los campos pendientes de alta. |
| UX8 | La selección quedó como cambios locales. Se comprobó cancelar, guardar el borrador, confirmar el efecto público y recuperar la propuesta tras un conflicto. |
| UX9 | Los diálogos mostraron nombres accesibles, retorno de foco y anillo visible al navegar con teclado. Los controles activos medidos alcanzaron 44 px. Se observaron avisos programáticos y encabezados de tabla asociados. Axe no registró infracciones en los estados analizados. Las 23 comprobaciones de contraste pendientes de axe en la edición CSV alcanzaron entre 6,25:1 y 13,97:1 en cada ancho, sobre un umbral de 4,5:1. |

## Capturas sintéticas

| Estado | 1280 px | 1440 px |
| --- | --- | --- |
| CSV · lote listo para confirmar | [PNG](qa/integracion/csv-confirmacion-1280.png) | [PNG](qa/integracion/csv-confirmacion-1440.png) |
| CSV · error por fila | [PNG](qa/integracion/csv-errores-1280.png) | [PNG](qa/integracion/csv-errores-1440.png) |
| CSV · comparación de precio | [PNG](qa/integracion/csv-edicion-1280.png) | [PNG](qa/integracion/csv-edicion-1440.png) |
| Programas · resultado y borradores | [PNG](qa/integracion/programas-resultado-1280.png) | [PNG](qa/integracion/programas-resultado-1440.png) |
| Word · resumen del análisis | [PNG](qa/integracion/word-analisis-1280.png) | [PNG](qa/integracion/word-analisis-1440.png) |
| Word · comparación con el editor | [PNG](qa/integracion/word-comparacion-1280.png) | [PNG](qa/integracion/word-comparacion-1440.png) |
| Word · efecto sobre ficha pública | [PNG](qa/integracion/word-confirmacion-publica-1280.png) | [PNG](qa/integracion/word-confirmacion-publica-1440.png) |
| Word · recuperación tras conflicto | [PNG](qa/integracion/word-recuperacion-1280.png) | [PNG](qa/integracion/word-recuperacion-1440.png) |

## Comandos y resultados

| Comprobación | Código | Resultado |
| --- | --- | --- |
| `npm run build` con la conexión de QA inyectada | 0 | Compilación de producción. 30/30 páginas prerenderizadas. |
| `npm run lint`, `npm run typecheck`, `npm run dup`, `npm run knip` | 0 cada uno | 392 archivos en jscpd y 0 clones. |
| `npx vitest run` · `csv.test.ts`, `word.test.ts`, `csv-dialog.test.tsx`, `word-dialog.test.tsx` | 0 | 4 archivos, 52 pruebas correctas y 1 omitida (muestras privadas). |
| `with-test-db.sh` · suites de las dos rutas de importación y de la prueba firmada de CSV | 0 | 3 archivos, 33 pruebas correctas. |
| `with-test-db.sh` · escritor CSV, acciones de Programas y diálogo compartido | 0 | 3 archivos, 34 pruebas correctas. |
| `bash scripts/with-test-db.sh npx vitest run src/lib/imports src/app/api/admin/importaciones src/app/admin src/lib/content --hookTimeout=60000 --testTimeout=60000` | En curso al cierre | La corrida secuencial de Windows informó 50 pruebas omitidas en `blocks.test.ts`. El resumen final y el código de salida quedaron pendientes. La ejecución secuencial adicional de `npm run check` sobre esa base también seguía en curso. |
| Vitest · `src/lib/imports src/app/api/admin/importaciones src/app/admin src/lib/content`, con límites de 60 s y seis procesos sobre `with-test-db.sh` | 1 | 77 archivos correctos y 8 con tiempo agotado en `beforeAll` al preparar PostgreSQL. 1.370 pruebas correctas y 209 omitidas. |
| Vitest · mismo alcance y límites, con cinco procesos sobre PostgreSQL 18.7 local aislado | 0 | 85 archivos, 1.578 pruebas correctas y 1 omitida (muestras privadas). Incluye los ocho archivos que agotaron el tiempo en Railway. |
| `npm run check` · PostgreSQL 18.7 local aislado, cinco procesos y límites de 60 s en Vitest | 0 | Lint, tipos, jscpd y knip correctos. 143 archivos, 2.300 pruebas correctas y 1 omitida (muestras privadas). La consulta posterior contó cero esquemas de Vitest. |
| Prueba optativa de Word con un manifiesto sintético fuera del repositorio | 0 | 1 muestra, 6 bloques, 0 discrepancias de confianza o datos. |
| Ensayo Playwright y consultas al esquema aislado | 0 en las verificaciones finales | CSV de salidas, recuperación Word, permisos HTTP, navegación con teclado, Excel y conciliación de alta rápida y publicación. |
| Retirada · mismo script y argumentos de Node de `npm run retire:departures` | 0 y 0 | 4 movimientos automáticos en el primer pase y 0 en el segundo. |
| Cierre de `next start` y limpieza del esquema aislado | 0 | `leftover_schemas=0`. |

## No verificado

- Corpus privado de Word. Producto prepara las muestras representativas y las expectativas por bloque y ejecuta la prueba optativa. [Procedimiento y resultados que se registran](../../ops/runbook.md#revisar-incidencias-y-muestras-privadas)
- Carga, publicación y conciliación del inventario real (aproximadamente 70 programas). Producto debe cerrar RF-45 antes de v1, según D8.
- Uso de un lector de pantalla real. La revisión de accesibilidad se realizó con teclado, inspección del DOM y axe.
- Almacenamiento R2 y preview de Railway. El ensayo se ejecutó en la aplicación local. El panel de archivos de Operaciones emitió `listAttachments: database error` en este entorno durante la recuperación de sus datos. La consulta de cupos, la carga y la conciliación se completaron.
