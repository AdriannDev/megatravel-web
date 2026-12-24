# QA final de la spec 023

**Veredicto — APROBADO CON NOTAS**

Rama `AdriannDev/023-importacion-word`, revisión `0960a00`, base `dd264fe`. Evidencia externa en `megatravel-auditoria/023/t7/`. Las capturas de 1440 px y de la ficha pública corresponden a la revisión `29e44d0` y siguen vigentes para la interfaz.

## Requisitos

| Requisito | Resultado | Evidencia |
|---|---|---|
| R1 · Secciones | Conforme | El lector admite «REQUISITOS» con el valor en el párrafo siguiente. La muestra anterior conserva seis bloques. |
| R2 · Datos generales | Conforme | Código, título con sigla, duración, país y ciudad. Se conserva el apóstrofo tipográfico y el destino queda vacío. |
| R3 · Vuelo | Conforme | La ruta de origen propone vuelo, ciudad y aerolínea. El boleto aéreo interno queda excluido. |
| R4 · Duración | Conforme | El CMS muestra 12 días de cabecera y 11 de itinerario, y guarda los 12 días de cabecera. |
| R5 · Itinerario | Conforme | Se conservan tres días sintéticos. Las notas y los rótulos del texto legal quedan fuera. |
| R6 · Tarifas | Conforme | Combinación doble/triple, columnas ausentes, mínimos y ambos formatos decimales. |
| R7 · Suplementos | Conforme | Diferencias agrupadas por habitación y centavos. Un suplemento explícito se importa y la nota aparece cuando hay diferencias por fecha. |
| R8 · Notas de tarifas | Conforme | El lector toma el párrafo al pie de la tabla y se detiene en la sección siguiente. Cada documento privado suma dos notas. |
| R9 · Salidas | Conforme | El borrador nuevo guardó 11 salidas con cupo cero. El existente añadió 9 y conservó 2, con aviso por un precio distinto. Reimportar conservó las 11. |
| R10 · Año de salidas | Conforme | Tres filas con igual fecha y precio producen tres salidas en años consecutivos. El lector reconoce dos cambios de año. |
| R11 · Tours | P3 | Dos importes con moneda compartida crean dos tours. La fecha y el rango de edad se conservan en los títulos. La fecha ya entre paréntesis recibe otro par. |
| R12 · Hoteles sin país | Conforme | El CMS muestra «Falta el país» en ambos flujos. El JSON y las descargas de la revisión anterior conservan el tratamiento del país vacío. |
| R13 · Requisitos y condiciones | Conforme | Se guardan requisitos y plazos. El seguro se excluye y se conserva la cancelación que le sigue. |
| R14 · Revisión | Conforme | El diálogo abre 11 bloques sin seleccionar. Se verificaron navegación con teclado, resumen, selección, avisos de fechas y descarte. |
| R15 · Permisos | P2 | Producto importó en ambos flujos. Marketing recibió HTTP 403 por una petición directa. Queda pendiente una combinación de permisos sin rol vigente. |

## Hallazgos

- Cerrados los cinco P1 de la revisión anterior. Requisitos y seguro en R1/R13, vuelo interno en R3, párrafos al pie de la tabla en R8, fechas repetidas en R9/R10 y dos precios de tour en R11.
- P2 · R15 · Backlog. Un rol con permiso de programas y salidas, sin permiso de tarifas, recibiría el bloque de salidas vacío. Los roles vigentes con permiso de importación tienen acceso a tarifas y salidas.
- P3 · R9 · Backlog. Una edición manual de la fecha, entre la consulta y la inserción de la importación, puede dejar dos salidas en la misma fecha. La edición manual admite esa coincidencia.
- P3 · R11. Un precio con fecha entre paréntesis conserva el importe y la fecha, con doble paréntesis en el título. Caso sintético `Mirador ((15 ENE – 02 MAR))`.

P0 0 · P1 0 · P2 1 · P3 2.

## Contraste privado

Se comparó el lector de `29e44d0` con `0960a00`. Los recuentos previos coinciden y se recuperan dos notas de tarifas en cada documento.

| Documento | Días | Incluye | Excluye | Hoteles | Salidas | Tours | Requisitos | Condiciones | Notas antes → ahora |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | 19 | 11 | 11 | 11 | 11 | 16 | 2 | 17 | 7 → 9 |
| 2 | 11 | 16 | 9 | 6 | 8 | 6 | 2 | 17 | 9 → 11 |
| 3 | 24 | 24 | 9 | 7 | 6 | 19 | 2 | 17 | 4 → 6 |

## Comandos

- `node reader.cjs --long` → 1, 30 de 31 casos conformes frente a 17 de 31 en la revisión anterior. La única aserción fallida en la revisión final corresponde al doble paréntesis. Los tres casos de 200 KiB en un precio de tour, una nota de tarifa y una fila de «Incluye» terminaron dentro del límite de 5 s.
- `node contrast.cjs` → 0, tres documentos y dos notas de tarifas adicionales en cada uno.
- `bash scripts/with-test-db.sh npx vitest run --hookTimeout=60000 --testTimeout=60000` → 0, 148 archivos aprobados, 2595 pruebas aprobadas y 1 omitida.
- `npm run lint && npm run typecheck && npm run dup && npm run knip` → 0 en los cuatro controles, 0 duplicados.
- `npm run build` → 0.
- `node recorrido.cjs --qa --width=1280 --cms-only` → 0 en ambos flujos, 24 capturas. Quedaron 0 programas, 0 usuarios y 0 salidas sintéticos. Se eliminaron los dos esquemas del recorrido.
- El primer intento del recorrido terminó con código 1 en la guarda del banco de pruebas. Se ajustó la guarda para comprobar el esquema temporal asignado al recorrido. La consola conserva el 404 de favicon observado en el pase previo.

## Pendientes corregidos · 21 de diciembre de 2026

Rama `AdriannDev/023-pendientes`, revisión `8cc5778`, base `89077f8`.

| Hallazgo | Corrección | Evidencia |
| --- | --- | --- |
| P2 · R15 | Cada bloque depende solo de su permiso. Con `departures.write` y sin `rates.write` se importan las salidas con su precio en doble; tarifas, suplementos, notas de precio y hoteles siguen bloqueados. | Ruta y acciones con un rol sintético. En los tres documentos privados, sin permiso de tarifas, antes llegaban 0 salidas y ahora 11, 8 y 6, con 0 tarifas. |
| P3 · R9 | La importación bloquea todas las salidas del programa antes de comparar fechas. Una edición manual simultánea espera y no deja dos salidas en la misma fecha. | Prueba con dos transacciones intercaladas. |
| P3 · R11 | Una fecha que ya viene entre paréntesis no recibe otro par. | Casos sintéticos `Mirador (15 ENE – 02 MAR)` y sin paréntesis. En los documentos privados, 0 títulos con doble paréntesis. |

Los recuentos de los diez bloques coinciden con `develop` en los tres documentos privados. Vitest con base de datos: 137 pruebas pasadas y 1 omitida en cinco archivos. `lint`, `typecheck`, `dup` y `knip` en 0.

La prueba `contrasta muestras privadas` falla al activarla en local porque nunca se creó su manifiesto `expectations.json`. No se ejecuta en CI. El contraste se hizo con un guion de recuentos fuera del repositorio.

P0 0 · P1 0 · P2 0 · P3 0.
