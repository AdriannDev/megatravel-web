# QA de integración · Spec 007

## Recomprobación tras integrar `develop` · 18 de diciembre de 2026

Código probado `638b584`, con build de producción, cinco programas sintéticos en un PostgreSQL 18 local y un proxy TLS local que reenvía `X-Forwarded-Proto: https`. Las redes y GA4 se simularon.

**Veredicto · APROBADO CON NOTAS** para integrar en `develop` con `ANALYTICS_PROVIDER=off`. La medición de velocidad de R6 queda pendiente para la versión candidata a producción.

| Hallazgo del 14 de diciembre | Resultado |
| --- | --- |
| Ficha no disponible devolvía `500` detrás de TLS | Corregido. Borrador, programa sin salidas, código inexistente, segmento inválido y `/programas/no-disponible` responden `404`, `noindex` y `no-store` por GET y HEAD. |
| `Shift+Tab` sacaba el foco de las preferencias | Corregido. El foco permanece en el diálogo en 25 pulsaciones de `Tab` y `Shift+Tab`. |
| SEO 92, LCP y búsqueda por encima del umbral | Pendiente de medir con Lighthouse. La meta descripción ya sale en el `<head>` inicial. La prueba de búsqueda y filtros con 300 programas (≤500 ms) pasa. |

| Comprobación | Resultado |
| --- | --- |
| URLs, metadatos, sitemap, robots, preview, API, descargas y acceso al panel | 48 de 48 |
| Aviso, preferencias, eventos, revocación, anclas y acordeón en Chromium, con el aviso a 360, 768, 1280 y 1440 px | 34 de 34 |
| Analítica apagada, con una aceptación antigua guardada | 8 de 8, sin solicitudes ni cookies de GA4 |
| Aviso de la tarjeta social con Instagram, YouTube y TikTok en los cuatro anchos | 24 de 24 |
| Vitest de los archivos modificados | 305 de 305 sin base de datos y 136 de 136 con base de datos |
| `lint`, `typecheck`, `dup`, `knip` y `build` | Código 0 |

Durante la revisión se corrigió el aviso de la tarjeta social, que se cortaba en escritorio. Sigue vigente la lista **No verificado** para todo lo que depende del dominio público, la propiedad GA4 real y el texto de `/privacidad`.

## Informe del 14 de diciembre de 2026

14 de diciembre de 2026 · `feat/007-seo-analitica` · Código probado `3a6ac65b9e7e596b7b7081a5fd926a1c3452d34f` · Next.js 16.4.6 sobre Node 24.22.1. Se ejecutó el build de producción con siete programas sintéticos en un esquema aislado de QA. Chromium probó un origen HTTPS local indexable y otro de preview. La prueba de GA4 usó la etiqueta real con un ID ficticio e interceptó la colecta. [Spec](spec.md) · [UX](ux.md) · [ADR-012](../../arquitectura/adr/ADR-012-analitica-seo.md).

**Veredicto · CAMBIOS REQUERIDOS** (P0 0 · P1 3 · P2 0 · P3 0).

| Nivel | Pantalla y criterio | Pasos | Esperado | Observado y evidencia |
| --- | --- | --- | --- | --- |
| P1 | Ficha no disponible · B1, R1, R3, D8.2 | Solicitar `/programas/190714004-qa-retirado` por el proxy TLS local con `X-Forwarded-Proto: https` hacia Next por HTTP. Repetir con `http`. | `404` real con `noindex` y regreso al catálogo. | El caso `https` devolvió `500` para la ficha retirada y los otros cuatro casos de URL no disponible. Next intentó la reescritura por TLS contra el puerto HTTP y registró `ERR_SSL_WRONG_VERSION_NUMBER`. El control con `http` devolvió `404`. Falta verificar la topología de Railway. |
| P1 | Portada, ficha y búsqueda · R6, D7 | Ejecutar Lighthouse móvil 4G sobre ambas rutas canónicas indexables con la etiqueta habilitada y consentimiento previo. Medir el cambio del catálogo tras aplicar un filtro. | Medianas SEO ≥95 y LCP ≤2.500 ms en ambas rutas, y buscar/filtrar ≤500 ms. | SEO 92 en ambas. LCP 3.435 ms en portada y 3.596 ms en ficha. Tres mediciones consecutivas de búsqueda excedieron los 500 ms. Véase la comparación por estado. |
| P1 | Preferencias · UX7 | En cada ancho abrir el diálogo y pulsar `Shift+Tab` desde **Cerrar**, el primer control. | El foco permanece en el diálogo mientras está abierto. | Chromium reportó `document.activeElement=BODY` con el diálogo abierto. Al pulsar `Tab` volvió a **Cerrar**. El recorrido posterior activó el indicador de foco y no alcanzó controles de la página subyacente. |

## Criterios y evidencia

| Criterios | Resultado observado |
| --- | --- |
| B1 · R1 · UX2 · D1 · D8.1–2 | El MTPE legado y una variante de slug devolvieron `301` en GET y HEAD, en un salto local a la ficha canónica, con `Cache-Control: no-store` y sin los parámetros de entrada. La ficha canónica devolvió `200`. Dos títulos idénticos produjeron dos rutas distintas por MTPE. Un título sin caracteres utilizables usó `-programa`. Compartir desde la ficha usó la canónica limpia. Véase el hallazgo de disponibilidad. |
| B1 · R1 · UX2 | Con el upstream reenviado como `http`, Chromium recibió `404` y `X-Robots-Tag: noindex`. La ficha retirada mostró **Programa no disponible** y el pie de preferencias. **Ver programas disponibles** volvió al catálogo. [Captura](qa/integracion/programa-retirado-1280.png). |
| B1/B3 · R1/R3 · D8.1 | `GET /api/programas/190714001` devolvió `200`, `data` y una salida en el contrato numérico. El borrador y el segmento con slug devolvieron `404`. PDF y Word numéricos devolvieron `200` con descarga, `no-store` y `noindex`. El PDF del borrador y las condiciones sin contenido sintético devolvieron `404`. |
| B2 · R2 · UX8 · D2 | El HTML entregado a `Twitterbot/1.0` mostró título y descripción de portada y ficha, tarjeta `summary_large_image`, `es-PE` y `es_PE`, y `og:url` igual a la canónica. La imagen institucional HTTPS devolvió `200 image/png`, midió 1200 × 630 y pesó 23.917 bytes. Los bloques JSON-LD se analizaron como JSON y se comprobaron sus propiedades de sitio y de navegación. |
| B3 · R3 · D3 | El XML se analizó con un parser estricto y se recorrieron las URLs iniciales. Portada y fichas elegibles respondieron `200` y se declararon canónicas a sí mismas. `lastmod` coincidió con la marca persistida de la versión pública. El `robots.txt` indexable anunció el sitemap. En preview, portada y ficha emitieron `noindex`, el sitemap dio `404` y `robots.txt` permitió leer las páginas. Las respuestas de administración y operaciones quedaron excluidas. |
| B1/B3 · R1/R3 · D1/D3 | El alta apareció en el XML. El título cambiado se observó en el sitemap tras 57 s y su `lastmod` coincidió con `2026-10-02T09:20:00.000Z`. La portada y la sección de relacionados enlazaron la ruta nueva. El slug anterior devolvió `301` a la ruta nueva y la navegación desde portada abrió la ficha. |
| B3 · R3 · D3 | Se retiró un programa manualmente y se ejecutó `npm run retire:departures` desde un proceso separado. El cron retiró una salida y dos programas. Añadió tres registros automáticos con actor `retire-departures`. Una segunda ejecución terminó con cero retiros y mantuvo los tres registros. En la comprobación posterior al cron, el XML ya excluía los tres programas retirados y las fichas comprobadas devolvieron `404 noindex` con el upstream reenviado como `http`. Las variantes de filtro y paginación declararon `noindex` y quedaron fuera del XML. Los parámetros de campaña conservaron la canónica limpia. |
| B4 · R4 · D4 · D8.3–4 | Antes de decidir, tras rechazar y tras recargar se observaron 0 solicitudes GA4 y 0 cookies. Después de aceptar, `gtag.js` respondió `200` y se observaron `_ga` y `_ga_QA007TEST1`. Se registraron una vista de ficha y una de portada al navegar. Cambiar filtro o ancla no agregó vistas en el ensayo. La vista y las acciones enviaron la URL canónica limpia, el MTPE público en la ficha y las categorías de método, canal o archivo. |
| B4 · R4 · D4 | Se observaron `share_click` nativo, `contact_click` por teléfono y correo, y `download_click` PDF. La colecta HTTPS enviaba campos técnicos de GA4 como `cid` y `sid`, `dr` vacío, y las categorías enumeradas sin identificador de usuario ni campos de contacto. La aplicación configuró las tres señales publicitarias en `denied`, `send_page_view=false` y Google signals desactivado. Con `gtag.js` bloqueado, el PDF se descargó y siguieron visibles los enlaces de contacto. |
| B4/B5 · R4/R5 · UX5 · D4–5 | La revocación borró ambas cookies y dejó en cero el tráfico observado tras navegar y compartir. Reaceptar reanudó la colecta. El primer envío observado al reaceptar fue un `page_view` de portada, agrupado por GA4 durante una secuencia de cambios de página. La prueba no aisló el origen temporal de ese envío. El intento de compartir anterior a la primera aceptación quedó fuera de los eventos observados. |
| B5 · R5 · UX1, UX3–5 · D5–6 · D8.5 | Los cuatro anchos conservaron la navegación, sin desborde horizontal. El botón fijo **Reservar** midió 49 px a 360 px. Ambos botones principales del aviso midieron 44 px y compartieron estilo y prominencia. La apertura del aviso conservó el foco. Escape conservó la elección y devolvió el foco. Al guardar se anunció **Preferencias guardadas**. Rechazo persistente, caducidad y fallo de almacenamiento se ejercitaron en Chromium. El pie mantuvo el acceso a preferencias. El aviso conservó el enlace externo a **Privacidad**. `/privacidad` devolvió `404` y su publicación depende del texto aprobado. |
| B5 · R5 · UX6–7 · D5 | Instagram, TikTok y Facebook registraron cero solicitudes previas al clic. La autorización individual montó solo su iframe y conservó el rechazo general. Autorizar redes en preferencias dejó el iframe sin montar hasta **Reproducir**. Revocar desmontó el iframe y recuperó **Abrir en {red}** y la acción contextual. El contenido simulado de cada iframe admitió entrada y salida con teclado. Axe registró 0 infracciones en aviso, diálogo y ficha, con 10, 13 y 28 reglas aprobadas, respectivamente. |
| B4 · R3/R4 · D6–7 | El editor autenticado a 1280 y 1440 px devolvió `200` con `X-Robots-Tag: noindex`, sin aviso ni solicitudes a GA4, con una preferencia aceptada precargada. La preview con una preferencia aceptada también registró 0 solicitudes y omitió el aviso. |
| B4/B5 · R4/R5 · UX5 · D4–5 | Con `ANALYTICS_PROVIDER=off` y la misma ficha, Chromium observó 0 solicitudes y 0 cookies de GA4. El aviso global quedó oculto, el control de analítica apareció deshabilitado y el clic contextual cargó Instagram. |

## Capturas sintéticas

| Estado | 360 px | 768 px | 1280 px | 1440 px |
| --- | --- | --- | --- | --- |
| Portada con aviso | [PNG](qa/integracion/portada-aviso-360.png) | [PNG](qa/integracion/portada-aviso-768.png) | [PNG](qa/integracion/portada-aviso-1280.png) | [PNG](qa/integracion/portada-aviso-1440.png) |
| Ficha con aviso | [PNG](qa/integracion/ficha-aviso-360.png) | [PNG](qa/integracion/ficha-aviso-768.png) | [PNG](qa/integracion/ficha-aviso-1280.png) | [PNG](qa/integracion/ficha-aviso-1440.png) |
| Preferencias abiertas | [PNG](qa/integracion/preferencias-360.png) | [PNG](qa/integracion/preferencias-768.png) | [PNG](qa/integracion/preferencias-1280.png) | [PNG](qa/integracion/preferencias-1440.png) |

Instagram con contenido simulado [activo](qa/integracion/instagram-activo-1280.png) y [tras revocar](qa/integracion/instagram-revocado-1280.png).

## Rendimiento · R6 y D7

Lighthouse 13.8.0 en Chromium con perfil móvil y limitación 4G simulada. Para la ejecución activa se precargó la aceptación y se permitió cargar la etiqueta. La colecta quedó bloqueada en esta serie. Se muestran medianas en series de tres pasadas y rangos en series incompletas. LCP y TBT están en milisegundos.

| Proveedor | Ruta | Pasadas | SEO | Best Practices | LCP | CLS | TBT |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `ga4` | Portada | 3 | 92 | 96 | 3.435 | 0 | 515 |
| `ga4` | Ficha | 3 | 92 | 96 | 3.596 | 0 | 1.135 |
| `off` | Portada | 3 | 92 | 100 | 3.662 | 0 | 671 |
| `off` | Ficha | 2 | 92 | 100 | 3.671–3.741 | 0 | 776–791 |

La portada con GA4 registró 227 ms menos de LCP, 156 ms menos de TBT y la misma mediana de CLS. La ficha con GA4 registró más TBT que las dos pasadas comparables con el proveedor apagado. Las dos series compartieron el equipo con otros procesos. La tercera pasada de portada con `off` recuperó un timeout y omitió la visita preliminar de Chromium. La tercera de ficha coincidió con el cambio de slug y se excluyó al faltar la URL final. Estos ensayos no aíslan el efecto de la etiqueta ni permiten evaluar con confianza el presupuesto de 100 ms de LCP y 0,01 de CLS. Lighthouse señaló la meta descripción en la serie `off`. El HTML para `Twitterbot/1.0` sí incluyó la descripción.

La prueba de interacción registró 214 ms en un recorrido. Un ensayo posterior de búsqueda con tres entradas registró 2.390, 3.160 y 1.717 ms hasta actualizar el catálogo. El test de volumen de Vitest también marcó como fallido el caso de ≤500 ms. Las mediciones locales variaron entre ensayos bajo carga.

## Comandos y resultados

| Comprobación | Código | Resultado |
| --- | --- | --- |
| `npm run lint`, `npm run typecheck`, `npm run dup`, `npm run knip` | 0 cada uno | ESLint y tipos correctos, 410 archivos y 0 clones en jscpd, knip correcto. |
| `npm run build` con conexión de QA inyectada | 0 | Build de producción, 32/32 páginas prerenderizadas. |
| `npx vitest run src/components/public src/components/programs/visual-resource.test.tsx src/lib/content/public-analytics-config.test.ts --maxWorkers=2` | 0 | 6 archivos, 65 pruebas correctas. Incluye preferencias, configuración inválida y redes. |
| `npx vitest run` sobre proxy, robots, sitemap, URL de ficha, origen y metadata | 0 | 6 archivos, 69 pruebas correctas. |
| Matriz HTTP y ciclo de vida con fixtures sintéticos | 0 en la pasada de control | 33 comprobaciones correctas, incluida la cobertura de GET y HEAD. La pasada inicial registró cinco respuestas `500` al reenviar `https` y dos expectativas del guion que se corrigieron para la pasada de control. |
| `npm run retire:departures`, dos ejecuciones | 0 cada una | Tres cambios automáticos en la primera ejecución y cero en la segunda. |
| `bash scripts/with-test-db.sh npx vitest run …` | Interrumpido | Sin resumen de suites durante la ejecución con la conexión de pruebas. |
| Vitest de integración con PostgreSQL 18 local | Interrumpido | El catálogo informó 68 pruebas con 1 fallo en el caso de búsqueda y filtros con 300 programas. Sin resumen global. |
| `npm run check` con PostgreSQL 18 local | Interrumpido | Completó lint, tipos, duplicados y knip. Vitest quedó sin resumen. |
| Limpieza del entorno de QA | 0 | Se eliminaron los esquemas sintéticos, se cerraron los procesos de prueba y los puertos de QA quedaron libres. |

## Activación

1. Confirmar el dominio público autorizado con HTTPS. Configurar `NEXT_PUBLIC_SITE_URL` con su origen exacto y `SEO_INDEXABLE=1` solo en el despliegue que lo sirve. Verificar las respuestas `404` a través del proxy de destino y que preview y hosts alternos conservan `noindex` y sitemap `404`.
2. Mantener `ANALYTICS_PROVIDER=off` hasta que Marketing entregue el texto de `/privacidad`, la persona designada por la agencia lo apruebe y la página publicada responda `200` con acceso a preferencias. Verificar su canónica, metadatos, enlace en el pie e inclusión en el sitemap.
3. Confirmar que la agencia posee y administra la propiedad GA4 y su flujo web. Registrar la retención aprobada y revisar límites y cuotas de la propiedad con su titular. Desactivar medición mejorada y Google signals, mantener `send_page_view=false` y verificar `ad_storage`, `ad_user_data` y `ad_personalization` en `denied`. Configurar `ANALYTICS_PROVIDER=ga4` y `ANALYTICS_SITE_ID` con el ID `G-…` aprobado después de completar la verificación de privacidad. [ADR-012](../../arquitectura/adr/ADR-012-analitica-seo.md).
4. Probar `Content-Security-Policy-Report-Only` con los orígenes necesarios de GA4 en `script-src` o `script-src-elem`, `connect-src` e `img-src`. Revisar también que las directivas de frames conservan los embeds autorizados. Validar carga, colecta, revocación y cero tráfico sin aceptación antes de aplicar la política. [ADR-012](../../arquitectura/adr/ADR-012-analitica-seo.md).
5. Verificar la propiedad del dominio en Search Console, enviar `/sitemap.xml` e inspeccionar portada, ficha canónica y ficha retirada. En la URL pública autorizada, validar también las tarjetas sociales, Schema Markup Validator y Rich Results Test.
6. Para revertir medición, desplegar con `ANALYTICS_PROVIDER=off` y comprobar cero carga y colecta, además de la limpieza de cookies en perfiles que ya aceptaron. Retirar el ID y los permisos CSP del proveedor cuando dejen de usarse. La agencia gestiona la exportación o eliminación de datos según la retención aprobada. Para desactivar indexación, desplegar con `SEO_INDEXABLE=0` y verificar `noindex`, sitemap `404` y su retirada en Search Console cuando corresponda. Si hace falta volver al último despliegue, usar el procedimiento del repositorio. [ADR-012](../../arquitectura/adr/ADR-012-analitica-seo.md) · [Runbook](../../ops/runbook.md).

## No verificado

- Dominio, proxy y propiedad GA4 de destino, ajustes y cuotas en la consola de la propiedad, recepción real de los eventos, CSP de despliegue, Search Console y previsualizaciones de redes sobre una URL pública autorizada. Schema Markup Validator y Rich Results Test requieren una comprobación adicional.
- Aviso de privacidad publicado y enlace operativo, jerarquía de imágenes sociales con un hero real de R2, vídeo propio, enlace de condiciones con documento real y comportamiento de widgets sociales contra sus servicios. Los frames de QA usaron contenido simulado y los controles se probaron con teclado y axe. Falta la lectura con tecnología de asistencia.
- Eventos `contact_click` por WhatsApp, `download_click` distintos de PDF, variantes de configuración inválida en navegador y secuencia de reaceptación con colecta sin agrupar. Los p75 de LCP, INP y CLS requieren datos de campo suficientes.
- Carga de la previsualización inline de un recurso dentro del editor del CMS a ambos anchos. Se verificaron el acceso al editor, `noindex` y la ausencia de GA4.
- Comparación R6 completa y reproducible en la ficha con tres pasadas comparables por estado. `npm run check` requiere una ejecución completa.
