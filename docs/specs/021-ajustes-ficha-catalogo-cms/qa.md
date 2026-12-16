# QA de integración · Spec 021 · Ola A

15 de diciembre de 2026 · `AdriannDev/021-qa` · Código probado `c113da774630f19db00b58353968feac74357c24` · Línea base `568876fcea8f93379ebd0484125154d678e5dcb0`. Builds locales de producción con Next.js 16.4.6 y Node 24.22.1. Datos sintéticos en PostgreSQL de QA. [Spec](spec.md) · [UX](ux.md) · [Plan](../../superpowers/plans/2026-12-15-021-ajustes-ficha-catalogo-cms.md).

**Veredicto · CAMBIOS REQUERIDOS** (3 hallazgos P1).

| Nivel | Pantalla y criterio | Pasos | Esperado | Observado y evidencia |
| --- | --- | --- | --- | --- |
| P1 | Inicio · promociones, «No debe cambiar» | Abrir inicio con un banner de video y activar **Reproducir** en ambos builds. | La promoción conserva la presentación y el comportamiento de la línea base. | A 1280 px la fachada pasa de 1198 × 740 a 1198 × 674 px. Antes de activar, el banner y el popup pasan de fondo blanco a azul marino y muestran un aviso de conexión. Tras activar aparece **Cerrar** dentro del banner. Evidencia en `public.log` y `inicio-banner-*.png`. [Componente](../../../src/components/programs/visual-resource.tsx#L72) |
| P1 | Inicio · R11 | Medir `/` cinco veces por versión con 4G móvil y caché fría. | La mediana de Ola A es como máximo la de `origin/develop`. | La mediana pasó de 1276 a 1452 ms (+176 ms). El candidato fue `h1#home-title` en las diez corridas de inicio. Evidencia en `lcp-result.json` y las cascadas `waterfall-home-*.json`. |
| P1 | Ficha · suite de ruta pública R1 y R3 | Ejecutar `src/app/programas/[codigo]/page.test.tsx`. | Pasa la suite de integración de la página pública. | Fallan las expectativas del HTML inicial de los descargables y del selector de miniaturas. Las comprobaciones de navegador cubren ambos flujos. [Aserciones](../../../src/app/programas/%5Bcodigo%5D/page.test.tsx#L198) |

## Criterios y evidencia

| Criterio | Resultado observado |
| --- | --- |
| R1 · Galería | A 360, 768, 1280 y 1440 px pasaron miniaturas, Enter, Espacio, flechas, anuncio del índice, foto activa en ampliación, Escape y retorno de foco. Se verificaron el foco visible, el tamaño táctil de los controles y las variantes con una o cero imágenes. |
| R2 · Ficha | Foto propia, flyer y azul marino a 360, 768, 1280 y 1440 px. Cero solicitudes externas e iframes antes de activar. Ocho URLs probadas con respuesta de proveedor controlada. Tras **Cerrar**, desapareció el iframe y volvió el foco. El error simulado devolvió el enlace externo tras 15 s y retiró el iframe. El reel heredado se conservó fuera de Incluye. El video nativo de la ficha mantuvo sus controles sin reproducción automática. El programa sin medios mostró «Galería en preparación» y la sección Incluye no montó recurso alguno. |
| R2 · CMS | Los cuatro modos se guardaron y se recargaron en 1280 y 1440 px. La URL corta fue rechazada y el cambio de sección conservó el borrador. Marketing no recibió controles de edición. Guardar otra sección conservó una URL heredada. Se comprobó en la ficha el resultado público de cada modo tras guardar. El ensayo inicial confirma el conflicto de dos pestañas. En la repetición expiró la espera del control de guardado. |
| R3 · Documentos | Se activaron tres descargas reales con respuesta 200, nombre y firma esperados. Word, PDF y condiciones se sirvieron como adjuntos. El contenido para redes abrió en otra pestaña con `opener` nulo. Funcionaron imprimir y las anclas. Los tres adjuntos de prueba conservaron sus nombres originales. También se compararon las cabeceras de los tres descargables generados y el enlace de reserva móvil con la línea base. |
| R8 · WhatsApp | Se pegaron dos enlaces HTTPS completos de prueba. La previsualización y el guardado conservaron los dígitos y la cotización incluyó el programa. Se rechazaron un número local y un dominio parecido. La edición conservó el texto si falló otro campo y preservó el dato heredado al guardar una opción independiente. Se comprobó el prefijo `00` con caracteres invisibles. Al vaciar y recargar el campo se retiraron los enlaces de cotización, y un valor heredado inválido no los habilitó. |
| Accesibilidad | Los controles nuevos mostraron nombres accesibles y anillo de foco. Las fachadas conservaron contraste sobre foto y flyer. Los controles medidos alcanzaron 44 px. Se ensayó movimiento reducido. |
| Regresión de ficha e inicio | Se conservaron los encabezados, las anclas, la barra fija de reserva a 360 px y el comportamiento del enlace de reserva externa. En inicio, banner y popup montaron el iframe solo al activar. El banner cambió de tamaño y controles. |
| R11 · LCP móvil | Inicio 1276 → 1452 ms (+176 ms), con `h1#home-title` como candidato. Ficha 19 756 → 19 032 ms (−724 ms), con la imagen principal como candidato. Se registraron cinco corridas, TTFB y cascadas por combinación. Inicio incumple el umbral de R11. |

## Validaciones

| Comprobación | Código | Resultado |
| --- | --- | --- |
| `npm ci` y `npm run build` en ambas referencias | 0 | Builds de producción. 30 de 30 páginas generadas por referencia. |
| Lint, TypeScript, jscpd y Knip | 0 | Pasaron los cuatro pasos. jscpd detectó cero duplicados. |
| `bash scripts/with-test-db.sh npm run check` | 1 | 103 archivos pasaron y 41 fallaron. 1602 pruebas pasaron, 2 fallaron y 818 quedaron sin ejecutar. Hubo esperas agotadas en hooks de BD y las dos aserciones de ficha. |
| Reintento con los dos límites de 60 s | 1 / 0 | Primer lote de 46 archivos, 44 aprobados y 2 fallidos. 1071 pruebas pasaron y 3 fallaron. Se repitieron las dos aserciones de ficha y la prueba de rollback de `0004` agotó su propio límite de 30 s. Los otros 3 archivos pasaron sus 9 pruebas. |
| Suite completa en PostgreSQL 18 local aislado, con límites de 60 s | 1 | 143 de 144 archivos pasaron. 2419 pruebas pasaron, 2 fallaron en la ficha y 1 quedó omitida. |
| Suite de la ficha en la línea base | 0 | 21 de 21 pruebas aprobadas. |
| Público / CMS / Chrome instalado | 0 / 1 / 1 | YouTube, Facebook e Instagram cargaron los reproductores en Chrome visible solo tras activar. Después del clic, los tres videos siguieron en pausa con `currentTime=0`. El ensayo directo de los embeds también agotó el tiempo. La reproducción real queda sin confirmar. |
| Limpieza de datos de navegador | 0 | Cero filas sintéticas restantes. Ajustes originales restaurados. Eventos de auditoría conservados. |

## No verificado

- El enlace con formato de barra se pegó desde el portapapeles del navegador de prueba. La copia física desde la barra de direcciones queda sin cubrir. Se usaron datos sintéticos y medios locales o controlados, sin abrir WhatsApp ni acceder a despliegues.
- Las capturas, salidas y cascadas completas forman parte del informe de auditoría del encargo. El ensayo empleó teclado y árbol de accesibilidad de Chromium. La lectura con un lector de pantalla quedó pendiente.

## Segunda pasada · 15 de diciembre de 2026

`AdriannDev/021-qa` · Código probado `6af895836aab5d19b6b8df5d3b0465a2069f9824` · Base `568876fcea8f93379ebd0484125154d678e5dcb0`.

**Veredicto · CAMBIOS REQUERIDOS** (1 P1 abierto).

| Hallazgo de la primera pasada | Estado | Evidencia de la segunda pasada |
| --- | --- | --- |
| P1 · Presentación de las promociones de inicio | Cerrado | YouTube y Vimeo conservaron las dimensiones, los fondos, los textos, los controles y los atributos y la URL del iframe antes y después de activar en banner y popup a 360, 768, 1280 y 1440 px. Se comprobó la misma presentación con MP4 local, que avanzó al reproducirse, y con imagen, que decodificó en ambas superficies. Para la imagen se compararon la ruta y los parámetros de Next, prescindiendo del puerto local de cada servidor. `promo-*.json`, `promo-image-comparison.log` y capturas. |
| P1 · R11 en inicio | Abierto | Medianas de 1216 ms (base), 1248 ms (Ola A) y 1220 ms (control). Ola − base dio +32 ms y control − base, +4 ms. El delta de ola quedó dentro del rango [−1552, +1616] ms y también entre Q1 y Q3 [−84, +74] ms de las diferencias control − base por ronda. La medición no permite atribuir la diferencia al código. R11 exige una mediana como máximo igual a la base. `lcp-result.json` y 55 cascadas. |
| P1 · Suite de integración de la ficha | Cerrado | Pasaron las 21 pruebas, incluidas las aserciones de los descargables y las miniaturas que fallaron en la primera pasada. `test-page.log`. |

### R11 · Corridas comparables

| Ruta | Brazo | Corridas válidas | LCP mín. / Q1 / mediana / Q3 / máx. (ms) | TTFB mediano (ms) | Candidato |
| --- | --- | ---: | --- | ---: | --- |
| Inicio | Base | 15 | 1152 / 1192 / 1216 / 1398 / 2804 | 3,8 | `h1#home-title` |
| Inicio | Ola A | 15 | 1156 / 1176 / 1248 / 1414 / 2892 | 3,5 | `h1#home-title` |
| Inicio | Control de base | 15 | 1148 / 1186 / 1220 / 1376 / 2828 | 3,8 | `h1#home-title` |
| Ficha | Base | 5 | 18 968 / 19 000 / 19 104 / 19 492 / 19 744 | 27,1 | Imagen principal |
| Ficha | Ola A | 5 | 18 120 / 18 388 / 18 896 / 19 028 / 19 032 | 24,0 | Imagen principal |

Se calentaron los servidores locales en modo producción con los mismos datos sintéticos de QA. Se alternaron los tres brazos de inicio, con el control en un proceso separado de la misma compilación de base. Se usó el perfil Pixel 5 con CPU ×4, 4G, contexto nuevo y caché de navegador fría. Hubo cero errores de navegación. Se conservó cada corrida con su TTFB, candidato, cascada y CPU global. La mediana de ficha bajó 208 ms y cumplió el umbral de R11.

El umbral original de CPU detuvo el primer arranque antes de registrar LCP. Coordinación autorizó usar el contador agregado de Windows «% de tiempo de procesador» y un promedio de 60 s menor a 25 %. Se inició con 24,968 % tras 436,445 s de espera. El protocolo, su enmienda y el muestreo están en el informe de auditoría del encargo.

### Ficha y CMS

- Las 12 combinaciones de ancho y variante de fachada (foto propia, flyer o fondo azul sin imagen) pasaron con teclado. Hubo cero solicitudes al proveedor antes de **Reproducir**. La activación montó el iframe, **Cerrar** lo retiró y el foco volvió al botón de reproducción. Las respuestas de YouTube y Vimeo en esta pasada fueron controladas. `detail-cms.log`.
- El conflicto del bloque 4 pasó en una corrida. A guardó Vimeo y cambió de versión 1 a 2. B intentó guardar Instagram desde la versión 1 y recibió el aviso de conflicto y **Ver datos actuales**. La versión 2 y la URL de A siguieron guardadas. En la repetición histórica expiró el clic de **Guardar cambios** de A a los 12 s, antes del guardado de B. El registro histórico no permite identificar por qué ese botón no llegó a estar disponible. `detail-cms.log`, `cms-conflicto-dos-pestanas.png` y `cms-reintento.log` de la primera pasada.

### Validaciones de la segunda pasada

| Comprobación | Código de salida | Resultado |
| --- | ---: | --- |
| Builds de base y ola antes de medir | 0 / 0 | 30 de 30 páginas en ambas referencias. |
| Suite de ficha | 0 | 21 de 21 pruebas aprobadas. |
| Suite completa con `npm test` y PostgreSQL 18.7 local | 0 | 144 archivos aprobados. 2432 pruebas aprobadas, una omitida. Límites de 60 s. |
| Rollback aislado de `0004` | 0 | Una prueba aprobada y 98 excluidas por el filtro. La prueba conservó su límite de 30 s. |
| Lint, tipos, jscpd, Knip y build de ola | 0 / 0 / 0 / 0 / 0 | Cero advertencias de ESLint, cero duplicados y 30 de 30 páginas en el build. |

La ejecución directa inicial de la suite completa terminó con código 1 porque las pruebas de scripts requieren `npm_execpath`. La repetición usó `npm test` en un clúster limpio de PostgreSQL 18.7 y pasó con los mismos límites. Las consultas de cierre devolvieron cero esquemas de prueba sobrantes.

La limpieza verificó cero filas de los registros sintéticos de esta pasada y el mismo contenido de la fila de ajustes antes y después. Se conservaron los eventos de auditoría. Se verificó el cierre de procesos y puertos de QA. El informe de auditoría contiene las salidas, capturas y cascadas.

## Decisión sobre R11 · 15 de diciembre de 2026

El responsable acepta el resultado de `/` en la Ola A (+32 ms en la mediana, dentro del ruido del control) y autoriza el PR a `develop`. El criterio literal de R11 no se cumplió en esta medición y no se cambia para las siguientes. Con esta aceptación no quedan P0 ni P1 abiertos en la Ola A.

## Ola B

16 de diciembre de 2026 · Implementación `81c1f34`, con los logos de Operaciones en `9af32fb` y `9e0cf83` · Base `b1f698c`.

**APROBADO CON NOTAS.** Los P1 de R4 en Operaciones quedaron corregidos y verificados. El responsable aceptó la diferencia de R11 en la ficha. No quedan P0 ni P1 abiertos.

| Comprobación | Evidencia |
| --- | --- |
| Migración `0015` | Código 0 en 1,564 s. Conservó los estados, fechas y videos de 59 programas, las 298 salidas y las 2683 filas de historial de cupos. Solo `MTPE-21001` subió de versión y generó un evento de migración. La repetición terminó con código 0 y sin cambios. |
| Coexistencia | El CMS anterior guardó el título, el destino y la etiqueta de vuelo. La ficha nueva mostró el título editado, devolvió el destino vacío y conservó la etiqueta de vuelo anterior. Las ediciones de destino y vuelo hechas en el CMS anterior durante el despliegue no se trasladan al modelo nuevo. Es un límite conocido de la expansión cubierto por el [paso 1 del runbook](../../ops/runbook.md#spec-021--expansión-y-contracción-del-catálogo), que exige pausar las escrituras antes del pre-deploy y hasta validar la versión nueva. |
| Rollback | Código 0. La versión anterior volvió a mostrar las tres ediciones. Se conservaron las salidas, el historial de cupos y los eventos previos, y se agregó un evento de restauración. |
| Validaciones | Instalación, suite completa, estilo, tipos, duplicados, código sin uso y compilación con código 0. Pasaron 147 archivos y 2492 pruebas, con una prueba opcional omitida. Cero duplicados y 30 de 30 páginas generadas. |
| Países y aerolíneas · Nota | A 1280 × 800 px el navegador anticipó la carga diferida de `/flags/tf.svg` con prioridad baja, desplazamiento en cero y la bandera a 1964 px del borde superior. A 360 px la solicitud empezó tras el desplazamiento. En ambos anchos se verificaron las variantes sin imagen, imagen fallida y nombres largos, así como la carga local. R4 exige servir las banderas localmente y preservar la prioridad de las imágenes críticas. En móvil, una de las 15 corridas de portada de la rama solicitó una bandera y un logo sin desplazamiento. La prioridad inicial registrada para la imagen LCP coincidió entre versiones. [Bandera](../../../src/components/programs/country-airline.tsx#L23) y [tarjeta](../../../src/components/programs/program-card.tsx#L220). |
| Rango de salidas | 28 de 28 comprobaciones pasaron a 360 y 1280 px. Se cubrieron los límites, entradas inválidas, combinación de filtros en una misma salida, paginación, limpieza, estado vacío, teclado y envío por GET sin JavaScript. |
| Datos públicos · Nota | Al abrir a 1280 px un programa con destino libre, el texto apareció en la tarjeta y en la búsqueda. La ficha respondió 200 y omitió el destino, igual que la base `b1f698c`. R9 lo exige en el CMS, la búsqueda, las importaciones y el JSON público. Se verificaron el retiro de la categoría de programa, la URL legada y los valores de vuelo. Las tres diferencias del JSON frente a la base correspondieron a R6, R9 y R10. [Ficha](../../../src/components/programs/program-detail.tsx#L89) y [tarjeta](../../../src/components/programs/program-card.tsx#L217). |
| CMS · Alta rápida y General | Conforme. Alta y edición sin categoría. Se comprobó la vista previa del título, el guardado de ambas etiquetas de vuelo, el vaciado de destino y etiqueta, el conflicto de versión y la conservación de los valores al clonar. |
| CMS · Catálogos | Conforme en interfaz. Países aceptó ISO2 válido, vacío y sin archivo, rechazó el inválido y bloqueó la baja cuando el país seguía en uso. Aerolíneas permitió subir, cambiar y retirar el logo, y completar dos altas seguidas con teclado. Marketing y Ventas vieron las pantallas esperadas de solo lectura. |
| CMS · Guardas de servidor | Conforme. 54 de 54 comprobaciones. El servidor rechazó el logo de otra carpeta, la etiqueta de vuelo inválida y las escrituras sin permiso de Marketing en Catálogos y de Ventas en el editor. Las filas y versiones verificadas se conservaron. [Catálogos](../../../src/app/admin/catalogos/actions.ts#L27) y [programas](../../../src/app/admin/programas/actions.ts#L88). |
| CMS · Importación | Conforme. El CSV con `categoria` se rechazó con un mensaje y una descarga de la plantilla vigente. Se previsualizaron y guardaron tres borradores, con `destino` informado, vacío y sin la columna. El CSV de salidas conservó las diez columnas y permitió un alta y un cambio. Word propuso «Vuelo incluido» para «Vuelo Incluido» y avisó cuando el texto no tenía equivalencia. En ese caso se conservó «Vuelo no incluido» al guardar. [CSV](../../../src/lib/imports/csv.ts#L97) y [Word](../../../src/lib/imports/word/general.ts#L131). |
| CMS · Inicio | Conforme. Buscar por un texto exclusivo del destino devolvió las tres salidas del programa y excluyó el otro programa. El reporte CSV conservó el destino completo en las tres filas. A 1280 px, el destino largo se truncó con puntos suspensivos en la vista plana y en la agrupada, sin desbordar la página. |
| Operaciones · Datos | Conforme. Las dos salidas conservaron zona, cupos, tarifas, reservas, pasajeros y alertas frente a la base. Las pantallas verificadas no muestran el país. |
| Operaciones · R4 · P1 cerrados | La primera pasada encontró la aerolínea sin logo en las salidas de un programa, y filas de 57 px con logo y 41 px sin logo en el resumen de stock a 1280 px. La revisión añadió la misma omisión en Reservas y en «Editar datos operativos». Tras `9af32fb` y `9e0cf83`, a 1280 y 1440 px, las filas midieron lo mismo con logo, sin logo y con el logo fallido. 60 px en Programas y Reservas, 25 px en el resumen y 20 px en el campo del editor. Pasaron 220 pruebas de las pantallas y 42 de los editores. Estilo, tipos, duplicados, código sin uso y compilación terminaron con código 0. [R4](spec.md#L27) · [Salidas](../../../src/app/admin/operaciones/programas/%5Bcodigo%5D/page.tsx) · [Reservas](../../../src/app/admin/operaciones/reservas/_reservas/booking-search.tsx) · [Stock](../../../src/app/admin/operaciones/consolidado/_consolidado/stock.tsx) · [Editor](../../../src/app/admin/operaciones/_editors/operation-editor.tsx) |
| LCP móvil · Portada | R11 cumplió. 15 corridas por brazo, con seis tarjetas sintéticas seleccionadas por búsqueda. Medianas de 2620 ms en la base, 2484 ms en la rama y 2520 ms en el control de la base. La rama bajó 136 ms. El LCP fue la imagen del banner en 38 de 45 corridas y el encabezado en las otras siete. |
| LCP móvil · Ficha · P1 aceptado | Al abrir la misma ficha sintética cinco veces por versión, R11 exige una mediana igual o inferior a la base. La rama obtuvo 2780 ms frente a 2692 ms de la base (+88 ms). El LCP fue la foto principal en las diez corridas. El aumento quedó dentro del rango de variación del control de portada (−300 a +776 ms). En la ficha, 90 de 252 permutaciones produjeron un aumento de al menos 88 ms (35,7 %). [R11](spec.md#L34) y [galería](../../../src/components/programs/detail/gallery.tsx#L108). Las dos mediciones posteriores y la decisión están debajo de la tabla. |

LCP móvil medido con Pixel 5, CPU ×4 y red 4G simulada. Se inició con CPU media de 24,19 % durante 60 s. Se guardaron las 55 mediciones válidas, los cuartiles, el elemento LCP y la cascada de solicitudes por corrida.

**Mediciones posteriores de la ficha.** 15 corridas por brazo, con orden rotado y criterio fijado antes de medir.

| Medición | Base (ms) | Rama (ms) | Control de la base (ms) | Rama − base |
| --- | ---: | ---: | ---: | --- |
| Segunda | 2504 | 2548 | 2512 | +44 ms, p = 0,017. El montaje bloqueó el logo en la base y en el control, lo que los favorecía. |
| Tercera | 2524 | 2556 | 2520 | +32 ms, p = 0,098. El logo respondió 200 en las 45 corridas. |

En la tercera, la rama recibió unos 3,3 KB más antes de terminar la foto principal, que llegó unos 27 ms después. La causa más probable es la bandera, que antes era un emoji y ahora es un archivo SVG local.

**Decisión sobre R11 · 16 de diciembre de 2026.** El responsable acepta los +32 ms de la ficha y autoriza el PR a `develop`. El criterio literal de R11 no se cumplió en la ficha y no se cambia. La velocidad se volverá a medir en la versión final destinada a producción.

El ensayo de migración verificó las rutas y el guardado del CMS mediante solicitudes locales. La limpieza de los ensayos dejó cero filas de negocio sintéticas. Se conservó la evidencia de los tres eventos de auditoría del ensayo de migración.

## Ficha · Ola C · 15 de diciembre de 2026

`AdriannDev/021-qa-c` · Primera pasada en `56f19e6d2b406927c86f417bcd5fcaa7e2c55e15`, con `c9132d4` integrado · Cierre público en `e157403` · CMS y LCP en `863bc07` · Base de comparación `242cde6953baa323f4f06fe9359ceb4a36314f07`.

**APROBADO CON NOTAS · P1 de portada cerrado. Un P2 de texto de ayuda en el CMS.**

| Hallazgo | Criterio | Esperado | Resultado en Chromium |
| --- | --- | --- | --- |
| P1 · La ficha omitía la primera foto de galería cuando fallaba la imagen principal | R2 | Si la principal devuelve 404, mostrar la primera foto de galería disponible. Si faltan las fotos, usar el flyer y, agotadas las portadas, el azul marino. | A 360, 768, 1280 y 1440 px cargó y decodificó la foto de galería tras el 404. También se comprobaron flyer y azul marino con dos programas sintéticos adicionales. Pasaron las 12 combinaciones. [Opciones recibidas por la tarjeta](../../../src/components/programs/program-detail-sections.tsx#L178) y [cascada de carga](../../../src/components/programs/visual-resource.tsx#L78). |

### Cobertura en navegador

| Criterio | Resultado observado en producción local |
| --- | --- |
| R1 · Galería | A 360 y 1280 px decodificaron la foto principal y tres fotos de galería distintas, en orden. Se verificaron chevrones blancos con sombra y sin fondo sobre fotos clara y oscura, áreas de 44 × 44 px, límites, miniatura activa, clic, teclado, foco visible, anuncio y ausencia de diálogo. Se guardaron capturas a 768 y 1440 px. Las dos miniaturas del ensayo previo correspondían a sus dos fotos. Su tercera entrada era un video, que [excluye la consulta de fotos](../../../src/lib/media/program-media.ts#L129). Las variantes de uno y cero medios pasaron a 360 y 1280 px en la pasada previa. |
| P5 · Campos retirados | En `e157403`, tras la carga completa a 360 y 1280 px, la ficha con galería, reel, texto del reel y descriptivo heredados guardados omitió «Ampliar galería», el enlace y el texto del reel y «Ver descriptivo original». Con solo el descriptivo heredado como contenido de Inclusiones, quedaron cero secciones y cero enlaces `#incluye`. [Galería](../../../src/components/programs/detail/gallery.tsx#L13) e [Inclusiones](../../../src/components/programs/program-detail-sections.tsx#L157). |
| P6 · Experiencias y diálogos | Experiencias pasó movimiento, pausa, flecha de teclado y clic sin diálogo a 360 px. Itinerario abrió, cerró con Escape y devolvió el foco en los cuatro anchos. En `e157403`, a 360 y 1280 px, el diálogo mostró los tres suplementos y Escape devolvió el foco. La lista se expandió de una a tres salidas y volvió a una. El resumen enfocó cada fecha, el enlace de precios llegó a `#salidas` y la reserva de fila llegó al destino simulado. El calendario abrió cero diálogos. [Suplementos](../../../src/components/programs/detail/detail-dialogs.tsx#L102) y [calendario](../../../src/components/programs/departures-calendar.tsx#L280). |
| R2 · Tarjetas | TikTok, Instagram, YouTube normal y Shorts, Facebook y Vimeo pasaron las 24 combinaciones de variante y ancho con respuestas de proveedor controladas. Se comprobó cero solicitudes a proveedores antes de activar, destinos `_blank` con `noopener`, nombres accesibles, foco en el iframe y ausencia de texto bajo la tarjeta en reposo y con el iframe montado. La verificación posterior registró 24 de 24 activaciones sin desplazamiento ni cambio de tamaño. El desplazamiento del ensayo anterior ocurrió al intentar pulsar controles dentro del iframe. |
| R2 · Error, imagen y MP4 | Instagram recuperó la portada y el foco a los 15,346 s con el mensaje de error y el enlace externo visibles. La imagen decodificó. En `e157403` se asoció el medio y se guardó la URL del MP4 como en el CMS. A 1280 px se comprobaron controles nativos, pausa a 0 s y avance a 0,227 s tras llamar a `video.play()` con la respuesta simulada. [Guardado](../../../src/lib/media/program-media.ts#L108) y [reproductor](../../../src/components/programs/visual-resource.tsx#L64). |

### Comparación pública con `242cde6`

| Comprobación | Resultado con el mismo programa sintético en ambos builds |
| --- | --- |
| [JSON público](../../../src/app/api/programas/%5Bcodigo%5D/route.ts#L8) | HTTP 200 y `application/json` en ambos. Los 36 campos de `data` y el cuerpo completo dan cero diferencias. |
| [Descargables automáticos](../../../src/app/programas/%5Bcodigo%5D/descargables/%5Btipo%5D/route.ts#L51) | Word devolvió HTTP 200, `application/vnd.openxmlformats-officedocument.wordprocessingml.document` y `MTPE-84699667-descriptivo.docx`. PDF devolvió HTTP 200, `application/pdf` y `MTPE-84699667-descriptivo.pdf`. Las firmas de ambos formatos se verificaron. |
| [Reserva](../../../src/components/programs/program-detail.tsx#L126) y [anclas](../../../src/components/programs/detail/program-nav.tsx#L31) | A 1280 px, «Reservar ahora» conservó el destino, `target="_blank"` y `rel="noopener noreferrer"`. A 360 px, la barra quedó fija al pie y «Reservar» llegó al destino simulado. Funcionaron `#salidas`, `#incluye`, `#tarifas` y `#condiciones`. |
| [Impresión](../../../src/components/programs/action-bar.tsx#L94) | «Imprimir» invocó la impresión. Con el medio `print`, se mantuvieron título e inclusiones y se ocultaron la tarjeta de Instagram, la reserva y las acciones. Dos capturas. |
| [Banner y popup en inicio](../../../src/app/page.tsx#L129) | La lista de archivos cambiados y el grafo de imports dieron cero coincidencias en los 27 archivos del flujo promocional. La configuración de imágenes conserva los patrones de R2 y añade `i.ytimg.com/vi/**`. [Configuración](../../../next.config.ts#L31). |

### Validaciones de la ficha

| Comprobación | Código de salida | Resultado |
| --- | ---: | --- |
| `npm ci` | 0 | Instalación con Node 24.22.1 tras integrar la corrección. |
| `npm run build` | 0 | 30 de 30 páginas generadas en el código probado. `ficha-build.log`. |
| Navegador en producción local | 1 | 45 comprobaciones aprobadas de 60. Las 15 restantes se detuvieron en aserciones o esperas, según la tabla. `ficha-browser.log`. |
| Galería en producción local | 0 | Dos anchos con comprobación completa y dos con solo captura. Seis capturas, cero filas sintéticas y puerto cerrado. `cierre-1-galeria.log`. |
| Suplementos y salidas en producción local | 0 | Dos anchos, dos capturas, cero filas sintéticas y puerto cerrado. `cierre-2-dialogos.log`. |
| Campos retirados en producción local | 0 | Dos programas en dos anchos, cero filas sintéticas y puerto cerrado. `cierre-3-retirados.log`. |
| MP4 en producción local | 0 | Controles, pausa y reproducción comprobados. Una captura, cero filas sintéticas y puerto cerrado. `cierre-4-mp4.log`. |
| Comparación pública en producción local | 0 | Los dos builds se sirvieron en serie. Cero diferencias en el JSON, cero filas sintéticas y puerto cerrado. `cierre-5-publico.log`. |
| Suite completa, lint, tipos, jscpd y Knip de la primera pasada | 0 | En `a646cb0`, 144 archivos aprobados, 2438 pruebas aprobadas y una omitida. Cero advertencias de ESLint y cero duplicados. |

El informe externo conserva las salidas y las capturas `ficha-portada-*.png`, `ficha-tarjeta-*.png`, `ficha-experiencias.png`, `ficha-dialogo-itinerario.png` y `ficha-error-15s.png`. La limpieza dejó cero filas sintéticas, conservó los ajustes y cerró los dos puertos de prueba.

La reproducción con proveedores en HTTPS se registra en un ensayo anterior.

### Cierre de CMS y LCP en producción local

| Bloque | Comprobación | Resultado |
| --- | --- | --- |
| 6 · Bloque 4 | Guardar y recargar un enlace de Vimeo al elegir, cambiar y retirar su portada. Repetir con Imagen, Video subido y Ocultar. Comparar la vista previa con la ficha. | **Aprobado.** Los seis guardados persistieron a 1280 px, con una captura adicional a 1440 px. El MP4 de la biblioteca mostró controles y Ocultar quitó el recurso. Enlace mostró la misma tarjeta 16:9 con portada, botón y aviso en ambas vistas, con cero iframes antes de activar. [Editor](../../../src/app/admin/programas/%5Bid%5D/_editor/block-4.tsx#L100) y [tarjeta compartida](../../../src/components/programs/visual-resource.tsx#L26). |
| 7 · Conflicto y permisos | Guardar cambios distintos desde dos pestañas con la misma versión. Abrir como Ventas y comprobar que el servidor rechaza el guardado. | **Aprobado.** El segundo guardado mostró «Los datos cambiaron. Revisa la versión actual antes de guardar». Se conservó el primero. Ventas vio cero controles de edición y la acción devolvió `forbidden` sin modificar los datos. [Editor](../../../src/app/admin/programas/%5Bid%5D/_editor/editor.tsx#L32) y [acción](../../../src/app/admin/programas/actions.ts#L96). |
| 8 · Campos históricos | Abrir Galería y General con valores históricos, cambiar el título y clonar. Los campos retirados deben quedar ocultos y conservarse al guardar y copiar. | **Aprobado con un P2.** Cero controles y enlaces del reel y del descriptivo. El original y el clon en borrador conservaron `reel_url`, `reel_caption` y `description_url`. [General](../../../src/app/admin/programas/%5Bid%5D/_editor/general.tsx#L186) y [clonado](../../../src/lib/content/clone.ts#L45). |
| 9 · LCP móvil | Alternar cinco navegaciones nuevas por build con el mismo programa y foto. La mediana de la rama debe ser igual o menor que la de la base. | **Aprobado.** La mediana bajó 180 ms. En las diez corridas el elemento LCP fue la foto principal de la galería, `IMG` con alt «Foto foto». [Galería](../../../src/components/programs/detail/gallery.tsx#L13). |

| Build | LCP por corrida (ms) | Mediana (ms) |
| --- | --- | ---: |
| Base `242cde6` | 3372, 3420, 3392, 2948, 2928 | 3372 |
| Rama `863bc07` | 2940, 3192, 3252, 2956, 3536 | 3192 |

Chromium con perfil Pixel 5, CPU ×4 y red 4G simulada (150 ms, 204 800 B/s de descarga y 93 750 B/s de subida). Servidores precalentados y contexto nuevo sin caché por corrida. Se sirvió el mismo JPEG local para las solicitudes de imagen de ambos builds.

**P2 · Texto de ayuda de Galería.** Al abrir «Galería, video y archivos», la ayuda debería enumerar las funciones disponibles. Aún muestra «Imagen principal, galería, reel y recursos descargables de la ficha.». [Texto de ayuda](../../../src/app/admin/programas/%5Bid%5D/_editor/sections.tsx#L20).

Los cuatro guiones terminaron con código 0. Las salidas y capturas están en el informe externo. La limpieza verificó cero filas de prueba en las nueve tablas comprobadas, cero usuarios y sesiones sintéticos y todos los puertos de prueba libres. Se conservaron los eventos de auditoría.
