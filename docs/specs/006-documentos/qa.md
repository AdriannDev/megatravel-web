# QA integrada · Spec 006 · Documentos

**Veredicto inicial · CAMBIOS REQUERIDOS.** La ficha pública incumple el contraste AA en los cuatro anchos evaluados. También se encontraron una desviación de copy en la recuperación de descargas y dos observaciones de prioridad baja.

Pruebas del 14 de diciembre de 2026 en `AdriannDev/s006-qa` sobre `d26c7c2`. Se verificó el build local de producción en Windows con Node 24.22.1 y PostgreSQL de QA. Se usaron programas y cuentas sintéticos. [Spec](spec.md) · [UX](ux.md) · [Plan](../../superpowers/plans/2026-12-14-006-documentos.md) · [ADR-010](../../arquitectura/adr/ADR-010-generacion-documentos.md).

## Re-test 3b06d48

**Veredicto · APROBADO CON NOTAS.** El re-test de la Spec 006 cerró el P1 de contraste y el P2 de redacción. Sigue observado el P3 de región en la cabecera.

El 14 de diciembre de 2026 se probó `feat/006-documentos` con Next.js 16.4.6 en modo producción local, Node 24.22.1 y la misma base de QA mediante `with-qa-db.sh`. Se recreó el programa sintético de 12 días con dos salidas futuras. Se usó Chromium 151.0.7922.34 con Playwright Core 1.66.0 y axe-core 4.14.1, con las etiquetas `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa` y `best-practice` en páginas completas.

| Hallazgo | Resultado y evidencia |
|---|---|
| P1 · Contraste de rótulos · R6 y UX9 | Corregido. `--color-home-eyebrow` resuelve a `#566b84`. Los rótulos visibles de la ficha alcanzaron 5,48:1 sobre blanco y 5,15:1 sobre `#f6f8fb`, por encima del mínimo de 4,5:1. Axe reportó cero nodos con infracción de `color-contrast` en cada uno de los cuatro anchos. |
| P2 · Redacción y retorno en descargas · UX8 | Corregido. Tras cambiar Word de Auto CMS a Enlace en los datos de QA, su URL automática devolvió `404` con «No pudimos generar el documento» y «Volver al programa». Al pasar ese programa a borrador, la misma URL devolvió `404` con el mismo encabezado y «Volver al catálogo». Se pulsaron los enlaces y ambos destinos devolvieron `200`. [Retorno a la ficha](qa/retest/error-programa-360.png) · [Retorno al catálogo](qa/retest/error-catalogo-360.png). |
| P3 · Región de cabecera | Persiste un nodo `region` en la franja azul de la ficha en cada ancho. |
| P3 · Composición del PDF multipágina | La descarga de humo devolvió `200` con un PDF. Queda pendiente revisar la composición de la última página. |

| Pantalla | Ancho (px) | Rótulos con el token | Infracciones de `color-contrast` en la página | Contraste `incomplete` | Captura |
|---|---:|---:|---:|---:|---|
| Ficha | 360 | 5 | 0 | 4 | [Itinerario](qa/retest/ficha-360.png) |
| Ficha | 768 | 6 | 0 | 2 | [Itinerario](qa/retest/ficha-768.png) |
| Ficha | 1280 | 6 | 0 | 2 | [Itinerario](qa/retest/ficha-1280.png) |
| Ficha | 1440 | 6 | 0 | 2 | [Itinerario](qa/retest/ficha-1440.png) |
| Portada | 360 | 3 | 1 | 184 | [Rótulo principal](qa/retest/portada-360.png) |
| Portada | 1440 | 3 | 1 | 183 | [Rótulo principal](qa/retest/portada-1440.png) |

En portada, «Mejores oportunidades», «Mega Blog» y «Estamos cerca de tu agencia» alcanzaron 5,48:1 en ambos anchos. La infracción de portada corresponde al párrafo descriptivo de ayuda con `text-home-help-muted`, que obtiene 3,42:1 con `#7c8ca1` sobre blanco. Axe también señaló `aria-allowed-role` y `label-content-name-mismatch` en Mega Blog y dos nodos `region` por ancho en la portada. Estas observaciones corresponden a la portada de la Spec 017.

### Descargas y comandos

Se midió una solicitud por formato en el mismo proceso de `next start`, desde la petición HTTP hasta recibir el último byte por loopback. Las tres respuestas declararon adjunto, MIME del formato y `Cache-Control: no-store`. Se comprobaron los bytes de firma ZIP del DOCX y los de PDF de ambos PDF.

| Archivo | HTTP | Tiempo (ms) | Tamaño (bytes) |
|---|---:|---:|---:|
| Word descriptivo | 200 | 3990 | 10571 |
| PDF descriptivo | 200 | 3876 | 27632 |
| PDF de condiciones | 200 | 3393 | 13256 |

| Comando o comprobación | Resultado |
|---|---|
| `npm test -- "src/app/programas" --hookTimeout=60000` con `with-test-db.sh` | Código 0. 44/44 pruebas en 4 archivos. |
| `npm run lint && npm run typecheck && npm run build` con `with-qa-db.sh` | Código 0 en los tres comandos. Next.js generó 28/28 rutas estáticas. |
| `next start` con `with-qa-db.sh` y comprobaciones HTTP y de navegador | Código 0. Se eliminó el programa sintético y se verificaron cero registros asociados de programa, cuentas, sesiones y auditoría. |

**No verificado.** Quedan la inspección manual de los nodos `incomplete`, la última página del PDF multipágina, los errores temporales de descarga en navegador y los pendientes de la QA integrada sobre R2, configuración global, regresiones de §5, tecnologías de asistencia, diálogos del sistema, Railpack y CI completa.

## Hallazgos

| Nivel | Pantalla y criterio | Pasos | Esperado | Observado y evidencia |
|---|---|---|---|---|
| P1 | Ficha pública · R6, UX9 · WCAG 1.4.3 | Abrir una ficha publicada con itinerario y tarifas. Ejecutar axe en la página completa a 360, 768, 1280 y 1440 px. | Contraste de al menos 4,5:1 para los rótulos de 11 px en negrita. | Axe señaló 5 elementos a 360 px y 6 en cada ancho restante. En rótulos como Itinerario y Tarifas, `#6f8198` obtiene 3,98:1 sobre `#ffffff` y 3,74:1 sobre `#f6f8fb`. [Rótulo de Itinerario](qa/integracion/publico-contraste-1440.png). |
| P2 | Error de descarga · UX8 | Cambiar Word de Auto CMS a Enlace en un programa elegible. Abrir su URL automática anterior. | «No pudimos generar el documento» y «Volver al programa». | El 404 muestra «Descarga no disponible» y «Volver a la ficha». El enlace sí lleva al programa. El 409 y el 422 también usan «Volver a la ficha». [Respuesta 404](qa/integracion/publico-error-descarga-360.png). |
| P3 | Cabecera de la ficha · regla `region` de axe | Ejecutar axe en la ficha completa a los cuatro anchos. | El contenido compartido de cabecera queda dentro de una región de navegación de la página. | Axe marcó un elemento por ancho en la franja azul de cabecera. Es una comprobación de buenas prácticas de axe. |
| P3 | PDF descriptivo multipágina · composición | Generar PDF para el programa sintético de 12 días y abrir la última página. | La lista de condiciones se distribuye de forma legible entre páginas. | La sexta página contiene solo la quinta condición. Se conservan el ítem, su viñeta y el texto completo. [Última página](qa/integracion/pdf-descriptivo-6.png). |

Sin hallazgos P0 en los casos ejecutados.

## Datos, CMS y permisos · B1–B3, R1–R2, UX1–UX5

| Comprobación | Resultado |
|---|---|
| Migración y rollback | `0014` se aplicó en QA. En un esquema transaccional aislado se reprodujo `0012` → `0014` → rollback. Las cuatro filas previas de 010 conservaron su identidad, URL, claves de objeto y metadatos. La secuencia fue 4 → 9 → 4 filas. El rollback eliminó las filas `auto` y `conditions` y dejó el diario del esquema de prueba sin la migración. Tras cerrar la transacción quedaron cero esquemas de prueba. |
| Restricciones | PostgreSQL rechazó Auto en redes, metadatos en Auto, MIME incompatible y 20 MiB + 1 byte (`23514`). Aceptó el límite exacto de 20 MiB y rechazó el duplicado de programa y tipo (`23505`). |
| Escritorio y fidelidad | A 1280 y 1440 px se conservaron el orden y las tres tarjetas de la sección 3. Word, PDF y condiciones ofrecieron «Auto CMS», «Subir archivo» y «Enlace». Redes ofreció «Enlace», según UX2 y D7. La sección 9 situó el documento debajo del aviso legal y mostró su estado y enlace de prueba. En borrador, el modo guardado mostró el aviso de disponibilidad futura. En Auto sin texto efectivo, la tarjeta solicitó condiciones o aviso. Ambas secciones quedaron sin desborde horizontal. [Prototipo sección 3](qa/cms/proto-3-1440.png) · [Prototipo sección 9](qa/cms/proto-9-1440.png). |
| Permisos | Administrador, Producto y Marketing accedieron a la edición de recursos. Marketing vio los textos de condiciones en lectura y Producto pudo editarlos. Ventas y Reservas vieron modo, disponibilidad y enlaces de prueba. La sesión restringida se dirigió a cambio obligatorio de contraseña. La subida multipart de un PDF sintético inválido devolvió `400 VALIDATION_ERROR` para los tres roles editores, `403 FORBIDDEN` para Ventas, Reservas y sesión restringida, y `401 UNAUTHENTICATED` sin sesión. |
| Versión y auditoría | Dos sesiones abrieron la versión 1. La primera guardó Word como Enlace y avanzó a versión 2 con PDF en Auto. La segunda recibió el conflicto junto a la tarjeta, con `role=alert` y «Recargar versión actual» operable con Enter. La escritura produjo un solo evento. Al confirmar la vuelta a Auto se alcanzó versión 3. Producto cambió condiciones de Auto a Enlace y de vuelta, y Marketing guardó PDF como Enlace. Historial mostró actor, registro y campo afectados para Word, PDF y condiciones. [Conflicto](qa/integracion/cms-conflicto-word.png) · [Confirmación](qa/integracion/cms-confirmacion-word.png) · [Historial de los dos cambios de Word](qa/integracion/cms-auditoria.png). |
| Teclado | Se activaron modos y guardados con Enter. En el diálogo de Word, el foco visible de 2 px empezó en «Cancelar», permaneció en el diálogo con Mayús+Tab y volvió a «Volver a Auto CMS» con Esc. Se completó la confirmación con Enter. |

## Documentos y respuesta HTTP · B3–B5, R3–R4, UX8 y UX10

| Comprobación | Resultado |
|---|---|
| Descriptivos D1 | Word y PDF incluyeron título, MTPE, 12 días / 11 noches y Cusco/Puno, los 12 días de itinerario, incluye, no incluye, requisitos, salidas vigentes, hoteles, tarifas, suplementos, tours y condiciones, en ese orden. Se comprobaron ida y vuelta, USD 1.249, precio anterior USD 1.499, notas, caracteres españoles y los 12 finales de itinerario. La salida pasada quedó excluida. Se verificaron metadatos neutros y ausencia de logotipos, imágenes, nombres de autor corporativos y enlaces internos. [PDF, primera página](qa/integracion/pdf-descriptivo-1.png) · [Word, última página](qa/integracion/word-descriptivo-5.png). |
| Formatos y estructura | Microsoft Word 16.0 abrió el DOCX de cinco páginas. Su XML contiene encabezados nativos `H1/H2/H3`, listas y `es-PE`. Poppler abrió los PDF descriptivo y de condiciones, de seis y una páginas. Ambos contienen texto extraíble, título, `/Lang (es-PE)`, etiquetas de encabezados, párrafos y listas, y Source Sans 3 incrustada con mapa Unicode. La extracción conservó la secuencia y el texto de todas las filas. |
| PDF de condiciones D4 | Incluyó «Condiciones», el título del programa, MTPE, las cinco condiciones y el aviso efectivo. Con herencia activada y aviso local vacío, el fixture tomó el aviso global. Al volver a informar un aviso local, la próxima descarga incluyó el texto local. [PDF de condiciones](qa/integracion/pdf-condiciones.png). |
| Cabeceras | Las tres respuestas `200` entregaron `Content-Disposition: attachment` con sufijos `-descriptivo.docx`, `-descriptivo.pdf` y `-condiciones.pdf`, respectivamente, y prefijo `MTPE-<código>`. MIME de Word `application/vnd.openxmlformats-officedocument.wordprocessingml.document`, MIME de ambos PDF `application/pdf`. Las respuestas verificadas declararon `Cache-Control: no-store` y `X-Content-Type-Options: nosniff`. El log registró formato, código de respuesta y duración. |
| Vigencia | La próxima descarga incorporó el título editado. Pasar las dos salidas vigentes al pasado o retirar el programa produjo `404` con retorno al catálogo. Cambiar el modo a Enlace produjo `404` en la URL Auto anterior con retorno al programa. Un cambio durante un PDF activo produjo `409` en 3410 ms, con «Reintentar descarga». Reintentar entregó la versión actualizada en `200` en 3362 ms. |
| Límites y recuperación | Una proyección UTF-8 mayor de 256 KiB devolvió `422` con explicación en español, enlace seguro y sin adjunto. Las pruebas controladas confirmaron `422` para archivos mayores de 2 MiB, `503` con `Retry-After: 5` por plazo o cupo, retención del cupo mientras sigue el trabajo y `500` para fallos inesperados. |

### Tiempos con `next start`

Milisegundos hasta recibir el cuerpo completo en loopback y estado HTTP. Se reinició el proceso para el primer intento de cada formato y se solicitó el recurso justo tras `Ready`. Las cinco descargas siguientes se hicieron en serie. El fixture tenía un itinerario largo de 12 días, dos salidas vigentes y una pasada.

| Formato | Frío | 1 | 2 | 3 | 4 | 5 | Frío en el handler |
|---|---:|---:|---:|---:|---:|---:|---:|
| Word | 4676 / 200 | 3367 / 200 | 3449 / 200 | 3455 / 200 | 3482 / 200 | 3383 / 200 | 3934 |
| PDF descriptivo | 5120 / 200 | 3549 / 200 | 3511 / 200 | 3478 / 200 | 3330 / 200 | 3674 / 200 | 4320 |
| PDF de condiciones | 4885 / 200 | 3626 / 200 | 3354 / 200 | 3468 / 200 | 3527 / 200 | 3475 / 200 | 4149 |

Tres solicitudes PDF simultáneas devolvieron `200` en 3987, 4372 y 4230 ms. La prueba controlada mantuvo ocupados los dos renderizados para verificar el rechazo del tercero. Los tres arranques en frío devolvieron `200`. El PDF descriptivo tardó 5120 ms en el cliente y el handler registró 4320 ms dentro de su plazo de 5 s.

## Ficha pública · R5–R6, UX6–UX9 y §5

- A 360, 768, 1280 y 1440 px, la ficha conservó orden y nombres de Word, PDF, redes, imprimir, copiar y compartir, con objetivos de al menos 44 px de alto y sin desborde horizontal. A 360 px las acciones formaron dos columnas. Tab y Mayús+Tab mostraron el foco de 2 px. Con JavaScript deshabilitado se descargó Word con Enter y se verificó el destino nativo de PDF.
- La ficha mostró las tres primeras de cinco condiciones, el aviso y un botón de documento completo debajo del texto. El enlace de términos generales permaneció disponible por separado. Se comprobó el cambio de URL y rótulo del botón entre Auto y Enlace, el caso con enlace y sin resumen y el caso con solo términos generales. La impresión mostró las cinco condiciones y un aviso y ocultó la barra.
- Imprimir, copiar y compartir respondieron a Enter. Las tres llamadas se observaron con sustitutos de las API del navegador. Copiar anunció el estado «Enlace copiado». «Ver descriptivo original» conservó su acceso separado. `GET /api/programas/<código>` devolvió el objeto `data` con el mismo `descriptionUrl`, las dos salidas vigentes y su fecha de retorno. La ficha en borrador devolvió `404`, sin enlaces Word/PDF, y su URL automática devolvió `404`.
- Contra el prototipo, la barra conservó orden, contornos y distribución adaptable. Condiciones conservó su encabezado, acción de términos y aviso. El resumen de hasta tres ítems y el botón inferior siguen UX7. [Prototipo de acciones a 360 px](qa/public/proto-acciones-360.png) · [Prototipo de condiciones a 1440 px](qa/public/proto-condiciones-1440.png).

### Capturas y axe

Se ejecutó axe-core 4.14.1 con `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa` y `best-practice` en Chromium 151.0.7922.34 mediante Playwright Core 1.66.0. Las cifras son elementos detectados. La revisión aislada de la barra de acciones y condiciones obtuvo cero infracciones a los cuatro anchos.

| Pantalla | Ancho | Contraste | Región | Contraste pendiente de inspección manual (`incomplete`) | Capturas |
|---|---:|---:|---:|---:|---|
| Ficha | 360 | 5 | 1 | 4 | [Acciones](qa/integracion/publico-acciones-360.png) · [Condiciones](qa/integracion/publico-condiciones-360.png) |
| Ficha | 768 | 6 | 1 | 2 | [Acciones](qa/integracion/publico-acciones-768.png) · [Condiciones](qa/integracion/publico-condiciones-768.png) |
| Ficha | 1280 | 6 | 1 | 2 | [Acciones](qa/integracion/publico-acciones-1280.png) · [Condiciones](qa/integracion/publico-condiciones-1280.png) |
| Ficha | 1440 | 6 | 1 | 2 | [Acciones](qa/integracion/publico-acciones-1440.png) · [Condiciones](qa/integracion/publico-condiciones-1440.png) |
| CMS · Sección 3 | 1280 | 0 | 0 | 10 | [Tarjetas](qa/integracion/cms-3-1280.png) |
| CMS · Sección 3 | 1440 | 0 | 0 | 8 | [Tarjetas](qa/integracion/cms-3-1440.png) |
| CMS · Sección 9 | 1280 | 0 | 0 | 7 | [Documento de condiciones](qa/integracion/cms-9-1280.png) |
| CMS · Sección 9 | 1440 | 0 | 0 | 7 | [Documento de condiciones](qa/integracion/cms-9-1440.png) |

## Comandos, limpieza y pendientes

| Comando o herramienta | Resultado |
|---|---|
| `npm ci --no-audit --no-fund` | Código 0, 511 paquetes instalados. |
| `npm run db:migrate` mediante el wrapper de QA | Código 0, incluida `0014`. SQL de ida y vuelta probado por separado en el esquema transaccional. |
| `npm run build` mediante el wrapper de QA y `next start` en loopback | Código 0, TypeScript y 28/28 rutas estáticas. Descargas probadas con el artefacto local de Next 16.4.6. |
| `npx vitest run` con `--hookTimeout=60000 --testTimeout=60000` | Código 0. 31/31 en `src/lib/documents/render.test.ts` y los dos `route.test.ts` de descargables. En otra ejecución, 32/32 con el renderizador, la ruta pública y `src/lib/media/validate.test.ts`. Las ejecuciones comparten casos. |
| `npm run lint`, `npm run typecheck`, `npm run dup`, `npm run knip` | Código 0 en las ejecuciones del coordinador. La suite completa de base de datos se ejecuta por separado. |
| `pdfinfo -struct`, `pdftotext`, `pdffonts`, `pdfimages -list` y Word | Verificación de etiquetas, secuencia extraída, fuente, imágenes y apertura de documentos. |
| codebase-memory | `list_projects`, `index_repository` y consulta de estado del índice de este worktree. Se usó `search_graph` y `get_code_snippet` para ubicar datos, escrituras, rutas, generación y componentes, además de `search_code` para texto literal. |

La limpieza verificó cero programas y cuentas sintéticos. Las comprobaciones por cuenta devolvieron cero sesiones asociadas. Permanecieron los 11 eventos sintéticos en el historial de solo adición.

| Pendiente | Límite observado |
|---|---|
| R2 y transiciones reales a Subir archivo | El entorno de ejecución carecía de configuración R2. Un PDF válido enviado por Administrador devolvió `502 STORAGE_ERROR` y no quedó referenciado. Quedan por comprobar subida satisfactoria, URL pública, sustitución y eliminación o compensación físicas. El límite generado de 2 MiB se verificó con un caso controlado. |
| Configuración global y regresiones de §5 | La plantilla compartida tenía aviso y enlace de términos. Se probó su lectura y la precedencia del aviso local. Quedan por verificar el cambio de la plantilla durante una descarga y la desaparición de la sección y su ancla cuando faltan también los términos globales. Quedan por comprobar con sus flujos propios clonación, flyers y adjuntos de Operaciones. |
| Accesibilidad y navegador | Pendientes la lectura de listas y navegación por encabezados con lector de pantalla en Word/PDF, la inspección manual de los casos `incomplete`, capturar el anuncio transitorio «Guardando…» y comprobar los diálogos de impresión y compartición del sistema. El host integrado no estaba disponible y se utilizó Chromium con Playwright. |
| Railpack y CI | El build y el arranque de producción se verificaron en Node 24 local. Quedan el artefacto de Railpack en Railway, su prueba de descarga y medición de memoria, y el resultado de la suite completa del coordinador. |
