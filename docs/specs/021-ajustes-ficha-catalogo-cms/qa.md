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
