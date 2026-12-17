# QA final de la spec 023

**Veredicto — CAMBIOS REQUERIDOS**

Rama `AdriannDev/023-importacion-word`, revisión `29e44d0` y base `dd264fe`. Pruebas sintéticas y contraste privado en la base QA. Evidencias externas en `megatravel-auditoria/023/t5`.

## Requisitos

| Requisito | Resultado | Evidencia |
|---|---|---|
| R1 · Secciones y compatibilidad | P1 | La muestra anterior del repo conserva el contenido de sus seis bloques. El rótulo «REQUISITOS» pierde el párrafo siguiente. |
| R2 · Datos generales | Conforme | Cabecera con código, título con sigla, duración, país y ciudad resueltos. El punto final desaparece y el destino queda vacío. |
| R3 · Vuelo | P1 | La ruta de origen y su aerolínea se resuelven. Una fila marcada como boleto aéreo interno activa «Vuelo incluido». |
| R4 · Duración | Conforme | El CMS conserva 12 días de cabecera con un itinerario de 11. La revisión muestra ambos valores y la fecha de retorno calculada cuando difiere de la del Word. |
| R5 · Itinerario | Conforme | Los tres días conservan su texto y la sección termina antes de las notas. El itinerario legal queda fuera. |
| R6 · Tarifas | Conforme | Pasan las columnas sin triple ni niño, la celda combinada «Doble / Triple», los precios iguales y los dos formatos decimales. |
| R7 · Suplementos | Conforme | La agrupación de diferencias conserva los centavos. Se verificó la nota para diferencias por fecha y el guardado de suplementos explícitos. |
| R8 · Notas de tarifas | P1 | Las aclaraciones en párrafos al pie de la tabla se pierden. |
| R9 · Guardado de salidas | P1 | Versión desfasada, reimportación, cupo inicial cero y precio distinto comprobados. Una de dos filas iguales en el documento se omite. La edición manual concurrente se registra como P3. |
| R10 · Año de salidas | P1 | Dos cambios de año y el mismo día con precios distintos funcionan. Dos filas con igual día y precio producen una sola propuesta. |
| R11 · Tours | P1 | Se conserva la fecha del título y se admite un tour sin precio. Dos precios con una sola etiqueta de moneda o con rótulos antes de sus precios se interpretan mal. |
| R12 · Hoteles sin país | Conforme | El lector resuelve el país cuando la ciudad tiene una única coincidencia. El editor y el progreso avisan cuando falta el país y el CMS permite guardar. La ficha muestra un guion accesible en escritorio y omite el país en móvil. |
| R13 · Requisitos y condiciones | P1 | Los plazos se guardan y el bloque legal general se excluye. «REQUISITOS» sin calificativo pierde su contenido y una sección de seguro en párrafos se convierte en condiciones. |
| R14 · Revisión | Conforme | En programa nuevo y existente a 1280 y 1440 px se vieron 11 bloques sin marcar, niveles de confianza y detalles desplegables. El editor existente muestra «Actualmente» y «Del Word». Se verificaron selección, foco, Escape y aviso al salir con cambios. |
| R15 · Permisos | P2 | Producto importa. Marketing no tiene acceso al importador y su POST manual devuelve 403. La revisión de código confirmó las guardas de preparación, creación y guardado. Queda la nota de lectura para una combinación de permisos sin rol vigente. |

## Hallazgos

- **P1 · R1 y R13.** Cambia el rótulo a «REQUISITOS» y deja el requisito en el párrafo siguiente. Se pierde. Añade «COBERTURA DEL SEGURO» y un párrafo de cobertura después de los plazos, antes del texto legal general. Ambos aparecen como condiciones. La detección de secciones solo admite «REQUISITOS INDISPENSABLES» y omite el seguro cuando empieza una tabla. Evidencia en `reader.log` y `src/lib/imports/word/sections.ts:14`.
- **P1 · R3.** En «Incluye», pon únicamente «Boleto aéreo interno Puerto Vivero – Bosque Esmeralda.». La propuesta activa «Vuelo incluido». Evidencia en `reader.log` y `src/lib/imports/word/general.ts:53`.
- **P1 · R8.** Bajo la tabla de tarifas, agrega los párrafos «Tarifas vigentes hasta el último día del mes.» y «Precios por viajero.». Ambos quedan fuera de «Ten en cuenta». Evidencia en `reader.log` y `src/lib/imports/word/fares.ts:134`.
- **P1 · R9 y R10.** Con fecha de referencia 16/12/2026, importa dos filas independientes del 01/01 a USD 500. Se propone 01/01/2027 y se omite 01/01/2028 con aviso de duplicado. Evidencia en `reader.log` y `src/lib/imports/word/fares.ts:177`.
- **P1 · R11.** En una fila de tour, «Adulto USD 25 / Niño USD 14» asigna ambos rótulos al precio de USD 25 y deja el otro sin rótulo. «USD 25 adulto / 14 niño» solo crea una propuesta. Evidencia en `reader.log` y `src/lib/imports/word/tours.ts:11`.
- **P2 · R15 · Backlog.** El lector vincula las propuestas de salidas al permiso de tarifas. Un rol con permiso de programas y salidas, sin permiso de tarifas, recibiría el bloque vacío. Producto y Administrador tienen los tres permisos. Evidencia en `src/lib/imports/word.ts:57` y `src/app/api/admin/importaciones/word/route.ts:93`.
- **P3 · R9 · Backlog.** Durante la importación, confirma un cambio de fecha manual después de que Word consulte las salidas y antes de que inserte. Word crea una segunda salida para esa fecha. El CMS admite dos salidas en la misma fecha y conserva ambas visibles. Evidencia en `concurrency.log` y `src/lib/content/departures.ts:116`.

P0 0 · P1 5 · P2 1 · P3 1.

## Decisiones sobre el comportamiento

- La normalización del apóstrofo tipográfico compartida por Word y CSV es intencionada. El caso sintético «SAUCES DE XI’EL» pasa de «Sauces de XI’el» a «Sauces de Xi’el». Evidencia en `baseline.log` y `csv.log`.
- La nota de suplementos se reserva para las diferencias por fecha. Con un único suplemento explícito se guarda la fila y se omite la nota. Se aclarará en la spec. Evidencia en `reader.log` y `src/lib/imports/word/fares.ts:236`.

## Contraste privado

Recuento manual sobre la estructura de cada documento y comparación con el lector. Las propuestas coinciden con el recuento en los tres casos. Una de las cinco filas de tours del documento 2 aporta dos propuestas.

| Documento | Días | Incluye | Excluye | Hoteles | Salidas | Tours | Requisitos | Condiciones |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | 19 | 11 | 11 | 11 | 11 | 16 | 2 | 17 |
| 2 | 11 | 16 | 9 | 6 | 8 | 6 | 2 | 17 |
| 3 | 24 | 24 | 9 | 7 | 6 | 19 | 2 | 17 |

El documento 1 se guardó como borrador con 11 hoteles, 11 salidas en borrador con cupo 0, 16 tours, 2 requisitos y 17 condiciones. Se retiraron el programa y sus registros dependientes. La consulta posterior confirmó cero programas, salidas y usuarios temporales. El registro inmutable usa identificadores de prueba y el nombre del programa temporal.

## Navegador local

- CMS a 1280 y 1440 px. El programa nuevo guardó 11 salidas en borrador con cupo 0. El existente agregó 9 y conservó 2, con aviso para un precio distinto. La reimportación conservó las salidas y el diálogo mostró ambos precios de una fecha con dos salidas ya existentes. Marketing recibió 403 al enviar el Word directamente.
- Ficha pública a 1280 y 360 px. Se verificaron hoteles, tarifas, suplementos y su nota, tours, requisitos y condiciones propias de un programa importado. Playwright ejecutó el recorrido contra `next dev` en la base QA. Las capturas están en `megatravel-auditoria/023/t5/final/`.
- El JSON conserva el país del hotel como cadena vacía y ambas descargas omiten el separador del país vacío. El PDF devolvió 503 al agotar el plazo en el primer pase y se descargó y verificó en el pase final. Cada ejecución retiró los datos temporales y confirmó cero programas, usuarios y salidas de prueba.

## Contratos y evidencias

- El borrador nuevo guarda los bloques en una transacción. El editor existente conserva la versión y los grupos ya guardados ante fallos parciales. La reimportación omitió las fechas existentes y anunció la diferencia de precio. En una entrada inválida se verificó que no quedó borrador residual.
- El lector mantiene los límites de 10 MiB por archivo, 8 MiB por parte XML y 16 MiB de XML total, con plazo de cinco segundos. Una celda sintética de 200 KiB terminó dentro del plazo. Las cadenas con forma de HTML se conservan como texto y el render de React las trata como texto.
- El índice conserva los campos de ciudad, hotel y categoría. El CSV carece de campos de hoteles.
- El diff conserva esquema, dependencias, generadores Word y PDF, promociones y medios. Se confirmó el cambio de normalización del título en el CSV de programas.

## Comandos

- Lector sintético externo → 1. Pasaron 12 de 20 casos. Una de las ocho aserciones fallidas corresponde a la nota de suplementos explícitos, cuyo comportamiento se confirmó como intencionado. Las otras siete corresponden a los cinco P1.
- Contraste CSV en QA y guardado privado → 0. Dos previsualizaciones sobre el mismo CSV, un borrador guardado y limpieza verificada.
- Concurrencia, reimportación y versión desfasada en QA → 0. La reproducción confirmó dos salidas con la misma fecha y se verificó la limpieza.
- Playwright externo → `walk.log` registra el CMS a 1280 px y una aserción de ficha pública corregida en el script. `walk-1440.log` y `walk-public-final.log` terminaron con código 0. El primero verifica el CMS a 1440 px y el segundo, la ficha, el JSON y las descargas.
- `bash scripts/with-test-db.sh npx vitest run --hookTimeout=60000 --testTimeout=60000` → ejecución detenida por coordinación, código 1 y sin totales. Se eliminó el esquema activo de esta ejecución y su esquema de migraciones. Pendiente en la versión corregida.
- `npm run lint && npm run typecheck && npm run dup && npm run knip` y `npm run build` → pendientes en la versión corregida.
