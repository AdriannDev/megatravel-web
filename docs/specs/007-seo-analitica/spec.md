# Spec 007 · SEO y analítica

Estado: **aprobada** por el responsable (2026-12-14; preguntas 1–5 resueltas en D8).\
Diseño de origen: [Prototipo, fidelidad y Operaciones](../../superpowers/specs/2026-12-11-prototipo-fidelidad-y-operaciones-design.md) (§9, «6. Cierre», y §10). Desarrolla la fila 007 del [roadmap](../../roadmap.md) y [RNF-08, RNF-15 y RF-56](../../producto/requisitos.md).\
Referencia: [brief del producto](../../producto/brief.md), catálogo y ficha públicos de 017, y controles de recursos de 010. En `f350160`, la raíz usa `lang="es"`, la ficha usa `/programas/<codigo>` y `/admin` hereda `noindex`. El CMS tiene aviso legal y datos de contacto en Configuración. La marca y el origen web se resuelven en código y configuración de despliegue. El pie ya enlaza a una página de privacidad externa.\
UX: [ux.md](ux.md). Plan: [2026-12-14-007-seo-analitica.md](../../superpowers/plans/2026-12-14-007-seo-analitica.md).\
Depende de: [003](../003-web-listado-programas/spec.md) (catálogo), [004](../004-web-detalle-programa/spec.md) (ficha), [006](../006-documentos/spec.md) (descargas), [008](../008-administracion/spec.md) (configuración), [010](../010-medios-blog/spec.md) (medios y Mega Blog) y [017](../017-web-publica-prototipo/spec.md) (web pública). Sin migraciones. Script aprobado en el [ADR-012](../../arquitectura/adr/ADR-012-analitica-seo.md).

## 1. Problema y objetivo

El catálogo y las fichas publicadas tienen metadatos básicos y enlaces identificados por MTPE. Faltan una señal canónica por ficha, dos archivos de descubrimiento para buscadores y vistas previas sociales consistentes. La agencia necesita medir interacciones públicas agregadas. Hoy los embeds sociales tienen una acción para cargarlos, sin un aviso sobre el contacto con el proveedor externo.

Al terminar esta spec, buscadores y redes pueden identificar la portada y las fichas disponibles. Los enlaces existentes siguen llegando a la ficha vigente mientras esté disponible. Marketing puede medir vistas e interacciones de descarga, contacto y compartir sin recopilar datos personales de clientes. La persona controla si activa un recurso social y, cuando corresponda, las cookies de analítica.

## 2. Pantallas

| Pantalla | Ruta | Qué muestra |
|---|---|---|
| Catálogo público | `/` | Diseño de 017, título y descripción del sitio, y enlaces canónicos a fichas. El acceso a privacidad está en el pie. |
| Ficha pública | `/programas/<codigo>-<slug>` | Diseño de 017, datos de la ficha, enlaces de compartir y recursos sociales con aviso antes de la carga. Una URL antigua válida llega a la ficha vigente si sigue disponible. |
| Programa no disponible | `/programas/no-disponible` (reescritura) | Estado de 404 existente, con enlace de regreso al catálogo. |
| Privacidad | `/privacidad`, cuando esté aprobado el texto (D5) | Aviso aprobado y enlace a preferencias. |
| Preferencias | Web pública, desde el aviso y el enlace permanente en el pie | Permite gestionar por separado el permiso de analítica cuando está habilitada y la autorización general de recursos sociales. |

## 3. Backend

En App Router y la capa de contenido público. Las rutas internas de consulta y las descargas conservan el MTPE numérico.

| ID | Cambio |
|---|---|
| B1 | Reutilizar `parseMtpe` y la instantánea de catálogo publicado. Resolver el segmento HTML legado o con slug y calcular la ruta actual según D1. Ampliar el `HEAD` interno de disponibilidad con la ruta canónica relativa de una ficha elegible. El proxy valida la ruta, resuelve redirecciones 301 en un salto para GET y HEAD y preserva la reescritura a 404 antes del streaming. Un fallo de la sonda conserva su tratamiento de error. Usar el mismo generador de ruta en listados, relacionados y compartir. |
| B2 | Usar Metadata API de Next.js para título, descripción, canonical y tarjetas de la portada, ficha y aviso local aprobado. Resolver imágenes desde slots públicos de R2 y una imagen institucional de respaldo. Generar JSON-LD del sitio y la ruta de navegación según D2, con serialización que escape `<`. Centralizar el origen HTTPS confiable y aplicar `es-PE` a los documentos públicos. |
| B3 | Generar `robots.txt` y `sitemap.xml` de App Router bajo la política de D3. Proyectar `lastmod` desde la fecha persistida de la versión pública y reutilizar la elegibilidad, el tag y la caducidad del catálogo. Emitir cabecera y metadatos `noindex` donde correspondan, incluida la vista previa de Railway. Mantener los controles de acceso y las cabeceras vigentes de las descargas y del CMS. |
| B4 | Activar GA4 solo con configuración válida según D4 y el ADR-012. Cargar la etiqueta fuera de la ruta crítica y solo tras recibir permiso de analítica. Emitir eventos explícitos con un esquema cerrado, URLs públicas canónicas sin parámetros y datos mínimos. Desactivar la medición mejorada, las vistas automáticas y Google signals. |
| B5 | Gestionar las preferencias de D5, incluidas caducidad y revocación. Aplicar el control en `VisualResource` y sus usos públicos, incluido el modal promocional si contiene un embed social. Montar un iframe solo al pulsar su acción y retirarlo al revocar el permiso de redes. Servir el enlace externo y los medios propios con sus contratos vigentes. |

## 4. Requisitos

### R1 · Enlaces y disponibilidad (003, 004)

- La ficha vigente responde `200` en su ruta canónica. Por GET y HEAD, una ruta numérica o con un slug anterior válido responde `301` en un salto a la ruta vigente del mismo MTPE. Una edición del título cambia la ruta y compartir, listados y relacionados apuntan a la nueva. Probar títulos con tildes, signos, títulos iguales de dos códigos y un título que quede vacío al normalizarlo.
- MTPE inexistente, segmento inválido, borrador, programa retirado y programa sin salida visible responden `404` real con `noindex`, incluso si antes eran públicos. Una falla transitoria del backend sigue el flujo de error. Probar redirección, 404 y retorno al catálogo también con navegación cliente. `GET /api/programas/<codigo>` (R15 de [002](../002-modelo-contenido/spec.md)), la generación y las descargas conservan sus URLs y contratos numéricos.

### R2 · Metadatos y vistas previas

- La portada, una ficha completa, una ficha sin imagen y el aviso local si se publica exponen un título, una descripción y una canónica absoluta adecuados para su contenido. Las páginas públicas se identifican como `es-PE`. Los filtros y la paginación del catálogo apuntan a la portada canónica y emiten `noindex`. Parámetros de seguimiento solos conservan la canónica limpia y la elegibilidad de la ruta base.
- Portada y ficha exponen Open Graph y tarjetas de resumen con imagen grande para X/Twitter. `og:url` coincide con la canónica y la imagen HTTPS responde sin autenticación a un agente social. Probar el HTML entregado a un agente de esa clase, la imagen de respaldo, y JSON-LD válido para `Organization` y `BreadcrumbList` según D2.

### R3 · Descubrimiento y exclusiones

- En el dominio indexable, `robots.txt` anuncia el sitemap y permite leer las respuestas con `noindex`. El sitemap XML lista la portada, fichas canónicas indexables y el aviso local si se publica, con URLs absolutas y sin duplicados. Toda URL del XML responde `200` y se declara canónica a sí misma. Verificar alta publicada, título cambiado y retiro manual o por cron cuando se renueva el catálogo. Un `lastmod` de ficha coincide con la última fecha persistida que representa su revisión pública.
- Railway preview y hosts alternos emiten `noindex` en la web completa y no sirven el sitemap indexable. En producción, `/admin` (incluidos login y `/admin/operaciones`), `/operaciones`, API, descargas, errores y vistas previas de editor quedan fuera del índice y del XML. Verificar HTML y `X-Robots-Tag` en respuestas sin HTML o de acceso restringido, también al solicitar directamente una descarga.

### R4 · Medición pública (RNF-15)

- `page_view` mide una visita a portada y `program_view` mide la vista de una ficha con MTPE. Probar carga directa y navegación cliente, una emisión por entrada a la página canónica y ninguna por prefetch, redirección, refiltrado, render extra o cambio de ancla.
- Medir `download_click` (tipo y MTPE), `contact_click` (`whatsapp`, `email` o `phone`, con MTPE cuando hay contexto de ficha) y `share_click` (método cuando se conoce y MTPE). Son intentos medidos al usar los controles existentes. Los enlaces, diálogos y descargas siguen funcionando con el script bloqueado o caído.
- Inspeccionar los payloads y el tráfico real de prueba. Los datos de eventos enviados desde la aplicación se limitan al código público, categorías enumeradas y URL canónica limpia. Excluir `user_id`, datos personales y de contacto, texto libre, URL de procedencia, parámetros del sitio y fragmentos. Comprobar los campos técnicos de medición de GA4 según el ADR. Verificar cero solicitudes a GA4 y cero creación de cookies de analítica con el proveedor apagado o inválido, sin una aceptación vigente, en CMS y en preview. Los eventos anteriores a la aceptación se descartan sin encolarlos ni reenviarlos.

### R5 · Consentimiento y redes sociales (RNF-15, RF-56)

- El aviso global de la web pública cubre la analítica según RNF-15 (D10). Aparece cuando GA4 está habilitado y falta una decisión vigente. «Aceptar» y «Rechazar» tienen la misma prominencia. «Configurar» muestra la opción «Analítica», desactivada si falta una elección vigente. Guardar la elección sin identificador de visita. Con GA4 habilitado, el enlace «Preferencias de cookies» del pie permite cambiarla o revocarla. Con GA4 apagado no se muestra. Probar aceptación, rechazo persistente, caducidad, almacenamiento no disponible, retirada del permiso y nueva aceptación.
- Los recursos de redes y video de RF-56 muestran el enlace externo y se reproducen al pulsar el ▶, sin aviso de cookies junto a ellos (D10). Antes de pulsar hay cero solicitudes al proveedor social, incluidos scripts, iframes, preconexiones y miniaturas de terceros. Pulsar monta solo el iframe de esa pieza, sea cual sea la elección de analítica. Validar también con analítica apagada y conservar el comportamiento de vídeo propio.
- Revocar analítica detiene el envío a GA4 y elimina las cookies propias de GA4 del sitio. Probar cero tráfico posterior, también en la navegación siguiente. Verificar que el almacenamiento publicitario sigue denegado y que Google signals y la medición mejorada están desactivados. El aviso, sus controles y los enlaces del pie son accesibles con teclado, lector de pantalla y foco visible.

### R6 · Calidad y evidencia (RNF-08)

- Medir portada y ficha representativa en un build de producción con datos sintéticos, perfil móvil 4G y tres pasadas por estado. Mediana Lighthouse SEO ≥95 y Best Practices ≥90 en una URL local con política indexable, LCP ≤2,5 s, CLS ≤0,1 y buscar/filtrar ≤500 ms. Comparar analítica apagada y activa con la misma configuración de prueba. Presupuesto propuesto de regresión por analítica ≤100 ms de LCP y ≤0,01 de CLS. Registrar TBT de laboratorio y medir interacción en navegador. Con datos de campo suficientes, verificar p75 de LCP ≤2,5 s, INP ≤200 ms y CLS ≤0,1. [Web Vitals](https://web.dev/articles/vitals)
- Validar el XML, recorrer sus URLs, comprobar OG en HTML y verificación social cuando haya una URL pública autorizada, y pasar el JSON-LD por Schema Markup Validator y BreadcrumbList por Rich Results Test cuando sea aplicable. Registrar estados HTTP, cabeceras, evidencia de red por preferencia y capturas de UX en los anchos de D6. [Sitemaps](https://www.sitemaps.org/protocol.html), [Open Graph](https://ogp.me/), [Schema Markup Validator](https://validator.schema.org/), [Rich Results Test](https://search.google.com/test/rich-results)

## 5. No debe cambiar

- Diseño, navegación, filtros, búsqueda, paginación, salida de programa no disponible y acciones públicas de 003, 004 y 017, con los cambios de enlaces y consentimiento descritos arriba. Mega Blog conserva sus enlaces externos y su sincronización de 010.
- Reglas de visibilidad, retiro y calendario de publicación, caché de una instancia, sesión y permisos de CMS, Configuración de 008, y acceso a Operaciones. Versionado, auditoría y control de escritura siguen sus contratos vigentes.
- Contrato JSON de `GET /api/programas/<codigo>` por MTPE (R15 de 002), descargas de 006, adjuntos privados, objetos de R2 y medios propios. El contacto sigue por enlaces a WhatsApp, correo y teléfono, sin formularios de clientes.

**Fuera de alcance.** Cuando la agencia construya otro sitio que consuma programas, una spec futura añadirá un endpoint de listado de programas publicados y la URL pública canónica dentro del JSON. 007 conserva el MTPE como identidad y la resolución de la URL pública a partir del mismo código.

## 6. Decisiones

- **D1 (diseñador) · Ruta pública.** Derivar el slug del título público con minúsculas, transliteración de tildes, caracteres `a-z`, `0-9` y guiones simples, hasta 80 caracteres. Si queda vacío, usar `programa`. El MTPE conserva la identidad. Cualquier slug sintácticamente válido para ese MTPE, incluido el anterior, se resuelve contra la ruta actual con `301` y `Cache-Control: no-store` si la ficha está disponible. Usar un destino local validado y eliminar parámetros del salto. Conservar el `404` existente al perder disponibilidad. [Redirecciones en Google Search](https://developers.google.com/search/docs/crawling-indexing/301-redirects)
- **D2 (diseñador) · Metadata pública.** Usar `Megatravel` y una descripción editorial del catálogo en `/`. En fichas, `<título> | Megatravel` y resumen de contenido público, con duración y destino publicados como respaldo. OG usa `es_PE`, título, descripción, URL y texto alternativo; toma el hero público apto, luego la imagen pública de tarjeta, y luego un recurso institucional de 1200 × 630. Solo declarar dimensiones conocidas. El JSON-LD de portada contiene `Organization` con nombre, origen y logo públicos. La ficha usa `BreadcrumbList` en la ruta navegable portada → ficha. Aplazar `TouristTrip` y `Product` hasta que exista una necesidad y un modelo de oferta apropiados. [Metadata API](https://nextjs.org/docs/app/api-reference/functions/generate-metadata), [Organization](https://developers.google.com/search/docs/appearance/structured-data/organization), [BreadcrumbList](https://developers.google.com/search/docs/appearance/structured-data/breadcrumb)
- **D3 (diseñador) · Índice y caché.** El dominio público es un parámetro de activación pendiente de definir. El sitemap y las canónicas usan el origen HTTPS configurado en `NEXT_PUBLIC_SITE_URL`, sin ruta ni parámetros. Habilitar el índice solo en ese host con `SEO_INDEXABLE=1` y determinar el host servido con la configuración confiable de despliegue. Preview y configuración incompleta quedan con `noindex` y sitemap `404`. Permitir que el rastreador lea el `noindex`. La autenticación existente sigue protegiendo el CMS. En el XML incluir `/`, fichas elegibles y `/privacidad` si se publica. Excluir Mega Blog externo y URLs de R2, API, descargas y variantes de catálogo. Un XML hasta 50 000 URLs y 50 MB sin comprimir cubre el inventario v1. El `lastmod` usa el timestamp guardado de la versión de programa y fechas persistidas de cambios públicos relevantes cuando sean rastreables. Omitirlo cuando no exista una fecha representativa. Reusar la invalidación actual tras escrituras y la ventana normal de regeneración del catálogo tras el cron externo, incluso para el XML. [Sitemaps en Google Search](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap), [Reglas de noindex](https://developers.google.com/search/docs/crawling-indexing/block-indexing)
- **D4 (diseñador) · Analítica.** Usar GA4 con Consent Mode básico y cargar la etiqueta de forma diferida solo tras la aceptación. Configurar el proveedor y el ID de medición `G-…` con `ANALYTICS_PROVIDER` y `ANALYTICS_SITE_ID` en el despliegue. Mantener `ANALYTICS_PROVIDER=off` hasta la activación. Denegar `ad_storage`, `ad_user_data` y `ad_personalization` aun con analítica aceptada. Desactivar Google signals, la medición mejorada y las vistas automáticas. En CSP permitir solo los orígenes documentados por Google que requiera GA4 y verificar primero en modo de solo informe. [ADR-012](../../arquitectura/adr/ADR-012-analitica-seo.md)
- **D5 (diseñador) · Preferencias y privacidad.** Guardar en `localStorage` versión de política, permisos y caducidad de 180 días tras una elección global explícita. En caso de error de almacenamiento, mantener la decisión en memoria durante esa visita. El pie ofrece «Preferencias de cookies» mientras GA4 está habilitado (D10) y enlaza a `/privacidad` cuando esté publicada. Los embeds conservan su acción contextual por recurso. Marketing redacta `/privacidad` y la persona designada por la agencia aprueba el texto antes de activar la medición. Publicar la página al disponer del texto aprobado. Hasta entonces, mantener el proveedor apagado.
- **D6 (responsable, 2026-12-14) · Anchos.** Web pública responsive a 360, 768, 1280 y 1440 px. Para regresiones del CMS, verificar escritorio a 1280 y 1440 px.
- **D7 (diseñador) · Verificación.** Usar los umbrales de R6, datos sintéticos y links públicos autorizados para validar vistas previas. Las pruebas de red ejercitan el script aprobado y verifican las solicitudes y el efecto de desactivarlo en las mismas rutas.
- **D8 (responsable, 2026-12-14).** Aprueba las respuestas a las cinco preguntas.
  1. **A · Ruta.** Ficha canónica en `/programas/<codigo>-<slug>` con `301` desde el enlace numérico y los slugs anteriores. `GET /api/programas/<codigo>` conserva el contrato de 002 R15 y el MTPE como identidad.
  2. **A · Disponibilidad.** `404` ante cualquier pérdida de disponibilidad. El dominio HTTPS queda para la activación. El sitemap y las canónicas usan el origen configurado en D3.
  3. **B · Proveedor.** GA4 con Consent Mode básico y cookies de analítica solo después de la aceptación, según D4, D5 y el ADR-012.
  4. **A · Configuración.** Proveedor e ID de medición en variables de despliegue, con `ANALYTICS_PROVIDER=off` hasta la activación y sin migración.
  5. **A · Privacidad.** Marketing redacta `/privacidad`. La persona designada por la agencia aprueba el texto antes de activar la medición. Publicar la página con el texto aprobado cuando esté disponible.

- **D9 (integración, 2026-12-18) · Tarjeta social.** Las tarjetas de 021 y 022 sustituyen el texto de los botones de UX6. El ▶ de cada tarjeta hace de «Cargar contenido de {red}» y de «Reproducir», y la tarjeta conserva su enlace a la red. El texto que se mostraba debajo se retira en D10.
- **D10 (responsable, 2026-12-22) · Aviso solo para analítica.** Se retiran el aviso de cookies bajo los videos y la opción «Contenido de redes», y con ella el permiso general de redes. Las preferencias solo contienen «Analítica» y, con GA4 apagado, no aparecen en el pie. Nada del proveedor se carga antes de pulsar. El texto de `/privacidad` debe explicar que reproducir un video conecta con YouTube, Vimeo, Instagram, TikTok o Facebook. Las evidencias de `qa.md` anteriores a esta fecha describen el comportamiento previo.

## 7. Preguntas abiertas

Ninguna: resueltas en D8
